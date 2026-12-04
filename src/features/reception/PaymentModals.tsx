import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Checkbox, TextArea } from '@/components/ui/Field'
import { Select } from '@/components/ui/Select'
import { useToast } from '@/components/ui/Toast'
import { paidAmount, useClinicActions, useClinicState } from '@/store/ClinicStore'
import { defaultRefundMethod, performedPaidOrders } from '@/store/billing'
import { PAYMENT_METHOD_LABEL, toOptions } from '@/store/catalog'
import { formatMoney } from '@/lib/format'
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
  // Đã thu và đã làm CLS: mặc định không hoàn (tích hoàn là hoàn cả tiền dịch vụ đã làm)
  const [refund, setRefund] = useState(() => !(visit && performedPaidOrders(visit).length))
  // Hoàn theo cách khách đã trả (ví / chuyển khoản…), vẫn đổi được
  const [method, setMethod] = useState<PaymentMethod>(() => (visit ? defaultRefundMethod(visit) : 'cash'))
  const [touched, setTouched] = useState(false)
  if (!visit || !patient) return null
  const paid = paidAmount(visit)
  const performed = performedPaidOrders(visit)
  const performedTotal = performed.reduce((s, o) => s + o.unitPrice * o.quantity, 0)

  const confirm = () => {
    setTouched(true)
    if (!reason.trim()) return
    if (!cancelVisit(visit.id, reason.trim(), refund, method)) {
      toast({ title: 'Không huỷ được lượt khám', description: 'Lượt đang khám, đã khám xong hoặc đã huỷ trước đó.', tone: 'warning' })
      return onClose()
    }
    toast({
      title: 'Đã huỷ lượt khám',
      description: `${patient.fullName} · ${visit.code}${refund && paid > 0 ? ` · hoàn ${formatMoney(paid)}` : ''}`,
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
      description={`${patient.fullName} · ${visit.code} · ${visit.time}`}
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
      {paid > 0 && (
        <div className="mt-4 space-y-3 rounded-[12px] border border-line bg-canvas p-3">
          {performed.length > 0 && (
            <p role="note" className="flex items-start gap-1.5 text-[12.5px] text-warn-strong">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>
                Đã làm: {performed.map((o) => o.name).join(', ')} — {formatMoney(performedTotal)}. Tích hoàn tiền là hoàn cả phần này.
              </span>
            </p>
          )}
          <Checkbox checked={refund} onChange={setRefund} label={`Hoàn tiền ${formatMoney(paid)} cho người bệnh`} description="Trạng thái thanh toán sẽ chuyển sang “Đã hoàn tiền”" />
          {refund && <Select label="Hình thức hoàn" value={method} options={toOptions(PAYMENT_METHOD_LABEL)} onChange={setMethod} triggerClassName="bg-surface" />}
        </div>
      )}
    </Modal>
  )
}
