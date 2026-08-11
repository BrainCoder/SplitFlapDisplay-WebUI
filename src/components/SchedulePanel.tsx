import type { Slide } from '../lib/schedule'
import { createSlide } from '../lib/schedule'
import './panels.css'
import './SchedulePanel.css'

interface SchedulePanelProps {
  slides: Slide[]
  onSlidesChange: (slides: Slide[]) => void
  enabled: boolean
  onEnabledChange: (enabled: boolean) => void
  activeIndex: number
  remainingMs: number
}

export function SchedulePanel({
  slides,
  onSlidesChange,
  enabled,
  onEnabledChange,
  activeIndex,
  remainingMs,
}: SchedulePanelProps) {
  function updateSlide(id: string, patch: Partial<Slide>) {
    onSlidesChange(slides.map((s) => (s.id === id ? { ...s, ...patch } : s)))
  }

  function removeSlide(id: string) {
    onSlidesChange(slides.filter((s) => s.id !== id))
  }

  function move(id: string, dir: -1 | 1) {
    const i = slides.findIndex((s) => s.id === id)
    const j = i + dir
    if (i < 0 || j < 0 || j >= slides.length) return
    const next = slides.slice()
    ;[next[i], next[j]] = [next[j], next[i]]
    onSlidesChange(next)
  }

  return (
    <div className="panel-card schedule-panel">
      <div className="control-row status-row">
        <label className="toggle-row">
          <input type="checkbox" checked={enabled} onChange={(e) => onEnabledChange(e.target.checked)} />
          <span>Auto-rotate</span>
        </label>
        {enabled && activeIndex >= 0 && (
          <span className="settle-pill">
            slide {activeIndex + 1}/{slides.length} — {Math.ceil(remainingMs / 1000)}s
          </span>
        )}
      </div>

      {slides.length === 0 && <p className="maintenance-hint">No slides yet — add one below.</p>}

      <div className="slide-list">
        {slides.map((slide, i) => (
          <div key={slide.id} className={`slide-row${enabled && i === activeIndex ? ' is-active' : ''}`}>
            <textarea
              value={slide.text}
              onChange={(e) => updateSlide(slide.id, { text: e.target.value })}
              rows={2}
              spellCheck={false}
              placeholder="SLIDE TEXT…"
            />
            <div className="slide-controls">
              <label className="field">
                <span className="field-label">sec</span>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={slide.durationSec}
                  onChange={(e) =>
                    updateSlide(slide.id, { durationSec: clamp(Number(e.target.value), 1, 60) })
                  }
                />
              </label>
              <div className="slide-buttons">
                <button className="btn btn-ghost btn-small" onClick={() => move(slide.id, -1)} disabled={i === 0}>
                  ↑
                </button>
                <button
                  className="btn btn-ghost btn-small"
                  onClick={() => move(slide.id, 1)}
                  disabled={i === slides.length - 1}
                >
                  ↓
                </button>
                <button className="btn btn-danger btn-small" onClick={() => removeSlide(slide.id)}>
                  ✕
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <button className="btn btn-ghost" onClick={() => onSlidesChange([...slides, createSlide()])}>
        + Add slide
      </button>
    </div>
  )
}

function clamp(value: number, min: number, max: number) {
  if (Number.isNaN(value)) return min
  return Math.min(max, Math.max(min, value))
}
