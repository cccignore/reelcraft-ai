/**
 * MotionLayer · 动效图层定位包裹器
 *
 * 资产 ID：UTIL-001-MOTION-LAYER
 * 模块：Utility | 难度：L1 | 优先级：P0
 *
 * 用途：
 *   将任意动效组件放置在画面的指定区域内。
 *   组件内部的 AbsoluteFill 会自动相对于此包裹器定位，
 *   无需修改任何现有组件。
 *
 * 用法示例：
 *   // 3 个 Counter 分布在画面不同位置
 *   <MotionLayer x={10} y={30} width={25} height={15}>
 *     <Counter to={1000} labelText="交易量" />
 *   </MotionLayer>
 *
 *   <MotionLayer x={40} y={30} width={25} height={15}>
 *     <Counter to={58.3} suffix="%" labelText="涨幅" />
 *   </MotionLayer>
 *
 *   // anchor='center' 时，x/y 指向元素中心点
 *   <MotionLayer x={50} y={50} width={30} height={20} anchor="center">
 *     <PriceChange value={5.3} />
 *   </MotionLayer>
 *
 * 可替换参数（props）：
 *   x        — 左边距（%），默认 0
 *   y        — 上边距（%），默认 0
 *   width    — 宽度（%），默认 100
 *   height   — 高度（%），默认 100
 *   anchor   — 定位锚点：'top-left'（默认）| 'center'
 *   zIndex   — 层叠顺序，默认不设置
 *   children — 任意动效组件
 */

import React from 'react'

interface MotionLayerProps {
  x?: number
  y?: number
  width?: number
  height?: number
  anchor?: 'top-left' | 'center'
  zIndex?: number
  children: React.ReactNode
}

export function MotionLayer({
  x = 0,
  y = 0,
  width = 100,
  height = 100,
  anchor = 'top-left',
  zIndex,
  children,
}: MotionLayerProps) {
  // anchor='center' 时将 x/y 转换为 top-left 起点
  const left = anchor === 'center' ? x - width / 2 : x
  const top = anchor === 'center' ? y - height / 2 : y

  return (
    <div
      style={{
        position: 'absolute',
        left: `${left}%`,
        top: `${top}%`,
        width: `${width}%`,
        height: `${height}%`,
        overflow: 'hidden',
        ...(zIndex !== undefined && { zIndex }),
      }}
    >
      {children}
    </div>
  )
}
