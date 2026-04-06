export const metadata = {
  title: '用户案例 - 用图说',
  description: '看看各行各业的内容创作者，如何用用图说 AI 短视频工具大幅提升创作效率。',
}

import Hero from '@/components/hero-testimonials'
import Video from '@/components/testimonials-video'
import Carousel from '@/components/testimonials-carousel'
import Cta from '@/components/cta'

export default function Testimonials() {
  return (
    <>
      <Hero />
      <Video />
      <Carousel />
      <Cta />
    </>
  )
}
