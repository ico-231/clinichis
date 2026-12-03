import { useEffect, useRef, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { Popover } from './Popover'
import { FieldShell, inputBase, inputError } from './Field'
import { cn } from '@/lib/cn'
import { isoToTyped, parseISODate, readTypedDate, toISODate, todayISO, WEEKDAYS_VN } from '@/lib/date'

interface DatePickerProps {
  label?: string
  required?: boolean
  value: string
  onChange: (iso: string) => void
  min?: string
  max?: string
  error?: string
  className?: string
  placeholder?: string
  /** Nhãn cho trình đọc màn hình khi ô không có nhãn hiển thị */
  ariaLabel?: string
}

type View = 'days' | 'months' | 'years'

/** Ô ngày: gõ thẳng dd/mm/yyyy (tự chèn "/") hoặc bấm biểu tượng lịch để chọn */
export function DatePicker({ label, required, value, onChange, min, max, error, className, placeholder = 'dd / mm / yyyy', ariaLabel }: DatePickerProps) {
  const [open, setOpen] = useState(false)
  const anchorRef = useRef<HTMLDivElement>(null)
  const [view, setView] = useState<View>('days')
  const [cursor, setCursor] = useState(() => parseISODate(value || todayISO()))
  const [text, setText] = useState(() => isoToTyped(value))
  useEffect(() => setText(isoToTyped(value)), [value])

  const onType = (raw: string) => {
    const { text: typed, iso } = readTypedDate(raw, min, max)
    setText(typed)
    if (!typed) onChange('')
    else if (iso) onChange(iso)
  }

  const show = () => {
    setCursor(parseISODate(value || todayISO()))
    setView('days')
    setOpen(true)
  }

  return (
    <FieldShell label={label} required={required} error={error} className={className}>
      <div
        ref={anchorRef}
        className={cn(
          inputBase,
          'flex items-center justify-between gap-2 tabular-nums focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/15',
          open && 'border-brand ring-2 ring-brand/15',
          error && inputError,
        )}
      >
        <input
          value={text}
          onChange={(e) => onType(e.target.value)}
          // Gõ dở / sai ngày thì trả lại ngày đang chọn
          onBlur={() => setText(isoToTyped(value))}
          placeholder={placeholder}
          aria-label={label ? undefined : (ariaLabel ?? 'Ngày')}
          inputMode="numeric"
          className="w-full min-w-0 bg-transparent tracking-wide text-ink outline-none placeholder:text-ink-3"
        />
        <button
          type="button"
          onClick={() => (open ? setOpen(false) : show())}
          aria-label={`Chọn ${(label ?? ariaLabel ?? 'ngày').toLowerCase()} trên lịch`}
          aria-expanded={open}
          className="shrink-0 rounded text-ink-3 hover:text-ink"
        >
          <CalendarDays className="h-4 w-4" />
        </button>
      </div>
      <Popover open={open} onClose={() => setOpen(false)} anchorRef={anchorRef} className="w-[252px] p-3">
        <Calendar
          value={value}
          min={min}
          max={max}
          view={view}
          setView={setView}
          cursor={cursor}
          setCursor={setCursor}
          onSelect={(iso) => {
            onChange(iso)
            setOpen(false)
          }}
        />
      </Popover>
    </FieldShell>
  )
}

interface CalendarProps {
  value: string
  min?: string
  max?: string
  view: View
  setView: (v: View) => void
  cursor: Date
  setCursor: (d: Date) => void
  onSelect: (iso: string) => void
}

function Calendar({ value, min, max, view, setView, cursor, setCursor, onSelect }: CalendarProps) {
  const today = todayISO()
  const year = cursor.getFullYear()
  const month = cursor.getMonth()

  const navBtn = 'flex h-7 w-7 items-center justify-center rounded-md border border-line text-ink-2 hover:bg-canvas'

  const step = (dir: 1 | -1) => {
    if (view === 'days') setCursor(new Date(year, month + dir, 1))
    else if (view === 'months') setCursor(new Date(year + dir, month, 1))
    else setCursor(new Date(year + dir * 12, month, 1))
  }

  const yearStart = Math.floor(year / 12) * 12
  const title =
    view === 'days' ? `Tháng ${month + 1} Năm ${year}` : view === 'months' ? `Năm ${year}` : `${yearStart} – ${yearStart + 11}`

  const outOfRange = (iso: string) => (min && iso < min) || (max && iso > max)

  // Lưới ngày bắt đầu từ Thứ 2
  const first = new Date(year, month, 1)
  const lead = (first.getDay() + 6) % 7
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells: (string | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => toISODate(new Date(year, month, i + 1))),
  ]

  return (
    <div className="select-none">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" className={navBtn} onClick={() => step(-1)} aria-label="Trước">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setView(view === 'days' ? 'months' : 'years')}
          className="rounded px-2 py-1 text-[13px] font-semibold text-ink hover:bg-subtle"
        >
          {title}
        </button>
        <button type="button" className={navBtn} onClick={() => step(1)} aria-label="Sau">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {view === 'days' && (
        <>
          <div className="grid grid-cols-7 text-center text-[11px] text-ink-4">
            {WEEKDAYS_VN.map((w) => (
              <div key={w} className="py-1.5">
                {w}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-y-1 text-center">
            {cells.map((iso, i) =>
              iso ? (
                <button
                  key={iso}
                  type="button"
                  disabled={!!outOfRange(iso)}
                  onClick={() => onSelect(iso)}
                  className={cn(
                    'mx-auto flex h-8 w-8 items-center justify-center rounded-lg text-[13px] text-ink transition hover:bg-subtle disabled:pointer-events-none disabled:text-ink-5',
                    iso === today && iso !== value && 'font-semibold text-brand-ink ring-1 ring-brand-line',
                    iso === value && 'bg-brand font-semibold text-white hover:bg-brand-strong',
                  )}
                >
                  {Number(iso.slice(8))}
                </button>
              ) : (
                <span key={`e${i}`} />
              ),
            )}
          </div>
          <div className="mt-2 flex justify-between border-t border-line pt-2">
            <button type="button" className="text-xs font-semibold text-brand-ink hover:underline disabled:text-ink-5" disabled={!!outOfRange(today)} onClick={() => onSelect(today)}>
              Hôm nay
            </button>
            <span className="text-[11px] text-ink-3">Bấm tiêu đề để chọn tháng/năm</span>
          </div>
        </>
      )}

      {view === 'months' && (
        <div className="grid grid-cols-3 gap-1.5">
          {Array.from({ length: 12 }, (_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setCursor(new Date(year, i, 1))
                setView('days')
              }}
              className={cn('h-9 rounded-lg text-[13px] hover:bg-subtle', i === month && 'bg-brand-soft font-semibold text-brand-ink')}
            >
              Th {i + 1}
            </button>
          ))}
        </div>
      )}

      {view === 'years' && (
        <div className="grid grid-cols-3 gap-1.5">
          {Array.from({ length: 12 }, (_, i) => yearStart + i).map((yy) => (
            <button
              key={yy}
              type="button"
              onClick={() => {
                setCursor(new Date(yy, month, 1))
                setView('months')
              }}
              className={cn('h-9 rounded-lg text-[13px] hover:bg-subtle', yy === year && 'bg-brand-soft font-semibold text-brand-ink')}
            >
              {yy}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
