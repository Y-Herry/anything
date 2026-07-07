#!/usr/bin/env node

/**
 * AnythingLLM MCP Server (HTTP/SSE Mode)
 *
 * 用于生产环境部署，支持远程客户端通过 HTTP/SSE 调用
 *
 * Environment variables:
 *   ANYTHINGLLM_BASE_URL  - AnythingLLM server URL (default: http://localhost:3001)
 *   ANYTHINGLLM_API_KEY   - AnythingLLM Developer API key (required)
 *   MCP_SERVER_PORT       - MCP server port (default: 3002)
 *   MCP_AUTH_TOKEN        - 可选的访问令牌，用于验证客户端身份
 */

import 'dotenv/config';
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { registerTools } from "./tools.js";
import express from "express";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.MCP_SERVER_PORT || 3002;
const AUTH_TOKEN = process.env.MCP_AUTH_TOKEN || null;

// 创建 MCP 服务器实例
const server = new McpServer({
  name: "anythingllm",
  version: "1.0.0",
});

// 注册所有工具
registerTools(server);

// 可选的认证中间件
function authMiddleware(req, res, next) {
  if (!AUTH_TOKEN) return next();

  const token = req.headers.authorization?.replace("Bearer ", "") ||
                req.query.token;

  if (token !== AUTH_TOKEN) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  next();
}

// SSE 连接端点
app.get("/sse", authMiddleware, async (req, res) => {
  console.log(`[${new Date().toISOString()}] New SSE connection from ${req.ip}`);

  const transport = new SSEServerTransport("/messages", res);
  await server.connect(transport);

  req.on("close", () => {
    console.log(`[${new Date().toISOString()}] SSE connection closed`);
  });
});

// 消息接收端点
app.post("/messages", authMiddleware, async (req, res) => {
  // SSEServerTransport 会处理消息路由
  res.status(200).json({ received: true });
});

// 健康检查端点
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    server: "anythingllm-mcp",
    version: "1.0.0",
    timestamp: new Date().toISOString()
  });
});

// 工具列表端点（方便调试）
app.get("/tools", authMiddleware, async (req, res) => {
  try {
    const { tools } = await server.listTools();
    res.json({ tools });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║           AnythingLLM MCP Server (HTTP/SSE Mode)              ║
╠═══════════════════════════════════════════════════════════════╣
║  Server URL:    http://localhost:${PORT}                          ║
║  SSE Endpoint:  http://localhost:${PORT}/sse                     ║
║  Health Check:  http://localhost:${PORT}/health                   ║
║  Auth Required: ${AUTH_TOKEN ? 'Yes (Bearer token)' : 'No'}                          ║
╚═══════════════════════════════════════════════════════════════╝
  `);
});
