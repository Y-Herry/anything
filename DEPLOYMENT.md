# AnythingLLM Docker 一键部署指南

## 快速开始

### 1. 配置环境变量

编辑根目录的 `.env` 文件：

```bash
vim .env
```

配置以下必填项：

```env
# MCP Server 配置
ANYTHINGLLM_API_KEY=你的API密钥
MCP_AUTH_TOKEN=your-secure-token-here
```

### 2. 配置 AnythingLLM 主服务

`docker/.env` 已根据本地配置预设：

| 配置项 | 值 | 说明 |
|--------|-----|------|
| LLM_PROVIDER | generic-openai | 使用通用 OpenAI 兼容接口 |
| GENERIC_OPEN_AI_MODEL_PREF | mimo-v2.5-pro | 小米 MiMo 模型 |
| EMBEDDING_ENGINE | ollama | 使用本地 Ollama |
| EMBEDDING_MODEL_PREF | mxbai-embed-large:latest | 嵌入模型 |
| VECTOR_DB | lancedb | 向量数据库 |

**如需修改 LLM 配置：**

```bash
vim docker/.env
```

**生产环境建议设置密码：**

```bash
# 在 docker/.env 中添加
AUTH_TOKEN="your-secure-password"
```

### 3. 一键启动

```bash
docker-compose up -d
```

### 4. 查看服务状态

```bash
docker-compose ps
```

### 5. 查看日志

```bash
# 查看所有服务日志
docker-compose logs -f

# 查看特定服务日志
docker-compose logs -f anything-llm
docker-compose logs -f mcp-server
```

---

## 服务说明

| 服务 | 端口 | 说明 |
|------|------|------|
| anything-llm | 3001 | AnythingLLM 主服务（Web UI + API） |
| mcp-server | 3002 | MCP 服务（供外部调用） |

---

## 访问地址

- **AnythingLLM Web 界面**: http://localhost:3001
- **MCP 服务健康检查**: http://localhost:3002/health
- **MCP 服务工具列表**: http://localhost:3002/tools

---

## 获取 API Key

1. 访问 http://localhost:3001
2. 首次访问需要设置管理员账号
3. 进入 **Settings → Developer API**
4. 点击 **Generate API Key**
5. 复制生成的 Key 到 `.env` 文件的 `ANYTHINGLLM_API_KEY`

---

## 停止服务

```bash
# 停止所有服务
docker-compose down

# 停止并删除数据卷（谨慎使用）
docker-compose down -v
```

---

## 重新构建

```bash
# 重新构建并启动
docker-compose up -d --build

# 只重新构建某个服务
docker-compose up -d --build mcp-server
```

---

## 生产环境建议

### 1. 使用 Nginx 反向代理

```nginx
# /etc/nginx/conf.d/anythingllm.conf
server {
    listen 80;
    server_name your-domain.com;

    # AnythingLLM Web UI
    location / {
        proxy_pass http://localhost:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # MCP Server
    location /mcp/ {
        proxy_pass http://localhost:3002/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 2. 启用 HTTPS

使用 Let's Encrypt：

```bash
# 安装 certbot
sudo apt install certbot python3-certbot-nginx

# 获取证书
sudo certbot --nginx -d your-domain.com
```

### 3. 配置防火墙

```bash
# 只允许 80 和 443 端口
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

---

## 故障排查

### 检查服务状态

```bash
docker-compose ps
```

### 查看服务日志

```bash
docker-compose logs -f anything-llm
docker-compose logs -f mcp-server
```

### 进入容器调试

```bash
# 进入 AnythingLLM 容器
docker exec -it anythingllm /bin/sh

# 进入 MCP Server 容器
docker exec -it anythingllm-mcp /bin/sh
```

### 测试 MCP 服务

```bash
# 健康检查
curl http://localhost:3002/health

# 测试工具列表（需要 Auth Token）
curl -H "Authorization: Bearer your-mcp-auth-token" http://localhost:3002/tools
```

---

## 常见问题

### 1. MCP Server 启动失败

检查 `.env` 文件中的 `ANYTHINGLLM_API_KEY` 是否正确。

### 2. 无法连接到 AnythingLLM

确保 AnythingLLM 服务已启动并健康：

```bash
docker-compose ps
curl http://localhost:3001/api/ping
```

### 3. 端口被占用

修改 `docker-compose.yml` 中的端口映射：

```yaml
ports:
  - "3003:3001"  # 改为其他端口
```

---

## 更多配置

详细的 LLM 提供商配置请参考 `docker/.env.example` 文件或官方文档：
https://docs.anythingllm.com
