import { useMemo, useRef, useState } from 'react'
import { AlertTriangle, BookmarkPlus, ChevronDown, Eraser, FileText, Pill, Plus, Printer, Search, Send, Settings2, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ConfirmDiscardModal } from '@/components/ui/ConfirmDiscardModal'
import { DropdownMenu, MenuItem } from '@/components/ui/DropdownMenu'
import { Modal } from '@/components/ui/Modal'
import { Popover } from '@/components/ui/Popover'
import { useToast } from '@/components/ui/Toast'
import { useClinicActions, useClinicState } from '@/store/ClinicStore'
import { templateNameError } from '@/store/storeLogic'
import { DOSE_UNITS, DRUGS, allergyConflict, defaultDoseUnit, isContainerUnit, pediatricLimit } from '@/store/drugCatalog'
import { normalizeText } from '@/lib/format'
import { ageInYears, formatDateTimeVN } from '@/lib/date'
import { cn } from '@/lib/cn'
import { Section, boxInput, type DraftUpdate } from './ExamSections'
import { RX_MAX_DAYS, allergyTextFor, computeQuantity, rxMissing, type ExamDraft } from './examDraft'
import { TemplateManagerModal } from './TemplateManagerModal'
import type { Drug, Patient, PrescriptionItem, PrescriptionTemplate } from '@/store/types'

interface Props {
  draft: ExamDraft
  update: DraftUpdate
  sentAt?: string
  /** Tiền sử dị ứng trong hồ sơ người bệnh (cảnh báo cả khi phiếu khám chưa ghi) */
  patientAllergies?: string
  /** Người bệnh + ngày khám: nhắc mục bắt buộc của đơn thuốc trẻ dưới 72 tháng */
  patient: Pick<Patient, 'dob' | 'relative' | 'guardianName'>
  visitDate: string
  onPrint: () => void
  onSend: () => void
}

const newId = () => `rx_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

function itemFromDrug(d: Drug): PrescriptionItem {
  const container = isContainerUnit(d.unit)
  return {
    id: newId(),
    drugId: d.id,
    name: d.name,
    activeIngredient: d.activeIngredient,
    strength: d.strength,
    days: 3,
    // Lọ nhỏ mũi / tuýp kem: liều tính bằng giọt / lần, cấp 1 lọ (không nhân liều × ngày)
    doseUnit: defaultDoseUnit(d),
    morning: container ? 2 : 1,
    noon: 0,
    afternoon: container ? 2 : 1,
    evening: 0,
    quantity: container ? 1 : 6,
    quantityUnit: d.unit,
    usage: d.route === 'Uống' ? 'Uống sau ăn' : d.route,
  }
}

/** Kê đơn thuốc (chỉ kê – không bán thuốc). Số lượng tự tính theo số ngày × liều. */
export function PrescriptionSection({ draft, update, sentAt, patientAllergies, patient, visitDate, onPrint, onSend }: Props) {
  const toast = useToast()
  const items = draft.prescription
  const searchRef = useRef<HTMLInputElement>(null)
  const [saveTplOpen, setSaveTplOpen] = useState(false)
  const [clearAsk, setClearAsk] = useState(false)

  const setItems = (next: PrescriptionItem[]) => update({ prescription: next })
  const allergyNote = allergyTextFor(draft, patientAllergies)
  const missing = items.length ? rxMissing(patient, visitDate, draft) : []
  // Thuốc giới hạn tuổi / cân nặng ở trẻ (vd. Domperidon dưới 12 tuổi / 35 kg)
  const ageYears = patient.dob ? ageInYears(patient.dob, visitDate) : 99
  const weightKg = Number(draft.vitals.weightKg?.replace(',', '.')) || undefined
  const limitOf = (d: { name: string; activeIngredient?: string }) => pediatricLimit(d, ageYears, weightKg)
  const patchItem = (id: string, patch: Partial<PrescriptionItem>) =>
    setItems(
      items.map((it) => {
        if (it.id !== id) return it
        const merged = { ...it, ...patch }
        // tự tính lại số lượng khi đổi số ngày / liều (trừ khi sửa trực tiếp số lượng, hoặc cấp theo lọ / tuýp)
        if (!('quantity' in patch) && !isContainerUnit(merged.quantityUnit)) merged.quantity = computeQuantity(merged)
        return merged
      }),
    )

  const addDrug = (d: Drug) => {
    if (items.some((it) => it.drugId === d.id)) {
      toast({ title: `${d.name} đã có trong đơn`, tone: 'warning' })
      return
    }
    setItems([...items, itemFromDrug(d)])
    if (allergyConflict(d, allergyNote)) toast({ title: `Cảnh báo dị ứng: ${d.name}`, description: `Người bệnh có ghi chú dị ứng "${allergyNote}". Kiểm tra lại trước khi kê.`, tone: 'warning' })
    const limit = limitOf(d)
    if (limit) toast({ title: `Lưu ý khi kê ${d.name}`, description: `${limit}. Kiểm tra lại tuổi, cân nặng của bé.`, tone: 'warning' })
  }

  const applyTemplate = (tpl: PrescriptionTemplate) => {
    const existing = new Set(items.map((it) => it.drugId))
    const added = tpl.items.filter((it) => !existing.has(it.drugId)).map((it) => ({ ...it, id: newId() }))
    // Thuốc đã có trong đơn thì giữ dòng đang kê (liều, số ngày bác sĩ đã sửa), báo rõ là bỏ qua
    const skipped = tpl.items.filter((it) => existing.has(it.drugId))
    if (!added.length) {
      toast({ title: `Đơn mẫu "${tpl.name}": thuốc đã có trong đơn`, description: `Không thêm gì: ${skipped.map((it) => it.name).join(', ')} đã có trong đơn đang kê.`, tone: 'info' })
      if (!draft.advice && tpl.advice) update({ advice: tpl.advice })
      return
    }
    update({ prescription: [...items, ...added], advice: draft.advice || tpl.advice })
    const skippedNote = skipped.length ? ` Bỏ qua ${skipped.length} thuốc đã có trong đơn: ${skipped.map((it) => it.name).join(', ')}.` : ''
    const risky = added.filter((it) => allergyConflict(it, allergyNote))
    const limited = added.filter((it) => limitOf(it))
    if (risky.length)
      toast({ title: 'Cảnh báo dị ứng trong đơn mẫu', description: `${risky.map((it) => it.name).join(', ')} trùng ghi chú dị ứng "${allergyNote}". Kiểm tra lại trước khi kê.${skippedNote}`, tone: 'warning' })
    else if (limited.length)
      toast({ title: 'Lưu ý tuổi / cân nặng trong đơn mẫu', description: `${limited.map((it) => `${it.name}: ${limitOf(it)}`).join('; ')}.${skippedNote}`, tone: 'warning' })
    else toast({ title: `Đã áp dụng đơn mẫu "${tpl.name}"`, description: `${added.length} thuốc được thêm vào đơn.${skippedNote}`, tone: 'success' })
  }

  return (
    <Section
      id="sec-prescription"
      title="Đơn thuốc"
      right={
        <>
          {sentAt && <span className="text-xs text-brand-ink">Đã gửi {formatDateTimeVN(sentAt)}</span>}
          <DropdownMenu
            align="end"
            renderTrigger={({ ref, toggle }) => (
              <Button ref={ref} size="sm" variant="outline" onClick={toggle} rightIcon={<ChevronDown className="h-3.5 w-3.5" />}>
                Thao tác khác
              </Button>
            )}
          >
            <MenuItem icon={<BookmarkPlus className="h-3.5 w-3.5" />} disabled={!items.length} onSelect={() => setSaveTplOpen(true)}>
              Lưu thành đơn mẫu
            </MenuItem>
            <MenuItem icon={<Eraser className="h-3.5 w-3.5" />} danger disabled={!items.length} onSelect={() => setClearAsk(true)}>
              Xoá toàn bộ thuốc
            </MenuItem>
          </DropdownMenu>
          <Button size="sm" variant="outline" leftIcon={<Printer className="h-3.5 w-3.5" />} onClick={onPrint} disabled={!items.length}>
            In đơn thuốc
          </Button>
          <Button size="sm" variant="soft" leftIcon={<Send className="h-3.5 w-3.5" />} onClick={onSend} disabled={!items.length}>
            Gửi đơn thuốc
          </Button>
        </>
      }
    >
      {draft.allergy && (
        <p role="note" className="mb-2 flex items-start gap-1.5 rounded-md border border-danger-line bg-danger-soft px-2.5 py-1.5 text-[12.5px] text-danger-ink">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            <b>Lưu ý dị ứng:</b> {draft.allergyNote || 'người bệnh có tiền sử dị ứng'}
          </span>
        </p>
      )}
      {missing.length > 0 && (
        <p role="note" className="mb-2 flex items-start gap-1.5 rounded-md border border-warn-line bg-warn-tint px-2.5 py-1.5 text-[12.5px] text-warn-strong">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            <b>Đơn thuốc còn thiếu:</b> {missing.join('; ')}.
          </span>
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <TemplatePicker onPick={applyTemplate} />
        <DrugSearch inputRef={searchRef} onPick={addDrug} />
      </div>

      {items.length === 0 ? (
        <div className="mt-3 flex flex-col items-center gap-2 py-4 text-center">
          <p className="text-[13px] text-ink-3">Chưa có thuốc trong đơn. Thêm thuốc hoặc chọn đơn mẫu để kê đơn.</p>
          <Button size="sm" variant="outline" leftIcon={<Plus className="h-3.5 w-3.5" />} onClick={() => searchRef.current?.focus()}>
            Thêm thuốc
          </Button>
        </div>
      ) : (
        <div className="thin-scroll mt-3 overflow-x-auto rounded-md border border-line">
          <table className="w-full min-w-[900px] text-[13px]">
            <thead className="bg-canvas text-[12.5px] text-ink-3">
              <tr>
                <th className="w-8" />
                <th className="px-2 py-2 text-left font-medium">Tên thuốc</th>
                <th className="w-[72px] px-2 py-2 font-medium">Số ngày</th>
                <th className="w-[100px] px-2 py-2 font-medium">Liều dùng</th>
                {['Sáng', 'Trưa', 'Chiều', 'Tối'].map((h) => (
                  <th key={h} className="w-[58px] px-1 py-2 font-medium">
                    {h}
                  </th>
                ))}
                <th className="w-[130px] px-2 py-2 font-medium">Số lượng</th>
                <th className="w-[200px] px-2 py-2 text-left font-medium">Cách dùng thuốc</th>
              </tr>
            </thead>
            <tbody>
              {items.map((it) => {
                const allergic = allergyConflict(it, allergyNote)
                const limit = limitOf(it)
                return (
                <tr key={it.id} className={cn('border-t border-line-soft align-top', allergic && 'bg-danger-soft')}>
                  <td className="px-1 pt-2.5 text-center">
                    <button type="button" onClick={() => setItems(items.filter((x) => x.id !== it.id))} className="text-danger-ink hover:text-danger-ink" aria-label={`Xoá ${it.name}`}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </td>
                  <td className="px-2 py-2">
                    <p className="font-semibold text-ink">{it.name}</p>
                    <p className="text-xs text-ink-4">{it.activeIngredient}</p>
                    {allergic && (
                      <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-danger-ink">
                        <AlertTriangle className="h-3 w-3 shrink-0" /> Trùng ghi chú dị ứng
                      </p>
                    )}
                    {limit && (
                      <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-warn-strong">
                        <AlertTriangle className="h-3 w-3 shrink-0" /> {limit}
                      </p>
                    )}
                    {it.days > RX_MAX_DAYS && (
                      <p className="mt-0.5 flex items-center gap-1 text-xs font-medium text-warn-strong" title="Mỗi lần kê tối đa 30 ngày; bệnh mạn tính được kê tới 90 ngày (TT 26/2025/TT-BYT)">
                        <AlertTriangle className="h-3 w-3 shrink-0" /> Quá {RX_MAX_DAYS} ngày / lần kê
                      </p>
                    )}
                  </td>
                  <td className="px-2 py-1.5">
                    <NumberCell label={`Số ngày dùng ${it.name}`} value={it.days} min={1} onChange={(days) => patchItem(it.id, { days: Math.max(1, Math.round(days)) })} />
                  </td>
                  <td className="px-2 py-1.5">
                    <UnitSelect
                      label={`Đơn vị liều ${it.name}`}
                      value={it.doseUnit}
                      // Đơn vị cấp theo lọ / tuýp giữ nguyên khi đổi đơn vị liều (giọt, lần)
                      onChange={(doseUnit) => patchItem(it.id, isContainerUnit(it.quantityUnit) ? { doseUnit } : { doseUnit, quantityUnit: doseUnit })}
                    />
                  </td>
                  {(['morning', 'noon', 'afternoon', 'evening'] as const).map((k, i) => (
                    <td key={k} className="px-1 py-1.5">
                      <NumberCell label={`Liều ${['sáng', 'trưa', 'chiều', 'tối'][i]} ${it.name}`} value={it[k]} step={0.5} onChange={(n) => patchItem(it.id, { [k]: Math.max(0, n) })} />
                    </td>
                  ))}
                  <td className="px-2 py-1.5">
                    <div className="flex items-center gap-1">
                      <NumberCell label={`Số lượng ${it.name}`} value={it.quantity} onChange={(quantity) => patchItem(it.id, { quantity: Math.max(0, Math.round(quantity)) })} />
                      <span className="shrink-0 text-xs text-ink-4">{it.quantityUnit}</span>
                    </div>
                  </td>
                  <td className="px-2 py-1.5">
                    <textarea
                      value={it.usage}
                      rows={1}
                      onChange={(e) => patchItem(it.id, { usage: e.target.value })}
                      placeholder="Nhập cách dùng..."
                      aria-label={`Cách dùng ${it.name}`}
                      className={cn(boxInput, 'resize-y py-1.5')}
                    />
                  </td>
                </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <textarea
        value={draft.advice}
        rows={2}
        onChange={(e) => update({ advice: e.target.value })}
        placeholder="Lời dặn của bác sĩ..."
        aria-label="Lời dặn của bác sĩ"
        className={cn(boxInput, 'mt-2 resize-y py-2')}
      />

      {saveTplOpen && <SaveTemplateModal draft={draft} onClose={() => setSaveTplOpen(false)} />}
      <ConfirmDiscardModal
        open={clearAsk}
        title="Xoá toàn bộ thuốc?"
        description={`Xoá ${items.length} thuốc khỏi đơn đang kê.`}
        cancelLabel="Huỷ"
        confirmLabel="Xoá"
        danger
        onCancel={() => setClearAsk(false)}
        onConfirm={() => {
          setClearAsk(false)
          setItems([])
        }}
      />
    </Section>
  )
}

function NumberCell({ label, value, onChange, step = 1, min = 0 }: { label: string; value: number; onChange: (n: number) => void; step?: number; min?: number }) {
  return (
    <input
      aria-label={label}
      type="number"
      value={value}
      step={step}
      min={min}
      onChange={(e) => onChange(Number(e.target.value.replace(',', '.')) || 0)}
      onFocus={(e) => e.target.select()}
      className="h-8 w-full px-1.5 text-center tabular-nums rounded-[10px] border border-line-strong bg-surface text-[13px] text-ink outline-none transition placeholder:text-ink-4 hover:border-ink-5 focus:border-brand focus:ring-2 focus:ring-brand/15"
    />
  )
}

function UnitSelect({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const options = DOSE_UNITS.includes(value) ? DOSE_UNITS : [value, ...DOSE_UNITS]
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="h-8 w-full pl-2 rounded-[10px] border border-line-strong bg-surface text-[13px] text-ink outline-none transition placeholder:text-ink-4 hover:border-ink-5 focus:border-brand focus:ring-2 focus:ring-brand/15">
      {options.map((u) => (
        <option key={u}>{u}</option>
      ))}
    </select>
  )
}

function DrugSearch({ onPick, inputRef }: { onPick: (d: Drug) => void; inputRef: React.RefObject<HTMLInputElement | null> }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const anchorRef = useRef<HTMLDivElement>(null)
  const results = useMemo(() => {
    const n = normalizeText(q)
    return (n ? DRUGS.filter((d) => normalizeText(`${d.name} ${d.activeIngredient} ${d.id}`).includes(n)) : DRUGS).slice(0, 30)
  }, [q])
  const pick = (d: Drug) => {
    onPick(d)
    setQ('')
    setOpen(false)
  }
  return (
    <div ref={anchorRef} className="relative min-w-[260px] flex-1">
      <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-ink-5" />
      <input
        ref={inputRef}
        value={q}
        onChange={(e) => {
          setQ(e.target.value)
          setActive(0)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setActive((i) => Math.min(i + 1, results.length - 1))
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setActive((i) => Math.max(i - 1, 0))
          } else if (e.key === 'Enter' && results[active]) {
            e.preventDefault()
            pick(results[active])
          }
        }}
        placeholder="Tìm theo tên thuốc, hoạt chất"
        aria-label="Tìm theo tên thuốc, hoạt chất"
        className={cn(boxInput, 'h-9 pl-8')}
      />
      <Popover open={open} onClose={() => setOpen(false)} anchorRef={anchorRef} matchWidth className="py-1">
        <ul className="max-h-80 overflow-auto" role="listbox">
          {results.length === 0 && <li className="px-3 py-3 text-[13px] text-ink-4">Không tìm thấy thuốc phù hợp.</li>}
          {results.map((d, i) => (
            <li key={d.id}>
              <button
                type="button"
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(d)}
                className={cn('flex w-full items-start gap-2.5 px-3 py-2 text-left', i === active && 'bg-subtle')}
              >
                <Pill className="mt-0.5 h-4 w-4 shrink-0 text-brand-ink" />
                <span className="min-w-0 text-[12.5px] leading-5">
                  <b className="text-[13px] text-ink">{d.name}</b>
                  <span className="block text-ink-3">Hoạt chất: {d.activeIngredient}</span>
                  <span className="block text-ink-4">
                    Hàm lượng: {d.strength}. Dạng bào chế: {d.form}. Đường dùng: {d.route}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Popover>
    </div>
  )
}

function TemplatePicker({ onPick }: { onPick: (t: PrescriptionTemplate) => void }) {
  const templates = useClinicState().prescriptionTemplates ?? []
  const [open, setOpen] = useState(false)
  const [manageOpen, setManageOpen] = useState(false)
  const [q, setQ] = useState('')
  const ref = useRef<HTMLButtonElement>(null)
  const list = templates.filter((t) => normalizeText(t.name).includes(normalizeText(q)))
  return (
    <>
      <Button ref={ref} variant="outline" leftIcon={<FileText className="h-3.5 w-3.5" />} rightIcon={<ChevronDown className="h-3.5 w-3.5" />} onClick={() => setOpen((o) => !o)}>
        Chọn đơn mẫu
      </Button>
      <Popover open={open} onClose={() => setOpen(false)} anchorRef={ref} className="w-[340px] p-2">
        <div className="flex items-center gap-1.5">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-ink-5" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo tên đơn mẫu..." aria-label="Tìm theo tên đơn mẫu" className={cn(boxInput, 'h-8 pl-8')} />
          </div>
          <Button
            size="icon-sm"
            variant="ghost"
            className="h-8 w-8 shrink-0"
            title="Quản lý đơn mẫu"
            aria-label="Quản lý đơn mẫu"
            onClick={() => {
              setOpen(false)
              setManageOpen(true)
            }}
          >
            <Settings2 className="h-4 w-4" />
          </Button>
        </div>
        {list.length === 0 ? (
          <div className="flex flex-col items-center gap-1 py-5 text-center">
            <p className="text-[13px] font-medium text-ink-2">Hiện không có đơn mẫu nào</p>
            <p className="text-xs text-ink-4">Lưu đơn đang kê ở “Thao tác khác” để tạo mới.</p>
          </div>
        ) : (
          <ul className="mt-1 max-h-64 overflow-auto">
            {list.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => {
                    onPick(t)
                    setOpen(false)
                  }}
                  className="w-full rounded-md px-2.5 py-2 text-left hover:bg-subtle"
                >
                  <span className="block text-[13px] font-medium text-ink">{t.name}</span>
                  <span className="block truncate text-xs text-ink-4">
                    {t.items.length} thuốc · {t.items.map((i) => i.name).join(', ')}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Popover>
      {/* Gắn lại mỗi lần mở: không còn ô tìm / ô đổi tên dở của lần trước */}
      {manageOpen && <TemplateManagerModal open onClose={() => setManageOpen(false)} />}
    </>
  )
}

function SaveTemplateModal({ draft, onClose }: { draft: ExamDraft; onClose: () => void }) {
  const { savePrescriptionTemplate } = useClinicActions()
  const templates = useClinicState().prescriptionTemplates ?? []
  const toast = useToast()
  const [name, setName] = useState(() => draft.diagnoses[0]?.name ?? '')
  // Báo ngay khi trùng tên đơn mẫu đã có (cùng quy tắc với đổi tên)
  const error = name.trim() ? templateNameError(templates, name) : null
  const save = () => {
    if (!name.trim() || error) return
    const saved = savePrescriptionTemplate({
      name,
      advice: draft.advice.trim(),
      items: draft.prescription.map(({ id: _id, ...rest }) => rest),
    })
    if (!saved) return
    toast({ title: `Đã lưu đơn mẫu "${saved.name}"`, tone: 'success' })
    onClose()
  }
  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title="Lưu thành đơn mẫu"
      description={`${draft.prescription.length} thuốc và lời dặn hiện tại sẽ được lưu.`}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button onClick={save} disabled={!name.trim() || !!error}>
            Lưu đơn mẫu
          </Button>
        </>
      }
    >
      <label className="block">
        <span className="mb-1 block text-[13px] font-medium text-ink">Tên đơn mẫu</span>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && save()}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'tpl-name-err' : undefined}
          className={cn(boxInput, 'h-9', error && '!border-danger')}
        />
        {error && (
          <span id="tpl-name-err" className="mt-1 block text-xs text-danger-ink">
            {error}
          </span>
        )}
      </label>
    </Modal>
  )
}
