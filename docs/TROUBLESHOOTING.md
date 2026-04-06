# 🔧 故障排查指南

## ❌ 错误：TypeError: fetch failed

### 问题描述
```
Video generation error: Error: exception TypeError: fetch failed
```

### 可能原因和解决方案

#### 1️⃣ API Key 未配置或无效

**检查步骤：**

```bash
# 检查 .env.local 文件是否存在
ls -la .env.local

# 查看文件内容（注意：不要分享 API Key）
cat .env.local
```

**解决方案：**

```bash
# 方式1: 使用脚本创建
./setup-env.sh

# 方式2: 手动创建
cat > .env.local << 'EOF'
GEMINI_API_KEY=your_actual_api_key_here
EOF
```

**获取 API Key：**
1. 访问 https://aistudio.google.com/apikey
2. 登录 Google 账号
3. 点击 "Get API key" 或 "Create API key"
4. 复制密钥并粘贴到 `.env.local`

**验证 API Key：**
```bash
# 查看环境变量（前10个字符）
node -e "require('dotenv').config({path:'.env.local'}); console.log(process.env.GEMINI_API_KEY?.substring(0,10))"
```

#### 2️⃣ 重启开发服务器

环境变量需要重启才能生效！

```bash
# 停止当前服务器 (Ctrl+C)
# 然后重新启动
pnpm dev
```

#### 3️⃣ 网络连接问题

**检查网络：**
```bash
# 测试是否能访问 Google API
curl -I https://generativelanguage.googleapis.com

# 如果在中国大陆，可能需要代理
export HTTP_PROXY=http://your-proxy:port
export HTTPS_PROXY=http://your-proxy:port
```

**在开发环境设置代理：**
```bash
# macOS/Linux
export HTTP_PROXY=http://127.0.0.1:7890
export HTTPS_PROXY=http://127.0.0.1:7890
pnpm dev

# Windows (PowerShell)
$env:HTTP_PROXY="http://127.0.0.1:7890"
$env:HTTPS_PROXY="http://127.0.0.1:7890"
pnpm dev
```

#### 4️⃣ API Key 权限问题

**验证 API Key 是否有 Veo 访问权限：**

1. 访问 https://aistudio.google.com/
2. 检查你的账号是否有 Veo 3.1 的访问权限
3. 确认 API Key 没有被限制或禁用

#### 5️⃣ 依赖包安装问题

**重新安装依赖：**
```bash
# 删除 node_modules
rm -rf node_modules

# 清除 pnpm 缓存
pnpm store prune

# 重新安装
pnpm install
pnpm add @google/genai
```

#### 6️⃣ 使用测试 API 验证

创建测试文件 `test-api.js`：

```javascript
// test-api.js
require('dotenv').config({ path: '.env.local' })
const { GoogleGenAI } = require('@google/genai')

async function testAPI() {
  const apiKey = process.env.GEMINI_API_KEY
  
  if (!apiKey) {
    console.error('❌ API Key 未配置')
    return
  }
  
  console.log('✅ API Key 已配置:', apiKey.substring(0, 10) + '...')
  
  try {
    const ai = new GoogleGenAI({ apiKey })
    console.log('✅ 客户端初始化成功')
    
    // 测试简单的视频生成请求
    const operation = await ai.models.generateVideos({
      model: 'veo-3.1-generate-preview',
      source: {
        prompt: 'A cat running in a garden',
      },
    })
    
    console.log('✅ API 调用成功!')
    console.log('操作ID:', operation.name)
    
  } catch (error) {
    console.error('❌ API 调用失败:', error.message)
    console.error('详细错误:', error)
  }
}

testAPI()
```

**运行测试：**
```bash
pnpm add dotenv
node test-api.js
```

### 📋 完整排查清单

- [ ] `.env.local` 文件存在且包含有效的 `GEMINI_API_KEY`
- [ ] 已重启开发服务器（pnpm dev）
- [ ] 网络可以访问 Google API（或已配置代理）
- [ ] API Key 有 Veo 3.1 访问权限
- [ ] `@google/genai` 包已正确安装
- [ ] 浏览器控制台无其他 JavaScript 错误

### 🐛 查看详细日志

**1. 服务端日志：**
查看运行 `pnpm dev` 的终端输出

**2. 浏览器控制台：**
打开开发者工具 → Console 标签

**3. Network 请求：**
打开开发者工具 → Network 标签 → 查看 API 请求详情

### 💡 常见错误信息对照

| 错误信息 | 原因 | 解决方案 |
|---------|------|---------|
| `fetch failed` | 网络请求失败 | 检查网络、代理、API Key |
| `API Key 未配置` | 环境变量未设置 | 创建 `.env.local` 文件 |
| `401 Unauthorized` | API Key 无效 | 重新获取 API Key |
| `403 Forbidden` | 没有 Veo 访问权限 | 联系 Google 开通权限 |
| `429 Too Many Requests` | 请求频率过高 | 等待后重试 |

### 🔍 调试模式

在 API 路由中已添加详细日志：

```typescript
// 查看这些日志输出
console.log('🔑 API Key configured:', ...)
console.log('🎬 Starting video generation...', ...)
console.log('✅ Video generation started:', ...)
```

### 📞 获取帮助

如果以上方法都无法解决，请提供：

1. 完整的错误堆栈信息
2. 服务端控制台日志
3. 浏览器 Network 标签的请求详情
4. `.env.local` 文件格式（不要包含实际的 API Key）

---

## 🎯 快速解决方案（最常见）

**90% 的问题都是这两个原因：**

1. **API Key 未配置或配置错误**
   ```bash
   # 确保文件存在
   cat .env.local
   
   # 应该看到：
   # GEMINI_API_KEY=AIza...
   ```

2. **服务器未重启**
   ```bash
   # 停止服务器 (Ctrl+C)
   # 重新启动
   pnpm dev
   ```

按以上两步操作，99% 能解决问题！🎉

