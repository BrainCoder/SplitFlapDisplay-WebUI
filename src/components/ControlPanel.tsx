import type { DriverStatus } from '../lib/driver'
import '../components/panels.css'
import './ControlPanel.css'

const PRESETS = [
  'WELCOME',
  'NOW BOARDING\nGATE B7',
  'DEPARTED 14:32\nTRACK 9',
  'OUT OF ORDER',
  'HELLO WORLD',
]

interface ControlPanelProps {
  text: string
  onTextChange: (text: string) => void
  rows: number
  onRowsChange: (rows: number) => void
  cols: number
  onColsChange: (cols: number) => void
  speedMs: number
  onSpeedChange: (speedMs: number) => void
  status: DriverStatus
  onConnect: () => void
  onDisconnect: () => void
  settled: boolean
  scheduleActive?: boolean
}

export function ControlPanel({
  text,
  onTextChange,
  rows,
  onRowsChange,
  cols,
  onColsChange,
  speedMs,
  onSpeedChange,
  status,
  onConnect,
  onDisconnect,
  settled,
  scheduleActive,
}: ControlPanelProps) {
  return (
    <div className="panel-card">
      <div className="control-row status-row">
        <span className={`status-pill status-${status}`}>{status}</span>
        <span className="settle-pill">{settled ? 'idle' : 'flapping…'}</span>
        {status === 'connected' ? (
          <button className="btn btn-danger" onClick={onDisconnect}>
            Disconnect
          </button>
        ) : (
          <button
            className="btn btn-primary"
            onClick={onConnect}
            disabled={status === 'connecting'}
          >
            {status === 'connecting' ? 'Connecting…' : 'Connect'}
          </button>
        )}
      </div>

      <label className="field">
        <span className="field-label">
          Message ({rows} row{rows > 1 ? 's' : ''} shown, use newline for row 2+)
          {scheduleActive ? ' — auto-rotate is on, edit slides in the Schedule tab' : ''}
        </span>
        <textarea
          value={text}
          onChange={(e) => onTextChange(e.target.value)}
          rows={rows}
          spellCheck={false}
          placeholder="TYPE A MESSAGE…"
          disabled={scheduleActive}
        />
      </label>

      <div className="field-grid">
        <label className="field">
          <span className="field-label">Rows</span>
          <input
            type="number"
            min={1}
            max={3}
            value={rows}
            onChange={(e) => onRowsChange(clamp(Number(e.target.value), 1, 3))}
          />
        </label>
        <label className="field">
          <span className="field-label">Columns</span>
          <input
            type="number"
            min={1}
            max={15}
            value={cols}
            onChange={(e) => onColsChange(clamp(Number(e.target.value), 1, 15))}
          />
        </label>
        <label className="field">
          <span className="field-label">Flap speed ({speedMs}ms/step)</span>
          <input
            type="range"
            min={100}
            max={300}
            step={1}
            value={speedMs}
            onChange={(e) => onSpeedChange(Number(e.target.value))}
          />
        </label>
      </div>

      <div className="field">
        <span className="field-label">Presets</span>
        <div className="preset-row">
          {PRESETS.map((preset) => (
            <button key={preset} className="btn btn-ghost" onClick={() => onTextChange(preset)}>
              {preset.split('\n')[0]}
            </button>
          ))}
          <button className="btn btn-ghost" onClick={() => onTextChange('')}>
            Clear
          </button>
        </div>
      </div>
    </div>
  )
}

function clamp(value: number, min: number, max: number) {
  if (Number.isNaN(value)) return min
  return Math.min(max, Math.max(min, value))
}
