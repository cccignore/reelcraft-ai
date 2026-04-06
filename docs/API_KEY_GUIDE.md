# 🔑 API Key 获取与配置指南

## ❌ 错误：403 PERMISSION_DENIED

### 错误信息
```
Generative Language API has not been used in project XXX before or it is disabled.
```

### 原因
你的 API Key 关联到了一个 Google Cloud Project，但该项目还没有启用 Generative Language API。

## ✅ 解决方案

### 方案 A: 使用 AI Studio API Key（推荐，简单）

**适用场景：** 个人开发、测试、小规模使用

**步骤：**

1. **访问 Google AI Studio**
   ```
   https://aistudio.google.com/apikey
   ```

2. **创建新的 API Key**
   - 点击 "Create API key" 或 "获取 API 密钥"
   - 选择 **"Create API key in new project"**（创建新项目中的 API 密钥）
   - 或选择一个已启用 Gemini API 的项目

3. **复制 API Key**
   - 格式类似：`AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXX`
   - 妥善保管，不要泄露

4. **配置到项目**
   ```bash
   # 编辑 .env.local
   nano .env.local
   
   # 替换内容
   GEMINI_API_KEY=你的新API密钥
   ```

5. **重启服务器**
   ```bash
   # Ctrl+C 停止
   pnpm dev
   ```

6. **验证**
   ```
   http://localhost:3000/dashboard/settings
   ```

**优点：**
- ✅ 无需配置 Google Cloud Project
- ✅ 即创建即用
- ✅ 适合开发和测试
- ✅ 有免费配额

### 方案 B: 启用现有 Project 的 API

**适用场景：** 企业使用、需要精细控制权限和计费

**步骤：**

1. **访问激活链接**
   
   从错误信息中找到激活链接，格式类似：
   ```
   https://console.developers.google.com/apis/api/generativelanguage.googleapis.com/overview?project=你的项目ID
   ```

2. **启用 API**
   - 登录 Google Cloud Console
   - 点击 "启用" 或 "Enable" 按钮
   - 等待几分钟让更改生效

3. **配置计费**（如果需要）
   - Gemini API 可能需要绑定计费账户
   - 访问 https://console.cloud.google.com/billing

4. **重试**
   - 等待 5-10 分钟
   - 重新测试生成视频

**优点：**
- ✅ 可以精细控制权限
- ✅ 企业级计费管理
- ✅ 可以设置配额限制

## 🎯 快速对比

| 特性 | AI Studio Key | Cloud Project Key |
|------|---------------|-------------------|
| 获取难度 | ⭐ 简单 | ⭐⭐⭐ 复杂 |
| 配置要求 | 无 | 需要启用 API |
| 计费设置 | 自动 | 需要手动配置 |
| 适用场景 | 开发/测试 | 企业/生产 |
| 推荐程度 | ✅ 强烈推荐 | 适合特定场景 |

## 🚀 推荐流程（最快）

### 1. 获取新的 AI Studio API Key

```bash
# 在浏览器中打开
open https://aistudio.google.com/apikey
```

### 2. 创建 API Key

- 点击 "Create API key in new project"
- 复制生成的 Key

### 3. 更新配置

```bash
# 方式 A: 使用脚本
./setup-env.sh

# 方式 B: 手动编辑
cat > .env.local << 'EOF'
GEMINI_API_KEY=你的新API密钥
HTTP_PROXY=http://127.0.0.1:7890
HTTPS_PROXY=http://127.0.0.1:7890
EOF
```

### 4. 重启并验证

```bash
# 重启服务器
pnpm dev

# 验证配置
open http://localhost:3000/dashboard/settings
```

### 5. 开始创作

```
http://localhost:3000/dashboard/create/text-to-video
```

## ⚠️ 常见问题

### Q: 为什么会出现 403 错误？

A: 你的 API Key 可能是从 Google Cloud Console 创建的，关联到了一个未启用 Gemini API 的项目。

### Q: AI Studio 的 API Key 有配额限制吗？

A: 有免费配额，通常足够开发和测试使用。具体配额查看：
https://ai.google.dev/pricing

### Q: 我应该选择哪种方式？

A: 
- 🎯 **个人开发、学习** → 使用 AI Studio Key
- 🏢 **企业生产环境** → 使用 Cloud Project Key

### Q: 两种 Key 有功能差异吗？

A: 功能相同，都可以使用 Veo 3.1 等所有 Gemini API 功能。

## 📝 检查当前 API Key 类型

创建测试脚本 `check-key.js`：

```javascript
// check-key.js
require('dotenv').config({ path: '.env.local' })

const apiKey = process.env.GEMINI_API_KEY

if (!apiKey) {
  console.log('❌ API Key 未配置')
} else {
  console.log('✅ API Key 已配置')
  console.log('前缀:', apiKey.substring(0, 10) + '...')
  console.log('长度:', apiKey.length, '个字符')
  
  // AI Studio 的 Key 通常以 AIza 开头
  if (apiKey.startsWith('AIza')) {
    console.log('✅ 这是 AI Studio 的 API Key（推荐）')
  } else {
    console.log('⚠️  这可能是 Cloud Console 的 Key')
    console.log('💡 建议：使用 AI Studio 创建新的 Key')
  }
}
```

运行：
```bash
node check-key.js
```

## 🎬 完整解决流程

```bash
# 1. 访问 AI Studio
open https://aistudio.google.com/apikey

# 2. 创建新 Key（选择 "Create API key in new project"）

# 3. 更新配置
nano .env.local
# 粘贴新的 API Key

# 4. 重启服务器
# Ctrl+C
pnpm dev

# 5. 验证
open http://localhost:3000/dashboard/settings

# 6. 开始创作
open http://localhost:3000/dashboard/create/text-to-video
```

## 📞 需要更多帮助？

如果仍然有问题：

1. 确认 API Key 格式：`AIzaSy...`（39个字符）
2. 检查是否从 AI Studio 创建
3. 查看配置检查页面的详细信息
4. 查看服务端日志中的完整错误

---

**快速解决：重新从 AI Studio 创建一个新的 API Key！** 🔑

