# 动效库 Studio 集成开发报告

**项目**：用图说（Yongtu-AI）Studio
**分支**：`feat/studio-motion-effects`
**提交**：`3b07631`
**日期**：2026-03-17
**作者**：wwxdsg

---

## 一、背景与目标

### 1.1 需求来源

用图说 Studio 的动效库（Motion Library）已在 `lib/remotion/motion/` 下完成了基础组件建设（Phase 1），共有 24 个可用 Remotion 组件，但这些组件仅能在 Remotion Studio 开发预览中使用，**未与 Studio 视频创作流程打通**——用户在编辑关键帧时无法选择和应用动效。

与此同时，常见视频工具（如 CapCut、Jianying、Adobe Express 等）首页演示中频繁出现的 **3D 翻转**、**变形冲击**、**速度线**、**流体变形** 等高吸引力特效在动效库中也尚未实现。

### 1.2 本次目标

1. 将动效库接入 Studio keyframe 编辑 UI，支持每帧独立选择背景/文字/叠加动效
2. 新增 5 个高视觉冲击力特效组件（翻转、爆破、劈裂、变形 Blob、速度线）
3. 提供实时悬停预览，降低选择动效的认知成本

---

## 二、实施内容

### 2.1 总览

| 类别 | 内容 | 文件数 |
|------|------|--------|
| 数据模型扩展 | `StudioKeyframe.motionEffects` 新增 `textEffect` 槽位 | 1 |
| 新增 Remotion 组件 | FlipReveal / ZoomPunch / SplitReveal / MorphBlob / SpeedLines | 5 |
| 渲染层接入 | KeyframeScene 三层动效渲染 + 新组件 case | 1 |
| 预览合成 | SingleMotionPreview 覆盖全部 20 个动效资产 | 1 |
| Studio UI | keyframe-card 3-Tab 动效面板 + 悬停 Player 预览 | 1 |
| 导出入口 | motion/index.ts 更新导出 | 1 |
| **合计** | | **10 个文件** |

---

## 三、数据模型变更

**文件**：`lib/studio/types.ts`

```typescript
// Before
motionEffects?: {
  background?: { assetId: string }
  overlay?: { assetId: string }
}

// After
motionEffects?: {
  background?: { assetId: string }   // M07_Background
  textEffect?: { assetId: string }   // M02_Text（新增）
  overlay?: { assetId: string }      // M09_MicroMotion
}
```

**兼容性**：字段为可选（`?:`），旧数据无 `textEffect` 时行为不变，完全向后兼容。

---

## 四、新增动效组件

### 4.1 MT-007 · 3D翻转入场（FlipReveal）

**资产 ID**：`MT-007-TEXT-FLIP-3D`
**模块**：M02_Text | **难度**：L2 | **时长**：约 0.8s

**实现原理**：
- 将文字按空格拆分为词组
- 每词以 `perspective(800px) rotateX(-90deg→0deg)` 翻转入场
- `spring({ damping: 22, stiffness: 140 })` 控制弹性，带轻微 overshoot
- `staggerFrames=6` 控制词间错开时间

```tsx
<FlipReveal text="3D 翻转 效果" color="#FFFFFF" fontSize={80} staggerFrames={6} />
```

**视觉效果**：像书页翻开一样，每个词从底部向前翻出，具有强烈的空间层次感。

---

### 4.2 MT-008 · 爆破冲击入场（ZoomPunch）

**资产 ID**：`MT-008-TEXT-ZOOM-PUNCH`
**模块**：M02_Text | **难度**：L1 | **时长**：约 0.5s

**实现原理**：
- 整段文字从 `scale(3.5)` 弹性收缩到 `scale(1)`
- `spring({ damping: 14, stiffness: 200 })` 产生明显弹性 overshoot
- 低 damping 值（14）使文字在定位前产生 2-3 次微小反弹

```tsx
<ZoomPunch text="冲击爆破" color="#FFFFFF" fontSize={100} startScale={4} damping={12} />
```

**视觉效果**：文字从大到小猛地压入，像拳头击打屏幕，配合卡点音效效果极佳。

---

### 4.3 MT-009 · 劈裂入场（SplitReveal）

**资产 ID**：`MT-009-TEXT-SPLIT-REVEAL`
**模块**：M02_Text | **难度**：L2 | **时长**：约 0.7s

**实现原理**：
- 文字渲染两次，分别用 `clip-path: inset(0 0 50% 0)` 和 `inset(50% 0 0 0)` 裁取上下两半
- 上半从 `translateY(-60px)` 落下，下半从 `translateY(60px)` 升起
- `spring({ damping: 24, stiffness: 160 })` 控制合拢动作

```tsx
<SplitReveal text="劈裂入场效果" color="#FFFFFF" fontSize={80} splitDist={80} />
```

**视觉效果**：文字像被刀劈开后从两端合拢，有强烈的机械感和仪式感。

---

### 4.4 MM-005 · 有机 Blob 变形叠加（MorphBlob）

**资产 ID**：`MM-005-MORPH-BLOB`
**模块**：M09_MicroMotion | **难度**：L2 | **时长**：循环

**实现原理**：
- 使用 CSS `border-radius` 8控制点语法（`tl% tr% br% bl% / ...`）
- 8个半径值分别由不同相位的 `sin` 函数驱动，造成有机不规则变形
- 叠加 `filter: blur(40px)` 产生柔和光晕感，`radial-gradient` 控制颜色分布
- 可多实例叠加（不同颜色/速度/位置）增强层次

```tsx
<MorphBlob color="#7B2FFF" opacity={0.4} size={65} posX={50} posY={50} />
```

**视觉效果**：类似液态光球在屏幕中缓慢变形流动，适合高端科技感/创意感背景叠加。

---

### 4.5 MM-006 · 放射速度线（SpeedLines）

**资产 ID**：`MM-006-SPEED-LINES`
**模块**：M09_MicroMotion | **难度**：L2 | **时长**：循环

**实现原理**：
- SVG `viewBox="0 0 100 100"` 坐标系，24条线从中心向外放射
- 每条线的起止半径、线宽、透明度均由 `sin` + 相位偏移驱动，造成不均匀感
- `pulsing=true` 时整体透明度用低频 `sin` 做脉冲呼吸，与音乐节奏感吻合
- 入场时 `enterProgress` 控制线条从 0 长度伸展出来

```tsx
<SpeedLines color="#FFFFFF" lineCount={28} opacity={0.7} posX={50} posY={50} pulsing />
```

**视觉效果**：类似漫画/动画中的速度线，从中心向外爆发，强化冲击感和动感。

---

## 五、渲染层接入（KeyframeScene）

**文件**：`lib/remotion/compositions/KeyframeScene.tsx`

每个关键帧的渲染层次（从底到顶）：

```
1. 背景层：视频 > 图片 > 纯色渐变
2. 背景动效层（M07）: renderBackgroundMotion(background.assetId)
3. 暗化遮罩
4. 底部渐变（cinematic/documentary 风格）
5. 文字层：有 textEffect 时使用 renderTextMotion()，否则用默认 spring 动画
6. 叠加动效层（M09）: renderOverlayMotion(overlay.assetId)
7. 入场过渡遮罩（TransitionOverlay）
```

新增渲染 case 清单：

| 函数 | 新增 case |
|------|-----------|
| `renderTextMotion` | MT-007 FlipReveal / MT-008 ZoomPunch / MT-009 SplitReveal |
| `renderOverlayMotion` | MM-005 MorphBlob / MM-006 SpeedLines |

---

## 六、预览合成（SingleMotionPreview）

**文件**：`lib/remotion/compositions/SingleMotionPreview.tsx`（新建）

供 keyframe-card 悬停预览弹层使用的独立 Remotion 合成。

| 属性 | 值 |
|------|-----|
| 时长 | 90 帧（3s @30fps） |
| 尺寸 | 1920×1080（Player 缩放到 240×135 显示） |
| 播放 | 自动循环，无控制条 |
| 覆盖资产 | BG×5 + MT×9 + MM×6 = **20个** |

每个 case 提供有代表性的演示内容（示例文字/配色），让用户在 300ms 悬停后即可看到真实动效效果。

---

## 七、Studio UI（keyframe-card）

**文件**：`components/dashboard/studio/keyframe-card.tsx`

### 7.1 整体结构

```
动效区（MotionEffectsSection）
├── 标题行
│   ├── "动效" label
│   ├── 已选 chips（可 × 移除）
│   └── "选择/收起" toggle
└── 展开面板（collapsible）
    ├── Tab 栏：[背景] [文字] [叠层]（有选中时显示紫点）
    └── 3列卡片网格
        ├── "无效果"（取消选择）
        └── 动效卡片（CSS缩略图 + 中文名）
            └── 悬停 300ms → MotionPreviewPopover
```

### 7.2 动效选项数量

| Tab | 动效数（含"无效果"） |
|-----|---------------------|
| 背景 | 5 + 1 = **6个** |
| 文字 | 9 + 1 = **10个** |
| 叠层 | 6 + 1 = **7个** |

### 7.3 悬停预览技术细节

- 延迟 300ms 触发（避免鼠标划过时频繁渲染）
- 使用 `@remotion/player` 的 `<Player>` 组件，直接传入 `SingleMotionPreview` component
- 弹层宽高 240×135，使用 `fixed` 定位，自动做窗口边界 clamp
- 弹层显示在卡片上方（`topY - H - 8px`）

---

## 八、文件变更清单

| 文件 | 变更类型 | 说明 |
|------|---------|------|
| `lib/studio/types.ts` | 修改 | 新增 `textEffect` 字段 |
| `lib/remotion/motion/FlipReveal.tsx` | 新建 | MT-007 3D翻转 |
| `lib/remotion/motion/ZoomPunch.tsx` | 新建 | MT-008 爆破冲击 |
| `lib/remotion/motion/SplitReveal.tsx` | 新建 | MT-009 劈裂入场 |
| `lib/remotion/motion/MorphBlob.tsx` | 新建 | MM-005 Blob变形 |
| `lib/remotion/motion/SpeedLines.tsx` | 新建 | MM-006 速度线 |
| `lib/remotion/motion/index.ts` | 修改 | 导出5个新组件 |
| `lib/remotion/compositions/KeyframeScene.tsx` | 修改 | 三层动效渲染接入，新增5个case |
| `lib/remotion/compositions/SingleMotionPreview.tsx` | 新建 | 全量预览合成（20个资产） |
| `components/dashboard/studio/keyframe-card.tsx` | 修改 | 3-Tab 动效面板 + 悬停预览 |

**代码量**：+1213 行 / -27 行

---

## 九、验证方式

### 9.1 功能验证步骤

```bash
npm run dev
```

1. 打开 Studio，创建或选择一个项目
2. 展开任意关键帧
3. 滚动到底部「动效」区，点击「选择」
4. 切换三个 Tab：背景 / 文字 / 叠层
5. 悬停任意动效卡片超过 300ms，确认弹出 Remotion Player 预览
6. 选择「3D翻转」「爆破冲击」「劈裂入场」，确认 chip 显示
7. 点击 chip 上的 × 确认可移除
8. 在 Studio 预览播放器中确认动效渲染生效

### 9.2 逐组件验证清单

| 组件 | 预览可见 | 渲染正确 | 移除后恢复默认 |
|------|---------|---------|--------------|
| MT-007 FlipReveal | ☐ | ☐ | ☐ |
| MT-008 ZoomPunch | ☐ | ☐ | ☐ |
| MT-009 SplitReveal | ☐ | ☐ | ☐ |
| MM-005 MorphBlob | ☐ | ☐ | ☐ |
| MM-006 SpeedLines | ☐ | ☐ | ☐ |

### 9.3 回归验证

- [ ] 未选任何动效的关键帧：视频渲染行为与改动前一致
- [ ] 旧项目（无 `motionEffects` 字段）：正常打开，无报错
- [ ] 已选旧动效（BG/Overlay，无 textEffect）：正常显示，chip 显示正确

---

## 十、已知限制与后续建议

| 项目 | 说明 | 建议 |
|------|------|------|
| MorphBlob 性能 | `border-radius` 8点动画在低端设备可能有掉帧 | 可考虑 Canvas 实现替代 |
| SpeedLines SVG | 大量 SVG line 节点，每帧重绘 | 可考虑 Canvas 或 WebGL |
| MT-009 SplitReveal | `clipPath: inset` 在部分旧版 Safari 有兼容问题 | 可用 `overflow: hidden` + 绝对定位替代 |
| 文字动效与字体 | FlipReveal/ZoomPunch 的 perspective 效果在等宽字体下更显著 | 可按视频 style 自动选择字体 |
| 缩略图 CSS | 当前使用 CSS 纯色/渐变模拟，与实际效果有差距 | Phase 2 可用 GIF 截图替代 |

---

## 附录：动效资产 ID 完整对照表（本次新增）

```
MT-007-TEXT-FLIP-3D         → FlipReveal.tsx
MT-008-TEXT-ZOOM-PUNCH      → ZoomPunch.tsx
MT-009-TEXT-SPLIT-REVEAL    → SplitReveal.tsx
MM-005-MORPH-BLOB           → MorphBlob.tsx
MM-006-SPEED-LINES          → SpeedLines.tsx
```

现有全量动效（截至本次提交）：

```
# M07 背景（5个）
BG-001-GRADIENT-FLOW-STD       BG-002-PARTICLE-FLOAT-DARK
BG-003-NOISE-GRAIN-OVERLAY     BG-004-GRID-LINES-TECH
BG-005-WAVE-FLOW-AUDIO

# M02 文字（9个）
MT-001-TITLE-CHAR-BOUNCE       MT-002-TITLE-WIPE-SLIDE
MT-003-NUM-COUNTER-ROLL        MT-004-TEXT-GLITCH-DIGITAL
MT-005-TEXT-TYPEWRITER         MT-006-WORD-FADE-IN
MT-007-TEXT-FLIP-3D ✨         MT-008-TEXT-ZOOM-PUNCH ✨
MT-009-TEXT-SPLIT-REVEAL ✨

# M09 叠加（6个）
MM-001-MICRO-BEAT-FLASH-DOT    MM-002-MICRO-SHAKE-CAM
MM-003-MICRO-SCAN-LINE         MM-004-MICRO-SPOTLIGHT
MM-005-MORPH-BLOB ✨           MM-006-SPEED-LINES ✨
```

---

*报告版本：v1.0 | 生成日期：2026-03-17*
