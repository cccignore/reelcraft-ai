/**
 * Motion Design Tokens — @30fps
 *
 * 所有组件的动效参数应优先引用此文件中的常量，
 * 确保整个动效库保持统一的「高级感」节奏与感知。
 *
 * 设计原则：
 *  - 克制优于夸张：距离小、时长短、弹性低
 *  - 三种缓动覆盖所有场景：enter / exit / standard
 *  - Opacity + Transform 是主力，其余都是辅助
 */

// ─── Duration（帧数 @30fps）────────────────────────────────────────────
export const dur = {
  /** 瞬间：图标状态切换、微交互    4帧  ≈133ms */
  micro: 4,
  /** 快速：卡片入场、按钮反馈      8帧  ≈267ms */
  fast: 8,
  /** 标准：内容元素入场           14帧  ≈467ms */
  normal: 14,
  /** 从容：标题、英雄区入场        22帧  ≈733ms */
  slow: 22,
  /** 环境：背景呼吸、循环叠层      90帧  ≈3000ms */
  ambient: 90,
} as const

// ─── Easing（0→1 的缓动函数）──────────────────────────────────────────
export const ease = {
  /** 入场：Cubic Ease-Out，快进慢停，自然落地 */
  enter: (t: number) => 1 - Math.pow(1 - t, 3),
  /** 离场：Quad Ease-In，慢出快消，干净利落 */
  exit: (t: number) => t * t,
  /** 标准：Sine 对称，双向平滑，用于循环动画 */
  standard: (t: number) => -(Math.cos(Math.PI * t) - 1) / 2,
} as const

// ─── Distance（位移量 px，基于 1920×1080 坐标系）──────────────────────
export const dist = {
  /** 极微：tooltip、角标出现       4px */
  micro: 4,
  /** 内容：段落、标题词组入场      16px */
  content: 16,
  /** 主元素：英雄标题、模块块入场  28px */
  hero: 28,
} as const

// ─── Scale（缩放区间）──────────────────────────────────────────────────
export const scl = {
  /** 最轻微的缩放感知    0.98→1 */
  soft: 0.98,
  /** 标准内容入场缩放    0.96→1 */
  enter: 0.96,
  /** 强调性入场缩放      0.92→1 */
  strong: 0.92,
} as const

// ─── Timing（标准 90 帧 clip 时序 @30fps）──────────────────────────────
export const timing = {
  /** 入场结束帧 */
  inEnd: 15,
  /** 退场开始帧 */
  outStart: 75,
  /** clip 总帧数 */
  total: 90,
} as const

// ─── Spring Config（配合 Remotion spring() 使用）──────────────────────
export const spring = {
  /** 无弹性：平滑落地，用于文字、卡片 */
  smooth: { damping: 30, stiffness: 180, mass: 0.8 },
  /** 轻微弹性：图标、logo */
  gentle: { damping: 22, stiffness: 200, mass: 0.7 },
  /** 无弹性快速：微交互 */
  snap: { damping: 40, stiffness: 300, mass: 0.5 },
} as const
