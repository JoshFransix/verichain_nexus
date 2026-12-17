'use client'

import { useRef } from 'react'
import dynamic from 'next/dynamic'
import { useInView, useReducedMotion } from 'motion/react'
import { useTheme } from '@/lib/theme'
import { cn } from '@/lib/utils'

function Fallback() {
  return (
    <div className="absolute inset-0 flex items-center justify-center">
      <div className="h-40 w-40 animate-pulse rounded-full bg-[radial-gradient(circle,hsl(var(--primary)/0.55),transparent_70%)] blur-xl" />
    </div>
  )
}

const HeroScene = dynamic(() => import('./hero-scene'), { ssr: false, loading: Fallback })

export function HeroVisual({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { margin: '100px' })
  const reducedMotion = useReducedMotion()
  const theme = useTheme()

  return (
    <div ref={ref} className={cn('relative', className)}>
      {theme ? <HeroScene theme={theme} frameloop={reducedMotion ? 'demand' : inView ? 'always' : 'never'} /> : <Fallback />}
    </div>
  )
}
