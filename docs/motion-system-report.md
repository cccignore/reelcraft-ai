# Yongtu-AI 动效系统建设报告

**项目**：Yongtu-AI 视频创作平台
**文档范围**：动效系统从引入 `/simplify` 代码质量辅助至今的完整优化历程
**日期**：2026-03-18

---

## 一、背景

在引入 `/simplify` skill 之前，项目已有一个初始动效库（22 个基础组件）和配套的 motion-preview 预览页面，但存在以下主要问题：

- 动效种类偏少，缺少数据可视化、音频响应、品牌套件等高阶类型
- 各组件接口不一致，部分组件 props 混乱、命名不规范
- 动效尚未与 Studio 视频制作页面打通，用户无法在创作中使用
- 无项目级开场/转场/收尾机制，只有逐帧动效
- 动效参数全部硬编码，用户无法自定义

引入 `/simplify` 后，该 skill 在每个阶段完成后对代码进行复用性、质量、效率三个维度的审查，推动了代码层面的规范整理，并使后续每一轮改动更加聚焦、精准。

---

## 二、各阶段优化详情

### 阶段一：动效组件接口规范化（commit `bdb0ccb`）

**目标**：在新增组件前，先整理现有组件的混乱状态。

**主要工作**：
- 修复 6 个组件的接口一致性问题（props 命名统一，去除冗余参数）
- 新增 `BrandIntro`（品牌开场）和 `SocialOutro`（社交结尾）两个全屏品牌套件组件
- 确立了"每个组件对外暴露最小必要 props，内部动画逻辑自洽"的设计原则

**关键文件**：`lib/remotion/motion/BrandIntro.tsx`、`SocialOutro.tsx`

---

### 阶段二：背景组件视觉效果精进（commit `0aa777b`）

**目标**：提升已有 M07 背景类组件的视觉质量，使其达到可商用标准。

**主要工作**：
- 重新调整 `GradientBackground`、`ParticleBackground`、`NoiseGrain`、`GridLines`、`WaveFlow` 5 个组件的视觉参数
- 统一色调为深色系（与 Studio 整体风格一致）
- 优化动画节奏，去除过于机械的线性运动，引入 easing

---

### 阶段三：高级动效组件扩充（commit `2be8643`）

**目标**：补全动效库的深度，新增 8 个高级组件并完善注册表。

**新增组件**：

| 类别 | 组件名 | Asset ID | 说明 |
|---|---|---|---|
| M07 背景 | FloatingOrbs3D | BG-006 | 基于 Three.js 的 3D 光球浮动背景 |
| M02 文字 | KineticTitle | MT-010 | 逐词弹入，支持 smooth/bouncy/stiff 三种弹性风格 |
| M10 转场 | LightLeakOverlay | TR-005 | 模拟胶片光漏效果，支持色调偏移和随机种子 |
| M08 数据可视化 | AnimatedLineChart | DV-001 | 带入场动画的折线图，支持自定义数据和颜色 |
| M08 数据可视化 | CircularProgress | DV-002 | 环形进度条，带数字滚动和描边动画 |
| M11 音频可视化 | AudioSpectrum | AV-001 | 频谱柱状图，支持真实音频文件驱动或静态演示 |
| M11 音频可视化 | AudioWaveformLine | AV-002 | 音频波形线，支持填充模式和发光效果 |
| M11 音频可视化 | AudioReactiveBg | AV-003 | 音频响应背景，无音频时以 sin 函数模拟呼吸节奏 |

**配套工作**：
- 在 `lib/motion/store.ts` 完成所有新组件的元数据注册（名称、模块、帧数、标签）
- 在 `lib/remotion/motion/index.ts` 统一导出

---

### 阶段四：Studio 渲染层集成（commit `e99d82f`）

**目标**：将所有新动效接入视频合成渲染管线。

**主要工作**：
- `KeyframeScene.tsx`：在背景层（`renderBackgroundMotion`）、文字层（`renderTextMotion`）、叠加层（`renderOverlayMotion`）三个 switch 函数中各增加新动效的 case
- `SingleMotionPreview.tsx`：新增 10 个 case，支持悬停预览弹层
- `MotionPreview.tsx`：预览合成总时长从 24 段扩展至 34 段，补全 10 个 `Series.Sequence` 片段
- `app/motion-preview/page.tsx`：侧边栏 ASSETS 数组从 24 条扩展至 34 条，正确映射每个 asset 的帧偏移量

---

### 阶段五：Studio 选效面板集成（commit `39a91fa`）

**目标**：用户在 Studio 关键帧编辑卡片中可以选择并预览所有新动效。

**主要工作**：
- `keyframe-card.tsx` 中的三个选项数组各扩充：
  - `BG_MOTIONS`：新增 BG-006（3D光球）、AV-003（音频响应）
  - `TEXT_MOTIONS`：新增 MT-010（逐词弹入）
  - `OVERLAY_MOTIONS`：新增 TR-005（光晕叠层）、DV-001（折线图）、DV-002（环形进度）、AV-001（频谱柱状）、AV-002（音频波形）
- 每个新动效配有缩略图 CSS 样式（`thumbStyle`）和简短标签（`thumbLabel`）

---

### 阶段六：场景套件系统（commit `c639b64`）

**目标**：在逐帧动效之上，建立项目级的开场/转场/收尾机制。

**设计思路**：
逐帧 `motionEffects` 只作用于单帧内容，而 `SceneKits` 作用于整个项目结构——开场是第一帧之前插入的独立片段，转场是每两帧之间插入的过渡片段，收尾是最后一帧之后的品牌收场。

**主要工作**：

- **类型层**：`lib/studio/types.ts` 新增 `SceneKits` 接口，`StudioProject` 和 `StudioVideoProps` 增加 `sceneKits?` 字段
- **渲染层**：`StudioVideo.tsx` 重构 Series 拼接逻辑，按 `intro → [trans → keyframe] × N → outro` 顺序构建序列；新增 `KIT_FRAMES` 常量映射和 `getKitFrames()` 导出函数
- **UI 层**：新建 `SceneKitPanel` 组件（开场/转场/收尾三个可展开槽位，CSS 缩略图，支持清空）
- **播放层**：`PreviewPlayer` 的 `calcDurationFrames` 纳入套件帧数计算，`inputProps` 传入 `sceneKits`
- **页面层**：`page.tsx` 左栏 SceneKitPanel 置于 KeyframeList 上方

---

### 阶段七：参数化与滚动修复（当前版本）

**目标**：解决三个遗留问题：① 数据可视化参数硬编码；② 动效选择面板滚动失效；③ 场景套件参数硬编码。

**参数化改动**：

- `lib/studio/types.ts`：`motionEffects` 三个槽位 + `SceneKits` 三个槽位统一增加 `params?: Record<string, unknown>`，向后兼容
- `KeyframeScene.tsx`：`renderOverlayMotion` 接受 params，DV-001 读取 `params.data`，DV-002 读取 `params.value`，无 params 时 fallback 示例数据
- `StudioVideo.tsx`：`renderKitScene` 接受 params，BrandIntro 读取 `params.logoText` / `params.accentColor`，SocialOutro 读取 `params.ctaText` / `params.handle`，均有默认值 fallback
- `keyframe-card.tsx`：叠层选中 DV-001 时显示折线数据输入框（逗号分隔整数），选中 DV-002 时显示进度值输入框（0–100），失焦时写入 params
- `scene-kit-panel.tsx`：选中 PK-001 后显示品牌名/强调色输入，选中 PK-002 后显示品牌名/CTA文字/账号输入，失焦时写入 params

**滚动修复**：
- `page.tsx`：`<KeyframeList>` 外层加 `<div className="flex-1 min-h-0">`，修复 SceneKitPanel 加入后 KeyframeList 高度计算错误、内部 `overflow-y-auto` 无效的问题

---

## 三、当前动效库全景

共 **39 个组件**，分 9 个模块：

| 模块 | 数量 | 代表组件 |
|---|---|---|
| M01 Logo 动效 | 3 | LogoRevealMinimal, LogoBreatheLoop, LogoGlitch |
| M02 文字动效 | 10 | TitleCharBounce, Typewriter, TextGlitch, KineticTitle… |
| M03 数字动效 | 1 | Counter |
| M05 过场动效 | 5 | FadeUp, SlideHorizontal, ZoomBlur, FlashCut, LightLeakOverlay |
| M07 背景动效 | 5 | GradientBackground, ParticleBackground, GridLines, WaveFlow, FloatingOrbs3D |
| M08 数据可视化 | 2 | AnimatedLineChart, CircularProgress |
| M09 微动效叠层 | 6 | BeatFlash, CameraShake, ScanLine, Spotlight, MorphBlob, SpeedLines |
| M11 音频可视化 | 3 | AudioSpectrum, AudioWaveformLine, AudioReactiveBg |
| PK 品牌套件 | 2 | BrandIntro, SocialOutro |
| 工具组件 | 2 | SplitReveal, CircleExpand |

Studio 用户可直接使用的动效共 **34 个**（叠层 11 个、背景 7 个、文字 10 个 + 场景套件 4 个）。

---

## 四、遗留技术债

| 问题 | 影响范围 | 说明 |
|---|---|---|
| AudioSpectrum / AudioWaveformLine 缺少真实音频 `src` | AV-001, AV-002 | 当前为静态演示，需要传入 Remotion `staticFile` 路径才能真实响应 |
| `@types/three` 未安装 | FloatingOrbs3D (BG-006) | Three.js 无类型声明，编译有隐式 any 警告 |
| `KineticTitle` 使用了已废弃的 `premountFor` prop | MT-010 | Remotion 新版 API 移除了该字段，需替换为等效实现 |
| DV-001/002 params 仅叠层面板有 UI | 数据可视化 | 背景/文字槽位的 params 暂无 UI 入口 |

---

## 五、未来优化方向

### 5.1 动效精品化——持续精准打磨每一个动效（核心长期方向）

目标是让每一个动效都达到**高级、简洁、实用**的标准。

**执行思路**：

- **逐组件复盘**：对 39 个组件逐一评估，重点检查动画曲线（easing）是否自然、节奏是否符合视频场景、视觉是否过于复杂或过于简陋
- **统一动效语言**：建立全局时间标准（入场 0–15 帧，保持 15–75 帧，退场 75–90 帧），所有组件对齐，避免混乱
- **减法优化**：对视觉元素冗余的组件（如 MorphBlob、SpeedLines）精简参数，去掉花哨噪点，保留核心运动感
- **加法优化**：对视觉过于平淡的组件（如 ScanLine、GridLines）增加微妙的深度感（层次、发光、景深模糊）
- **品牌套件精品化重点**：BrandIntro / SocialOutro 作为视频首尾帧，视觉标准最高，需支持更多自定义（字体风格、颜色方案、布局变体）

---

### 5.2 音频系统打通

- 为项目添加背景音乐上传/选择功能，通过 Remotion `Audio` 组件接入
- AV-001 / AV-002 / AV-003 自动绑定项目音频文件，实现真实音频可视化驱动

---

### 5.3 动效预设模板

- 将若干动效组合打包为「视频风格模板」，例如：
  - 科技感 = BG-004（网格）+ MT-009（劈裂入场）+ MM-003（扫描线）+ PK-001（品牌开场）
  - 高端商务 = BG-001（渐变光晕）+ MT-002（滑入擦除）+ MM-004（聚光灯）+ PK-002（社交结尾）
- 用户一键应用模板，快速建立风格统一的视频

---

### 5.4 动效时间轴精细控制

- 当前每帧动效从第 0 帧开始，未来支持在时间轴上拖拽动效的起始时间点
- 支持多个叠加层同时运行（当前每类只支持一个）
- 支持动效时长独立于帧时长调整

---

### 5.5 导出质量与平台适配

- 渲染参数支持用户配置（码率、分辨率、帧率）
- 针对短视频平台各自的规格（抖音 9:16 / B站 16:9 / 微信视频号 1:1）提供一键适配预设

---

*本文档基于 git 历史与代码现状整理，如需更新请同步修改对应章节。*
