import { useMemo, useState } from 'react'
import { MoreHorizontal, Pencil, PlusCircle, Search, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ConfirmDiscardModal } from '@/components/ui/ConfirmDiscardModal'
import { DropdownMenu, MenuItem } from '@/components/ui/DropdownMenu'
import { EmptyState } from '@/components/ui/EmptyState'
import { Checkbox, TextField } from '@/components/ui/Field'
import { Modal } from '@/components/ui/Modal'
import { Select } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import { useClinicActions, useClinicState } from '@/store/ClinicStore'
import { PARACLINICAL_PROVIDERS, PARACLINICAL_SERVICES, providerById } from '@/store/paraclinicalCatalog'
import { addDays, todayISO } from '@/lib/date'
import { formatNumber, normalizeText } from '@/lib/format'
import { cn } from '@/lib/cn'
import type { ParaclinicalCombo, ParaclinicalServiceItem } from '@/store/types'

const th = 'px-3 py-2.5 text-left font-semibold whitespace-nowrap'
const td = 'px-3 py-2.5'

/**
 * Cận lâm sàng › Thiết lập › Phân loại: nhóm dịch vụ của lab nội bộ theo phân loại (Huyết học, Sinh hoá, Siêu âm…),
 * số dịch vụ, khoảng giá và số lượt chỉ định 30 ngày qua. Phân loại đặt ở từng dịch vụ (tab Danh mục CLS).
 */
export function ClsClassesTab({ classes, onOpenClass }: { classes: string[]; onOpenClass: (c: string) => void }) {
  const { clsServices, visits } = useClinicState()
  const list = useMemo(() => clsServices ?? [], [clsServices])
  const since = addDays(todayISO(), -30)
  const orderCount = useMemo(() => {
    const m = new Map<string, number>()
    for (const v of visits) {
      if (v.date < since) continue
      for (const o of v.paraclinicalOrders ?? []) if (o.sentAt && o.performStatus !== 'cancelled') m.set(o.serviceId, (m.get(o.serviceId) ?? 0) + o.quantity)
    }
    return m
  }, [visits, since])
  // "Khác" chỉ hiện khi có dịch vụ chưa phân loại
  const names = [...new Set([...classes, ...list.map((s) => s.classification || 'Khác')])].filter((n) => n !== 'Khác' || list.some((s) => (s.classification || 'Khác') === 'Khác'))
  const rows = names.map((name) => {
    const items = list.filter((s) => (s.classification || 'Khác') === name)
    const prices = items.map((s) => s.price)
    return {
      name,
      items,
      kinds: [...new Set(items.map((s) => (s.category === 'imaging' ? 'Chẩn đoán hình ảnh' : 'Xét nghiệm')))].join(', '),
      active: items.filter((s) => !s.paused).length,
      paused: items.filter((s) => s.paused).length,
      min: prices.length ? Math.min(...prices) : 0,
      max: prices.length ? Math.max(...prices) : 0,
      orders: items.reduce((s, x) => s + (orderCount.get(x.id) ?? 0), 0),
    }
  })

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[16px] border border-line bg-surface">
      <div className="thin-scroll min-h-0 flex-1 overflow-auto">
        <table className="w-full min-w-[900px] text-[13px]">
          <thead className="sticky top-0 z-10 border-b border-line bg-subtle text-[12.5px] font-semibold text-ink-3">
            <tr>
              <th className={th}>STT</th>
              <th className={th}>Phân loại</th>
              <th className={th}>Loại CLS</th>
              <th className={cn(th, 'text-right')}>Số dịch vụ</th>
              <th className={th}>Dịch vụ tiêu biểu</th>
              <th className={cn(th, 'text-right')}>Khoảng giá</th>
              <th className={cn(th, 'text-right')}>Chỉ định 30 ngày</th>
              <th className={th} />
            </tr>
          </thead>
          <tbody className="divide-y divide-line-soft">
            {rows.map((r, i) => (
              <tr key={r.name} className="transition-colors hover:bg-brand-wash">
                <td className={cn(td, 'text-ink-3 tabular-nums')}>{i + 1}</td>
                <td className={cn(td, 'font-semibold text-ink')}>{r.name}</td>
                <td className={cn(td, 'text-ink-2')}>{r.kinds || '—'}</td>
                <td className={cn(td, 'text-right tabular-nums')}>
                  {r.active}
                  {r.paused > 0 && <span className="ml-1 text-[11.5px] text-ink-4">(+{r.paused} tạm ngưng)</span>}
                </td>
                <td className={cn(td, 'max-w-[320px] truncate text-ink-2')} title={r.items.map((s) => s.name).join(', ')}>
                  {r.items.length ? r.items.slice(0, 3).map((s) => s.name).join(', ') + (r.items.length > 3 ? '…' : '') : <span className="text-ink-4">Chưa có dịch vụ</span>}
                </td>
                <td className={cn(td, 'text-right tabular-nums text-ink-2')}>{r.items.length ? (r.min === r.max ? formatNumber(r.min) : `${formatNumber(r.min)} – ${formatNumber(r.max)}`) : '—'}</td>
                <td className={cn(td, 'text-right font-medium tabular-nums text-ink')}>{formatNumber(r.orders)}</td>
                <td className={cn(td, 'text-right')}>
                  <Button size="sm" variant="ghost" disabled={!r.items.length} onClick={() => onOpenClass(r.name)}>
                    Xem dịch vụ
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-line px-4 py-2.5 text-[12px] text-ink-3">Đổi phân loại của một dịch vụ ở tab Danh mục CLS › Chỉnh sửa.</p>
    </div>
  )
}

/** Cận lâm sàng › Thiết lập › Combo: nhóm dịch vụ hay chỉ định cùng nhau, chọn một lần ở cửa sổ chỉ định CLS */
export function ClsCombosTab() {
  const { paraclinicalCombos } = useClinicState()
  const { setParaclinicalCombos } = useClinicActions()
  const toast = useToast()
  const [provider, setProvider] = useState('all')
  const [q, setQ] = useState('')
  const [edit, setEdit] = useState<{ combo: ParaclinicalCombo; isNew: boolean } | null>(null)
  const [del, setDel] = useState<ParaclinicalCombo | null>(null)
  const serviceOf = (id: string) => PARACLINICAL_SERVICES.find((s) => s.id === id)
  const rows = paraclinicalCombos.filter((c) => (provider === 'all' || c.providerId === provider) && (!q || normalizeText(c.name).includes(normalizeText(q))))
  const total = (c: ParaclinicalCombo) => c.items.reduce((s, it) => s + (serviceOf(it.serviceId)?.price ?? 0) * it.quantity, 0)

  return (
    <>
      <div className="flex flex-wrap items-end gap-2">
        <div className="relative w-[240px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-4" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm theo tên combo"
            aria-label="Tìm theo tên combo"
            className="h-9 w-full rounded-[10px] border border-line-strong bg-surface pr-3 pl-9 text-[13.5px] text-ink outline-none transition placeholder:text-ink-4 hover:border-ink-5 focus:border-brand focus:ring-2 focus:ring-brand/15"
          />
        </div>
        <Select label="Nơi thực hiện" value={provider} options={[{ value: 'all', label: 'Tất cả' }, ...PARACLINICAL_PROVIDERS.map((p) => ({ value: p.id, label: p.name }))]} onChange={setProvider} className="w-[280px]" />
        <Button
          size="sm"
          className="ml-auto h-9 px-4"
          leftIcon={<PlusCircle className="h-4 w-4" />}
          onClick={() => setEdit({ combo: { id: `combo_${Date.now().toString(36)}`, name: '', providerId: provider === 'all' ? 'lab_internal' : provider, items: [] }, isNew: true })}
        >
          Thêm combo
        </Button>
      </div>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[16px] border border-line bg-surface">
        <div className="thin-scroll min-h-0 flex-1 overflow-auto">
          <table className="w-full min-w-[900px] text-[13px]">
            <thead className="sticky top-0 z-10 border-b border-line bg-subtle text-[12.5px] font-semibold text-ink-3">
              <tr>
                <th className={th}>STT</th>
                <th className={th}>Tên combo</th>
                <th className={th}>Nơi thực hiện</th>
                <th className={th}>Dịch vụ trong combo</th>
                <th className={cn(th, 'text-right')}>Tổng giá</th>
                <th className={th} />
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6}>
                    <EmptyState description="Tạo combo cho nhóm dịch vụ hay chỉ định cùng nhau (vd. Công thức máu + CRP khi trẻ sốt)." />
                  </td>
                </tr>
              )}
              {rows.map((c, i) => (
                <tr key={c.id} className="align-top transition-colors hover:bg-brand-wash">
                  <td className={cn(td, 'text-ink-3 tabular-nums')}>{i + 1}</td>
                  <td className={cn(td, 'font-semibold text-ink')}>{c.name}</td>
                  <td className={cn(td, 'text-ink-2')}>{providerById(c.providerId)?.name ?? '—'}</td>
                  <td className={td}>
                    <div className="flex flex-wrap gap-1.5">
                      {c.items.map((it) => (
                        <span key={it.serviceId} className="rounded-full bg-subtle px-2 py-0.5 text-[12px] text-ink-2">
                          {serviceOf(it.serviceId)?.name ?? 'Dịch vụ đã xoá'}
                          {it.quantity > 1 && ` × ${it.quantity}`}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className={cn(td, 'text-right font-medium tabular-nums text-ink')}>{formatNumber(total(c))}</td>
                  <td className={cn(td, 'text-right')}>
                    <DropdownMenu
                      align="end"
                      renderTrigger={({ ref, toggle }) => (
                        <button ref={ref} type="button" onClick={toggle} className="rounded-[8px] p-1.5 text-ink-2 hover:bg-subtle" aria-label={`Hành động với ${c.name}`}>
                          <MoreHorizontal className="h-4 w-4" />
                        </button>
                      )}
                    >
                      <MenuItem icon={<Pencil className="h-3.5 w-3.5" />} onSelect={() => setEdit({ combo: c, isNew: false })}>
                        Chỉnh sửa
                      </MenuItem>
                      <MenuItem icon={<Trash2 className="h-3.5 w-3.5" />} danger onSelect={() => setDel(c)}>
                        Xoá
                      </MenuItem>
                    </DropdownMenu>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="border-t border-line px-4 py-2.5 text-[12px] text-ink-3">Combo hiện ở cửa sổ chỉ định cận lâm sàng (Lễ tân, Khám bệnh) khi chọn đúng nơi thực hiện.</p>
      </div>

      {edit && (
        <ComboModal
          value={edit.combo}
          isNew={edit.isNew}
          onClose={() => setEdit(null)}
          onSave={(c) => {
            const clash = paraclinicalCombos.some((x) => x.id !== c.id && x.providerId === c.providerId && normalizeText(x.name) === normalizeText(c.name))
            if (clash) return toast({ title: 'Nơi thực hiện này đã có combo cùng tên', tone: 'warning' })
            setParaclinicalCombos(edit.isNew ? [c, ...paraclinicalCombos] : paraclinicalCombos.map((x) => (x.id === c.id ? c : x)))
            toast({ title: edit.isNew ? 'Đã thêm combo' : 'Đã lưu combo', tone: 'success' })
            setEdit(null)
          }}
        />
      )}
      <ConfirmDiscardModal
        open={!!del}
        danger
        title="Bạn có chắc muốn xoá?"
        description={del ? `Xoá combo "${del.name}". Các chỉ định đã tạo từ combo không bị ảnh hưởng.` : ''}
        cancelLabel="Huỷ"
        confirmLabel="Xác nhận"
        onCancel={() => setDel(null)}
        onConfirm={() => {
          if (del) setParaclinicalCombos(paraclinicalCombos.filter((x) => x.id !== del.id))
          if (del) toast({ title: 'Đã xoá combo', tone: 'success' })
          setDel(null)
        }}
      />
    </>
  )
}

function ComboModal({ value, isNew, onClose, onSave }: { value: ParaclinicalCombo; isNew: boolean; onClose: () => void; onSave: (c: ParaclinicalCombo) => void }) {
  const [c, setC] = useState(value)
  const [touched, setTouched] = useState(false)
  const [q, setQ] = useState('')
  const services: ParaclinicalServiceItem[] = PARACLINICAL_SERVICES.filter((s) => s.providerId === c.providerId && (!q || normalizeText(s.name).includes(normalizeText(q))))
  const picked = new Set(c.items.map((i) => i.serviceId))
  const toggle = (id: string, on: boolean) => setC({ ...c, items: on ? [...c.items, { serviceId: id, quantity: 1 }] : c.items.filter((i) => i.serviceId !== id) })
  const total = c.items.reduce((s, it) => s + (PARACLINICAL_SERVICES.find((x) => x.id === it.serviceId)?.price ?? 0) * it.quantity, 0)
  const nameErr = touched && !c.name.trim() ? 'Nhập tên combo' : undefined
  const itemsErr = touched && c.items.length < 2 ? 'Chọn ít nhất 2 dịch vụ' : undefined
  const submit = () => {
    setTouched(true)
    if (!c.name.trim() || c.items.length < 2) return
    onSave({ ...c, name: c.name.trim() })
  }
  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={isNew ? 'Thêm combo cận lâm sàng' : 'Chỉnh sửa combo'}
      onSubmit={submit}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Huỷ
          </Button>
          <Button type="submit">{isNew ? 'Thêm combo' : 'Lưu'}</Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <TextField label="Tên combo" required value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} error={nameErr} placeholder="VD: Sốt cấp (CTM + CRP)" />
        <Select
          label="Nơi thực hiện"
          value={c.providerId}
          options={PARACLINICAL_PROVIDERS.map((p) => ({ value: p.id, label: p.name }))}
          onChange={(providerId) => setC({ ...c, providerId, items: providerId === c.providerId ? c.items : [] })}
        />
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <p className="text-[13px] font-semibold text-ink">
          Dịch vụ <span className="font-normal text-ink-3">· đã chọn {c.items.length} · tổng {formatNumber(total)}đ</span>
        </p>
        <div className="relative w-[220px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-4" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm dịch vụ" aria-label="Tìm dịch vụ" className="h-8 w-full rounded-[10px] border border-line-strong bg-surface pr-3 pl-9 text-[13px] text-ink outline-none placeholder:text-ink-4 focus:border-brand" />
        </div>
      </div>
      {itemsErr && <p className="mt-1 text-[12px] text-danger">{itemsErr}</p>}
      <div className="thin-scroll mt-2 max-h-[340px] divide-y divide-line-soft overflow-y-auto rounded-[12px] border border-line">
        {services.length === 0 && <p className="px-3 py-6 text-center text-[13px] text-ink-3">Nơi thực hiện này chưa có dịch vụ phù hợp</p>}
        {services.map((s) => (
          <div key={s.id} className="flex items-center justify-between gap-3 px-3 py-2">
            <Checkbox checked={picked.has(s.id)} onChange={(on) => toggle(s.id, on)} label={s.name} description={s.groupLabel} />
            <span className="shrink-0 text-[12.5px] font-medium tabular-nums text-ink-2">{formatNumber(s.price)}</span>
          </div>
        ))}
      </div>
    </Modal>
  )
}
