# 动效库 Phase 1 开发报告

**日期：** 2026-03-17
**分支：** `feat/motion-library-phase1`
**MR：** [Motion Library Phase 1 — 22 Remotion 动效组件 + REST API](https://team.applychart.com/lab/fortran/yongtu-ai/-/merge_requests)

---

## 背景与目标

用图说 Studio 当前视频生成依赖固定模板，缺乏可复用的动效资产体系。本期目标是建立动效库基础架构，为后续 AI 自动选效、设计师扩展、Studio UI 集成提供底层支撑。

---

## 本期交付

### 1. 数据契约

定义了统一的 `MotionAsset` 数据结构（TypeScript），涵盖：
- 基础信息：ID、名称、模块归属、版本
- 多维标签：风格、情绪、节奏、场景、复杂度、优先级
- 参数规格：每个组件支持哪些参数、默认值、说明
- DoD 质量标准：帧率、渲染性能、文件大小、移动端兼容性

### 2. 22 个动效组件

基于 Remotion 4.x 实现，按模块分类如下：

**背景层（5 个）**

| 组件 | 效果 |
|---|---|
| GradientBackground | 双色渐变 + 光晕漂移，无缝循环 |
| ParticleBackground | 粒子浮动叠层，密度/颜色可配 |
| NoiseGrain | 胶片颗粒质感，模拟模拟电影感 |
| GridLines | 科技网格线，支持静止或向下滚动 |
| WaveFlow | 多层正弦波，适合音频/科技场景 |

**Logo 动效（3 个）**

| 组件 | 效果 |
|---|---|
| LogoRevealMinimal | 极简入场：缩放 + 扫光 |
| LogoGlitch | RGB 色差故障，信号干扰感 |
| LogoBreatheLoop | 呼吸缩放 + 光晕脉冲，循环待机 |

**文字动效（6 个）**

| 组件 | 效果 |
|---|---|
| TitleCharBounce | 逐字弹入，支持中文 |
| TitleWipeSlide | 遮罩擦除滑入，高级感 |
| Counter | 数字滚动计数器，支持千位分隔符 |
| TextGlitch | 字符乱码 + 色差，黑客/终端感 |
| Typewriter | 打字机逐字显示，支持多行 |
| WordFadeIn | 词组依次渐入，适合演讲感标题 |

**转场（4 个）**

| 组件 | 效果 |
|---|---|
| FlashCut | 节拍闪光硬切 |
| SlideHorizontal | 水平推入，新旧场景同步运动 |
| CircleExpand | 圆形扩张遮罩转场 |
| ZoomBlur | 缩放模糊推进转场 |

**微动效叠层（4 个）**

| 组件 | 效果 |
|---|---|
| BeatFlash | 节拍光点，适合节奏型视频 |
| CameraShake | 镜头震动，可设定触发帧 |
| ScanLine | 扫描线 + 可选 CRT 纹理 |
| Spotlight | 聚光灯压暗，支持呼吸/漂移模式 |

### 3. REST API

| 接口 | 说明 |
|---|---|
| `GET /api/studio/motion-assets` | 资产列表，支持按风格/场景/复杂度等多维筛选 |
| `GET /api/studio/motion-assets/[id]` | 单个资产完整详情 |
| `GET /api/studio/motion-kits` | 场景套件列表（已预置抖音短视频、产品发布两个套件） |

---

## 如何预览

在本地启动项目后，访问专用预览页：

```bash
cd yongtu-ai
npm run dev
```

浏览器打开：

```
http://localhost:3000/motion-preview
```

**操作方式：**
- 左侧列表列出全部 22 个组件，点击任意一个自动跳转到对应时间段
- 右侧播放器支持播放/暂停、拖动进度条逐帧查看
- 每个片段时长 3 秒（90 帧 @ 30fps）

> 预览页仅供本地开发使用，无需登录，不影响正式功能。

---

## 技术说明

- **SSR 兼容**：所有组件使用确定性数学公式（无 `Math.random`），避免 Remotion 服务端渲染时帧间跳变
- **零侵入**：本次未修改任何现有文件，不影响现有 `StudioVideo` 渲染链路
- **统一导入**：所有组件通过 `@/lib/remotion/motion` 统一导出，调用方无需关心内部路径

---

## 待处理事项

| 事项 | 说明 |
|---|---|
| 视觉 QC | 需逐一确认每个组件效果符合设计预期 |
| Preview GIF | 各组件预览缩略图尚未生成，需跑 Remotion renderMedia |
| Studio UI 集成 | 在 Studio 编辑器内嵌入动效选择面板，计划下一个 MR |

---

*如有问题或调整意见，欢迎在 MR 评论区反馈。*
