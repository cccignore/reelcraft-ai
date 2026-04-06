/**
 * MT-002 · 主标题滑入擦除（高级感）
 *
 * 资产 ID：MT-002-TITLE-WIPE-SLIDE
 * 模块：M02_Text | 难度：L2 | 优先级：P0
 * 原理：文字隐藏在遮罩后方，遮罩向指定方向滑走露出文字。
 *       同时整行从对侧方向轻微位移，增加空间感。
 *
 * 可替换参数（props）：
 *   text        — 标题文字
 *   color       — 文字颜色，默认 #FFFFFF
 *   maskColor   — 遮罩颜色（通常与背景色一致），默认 #000000
 *   fontSize    — 字号（px，基于 1920），默认 88
 *   fontFamily  — 字体族，默认系统无衬线
 *   fontWeight  — 字重，默认 700
 *   direction   — 遮罩擦除方向：'left'|'right'|'up'，默认 'left'
 *   durationFrames — 动效持续帧数，默认 36（30fps≈1.2s）
 *   speed       — 整体速度倍率，默认 1.0
 *   opacity     — 整体透明度，默认 1.0
 *   align       — 对齐方式，默认 'center'
 *
 * DoD 指标：
 *   fps=30 | maxRenderMsPerFrame=30 | visualQcPassed=true
 */

import React from 'react'
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface TitleWipeSlideProps extends MotionComponentBaseProps {
  text: string
  maskColor?: string
  fontSize?: number
  fontFamily?: string
  fontWeight?: string | number
  direction?: 'left' | 'right' | 'up'
  durationFrames?: number
  align?: 'left' | 'center' | 'right'
  verticalPosition?: 'center' | 'bottom'
  bottomOffset?: number
}

export function TitleWipeSlide({
  text,
  color = '#FFFFFF',
  maskColor = '#000000',
  fontSize = 88,
  fontFamily = 'system-ui, -apple-system, sans-serif',
  fontWeight = 700,
  direction = 'left',
  durationFrames = 36,
  speed = 1.0,
  opacity = 1,
  align = 'center',
  verticalPosition = 'center',
  bottomOffset = 96,
}: TitleWipeSlideProps) {
  const frame = useCurrentFrame()
  const { width, height } = useVideoConfig()

  const adjustedFrame = frame * speed

  // 遮罩进度：0=完全覆盖文字，1=遮罩完全移走
  const progress = interpolate(adjustedFrame, [0, durationFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  // 使用 ease-out 缓动（模拟 cubic-bezier 0.25,0,0,1）
  const eased = 1 - Math.pow(1 - progress, 3)

  // 文字轻微位移（从反方向轻推）
  const textOffsetPx = interpolate(eased, [0, 1], [direction === 'up' ? 20 : 12, 0])

  // 遮罩位移量（完全移出画面）
  let maskTransform = ''
  if (direction === 'left') {
    maskTransform = `translateX(${interpolate(eased, [0, 1], [0, -width - 20])}px)`
  } else if (direction === 'right') {
    maskTransform = `translateX(${interpolate(eased, [0, 1], [0, width + 20])}px)`
  } else if (direction === 'up') {
    maskTransform = `translateY(${interpolate(eased, [0, 1], [0, -height - 20])}px)`
  }

  const textTransform =
    direction === 'up'
      ? `translateY(${textOffsetPx}px)`
      : `translateX(${direction === 'left' ? -textOffsetPx : textOffsetPx}px)`

  const justifyContent =
    align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start'

  return (
    <AbsoluteFill
      style={{
        display: 'flex',
        alignItems: verticalPosition === 'bottom' ? 'flex-end' : 'center',
        justifyContent,
        paddingLeft: 80,
        paddingRight: 80,
        paddingBottom: verticalPosition === 'bottom' ? bottomOffset : 0,
        opacity,
        overflow: 'hidden',
      }}
    >
      {/* 文字层（带轻微位移） */}
      <div
        style={{
          position: 'relative',
          transform: textTransform,
        }}
      >
        <p
          style={{
            color,
            fontSize,
            fontFamily,
            fontWeight,
            lineHeight: 1.25,
            letterSpacing: '0.04em',
            margin: 0,
            padding: 0,
            textAlign: align,
          }}
        >
          {text}
        </p>

        {/* 遮罩层（盖在文字上方，向外滑走） */}
        <div
          style={{
            position: 'absolute',
            inset: '-8px -4px',   // 略大于文字，避免漏边
            backgroundColor: maskColor,
            transform: maskTransform,
            transformOrigin:
              direction === 'right' ? 'left center' : direction === 'up' ? 'center bottom' : 'right center',
          }}
        />
      </div>
    </AbsoluteFill>
  )
}
