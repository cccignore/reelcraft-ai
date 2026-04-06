import Image from 'next/image'

type LogoVariant = 'full' | 'icon'

interface LogoProps {
  variant?: LogoVariant
}

export default function Logo({ variant = 'full' }: LogoProps) {
  // variant 逻辑：icon 与 full 的路径、尺寸
  const basePath = variant === 'icon' ? '/brand/icon-logo' : '/brand/full-logo'
  const width = variant === 'icon' ? 32 : 142
  const height = variant === 'icon' ? 32 : 40

  // 双图 + CSS 显隐，避免因主题在服务端未知导致 hydration 不匹配
  return (
    <div className="relative inline-flex items-center leading-none">
      <Image
        className="shrink-0 block dark:hidden"
        src={`${basePath}.png`}
        width={width}
        height={height}
        alt="用图说"
        priority
      />
      <Image
        className="shrink-0 hidden dark:block"
        src={`${basePath}-dark.png`}
        width={width}
        height={height}
        alt="用图说"
        priority
      />
    </div>
  )
}
