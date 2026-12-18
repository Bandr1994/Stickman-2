# Stickman MCP Bridge

An authenticated, project-scoped MCP server using Streamable HTTP. It binds to
localhost by default and does not expose a public network listener. It never
reads known secret paths, and its terminal and write tools apply additional
approval and command restrictions.

## Requirements

- Node.js 18 or later
- npm

## Install and start

From `mcp-bridge/`:

```sh
npm ci
npm run token
npm start
```

`npm run token` creates `mcp-bridge/.mcp-token` with owner-only permissions,
refuses to overwrite an existing token, and does not print the value. Keep the
file private; it is ignored by Git. Alternatively, set `MCP_BEARER_TOKEN` in
`mcp-bridge/.env` (copy `.env.example`) or in the process environment. A token
must contain at least 32 characters.

The default endpoint is `http://127.0.0.1:3333/mcp`. Set `MCP_HOST` and
`MCP_PORT` to change the listener. Keep Codespaces port visibility **Private**;
do not bind or forward this service publicly. Check the actual forwarding
visibility in the Ports panel before sharing a forwarded URL.

## VS Code MCP client

The repository includes `.vscode/mcp.json` for clients that support project
MCP configuration and Streamable HTTP. Start the bridge, then choose
**MCP: List Servers** / **Start** in VS Code. When prompted, paste the token
from `mcp-bridge/.mcp-token`; VS Code asks for it as a password and does not
store it in the project configuration.

For another HTTP MCP client, configure:

- URL: `http://127.0.0.1:3333/mcp`
- Header: `Authorization: Bearer <token>`
- Transport: Streamable HTTP

In Codespaces, use the workspace-local endpoint from the remote extension
host, or the forwarded URL only after verifying that its port visibility is
Private. A configuration file alone does not establish a connection; verify
the server handshake and list the tools in the client.

## Tools and safeguards

- `project_list_files`, `project_read_file`: project-only listing and UTF-8 reads.
- `project_create_file`: creates new files only; existing files are never replaced.
- `project_update_file`: requires `approved: true` and the current file's
  SHA-256; saves a timestamped backup before writing.
- `terminal_run`: fixed safe commands only (`git` status/diff, repository tests,
  bridge tests/check). It does not expose a shell.
- `dependency_install`: installs named npm dependencies in this bridge only,
  requires `approved: true`, disables lifecycle scripts, and backs up manifests.
- `git_status`, `run_project_tests`, `run_project_build`: read-only status,
  test suites, and an explicitly approved film build.
- `operation_logs`: reads the latest audit entries.

The bridge does not provide a file-deletion tool. Build operations can change
generated outputs and therefore require explicit approval. Known secret paths
such as `.env`, `.mcp-token`, `.git`, `node_modules`, credential/token files,
and private-key files are denied or hidden. Audit logs contain operation
metadata, not file contents or authorization headers.

## Checks

```sh
npm run check
npm test
```

Logs are written to `mcp-bridge/logs/operations.log` and are excluded from Git.
Backups created by approved file updates are stored under the ignored
`.mcp-backups/` directory at the project root.
