import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { createApp } from '../server.js';

test('Streamable HTTP authenticates and safely exposes project tools', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'stickman-mcp-test-'));
  const logDir = path.join(root, 'logs');
  const token = crypto.randomBytes(48).toString('base64url');
  await fs.writeFile(path.join(root, 'README.md'), 'Test project file\n');
  await fs.writeFile(path.join(root, '.env'), 'MCP_SECRET=must-not-be-read\n');

  const app = createApp({ root, token, logDir });
  const httpServer = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    httpServer.once('listening', resolve);
    httpServer.once('error', reject);
  });
  const address = httpServer.address();
  const endpoint = `http://127.0.0.1:${address.port}/mcp`;
  let client;

  try {
    const denied = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    assert.equal(denied.status, 401);

    const transport = new StreamableHTTPClientTransport(new URL(endpoint), {
      requestInit: { headers: { Authorization: `Bearer ${token}` } },
    });
    client = new Client({ name: 'bridge-test', version: '1.0.0' });
    await client.connect(transport);

    const { tools } = await client.listTools();
    assert.ok(tools.some(({ name }) => name === 'project_read_file'));
    assert.ok(tools.some(({ name }) => name === 'project_create_file'));

    const read = await client.callTool({ name: 'project_read_file', arguments: { path: 'README.md' } });
    assert.match(read.content[0].text, /Test project file/);
    const digest = crypto.createHash('sha256').update('Test project file\n').digest('hex');
    assert.match(read.content[0].text, new RegExp(digest));

    const created = await client.callTool({
      name: 'project_create_file',
      arguments: { path: 'created-by-mcp.txt', content: 'created through MCP\n' },
    });
    assert.match(created.content[0].text, /Created created-by-mcp\.txt/);
    assert.equal(await fs.readFile(path.join(root, 'created-by-mcp.txt'), 'utf8'), 'created through MCP\n');

    const secret = await client.callTool({ name: 'project_read_file', arguments: { path: '.env' } });
    assert.equal(secret.isError, true);
    assert.doesNotMatch(secret.content[0].text, /MCP_SECRET/);

    const updateDenied = await client.callTool({
      name: 'project_update_file',
      arguments: { path: 'README.md', content: 'changed\n', approved: false, expectedSha256: digest },
    });
    assert.equal(updateDenied.isError, true);

    const updated = await client.callTool({
      name: 'project_update_file',
      arguments: { path: 'README.md', content: 'changed\n', approved: true, expectedSha256: digest },
    });
    assert.match(updated.content[0].text, /backup saved to/);
    assert.equal(await fs.readFile(path.join(root, 'README.md'), 'utf8'), 'changed\n');

    const log = await fs.readFile(path.join(logDir, 'operations.log'), 'utf8');
    assert.match(log, /"status":"denied"/);
    assert.match(log, /"tool":"project_update_file","status":"error"/);
    assert.doesNotMatch(log, /MCP_SECRET|must-not-be-read/);
  } finally {
    if (client) await client.close();
    await app.locals.closeSessions();
    await new Promise((resolve, reject) => httpServer.close((error) => error ? reject(error) : resolve()));
    await fs.rm(root, { recursive: true, force: true });
  }
});
