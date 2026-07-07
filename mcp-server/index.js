#!/usr/bin/env node

/**
 * AnythingLLM MCP Server
 *
 * Exposes AnythingLLM's chat, query, agent, and RAG capabilities
 * as MCP tools via stdio transport.
 *
 * Environment variables:
 *   ANYTHINGLLM_BASE_URL  - AnythingLLM server URL (default: http://localhost:3001)
 *   ANYTHINGLLM_API_KEY   - AnythingLLM Developer API key (required)
 */

import 'dotenv/config';
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { registerTools } from "./tools.js";

const server = new McpServer({
  name: "anythingllm",
  version: "1.0.0",
});

// Register all tools
registerTools(server);

// Start stdio transport
const transport = new StdioServerTransport();
await server.connect(transport);
