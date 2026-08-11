import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import { SplitFlapBoard } from './components/SplitFlapBoard'
import { ControlPanel } from './components/ControlPanel'
import { SchedulePanel } from './components/SchedulePanel'
import { MaintenancePanel } from './components/MaintenancePanel'
import { useFlapBoard } from './hooks/useFlapBoard'
import { useScheduler } from './hooks/useScheduler'
import { usePersistentState } from './hooks/usePersistentState'
import { MockDriver, type DriverStatus, type MaintenanceAction, type UnitStatus } from './lib/driver'
import { defaultSlides, type Slide } from './lib/schedule'

type Tab = 'message' | 'schedule' | 'maintenance'

interface BoardConfig {
  rows: number
  cols: number
  speedMs: number
  text: string
}

interface ScheduleState {
  slides: Slide[]
  enabled: boolean
}

const FAULTS_KEY = 'flipflap:faults'

export default function App() {
  const driverRef = useRef(new MockDriver())
  const [status, setStatus] = useState<DriverStatus>('disconnected')
  const [unitStatuses, setUnitStatuses] = useState<UnitStatus[]>([])

  const [boardConfig, setBoardConfig] = usePersistentState<BoardConfig>('flipflap:board-config', {
    rows: 3,
    cols: 15,
    speedMs: 160,
    text: 'WELCOME',
  })
  const { rows, cols, speedMs, text } = boardConfig
  const setRows = (rows: number) => setBoardConfig((c) => ({ ...c, rows }))
  const setCols = (cols: number) => setBoardConfig((c) => ({ ...c, cols }))
  const setSpeedMs = (speedMs: number) => setBoardConfig((c) => ({ ...c, speedMs }))
  const setText = (text: string) => setBoardConfig((c) => ({ ...c, text }))

  const [scheduleState, setScheduleState] = usePersistentState<ScheduleState>('flipflap:schedule', () => ({
    slides: defaultSlides(),
    enabled: false,
  }))
  const { slides, enabled: scheduleEnabled } = scheduleState
  const setSlides = (slides: Slide[]) => setScheduleState((s) => ({ ...s, slides }))
  const setScheduleEnabled = (enabled: boolean) => setScheduleState((s) => ({ ...s, enabled }))

  const [tab, setTab] = useState<Tab>('message')
  const [selected, setSelected] = useState<Set<number>>(new Set())

  useEffect(() => driverRef.current.onStatus(setStatus), [])

  // Persist faults from the value the driver actually just emitted, not a
  // React-state closure — a useEffect keyed on `unitStatuses` can still fire
  // with a stale snapshot the moment another effect updates state in the same
  // commit (most visible under StrictMode's double-invoke), which raced and
  // clobbered the correct value on reload during testing.
  useEffect(
    () =>
      driverRef.current.onUnitStatuses((statuses) => {
        setUnitStatuses(statuses)
        const faultIndices = statuses.map((s, i) => (s.fault ? i : -1)).filter((i) => i >= 0)
        try {
          window.localStorage.setItem(FAULTS_KEY, JSON.stringify(faultIndices))
        } catch {
          // storage unavailable — faults stay in-memory only
        }
      }),
    [],
  )

  const totalUnits = rows * cols
  const totalUnitsRef = useRef(totalUnits)
  useEffect(() => {
    totalUnitsRef.current = totalUnits
  }, [totalUnits])

  // Rehydrate persisted fault flags on startup — this is remembered hardware
  // state, not a live command, so it doesn't need a connection.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(FAULTS_KEY)
      if (raw) driverRef.current.presetFaults(JSON.parse(raw), totalUnitsRef.current)
    } catch {
      // ignore malformed/missing persisted faults
    }
  }, [])

  // ...and pick up fault changes made from another open tab.
  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key !== FAULTS_KEY || e.storageArea !== window.localStorage || e.newValue === null) return
      try {
        driverRef.current.presetFaults(JSON.parse(e.newValue), totalUnitsRef.current)
      } catch {
        // ignore malformed payload from another tab/app version
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const { activeIndex, currentSlide, remainingMs } = useScheduler({
    slides,
    enabled: scheduleEnabled,
  })
  const effectiveText = scheduleEnabled && currentSlide ? currentSlide.text : text

  const { cells, flipCounts, settled } = useFlapBoard({
    rows,
    cols,
    text: effectiveText,
    speedMs,
    driver: driverRef.current,
    connected: status === 'connected',
    unitStatuses,
  })

  useEffect(() => {
    setSelected((prev) => new Set([...prev].filter((i) => i < totalUnits)))
  }, [totalUnits])

  function toggleSelect(index: number) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(index)) next.delete(index)
      else next.add(index)
      return next
    })
  }

  function sendMaintenance(action: MaintenanceAction) {
    driverRef.current.sendMaintenance([...selected], action)
  }

  const faultCount = useMemo(() => unitStatuses.filter((s) => s.fault).length, [unitStatuses])

  return (
    <div className="app">
      <header className="app-header">
        <h1>Split-Flap Control Panel</h1>
        <p>Connect, type a message, watch it flap into place.</p>
      </header>

      <main className="app-main">
        <SplitFlapBoard
          rows={rows}
          cols={cols}
          cells={cells}
          flipCounts={flipCounts}
          unitStatuses={unitStatuses}
          selectable={tab === 'maintenance'}
          selected={tab === 'maintenance' ? selected : undefined}
          onToggleSelect={toggleSelect}
        />

        <div className="panel-column">
          <div className="panel-tabs">
            <button className={tabClass(tab, 'message')} onClick={() => setTab('message')}>
              Message
            </button>
            <button className={tabClass(tab, 'schedule')} onClick={() => setTab('schedule')}>
              Schedule{scheduleEnabled ? ' ●' : ''}
            </button>
            <button className={tabClass(tab, 'maintenance')} onClick={() => setTab('maintenance')}>
              Maintenance{faultCount > 0 ? ` (${faultCount})` : ''}
            </button>
          </div>

          {tab === 'message' && (
            <ControlPanel
              text={text}
              onTextChange={setText}
              rows={rows}
              onRowsChange={setRows}
              cols={cols}
              onColsChange={setCols}
              speedMs={speedMs}
              onSpeedChange={setSpeedMs}
              status={status}
              onConnect={() => driverRef.current.connect()}
              onDisconnect={() => driverRef.current.disconnect()}
              settled={settled}
              scheduleActive={scheduleEnabled}
            />
          )}

          {tab === 'schedule' && (
            <SchedulePanel
              slides={slides}
              onSlidesChange={setSlides}
              enabled={scheduleEnabled}
              onEnabledChange={setScheduleEnabled}
              activeIndex={activeIndex}
              remainingMs={remainingMs}
            />
          )}

          {tab === 'maintenance' && (
            <MaintenancePanel
              selected={[...selected]}
              totalUnits={totalUnits}
              unitStatuses={unitStatuses}
              connected={status === 'connected'}
              onAction={sendMaintenance}
              onSelectAll={() => setSelected(new Set(Array.from({ length: totalUnits }, (_, i) => i)))}
              onClearSelection={() => setSelected(new Set())}
            />
          )}
        </div>
      </main>
    </div>
  )
}

function tabClass(tab: Tab, self: Tab) {
  return tab === self ? 'tab-btn active' : 'tab-btn'
}
