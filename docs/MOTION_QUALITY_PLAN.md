# 方向 A：动效精品化规划

> 目标：在不破坏现有接口的前提下，逐步把 39 个组件打磨成有统一节奏感、有层次、克制不花哨的精品动效库。

---

## 一、核心标准：90 帧时序规范

所有可独立使用的组件，默认按 **3s / 30fps / 90帧** 一个完整 clip 设计：

| 阶段 | 帧范围 | 时长 | 职责 |
|------|--------|------|------|
| 入场 | 0–15f  | 0.5s | 元素出现，用 spring 或 ease-out |
| 保持 | 15–75f | 2.0s | 持续展示，可有环境循环动效 |
| 退场 | 75–90f | 0.5s | 淡出 / 位移消失，干净利落 |

**当前问题**：大多数组件只有入场逻辑，缺少退场；背景类组件（GradientBackground、GridLines）没有入场/退场概念，需新增 `showIn` / `showOut` 开关参数支持嵌入场景。

**行动**：在 `tokens.ts` 补充时序常量：

```ts
export const timing = {
  inStart: 0,
  inEnd: 15,
  holdStart: 15,
  holdEnd: 75,
  outStart: 75,
  outEnd: 90,
  total: 90,
} as const
```

---

## 二、需要做减法的组件

### 2.1 MorphBlob（MM-005）— 当前问题：呼吸幅度过大

**现状**：
- `breathScale` 范围 0.92→1.08，±8% 缩放，肉眼可感知抖动
- `blur(40px)` 在某些背景色下过于抢眼
- 默认 `opacity=0.35` 尚可，但配合大 scale 波动感觉不稳

**目标**：降低存在感，成为"感知到但不注目"的环境层

**改动方案**：
- `breathScale` 范围收窄至 0.97→1.03（±3%）
- `blur` 默认从 40px 降至 30px，新增 `blur` prop 可调
- 增加入场动画（0–15f 从 opacity=0 淡入）
- 增加退场动画（75–90f 淡出）
- 变形频率降低：`t` 周期从 90f 延长至 120f

**新增参数**：`blur?: number`（默认 30）、`showIn?: boolean`、`showOut?: boolean`

---

### 2.2 SpeedLines（MM-006）— 当前问题：每帧闪烁、冲击感过强

**现状**：
- `lineOpacity` 用 `Math.sin(phase + t * 2)` 驱动，t 每帧变化，导致每帧都在闪
- 默认 `opacity=0.6`、24 根线，整体太重
- 设计意图是"漫画冲击感"，但在视频里显得廉价

**目标**：保留速度感，去掉闪烁，更像高端运动摄影感

**改动方案**：
- `lineOpacity` 改用慢速 sine（周期 60f），消除逐帧可感的闪烁
- 默认 `opacity` 从 0.6 降至 0.4
- 默认 `lineCount` 从 24 降至 16
- 入场保留（0–15f），补充退场（75–90f 整体 opacity 归零）
- 新增 `style?: 'impact' | 'elegant'`：`impact` 保留现有密集感，`elegant` 默认使用更少更长的线

**新增参数**：`style?: 'impact' | 'elegant'`（默认 `'elegant'`）

---

## 三、需要加深度的组件

### 3.1 ScanLine（MM-003）— 当前问题：过于单薄

**现状**：
- 只有一道扫描线，效果直白
- CRT 纹理（`crtLines`）是静态 SVG，没有动效
- 速度参数 `speed=0.008` 是绝对值，与 fps 无关，不稳定

**目标**：有层次的科技感监控画面

**改动方案**：
- 修复 speed：改为 `(frame * speed) / fps`，fps 自适应
- 增加**副扫描线**：主线速度 1x，副线速度 0.3x，透明度 0.3，宽度减半
- 主线增加**横向扰动**：每帧微量随机 ±2px 水平偏移（用 sin 模拟，非真随机）
- CRT 纹理增加**行扫描动效**：每隔 3 行有一行亮度略高，此高亮行缓慢向下移动（30px/s）
- 新增 `intensity?: 'light' | 'normal' | 'heavy'` 控制整体强度

**新增参数**：`intensity?: 'light' | 'normal' | 'heavy'`（默认 `'normal'`）、`dualScan?: boolean`（默认 `true`）

---

### 3.2 GridLines（BG-004）— 当前问题：平面感，无深度

**现状**：
- 均匀等距网格，无远近透视感
- 竖线静止不动，横线单调向下滚动
- 节点（交叉点）没有任何强调

**目标**：有科技感纵深的数据可视化底层网格

**改动方案**：
- 增加**透视模式**（`perspective?: boolean` 默认 `false`）：靠近下边缘的格子更大，模拟消失点在画面中央上方的透视网格
- 增加**交叉节点高亮**（`nodeDots?: boolean` 默认 `false`）：在竖横线交叉点画小圆点（r=1.5），带呼吸感 opacity 变化
- 增加**节点脉冲**：随机节点每隔 60f 触发一次扩散圆环动画（类似 ping 效果）
- 竖线也支持缓慢水平漂移（`driftX?: number` 默认 0）

**新增参数**：`perspective?: boolean`、`nodeDots?: boolean`、`driftX?: number`

---

## 四、套件增强：BrandIntro / SocialOutro

### 4.1 BrandIntro（PK-001）— 增加变体

**现状**：只有一种布局：居中 Logo + Slogan，字体硬编码。

**目标**：支持 3 种常用开场变体，满足不同视频调性。

**新增 `variant` prop**：

| 变体 | 布局 | 适用场景 |
|------|------|---------|
| `'centered'`（现有） | Logo 居中，Slogan 下方 | 品牌宣传片 |
| `'minimal'` | 只有细线 + 小 Logo，无大字 | 知识类、财经类视频 |
| `'side'` | Logo 靠左，Slogan 右侧纵向排列 | 科技感频道 |

**其他改动**：
- 新增 `fontFamily?: string` prop（默认保持 Arial Black，不破坏现有）
- 新增 `logoImage?: string` prop：当传入图片 URL 时，用 `<Img>` 替代文字 Logo（Remotion 原生支持）
- Spring 配置改用 `tokens.spring.gentle`，与库统一

---

### 4.2 SocialOutro（PK-002）— 增加变体 + 多平台支持

**现状**：固定布局：Logo + CTA + Handle + QR，只有一种结构。

**目标**：支持 2 种变体，并支持多平台图标。

**新增 `variant` prop**：

| 变体 | 布局 | 适用场景 |
|------|------|---------|
| `'full'`（现有） | Logo + CTA + Handle + QR | 标准结尾 |
| `'minimal'` | 只有 Handle + 细装饰线，无 QR、无 Logo | 短视频快节奏结尾 |

**其他改动**：
- 新增 `platform?: 'generic' | 'weibo' | 'wechat' | 'douyin' | 'youtube'`：在 handle 左侧显示对应平台 SVG 图标
- `qrImage?: string`：支持传入真实二维码图片（用 Remotion `<Img>`），不传则显示现有占位符
- 底部光带扫入动效加入**第三条更细的辅助线**，增强层次感

---

## 五、缺失组件补充清单

> 基于 Aicoin 财经视频实际使用场景，梳理出以下高价值空缺。

### 5.1 M08 Overlay — 新模块（叠加信息层）

这类组件在视频里"长驻"屏幕，是现有库最大的空白。

---

#### OV-001 · LowerThird（字幕条）P0

**用途**：下三分之一区域的信息条，人名、职位、来源标注，每个视频都用。

**动效设计**：
- 入场：从左侧滑入 + opacity，0–15f
- 保持：持续展示
- 退场：向左滑出 + opacity，支持 `showOut`

**参数**：
```
title       — 主标题文字
subtitle    — 副标题（职位/来源）
accentColor — 左侧强调色块颜色
variant     — 'bar'（色块+文字）| 'line'（细线+文字）| 'minimal'（纯文字）
position    — 'bottom-left' | 'bottom-right' | 'top-left'
```

---

#### OV-002 · TickerTape（滚动字幕条）P1

**用途**：底部横向持续滚动的新闻/价格播报条，财经频道标配。

**动效设计**：
- 内容无缝循环向左滚动
- 入场：从底部整体上移淡入
- 支持分隔符（`•` 或 `|`）

**参数**：
```
items       — string[] 播报内容列表
scrollSpeed — 滚动速度（px/frame），默认 2
bgColor     — 条背景色
separator   — 条目分隔符，默认 '  •  '
```

---

#### OV-003 · AlertBanner（警报横幅）P2

**用途**：从顶部下滑的警报/Breaking 横幅，适合重大行情播报。

**动效设计**：
- 入场：从画面上方滑入，弹性落地
- 可配置持续时长后自动退场
- 左侧有闪烁警告图标（可关闭）

**参数**：
```
text        — 横幅文字
level       — 'info' | 'warning' | 'alert'（影响配色）
showIcon    — 是否显示左侧闪烁图标，默认 true
```

---

### 5.2 M06 DataViz — 扩充

现有只有折线图和环形进度，缺少加密财经核心图表。

---

#### DV-003 · CandlestickChart（K 线图）P0

**用途**：Aicoin 核心场景，展示价格走势 K 线动效。

**动效设计**：
- K 线从左向右逐根出现（每根有独立入场延迟）
- 每根 K 线的实体从中心向上下展开（scale Y）
- 影线（上下影）在实体展开后淡入
- 涨跌颜色：涨 `#26A69A`（绿）/ 跌 `#EF5350`（红）

**参数**：
```ts
interface CandleData {
  open: number; high: number; low: number; close: number; label?: string
}
data            — CandleData[]
bullColor       — 阳线颜色，默认 #26A69A
bearColor       — 阴线颜色，默认 #EF5350
animationFrames — 总动画帧数，默认 60
showVolume      — 是否在底部显示成交量柱，默认 false
```

---

#### DV-004 · BarChart（柱状图）P1

**用途**：数据对比、市值排行、交易量对比。

**动效设计**：
- 柱子从底部向上生长，每根有 stagger 延迟
- 支持横向（`horizontal`）和纵向（`vertical`）两种方向
- 柱顶有数值标签淡入

**参数**：
```
data            — {value, label, color?}[]
direction       — 'vertical' | 'horizontal'，默认 'vertical'
animationFrames — 默认 45
showValues      — 是否显示柱顶数值，默认 true
```

---

#### DV-005 · PriceChange（涨跌幅指示器）P0

**用途**：展示价格变动百分比，Aicoin 最高频的数据展示单元。

**动效设计**：
- 主数字用 Counter 动效滚动到目标值
- 正值：绿色 + 向上箭头弹入
- 负值：红色 + 向下箭头弹入
- 可选：背景色块（pill 胶囊形状）

**参数**：
```
value       — 目标百分比（正负浮点数）
showArrow   — 是否显示方向箭头，默认 true
showBg      — 是否显示背景胶囊，默认 false
bullColor   — 正值颜色，默认 #26A69A
bearColor   — 负值颜色，默认 #EF5350
fontSize    — 字号，默认 80
```

---

### 5.3 M03 Transition — 补全基础过渡

#### TR-006 · CrossFade（交叉淡入淡出）P1

**用途**：最基础的场景过渡，与 `@remotion/transitions` 配合使用，但需要一个符合本库风格的封装。

**动效设计**：
- 前场景 opacity 1→0，后场景 opacity 0→1，时序可控
- 支持经过黑场（`throughBlack`）

**参数**：
```
durationFrames — 过渡帧数，默认 20
throughBlack   — 是否经过黑场，默认 false
```

---

### 5.4 M10 Package — 新套件

#### PK-003 · ChapterTitle（章节标题卡）P1

**用途**：长视频（教程、深度分析）章节切换的全屏标题卡，替代单调的黑屏切场。

**动效序列**：
```
0–15f   背景从黑场淡入（同 BrandIntro minimal 变体）
5–25f   章节编号（如 "01"）从左滑入
15–40f  章节标题大字弹入
30–60f  副标题淡入
70–90f  整体淡出
```

**参数**：
```
chapterNumber — 章节编号，如 '01'
title         — 章节标题
subtitle      — 副标题（可选）
accentColor   — 强调色
bgColor       — 背景色，默认 #000000
```

---

## 六、全库系统性任务

### 5.1 tokens.ts 补充

- [ ] 补充 `timing` 时序常量（见第一节）
- [ ] 审计所有组件是否使用 `dur` / `ease` / `dist` / `spring`，未使用的改为引用 tokens

### 5.2 统一退场支持

以下组件只有入场，需补充退场（75–90f opacity 归零或位移出画面）：

| 组件 | 当前状态 | 退场方式 |
|------|---------|---------|
| FadeUp | 只有入场 | opacity 0 + translateY(-8px) |
| ScaleIn | 只有入场 | opacity 0 + scale(0.96) |
| TitleCharBounce | 只有入场 | 整体 opacity 归零 |
| WordFadeIn | 只有入场 | 整体 opacity 归零 |
| FlipReveal | 只有入场 | 反向翻转退出 |
| SplitReveal | 只有入场 | 反向收拢退出 |

均通过新增 `showOut?: boolean`（默认 `false`）控制，不破坏现有用法。

### 5.3 组件文档头注释规范

当前部分组件缺少头部注释（ScanLine、GridLines）。统一补充：资产 ID、模块、难度、优先级、用法说明、可替换参数。

---

## 七、实施优先级（含新增组件）

### 现有组件打磨

| 优先级 | 任务 | 理由 |
|--------|------|------|
| P0 | tokens.ts 补充 `timing` | 所有后续工作的基础 |
| P0 | MorphBlob 减法 | 当前最影响画面整体质感 |
| P0 | SpeedLines 减法 | 闪烁问题明显 |
| P1 | ScanLine 加深度 | 使用频率高，提升空间大 |
| P1 | GridLines 加深度 | 配合 GradientBackground 的核心背景组合 |
| P1 | BrandIntro 变体 | 直接影响视频开头第一印象 |
| P2 | SocialOutro 变体 | 结尾套件扩展 |
| P2 | 全库退场动效补充 | 系统化工作，分批完成 |
| P3 | 文档头注释补全 | 整理性工作 |

### 新增组件

| 优先级 | 组件 | 理由 |
|--------|------|------|
| P0 | DV-005 PriceChange | Aicoin 最高频展示单元 |
| P0 | DV-003 CandlestickChart | 加密财经核心图表，现有库完全空白 |
| P0 | OV-001 LowerThird | 每个视频都用，优先级最高的缺口 |
| P1 | DV-004 BarChart | 常用数据对比图 |
| P1 | PK-003 ChapterTitle | 长视频结构化必备 |
| P1 | TR-006 CrossFade | 基础过渡缺口 |
| P2 | OV-002 TickerTape | 财经频道氛围营造 |
| P2 | OV-003 AlertBanner | 行情事件播报 |

---

## 八、不做的事（边界）

- 不改变任何现有 prop 名称或默认值（向后兼容）
- 不引入新的第三方依赖
- 不修改 `index.ts` 的导出结构（只新增）
- 不涉及 `lib/remotion/motion/` 以外的任何文件
- 不修改 `tokens.ts` 已有常量的值

---

*最后更新：2026-03-18 | 现有 39 个 → 补全后共 47 个组件*
