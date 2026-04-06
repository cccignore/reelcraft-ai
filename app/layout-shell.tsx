'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import AOS from 'aos'
import 'aos/dist/aos.css'
import Theme from './theme-provider'
import Header from '@/components/ui/header'
import Footer from '@/components/ui/footer'

export default function LayoutShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isDashboard =
    pathname?.startsWith('/dashboard') ||
    pathname?.startsWith('/marketplace') ||
    pathname?.startsWith('/templates')

  useEffect(() => {
    AOS.init({
      once: true,
      disable: 'phone',
      duration: 600,
      easing: 'ease-out-sine',
    })
  }, [])

  return (
    <Theme>
      {isDashboard ? (
        children
      ) : (
        <div className="flex flex-col min-h-screen overflow-hidden">
          <Header />
          <main className="grow">{children}</main>
          <Footer />
        </div>
      )}
    </Theme>
  )
}
