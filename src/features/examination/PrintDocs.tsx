import type { ReactNode } from 'react'
import { Printer } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { CLINIC, doctorLabel, GENDER_LABEL, RELATION_LABEL } from '@/store/catalog'
import { formatDiagnosis } from '@/store/icd10'
import { ageLabel, formatDateVN, isUnder72Months } from '@/lib/date'
import { formatDecimal, formatPhone } from '@/lib/format'
import { rxLinkState } from '@/store/rxLink'
import { isVoidOrder } from '@/store/billing'
import { rxIngredientNote, rxNote, rxQuantity, rxUsageLine, type ExamDraft } from './examDraft'
import type { Patient, Visit } from '@/store/types'

/** Xem trước bản in. Nút "In" gọi hộp thoại in của trình duyệt (chỉ in vùng .print-area). */
export function PrintPreviewModal({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={title}
      bodyClassName="bg-subtle"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Đóng
          </Button>
          <Button leftIcon={<Printer className="h-4 w-4" />} onClick={() => window.print()}>
            In
          </Button>
        </>
      }
    >
      <div className="print-area mx-auto max-w-[720px] bg-surface px-10 py-8 font-doc text-[13.5px] leading-6 text-black shadow-sm">{children}</div>
    </Modal>
  )
}

function DocHeader({ title, codeLabel, code, sub }: { title: string; codeLabel: string; code: string; sub?: ReactNode }) {
  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-bold uppercase">{CLINIC.name}</p>
          <p className="text-[12.5px]">{CLINIC.address}</p>
          <p className="text-[12.5px]">Điện thoại: {CLINIC.hotline}</p>
        </div>
        <div className="text-right text-[12.5px]">
          <p>
            {codeLabel}: <b>{code}</b>
          </p>
          {sub}
        </div>
      </div>
      <h1 className="my-5 text-center text-xl font-bold uppercase">{title}</h1>
    </>
  )
}

/**
 * Tuổi tính theo ngày khám (in lại đơn cũ vẫn đúng tuổi lúc khám).
 * `rx` (đơn thuốc): thêm các mục TT 26/2025/TT-BYT Điều 6 — số định danh / CCCD (nếu có); trẻ dưới 72 tháng ghi số tháng tuổi
 * và họ tên bố / mẹ / người giám hộ (thiếu thì in "—" để bác sĩ thấy mà bổ sung).
 */
function PatientBlock({ patient, draft, date, rx }: { patient: Patient; draft: ExamDraft; date: string; rx?: boolean }) {
  const v = draft.vitals
  const child = rx && isUnder72Months(patient.dob, date)
  const guardian = patient.relative?.fullName || patient.guardianName
  const relation = patient.relative?.relation ?? patient.guardianRelation
  return (
    <div className="grid grid-cols-3 gap-x-4 text-[13px]">
      <p className="col-span-2">
        Họ và tên: <b className="uppercase">{patient.fullName}</b>
      </p>
      <p>Giới tính: {GENDER_LABEL[patient.gender]}</p>
      <p className="col-span-2">
        Ngày sinh: {formatDateVN(patient.dob)} ({ageLabel(patient.dob, date, child ? 72 : 24)})
      </p>
      <p>Cân nặng: {v.weightKg ? `${formatDecimal(v.weightKg)} kg` : '—'}</p>
      <p className="col-span-2">Điện thoại: {formatPhone(patient.phone)}</p>
      <p>Nhiệt độ: {v.temperatureC ? `${formatDecimal(v.temperatureC)} °C` : '—'}</p>
      {rx && patient.cccd && <p className="col-span-3">Số định danh / CCCD: {patient.cccd}</p>}
      <p className="col-span-3">Địa chỉ: {patient.address || '—'}</p>
      {child ? (
        <p className="col-span-3">
          Họ tên bố / mẹ / người giám hộ: {guardian || '—'}
          {guardian && relation && relation !== 'other' ? ` (${RELATION_LABEL[relation]})` : ''}
        </p>
      ) : (
        guardian && <p className="col-span-3">Người giám hộ: {guardian}</p>
      )}
    </div>
  )
}

function Signature({ visit, label }: { visit: Visit; label: string }) {
  return (
    <div className="mt-6 flex justify-end">
      <div className="w-64 text-center">
        <p className="italic">Ngày {formatDateVN(visit.date)}</p>
        <p className="font-bold">{label}</p>
        <p className="mt-14 font-bold">{doctorLabel(visit.doctorId)}</p>
      </div>
    </div>
  )
}

export function PrescriptionDoc({ visit, patient, draft }: { visit: Visit; patient: Patient; draft: ExamDraft }) {
  // Mã đơn thuốc quốc gia chỉ in khi đơn đang in đúng là đơn đã liên thông (sửa sau đó thì phải liên thông lại)
  const link = visit.exam?.prescriptionLink
  const linked = rxLinkState({ prescription: draft.prescription, prescriptionLink: link }) === 'linked'
  return (
    <>
      <DocHeader
        title="Đơn thuốc"
        codeLabel="Mã đơn thuốc"
        code={visit.code}
        sub={
          linked &&
          link && (
            <p>
              Mã đơn thuốc quốc gia (mô phỏng): <b>{link.code}</b>
            </p>
          )
        }
      />
      <PatientBlock patient={patient} draft={draft} date={visit.date} rx />
      <p className="mt-1 text-[13px]">
        Chẩn đoán: <b>{draft.diagnoses.length ? draft.diagnoses.map(formatDiagnosis).join('; ') : '—'}</b>
      </p>
      <table className="mt-4 w-full text-[13px]">
        <thead>
          <tr className="border-b border-black">
            <th className="w-10 py-1 text-left">STT</th>
            <th className="py-1 text-left">Tên thuốc – Cách dùng</th>
            <th className="w-24 py-1 text-right">SL</th>
          </tr>
        </thead>
        <tbody>
          {draft.prescription.map((it, i) => (
            <tr key={it.id} className="align-top">
              <td className="py-1.5">{i + 1}</td>
              <td className="py-1.5">
                <b>{it.name}</b>
                {rxIngredientNote(it) && <span className="text-[12px]"> ({rxIngredientNote(it)})</span>}
                <br />
                {rxUsageLine(it)}
                {rxNote(it) && (
                  <>
                    <br />
                    <i>Ghi chú: {rxNote(it)}</i>
                  </>
                )}
              </td>
              <td className="py-1.5 text-right">
                {rxQuantity(it.quantity)} {it.quantityUnit}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3">Lời dặn: {draft.advice || '—'}</p>
      {draft.followUpEnabled && <p>Ngày tái khám: {formatDateVN(draft.followUpDate)}</p>}
      <Signature visit={visit} label="Bác sĩ" />
      <div className="mt-4 border-t border-dashed border-black pt-2 text-[12px] italic">
        <p>Đơn thuốc chỉ dùng trong lượt khám này, người bệnh không tự ý mua dùng thêm.</p>
        <p>Đơn có giá trị mua, lĩnh thuốc trong 05 ngày kể từ ngày kê đơn. Khi tái khám mang theo đơn này.</p>
      </div>
    </>
  )
}

/**
 * Phiếu chỉ định: chỉ in dịch vụ còn làm (chỉ định đã huỷ / NB không đến không in — nơi thực hiện không làm, không tính tiền).
 * Chưa có chẩn đoán (chỉ định CLS trước khi kết luận) thì in lý do khám để nơi thực hiện biết bối cảnh.
 */
export function OrderSheetDoc({ visit, patient, draft }: { visit: Visit; patient: Patient; draft: ExamDraft }) {
  const orders = draft.orders.filter((o) => !isVoidOrder(o))
  const reason = draft.reason?.trim()
  return (
    <>
      <DocHeader title="Phiếu chỉ định" codeLabel="Mã chỉ định" code={visit.code} />
      <PatientBlock patient={patient} draft={draft} date={visit.date} />
      <p className="mt-1 text-[13px]">Chẩn đoán: {draft.diagnoses.length ? draft.diagnoses.map(formatDiagnosis).join('; ') : '—'}</p>
      {!draft.diagnoses.length && reason && <p className="text-[13px]">Lý do khám: {reason}</p>}
      <table className="mt-4 w-full text-[13px]">
        <thead>
          <tr className="border-b border-black">
            <th className="w-10 py-1 text-left">STT</th>
            <th className="py-1 text-left">Dịch vụ</th>
            <th className="w-16 py-1 text-right">SL</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o, i) => (
            <tr key={o.id} className="align-top">
              <td className="py-1.5">{i + 1}</td>
              <td className="py-1.5">
                <b>{o.name}</b>
                <br />
                <span className="text-[12px]">Nơi thực hiện: {o.providerName}</span>
                {o.instruction && (
                  <>
                    <br />
                    <i className="text-[12px]">Hướng dẫn: {o.instruction}</i>
                  </>
                )}
              </td>
              <td className="py-1.5 text-right">{String(o.quantity).padStart(2, '0')}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {draft.labNote && <p className="mt-3">Ghi chú cho phòng lab: {draft.labNote}</p>}
      <Signature visit={visit} label="Bác sĩ chỉ định" />
    </>
  )
}
