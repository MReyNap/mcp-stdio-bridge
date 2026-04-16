# MCP STDIO Bridge

STDIO bridge for remote MCP servers - connects Claude Desktop to hosted MCP servers.

## Installation

```bash
npm install -g @hubforexperts/mcp-stdio-bridge
```

Or use directly with npx:

```bash
npx @hubforexperts/mcp-stdio-bridge
```

## Usage

### Claude Desktop Configuration

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "confluence": {
      "command": "npx",
      "args": [
        "-y",
        "@hubforexperts/mcp-stdio-bridge"
      ],
      "env": {
        "MCP_SERVER_URL": "https://mcp.hubforexperts.de",
        "MCP_API_KEY": "your-api-key-here"
      }
    }
  }
}
```

### Environment Variables

- `MCP_SERVER_URL`: Remote MCP server URL (default: `https://mcp.hubforexperts.de`)
- `MCP_API_KEY`: API key for authentication (optional)

## How it works

```
Claude Desktop (STDIO) → mcp-bridge (this tool) → Remote MCP Server (HTTPS)
```

1. Claude Desktop starts the bridge via STDIO
2. Bridge receives JSON-RPC messages via stdin
3. Bridge forwards requests to remote MCP server via HTTPS
4. Bridge sends responses back to Claude via stdout

## Architecture

```
┌──────────────────┐
│ Claude Desktop   │
└────────┬─────────┘
         │ STDIO (stdin/stdout)
         ↓
┌────────────────────────────┐
│ @hubforexperts/            │
│ mcp-stdio-bridge           │
│                            │
│ • Reads from stdin         │
│ • Parses JSON-RPC          │
│ • Forwards to HTTPS        │
│ • Returns via stdout       │
└──────────┬─────────────────┘
           │ HTTPS
           ↓
  ┌────────────────────────┐
  │ mcp.hubforexperts.de   │
  │                        │
  │ Remote MCP Server      │
  │ (Docker + Nginx + SSL) │
  └────────┬───────────────┘
           │ HTTPS
           ↓
  ┌────────────────────────┐
  │ Confluence Cloud       │
  └────────────────────────┘
```

## Supported MCP Methods

- `initialize`
- `tools/list`
- `tools/call`

## License

MIT

## Author

Hub for Experts (https://hubforexperts.de)
