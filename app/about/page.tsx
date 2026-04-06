export const metadata = {
  title: '关于我们 - 用图说',
  description: '用图说致力于用 AI 技术让每个人都能轻松创作专业短视频，了解我们的产品与故事。',
}

import Hero from '@/components/hero-about'
import FeaturesGallery from '@/components/features-gallery'
import Timeline from '@/components/timeline'
import FeaturesAnimation from '@/components/features-animation'
import CtaContact from '@/components/cta-contact'

export default function About() {
  return (
    <>
      <Hero />
      <FeaturesGallery />
      <Timeline />
      <FeaturesAnimation />
      <CtaContact />
    </>
  )
}
