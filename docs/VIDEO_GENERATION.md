# 📹 视频生成功能说明

## 🎯 功能概览

基于 Google Gemini 的 Veo 3.1 模型，实现了完整的文字转视频功能。

## 🏗️ 架构设计

### 前后端分离架构

```
用户界面 (Frontend)
    ↓
API 路由 (Next.js API Routes)
    ↓
Gemini Veo 3.1 API
    ↓
视频生成服务
```

### 核心流程

1. **用户输入** → 文案、参数设置
2. **发起请求** → 调用 `/api/generate-video`
3. **异步生成** → Veo 3.1 开始生成（获得 operationId）
4. **轮询状态** → 每 10 秒调用 `/api/video-status`
5. **完成下载** → 生成完成后通过 `/api/download-video` 下载

## 📁 文件结构

```
app/
├── api/
│   ├── generate-video/
│   │   └── route.ts              # 发起视频生成
│   ├── video-status/
│   │   └── route.ts              # 查询生成状态
│   └── download-video/
│       └── route.ts              # 下载生成的视频
│
└── dashboard/create/text-to-video/
    └── page.tsx                  # 文字生成视频主页面

components/dashboard/text-to-video/
├── text-input.tsx                # 文本输入组件
├── style-selector.tsx            # 风格选择组件
├── video-settings.tsx            # 参数设置组件
└── preview-panel.tsx             # 预览和生成组件
```

## 🔧 API 端点说明

### 1. POST `/api/generate-video`

**功能**：发起视频生成请求

**请求体**：
```json
{
  "prompt": "视频文案内容",
  "settings": {
    "model": "veo-3.1-generate-preview",
    "duration": 30,
    "aspectRatio": "16:9",
    "resolution": "720p"
  }
}
```

**响应**：
```json
{
  "success": true,
  "operationId": "operations/xxx",
  "message": "视频生成已开始",
  "estimatedTime": "3-5分钟"
}
```

### 2. POST `/api/video-status`

**功能**：查询视频生成状态

**请求体**：
```json
{
  "operationId": "operations/xxx"
}
```

**响应（生成中）**：
```json
{
  "success": true,
  "done": false,
  "progress": "正在生成中...",
  "message": "视频生成中，请继续等待"
}
```

**响应（已完成）**：
```json
{
  "success": true,
  "done": true,
  "video": {
    "uri": "gs://...",
    "downloadUrl": "/api/download-video?uri=..."
  },
  "message": "视频生成完成！"
}
```

### 3. GET `/api/download-video?uri={videoUri}`

**功能**：下载生成的视频

**响应**：视频文件流（MP4 格式）

## 💡 前端组件说明

### TextInput 组件

**功能**：
- 视频标题输入
- 文案内容输入（最多 1000 字）
- 字数统计
- AI 辅助功能（改写、扩写）

**Props**：
```typescript
{
  text: string
  setText: (text: string) => void
  title: string
  setTitle: (title: string) => void
}
```

### StyleSelector 组件

**功能**：
- 6 种视频风格选择
- 视觉化卡片展示
- 选中状态反馈

**风格列表**：
- 🎨 现代简约
- ⚡ 科技感
- 🌸 可爱风
- 🍔 美食
- 🌍 旅游
- 💼 商务专业

### VideoSettings 组件

**功能**：
- 视频时长：15s / 30s / 60s / 90s
- 视频比例：16:9 / 9:16 / 1:1
- AI 配音：6 种音色
- 背景音乐：6 种风格
- 高级设置：字幕、画质

### PreviewPanel 组件

**功能**：
- 实时预览区域
- 生成按钮和进度显示
- 错误提示
- 视频播放
- 下载功能

**状态管理**：
```typescript
- isGenerating: 是否正在生成
- progress: 生成进度（0-100）
- operationId: Veo 操作 ID
- videoUrl: 生成的视频 URL
- error: 错误信息
```

## 🎬 使用示例

### 基本使用流程

1. 访问 `/dashboard/create/text-to-video`
2. 输入视频标题和文案
3. 选择视频风格（如：美食风格）
4. 设置参数：
   - 时长：30 秒
   - 比例：9:16（适合抖音）
   - 配音：女声 - 温柔甜美
   - 音乐：欢快节奏
5. 点击"生成视频"按钮
6. 等待 3-5 分钟
7. 预览并下载视频

### 示例文案

**美食探店**：
```
今天来到成都网红火锅店，麻辣鲜香的锅底冒着热气，
红彤彤的辣椒油翻滚着，夹起一片嫩牛肉在锅里烫几秒，
蘸上特制酱料，入口即化，麻辣鲜香在口中爆发。
```

**产品测评**：
```
最新款旗舰手机开箱，精致的包装设计，
拿在手上分量感十足，6.7英寸超清屏幕，
120Hz 刷新率，滑动顺畅如丝。
三摄镜头模组，拍照效果令人惊艳。
```

## 🔐 安全注意事项

1. **API Key 保护**
   - 永远不要将 API Key 提交到代码仓库
   - 使用环境变量管理敏感信息
   - `.env.local` 已在 `.gitignore` 中

2. **请求验证**
   - 建议添加用户认证
   - 限制请求频率
   - 验证输入内容

3. **成本控制**
   - Veo API 按使用量计费
   - 建议设置配额限制
   - 监控 API 使用情况

## 📊 性能优化建议

1. **缓存策略**
   - 缓存已生成的视频
   - 避免重复生成相同内容

2. **队列管理**
   - 实现任务队列系统
   - 避免并发请求过多

3. **进度优化**
   - 显示更详细的生成阶段
   - 提供取消生成功能

## 🐛 常见问题

### Q: API Key 配置后仍然报错？
A: 确保重启开发服务器（pnpm dev）使环境变量生效

### Q: 生成时间过长？
A: Veo 3.1 生成通常需要 3-5 分钟，请耐心等待。可以在控制台查看轮询日志。

### Q: 视频无法播放？
A: 检查浏览器是否支持 MP4 格式，尝试使用 Chrome 或 Edge 浏览器。

### Q: 如何调试 API 调用？
A: 查看浏览器开发者工具的 Network 标签，以及服务端控制台输出。

## 📈 未来扩展

- [ ] 添加视频编辑功能
- [ ] 支持批量生成
- [ ] 视频模板系统
- [ ] 用户视频库管理
- [ ] 分享和发布功能
- [ ] 数据分析和统计

---

参考文档：[Gemini Veo API 文档](https://ai.google.dev/gemini-api/docs/video?hl=zh-cn)

