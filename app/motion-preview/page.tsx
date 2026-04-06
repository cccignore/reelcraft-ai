'use client'

import React, { useState, useRef } from 'react'
import { Player, PlayerRef } from '@remotion/player'
import { MotionPreviewComposition, MOTION_PREVIEW_DURATION } from '@/lib/remotion/compositions/MotionPreview'

const SEGMENT = 90

const ASSETS = [
  { id: 'BG-001', label: 'GradientBackground · 渐变光晕背景', frame: 0 * SEGMENT },
  { id: 'BG-002', label: 'ParticleBackground · 粒子浮动', frame: 1 * SEGMENT },
  { id: 'BG-003', label: 'NoiseGrain · 噪声颗粒', frame: 2 * SEGMENT },
  { id: 'ML-001', label: 'LogoRevealMinimal · Logo极简入场', frame: 3 * SEGMENT },
  { id: 'ML-003', label: 'LogoBreatheLoop · Logo呼吸循环', frame: 4 * SEGMENT },
  { id: 'MT-001', label: 'TitleCharBounce · 逐字弹入', frame: 5 * SEGMENT },
  { id: 'MT-002', label: 'TitleWipeSlide · 滑入擦除', frame: 6 * SEGMENT },
  { id: 'MT-003', label: 'Counter · 数字计数器', frame: 7 * SEGMENT },
  { id: 'MT-005', label: 'Typewriter · 打字机', frame: 8 * SEGMENT },
  { id: 'TR-001', label: 'FlashCut · 闪光硬切', frame: 9 * SEGMENT },
  { id: 'TR-002', label: 'SlideHorizontal · 水平滑动', frame: 10 * SEGMENT },
  { id: 'TR-003', label: 'CircleExpand · 圆形扩张', frame: 11 * SEGMENT },
  { id: 'MM-001', label: 'BeatFlash · Beat闪烁点', frame: 12 * SEGMENT },
  { id: 'MM-002', label: 'CameraShake · 镜头震动', frame: 13 * SEGMENT },
  { id: 'BG-004', label: 'GridLines · 科技网格线', frame: 14 * SEGMENT },
  { id: 'BG-005', label: 'WaveFlow · 波浪流动', frame: 15 * SEGMENT },
  { id: 'ML-002', label: 'LogoGlitch · Logo信号故障', frame: 16 * SEGMENT },
  { id: 'MT-004', label: 'TextGlitch · 文字数字故障', frame: 17 * SEGMENT },
  { id: 'MT-006', label: 'WordFadeIn · 词组依次渐入', frame: 18 * SEGMENT },
  { id: 'TR-004', label: 'ZoomBlur · 缩放模糊转场', frame: 19 * SEGMENT },
  { id: 'MM-003', label: 'ScanLine · 扫描线叠层', frame: 20 * SEGMENT },
  { id: 'MM-004', label: 'Spotlight · 聚光灯叠层', frame: 21 * SEGMENT },
  { id: 'PT-001', label: 'FadeUp · 通用淡入上移容器', frame: 22 * SEGMENT },
  { id: 'PT-002', label: 'ScaleIn · 通用缩放入场容器', frame: 23 * SEGMENT },
  { id: 'BG-006', label: 'FloatingOrbs3D · 3D浮动光球', frame: 24 * SEGMENT },
  { id: 'MT-010', label: 'KineticTitle · 动态标题逐词弹入', frame: 25 * SEGMENT },
  { id: 'TR-005', label: 'LightLeakOverlay · 光晕叠层转场', frame: 26 * SEGMENT },
  { id: 'DV-001', label: 'AnimatedLineChart · 动态折线图', frame: 27 * SEGMENT },
  { id: 'DV-002', label: 'CircularProgress · 环形进度条', frame: 28 * SEGMENT },
  { id: 'AV-001', label: 'AudioSpectrum · 音频频谱柱状图', frame: 29 * SEGMENT },
  { id: 'AV-002', label: 'AudioWaveformLine · 音频波形曲线', frame: 30 * SEGMENT },
  { id: 'AV-003', label: 'AudioReactiveBg · 音频响应背景', frame: 31 * SEGMENT },
  { id: 'PK-001', label: 'BrandIntro · 品牌开场套件', frame: 32 * SEGMENT },
  { id: 'PK-002', label: 'SocialOutro · 社交结尾套件', frame: 33 * SEGMENT },
]

export default function MotionPreviewPage() {
  const playerRef = useRef<PlayerRef>(null)
  const [active, setActive] = useState(0)

  function jumpTo(index: number) {
    setActive(index)
    playerRef.current?.seekTo(ASSETS[index].frame)
  }

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#0a0a0a', color: '#fff', fontFamily: 'monospace' }}>
      {/* 左侧列表 */}
      <div style={{ width: 280, borderRight: '1px solid #222', overflowY: 'auto', padding: '16px 0' }}>
        <div style={{ padding: '0 16px 12px', color: '#555', fontSize: 11, letterSpacing: '0.1em' }}>
          MOTION LIBRARY · 34 ASSETS
        </div>
        {ASSETS.map((asset, i) => (
          <button
            key={asset.id}
            onClick={() => jumpTo(i)}
            style={{
              display: 'block',
              width: '100%',
              textAlign: 'left',
              padding: '10px 16px',
              background: active === i ? '#1a1a2e' : 'transparent',
              border: 'none',
              borderLeft: active === i ? '2px solid #00D4FF' : '2px solid transparent',
              color: active === i ? '#00D4FF' : '#888',
              fontSize: 12,
              cursor: 'pointer',
              lineHeight: 1.5,
            }}
          >
            <span style={{ color: active === i ? '#00D4FF' : '#444', marginRight: 8 }}>{asset.id}</span>
            <br />
            <span style={{ fontSize: 11 }}>{asset.label.split(' · ')[1]}</span>
          </button>
        ))}
      </div>

      {/* 右侧播放器 */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16 }}>
        <Player
          ref={playerRef}
          component={MotionPreviewComposition}
          durationInFrames={MOTION_PREVIEW_DURATION}
          fps={30}
          compositionWidth={1920}
          compositionHeight={1080}
          style={{ width: '100%', maxWidth: 960, aspectRatio: '16/9' }}
          controls
          inputProps={{ assetId: 'ALL' }}
        />
        <div style={{ color: '#333', fontSize: 11 }}>
          点击左侧组件名可跳转到对应时间段 · 播放器支持拖动进度条
        </div>
      </div>
    </div>
  )
}
