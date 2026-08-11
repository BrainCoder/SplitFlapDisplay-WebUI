import type { MaintenanceAction, UnitStatus } from '../lib/driver'
import './panels.css'
import './MaintenancePanel.css'

interface MaintenancePanelProps {
  selected: number[]
  totalUnits: number
  unitStatuses: UnitStatus[]
  connected: boolean
  onAction: (action: MaintenanceAction) => void
  onSelectAll: () => void
  onClearSelection: () => void
}

const ACTIONS: { action: MaintenanceAction; label: string; hint: string; danger?: boolean }[] = [
  { action: 'home', label: 'Home', hint: 'Reset selected units to blank' },
  { action: 'test', label: 'Test cycle', hint: 'Cycle through the full character set once' },
  { action: 'identify', label: 'Identify', hint: 'Flash the selected units for a few seconds' },
  { action: 'mark-fault', label: 'Mark faulty', hint: 'Flag as broken and freeze it', danger: true },
  { action: 'clear-fault', label: 'Clear fault', hint: 'Return a flagged unit to service' },
]

export function MaintenancePanel({
  selected,
  totalUnits,
  unitStatuses,
  connected,
  onAction,
  onSelectAll,
  onClearSelection,
}: MaintenancePanelProps) {
  const faultIndices = unitStatuses
    .map((s, i) => (s.fault ? i : -1))
    .filter((i) => i >= 0)

  return (
    <div className="panel-card maintenance-panel">
      <p className="maintenance-hint">
        Click flap units on the board to select them, then send a maintenance action.
      </p>

      <div className="control-row">
        <span className="settle-pill">
          {selected.length} / {totalUnits} selected
        </span>
        <button className="btn btn-ghost" onClick={onSelectAll} disabled={totalUnits === 0}>
          Select all
        </button>
        <button className="btn btn-ghost" onClick={onClearSelection} disabled={selected.length === 0}>
          Clear
        </button>
      </div>

      <div className="action-grid">
        {ACTIONS.map(({ action, label, hint, danger }) => (
          <button
            key={action}
            className={danger ? 'btn btn-danger' : 'btn btn-primary'}
            disabled={!connected || selected.length === 0}
            title={hint}
            onClick={() => onAction(action)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="field">
        <span className="field-label">
          Faulty units ({faultIndices.length}
          {totalUnits ? ` / ${totalUnits}` : ''})
        </span>
        <p className="fault-list">
          {faultIndices.length === 0 ? 'None flagged.' : faultIndices.map((i) => `#${i}`).join(', ')}
        </p>
      </div>
    </div>
  )
}
