/**
 * BG-006 · 3D 浮动光球背景
 *
 * 资产 ID：BG-006-FLOATING-ORBS-3D
 * 模块：M07_Background | 难度：L3 | 优先级：P1
 * 用法：高端背景，Three.js 半透明发光球体在深空漂浮
 *
 * 依赖：@remotion/three, three, @react-three/fiber
 *
 * 与 ParticleBackground 的本质区别：
 *   - 真 3D 场景，有透视、光照、景深感
 *   - 球体有 PBR 材质（金属感/玻璃感）
 *   - 光照随时间变化，产生动态反光
 *   - 所有动画严格用 useCurrentFrame() 驱动，避免 Remotion SSR 帧间跳变
 *   - 禁用 @react-three/fiber 的 useFrame（会破坏 Remotion 渲染）
 *
 * 可替换参数：
 *   count        — 球体数量，默认 12
 *   colors       — 球体颜色数组，默认暖金+冷蓝+霓虹组合
 *   bgColor      — 背景色，默认 #020818（深夜蓝黑）
 *   speed        — 运动速度倍率，默认 1.0
 *   opacity      — 整体透明度，默认 1.0
 *   metalness    — 金属感（0=塑料，1=纯金属），默认 0.3
 *   roughness    — 粗糙度（0=镜面，1=磨砂），默认 0.1
 */

import React from 'react'
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion'
import { ThreeCanvas } from '@remotion/three'
import * as THREE from 'three'
import type { MotionComponentBaseProps } from '@/lib/motion/types'

interface FloatingOrbs3DProps extends MotionComponentBaseProps {
  count?: number
  colors?: string[]
  bgColor?: string
  metalness?: number
  roughness?: number
}

// 确定性伪随机
function sr(seed: number): number {
  const x = Math.sin(seed + 1) * 10000
  return x - Math.floor(x)
}

interface OrbConfig {
  position: [number, number, number]
  scale: number
  color: string
  orbitRadius: number
  orbitSpeed: number
  orbitPhase: number
  orbitAxis: [number, number, number]
  bobSpeed: number
  bobAmp: number
  bobPhase: number
}

function buildOrbs(count: number, colors: string[]): OrbConfig[] {
  return Array.from({ length: count }, (_, i) => {
    const r = (n: number) => sr(i * 17 + n)
    const theta = r(0) * Math.PI * 2
    const phi = r(1) * Math.PI
    const dist = 2 + r(2) * 5
    return {
      position: [
        dist * Math.sin(phi) * Math.cos(theta),
        dist * Math.sin(phi) * Math.sin(theta) * 0.5,
        dist * Math.cos(phi),
      ] as [number, number, number],
      scale: 0.2 + r(3) * 0.7,
      color: colors[i % colors.length],
      orbitRadius: 0.5 + r(4) * 1.5,
      orbitSpeed: (0.3 + r(5) * 0.7) * (r(6) > 0.5 ? 1 : -1),
      orbitPhase: r(7) * Math.PI * 2,
      orbitAxis: [r(8) - 0.5, r(9) - 0.5, r(10) - 0.5] as [number, number, number],
      bobSpeed: 0.5 + r(11) * 1.0,
      bobAmp: 0.1 + r(12) * 0.3,
      bobPhase: r(13) * Math.PI * 2,
    }
  })
}

// 单个光球
function Orb({
  config,
  frame,
  speed,
  metalness,
  roughness,
}: {
  config: OrbConfig
  frame: number
  speed: number
  metalness: number
  roughness: number
}) {
  const t = frame * 0.01 * speed

  // 公转轨道（归一化 axis）
  const axLen = Math.sqrt(
    config.orbitAxis[0] ** 2 +
    config.orbitAxis[1] ** 2 +
    config.orbitAxis[2] ** 2
  )
  const axis = new THREE.Vector3(
    config.orbitAxis[0] / axLen,
    config.orbitAxis[1] / axLen,
    config.orbitAxis[2] / axLen
  )
  const angle = t * config.orbitSpeed + config.orbitPhase
  const orbitOffset = new THREE.Vector3(config.orbitRadius, 0, 0)
    .applyAxisAngle(axis, angle)

  const bobY = Math.sin(t * config.bobSpeed + config.bobPhase) * config.bobAmp

  const pos: [number, number, number] = [
    config.position[0] + orbitOffset.x,
    config.position[1] + orbitOffset.y + bobY,
    config.position[2] + orbitOffset.z,
  ]

  const color = new THREE.Color(config.color)

  return (
    <mesh position={pos} scale={config.scale}>
      <sphereGeometry args={[1, 32, 32]} />
      <meshStandardMaterial
        color={color}
        metalness={metalness}
        roughness={roughness}
        transparent
        opacity={0.75}
        envMapIntensity={1.5}
      />
    </mesh>
  )
}

// 场景内容（必须在 ThreeCanvas 内部）
function OrbScene({
  orbs,
  frame,
  speed,
  metalness,
  roughness,
}: {
  orbs: OrbConfig[]
  frame: number
  speed: number
  metalness: number
  roughness: number
}) {
  const t = frame * 0.005 * speed

  // 相机缓慢环绕
  const camX = Math.sin(t * 0.3) * 2
  const camY = Math.cos(t * 0.2) * 0.8
  const camZ = 10 + Math.sin(t * 0.1) * 1

  return (
    <>
      {/* 环境光 */}
      <ambientLight intensity={0.4} />

      {/* 主方向光（随帧旋转）*/}
      <directionalLight
        position={[
          Math.cos(t) * 8,
          4 + Math.sin(t * 0.7) * 2,
          Math.sin(t) * 8,
        ]}
        intensity={1.2}
        color="#ffffff"
      />

      {/* 彩色填充光 */}
      <pointLight position={[-5, 3, 3]} intensity={0.8} color="#60AFFF" />
      <pointLight position={[5, -3, -3]} intensity={0.6} color="#FF3CAC" />

      {/* 相机位置通过 perspectiveCamera */}
      <perspectiveCamera
        position={[camX, camY, camZ]}
        fov={60}
        makeDefault
      />

      {orbs.map((orb, i) => (
        <Orb
          key={i}
          config={orb}
          frame={frame}
          speed={speed}
          metalness={metalness}
          roughness={roughness}
        />
      ))}
    </>
  )
}

export function FloatingOrbs3D({
  count = 12,
  colors = ['#FFD166', '#06D6A0', '#118AB2', '#EF476F', '#A8DADC', '#F4D35E'],
  bgColor = '#020818',
  speed = 1.0,
  metalness = 0.3,
  roughness = 0.1,
  opacity = 1,
}: FloatingOrbs3DProps) {
  const frame = useCurrentFrame()
  const { width, height } = useVideoConfig()

  const orbs = React.useMemo(
    () => buildOrbs(count, colors),
    [count, colors]
  )

  return (
    <AbsoluteFill style={{ opacity, background: bgColor }}>
      <ThreeCanvas width={width} height={height}>
        <OrbScene
          orbs={orbs}
          frame={frame}
          speed={speed}
          metalness={metalness}
          roughness={roughness}
        />
      </ThreeCanvas>
    </AbsoluteFill>
  )
}
