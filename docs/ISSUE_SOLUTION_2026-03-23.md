# 问题修复与需求方案说明

> 对应 Issue：优化用户使用流程体验，加强项目内容输出
> 文档日期：2026-03-23

---

## BUG 修复方案

### BUG-1 一键生成会覆盖用户已有内容

**问题描述**

用户在已有关键帧的项目中点击"一键生成"，`handlePlanVideo` 会调用 `patchStudioProject` 将项目的 `keyframes` 字段整体替换为空白骨架帧。用户手动调整过的图片、文案、动效全部丢失，生成从头开始。

**根本原因**

`lib/studio/creative-agent/tool-handlers.ts` 第 121-125 行：

```ts
await patchStudioProject(params.projectId, {
  keyframes: skeletonKeyframes,  // 直接覆盖整个数组
})
```

**解决方案**

分两步处理：

① **数据层**：`handlePlanVideo` 执行前读取现有 keyframes，仅对骨架位置做合并，已有内容不覆盖：

```ts
const existing = project.keyframes
const merged = skeletonKeyframes.map((sk, i) => {
  const old = existing[i]
  // 如果该帧已有真实内容，保留旧帧，仅更新 title（规划标题）
  if (old && !old.skeleton) return { ...old, title: sk.title }
  return sk
})
await patchStudioProject(params.projectId, { keyframes: merged })
```

② **UI 层**：在一键生成按钮处增加二次确认弹窗，明确提示"当前操作将重新规划视频结构，已有内容将被覆盖，是否继续？"，给用户选择余地。

**预期收益**

用户可以放心地在已有内容基础上重新生成，不再担心丢失手动调整的内容；同时二次确认避免误触。

---

### BUG-2 三处代码缺陷导致生产渲染失败

**问题描述**

当前视频渲染链路存在三处独立的致命缺陷，任意一处触发均会导致 `renderMedia()` 失败，用户无法导出最终视频。

**缺陷一：`@/` alias 残留**

`lib/remotion/compositions/LayerScene.tsx` 第 19 行：

```ts
import { StudioKeyframe, StudioLayer } from '@/lib/studio/types'
```

Remotion 使用独立的 esbuild/rspack bundler，不读取 Next.js 的 `tsconfig.json` paths 配置，`@/` 无法解析，报 `Module not found`。

修复：改为相对路径 `'../../studio/types'`，与已修复的 `KeyframeScene.tsx` 保持一致。

**缺陷二：`frame-video/stream/[filename]` 路由缺失**

`app/api/studio/render/[id]/route.ts` 中存在对 `/api/studio/frame-video/stream/` 路径的引用和签名逻辑，但对应的 Next.js Route Handler 文件不存在，Remotion 渲染时请求该地址返回 404，视频帧无法加载。

修复：补全 `app/api/studio/frame-video/stream/[filename]/route.ts`，实现 token 验证 + 文件流式返回逻辑。

**缺陷三：URL 拼接逻辑错误**

同文件中，给视频 URL 追加签名 token 时固定使用 `?t=TOKEN`：

```ts
videoSrc = `${baseUrl}${videoSrc}?t=${token}`
```

若原始 URL 已有查询参数（如 `?quality=hd`），拼接结果为 `?quality=hd?t=TOKEN`，URL 格式非法，导致视频请求失败。

修复：检测原始 URL 是否已含 `?`，有则用 `&` 拼接，无则用 `?`：

```ts
const sep = videoSrc.includes('?') ? '&' : '?'
videoSrc = `${baseUrl}${videoSrc}${sep}t=${token}`
```

**预期收益**

三处修复完成后，视频渲染链路恢复可用，用户可正常导出成品视频。

---

### BUG-3 原生字幕图层无法选中、无法添加动效

**问题描述**

在未手动添加图层的情况下，AI 生成的原生字幕层无法在 Studio 编辑器中被选中，动效配置面板也不会出现。

**根本原因**

AI 生成的关键帧使用旧数据结构（`StudioKeyframe.text` 字段直接存文字），而手动添加的图层使用新的 `StudioLayer` 数组结构。两套数据模型并存，编辑器的选中逻辑只处理了 `layers` 数组中的图层，原生 text 字段的内容没有对应的可交互图层实体。

**解决方案**

在渲染和编辑器加载时，对没有 `layers` 数组的旧格式关键帧做数据升级：自动将 `keyframe.text` 转换为一个标准的 `StudioLayer`（type: `'text'`），写入 `keyframe.layers`，后续统一走图层逻辑处理。

```ts
// 数据升级函数（读取项目时执行一次）
function migrateKeyframe(kf: StudioKeyframe): StudioKeyframe {
  if (kf.layers?.length || !kf.text) return kf
  return {
    ...kf,
    layers: [buildDefaultTextLayer(kf.text, kf.textStyle)],
  }
}
```

**预期收益**

旧项目和 AI 生成内容的字幕图层与手动图层行为一致，支持选中、动效配置、样式调整，消除两套数据结构的割裂感。

---

### BUG-4 TR-002 / TR-003 / TR-004 三种转场动效不渲染

**问题描述**

用户在 Studio 中选择 `TR-002-TRANS-SLIDE-HORIZONTAL`、`TR-003-TRANS-CIRCLE-EXPAND`、`TR-004-TRANS-ZOOM-BLUR` 三种转场动效后，导出视频中对应位置为空白，动效未生效。

**根本原因**

`lib/remotion/compositions/StudioVideo.tsx` 的 `renderKitScene()` 函数使用 switch-case 枚举支持的 assetId，这三个 ID 缺少对应 case，走 default 分支返回 null。而对应的 Remotion 组件（`SlideHorizontal`、`CircleExpand`、`ZoomBlur`）已在 `lib/remotion/motion/index.ts` 中导出，只缺渲染层接入。

**解决方案**

在 `renderKitScene()` 中补全三个 case，引入已有组件：

```ts
import { SlideHorizontal, CircleExpand, ZoomBlur } from '../motion'

case 'TR-002-TRANS-SLIDE-HORIZONTAL':
  return <SlideHorizontal />
case 'TR-003-TRANS-CIRCLE-EXPAND':
  return <CircleExpand />
case 'TR-004-TRANS-ZOOM-BLUR':
  return <ZoomBlur />
```

同时清理 switch 中 store 里不存在的 5 个僵尸 case（PK-003/004/005、TR-006/007），避免误导后续开发。

**预期收益**

三种转场动效恢复可用，动效选择面板与实际渲染结果一致，用户选什么出什么。

---

### BUG-5 AI 内容生成模型温度偏高，资讯场景易产生幻觉

**问题描述**

`lib/studio/creative-agent/index.ts` 中 Gemini 模型 `temperature` 固定为 `0.9`。资讯类视频对数字、日期、公司名称等事实性内容要求精确，高温度设置会让模型在信息不足时倾向于"补全"细节而非表达不确定性，产生数据幻觉（编造不存在的数字或事件）。

**解决方案**

按视频风格动态设置温度，在 `CreativeAgentParams` 中根据 `style` 字段区分：

```ts
const temperature = ['news', 'documentary', 'report'].includes(params.style ?? '')
  ? 0.3
  : 0.9
```

资讯/纪录片类场景使用 `0.3`，保证事实准确性；创意/品牌类保持 `0.9`，保留创作发散性。

**预期收益**

资讯类视频生成内容中的数据、时间、机构名称等事实信息准确率提升，降低用户人工校对成本，减少因内容错误导致的信任问题。

---

## 需求实现方案

### 需求-1 LayerScene 补全 hold / out 段动画，增加退场动效入口

**问题描述**

`lib/remotion/compositions/LayerScene.tsx` 的文字图层渲染仅处理了 `animation.in`（入场）阶段，`hold`（保持）和 `out`（退场）段完全缺失，UI 上也没有退场动效选择入口，三段式动画设计形同虚设。

**解决方案**

渲染层：在 `TextContent()` 函数中，按帧进度拆分三段时间窗口，分别渲染对应动效：

```
| in 段（0 ~ inDuration）| hold 段（inDuration ~ totalDur - outDuration）| out 段（最后 outDuration）|
```

- `in` 段：调用 `renderTextMotion(inAssetId, ...)`（已有）
- `hold` 段：静态展示，或播放 hold 循环动效（如呼吸感抖动）
- `out` 段：调用 `renderTextMotion(outAssetId, ...)`，方向/参数与入场反向

UI 层：在 keyframe-card 动效面板中，现有"入场"Tab 旁增加"退场"Tab，复用相同的动效卡片选择组件，选中值写入 `keyframe.animation.out.assetId`。

**预期收益**

视频内容过渡更完整，文字退场有动效衔接，而不是突然消失；用户对每帧动效的控制粒度从 1 段提升到 3 段。

---

### 需求-2 内容生成叙事模型支持资讯并列结构

**问题描述**

`plan_video` 工具和 system prompt 将叙事结构固定为线性故事弧，强制 Agent 为多条独立资讯寻找虚假的叙事主线，导致资讯类视频内容失真、标题空泛。

**解决方案**

① `plan_video` 工具参数增加 `mode` 字段：

```ts
mode: {
  type: 'STRING',
  enum: ['narrative', 'parallel'],
  description: '叙事模式：narrative 线性故事弧（适合品牌/创意视频），parallel 并列条目（适合资讯/新闻视频）'
}
```

② `buildSystemPrompt()` 根据 `mode` 输出不同的结构引导：

- `parallel` 模式：每帧独立，帧标题即为该条新闻的核心事实，无需首尾呼应，不强制叙事弧
- `narrative` 模式：保持现有引导不变

③ `buildInitialMessage()` 根据 `style` 自动推断 `mode`，`news` / `report` 风格默认 `parallel`。

**预期收益**

资讯类视频每帧直接对应一条新闻事实，内容准确，不再被强行包装成品牌叙事；创意类视频行为不变。

---

### 需求-3 内容生成支持触发数据可视化组件

**问题描述**

项目已实现 `DV-001-ANIMATED-LINE-CHART`（折线图）、`DV-002-CIRCULAR-PROGRESS`（环形进度条）等动态图表 Remotion 组件，但 `create_keyframe` 工具无对应参数，Agent 面对数据类内容只能输出静态文字字幕，动态图表能力完全闲置。

**解决方案**

① `create_keyframe` 工具增加可选 `dataViz` 参数：

```ts
dataViz: {
  type: 'OBJECT',
  description: '可选，当帧内容包含可量化数据时填写，触发动态图表渲染',
  properties: {
    type: { type: 'STRING', enum: ['line-chart', 'circular-progress', 'bar-chart'] },
    data: { type: 'OBJECT', description: '图表数据，结构因 type 而异' },
    caption: { type: 'STRING', description: '图表说明文字' }
  }
}
```

② `handleCreateKeyframe` 中，若 `args.dataViz` 存在，将其写入 `keyframe` 的专用字段（需在 `StudioKeyframe` 类型中增加 `dataViz` 槽位）。

③ `KeyframeScene` / `LayerScene` 渲染层新增对 `dataViz` 字段的处理，映射到对应的 DV 组件。

④ System prompt 中增加引导：遇到"增长率、占比、排名"等数据型内容时，优先考虑填写 `dataViz` 字段。

**预期收益**

数据类资讯（如模型评测对比、市值增长、用户规模）可以用动态图表呈现，视觉表现力显著提升，已实现的 DV 组件资产得到实际使用。

---

## 优先级建议

| 编号 | 类型 | 影响面 | 建议优先级 |
|---|---|---|---|
| BUG-2 | 渲染失败 | 所有用户无法导出视频 | P0 立即修复 |
| BUG-1 | 数据丢失 | 手动编辑内容被覆盖 | P0 立即修复 |
| BUG-4 | 功能缺失 | 3 种动效选了没用 | P1 本期 |
| BUG-3 | 交互缺陷 | 旧项目字幕无法编辑 | P1 本期 |
| BUG-5 | 内容质量 | 资讯内容数据失准 | P1 本期 |
| 需求-2 | 内容结构 | 资讯类视频核心能力 | P1 本期 |
| 需求-1 | 动效完整性 | 退场动效体验 | P2 下期 |
| 需求-3 | 能力扩展 | 数据可视化触达 | P2 下期 |
