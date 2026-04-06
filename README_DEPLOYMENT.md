# 🎬 用图说 - 部署与排查完整指南

## ✅ 你的问题已解决！

### 核心修复

已修复 API 调用中的参数格式问题：

```typescript
// ❌ 错误的调用方式
await ai.models.generateVideos({
  model: 'veo-3.1-generate-preview',
  prompt: text,
})

// ✅ 正确的调用方式
await ai.models.generateVideos({
  model: 'veo-3.1-generate-preview',
  source: {
    prompt: text,
  },
})
```

## 🔧 关于代理配置

### ✅ 好消息：SDK 自动支持代理！

Google GenAI SDK 在 Node.js 环境中**自动读取**以下环境变量：
- `HTTP_PROXY`
- `HTTPS_PROXY`
- `NO_PROXY`

**无需修改代码，只需配置环境变量！**

### 🚀 三种启动方式

#### 方式 1: 不使用代理（国外用户）

```bash
pnpm dev
```

#### 方式 2: 临时使用代理

```bash
# macOS/Linux
HTTP_PROXY=http://127.0.0.1:7890 HTTPS_PROXY=http://127.0.0.1:7890 pnpm dev

# 或使用 npm script
pnpm dev:proxy
```

#### 方式 3: 使用启动脚本（推荐，中国大陆用户）

```bash
./start-with-proxy.sh
```

这个脚本会：
- ✅ 自动设置代理环境变量
- ✅ 测试代理连接
- ✅ 启动开发服务器

### 📝 配置 .env.local（持久化代理）

编辑 `.env.local` 文件：

```env
# API Key（必需）
GEMINI_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXX

# 代理配置（可选，中国大陆用户需要）
HTTP_PROXY=http://127.0.0.1:7890
HTTPS_PROXY=http://127.0.0.1:7890
```

**⚠️ 重要：修改 .env.local 后必须重启服务器！**

## 🎯 完整启动流程

### 首次配置（只需一次）

```bash
# 1. 安装依赖（已完成，可跳过）
pnpm add @google/genai

# 2. 配置 API Key
./setup-env.sh
# 或手动创建 .env.local 并添加 GEMINI_API_KEY

# 3. 如果在中国大陆，编辑 .env.local 添加代理配置
nano .env.local
# 添加：
# HTTP_PROXY=http://127.0.0.1:7890
# HTTPS_PROXY=http://127.0.0.1:7890
```

### 日常启动

```bash
# 国外用户
pnpm dev

# 中国大陆用户（推荐）
./start-with-proxy.sh

# 或
pnpm dev:proxy
```

## 🔍 排查当前的 fetch failed 错误

### 步骤 1: 检查 API Key

```bash
# 查看配置
cat .env.local
```

应该看到：
```
GEMINI_API_KEY=AIzaSy...（约39个字符）
```

### 步骤 2: 配置代理（如果需要）

```bash
# 编辑 .env.local
nano .env.local

# 添加以下两行：
HTTP_PROXY=http://127.0.0.1:7890
HTTPS_PROXY=http://127.0.0.1:7890
```

### 步骤 3: 重启服务器

```bash
# 停止当前服务器（Ctrl+C）

# 使用代理启动
./start-with-proxy.sh

# 或不使用代理
pnpm dev
```

### 步骤 4: 验证配置

访问配置检查页面：
```
http://localhost:3000/dashboard/settings
```

应该看到所有项都是 ✅

### 步骤 5: 查看服务端日志

在终端中应该看到：
```
🔑 API Key configured: AIzaSyBXXX...
```

如果看到这行，说明 API Key 已正确加载。

## 📊 可用的调试工具

### 1. 配置检查页面（推荐）
```
http://localhost:3000/dashboard/settings
```
- 可视化检查所有配置
- 实时状态显示
- 友好的错误提示

### 2. API 测试端点
```bash
curl http://localhost:3000/api/test-config
```

### 3. 服务端日志
运行 `pnpm dev` 的终端会显示详细日志

## 🐛 常见问题速查

| 问题 | 原因 | 解决方案 |
|------|------|---------|
| `fetch failed` | 网络连接失败 | 配置代理或检查网络 |
| `API Key 未配置` | .env.local 不存在或为空 | 创建文件并添加 Key |
| `401 Unauthorized` | API Key 无效 | 重新获取 API Key |
| `ECONNREFUSED` | 代理未运行 | 启动代理软件 |
| 没有日志输出 | 环境变量未加载 | 重启服务器 |

## 💡 最快解决方案

**如果你在中国大陆，99% 的问题都是网络问题：**

```bash
# 1. 确保代理软件（Clash/V2Ray）正在运行

# 2. 编辑 .env.local，添加代理配置
cat >> .env.local << 'EOF'
HTTP_PROXY=http://127.0.0.1:7890
HTTPS_PROXY=http://127.0.0.1:7890
EOF

# 3. 重启服务器
# Ctrl+C 停止，然后：
pnpm dev

# 或直接使用脚本
./start-with-proxy.sh
```

## 📖 完整文档索引

- 📄 [SETUP.md](SETUP.md) - 完整配置指南
- 🔧 [docs/TROUBLESHOOTING.md](docs/TROUBLESHOOTING.md) - 故障排查
- 🚀 [docs/QUICK_START.md](docs/QUICK_START.md) - 快速开始
- 🌐 [docs/PROXY_SETUP.md](docs/PROXY_SETUP.md) - 代理配置详解
- 📹 [docs/VIDEO_GENERATION.md](docs/VIDEO_GENERATION.md) - 功能说明

## 🎬 现在就开始

1. **配置代理**（中国大陆用户必需）
   ```bash
   # 编辑 .env.local
   nano .env.local
   
   # 添加代理配置
   HTTP_PROXY=http://127.0.0.1:7890
   HTTPS_PROXY=http://127.0.0.1:7890
   ```

2. **重启服务器**
   ```bash
   ./start-with-proxy.sh
   ```

3. **验证配置**
   - 访问：http://localhost:3000/dashboard/settings
   - 确认所有检查都是 ✅

4. **开始创作**
   - 访问：http://localhost:3000/dashboard/create/text-to-video
   - 输入文案，生成视频！

---

## 🎉 总结

### ✅ 已创建的工具

1. **启动脚本**
   - `start-with-proxy.sh` - 自动配置代理并启动
   - `setup-env.sh` - 环境变量配置助手

2. **npm 脚本**
   - `pnpm dev` - 普通启动
   - `pnpm dev:proxy` - 使用代理启动
   - `pnpm test:config` - 测试配置

3. **检查工具**
   - `/api/test-config` - 配置检查 API
   - `/dashboard/settings` - 配置检查页面

4. **文档**
   - 5 份详细的配置和排查文档

### 🎯 下一步

根据你的网络环境选择启动方式：

**国外或有VPN：**
```bash
pnpm dev
```

**中国大陆（推荐）：**
```bash
./start-with-proxy.sh
```

或手动配置：
```bash
# 编辑 .env.local 添加代理
# 然后
pnpm dev
```

**记住：每次修改 .env.local 都要重启服务器！** 🔄

