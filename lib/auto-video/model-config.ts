export function getVideoDurationBounds(videoModel: string) {
  if (videoModel.includes('veo-3.1')) return { min: 4, max: 8 }
  if (videoModel.includes('veo-3.0')) return { min: 4, max: 8 }
  if (videoModel.includes('veo-3.1-fast')) return { min: 4, max: 8 }
  if (videoModel.includes('veo-2.0')) return { min: 5, max: 8 }
  return { min: 5, max: 8 }
}
