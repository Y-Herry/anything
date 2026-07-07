# AnythingLLM MCP 服务调用指南

本文档说明如何在其他项目中调用 AnythingLLM MCP 服务。

---

## 一、服务信息

| 项目 | 值 |
|------|-----|
| 服务地址 | `http://your-server:3002` |
| SSE 端点 | `/sse` |
| 健康检查 | `/health` |
| 工具列表 | `/tools` |
| 认证方式 | Bearer Token |

---

## 二、可用工具

| 工具名 | 参数 | 说明 |
|--------|------|------|
| `anythingllm_chat` | `workspace`, `message`, `mode`, `sessionId`, `reset` | 发送消息到工作区 |
| `anythingllm_agent` | `workspace`, `message`, `sessionId` | 调用 Agent 执行任务 |
| `anythingllm_vector_search` | `workspace`, `query`, `topN`, `scoreThreshold` | 向量相似度搜索 |
| `anythingllm_list_workspaces` | 无 | 列出所有工作区 |
| `anythingllm_get_workspace` | `slug` | 获取工作区详情 |
| `anythingllm_list_documents` | `slug` | 列出工作区文档 |
| `anythingllm_reset_chat` | `workspace`, `sessionId` | 重置聊天历史 |

---

## 三、调用示例

### 3.1 Node.js

#### 安装依赖

```bash
npm install @modelcontextprotocol/sdk
```

#### 调用代码

```javascript
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";

// 配置
const MCP_SERVER_URL = "http://your-server:3002/sse";
const MCP_AUTH_TOKEN = "";

// 创建客户端
async function createMCPClient() {
  const transport = new SSEClientTransport(
    new URL(MCP_SERVER_URL),
    {
      requestInit: {
        headers: {
          Authorization: `Bearer ${MCP_AUTH_TOKEN}`,
        },
      },
    }
  );

  const client = new Client({ name: "my-app", version: "1.0.0" });
  await client.connect(transport);
  return client;
}

// 调用聊天
async function chat(workspace, message, mode = "chat") {
  const client = await createMCPClient();

  try {
    const result = await client.callTool({
      name: "anythingllm_chat",
      arguments: {
        workspace,
        message,
        mode,
      },
    });

    return result.content[0].text;
  } finally {
    await client.close();
  }
}

// 列出工作区
async function listWorkspaces() {
  const client = await createMCPClient();

  try {
    const result = await client.callTool({
      name: "anythingllm_list_workspaces",
      arguments: {},
    });

    return result.content[0].text;
  } finally {
    await client.close();
  }
}

// 使用示例
const response = await chat("my-workspace", "你好，请介绍一下自己");
console.log(response);
```

---

### 3.2 Python

#### 安装依赖

```bash
pip install mcp
```

#### 调用代码

```python
import asyncio
from mcp import ClientSession
from mcp.client.sse import sse_client

# 配置
MCP_SERVER_URL = "http://your-server:3002/sse"
MCP_AUTH_TOKEN = ""

async def create_mcp_client():
    """创建 MCP 客户端连接"""
    headers = {
        "Authorization": f"Bearer {MCP_AUTH_TOKEN}"
    }

    read_stream, write_stream = await sse_client(
        url=MCP_SERVER_URL,
        headers=headers
    )

    session = ClientSession(read_stream, write_stream)
    await session.initialize()
    return session

async def chat(workspace: str, message: str, mode: str = "chat") -> str:
    """发送聊天消息"""
    session = await create_mcp_client()

    try:
        result = await session.call_tool(
            "anythingllm_chat",
            arguments={
                "workspace": workspace,
                "message": message,
                "mode": mode
            }
        )

        return result.content[0].text
    finally:
        await session.close()

async def list_workspaces() -> str:
    """列出所有工作区"""
    session = await create_mcp_client()

    try:
        result = await session.call_tool(
            "anythingllm_list_workspaces",
            arguments={}
        )

        return result.content[0].text
    finally:
        await session.close()

async def vector_search(workspace: str, query: str, top_n: int = 4) -> str:
    """向量搜索"""
    session = await create_mcp_client()

    try:
        result = await session.call_tool(
            "anythingllm_vector_search",
            arguments={
                "workspace": workspace,
                "query": query,
                "topN": top_n
            }
        )

        return result.content[0].text
    finally:
        await session.close()

# 使用示例
async def main():
    response = await chat("my-workspace", "你好")
    print(response)

    workspaces = await list_workspaces()
    print(workspaces)

asyncio.run(main())
```

---

### 3.3 cURL（HTTP 直接调用）

#### 健康检查

```bash
curl http://your-server:3002/health
```

#### 列出工具

```bash
curl -H "Authorization: Bearer your-mcp-auth-token" \
     http://your-server:3002/tools
```

#### 通过 SSE 调用

```bash
# 建立 SSE 连接
curl -N -H "Authorization: Bearer your-mcp-auth-token" \
     http://your-server:3002/sse

# 发送消息（在另一个终端）
curl -X POST http://your-server:3002/messages \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer your-mcp-auth-token" \
     -d '{
       "jsonrpc": "2.0",
       "id": 1,
       "method": "tools/call",
       "params": {
         "name": "anythingllm_chat",
         "arguments": {
           "workspace": "my-workspace",
           "message": "你好",
           "mode": "chat"
         }
       }
     }'
```

---

### 3.4 Java

```java
// 使用 MCP Java SDK
// https://github.com/modelcontextprotocol/java-sdk

import io.modelcontextprotocol.client.McpClient;
import io.modelcontextprotocol.client.transport.HttpClientSseTransport;
import io.modelcontextprotocol.spec.McpSchema.*;

public class AnythingLLMClient {
    private final McpClient client;

    public AnythingLLMClient(String serverUrl, String authToken) {
        var transport = HttpClientSseTransport.builder()
            .url(serverUrl + "/sse")
            .header("Authorization", "Bearer " + authToken)
            .build();

        this.client = McpClient.sync(transport).build();
        this.client.initialize();
    }

    public String chat(String workspace, String message, String mode) {
        var result = this.client.callTool(
            new CallToolRequest(
                "anythingllm_chat",
                Map.of(
                    "workspace", workspace,
                    "message", message,
                    "mode", mode
                )
            )
        );

        return result.content().get(0).text();
    }

    public void close() {
        this.client.close();
    }
}
```

---

### 3.5 Go

```go
package main

import (
    "context"
    "fmt"
    "log"

    "github.com/mark3labs/mcp-go/client"
    "github.com/mark3labs/mcp-go/mcp"
)

func main() {
    // 创建 SSE 客户端
    c, err := client.NewSSEMCPClient(
        "http://your-server:3002/sse",
        client.WithHeaders(map[string]string{
            "Authorization": "Bearer your-mcp-auth-token",
        }),
    )
    if err != nil {
        log.Fatal(err)
    }

    ctx := context.Background()

    // 启动客户端
    if err := c.Start(ctx); err != nil {
        log.Fatal(err)
    }
    defer c.Close()

    // 初始化
    initReq := mcp.InitializeRequest{}
    initReq.Params.ProtocolVersion = "2024-11-05"
    initReq.Params.ClientInfo = mcp.Implementation{
        Name:    "my-go-app",
        Version: "1.0.0",
    }

    _, err = c.Initialize(ctx, initReq)
    if err != nil {
        log.Fatal(err)
    }

    // 调用工具
    req := mcp.CallToolRequest{}
    req.Params.Name = "anythingllm_chat"
    req.Params.Arguments = map[string]interface{}{
        "workspace": "my-workspace",
        "message":   "你好",
        "mode":      "chat",
    }

    result, err := c.CallTool(ctx, req)
    if err != nil {
        log.Fatal(err)
    }

    fmt.Println(result.Content[0].TextContent.Text)
}
```

---

## 四、参数详解

### 4.1 anythingllm_chat

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `workspace` | string | ✅ | - | 工作区 slug |
| `message` | string | ✅ | - | 消息内容 |
| `mode` | string | ❌ | workspace设置 | `chat` / `query` / `automatic` |
| `sessionId` | string | ❌ | 默认会话 | 会话 ID |
| `reset` | boolean | ❌ | false | 是否重置聊天历史 |

**模式说明：**

| 模式 | 说明 |
|------|------|
| `chat` | 通用聊天，结合 LLM 知识和文档上下文 |
| `query` | 严格 RAG，仅基于已上传文档回答 |
| `automatic` | Agent 模式，支持工具调用 |

### 4.2 anythingllm_vector_search

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `workspace` | string | ✅ | - | 工作区 slug |
| `query` | string | ✅ | - | 搜索查询 |
| `topN` | integer | ❌ | 4 | 返回结果数量 (1-20) |
| `scoreThreshold` | float | ❌ | workspace设置 | 最低相似度分数 (0-1) |

### 4.3 anythingllm_agent

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| `workspace` | string | ✅ | - | 工作区 slug |
| `message` | string | ✅ | - | 任务描述 |
| `sessionId` | string | ❌ | 默认会话 | 会话 ID |

---

## 五、返回值格式

### 成功响应

```json
{
  "content": [
    {
      "type": "text",
      "text": "LLM 的回复内容..."
    }
  ]
}
```

### 错误响应

```json
{
  "content": [
    {
      "type": "text",
      "text": "Error: 具体错误信息"
    }
  ],
  "isError": true
}
```

---

## 六、错误处理

| HTTP 状态码 | 说明 | 处理方式 |
|-------------|------|----------|
| 200 | 成功 | 正常处理 |
| 401 | 未授权 | 检查 Auth Token |
| 404 | 工作区不存在 | 检查 workspace slug |
| 500 | 服务器错误 | 查看服务日志 |

---

## 七、最佳实践

### 7.1 连接池管理

```javascript
// 复用客户端连接
class MCPClientPool {
  constructor(serverUrl, authToken, poolSize = 5) {
    this.serverUrl = serverUrl;
    this.authToken = authToken;
    this.pool = [];
    this.poolSize = poolSize;
  }

  async getClient() {
    if (this.pool.length > 0) {
      return this.pool.pop();
    }
    return this.createClient();
  }

  async createClient() {
    const transport = new SSEClientTransport(
      new URL(this.serverUrl),
      {
        requestInit: {
          headers: { Authorization: `Bearer ${this.authToken}` }
        }
      }
    );

    const client = new Client({ name: "pool-client", version: "1.0.0" });
    await client.connect(transport);
    return client;
  }

  releaseClient(client) {
    if (this.pool.length < this.poolSize) {
      this.pool.push(client);
    } else {
      client.close();
    }
  }
}
```

### 7.2 重试机制

```javascript
async function callWithRetry(fn, maxRetries = 3, delay = 1000) {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      if (i === maxRetries - 1) throw error;
      await new Promise(resolve => setTimeout(resolve, delay * (i + 1)));
    }
  }
}

// 使用
const result = await callWithRetry(() =>
  client.callTool({
    name: "anythingllm_chat",
    arguments: { workspace: "my-workspace", message: "你好" }
  })
);
```

### 7.3 超时控制

```javascript
async function callWithTimeout(fn, timeout = 30000) {
  return Promise.race([
    fn(),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error("Request timeout")), timeout)
    )
  ]);
}
```

---

## 八、部署清单

### 服务端

- [ ] 部署 AnythingLLM 服务
- [ ] 部署 MCP Server
- [ ] 配置 `MCP_AUTH_TOKEN`
- [ ] 开放 3002 端口
- [ ] 配置 HTTPS（推荐）

### 客户端

- [ ] 获取 MCP Server 地址
- [ ] 获取 Auth Token
- [ ] 安装 MCP SDK
- [ ] 实现错误处理和重试逻辑
- [ ] 测试连接和工具调用

---

## 九、故障排查

### 连接失败

```bash
# 检查服务是否运行
curl http://your-server:3002/health

# 检查网络连通性
ping your-server

# 检查端口是否开放
telnet your-server 3002
```

### 认证失败

```bash
# 测试 Token 是否有效
curl -H "Authorization: Bearer your-token" http://your-server:3002/tools
```

### 工具调用失败

1. 检查 `workspace` slug 是否正确
2. 检查 AnythingLLM 服务是否正常
3. 查看 MCP Server 日志

---

## 十、联系支持

如有问题，请提供以下信息：

1. 错误信息
2. 请求参数
3. 服务日志
4. 网络环境说明

---

## 附录：快速测试脚本

### Node.js 测试脚本

```javascript
// test-mcp.mjs
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { SSEClientTransport } from "@modelcontextprotocol/sdk/client/sse.js";

const MCP_URL = process.env.MCP_URL || "http://localhost:3002/sse";
const MCP_TOKEN = process.env.MCP_TOKEN || "";

async function test() {
  console.log("Connecting to:", MCP_URL);

  const transport = new SSEClientTransport(
    new URL(MCP_URL),
    {
      requestInit: {
        headers: MCP_TOKEN ? { Authorization: `Bearer ${MCP_TOKEN}` } : {}
      }
    }
  );

  const client = new Client({ name: "test-client", version: "1.0.0" });
  await client.connect(transport);

  console.log("Connected!");

  // 列出工具
  const { tools } = await client.listTools();
  console.log("Available tools:", tools.map(t => t.name));

  // 测试列出工作区
  const result = await client.callTool({
    name: "anythingllm_list_workspaces",
    arguments: {}
  });

  console.log("Workspaces:", result.content[0].text);

  await client.close();
  console.log("Done!");
}

test().catch(console.error);
```

运行测试：

```bash
MCP_URL=http://your-server:3002/sse \
MCP_TOKEN=your-token \
node test-mcp.mjs
```
