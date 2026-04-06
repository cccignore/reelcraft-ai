# 🌐 代理配置指南

## 概述

Google GenAI SDK 在 Node.js 环境中**自动支持**标准的 HTTP/HTTPS 代理环境变量。

如果你在中国大陆或其他受限网络环境中，可以通过配置代理来访问 Google API。

## ✅ 支持的环境变量

SDK 会自动读取以下环境变量：

- `HTTP_PROXY` - HTTP 请求代理
- `HTTPS_PROXY` - HTTPS 请求代理（推荐）
- `NO_PROXY` - 不使用代理的域名列表

## 🔧 配置方法

### 方法 1: 在启动命令中设置（推荐）

#### macOS / Linux

```bash
# 设置代理并启动
HTTP_PROXY=http://127.0.0.1:7890 HTTPS_PROXY=http://127.0.0.1:7890 pnpm dev

# 或者先导出环境变量
export HTTP_PROXY=http://127.0.0.1:7890
export HTTPS_PROXY=http://127.0.0.1:7890
pnpm dev
```

#### Windows PowerShell

```powershell
# 设置环境变量
$env:HTTP_PROXY="http://127.0.0.1:7890"
$env:HTTPS_PROXY="http://127.0.0.1:7890"

# 启动项目
pnpm dev
```

#### Windows CMD

```cmd
set HTTP_PROXY=http://127.0.0.1:7890
set HTTPS_PROXY=http://127.0.0.1:7890
pnpm dev
```

### 方法 2: 添加到 .env.local（持久化）

编辑 `.env.local` 文件：

```env
# Gemini API Key
GEMINI_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXX

# HTTP 代理配置
HTTP_PROXY=http://127.0.0.1:7890
HTTPS_PROXY=http://127.0.0.1:7890

# 可选：不使用代理的域名
NO_PROXY=localhost,127.0.0.1
```

**然后重启服务器：**
```bash
# Ctrl+C 停止
pnpm dev
```

### 方法 3: 创建启动脚本

创建 `start-with-proxy.sh`：

```bash
#!/bin/bash
export HTTP_PROXY=http://127.0.0.1:7890
export HTTPS_PROXY=http://127.0.0.1:7890
pnpm dev
```

使用：
```bash
chmod +x start-with-proxy.sh
./start-with-proxy.sh
```

## 🔍 验证代理配置

### 1. 检查环境变量

在运行 `pnpm dev` 的终端中：

```bash
# macOS/Linux
echo $HTTP_PROXY
echo $HTTPS_PROXY

# Windows PowerShell
echo $env:HTTP_PROXY
echo $env:HTTPS_PROXY
```

应该显示你的代理地址。

### 2. 查看服务端日志

运行项目后，在终端应该看到正常的 API 调用日志：

```
🔑 API Key configured: AIzaSyBXXX...
🎬 Starting video generation with Veo 3.1...
✅ Video generation started: operations/xxx
```

### 3. 测试 API 连接

访问配置检查页面：
```
http://localhost:3000/dashboard/settings
```

如果所有检查都是 ✅，说明代理配置成功！

## 🛠️ 常见代理软件配置

### Clash

默认代理端口：
```bash
HTTP_PROXY=http://127.0.0.1:7890
HTTPS_PROXY=http://127.0.0.1:7890
```

### V2Ray / V2RayN

默认代理端口（SOCKS5 转 HTTP）：
```bash
HTTP_PROXY=http://127.0.0.1:10809
HTTPS_PROXY=http://127.0.0.1:10809
```

### Shadowsocks

需要使用 Privoxy 转换：
```bash
# 安装 Privoxy
brew install privoxy  # macOS

# 配置后使用
HTTP_PROXY=http://127.0.0.1:8118
HTTPS_PROXY=http://127.0.0.1:8118
```

### 企业代理

如果使用企业代理，可能需要认证：
```bash
HTTP_PROXY=http://username:password@proxy.company.com:8080
HTTPS_PROXY=http://username:password@proxy.company.com:8080
```

## 🎯 推荐配置（开发环境）

### 创建 `.env.local.example` 模板

```env
# Gemini API Configuration
GEMINI_API_KEY=your_api_key_here

# Proxy Configuration (取消注释并修改为你的代理地址)
# HTTP_PROXY=http://127.0.0.1:7890
# HTTPS_PROXY=http://127.0.0.1:7890
# NO_PROXY=localhost,127.0.0.1
```

### 实际使用的 `.env.local`

```env
# Gemini API Configuration
GEMINI_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXX

# 如果在中国大陆，启用这些配置：
HTTP_PROXY=http://127.0.0.1:7890
HTTPS_PROXY=http://127.0.0.1:7890
```

## ⚠️ 注意事项

### 1. 代理必须支持 HTTPS

Google API 使用 HTTPS，确保你的代理支持 HTTPS 流量。

### 2. 代理地址格式

正确格式：
- ✅ `http://127.0.0.1:7890`
- ✅ `http://localhost:7890`
- ✅ `http://user:pass@proxy.com:8080`

错误格式：
- ❌ `127.0.0.1:7890` （缺少协议）
- ❌ `https://127.0.0.1:7890` （应该用 http）

### 3. 重启服务器

**每次修改环境变量后都必须重启！**

```bash
# 停止 (Ctrl+C)
pnpm dev
```

### 4. 本地代理必须运行

确保你的代理软件（Clash/V2Ray等）正在运行！

## 🧪 测试代理是否工作

### 快速测试脚本

创建 `test-proxy.js`：

```javascript
// test-proxy.js
require('dotenv').config({ path: '.env.local' })

console.log('Testing proxy configuration...')
console.log('HTTP_PROXY:', process.env.HTTP_PROXY)
console.log('HTTPS_PROXY:', process.env.HTTPS_PROXY)

// 测试网络连接
async function testConnection() {
  try {
    const response = await fetch('https://generativelanguage.googleapis.com')
    console.log('✅ 可以访问 Google API')
    console.log('Status:', response.status)
  } catch (error) {
    console.error('❌ 无法访问 Google API')
    console.error('Error:', error.message)
    console.log('\n💡 提示：')
    console.log('1. 检查代理是否运行')
    console.log('2. 检查代理地址是否正确')
    console.log('3. 尝试在浏览器中访问 Google')
  }
}

testConnection()
```

运行测试：
```bash
node test-proxy.js
```

## 🎬 完整示例

### 1. 配置文件 `.env.local`

```env
# API Key
GEMINI_API_KEY=AIzaSyBxxxxxxxxxxxxxxxxxxxxxx

# Clash 代理配置
HTTP_PROXY=http://127.0.0.1:7890
HTTPS_PROXY=http://127.0.0.1:7890
```

### 2. 启动命令

```bash
# 停止当前服务器
# Ctrl+C

# 重新启动
pnpm dev
```

### 3. 验证

访问：http://localhost:3000/dashboard/settings

看到：
- ✅ API Key: 已配置
- ✅ @google/genai 包: 已安装
- ✅ Node.js 环境: 正常

### 4. 开始创作

访问：http://localhost:3000/dashboard/create/text-to-video

## 🌍 不同地区的建议

### 中国大陆用户

**必须配置代理：**
```env
HTTP_PROXY=http://127.0.0.1:7890
HTTPS_PROXY=http://127.0.0.1:7890
```

推荐代理工具：
- Clash for Windows
- V2RayN
- Clash Verge

### 其他地区用户

通常不需要代理，可以直接访问 Google API。

## 📞 问题排查

如果配置代理后仍然无法工作：

1. **检查代理是否运行**
   - 打开代理软件
   - 确认代理端口正确

2. **测试代理连接**
   ```bash
   # 通过代理访问 Google
   curl -x http://127.0.0.1:7890 https://www.google.com
   ```

3. **查看详细错误**
   - 查看服务端控制台日志
   - 检查是否有 `ECONNREFUSED` 等错误

4. **尝试不同的代理端口**
   - Clash: 7890, 7891
   - V2Ray: 10809, 10808

---

## 💡 最佳实践

### 开发环境

```env
# .env.local (开发)
GEMINI_API_KEY=your_dev_key
HTTP_PROXY=http://127.0.0.1:7890
HTTPS_PROXY=http://127.0.0.1:7890
```

### 生产环境

```env
# .env.production (生产)
GEMINI_API_KEY=your_prod_key
# 生产环境通常不需要代理
```

---

**记住：SDK 会自动使用环境变量中的代理配置，无需修改代码！** 🎉

