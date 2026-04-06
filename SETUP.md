# 用图说 - 配置指南

## 🚀 快速开始

### 1. 安装依赖

```bash
pnpm install
pnpm add @google/genai
```

如果遇到 pnpm store 位置问题，可以先运行：
```bash
rm -rf node_modules
pnpm install
pnpm add @google/genai
```

### 2. 配置 Gemini API Key

创建 `.env.local` 文件（项目根目录）：

```env
# Gemini API Key
# 获取地址: https://aistudio.google.com/apikey
GEMINI_API_KEY=your_api_key_here
```

**如何获取 API Key：**
1. 访问 [Google AI Studio](https://aistudio.google.com/apikey)
2. 登录 Google 账号
3. 点击 "Get API Key" 或 "创建 API 密钥"
4. 复制生成的 API Key
5. 粘贴到 `.env.local` 文件中

### 3. 运行项目

```bash
pnpm dev
```

访问：
- 主站首页：http://localhost:3000
- Dashboard：http://localhost:3000/dashboard
- 文字生成视频：http://localhost:3000/dashboard/create/text-to-video

## 📖 API 说明

### Veo 3.1 视频生成

本项目使用 Google 的 Veo 3.1 模型生成视频。

**模型特性：**
- 支持 8 秒高质量视频生成
- 分辨率：720p 或 1080p
- 原生生成音频
- 支持文本转视频

**API 文档：**
https://ai.google.dev/gemini-api/docs/video?hl=zh-cn

### 视频生成流程

1. **发起生成请求** → `/api/generate-video`
   - 输入：文案、参数设置
   - 输出：操作ID

2. **轮询生成状态** → `/api/video-status`
   - 输入：操作ID
   - 输出：进度状态或完成结果

3. **下载视频** → `/api/download-video`
   - 输入：视频URI
   - 输出：视频文件

## 🎨 功能特性

### 已实现功能
- ✅ 文字生成视频界面
- ✅ 6种视频风格选择
- ✅ 视频参数配置（时长、比例、配音、背景音乐）
- ✅ 实时生成进度显示
- ✅ 视频预览和下载
- ✅ 完整的 Dashboard 工作台

### 待实现功能
- ⏳ 模板创作
- ⏳ 上传素材剪辑
- ⏳ AI数字人视频
- ⏳ 用户认证系统
- ⏳ 视频管理和存储

## ⚠️ 注意事项

1. **API 配额**
   - Veo 3.1 预览版有使用限制
   - 建议测试时使用较短的视频时长

2. **生成时间**
   - 视频生成通常需要 3-5 分钟
   - 页面会自动轮询状态，请耐心等待

3. **环境变量**
   - `.env.local` 文件不会被提交到 git
   - 确保不要泄露 API Key

## 📚 技术栈

- **前端框架**：Next.js 15 (App Router)
- **样式**：Tailwind CSS
- **AI 服务**：Google Gemini API (Veo 3.1)
- **包管理**：pnpm
- **语言**：TypeScript

## 🔗 相关链接

- [Google AI Studio](https://aistudio.google.com/)
- [Veo API 文档](https://ai.google.dev/gemini-api/docs/video?hl=zh-cn)
- [Next.js 文档](https://nextjs.org/docs)

