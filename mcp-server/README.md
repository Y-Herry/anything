# AnythingLLM MCP Server

将 AnythingLLM 的核心能力（聊天、RAG 查询、Agent 代理、向量搜索）封装为 MCP (Model Context Protocol) 服务，供 Claude Desktop、Cursor 等 MCP 客户端调用。

## 功能 (Tools)

| Tool | 说明 |
|---|---|
| `anythingllm_chat` | 发送消息，支持 `chat`/`query`/`automatic` 三种模式 |
| `anythingllm_agent` | 调用 Agent 执行复杂任务（网页搜索、文档摘要等） |
| `anythingllm_vector_search` | 原始向量相似度搜索（纯 RAG，无 LLM 处理） |
| `anythingllm_list_workspaces` | 列出所有工作区 |
| `anythingllm_get_workspace` | 获取工作区详情（含文档列表） |
| `anythingllm_list_documents` | 列出工作区中的已嵌入文档 |
| `anythingllm_reset_chat` | 重置指定会话的聊天历史 |

### Chat 模式说明

- **`chat`**：通用聊天模式，结合 LLM 通用知识和文档嵌入上下文
- **`query`**：严格 RAG 模式，仅基于已嵌入的文档回答，无相关文档时拒绝回答
- **`automatic`**：自动模式，支持工具调用（如果 LLM 提供商支持）

## 安装

```bash
cd mcp-server
npm install
```

## 配置

需要两个环境变量：

| 变量 | 说明 | 默认值 |
|---|---|---|
| `ANYTHINGLLM_BASE_URL` | AnythingLLM 服务地址 | `http://localhost:3001` |
| `ANYTHINGLLM_API_KEY` | Developer API Key | （必填） |

### 获取 API Key

1. 启动 AnythingLLM 服务
2. 在管理后台 → Settings → Developer API 生成 Key
3. 或调用 `POST /api/system/generate-api-key`

## MCP 客户端配置

### Claude Desktop

编辑 `~/Library/Application Support/Claude/claude_desktop_config.json`：

```json
{
  "mcpServers": {
    "anythingllm": {
      "command": "node",
      "args": ["/path/to/anything-llm/mcp-server/index.js"],
      "env": {
        "ANYTHINGLLM_BASE_URL": "http://localhost:3001",
        "ANYTHINGLLM_API_KEY": "your-api-key-here"
      }
    }
  }
}
```

### Cursor

编辑 `.cursor/mcp.json`：

```json
{
  "mcpServers": {
    "anythingllm": {
      "command": "node",
      "args": ["/path/to/anything-llm/mcp-server/index.js"],
      "env": {
        "ANYTHINGLLM_BASE_URL": "http://localhost:3001",
        "ANYTHINGLLM_API_KEY": "your-api-key-here"
      }
    }
  }
}
```

## 生产环境部署

### HTTP/SSE 模式部署（推荐）

对于生产环境，建议使用 HTTP/SSE 模式，支持远程调用和多客户端共享。

#### 1. 配置环境变量

编辑 `.env` 文件：

```env
ANYTHINGLLM_BASE_URL=http://your-anythingllm-server:3001
ANYTHINGLLM_API_KEY=your-api-key
MCP_SERVER_PORT=3002
MCP_AUTH_TOKEN=""
```

#### 2. 启动 HTTP 服务

```bash
npm run start:http
```

服务启动后：
- SSE 端点：`http://localhost:3002/sse`
- 健康检查：`http://localhost:3002/health`
- 工具列表：`http://localhost:3002/tools`

#### 3. Docker 部署

```bash
# 构建镜像
docker build -t anythingllm-mcp .

# 运行容器
docker run -d \
  --name anythingllm-mcp \
  -p 3002:3002 \
  -e ANYTHINGLLM_BASE_URL=http://your-anythingllm-server:3001 \
  -e ANYTHINGLLM_API_KEY=your-api-key \
  -e MCP_AUTH_TOKEN=your-secure-token \
  anythingllm-mcp
```

或使用 Docker Compose：

```bash
# 编辑 .env 文件后
docker-compose up -d
```

#### 4. 客户端调用示例（HTTP/SSE 模式）

```javascript
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";

const transport = new SSEClientTransport(
  new URL("http://your-server:3002/sse"),
  {
    requestInit: {
      headers: {
        Authorization: "Bearer your-mcp-auth-token"
      }
    }
  }
);

const client = new Client({ name: "my-app", version: "1.0.0" });
await client.connect(transport);

const result = await client.callTool({
  name: "anythingllm_chat",
  arguments: {
    workspace: "my-workspace",
    message: "你好",
    mode: "chat"
  }
});

console.log(result.content[0].text);
await client.close();
```

---

## 测试

### 使用 MCP Inspector

```bash
cd mcp-server
ANYTHINGLLM_API_KEY=your-key npx @modelcontextprotocol/inspector node index.js
```

### 手动测试

```bash
# 列出工作区
echo '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"anythingllm_list_workspaces","arguments":{}}}' | ANYTHINGLLM_API_KEY=your-key node index.js

# RAG 查询
echo '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"anythingllm_chat","arguments":{"workspace":"my-workspace","message":"What is this document about?","mode":"query"}}}' | ANYTHINGLLM_API_KEY=your-key node index.js
```

## 使用示例

在 Claude Desktop 中可以直接说：

- "用 anythingllm 查询 my-workspace 中关于产品定价的信息"
- "列出所有可用的 AnythingLLM 工作区"
- "让 anythingllm 的 agent 搜索最新的行业新闻并总结"

Claude 会自动调用对应的 MCP tool。
