import React from 'react'
import { Composition } from 'remotion'
import { StudioVideo, getKitFrames } from './compositions/StudioVideo'
import { StudioVideoProps } from '../studio/types'

const DEFAULT_PROPS: StudioVideoProps = {
  title: '示例视频',
  keyframes: [
    {
      id: 'frame-1',
      order: 0,
      text: '视频标题文案示例',
      durationSeconds: 4,
      transition: 'fade',
    },
    {
      id: 'frame-2',
      order: 1,
      text: '第二帧文案内容',
      durationSeconds: 4,
      transition: 'fade',
    },
  ],
  transitions: [
    {
      id: 'tr-frame-1-frame-2',
      fromKeyframeId: 'frame-1',
      toKeyframeId: 'frame-2',
      type: 'fade',
      durationFrames: 20,
      trackId: 'fx',
    },
  ],
  aspectRatio: '16:9',
  style: 'cinematic',
}

function calcDurationFrames(props: StudioVideoProps, fps: number) {
  const introFrames = props.sceneKits?.intro ? getKitFrames(props.sceneKits.intro.assetId) : 0
  const outroFrames = props.sceneKits?.outro ? getKitFrames(props.sceneKits.outro.assetId) : 0
  const keyframeFrames = props.keyframes.reduce((acc, kf, index) => {
    const transFrames = index > 0 && kf.transitionKit ? getKitFrames(kf.transitionKit.assetId) : 0
    return acc + transFrames + (kf.durationFrames ?? Math.round((kf.durationSeconds || 4) * fps))
  }, 0)
  return introFrames + keyframeFrames + outroFrames
}

export function RemotionRoot() {
  return (
    <Composition
      id="StudioVideo"
      component={StudioVideo as any}
      durationInFrames={calcDurationFrames(DEFAULT_PROPS, 30)}
      fps={30}
      width={1920}
      height={1080}
      defaultProps={DEFAULT_PROPS}
      calculateMetadata={({ props }: { props: any }) => {
        const duration = calcDurationFrames(props, 30)
        let width = 1920
        let height = 1080
        if (props.aspectRatio === '9:16') {
          width = 1080
          height = 1920
        } else if (props.aspectRatio === '1:1') {
          width = 1080
          height = 1080
        }
        return { durationInFrames: Math.max(30, duration), width, height }
      }}
    />
  )
}
