import { useState, type ReactNode } from 'react'
import { Switch as SwitchControl } from '@/components/ui/Switch'
import { TimeInput } from '@/components/ui/TimeInput'
import { AlertCircle, CalendarDays, ChevronDown, Copy, Pencil, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ConfirmDiscardModal } from '@/components/ui/ConfirmDiscardModal'
import { Modal } from '@/components/ui/Modal'
import { DatePicker } from '@/components/ui/DatePicker'
import { formatNumber } from '@/lib/format'
import { todayISO } from '@/lib/date'
import { validateDay } from '@/store/scheduleRules'
import { cn } from '@/lib/cn'
import type { FixedSlot, FlexSlot, LeaveSlot, ScheduleKind } from '@/store/types'

export const WEEKDAY_LABEL = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật']
export const KIND_LABEL: Record<ScheduleKind, string> = { exam: 'Lịch khám', online: 'Lịch tư vấn trực tuyến' }
export const KIND_COLOR: Record<ScheduleKind, string> = { exam: 'border-brand bg-brand-tint text-brand-ink', online: 'border-info bg-info-tint text-info-ink' }

export const newSlotId = () => `sl_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

const input = 'h-9 w-full rounded-[10px] border border-line-strong bg-surface px-2.5 text-[13px] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/15'

export function Field({ label, required, hint, children }: { label: string; required?: boolean; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 flex items-center gap-1 text-[12.5px] font-medium text-ink-2">
        {label}
        {required && <span className="text-accent-ink">*</span>}
        {hint && <AlertCircle className="h-3 w-3 text-ink-4" aria-label={hint} />}
      </span>
      {children}
    </label>
  )
}

export function NumberInput({ value, onChange, placeholder, min = 0 }: { value?: number; onChange: (v: number | undefined) => void; placeholder?: string; min?: number }) {
  return (
    <input
      type="number"
      min={min}
      value={value ?? ''}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value === '' ? undefined : Math.max(min, Number(e.target.value)))}
      className={input}
    />
  )
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-[13px] text-ink-2">
      {label}
      <SwitchControl checked={checked} onChange={onChange} />
    </label>
  )
}

/** Kiểm tra khung giờ: giờ kết thúc sau giờ bắt đầu, đủ thời lượng 1 slot */
export function validateSlot(s: { start: string; end: string; slotMinutes?: number; perSlot?: number }) {
  if (!s.start || !s.end) return 'Nhập giờ bắt đầu và giờ kết thúc'
  if (s.end <= s.start) return 'Giờ kết thúc phải sau giờ bắt đầu'
  if (s.slotMinutes !== undefined) {
    const [h1, m1] = s.start.split(':').map(Number)
    const [h2, m2] = s.end.split(':').map(Number)
    if (!s.slotMinutes || s.slotMinutes < 5) return 'Thời gian 1 slot tối thiểu 5 phút'
    if (h2 * 60 + m2 - (h1 * 60 + m1) < s.slotMinutes) return 'Khung giờ ngắn hơn thời gian 1 slot'
  }
  if (s.perSlot !== undefined && s.perSlot < 1) return 'Số lượt khám trên một slot tối thiểu là 1'
  return null
}

export const overlaps = (a: { start: string; end: string }, b: { start: string; end: string }) => a.start < b.end && b.start < a.end

const slotCount = (s: { start: string; end: string; slotMinutes: number; perSlot: number }) => {
  const [h1, m1] = s.start.split(':').map(Number)
  const [h2, m2] = s.end.split(':').map(Number)
  return Math.floor((h2 * 60 + m2 - (h1 * 60 + m1)) / s.slotMinutes) * s.perSlot
}

/* ------------------------------------------------------------------ */
/* Thiết lập lịch cố định theo tuần (ảnh 079)                          */
/* ------------------------------------------------------------------ */

export function WeeklySetupModal({ initial, onClose, onApply }: { initial: FixedSlot[]; onClose: () => void; onApply: (slots: FixedSlot[]) => void }) {
  const [kind, setKind] = useState<ScheduleKind>('exam')
  const [slots, setSlots] = useState<FixedSlot[]>(initial)
  const [advanced, setAdvanced] = useState<Set<string>>(new Set())
  const [error, setError] = useState<string | null>(null)
  const mine = (wd: number) => slots.filter((s) => s.weekday === wd && s.kind === kind)
  const dayOn = (wd: number) => mine(wd).some((s) => s.enabled)

  const patch = (id: string, p: Partial<FixedSlot>) => setSlots((l) => l.map((s) => (s.id === id ? { ...s, ...p } : s)))
  const addSlot = (wd: number) => {
    const last = mine(wd).at(-1)
    const start = last?.end ?? '08:00'
    const [h, m] = start.split(':').map(Number)
    const end = `${String(Math.min(h + 1, 23)).padStart(2, '0')}:${String(m).padStart(2, '0')}`
    setSlots((l) => [...l, { id: newSlotId(), weekday: wd, kind, start, end, perSlot: 1, slotMinutes: 30, enabled: true }])
  }
  /** Sao chép khung giờ của một ngày sang các ngày (cùng loại lịch) chưa có khung giờ nào */
  const copyTo = (from: number) =>
    setSlots((l) => {
      const src = l.filter((s) => s.weekday === from && s.kind === kind)
      const targets = [0, 1, 2, 3, 4, 5, 6].filter((wd) => wd !== from && !l.some((s) => s.weekday === wd && s.kind === kind))
      return [...l, ...targets.flatMap((wd) => src.map((s) => ({ ...s, id: newSlotId(), weekday: wd })))]
    })

  const apply = () => {
    for (const wd of [0, 1, 2, 3, 4, 5, 6]) {
      const list = mine(wd).filter((s) => s.enabled)
      for (const s of list) {
        const e = validateSlot(s)
        if (e) return setError(`${WEEKDAY_LABEL[wd]} ${s.start}–${s.end}: ${e}`)
      }
      for (let i = 0; i < list.length; i++)
        for (let j = i + 1; j < list.length; j++) if (overlaps(list[i], list[j])) return setError(`${WEEKDAY_LABEL[wd]}: khung ${list[i].start}–${list[i].end} trùng với ${list[j].start}–${list[j].end}`)
    }
    onApply(slots)
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Thiết lập khung thời gian để khách hàng đặt lịch khám"
      description="Khung thời gian được lặp lại cố định theo các thứ trong tuần."
      onSubmit={apply}
      footer={
        <>
          {error && <span className="mr-auto text-[12.5px] text-danger-ink">{error}</span>}
          <Button variant="outline" onClick={onClose}>
            Đóng
          </Button>
          <Button type="submit">
            Áp dụng
          </Button>
        </>
      }
    >
      {/* <label> bọc cả chữ và ô chọn: trình đọc màn hình đọc được tên ô */}
      <label className="mb-3 flex items-center gap-3">
        <span className="shrink-0 text-[13px] font-medium">Loại lịch làm việc:</span>
        <select value={kind} onChange={(e) => setKind(e.target.value as ScheduleKind)} className={cn(input, 'w-[230px]')}>
          <option value="exam">Lịch khám</option>
          <option value="online">Lịch tư vấn trực tuyến</option>
        </select>
      </label>
      <div className="space-y-2">
        {WEEKDAY_LABEL.map((label, wd) => {
          const list = mine(wd)
          const on = list.length > 0 && dayOn(wd)
          return (
            <div key={wd} className={cn('rounded-[14px] border px-3.5 py-2.5 transition-colors', on ? 'border-brand/40 bg-surface' : 'border-line bg-surface')}>
              <div className="flex items-center gap-3">
                <SwitchControl
                  checked={on}
                  aria-label={`Bật lịch ${label}`}
                  onChange={() => (list.length ? setSlots((l) => l.map((s) => (s.weekday === wd && s.kind === kind ? { ...s, enabled: !on } : s))) : addSlot(wd))}
                />
                <CalendarDays className="h-4 w-4 text-ink-3" />
                <div className="flex-1">
                  <p className="text-[13.5px] font-semibold text-ink">{label}</p>
                  {list.length > 0 && (
                    <p className="text-[11.5px] text-ink-3 tabular-nums">
                      {list.length} khung giờ · {formatNumber(list.filter((s) => s.enabled).reduce((n, s) => n + slotCount(s), 0))} lượt
                    </p>
                  )}
                </div>
                {on && (
                  <>
                    <Button size="sm" variant="outline" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => addSlot(wd)}>
                      Thêm khung giờ
                    </Button>
                    <Button size="sm" variant="outline" leftIcon={<Copy className="h-3.5 w-3.5" />} onClick={() => copyTo(wd)} title="Sao chép sang các ngày chưa có lịch">
                      Sao chép
                    </Button>
                  </>
                )}
              </div>
              {on &&
                list.map((s) => (
                  <div key={s.id} className="mt-2.5 rounded-[12px] border border-line bg-canvas p-2.5">
                    <div className="mb-1.5 flex items-center gap-2 text-[11.5px] text-ink-3">
                      <span className="rounded-md bg-surface px-1.5 py-0.5 font-medium text-ink ring-1 ring-line">{s.enabled ? 'Đang bật' : 'Nháp'}</span>
                      <span className="tabular-nums">{s.slotMinutes} phút/slot</span>
                      <span className="tabular-nums">{formatNumber(slotCount(s))} lượt</span>
                      <button type="button" onClick={() => setSlots((l) => l.filter((x) => x.id !== s.id))} className="ml-auto rounded p-1 text-accent-ink hover:bg-accent-soft" aria-label="Xoá khung giờ">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                      <Field label="Giờ bắt đầu" required>
                        <TimeInput value={s.start} onChange={(v) => patch(s.id, { start: v })} className={input} />
                      </Field>
                      <Field label="Giờ kết thúc" required>
                        <TimeInput value={s.end} onChange={(v) => patch(s.id, { end: v })} className={input} />
                      </Field>
                      <Field label="Số lượt khám trên một slot" required>
                        <NumberInput min={1} value={s.perSlot} onChange={(v) => patch(s.id, { perSlot: v ?? 1 })} />
                      </Field>
                      <Field label="Thời gian 1 slot (phút)" required>
                        <NumberInput min={5} value={s.slotMinutes} onChange={(v) => patch(s.id, { slotMinutes: v ?? 30 })} />
                      </Field>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setAdvanced((a) => {
                          const n = new Set(a)
                          if (n.has(s.id)) n.delete(s.id)
                          else n.add(s.id)
                          return n
                        })
                      }
                      className="mt-2 flex w-full items-center justify-between text-[12.5px] font-medium text-ink-3 hover:text-ink"
                    >
                      Cài đặt nâng cao <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', advanced.has(s.id) && 'rotate-180')} />
                    </button>
                    {advanced.has(s.id) && <AdvancedFields slot={s} onChange={(p) => patch(s.id, p)} />}
                  </div>
                ))}
            </div>
          )
        })}
      </div>
    </Modal>
  )
}

function AdvancedFields({ slot, onChange }: { slot: Pick<FixedSlot, 'minDaysAhead' | 'maxDaysAhead' | 'fee' | 'discount'>; onChange: (p: Partial<FixedSlot>) => void }) {
  return (
    <div className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-4">
      <Field label="Số ngày phải đặt khám trước" hint="Người bệnh phải đặt trước ít nhất số ngày này">
        <NumberInput value={slot.minDaysAhead} onChange={(v) => onChange({ minDaysAhead: v })} placeholder="Ngày" />
      </Field>
      <Field label="Số ngày đặt khám xa nhất" hint="Cho phép đặt lịch tối đa trước bao nhiêu ngày">
        <NumberInput value={slot.maxDaysAhead} onChange={(v) => onChange({ maxDaysAhead: v })} placeholder="Ngày" />
      </Field>
      <Field label="Phí khám" hint="Để trống nếu dùng phí công khám mặc định">
        <NumberInput value={slot.fee} onChange={(v) => onChange({ fee: v })} placeholder="Phí khám" />
      </Field>
      <Field label="Giảm giá (%)">
        <NumberInput value={slot.discount} onChange={(v) => onChange({ discount: v === undefined ? undefined : Math.min(100, v) })} placeholder="% Giảm giá" />
      </Field>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Điều chỉnh 1 khung giờ cố định / linh hoạt (ảnh 081, 085, 086)      */
/* ------------------------------------------------------------------ */

type EditableSlot = (FixedSlot | FlexSlot) & { weekday?: number; date?: string }

/** Nút "Xoá lịch" kèm hộp hỏi lại (giống hộp xoá ở ảnh 117) */
function DeleteScheduleButton({ what, onDelete }: { what: string; onDelete: () => void }) {
  const [ask, setAsk] = useState(false)
  return (
    <>
      <Button variant="danger" size="sm" onClick={() => setAsk(true)}>
        Xoá lịch
      </Button>
      <ConfirmDiscardModal
        open={ask}
        danger
        title="Bạn có chắc muốn xoá?"
        description={`Xoá ${what} này. Không thể hoàn tác.`}
        cancelLabel="Huỷ"
        confirmLabel="Xác nhận"
        onCancel={() => setAsk(false)}
        onConfirm={() => {
          setAsk(false)
          onDelete()
        }}
      />
    </>
  )
}

export function SlotEditModal({
  title,
  slot,
  conflict,
  onClose,
  onSave,
  onDelete,
}: {
  title: string
  slot: EditableSlot
  /** Khung giờ khác trùng với khung đang nhập (theo thứ / ngày / loại đang chọn trong hộp) */
  conflict: (s: EditableSlot) => { start: string; end: string } | undefined
  onClose: () => void
  onSave: (s: EditableSlot) => void
  onDelete?: () => void
}) {
  const [s, setS] = useState<EditableSlot>(slot)
  const [error, setError] = useState<string | null>(null)
  const set = (p: Partial<EditableSlot>) => setS((x) => ({ ...x, ...p }) as EditableSlot)
  const isFlex = s.date !== undefined
  const save = () => {
    const e = (isFlex ? validateDay(s.date, !onDelete, todayISO()) : null) ?? validateSlot(s)
    if (e) return setError(e)
    const c = conflict(s)
    if (c) return setError(`Khung giờ bị trùng với lịch ${c.start}–${c.end} trong cùng ngày`)
    onSave(s)
  }
  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={title}
      onSubmit={save}
      footer={
        <div className="flex w-full items-center gap-2">
          <Toggle label="Bật/Tắt lịch" checked={s.enabled} onChange={(enabled) => set({ enabled })} />
          {error && <span className="ml-2 text-[12px] text-danger-ink">{error}</span>}
          <span className="ml-auto" />
          {onDelete && <DeleteScheduleButton what={isFlex ? 'lịch linh hoạt' : 'khung giờ làm việc'} onDelete={onDelete} />}
          <Button variant="outline" size="sm" onClick={onClose}>
            Đóng
          </Button>
          <Button size="sm" type="submit">
            {onDelete ? 'Cập nhật' : 'Thêm mới'}
          </Button>
        </div>
      }
    >
      {isFlex && (
        <p className="mb-3 rounded-[12px] border border-accent-line bg-accent-tint px-3 py-2 text-[12px] text-accent-strong">
          Lịch khám này chỉ áp dụng cho ngày bạn đã chọn, không lặp lại và không áp dụng cho các ngày khác. Lịch hẹn đã đặt trùng giờ với lịch mới cần được kiểm tra và thông báo lại cho người bệnh.
        </p>
      )}
      <div className="space-y-3">
        {isFlex ? (
          <DatePicker label="Ngày khám" required value={s.date!} min={onDelete ? undefined : todayISO()} onChange={(date) => set({ date })} />
        ) : (
          <Field label="Thứ trong tuần" required>
            <select value={s.weekday} onChange={(e) => set({ weekday: Number(e.target.value) })} className={input}>
              {WEEKDAY_LABEL.map((l, i) => (
                <option key={l} value={i}>
                  {l}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Loại lịch làm việc" required>
          <select value={s.kind} onChange={(e) => set({ kind: e.target.value as ScheduleKind })} className={input}>
            <option value="exam">Lịch khám</option>
            <option value="online">Lịch tư vấn trực tuyến</option>
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Giờ bắt đầu" required>
            <TimeInput value={s.start} onChange={(v) => set({ start: v })} className={input} />
          </Field>
          <Field label="Giờ kết thúc" required>
            <TimeInput value={s.end} onChange={(v) => set({ end: v })} className={input} />
          </Field>
          <Field label="Số lượt khám trên một slot" required>
            <NumberInput min={1} value={s.perSlot} onChange={(v) => set({ perSlot: v ?? 1 })} />
          </Field>
          <Field label="Thời gian 1 slot (phút)" required>
            <NumberInput min={5} value={s.slotMinutes} onChange={(v) => set({ slotMinutes: v ?? 30 })} placeholder="Phút" />
          </Field>
        </div>
        <AdvancedFields slot={s} onChange={(p) => set(p)} />
      </div>
    </Modal>
  )
}

/* ------------------------------------------------------------------ */
/* Lịch nghỉ (ảnh 082, 084)                                            */
/* ------------------------------------------------------------------ */

export function LeaveModal({
  leave,
  onClose,
  onSave,
  onDelete,
  bookedIn,
}: {
  leave: LeaveSlot
  onClose: () => void
  onSave: (l: LeaveSlot) => void
  onDelete?: () => void
  /** Lượt đã hẹn nằm trong khung đang nhập ("08:30 · TÊN") — để lễ tân biết cần báo lại ai */
  bookedIn?: (l: LeaveSlot) => string[]
}) {
  const [l, setL] = useState(leave)
  const booked = bookedIn && !validateSlot(l) ? bookedIn(l) : []
  const [error, setError] = useState<string | null>(null)
  const save = () => {
    const e = validateDay(l.date, !onDelete, todayISO()) ?? validateSlot(l)
    if (e) return setError(e)
    onSave(l)
  }
  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={onDelete ? 'Điều chỉnh lịch nghỉ' : 'Thêm lịch nghỉ'}
      onSubmit={save}
      footer={
        <div className="flex w-full items-center gap-2">
          {onDelete && <Toggle label="Bật/Tắt lịch" checked={l.enabled} onChange={(enabled) => setL((x) => ({ ...x, enabled }))} />}
          {error && <span className="ml-2 text-[12px] text-danger-ink">{error}</span>}
          <span className="ml-auto" />
          {onDelete && <DeleteScheduleButton what="lịch nghỉ" onDelete={onDelete} />}
          <Button variant="outline" size="sm" onClick={onClose}>
            Đóng
          </Button>
          <Button size="sm" type="submit">
            {onDelete ? 'Cập nhật' : 'Thêm mới'}
          </Button>
        </div>
      }
    >
      <p className="mb-3 flex gap-2 rounded-[12px] border border-accent-line bg-accent-tint px-3 py-2 text-[12px] text-accent-strong">
        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-accent" />
        <span>
          <b>Lưu ý</b>
          <br />
          Khung giờ nghỉ được đánh dấu trên lịch làm việc. Các lịch hẹn đã đặt trước trong khung giờ này không tự huỷ: hãy kiểm tra và báo lại người bệnh.
        </span>
      </p>
      {booked.length > 0 && (
        <div role="note" className="mb-3 rounded-[12px] border border-warn-line bg-warn-tint px-3 py-2 text-[12px] text-warn-strong">
          <p className="flex items-center gap-1.5 font-semibold">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            Đã có {booked.length} lượt hẹn trong khung này
          </p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 tabular-nums">
            {booked.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="space-y-3">
        <DatePicker label="Ngày nghỉ" required value={l.date} min={onDelete ? undefined : todayISO()} onChange={(date) => setL((x) => ({ ...x, date }))} />
        <div className="grid grid-cols-2 gap-2">
          <Field label="Giờ bắt đầu" required>
            <TimeInput value={l.start} onChange={(v) => setL((x) => ({ ...x, start: v }))} className={input} />
          </Field>
          <Field label="Giờ kết thúc" required>
            <TimeInput value={l.end} onChange={(v) => setL((x) => ({ ...x, end: v }))} className={input} />
          </Field>
        </div>
      </div>
    </Modal>
  )
}

export function SlotChip({ kind, label, time, onClick, tone }: { kind?: ScheduleKind; label: string; time: string; onClick: () => void; tone?: 'leave' }) {
  return (
    <button
      title={`${label} · ${time}`}
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      className={cn(
        'group flex w-full items-start gap-1 rounded-[8px] border-l-[3px] px-2 py-1 text-left text-[11.5px] leading-4 transition-opacity hover:opacity-90',
        tone === 'leave' ? 'border-accent bg-accent-soft text-accent-strong' : KIND_COLOR[kind ?? 'exam'],
      )}
    >
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{label}</span>
        <span className="block tabular-nums">{time}</span>
      </span>
      <Pencil className="mt-0.5 h-3 w-3 shrink-0 opacity-0 group-hover:opacity-70" />
    </button>
  )
}
