# 🖼️ 图片转视频功能指南

## 🎉 新功能：图片参考

现在支持上传图片作为视频生成的参考！AI 会基于图片内容和文案生成视频。

## ✨ 功能特性

- ✅ 支持拖拽上传或点击选择
- ✅ 自动检测图片类型（JPG/PNG/WebP）
- ✅ 图片预览
- ✅ 与文案结合生成
- ✅ 最大支持 20MB

## 🎯 使用场景

### 场景 1: 纯文字生成

**不上传图片，只输入文案**

```
文案：A cat running in a beautiful garden with flowers
设置：8秒，16:9
```

→ AI 完全基于文字生成视频

### 场景 2: 图片+文字生成（推荐）

**上传参考图片 + 输入文案**

```
图片：一张花园的照片
文案：A cat running playfully through this garden
设置：8秒，16:9
```

→ AI 基于图片内容和文案生成视频，效果更精准！

### 场景 3: 纯图片生成

**只上传图片，不输入文案**

```
图片：一张风景照片
文案：（留空或简单描述）
设置：8秒，16:9
```

→ AI 基于图片内容生成视频动画

## 📸 支持的图片格式

| 格式 | MIME Type | 支持 | 说明 |
|------|-----------|------|------|
| JPG/JPEG | image/jpeg | ✅ | 推荐，压缩率高 |
| PNG | image/png | ✅ | 支持透明背景 |
| WebP | image/webp | ✅ | 现代格式 |
| GIF | image/gif | ✅ | 仅使用第一帧 |

**限制：**
- 最大文件大小：**20MB**
- 建议分辨率：1920x1080 或以下
- 横竖比：根据你的视频比例选择相应的图片

## 🎬 完整使用流程

### 步骤 1: 准备图片

```bash
# 图片要求：
- 清晰度高
- 主体明确
- 光线充足
- 背景简洁
```

### 步骤 2: 上传图片

1. 访问：http://localhost:3000/dashboard/create/text-to-video
2. 找到"参考图片（可选）"区域
3. 拖拽图片到虚线框内，或点击选择

### 步骤 3: 输入文案（可选）

```
示例：Based on this image, create a dynamic video showing movement and life
```

### 步骤 4: 设置参数

- 时长：8秒（推荐）
- 比例：根据图片选择
- 风格：根据图片内容选择

### 步骤 5: 生成视频

点击"🎬 生成视频"，等待 3-5 分钟

## 💡 最佳实践

### 图片选择建议

**✅ 好的图片：**
- 主体清晰
- 光线充足
- 构图合理
- 色彩鲜明

**❌ 避免的图片：**
- 模糊不清
- 过暗或过曝
- 主体不明确
- 过于复杂

### 文案编写建议

**有图片时：**
```
# 描述想要的动作和效果
"The cat in the image starts running, flowers sway in the wind"

# 而不是重复描述图片内容
"A cat in a garden"（图片已包含这些信息）
```

### 参数搭配建议

| 图片类型 | 推荐时长 | 推荐比例 | 推荐风格 |
|---------|---------|---------|---------|
| 风景照片 | 8-30秒 | 16:9 | 旅游 |
| 美食照片 | 8秒 | 9:16 | 美食 |
| 产品图片 | 8秒 | 1:1 | 现代简约 |
| 人物照片 | 8秒 | 9:16 | 可爱风/商务 |

## 🔧 技术实现

### 图片处理流程

```
用户选择图片
    ↓
FileReader 读取文件
    ↓
转换为 base64
    ↓
检测 MIME 类型
    ↓
传递给 API
    ↓
Veo 3.1 处理
```

### API 参数结构

```typescript
{
  prompt: "视频文案（可选）",
  image: {
    imageBytes: "base64编码的图片数据",
    mimeType: "image/jpeg"
  },
  settings: { ... }
}
```

### Veo 3.1 API 调用

```typescript
await ai.models.generateVideos({
  model: "veo-3.1-fast-generate-preview",
  prompt: prompt,           // 可选
  image: {                  // 可选
    imageBytes: base64Data,
    mimeType: "image/jpeg"
  }
})
```

## 🎨 UI 组件说明

### ImageUploader 组件

**功能：**
- 拖拽上传
- 点击上传
- 图片预览
- 移除图片
- 自动检测 MIME 类型
- 文件大小验证

**显示：**
- 未上传：虚线框 + 上传图标
- 已上传：图片预览 + 移除按钮

### PreviewPanel 增强

**新增显示：**
- 右侧栏上方显示参考图片（如果有）
- 生成完成后隐藏参考图片
- 只显示最终生成的视频

## 📊 示例效果

### 示例 1: 猫咪图片 + 动作描述

```
图片：一张猫咪坐在草地上的照片
文案：The cat suddenly starts running and jumping playfully
时长：8秒
```

**效果：** 基于图片中的猫咪，生成奔跑跳跃的动画视频

### 示例 2: 风景图片 + 氛围描述

```
图片：一张山景照片
文案：Clouds moving over the mountains, sunlight breaking through
时长：8秒
```

**效果：** 基于图片场景，生成云层流动、阳光变化的视频

### 示例 3: 产品图片 + 展示效果

```
图片：手机产品照
文案：The phone rotates slowly, showing all angles
时长：8秒
```

**效果：** 产品 360° 旋转展示视频

## ⚠️ 注意事项

### 1. 图片与文案的关系

- **图片为主导** - AI 会优先参考图片内容
- **文案为辅助** - 描述动作、效果、氛围
- **两者结合** - 效果最佳

### 2. 文件大小限制

```bash
# 如果图片过大，可以压缩
# macOS 预览工具：导出 → 调整质量
# 在线工具：tinypng.com
```

### 3. 图片比例

**建议：** 图片比例与视频比例一致
- 横向图片 → 16:9 视频
- 竖向图片 → 9:16 视频
- 方形图片 → 1:1 视频

## 🐛 常见问题

### Q: 上传图片后视频与图片不符？

A: 
- 确保文案与图片内容相关
- 使用更详细的文案描述
- 尝试不同的风格设置

### Q: 图片过大无法上传？

A: 
- 压缩图片到 20MB 以下
- 使用 JPG 格式（PNG 文件较大）
- 降低图片分辨率

### Q: 只上传图片不输入文案可以吗？

A: 可以！但建议至少简单描述想要的效果

### Q: 什么样的图片效果最好？

A:
- 主体清晰
- 背景简单
- 光线充足
- 构图合理

## 📝 代码示例

### 前端上传图片

```typescript
// 用户选择图片
<input type="file" accept="image/*" />

// 转换为 base64
const reader = new FileReader()
reader.onload = (e) => {
  const base64 = e.target.result.split(',')[1]
  setSelectedImage(base64)
}
reader.readAsDataURL(file)
```

### API 调用

```typescript
fetch('/api/generate-video', {
  method: 'POST',
  body: JSON.stringify({
    prompt: "文案（可选）",
    image: {
      imageBytes: "base64数据",
      mimeType: "image/jpeg"
    }
  })
})
```

## 🎬 快速测试

### 测试步骤

1. **准备一张图片**（任何照片都可以）

2. **访问创作页面**
   ```
   http://localhost:3000/dashboard/create/text-to-video
   ```

3. **上传图片**
   - 拖拽或点击上传

4. **输入简单文案**
   ```
   Create a dynamic video from this image
   ```

5. **生成视频**
   - 点击"生成视频"
   - 等待 3-5 分钟

6. **查看效果**
   - 视频应基于你的图片生成

## 📚 相关文档

- [Veo 图片生成文档](https://ai.google.dev/gemini-api/docs/video?hl=zh-cn)
- [完整使用指南](./COMPLETE_GUIDE.md)

---

**现在试试上传你的第一张图片，生成独特的 AI 视频吧！** 🖼️✨

