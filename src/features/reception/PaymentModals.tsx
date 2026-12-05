import { useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Checkbox, TextArea } from '@/components/ui/Field'
import { Select } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import { paidAmount, useClinicActions, useClinicState } from '@/store/ClinicStore'
import { defaultRefundMethod, lineKey, refundableLines, type RefundLine } from '@/store/billing'
import { PAYMENT_METHOD_LABEL, toOptions } from '@/store/catalog'
import { formatMoney } from '@/lib/format'
import { formatDateVN } from '@/lib/date'
import { cn } from '@/lib/cn'
import type { PaymentMethod } from '@/store/types'

function useVisitWithPatient(visitId: string | null) {
  const { visits, patients } = useClinicState()
  const visit = visits.find((v) => v.id === visitId) ?? null
  const patient = visit ? (patients.find((p) => p.id === visit.patientId) ?? null) : null
  return { visit, patient }
}

/** Thu tiền: dùng modal thu theo dòng dịch vụ (features/billing) */
export { CheckoutModal as PaymentModal } from '../billing/CheckoutModal'

/* ------------------------------------------------------------------ */
/* Huỷ lượt khám                                                       */
/* ------------------------------------------------------------------ */

const CANCEL_REASONS = ['Người nhà báo bận', 'Bé đã hết triệu chứng', 'Đổi sang ngày khác', 'Đăng ký nhầm', 'Chờ quá lâu']

export function CancelVisitModal({ visitId, onClose }: { visitId: string | null; onClose: () => void }) {
  if (!visitId) return null
  return <CancelForm key={visitId} visitId={visitId} onClose={onClose} />
}

function CancelForm({ visitId, onClose }: { visitId: string; onClose: () => void }) {
  const { visit, patient } = useVisitWithPatient(visitId)
  const { cancelVisit } = useClinicActions()
  const toast = useToast()
  const [reason, setReason] = useState('')
  // Mặc định hoàn các dòng chưa làm (công khám khi bé chưa được khám, CLS chưa làm); dòng đã làm để người thu tự quyết
  const [selected, setSelected] = useState<string[]>(() => (visit ? defaultRefundKeys(refundableLines(visit)) : []))
  // Hoàn theo cách khách đã trả (ví / chuyển khoản…), vẫn đổi được
  const [method, setMethod] = useState<PaymentMethod>(() => (visit ? defaultRefundMethod(visit) : 'cash'))
  const [touched, setTouched] = useState(false)
  if (!visit || !patient) return null
  const paid = paidAmount(visit)
  const lines = refundableLines(visit)
  const amount = selectedTotal(lines, selected)

  const confirm = () => {
    setTouched(true)
    if (!reason.trim()) return
    if (!cancelVisit(visit.id, reason.trim(), selected, method)) {
      toast({ title: 'Không huỷ được lượt khám', description: 'Lượt đang khám, đã khám xong hoặc đã huỷ trước đó.', tone: 'warning' })
      return onClose()
    }
    toast({
      title: 'Đã huỷ lượt khám',
      description: `${patient.fullName} · ${visit.code}${amount > 0 ? ` · hoàn ${formatMoney(amount)}` : ''}`,
      tone: 'warning',
    })
    onClose()
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title="Huỷ lượt khám"
      // Có ngày khám: huỷ lịch hẹn ngày khác (Lịch hẹn, Lễ tân nhiều ngày) phải thấy đúng lịch nào đang huỷ
      description={`${patient.fullName} · ${visit.code} · ${visit.time} ${formatDateVN(visit.date)}`}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Quay lại
          </Button>
          <Button variant="danger" onClick={confirm}>
            Xác nhận huỷ
          </Button>
        </>
      }
    >
      <p className="mb-2 text-[12.5px] font-medium text-ink-2">Lý do huỷ</p>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {CANCEL_REASONS.map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setReason(r)}
            className={cn('rounded-full border px-2.5 py-1 text-[12px] font-medium transition', reason === r ? 'border-accent-line bg-accent-soft text-accent-ink' : 'border-line-strong text-ink-2 hover:bg-subtle')}
          >
            {r}
          </button>
        ))}
      </div>
      <TextArea
        label="Chi tiết"
        required
        rows={3}
        placeholder="Nhập hoặc chọn lý do ở trên"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        error={touched && !reason.trim() ? 'Vui lòng nhập lý do huỷ' : undefined}
      />
      {paid > 0 && lines.length > 0 && (
        <div className="mt-4 space-y-3 rounded-[12px] border border-line bg-canvas p-3">
          <RefundLinesPicker lines={lines} selected={selected} onChange={setSelected} />
          {amount > 0 && <Select label="Hình thức hoàn" value={method} options={toOptions(PAYMENT_METHOD_LABEL)} onChange={setMethod} triggerClassName="bg-surface" />}
          {amount < paid && (
            <p className="text-[12px] text-ink-3">
              Giữ lại {formatMoney(paid - amount)}. Người nhà xin lại sau thì hoàn ở ngăn chi tiết lượt (nút Hoàn tiền).
            </p>
          )}
        </div>
      )}
    </Modal>
  )
}

/* ------------------------------------------------------------------ */
/* Hoàn tiền (lượt đã huỷ còn giữ tiền)                                */
/* ------------------------------------------------------------------ */

export function RefundVisitModal({ visitId, onClose }: { visitId: string | null; onClose: () => void }) {
  if (!visitId) return null
  return <RefundForm key={visitId} visitId={visitId} onClose={onClose} />
}

function RefundForm({ visitId, onClose }: { visitId: string; onClose: () => void }) {
  const { visit, patient } = useVisitWithPatient(visitId)
  const { refundVisit } = useClinicActions()
  const toast = useToast()
  // Người thu đã chủ động bấm "Hoàn tiền · số còn giữ": mặc định chọn mọi khoản, bỏ tích khoản không hoàn
  const [selected, setSelected] = useState<string[]>(() => (visit ? refundableLines(visit).map((r) => lineKey(r.line)) : []))
  const [method, setMethod] = useState<PaymentMethod>(() => (visit ? defaultRefundMethod(visit) : 'cash'))
  if (!visit || !patient) return null
  const lines = refundableLines(visit)
  const amount = selectedTotal(lines, selected)

  const confirm = () => {
    if (!refundVisit(visit.id, selected, method)) {
      toast({ title: 'Không hoàn được tiền', description: 'Lượt khám vừa được cập nhật ở nơi khác. Mở lại để kiểm tra.', tone: 'warning' })
      return onClose()
    }
    toast({ title: 'Đã hoàn tiền', description: `${patient.fullName} · ${visit.code} · ${formatMoney(amount)} · ${PAYMENT_METHOD_LABEL[method]}`, tone: 'success' })
    onClose()
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title="Hoàn tiền"
      description={`${patient.fullName} · ${visit.code} · Đã huỷ${visit.cancelReason ? ` (${visit.cancelReason})` : ''}`}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Quay lại
          </Button>
          <Button onClick={confirm} disabled={amount <= 0}>
            Hoàn {formatMoney(amount)}
          </Button>
        </>
      }
    >
      {lines.length === 0 ? (
        <p className="text-[13px] text-ink-3">Lượt này không còn khoản nào để hoàn.</p>
      ) : (
        <div className="space-y-3">
          <RefundLinesPicker lines={lines} selected={selected} onChange={setSelected} />
          <Select label="Hình thức hoàn" value={method} options={toOptions(PAYMENT_METHOD_LABEL)} onChange={setMethod} />
        </div>
      )}
    </Modal>
  )
}

const defaultRefundKeys = (lines: RefundLine[]) => lines.filter((r) => !r.performed).map((r) => lineKey(r.line))
const selectedTotal = (lines: RefundLine[], keys: readonly string[]) => lines.filter((r) => keys.includes(lineKey(r.line))).reduce((s, r) => s + r.value, 0)

/** Các khoản đã thu còn hoàn được: mỗi dòng một ô tích, ghi số đã thu thực (sau giảm giá); dòng đã làm ghi rõ */
function RefundLinesPicker({ lines, selected, onChange }: { lines: RefundLine[]; selected: string[]; onChange: (keys: string[]) => void }) {
  const all = lines.map((r) => lineKey(r.line))
  const allOn = all.every((k) => selected.includes(k))
  const total = selectedTotal(lines, selected)
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <p className="text-[12.5px] font-medium text-ink-2">Khoản hoàn cho người bệnh</p>
        {lines.length > 1 && (
          <button type="button" onClick={() => onChange(allOn ? [] : all)} className="text-[12px] font-medium text-brand-ink hover:underline">
            {allOn ? 'Bỏ chọn tất cả' : 'Chọn tất cả'}
          </button>
        )}
      </div>
      <ul className="space-y-2 rounded-[10px] border border-line bg-surface px-3 py-2.5">
        {lines.map((r) => {
          const k = lineKey(r.line)
          const on = selected.includes(k)
          return (
            <li key={k} className="flex items-start justify-between gap-3">
              <Checkbox
                checked={on}
                onChange={(c) => onChange(c ? [...selected, k] : selected.filter((x) => x !== k))}
                label={r.line.name}
                description={r.performed ? 'Đã làm' : undefined}
              />
              <span className="pt-0.5 text-[13px] font-medium text-ink tabular-nums">{formatMoney(r.value)}</span>
            </li>
          )
        })}
      </ul>
      <p className="mt-2 flex items-baseline justify-between text-[13px]">
        <span className="text-ink-2">Số tiền hoàn</span>
        <b className="text-aux-ink tabular-nums">{formatMoney(total)}</b>
      </p>
    </div>
  )
}
