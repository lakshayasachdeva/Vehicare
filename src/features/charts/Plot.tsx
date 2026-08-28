import { type KeyboardEvent, type PointerEvent, type ReactNode, useState } from 'react'

export interface PlotPoint {
  id: string
  /** Distance from the left edge, from 0 to 100. */
  x: number
  title: string
  rows: { label: string; value: string; color?: string }[]
}

/**
 * The drawing area of a chart. Pointing at it, tapping it or using the arrow keys
 * shows the details of the nearest point.
 */
export function Plot({
  label,
  points,
  children,
}: {
  label: string
  points: PlotPoint[]
  children: (activeId: string | undefined) => ReactNode
}) {
  const [activeId, setActiveId] = useState<string>()
  // A live update can remove the point that was being shown.
  const active = points.find((point) => point.id === activeId)

  function showNearest(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const x = ((event.clientX - box.left) / box.width) * 100
    const distance = (point: PlotPoint) => Math.abs(point.x - x)
    setActiveId(points.reduce((a, b) => (distance(b) <= distance(a) ? b : a)).id)
  }

  function move(event: KeyboardEvent) {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (event.key === 'Escape') setActiveId(undefined)
    if (!step) return
    event.preventDefault()
    const current = active ? points.indexOf(active) : points.length - 1 - step
    setActiveId(points[Math.min(Math.max(current + step, 0), points.length - 1)]!.id)
  }

  return (
    <div
      role="group"
      aria-label={`${label}. Use the left and right arrow keys to read each point.`}
      tabIndex={0}
      className="relative h-44 touch-pan-y rounded-sm outline-offset-4"
      onPointerDown={showNearest}
      onPointerMove={showNearest}
      onPointerLeave={(event) => event.pointerType === 'mouse' && setActiveId(undefined)}
      onKeyDown={move}
      onBlur={() => setActiveId(undefined)}
    >
      {children(active?.id)}
      {active && (
        <div
          className="pointer-events-none absolute inset-y-0 w-px bg-muted"
          style={{ left: `${active.x}%` }}
        />
      )}
      <div role="status">
        {active && (
          // Moving it left by the same share as its position keeps it inside the chart.
          <div
            className="pointer-events-none absolute bottom-full z-10 mb-2 w-max max-w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm shadow-lg"
            style={{ left: `${active.x}%`, transform: `translateX(-${active.x}%)` }}
          >
            <p className="text-muted">{active.title}</p>
            {active.rows.map((row) => (
              <p key={row.label} className="flex items-center gap-2">
                {row.color && <span className={`h-0.5 w-3 shrink-0 ${row.color}`} />}
                <span className="font-semibold tabular-nums">{row.value}</span>
                <span className="text-muted">{row.label}</span>
              </p>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
