export type DriverStatus = 'disconnected' | 'connecting' | 'connected' | 'error'

export type MaintenanceAction = 'home' | 'test' | 'identify' | 'mark-fault' | 'clear-fault'

export interface UnitStatus {
  fault: boolean
  testing: boolean
  identify: boolean
}

const IDENTIFY_MS = 2500
const TEST_CYCLE_MS = 3200

function idleUnit(): UnitStatus {
  return { fault: false, testing: false, identify: false }
}

export interface SplitFlapDriver {
  connect(): Promise<void>
  disconnect(): void
  getStatus(): DriverStatus
  sendFrame(cells: string[]): void
  sendMaintenance(indices: number[], action: MaintenanceAction): void
  presetFaults(indices: number[], size: number): void
  getUnitStatuses(): UnitStatus[]
  onStatus(cb: (status: DriverStatus) => void): () => void
  onUnitStatuses(cb: (statuses: UnitStatus[]) => void): () => void
}

/**
 * Simulated driver so the panel is fully usable with no hardware attached.
 * Swap this for a WebSocketDriver / WebSerialDriver later — both just need
 * to implement SplitFlapDriver and talk to the real controller board.
 */
export class MockDriver implements SplitFlapDriver {
  private status: DriverStatus = 'disconnected'
  private statusListeners = new Set<(status: DriverStatus) => void>()
  private unitListeners = new Set<(statuses: UnitStatus[]) => void>()
  private lastFrame: string[] = []
  private unitStatuses: UnitStatus[] = []
  private testTimers = new Map<number, ReturnType<typeof setTimeout>>()
  private identifyTimers = new Map<number, ReturnType<typeof setTimeout>>()

  getStatus() {
    return this.status
  }

  getLastFrame() {
    return this.lastFrame
  }

  getUnitStatuses() {
    return this.unitStatuses
  }

  async connect(): Promise<void> {
    this.setStatus('connecting')
    await new Promise((resolve) => setTimeout(resolve, 500 + Math.random() * 400))
    this.setStatus('connected')
  }

  disconnect(): void {
    this.setStatus('disconnected')
  }

  sendFrame(cells: string[]): void {
    if (this.status !== 'connected') return
    this.lastFrame = cells
    if (cells.length !== this.unitStatuses.length) {
      const next = cells.map((_, i) => this.unitStatuses[i] ?? idleUnit())
      this.unitStatuses = next
      this.emitUnitStatuses()
    }
  }

  /** Targets specific character positions, mirroring how a real board addresses individual modules. */
  sendMaintenance(indices: number[], action: MaintenanceAction): void {
    if (this.status !== 'connected') return
    const next = this.unitStatuses.slice()
    for (const i of indices) {
      const current = next[i]
      if (!current) continue
      switch (action) {
        case 'home':
          next[i] = { ...current, fault: false, testing: false }
          this.clearTimer(this.testTimers, i)
          break
        case 'test':
          next[i] = { ...current, testing: true, fault: false }
          this.scheduleClear(this.testTimers, i, TEST_CYCLE_MS, 'testing')
          break
        case 'identify':
          next[i] = { ...current, identify: true }
          this.scheduleClear(this.identifyTimers, i, IDENTIFY_MS, 'identify')
          break
        case 'mark-fault':
          next[i] = { ...current, fault: true, testing: false }
          this.clearTimer(this.testTimers, i)
          break
        case 'clear-fault':
          next[i] = { ...current, fault: false }
          break
      }
    }
    this.unitStatuses = next
    this.emitUnitStatuses()
  }

  /**
   * Rehydrates fault flags from persisted state on startup. Unlike
   * sendMaintenance this doesn't require a live connection — it's restoring
   * remembered hardware state, not issuing a command to the board.
   */
  presetFaults(indices: number[], size: number): void {
    if (this.unitStatuses.length !== size) {
      this.unitStatuses = Array.from({ length: size }, (_, i) => this.unitStatuses[i] ?? idleUnit())
    }
    const faultSet = new Set(indices.filter((i) => i >= 0 && i < size))
    this.unitStatuses = this.unitStatuses.map((s, i) => ({ ...s, fault: faultSet.has(i) }))
    this.emitUnitStatuses()
  }

  onStatus(cb: (status: DriverStatus) => void): () => void {
    this.statusListeners.add(cb)
    return () => this.statusListeners.delete(cb)
  }

  onUnitStatuses(cb: (statuses: UnitStatus[]) => void): () => void {
    this.unitListeners.add(cb)
    return () => this.unitListeners.delete(cb)
  }

  private scheduleClear(
    timers: Map<number, ReturnType<typeof setTimeout>>,
    i: number,
    ms: number,
    flag: 'testing' | 'identify',
  ) {
    const existing = timers.get(i)
    if (existing) clearTimeout(existing)
    const timer = setTimeout(() => {
      timers.delete(i)
      const next = this.unitStatuses.slice()
      if (next[i]) next[i] = { ...next[i], [flag]: false }
      this.unitStatuses = next
      this.emitUnitStatuses()
    }, ms)
    timers.set(i, timer)
  }

  private clearTimer(timers: Map<number, ReturnType<typeof setTimeout>>, i: number) {
    const existing = timers.get(i)
    if (existing) {
      clearTimeout(existing)
      timers.delete(i)
    }
  }

  private setStatus(status: DriverStatus) {
    this.status = status
    if (status === 'disconnected') {
      this.testTimers.forEach((t) => clearTimeout(t))
      this.testTimers.clear()
      this.identifyTimers.forEach((t) => clearTimeout(t))
      this.identifyTimers.clear()
      if (this.unitStatuses.some((s) => s.testing || s.identify)) {
        this.unitStatuses = this.unitStatuses.map((s) => ({ ...s, testing: false, identify: false }))
        this.emitUnitStatuses()
      }
    }
    this.statusListeners.forEach((cb) => cb(status))
  }

  private emitUnitStatuses() {
    this.unitListeners.forEach((cb) => cb(this.unitStatuses))
  }
}
