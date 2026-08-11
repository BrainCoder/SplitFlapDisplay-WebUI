import { useEffect, useMemo, useRef, useState } from 'react'
import { nextChar } from '../lib/charset'
import { resizeArray, toTargets } from '../lib/board'
import type { SplitFlapDriver, UnitStatus } from '../lib/driver'

interface UseFlapBoardOptions {
  rows: number
  cols: number
  text: string
  speedMs: number
  driver?: SplitFlapDriver
  connected: boolean
  unitStatuses: UnitStatus[]
}

export function useFlapBoard({
  rows,
  cols,
  text,
  speedMs,
  driver,
  connected,
  unitStatuses,
}: UseFlapBoardOptions) {
  const size = rows * cols
  const targets = useMemo(() => toTargets(text, rows, cols), [text, rows, cols])

  const [cells, setCells] = useState<string[]>(() => Array(size).fill(' '))
  const [flipCounts, setFlipCounts] = useState<number[]>(() => Array(size).fill(0))
  const cellsRef = useRef(cells)

  useEffect(() => {
    cellsRef.current = cells
  }, [cells])

  useEffect(() => {
    setCells((prev) => resizeArray(prev, size, ' '))
    setFlipCounts((prev) => resizeArray(prev, size, 0))
  }, [size])

  // Push a frame immediately on connect/resize so the driver's per-unit
  // status array is sized correctly even before the next animation tick.
  useEffect(() => {
    if (connected) driver?.sendFrame(cellsRef.current)
  }, [connected, size, driver])

  useEffect(() => {
    if (!connected) return
    const id = setInterval(() => {
      setCells((prev) => {
        let changed = false
        const next = prev.map((c, i) => {
          const status = unitStatuses[i]
          if (status?.fault) return c
          if (status?.testing) {
            changed = true
            return nextChar(c)
          }
          const target = targets[i] ?? ' '
          if (c !== target) {
            changed = true
            return nextChar(c)
          }
          return c
        })
        if (!changed) return prev
        setFlipCounts((fc) => fc.map((v, i) => (next[i] !== prev[i] ? v + 1 : v)))
        driver?.sendFrame(next)
        return next
      })
    }, speedMs)
    return () => clearInterval(id)
  }, [targets, speedMs, driver, connected, unitStatuses])

  const settled = cells.every((c, i) => {
    const status = unitStatuses[i]
    if (status?.fault || status?.testing) return true
    return c === (targets[i] ?? ' ')
  })

  return { cells, flipCounts, settled }
}
