import { useEffect, useState } from 'react'
import type { Slide } from '../lib/schedule'

interface UseSchedulerOptions {
  slides: Slide[]
  enabled: boolean
}

export function useScheduler({ slides, enabled }: UseSchedulerOptions) {
  const [index, setIndex] = useState(0)
  const [remainingMs, setRemainingMs] = useState(0)

  useEffect(() => {
    if (index >= slides.length) setIndex(0)
  }, [slides.length, index])

  useEffect(() => {
    if (!enabled || slides.length === 0) return
    const slide = slides[index % slides.length]
    const durationMs = Math.max(1, slide.durationSec) * 1000
    const start = performance.now()
    setRemainingMs(durationMs)

    const tick = setInterval(() => {
      setRemainingMs(Math.max(0, durationMs - (performance.now() - start)))
    }, 250)

    const advance = setTimeout(() => {
      setIndex((i) => (i + 1) % slides.length)
    }, durationMs)

    return () => {
      clearInterval(tick)
      clearTimeout(advance)
    }
    // slides identity (not just length) matters: editing the active slide's
    // duration or text should restart its timer with the new values.
  }, [enabled, slides, index])

  const activeIndex = enabled && slides.length > 0 ? index % slides.length : -1
  const currentSlide = activeIndex >= 0 ? slides[activeIndex] : undefined

  return { activeIndex, currentSlide, remainingMs }
}
