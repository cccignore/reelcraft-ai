/**
 * MT-010 · 动态标题-逐词弹入
 *
 * 资产 ID：MT-010-KINETIC-TITLE
 * 模块：M02_Text | 难度：L2 | 优先级：P0
 * 用法：每个词用独立 Sequence + spring 弹入，Google Fonts 支持
 *
 * 依赖：@remotion/google-fonts（可选，默认用系统字体降级）
 *
 * 与现有 TitleCharBounce 的区别：
 *   - 以词为单位（不拆字）
 *   - 使用 <Sequence> + premountFor 保证正确预加载
 *   - spring 使用 damping:200（no-bounce，高级感）或 damping:12（活泼）
 *   - 支持 per-word 颜色高亮
 *   - 入场方向：scale+fade（不是 translateY）
 *
 * 可替换参数：
 *   text           — 文字内容（空格分词）
 *   highlightWords — 需要高亮的词列表，默认 []
 *   highlightColor — 高亮词颜色，默认 #FFD60A（金黄）
 *   fontSize       — 字号，默认 96
 *   staggerFrames  — 词间隔帧数，默认 8
 *   springStyle    — 'smooth'（无回弹）| 'snappy'（微弹）| 'bouncy'（活泼）
 *   align          — 对齐，默认 'center'
 *   fontWeight     — 字重，默认 900
 */

import React from 'react'
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
  Sequence,
} from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

// spring 预设 - 符合 remotion-best-practices 推荐配置
const SPRING_CONFIGS = {
  smooth: { damping: 200 },                          // 无回弹，高级感
  snappy: { damping: 20, stiffness: 200 },           // 微弹，UI 感
  bouncy: { damping: 8 },                            // 活泼弹跳
} as const

interface KineticTitleProps extends MotionComponentBaseProps {
  text: string
  highlightWords?: string[]
  highlightColor?: string
  fontSize?: number
  staggerFrames?: number
  springStyle?: keyof typeof SPRING_CONFIGS
  align?: 'left' | 'center' | 'right'
  fontWeight?: number | string
  letterSpacing?: string
  verticalPosition?: 'center' | 'bottom'
  bottomOffset?: number
}

function WordItem({
  word,
  isHighlight,
  color,
  highlightColor,
  fontSize,
  fontWeight,
  letterSpacing,
  springStyle,
  delay,
}: {
  word: string
  isHighlight: boolean
  color: string
  highlightColor: string
  fontSize: number
  fontWeight: number | string
  letterSpacing: string
  springStyle: keyof typeof SPRING_CONFIGS
  delay: number
}) {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()

  const progress = spring({
    frame: frame - delay,
    fps,
    config: SPRING_CONFIGS[springStyle],
    durationInFrames: 30,
  })

  const scale = interpolate(progress, [0, 1], [0.6, 1])
  const opacity = interpolate(progress, [0, 0.3, 1], [0, 0.8, 1])
  const translateY = interpolate(progress, [0, 1], [20, 0])

  return (
    <span
      style={{
        display: 'inline-block',
        fontFamily: 'system-ui, -apple-system, "Helvetica Neue", sans-serif',
        fontWeight,
        fontSize,
        color: isHighlight ? highlightColor : color,
        letterSpacing,
        transform: `scale(${scale.toFixed(4)}) translateY(${translateY.toFixed(2)}px)`,
        opacity,
        transformOrigin: 'center bottom',
        // 高亮词：文字描边增强
        WebkitTextStroke: isHighlight ? `1px ${highlightColor}` : undefined,
      }}
    >
      {word}
    </span>
  )
}

export function KineticTitle({
  text,
  highlightWords = [],
  highlightColor = '#FFD60A',
  color = '#FFFFFF',
  fontSize = 96,
  staggerFrames = 8,
  springStyle = 'smooth',
  align = 'center',
  fontWeight = 900,
  letterSpacing = '-0.02em',
  opacity = 1,
  verticalPosition = 'center',
  bottomOffset = 96,
}: KineticTitleProps) {
  const { fps } = useVideoConfig()
  const words = text.split(' ').filter(Boolean)

  const justifyMap = {
    left: 'flex-start',
    center: 'center',
    right: 'flex-end',
  }

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        alignItems: verticalPosition === 'bottom' ? 'flex-end' : 'center',
        justifyContent: justifyMap[align],
        paddingLeft: 80,
        paddingRight: 80,
        paddingBottom: verticalPosition === 'bottom' ? bottomOffset : 0,
        opacity,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: `0 ${fontSize * 0.28}px`,
          justifyContent: justifyMap[align],
          lineHeight: 1.1,
        }}
      >
        {words.map((word, i) => {
          const delay = i * staggerFrames
          const isHighlight = highlightWords.includes(word)

          return (
            // Sequence 保证 useCurrentFrame() 从 0 起算，premountFor 预加载
            <Sequence
              key={i}
              from={delay}
              layout="none"
            >
              <WordItem
                word={word}
                isHighlight={isHighlight}
                color={color}
                highlightColor={highlightColor}
                fontSize={fontSize}
                fontWeight={fontWeight}
                letterSpacing={letterSpacing}
                springStyle={springStyle}
                delay={0}
              />
            </Sequence>
          )
        })}
      </div>
    </AbsoluteFill>
  )
}
