# 🎬 完整使用指南 - Veo 3.1 视频生成

## 🎉 功能概览

完整实现了基于 Google Gemini Veo 3.1 的视频生成功能：

- ✅ 文字转视频（AI 自动生成）
- ✅ 服务端轮询（自动等待完成）
- ✅ 视频自动下载到本地
- ✅ 在线预览和下载
- ✅ 代理支持（undici）
- ✅ 完整的错误处理

## 🏗️ 完整架构

```
用户输入文案
    ↓
前端调用 /api/generate-video
    ↓
服务端：
  1. 调用 Veo 3.1 生成视频
  2. 轮询状态（每10秒）直到完成
  3. 下载视频到 public/generated-videos/
  4. 返回本地 URL
    ↓
前端显示视频预览
    ↓
用户下载视频
```

## 📂 文件结构

```
app/api/
├── generate-video/
│   └── route.ts              # 生成+轮询+下载（一体化）
└── download-video/
    └── route.ts              # 备用：直接下载API

public/
└── generated-videos/         # 视频存储目录
    ├── .gitkeep
    ├── README.md
    └── video-*.mp4           # 生成的视频文件

components/dashboard/text-to-video/
├── text-input.tsx            # 文案输入
├── style-selector.tsx        # 风格选择
├── video-settings.tsx        # 参数设置
└── preview-panel.tsx         # 预览和生成

scripts/
└── cleanup-videos.sh         # 视频清理工具
```

## 🚀 使用流程

### 1. 配置环境

```bash
# 安装依赖（如果还没有）
pnpm add @google/genai undici

# 配置 API Key
./setup-env.sh

# 如果在中国大陆，配置代理
nano .env.local
# 添加：
# HTTP_PROXY=http://127.0.0.1:7890
# HTTPS_PROXY=http://127.0.0.1:7890
```

### 2. 启动服务

```bash
# 普通启动
pnpm dev

# 或使用代理
./start-with-proxy.sh
```

### 3. 访问创作页面

```
http://localhost:3000/dashboard/create/text-to-video
```

### 4. 创作视频

1. **输入标题和文案**
   ```
   标题：美食探店 - 成都火锅
   文案：镜头拉近，热气腾腾的火锅锅底...
   ```

2. **选择风格**
   - 选择"美食"风格

3. **设置参数**
   - 时长：8秒（推荐）
   - 比例：9:16（竖屏）
   - 配音：女声 - 温柔甜美
   - 音乐：欢快节奏

4. **点击生成**
   - 点击"🎬 生成视频"按钮
   - 等待 3-5 分钟

5. **预览和下载**
   - 自动显示视频预览
   - 点击"⬇️ 下载到电脑"保存

## 📊 完整流程演示

### 服务端日志（预期输出）

```bash
# 启动时
🔑 API Key configured: AIzaSyCFPE...

# 点击生成后
🎬 Starting video generation with Veo 3.1... {
  model: 'veo-3.1-generate-preview',
  promptLength: 123,
  settings: { duration: 8, aspectRatio: '9:16' }
}

# 生成开始
✅ Video generation started: models/veo-3.1.../operations/xxx

# 开始轮询
⏳ Polling for completion...
   [1/60] Waiting for video generation to complete...
   [2/60] Waiting for video generation to complete...
   [3/60] Waiting for video generation to complete...
   ...（持续约3-5分钟）...
   [18/60] Waiting for video generation to complete...

# 生成完成
✅ Video generation completed!
📹 Video object: { uri: 'gs://...', ... }

# 下载视频
📥 Downloading video to local server...
📁 Created videos directory: /Users/.../public/generated-videos
✅ Video downloaded to: /Users/.../public/generated-videos/video-1699876543210.mp4

# 返回结果
POST /api/generate-video 200 in 180000ms
```

### 前端流程

```
1. 用户点击"生成视频"
   ↓
2. 显示加载动画和进度条（0% → 95%）
   ↓
3. 等待服务端完成（3-5分钟）
   ↓
4. 进度跳到 100%
   ↓
5. 显示视频预览（video 标签）
   ↓
6. 显示"下载到电脑"按钮
```

## 🎯 关键实现细节

### 1. 生成视频（按官方示例）

```typescript
const ai = new GoogleGenAI({})  // 自动读取环境变量

let operation = await ai.models.generateVideos({
  model: "veo-3.1-generate-preview",
  prompt: prompt,  // 直接传 prompt，不用 source
})
```

### 2. 轮询状态（传递完整对象）

```typescript
while (!operation.done) {
  await new Promise((resolve) => setTimeout(resolve, 10000))
  
  operation = await ai.operations.getVideosOperation({
    operation: operation,  // 传递完整的 operation 对象
  })
}
```

### 3. 下载视频（按官方示例）

```typescript
await ai.files.download({
  file: generatedVideo.video,  // 传递完整的 video 对象
  downloadPath: downloadPath,  // 本地路径
})
```

### 4. 访问视频

```typescript
// 视频保存到
public/generated-videos/video-1699876543210.mp4

// 通过 URL 访问
http://localhost:3000/generated-videos/video-1699876543210.mp4
```

## 🔧 配置说明

### .env.local 完整示例

```env
# Gemini API Key（必需）
GEMINI_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX

# 代理配置（中国大陆需要）
HTTP_PROXY=http://127.0.0.1:7890
HTTPS_PROXY=http://127.0.0.1:7890
```

### 代理配置（undici）

代码中已自动配置：

```typescript
import { ProxyAgent, setGlobalDispatcher } from 'undici'

const proxyUrl = process.env.HTTP_PROXY || process.env.HTTPS_PROXY || ''
if (proxyUrl) {
  const proxyAgent = new ProxyAgent(proxyUrl)
  setGlobalDispatcher(proxyAgent)
}
```

**自动从环境变量读取代理配置！**

## 📹 视频管理

### 查看已生成的视频

```bash
# 列出所有视频
ls -lh public/generated-videos/*.mp4

# 查看占用空间
du -sh public/generated-videos/
```

### 清理旧视频

```bash
# 使用清理脚本（推荐）
./scripts/cleanup-videos.sh

# 或手动删除
rm -f public/generated-videos/*.mp4
```

### 添加到 .gitignore

参考 `GITIGNORE_ADDITIONS.md` 文件，添加：

```gitignore
# 生成的视频文件
public/generated-videos/*.mp4
public/generated-videos/*.webm
!public/generated-videos/.gitkeep
!public/generated-videos/README.md
```

## ⚙️ 视频参数说明

### 时长选项
- **4秒** - 快速预览
- **8秒** - 推荐（默认）
- **30秒** - 长视频
- **90秒** - 超长视频

### 比例选项
- **16:9** - 横屏，适合 PC 端、B站
- **9:16** - 竖屏，适合抖音、快手
- **1:1** - 方形，适合小红书、Instagram

### 风格选项
- 🎨 现代简约
- ⚡ 科技感
- 🌸 可爱风
- 🍔 美食
- 🌍 旅游
- 💼 商务专业

## 🐛 故障排查

### 问题 1: 403 PERMISSION_DENIED

**原因：** API Key 关联的项目未启用 API

**解决：** 使用 AI Studio 创建新的 API Key
- 访问：https://aistudio.google.com/apikey
- 选择 "Create API key in new project"

### 问题 2: fetch failed

**原因：** 网络连接问题

**解决：** 配置代理
```bash
# 编辑 .env.local
HTTP_PROXY=http://127.0.0.1:7890
HTTPS_PROXY=http://127.0.0.1:7890

# 重启服务器
pnpm dev
```

### 问题 3: 视频生成超时

**原因：** 生成时间超过 10 分钟

**解决：**
- 使用较短的时长（4秒或8秒）
- 简化文案内容
- 稍后重试

### 问题 4: 视频无法播放

**原因：** 浏览器兼容性

**解决：**
- 使用 Chrome 或 Edge 浏览器
- 检查视频文件是否完整下载

## 📊 性能和成本

### 生成时间

| 时长 | 预计生成时间 |
|------|-------------|
| 4秒  | 2-3 分钟 |
| 8秒  | 3-5 分钟 |
| 30秒 | 5-8 分钟 |
| 90秒 | 8-12 分钟 |

### API 配额

- 免费层：有限制，查看 https://ai.google.dev/pricing
- 建议测试时使用 8 秒视频

### 存储空间

- 8秒视频：约 5-10 MB
- 建议定期清理：`./scripts/cleanup-videos.sh`

## 🎬 示例文案

### 美食探店（8秒）

```
镜头拉近火锅底料，红油翻滚，热气腾腾。
夹起鲜嫩的牛肉片，在沸腾的汤底中轻涮几秒，
蘸上特制酱料，入口即化。
```

### 产品测评（8秒）

```
全新旗舰手机开箱，精致的包装缓缓打开。
拿起手机，流光溢彩的机身在灯光下闪耀。
轻触屏幕，120Hz 丝滑响应，画面栩栩如生。
```

### 旅游风光（8秒）

```
晨光洒在雪山之巅，金色的阳光点亮山峰。
云海翻涌，仿佛人间仙境。
镜头缓缓推进，展现壮丽的自然画卷。
```

## 📱 前端功能

### 输入区域
- 视频标题输入
- 文案输入（最多1000字）
- 字数统计
- AI 改写/扩写（待实现）

### 风格选择
- 6种预设风格
- 视觉化卡片
- 选中状态高亮

### 参数设置
- 时长：4/8/30/90秒
- 比例：16:9/9:16/1:1
- 配音：6种音色
- 音乐：6种风格
- 高级设置：字幕、质量

### 预览面板
- 加载动画
- 进度条（模拟）
- 视频播放器
- 下载按钮
- 重新生成

## 🔧 维护工具

### 配置检查

```bash
# 访问检查页面
open http://localhost:3000/dashboard/settings

# 或使用 API
curl http://localhost:3000/api/test-config
```

### 清理视频

```bash
# 交互式清理
./scripts/cleanup-videos.sh

# 手动删除所有
rm -f public/generated-videos/*.mp4

# 删除7天前的
find public/generated-videos -name "*.mp4" -mtime +7 -delete
```

### 查看日志

```bash
# 服务端日志
# 查看运行 pnpm dev 的终端

# 前端日志
# 浏览器开发者工具 → Console
```

## 📚 相关文档

| 文档 | 说明 |
|------|------|
| [SETUP.md](../SETUP.md) | 完整配置指南 |
| [QUICK_START.md](./QUICK_START.md) | 3分钟快速开始 |
| [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) | 故障排查 |
| [PROXY_SETUP.md](./PROXY_SETUP.md) | 代理配置 |
| [API_KEY_GUIDE.md](./API_KEY_GUIDE.md) | API Key 指南 |
| [VIDEO_GENERATION.md](./VIDEO_GENERATION.md) | 功能详解 |

## 🎯 最佳实践

### 1. 开发测试

```bash
# 使用 8 秒视频测试
# 更快，更省配额

# 简短的测试文案
"A cat running in a garden"
```

### 2. 正式使用

```bash
# 使用 30 秒或 90 秒
# 编写详细的文案
# 选择合适的风格和参数
```

### 3. 定期维护

```bash
# 每周清理一次视频
./scripts/cleanup-videos.sh

# 选择 "2) 删除 7 天前的视频"
```

## 🎬 完整示例

### 步骤 1: 配置

```bash
# 创建 .env.local
cat > .env.local << 'EOF'
GEMINI_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXX
HTTP_PROXY=http://127.0.0.1:7890
HTTPS_PROXY=http://127.0.0.1:7890
EOF
```

### 步骤 2: 启动

```bash
pnpm dev
```

### 步骤 3: 生成视频

访问：http://localhost:3000/dashboard/create/text-to-video

输入：
```
标题：测试视频
文案：A beautiful sunset over the ocean, waves gently rolling.
时长：8秒
比例：16:9
```

点击"生成视频"

### 步骤 4: 等待

终端输出：
```bash
🎬 Starting video generation...
✅ Video generation started
⏳ Polling for completion...
   [1/60] Waiting...
   ...
✅ Video generation completed!
📥 Downloading video...
✅ Video downloaded to: .../video-1699876543210.mp4
POST /api/generate-video 200 in 180s
```

### 步骤 5: 预览

页面自动显示视频播放器，可以：
- ▶️ 在线播放
- ⬇️ 下载到电脑
- 🔄 重新生成

## 🌟 功能亮点

### ✅ 一体化流程

- 单次 API 调用
- 服务端完成所有操作
- 前端无需手动轮询

### ✅ 自动下载

- 生成完成立即下载
- 保存到 public 目录
- 直接通过 URL 访问

### ✅ 完整的错误处理

- API Key 验证
- 网络错误提示
- 超时保护
- 详细的错误日志

### ✅ 代理支持

- undici 代理配置
- 自动读取环境变量
- 支持所有代理软件

## 📈 后续优化

### 待实现功能

- [ ] 视频列表管理
- [ ] 批量生成
- [ ] 视频编辑
- [ ] 云存储集成
- [ ] 用户视频库
- [ ] 分享功能

### 性能优化

- [ ] 添加缓存机制
- [ ] 队列管理系统
- [ ] CDN 加速
- [ ] 异步任务队列

## 🔗 相关链接

- [Veo API 文档](https://ai.google.dev/gemini-api/docs/video?hl=zh-cn)
- [获取 API Key](https://aistudio.google.com/apikey)
- [Google GenAI SDK](https://www.npmjs.com/package/@google/genai)

---

**现在就开始创作你的第一个 AI 视频吧！** 🎬✨

