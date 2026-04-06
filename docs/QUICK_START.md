# 🚀 快速启动指南 - 视频生成功能

## ⚡ 3 分钟快速配置

### 步骤 1: 安装依赖（30秒）

```bash
pnpm add @google/genai
```

如果遇到 pnpm store 错误：
```bash
rm -rf node_modules
pnpm install
pnpm add @google/genai
```

### 步骤 2: 配置 API Key（1分钟）

**方式 A - 自动配置（推荐）：**
```bash
./setup-env.sh
```

**方式 B - 手动配置：**
```bash
# 创建 .env.local 文件
echo "GEMINI_API_KEY=你的API密钥" > .env.local
```

**获取 API Key：**
👉 访问 https://aistudio.google.com/apikey

### 步骤 3: 启动项目（10秒）

```bash
pnpm dev
```

**⚠️ 重要：** 配置 API Key 后必须重启服务器！

### 步骤 4: 验证配置（30秒）

打开浏览器访问：
```
http://localhost:3000/api/test-config
```

如果看到 `"success": true`，配置成功！✅

或者访问配置检查页面（更友好的 UI）：
```
http://localhost:3000/dashboard/settings
```

### 步骤 5: 开始生成视频 🎬

访问：
```
http://localhost:3000/dashboard/create/text-to-video
```

---

## 🐛 遇到问题？

### 问题 1: `fetch failed` 错误

**最快解决方案：**
```bash
# 1. 检查 API Key
cat .env.local

# 2. 重启服务器（重要！）
# 按 Ctrl+C 停止
pnpm dev

# 3. 访问测试 API
open http://localhost:3000/api/test-config
```

### 问题 2: API Key 未配置

**检查列表：**
- [ ] `.env.local` 文件存在于项目根目录
- [ ] 文件内容格式正确：`GEMINI_API_KEY=AIza...`
- [ ] 已重启开发服务器
- [ ] API Key 长度看起来正常（约 39 个字符）

**快速修复：**
```bash
# 查看当前目录
pwd
# 应该显示: /Users/xxx/workspace/yongtu.ai

# 检查文件
ls -la .env.local

# 如果文件不存在，创建它
cat > .env.local << 'EOF'
GEMINI_API_KEY=你的实际API密钥
EOF
```

### 问题 3: 网络问题（中国大陆）

如果在中国大陆，可能需要代理：

```bash
# 设置代理环境变量
export HTTP_PROXY=http://127.0.0.1:7890
export HTTPS_PROXY=http://127.0.0.1:7890

# 然后启动
pnpm dev
```

---

## 📊 配置检查工具

### 1. API 测试端点
```bash
curl http://localhost:3000/api/test-config | jq
```

### 2. 配置检查页面（推荐）
访问：http://localhost:3000/dashboard/settings

可视化界面，实时检查所有配置项！

### 3. 服务端日志
运行 `pnpm dev` 的终端会显示：
```
🔑 API Key configured: AIzaSyBXXX...
🎬 Starting video generation with Veo 3.1...
✅ Video generation started: operations/xxx
```

---

## ✅ 验证清单

启动前确认：

- [x] 已安装 `@google/genai` 包
- [x] `.env.local` 文件存在
- [x] `GEMINI_API_KEY` 已配置
- [x] 已重启开发服务器
- [x] 访问 `/api/test-config` 返回成功

全部打勾？开始创作吧！🎉

---

## 🎬 第一个视频

### 示例文案（美食探店）

```
镜头拉近，热气腾腾的火锅锅底冒着诱人的香气。
红彤彤的辣椒油在锅中翻滚，
夹起一片嫩滑的牛肉，在沸腾的汤底中轻轻烫煮，
几秒后蘸上特制酱料，送入口中。
```

### 推荐设置
- 时长：30秒
- 比例：9:16（竖屏，适合抖音）
- 风格：美食
- 配音：女声 - 温柔甜美
- 音乐：欢快节奏

### 预期效果
- 生成时间：3-5 分钟
- 视频质量：720p
- 包含音频：是

---

## 📞 需要更多帮助？

- 📖 [完整配置文档](../SETUP.md)
- 🔧 [故障排查指南](./TROUBLESHOOTING.md)
- 📹 [视频生成功能说明](./VIDEO_GENERATION.md)
- 🌐 [Veo API 官方文档](https://ai.google.dev/gemini-api/docs/video?hl=zh-cn)

---

**记住：每次修改 `.env.local` 后都要重启服务器！** 🔄

