/**
 * MT-005 · 打字机效果
 *
 * 资产 ID：MT-005-TEXT-TYPEWRITER
 * 模块：M02_Text | 难度：L1 | 优先级：P1
 * 用法：AI 对话演示、代码展示、科技感文字揭示
 *
 * 可替换参数：
 *   text          — 要打出的文字内容（支持多行，用 \n 分隔）
 *   charsPerFrame — 每帧打出的字符数，默认 1（降低=更慢，增加=更快）
 *   cursor        — 光标样式字符，默认 '|'，传 '' 禁用光标
 *   cursorBlink   — 光标闪烁周期（帧），默认 18（≈0.6s @30fps）
 *   color         — 文字颜色，默认 #FFFFFF
 *   cursorColor   — 光标颜色，默认同 color
 *   fontSize      — 字号（px，基于 1920），默认 52
 *   fontFamily    — 字体，默认等宽字体
 *   fontWeight    — 字重，默认 400
 *   startDelay    — 开始打字前的延迟帧数，默认 0
 *   showAfterDone — 打完后保持光标多少帧，默认 60（之后光标消失）
 *   speed         — 整体速度倍率，默认 1.0
 *   opacity       — 整体透明度，默认 1.0
 *   align         — 对齐，默认 'left'
 *   maxWidth      — 文字区域最大宽度（px），默认 1400
 */

import React from 'react'
import { AbsoluteFill, useCurrentFrame } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface TypewriterProps extends MotionComponentBaseProps {
  text: string
  charsPerFrame?: number
  cursor?: string
  cursorBlink?: number
  cursorColor?: string
  fontSize?: number
  fontFamily?: string
  fontWeight?: string | number
  startDelay?: number
  showAfterDone?: number
  align?: 'left' | 'center' | 'right'
  maxWidth?: number
  verticalPosition?: 'center' | 'bottom'
  bottomOffset?: number
}

export function Typewriter({
  text,
  charsPerFrame = 1,
  cursor = '|',
  cursorBlink = 18,
  cursorColor,
  color = '#FFFFFF',
  fontSize = 52,
  fontFamily = '"SF Mono", "Fira Code", "Consolas", monospace',
  fontWeight = 400,
  startDelay = 0,
  showAfterDone = 60,
  speed = 1.0,
  opacity = 1,
  align = 'left',
  maxWidth = 1400,
  verticalPosition = 'center',
  bottomOffset = 96,
}: TypewriterProps) {
  const frame = useCurrentFrame()

  const chars = Array.from(text) // 正确处理 Unicode（含中文/emoji）
  const totalChars = chars.length

  const adjustedFrame = Math.max(0, frame * speed - startDelay)

  // 当前显示的字符数
  const visibleCount = Math.min(totalChars, Math.floor(adjustedFrame * charsPerFrame))
  const visibleText = chars.slice(0, visibleCount).join('')

  const isDone = visibleCount >= totalChars

  // 光标闪烁（方波：前半周期显示，后半周期隐藏）
  const frameAfterDone = isDone ? adjustedFrame - totalChars / charsPerFrame : null
  const hideCursorPermanently = frameAfterDone !== null && frameAfterDone > showAfterDone
  const blinkPhase = Math.floor(adjustedFrame / cursorBlink) % 2
  const showCursor = cursor && !hideCursorPermanently && blinkPhase === 0

  const textAlign = align === 'center' ? 'center' : align === 'right' ? 'right' : 'left'
  const justifyContent =
    align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start'

  // 将 \n 转为换行
  const lines = visibleText.split('\n')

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
      }}
    >
      <div style={{ maxWidth, width: '100%' }}>
        {lines.map((line, lineIdx) => {
          const isLastLine = lineIdx === lines.length - 1
          return (
            <p
              key={lineIdx}
              style={{
                color,
                fontSize,
                fontFamily,
                fontWeight,
                lineHeight: 1.6,
                margin: 0,
                marginBottom: isLastLine ? 0 : '0.2em',
                textAlign,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {line}
              {/* 光标只跟随最后一行末尾 */}
              {isLastLine && showCursor && (
                <span
                  style={{
                    color: cursorColor ?? color,
                    opacity: 0.85,
                    marginLeft: 2,
                    fontWeight: 300,
                  }}
                >
                  {cursor}
                </span>
              )}
            </p>
          )
        })}
      </div>
    </AbsoluteFill>
  )
}
