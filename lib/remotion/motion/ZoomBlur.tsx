import React from 'react'
import { AbsoluteFill, useCurrentFrame, interpolate } from 'remotion'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface ZoomBlurProps extends MotionComponentBaseProps {
  /** 'in' = 画面缩放进入（新场景冲入），'out' = 画面缩放退出（旧场景推出） */
  mode?: 'in' | 'out'
  /** 转场持续帧数 */
  durationFrames?: number
  /** 最大缩放倍数 */
  maxScale?: number
  children?: React.ReactNode
}

/**
 * TR-004 · ZoomBlur
 * 缩放推进转场：画面从放大/缩小状态过渡到正常，
 * 配合 opacity 模拟运动模糊感。常用于场景切换冲击感。
 *
 * 用法：
 *   // 新场景进入
 *   <ZoomBlur mode="in" durationFrames={20}><NewScene /></ZoomBlur>
 *   // 旧场景退出
 *   <ZoomBlur mode="out" durationFrames={20}><OldScene /></ZoomBlur>
 */
export function ZoomBlur({
  mode = 'in',
  durationFrames = 20,
  maxScale = 1.4,
  children,
  opacity: opacityMultiplier = 1,
}: ZoomBlurProps) {
  const frame = useCurrentFrame()

  const progress = interpolate(frame, [0, durationFrames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  })

  // ease-out cubic
  const eased = 1 - Math.pow(1 - progress, 3)

  const scale = mode === 'in'
    ? interpolate(eased, [0, 1], [maxScale, 1])
    : interpolate(eased, [0, 1], [1, maxScale])

  const animOpacity = mode === 'in'
    ? interpolate(eased, [0, 0.4, 1], [0, 0.7, 1])
    : interpolate(eased, [0, 0.6, 1], [1, 0.3, 0])

  return (
    <AbsoluteFill style={{
      transform: `scale(${scale})`,
      opacity: animOpacity * opacityMultiplier,
      transformOrigin: 'center center',
    }}>
      {children}
    </AbsoluteFill>
  )
}
