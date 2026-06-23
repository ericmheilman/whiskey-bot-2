import { useMemo } from 'react'

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function parseYm (value) {
  if (value && /^\d{4}-\d{2}$/.test(value)) {
    const [ys, ms] = value.split('-')
    const y = parseInt(ys, 10)
    const m = parseInt(ms, 10)
    if (y >= 1900 && y <= 2200 && m >= 1 && m <= 12) return { year: y, month: m }
  }
  const d = new Date()
  return { year: d.getFullYear(), month: d.getMonth() + 1 }
}

function toYm (year, month) {
  return `${year}-${String(month).padStart(2, '0')}`
}

function longMonthLabel (year, month) {
  return new Date(year, month - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

/**
 * Month-only picker for TTB-style reporting periods (YYYY-MM).
 */
export default function ReportingMonthPicker ({
  labelledBy,
  value,
  onChange,
  disabled = false,
  min,
  max
}) {
  const { year, month } = useMemo(() => parseYm(value), [value])

  const inRange = (y, m) => {
    const s = toYm(y, m)
    if (min && s < min) return false
    if (max && s > max) return false
    return true
  }

  const setYearMonth = (y, m) => {
    if (!inRange(y, m)) return
    onChange(toYm(y, m))
  }

  const shiftYear = (delta) => setYearMonth(year + delta, month)

  const goThisMonth = () => {
    const d = new Date()
    setYearMonth(d.getFullYear(), d.getMonth() + 1)
  }

  const thisYm = toYm(new Date().getFullYear(), new Date().getMonth() + 1)
  const isThisMonth = value === thisYm

  return (
    <fieldset
      disabled={disabled}
      className="rounded-2xl border border-border bg-raised/90 backdrop-blur-sm shadow-[0_12px_40px_-12px_rgba(0,0,0,0.35)] overflow-hidden"
      {...(labelledBy ? { 'aria-labelledby': labelledBy } : { 'aria-label': 'Reporting month' })}
    >
      <div className="relative px-5 pt-5 pb-4 sm:px-6 sm:pt-6 border-b border-border/80 bg-gradient-to-b from-base/40 to-transparent">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-txt-muted mb-1">
              Selected period
            </p>
            <p
              className="text-2xl sm:text-3xl font-semibold tracking-tight text-txt-primary truncate"
              aria-live="polite"
            >
              {longMonthLabel(year, month)}
            </p>
          </div>
          <button
            type="button"
            onClick={goThisMonth}
            disabled={disabled || isThisMonth}
            className="shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border border-accent-gold/35 text-accent-gold bg-accent-gold/5 hover:bg-accent-gold/15 hover:border-accent-gold/55 disabled:opacity-40 disabled:pointer-events-none transition-colors duration-150"
          >
            This month
          </button>
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => shiftYear(-1)}
            disabled={disabled || !inRange(year - 1, month)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-base/80 text-txt-secondary hover:text-accent-gold hover:border-accent-gold/40 disabled:opacity-35 disabled:pointer-events-none transition-colors duration-150"
            aria-label="Previous year"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          <div className="flex items-baseline gap-1.5 tabular-nums">
            <span className="text-lg font-bold text-txt-primary">{year}</span>
            <span className="text-sm text-txt-muted font-medium">year</span>
          </div>

          <button
            type="button"
            onClick={() => shiftYear(1)}
            disabled={disabled || !inRange(year + 1, month)}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-base/80 text-txt-secondary hover:text-accent-gold hover:border-accent-gold/40 disabled:opacity-35 disabled:pointer-events-none transition-colors duration-150"
            aria-label="Next year"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-5">
        <p className="text-xs font-medium text-txt-muted mb-3 px-0.5">Month</p>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2" role="presentation">
          {MONTH_SHORT.map((label, idx) => {
            const m = idx + 1
            const selected = m === month
            const allowed = inRange(year, m)
            return (
              <button
                key={label}
                type="button"
                onClick={() => setYearMonth(year, m)}
                disabled={disabled || !allowed}
                className={[
                  'rounded-xl py-2.5 px-2 text-sm font-semibold transition-all duration-150 border',
                  selected
                    ? 'bg-accent-gold text-txt-inverse border-accent-gold shadow-md shadow-accent-gold/20 scale-[1.02]'
                    : 'bg-base/60 text-txt-secondary border-border/60 hover:border-accent-gold/35 hover:bg-base hover:text-txt-primary',
                  (!allowed || disabled) ? 'opacity-35 cursor-not-allowed pointer-events-none' : ''
                ].filter(Boolean).join(' ')}
                aria-pressed={selected}
                aria-label={`${label} ${year}`}
              >
                {label}
              </button>
            )
          })}
        </div>

        <p className="mt-4 text-[11px] leading-relaxed text-txt-muted px-0.5">
          TTB reporting uses the full calendar month. All fermentation and distillation rows dated in this month are included.
        </p>
      </div>
    </fieldset>
  )
}
