import { useEffect, useRef } from 'react'
import type { UnitStatus } from '../lib/driver'
import './FlapUnit.css'

interface FlapUnitProps {
  char: string
  flipKey: number
  status?: UnitStatus
  selected?: boolean
  selectable?: boolean
  onToggleSelect?: () => void
}

function glyph(c: string) {
  return c === ' ' ? ' ' : c
}

export function FlapUnit({ char, flipKey, status, selected, selectable, onToggleSelect }: FlapUnitProps) {
  const prevCharRef = useRef(char)
  const fromChar = prevCharRef.current

  useEffect(() => {
    prevCharRef.current = char
  }, [char])

  const classes = ['flap-unit']
  if (selectable) classes.push('is-selectable')
  if (selected) classes.push('is-selected')
  if (status?.fault) classes.push('is-fault')
  if (status?.testing) classes.push('is-testing')
  if (status?.identify) classes.push('is-identify')

  return (
    <div
      className={classes.join(' ')}
      role={selectable ? 'button' : undefined}
      tabIndex={selectable ? 0 : undefined}
      aria-pressed={selectable ? Boolean(selected) : undefined}
      onClick={selectable ? onToggleSelect : undefined}
      onKeyDown={
        selectable
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onToggleSelect?.()
              }
            }
          : undefined
      }
    >
      <div className="flap-half flap-top">
        <span className="glyph">{glyph(char)}</span>
      </div>
      <div className="flap-half flap-bottom">
        <span className="glyph">{glyph(fromChar)}</span>
      </div>
      <div key={`t-${flipKey}`} className="flap-half flap-top flap-top-flip">
        <span className="glyph">{glyph(fromChar)}</span>
      </div>
      <div key={`b-${flipKey}`} className="flap-half flap-bottom flap-bottom-flip">
        <span className="glyph">{glyph(char)}</span>
      </div>
      <div className="flap-hinge" />
      {status?.fault && <div className="flap-fault-badge" title="Faulty unit" />}
    </div>
  )
}
