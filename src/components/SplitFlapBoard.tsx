import { FlapUnit } from './FlapUnit'
import type { UnitStatus } from '../lib/driver'
import './SplitFlapBoard.css'

interface SplitFlapBoardProps {
  rows: number
  cols: number
  cells: string[]
  flipCounts: number[]
  unitStatuses?: UnitStatus[]
  selectable?: boolean
  selected?: Set<number>
  onToggleSelect?: (index: number) => void
}

export function SplitFlapBoard({
  rows,
  cols,
  cells,
  flipCounts,
  unitStatuses,
  selectable,
  selected,
  onToggleSelect,
}: SplitFlapBoardProps) {
  return (
    <div className="board-case">
      <div
        className="board-grid"
        style={{ gridTemplateColumns: `repeat(${cols}, var(--flap-w))` }}
      >
        {Array.from({ length: rows * cols }, (_, i) => (
          <FlapUnit
            key={i}
            char={cells[i] ?? ' '}
            flipKey={flipCounts[i] ?? 0}
            status={unitStatuses?.[i]}
            selectable={selectable}
            selected={selected?.has(i)}
            onToggleSelect={() => onToggleSelect?.(i)}
          />
        ))}
      </div>
    </div>
  )
}
