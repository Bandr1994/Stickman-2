import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import express from 'express';
import dotenv from 'dotenv';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';

const BRIDGE_DIR = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_PROJECT_ROOT = path.resolve(BRIDGE_DIR, '..');
const TOKEN_FILE = path.join(BRIDGE_DIR, '.mcp-token');
const MAX_FILE_BYTES = 1024 * 1024;
const MAX_COMMAND_OUTPUT = 64 * 1024;
const MAX_LOG_LINES = 300;
const BACKUP_DIR_NAME = '.mcp-backups';

dotenv.config({ path: path.join(BRIDGE_DIR, '.env'), quiet: true });

function isWithin(parent, candidate) {
  const relative = path.relative(parent, candidate);
  return relative === '' || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative));
}

function isSensitiveSegment(segment) {
  const value = segment.toLowerCase();
  return value === '.git'
    || value === 'node_modules'
    || value === BACKUP_DIR_NAME
    || value === '.mcp-token'
    || value === '.env'
    || value.startsWith('.env.')
    || /(^|[._-])(secret|secrets|credential|credentials|token|private-key)([._-]|$)/i.test(value)
    || /\.(pem|key|p12|pfx|keystore)$/i.test(value);
}

function assertSafeRelativePath(input, { allowRoot = false } = {}) {
  if (typeof input !== 'string' || input.includes('\0') || input.includes('\\')) {
    throw new Error('Use a project-relative POSIX path.');
  }
  if (path.isAbsolute(input) || /^[a-zA-Z]:/.test(input)) {
    throw new Error('Absolute paths are not allowed.');
  }
  const segments = input.split('/').filter(Boolean);
  if (segments.some((segment) => segment === '.' || segment === '..' || isSensitiveSegment(segment))) {
    throw new Error('The requested path is not allowed.');
  }
  if (!allowRoot && segments.length === 0) {
    throw new Error('A file path is required.');
  }
  return segments.join(path.sep);
}

function projectPath(root, input, options) {
  const safeRelativePath = assertSafeRelativePath(input, options);
  const resolved = path.resolve(root, safeRelativePath);
  if (!isWithin(root, resolved)) {
    throw new Error('The requested path is outside the project.');
  }
  return resolved;
}

async function assertNoSymlinkPath(root, target, { allowMissing = false } = {}) {
  const relative = path.relative(root, target);
  let current = root;
  for (const segment of relative.split(path.sep).filter(Boolean)) {
    current = path.join(current, segment);
    try {
      const info = await fsp.lstat(current);
      if (info.isSymbolicLink()) {
        throw new Error('Symbolic-link paths are not allowed.');
      }
    } catch (error) {
      if (allowMissing && error.code === 'ENOENT') return;
      throw error;
    }
  }
}

async function assertNoSymlinksBelow(directory) {
  for (const entry of await fsp.readdir(directory, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) throw new Error('Build paths cannot contain symbolic links.');
    if (entry.isDirectory()) await assertNoSymlinksBelow(path.join(directory, entry.name));
  }
}

function makeToolText(text) {
  return { content: [{ type: 'text', text }] };
}

function safeErrorMessage(error) {
  const message = error instanceof Error ? error.message : 'Unexpected operation failure.';
  return message.replace(/Bearer\s+\S+/gi, 'Bearer [redacted]').slice(0, 500);
}

function createAuditLogger(logDir) {
  return async (entry) => {
    await fsp.mkdir(logDir, { recursive: true, mode: 0o700 });
    const record = {
      timestamp: new Date().toISOString(),
      ...entry,
    };
    await fsp.appendFile(path.join(logDir, 'operations.log'), `${JSON.stringify(record)}\n`, { mode: 0o600 });
  };
}

function registerLoggedTool(server, audit, name, description, schema, handler) {
  server.tool(name, description, schema, async (args) => {
    try {
      const result = await handler(args);
      try {
        await audit({ tool: name, status: 'success', ...(result.audit ?? {}) });
      } catch {
        return { ...makeToolText('The operation completed, but writing its audit record failed.'), isError: true };
      }
      return makeToolText(result.text);
    } catch (error) {
      const message = safeErrorMessage(error);
      try {
        await audit({
          tool: name,
          status: 'error',
          error: error?.code ?? error?.name ?? 'Error',
        });
      } catch {
        return { ...makeToolText(`${message} Audit logging also failed.`), isError: true };
      }
      return { ...makeToolText(message), isError: true };
    }
  });
}

async function readProjectText(root, relativePath) {
  const filePath = projectPath(root, relativePath);
  await assertNoSymlinkPath(root, filePath);
  const info = await fsp.stat(filePath);
  if (!info.isFile() || info.size > MAX_FILE_BYTES) {
    throw new Error(`Only regular text files up to ${MAX_FILE_BYTES} bytes can be read.`);
  }
  const buffer = await fsp.readFile(filePath);
  if (buffer.includes(0)) {
    throw new Error('Binary files cannot be read with this tool.');
  }
  return { content: buffer.toString('utf8'), buffer, filePath };
}

async function listProjectFiles(root, relativeDirectory = '') {
  const directory = projectPath(root, relativeDirectory, { allowRoot: true });
  await assertNoSymlinkPath(root, directory);
  const info = await fsp.stat(directory);
  if (!info.isDirectory()) {
    throw new Error('The requested path is not a directory.');
  }
  const results = [];
  const pending = [directory];
  while (pending.length > 0) {
    const current = pending.pop();
    const entries = await fsp.readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      if (isSensitiveSegment(entry.name) || entry.isSymbolicLink()) continue;
      const fullPath = path.join(current, entry.name);
      const relativePath = path.relative(root, fullPath).split(path.sep).join('/');
      if (entry.isDirectory()) pending.push(fullPath);
      else if (entry.isFile()) results.push(relativePath);
    }
  }
  return results.sort((a, b) => a.localeCompare(b));
}

async function createNewFile(root, relativePath, content) {
  if (Buffer.byteLength(content, 'utf8') > MAX_FILE_BYTES) {
    throw new Error(`File content exceeds ${MAX_FILE_BYTES} bytes.`);
  }
  const filePath = projectPath(root, relativePath);
  const parentPath = path.dirname(filePath);
  await assertNoSymlinkPath(root, parentPath);
  const parentInfo = await fsp.stat(parentPath);
  if (!parentInfo.isDirectory()) throw new Error('The parent path is not a directory.');
  const handle = await fsp.open(filePath, 'wx', 0o644);
  try {
    await handle.writeFile(content, 'utf8');
  } finally {
    await handle.close();
  }
}

async function backupFile(root, relativePath, buffer) {
  const backupRoot = path.join(root, BACKUP_DIR_NAME);
  const backupPath = path.join(
    backupRoot,
    new Date().toISOString().replaceAll(':', '-'),
    relativePath,
  );
  await fsp.mkdir(path.dirname(backupPath), { recursive: true, mode: 0o700 });
  await fsp.writeFile(backupPath, buffer, { flag: 'wx', mode: 0o600 });
  return path.relative(root, backupPath).split(path.sep).join('/');
}

async function updateExistingFile(root, relativePath, content, approved, expectedSha256) {
  if (!approved) throw new Error('Modification requires explicit approval (approved must be true).');
  if (Buffer.byteLength(content, 'utf8') > MAX_FILE_BYTES) {
    throw new Error(`File content exceeds ${MAX_FILE_BYTES} bytes.`);
  }
  const { filePath, buffer } = await readProjectText(root, relativePath);
  const currentHash = crypto.createHash('sha256').update(buffer).digest('hex');
  if (currentHash !== expectedSha256.toLowerCase()) {
    throw new Error(`The file changed since approval. Current SHA-256: ${currentHash}`);
  }
  const backup = await backupFile(root, relativePath, buffer);
  const info = await fsp.stat(filePath);
  const temporary = `${filePath}.mcp-${crypto.randomUUID()}.tmp`;
  try {
    await fsp.writeFile(temporary, content, { flag: 'wx', mode: info.mode & 0o777 });
    await fsp.rename(temporary, filePath);
  } catch (error) {
    await fsp.rm(temporary, { force: true }).catch(() => {});
    throw error;
  }
  return backup;
}

function safeEnvironment() {
  const allowed = ['PATH', 'HOME', 'TMPDIR', 'TMP', 'TEMP', 'LANG', 'LC_ALL', 'SYSTEMROOT', 'WINDIR'];
  return Object.fromEntries(allowed.filter((key) => process.env[key]).map((key) => [key, process.env[key]]));
}

function runProcess(command, args, { cwd, timeoutMs = 120_000 } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd,
      env: safeEnvironment(),
      shell: false,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    let outputBytes = 0;
    let timedOut = false;
    const collect = (target) => (chunk) => {
      outputBytes += chunk.length;
      if (outputBytes <= MAX_COMMAND_OUTPUT) target(chunk.toString('utf8'));
    };
    child.stdout.on('data', collect((chunk) => { stdout += chunk; }));
    child.stderr.on('data', collect((chunk) => { stderr += chunk; }));
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill('SIGTERM');
    }, timeoutMs);
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on('close', (code, signal) => {
      clearTimeout(timer);
      const output = `${stdout}${stderr ? `\n[stderr]\n${stderr}` : ''}`.trim();
      const suffix = outputBytes > MAX_COMMAND_OUTPUT ? '\n[output truncated]' : '';
      if (timedOut) {
        reject(new Error(`Command timed out after ${timeoutMs} ms.${output ? `\n${output}` : ''}${suffix}`));
      } else if (code !== 0) {
        reject(new Error(`Command failed (exit ${code ?? signal}).${output ? `\n${output}` : ''}${suffix}`));
      } else {
        resolve(`${output || 'Command completed successfully.'}${suffix}`);
      }
    });
  });
}

function makeMcpServer({ root, audit }) {
  const server = new McpServer({ name: 'stickman-mcp-bridge', version: '1.0.0' });

  registerLoggedTool(
    server, audit, 'project_list_files', 'List non-sensitive files under the project root or a project-relative directory.',
    { path: z.string().optional() },
    async ({ path: relativeDirectory = '' }) => {
      const files = await listProjectFiles(root, relativeDirectory);
      return { text: files.join('\n') || '(no visible files)', audit: { path: relativeDirectory || '.' } };
    },
  );

  registerLoggedTool(
    server, audit, 'project_read_file', 'Read a UTF-8 project file. Secret paths and binary files are denied.',
    { path: z.string() },
    async ({ path: relativePath }) => {
      const { content, buffer } = await readProjectText(root, relativePath);
      const digest = crypto.createHash('sha256').update(buffer).digest('hex');
      return { text: `${content}\n\n[SHA-256: ${digest}]`, audit: { path: relativePath } };
    },
  );

  registerLoggedTool(
    server, audit, 'project_create_file', 'Create a new project file without overwriting an existing file.',
    { path: z.string(), content: z.string() },
    async ({ path: relativePath, content }) => {
      await createNewFile(root, relativePath, content);
      return { text: `Created ${relativePath}`, audit: { path: relativePath } };
    },
  );

  registerLoggedTool(
    server, audit, 'project_update_file', 'Update an existing project file only with explicit approval and a matching current SHA-256. A backup is made first.',
    {
      path: z.string(),
      content: z.string(),
      approved: z.boolean(),
      expectedSha256: z.string().regex(/^[a-f0-9]{64}$/i),
    },
    async ({ path: relativePath, content, approved, expectedSha256 }) => {
      const backup = await updateExistingFile(root, relativePath, content, approved, expectedSha256);
      return { text: `Updated ${relativePath}; backup saved to ${backup}`, audit: { path: relativePath, backup } };
    },
  );

  registerLoggedTool(
    server, audit, 'terminal_run', 'Run one fixed, non-shell project command. Arbitrary shell commands, deletion, and destructive operations are unavailable.',
    { command: z.enum(['git_status', 'git_diff_stat', 'project_tests', 'bridge_tests', 'bridge_check']) },
    async ({ command }) => {
      const commands = {
        git_status: ['git', ['status', '--short', '--branch'], root],
        git_diff_stat: ['git', ['diff', '--stat'], root],
        project_tests: ['python3', ['-m', 'unittest', 'discover', '-s', 'AI FILM STUDIO/tests'], root],
        bridge_tests: ['npm', ['test', '--prefix', 'mcp-bridge'], root],
        bridge_check: ['npm', ['run', 'check', '--prefix', 'mcp-bridge'], root],
      };
      const [program, args, cwd] = commands[command];
      const output = await runProcess(program, args, { cwd });
      return { text: output, audit: { command } };
    },
  );

  registerLoggedTool(
    server, audit, 'dependency_install', 'Install named npm packages in mcp-bridge only. Requires explicit approval; lifecycle scripts are disabled and existing manifests are backed up.',
    {
      packages: z.array(z.string().regex(/^(@[a-z0-9._-]+\/)?[a-z0-9._-]+(@[a-z0-9.*^~+-]+)?$/i)).min(1).max(10),
      approved: z.boolean(),
    },
    async ({ packages, approved }) => {
      if (!approved) throw new Error('Dependency installation requires explicit approval (approved must be true).');
      const manifestPath = path.join(BRIDGE_DIR, 'package.json');
      const lockPath = path.join(BRIDGE_DIR, 'package-lock.json');
      const backups = [];
      for (const filePath of [manifestPath, lockPath]) {
        try {
          const current = await fsp.readFile(filePath);
          backups.push(await backupFile(root, path.relative(root, filePath), current));
        } catch (error) {
          if (error.code !== 'ENOENT') throw error;
        }
      }
      const output = await runProcess(
        'npm',
        ['install', '--ignore-scripts', '--no-audit', '--no-fund', '--save-exact', ...packages],
        { cwd: BRIDGE_DIR, timeoutMs: 180_000 },
      );
      return {
        text: `${output}\nBackups: ${backups.join(', ') || '(none)'}`,
        audit: { packages, backups },
      };
    },
  );

  registerLoggedTool(
    server, audit, 'git_status', 'Return the project Git status without changing the worktree.',
    {},
    async () => ({
      text: await runProcess('git', ['status', '--short', '--branch'], { cwd: root }),
      audit: { command: 'git status --short --branch' },
    }),
  );

  registerLoggedTool(
    server, audit, 'run_project_tests', 'Run the repository unit tests or the bridge test suite.',
    { suite: z.enum(['repository', 'bridge']) },
    async ({ suite }) => {
      const command = suite === 'repository'
        ? ['python3', ['-m', 'unittest', 'discover', '-s', 'AI FILM STUDIO/tests'], root]
        : ['npm', ['test'], BRIDGE_DIR];
      return {
        text: await runProcess(command[0], command[1], { cwd: command[2] }),
        audit: { suite },
      };
    },
  );

  registerLoggedTool(
    server, audit, 'run_project_build', 'Run the repository film build script for a project-relative film directory. Explicit approval is required because the build may create, overwrite, or remove generated outputs.',
    {
      projectPath: z.string(),
      output: z.string().default('film.mp4'),
      approved: z.boolean(),
    },
    async ({ projectPath: relativeDirectory, output, approved }) => {
      if (!approved) throw new Error('A build requires explicit approval (approved must be true).');
      const safeOutput = assertSafeRelativePath(output);
      const filmDirectory = projectPath(root, relativeDirectory);
      await assertNoSymlinkPath(root, filmDirectory);
      await assertNoSymlinksBelow(filmDirectory);
      const index = path.join(filmDirectory, 'index.html');
      const audioMix = path.join(filmDirectory, 'audio_mix.py');
      if (!(await fsp.stat(index)).isFile() || !(await fsp.stat(audioMix)).isFile()) {
        throw new Error('The selected project must contain index.html and audio_mix.py.');
      }
      const outputPath = projectPath(root, `${relativeDirectory}/${safeOutput}`);
      await assertNoSymlinkPath(root, outputPath, { allowMissing: true });
      const result = await runProcess(
        'python3',
        ['AI FILM STUDIO/scripts/build.py', relativeDirectory, '--out', safeOutput],
        { cwd: root, timeoutMs: 1_800_000 },
      );
      return { text: result, audit: { projectPath: relativeDirectory, output: safeOutput } };
    },
  );

  registerLoggedTool(
    server, audit, 'operation_logs', 'Read the newest non-sensitive operation and error records.',
    { lines: z.number().int().min(1).max(MAX_LOG_LINES).default(100) },
    async ({ lines }) => {
      const logPath = path.join(BRIDGE_DIR, 'logs', 'operations.log');
      let contents;
      try {
        contents = await fsp.readFile(logPath, 'utf8');
      } catch (error) {
        if (error.code === 'ENOENT') return { text: '(no operations logged yet)', audit: { lines: 0 } };
        throw error;
      }
      const records = contents.split('\n').filter(Boolean).slice(-lines);
      return { text: records.join('\n') || '(no operations logged yet)', audit: { lines: records.length } };
    },
  );

  return server;
}

export function createApp({ root = DEFAULT_PROJECT_ROOT, token, logDir = path.join(BRIDGE_DIR, 'logs') } = {}) {
  if (!token || token.length < 32) throw new Error('A bearer token of at least 32 characters is required.');
  const projectRoot = fs.realpathSync(path.resolve(root));
  const audit = createAuditLogger(logDir);
  const sessions = new Map();
  const app = express();
  app.disable('x-powered-by');
  app.use(async (req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'no-store');
    const supplied = req.get('authorization') ?? '';
    const suppliedDigest = crypto.createHash('sha256').update(supplied).digest();
    const expectedDigest = crypto.createHash('sha256').update(`Bearer ${token}`).digest();
    if (!crypto.timingSafeEqual(suppliedDigest, expectedDigest)) {
      try {
        await audit({ tool: 'http_auth', status: 'denied', method: req.method });
      } catch {
        return res.status(500).json({ error: 'Authorization audit logging failed' });
      }
      return res.status(401).json({ error: 'Unauthorized' });
    }
    next();
  });
  app.use(express.json({ limit: '1mb', strict: true }));

  app.all('/mcp', async (req, res) => {
    try {
      let transport;
      const sessionId = req.get('mcp-session-id');
      if (sessionId) {
        transport = sessions.get(sessionId)?.transport;
        if (!transport) return res.status(404).json({ error: 'MCP session not found' });
        sessions.get(sessionId).lastActivity = Date.now();
      } else if (req.method === 'POST' && req.body?.method === 'initialize') {
        let server;
        transport = new StreamableHTTPServerTransport({
          sessionIdGenerator: () => crypto.randomUUID(),
          onsessioninitialized: (id) => {
            sessions.set(id, { transport, server, lastActivity: Date.now() });
          },
        });
        server = makeMcpServer({ root: projectRoot, audit });
        transport.onclose = () => {
          for (const [id, session] of sessions) {
            if (session.transport === transport) sessions.delete(id);
          }
          void server.close();
        };
        await server.connect(transport);
      } else {
        return res.status(400).json({ error: 'A valid MCP initialize request or session ID is required' });
      }
      await transport.handleRequest(req, res, req.body);
    } catch (error) {
      const message = safeErrorMessage(error);
      await audit({ tool: 'mcp_http', status: 'error', error: error?.code ?? error?.name ?? 'Error' }).catch(() => {});
      if (!res.headersSent) res.status(500).json({ error: message });
    }
  });

  app.use(async (error, req, res, next) => {
    try {
      await audit({ tool: 'http_request', status: 'error', error: error?.type ?? error?.name ?? 'Error' });
    } catch {
      if (res.headersSent) return next(error);
      return res.status(500).json({ error: 'Request audit logging failed' });
    }
    if (res.headersSent) return next(error);
    return res.status(error?.type === 'entity.too.large' ? 413 : 400).json({ error: 'Invalid request' });
  });

  const cleanup = setInterval(() => {
    const cutoff = Date.now() - 60 * 60 * 1000;
    for (const [id, session] of sessions) {
      if (session.lastActivity < cutoff) {
        sessions.delete(id);
        void session.transport.close();
      }
    }
  }, 5 * 60 * 1000);
  cleanup.unref();
  app.locals.closeSessions = async () => {
    clearInterval(cleanup);
    await Promise.all([...sessions.values()].map(({ transport }) => transport.close()));
    sessions.clear();
  };
  return app;
}

function generateToken() {
  try {
    fs.writeFileSync(TOKEN_FILE, `${crypto.randomBytes(48).toString('base64url')}\n`, { flag: 'wx', mode: 0o600 });
  } catch (error) {
    if (error.code === 'EEXIST') throw new Error('Token file already exists; it was not overwritten.');
    throw error;
  }
  console.log('Created mcp-bridge/.mcp-token with owner-only permissions. The token value was not printed.');
}

function loadToken() {
  const environmentToken = process.env.MCP_BEARER_TOKEN?.trim();
  let token = environmentToken;
  if (!token) {
    try {
      token = fs.readFileSync(TOKEN_FILE, 'utf8').trim();
      if ((fs.statSync(TOKEN_FILE).mode & 0o077) !== 0) {
        throw new Error('mcp-bridge/.mcp-token must not be readable by group or other users.');
      }
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  if (!token || token.length < 32) {
    throw new Error('No valid bearer token found. Run `npm run token` or set MCP_BEARER_TOKEN in mcp-bridge/.env.');
  }
  return token;
}

async function startServer() {
  const host = process.env.MCP_HOST || '127.0.0.1';
  const port = Number(process.env.MCP_PORT || 3333);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('MCP_PORT must be a valid TCP port.');
  const app = createApp({ token: loadToken() });
  const httpServer = app.listen(port, host, () => {
    console.log(`Stickman MCP Bridge listening at http://${host}:${port}/mcp`);
  });
  const shutdown = async () => {
    await app.locals.closeSessions();
    httpServer.close(() => process.exit(0));
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    if (process.argv.includes('--generate-token')) generateToken();
    else await startServer();
  } catch (error) {
    console.error(safeErrorMessage(error));
    process.exitCode = 1;
  }
}
