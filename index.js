#!/usr/bin/env node

/**
 * MCP STDIO → HTTP Bridge
 * Connects Claude Desktop (STDIO) to remote MCP Server (HTTP/SSE)
 */

const readline = require("readline");
const https = require("https");

const MCP_SERVER_URL = process.env.MCP_SERVER_URL || "https://mcp.hubforexperts.de";
const API_KEY = process.env.MCP_API_KEY || "";

// STDIO Interface
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false
});

// Send to STDOUT (Claude reads this)
function sendResponse(data) {
  process.stdout.write(JSON.stringify(data) + "\n");
}

// HTTP Request Helper
function makeRequest(method, path, body) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, MCP_SERVER_URL);
    const options = {
      method: method,
      headers: {
        "Content-Type": "application/json",
        ...(API_KEY ? { "Authorization": `Bearer ${API_KEY}` } : {})
      }
    };

    const req = https.request(url, options, (res) => {
      let data = "";
      res.on("data", (chunk) => { data += chunk; });
      res.on("end", () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          resolve({ error: "Invalid JSON response" });
        }
      });
    });

    req.on("error", (error) => {
      reject(error);
    });

    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
}

// Handle MCP Protocol Messages
async function handleMessage(message) {
  try {
    const request = JSON.parse(message);
    
    // MCP Protocol: tools/list
    if (request.method === "tools/list") {
      const response = await makeRequest("POST", "/message", request);
      sendResponse(response);
      return;
    }

    // MCP Protocol: tools/call
    if (request.method === "tools/call") {
      const response = await makeRequest("POST", "/message", request);
      sendResponse(response);
      return;
    }

    // MCP Protocol: initialize
    if (request.method === "initialize") {
      sendResponse({
        jsonrpc: "2.0",
        id: request.id,
        result: {
          protocolVersion: "0.1.0",
          serverInfo: {
            name: "mcp-stdio-bridge",
            version: "1.0.0"
          },
          capabilities: {
            tools: {}
          }
        }
      });
      return;
    }

    // Unknown method
    sendResponse({
      jsonrpc: "2.0",
      id: request.id,
      error: {
        code: -32601,
        message: "Method not found"
      }
    });

  } catch (error) {
    sendResponse({
      jsonrpc: "2.0",
      error: {
        code: -32700,
        message: "Parse error: " + error.message
      }
    });
  }
}

// Start listening to STDIN
console.error("[mcp-stdio-bridge] Starting bridge to " + MCP_SERVER_URL);

rl.on("line", (line) => {
  if (line.trim()) {
    handleMessage(line);
  }
});

rl.on("close", () => {
  console.error("[mcp-stdio-bridge] Bridge closed");
  process.exit(0);
});

// Handle termination
process.on("SIGINT", () => {
  console.error("[mcp-stdio-bridge] Received SIGINT, exiting...");
  process.exit(0);
});

process.on("SIGTERM", () => {
  console.error("[mcp-stdio-bridge] Received SIGTERM, exiting...");
  process.exit(0);
});
