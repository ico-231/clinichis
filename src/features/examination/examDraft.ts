import { addDays, isUnder72Months } from '@/lib/date'
import { serviceById } from '@/store/catalog'
import { drugById } from '@/store/drugCatalog'
import { clsCharge, isVoidOrder } from '@/store/billing'
import type { PaymentRecord, Diagnosis, ExamRecord, ParaclinicalOrderItem, Patient, PrescriptionItem, VisitNote, Visit, VitalSigns } from '@/store/types'

/** Bản nháp màn khám – chỉ ghi vào store khi bấm Lưu / Hoàn thành */
export interface ExamDraft {
  date: string
  time: string
  serviceId: string
  reason: string
  note: string
  symptoms: string
  vitals: Required<VitalSigns>
  medicalHistory: string
  allergy: boolean
  allergyNote: string
  otherRisk: boolean
  otherRiskNote: string
  orders: ParaclinicalOrderItem[]
  labNote: string
  diagnoses: Diagnosis[]
  prescription: PrescriptionItem[]
  advice: string
  followUpEnabled: boolean
  followUpDays: number
  followUpDate: string
  notes: VisitNote[]
}

const emptyVitals = (): Required<VitalSigns> => ({
  heightCm: '',
  weightKg: '',
  temperatureC: '',
  bpSystolic: '',
  bpDiastolic: '',
  pulse: '',
  respiratoryRate: '',
  spo2: '',
  bmi: '',
})

/**
 * @param knownAllergies dị ứng ghi trong hồ sơ người bệnh – điền sẵn vào "Yếu tố rủi ro"
 * khi lượt khám chưa có bản ghi khám, để bác sĩ không bỏ sót khi kê đơn.
 */
export function draftFromVisit(visit: Visit, knownAllergies?: string): ExamDraft {
  const exam = visit.exam
  const prefillAllergy = !exam && !!knownAllergies?.trim()
  return {
    date: visit.date,
    time: visit.time,
    serviceId: visit.serviceId,
    reason: visit.reason ?? '',
    note: visit.note ?? '',
    symptoms: visit.symptoms ?? '',
    vitals: { ...emptyVitals(), ...(visit.vitals ?? {}) } as Required<VitalSigns>,
    medicalHistory: exam?.medicalHistory ?? '',
    allergy: exam?.allergy ?? prefillAllergy,
    allergyNote: exam?.allergyNote ?? (prefillAllergy ? knownAllergies!.trim() : ''),
    otherRisk: exam?.otherRisk ?? false,
    otherRiskNote: exam?.otherRiskNote ?? '',
    orders: visit.paraclinicalOrders ?? [],
    labNote: exam?.labNote ?? '',
    diagnoses: exam?.diagnoses ?? [],
    prescription: exam?.prescription ?? [],
    advice: exam?.advice ?? '',
    followUpEnabled: exam?.followUpEnabled ?? false,
    followUpDays: exam?.followUpDays ?? 3,
    followUpDate: exam?.followUpDate || addDays(visit.date, exam?.followUpDays ?? 3),
    notes: exam?.notes ?? [],
  }
}

/**
 * Ghi chú dị ứng dùng để cảnh báo khi kê đơn: gộp ô "Dị ứng" của phiếu khám với tiền sử dị ứng trong hồ sơ
 * (hồ sơ có thể được sửa trong lúc khám / sau lần lưu đầu nên phiếu khám không tự có).
 */
export function allergyTextFor(draft: Pick<ExamDraft, 'allergy' | 'allergyNote'>, patientAllergies?: string) {
  const parts = [draft.allergy ? draft.allergyNote.trim() : '', patientAllergies?.trim() ?? ''].filter(Boolean)
  const unique = parts.filter((p, i) => parts.findIndex((q) => q.toLocaleLowerCase('vi') === p.toLocaleLowerCase('vi')) === i)
  return unique.join('; ')
}

/** Phí công khám theo dịch vụ đang chọn */
export const consultationFeeOf = (serviceId: string) => serviceById(serviceId)?.price ?? 0

/**
 * Phí công khám của lượt: giữ giá đã chốt khi tiếp nhận nếu vẫn là dịch vụ cũ
 * (đổi bảng giá ở Hệ thống không làm thay đổi lượt đã tạo / đã thu), chỉ lấy giá mới khi đổi dịch vụ.
 */
export const visitConsultationFee = (serviceId: string, base: Pick<Visit, 'serviceId' | 'consultationFee'>) =>
  serviceId === base.serviceId && base.consultationFee != null ? base.consultationFee : consultationFeeOf(serviceId)

/**
 * Ghép danh sách chỉ định mới (từ hộp Thêm chỉ định) với chỉ định đang có: chỉ định cùng nơi làm + dịch vụ giữ id,
 * trạng thái gửi / thực hiện / kết quả cũ. Riêng chỉ định cũ đã huỷ / NB không đến mà được chọn lại thành chỉ định mới
 * (bé quay lại làm) thì là chỉ định mới, không mang trạng thái huỷ.
 */
export function mergeOrderStatus(prev: ParaclinicalOrderItem[], next: ParaclinicalOrderItem[]): ParaclinicalOrderItem[] {
  const byKey = new Map(prev.map((o) => [`${o.providerId}:${o.serviceId}`, o]))
  return next.map((o) => {
    const old = byKey.get(`${o.providerId}:${o.serviceId}`)
    if (!old || (o.id !== old.id && isVoidOrder(old))) return o
    return { ...o, id: old.id, sentAt: old.sentAt, resultStatus: old.resultStatus, performStatus: old.performStatus, result: old.result }
  })
}

export const clsTotalOf = (orders: ParaclinicalOrderItem[], payments: PaymentRecord[] = []) => clsCharge(orders, payments)

/** Chuyển bản nháp thành patch cho Visit (store.saveExam tự tính lại phí) */
export function draftToVisitPatch(draft: ExamDraft, base: Visit): Partial<Visit> {
  const exam: ExamRecord = {
    medicalHistory: draft.medicalHistory.trim(),
    allergy: draft.allergy,
    allergyNote: draft.allergyNote.trim(),
    otherRisk: draft.otherRisk,
    otherRiskNote: draft.otherRiskNote.trim(),
    labNote: draft.labNote.trim(),
    diagnoses: draft.diagnoses,
    prescription: draft.prescription,
    advice: draft.advice.trim(),
    prescriptionSentAt: base.exam?.prescriptionSentAt,
    // Giữ lần liên thông; đơn sửa sau đó thì rxLinkState báo "đã sửa", không tự xoá
    prescriptionLink: base.exam?.prescriptionLink,
    followUpEnabled: draft.followUpEnabled,
    followUpDays: draft.followUpDays,
    followUpDate: draft.followUpEnabled ? draft.followUpDate : '',
    notes: draft.notes,
  }
  const vitals = Object.fromEntries(Object.entries(draft.vitals).filter(([, v]) => v !== '')) as VitalSigns
  return {
    date: draft.date,
    time: draft.time,
    serviceId: draft.serviceId,
    consultationFee: visitConsultationFee(draft.serviceId, base),
    reason: draft.reason.trim(),
    note: draft.note.trim(),
    symptoms: draft.symptoms.trim(),
    vitals,
    paraclinicalOrders: draft.orders,
    exam,
  }
}

/** So sánh bản nháp để biết có thay đổi chưa lưu */
/**
 * Bản chụp để biết phiếu khám "chưa lưu". Bỏ kết quả CLS (ảnh, tệp base64 có thể vài MB): bác sĩ không sửa kết quả
 * ở màn khám, lưu luôn lấy kết quả mới nhất từ store ⇒ so sánh nhẹ, gõ phím không bị chậm.
 */
export const serializeDraft = (d: ExamDraft) => JSON.stringify({ ...d, orders: d.orders.map(({ result: _r, ...o }) => o) })

export function computeBmi(heightCm: string, weightKg: string) {
  const h = Number(heightCm.replace(',', '.')) / 100
  const w = Number(weightKg.replace(',', '.'))
  if (!h || !w) return ''
  return (w / (h * h)).toFixed(1)
}

/**
 * Tổng số lượng thuốc = số ngày × tổng liều trong ngày, làm tròn lên.
 * Làm tròn tới 6 chữ số thập phân trước khi làm tròn lên: 0,2 × 3 × 5 trong máy là 3,0000000000000004 (không được thành 4).
 */
export function computeQuantity(item: Pick<PrescriptionItem, 'days' | 'morning' | 'noon' | 'afternoon' | 'evening'>) {
  const perDay = item.morning + item.noon + item.afternoon + item.evening
  return Math.ceil(Math.round(item.days * perDay * 1e6) / 1e6)
}

/** Diễn giải liều để in đơn: "Uống, Sáng: 1 Gói, Chiều: 1 Gói" */
export function doseSummary(item: PrescriptionItem) {
  const parts = (
    [
      ['Sáng', item.morning],
      ['Trưa', item.noon],
      ['Chiều', item.afternoon],
      ['Tối', item.evening],
    ] as const
  )
    .filter(([, n]) => n > 0)
    .map(([label, n]) => `${label}: ${formatDose(n)} ${item.doseUnit}`)
  return parts.join(', ')
}

export const formatDose = (n: number) => (Number.isInteger(n) ? String(n) : String(n).replace('.', ','))

/** Mỗi lần kê tối đa 30 ngày (bệnh mạn tính ở Phụ lục VII được tới 90 ngày) — TT 26/2025/TT-BYT Điều 6 */
export const RX_MAX_DAYS = 30

/**
 * Mục bắt buộc của đơn thuốc còn thiếu (TT 26/2025 Điều 6): chẩn đoán; liều dùng và số lượng từng thuốc; với bé dưới 72 tháng
 * thêm cân nặng và họ tên bố / mẹ / người giám hộ. Chỉ nhắc, không chặn lưu / in.
 */
export function rxMissing(
  patient: Pick<Patient, 'dob' | 'relative' | 'guardianName'>,
  visitDate: string,
  draft: { diagnoses: Diagnosis[]; vitals: Pick<VitalSigns, 'weightKg'>; prescription?: Pick<PrescriptionItem, 'name' | 'morning' | 'noon' | 'afternoon' | 'evening' | 'quantity'>[] },
): string[] {
  const out: string[] = []
  if (!draft.diagnoses.length) out.push('chẩn đoán (phần Chẩn đoán)')
  // Cả 4 liều bằng 0 ⇒ đơn in "ngày 0 lần"; số lượng 0 ⇒ "0 Gói"
  const noDose = (draft.prescription ?? []).filter((it) => ![it.morning, it.noon, it.afternoon, it.evening].some((n) => n > 0)).map((it) => it.name)
  const noQty = (draft.prescription ?? []).filter((it) => !(it.quantity > 0)).map((it) => it.name)
  if (noDose.length) out.push(`liều dùng — ${noDose.join(', ')}`)
  if (noQty.length) out.push(`số lượng — ${noQty.join(', ')}`)
  if (!isUnder72Months(patient.dob, visitDate)) return out
  if (!draft.vitals.weightKg?.trim()) out.push('cân nặng — bé dưới 72 tháng (nhập ở Chỉ số sinh hiệu)')
  if (!(patient.relative?.fullName || patient.guardianName)?.trim()) out.push('họ tên bố / mẹ / người giám hộ — bé dưới 72 tháng (bổ sung ở hồ sơ người bệnh)')
  return out
}

/** Ghi chú trên đơn in: bỏ khi chỉ lặp lại đường dùng đã in ở dòng cách dùng (thuốc nhỏ mắt mặc định ghi "Nhỏ mắt") */
export function rxNote(item: Pick<PrescriptionItem, 'drugId' | 'usage'>) {
  const usage = item.usage.trim()
  const route = drugById(item.drugId)?.route ?? ''
  return usage.toLocaleLowerCase('vi') === route.toLocaleLowerCase('vi') ? '' : usage
}

/**
 * Hoạt chất in trong ngoặc sau tên thuốc: chỉ khi tên chưa nói lên hoạt chất (tên thương mại, thuốc nhiều hoạt chất…).
 * Tên đã là tên chung + hàm lượng ("Paracetamol 250mg") thì không lặp lại "(Paracetamol)" — TT 26/2025/TT-BYT Điều 6 khoản 5.
 */
export function rxIngredientNote(item: Pick<PrescriptionItem, 'name' | 'activeIngredient'>) {
  const ing = item.activeIngredient.trim()
  return !ing || item.name.toLocaleLowerCase('vi').startsWith(ing.toLocaleLowerCase('vi')) ? '' : ing
}

/** Số lượng trên đơn in: một chữ số thì viết thêm số 0 phía trước ("06 Gói" — TT 26/2025/TT-BYT Điều 6) */
export const rxQuantity = (n: number) => (Number.isInteger(n) && n >= 1 && n < 10 ? `0${n}` : formatDose(n))

/**
 * Dòng cách dùng trên đơn in, đủ các mục TT 26/2025 Điều 6 yêu cầu: đường dùng, số lần / ngày, liều mỗi lần, số ngày.
 * "Uống, ngày 2 lần — Sáng: 1 Gói, Chiều: 1 Gói × 3 ngày". Đường dùng lấy theo danh mục thuốc.
 */
export function rxUsageLine(item: PrescriptionItem) {
  const times = [item.morning, item.noon, item.afternoon, item.evening].filter((n) => n > 0).length
  const head = [drugById(item.drugId)?.route ?? '', times ? `ngày ${times} lần` : ''].filter(Boolean).join(', ')
  const dose = doseSummary(item)
  const line = [head, dose].filter(Boolean).join(' — ')
  return `${line.charAt(0).toUpperCase()}${line.slice(1)} × ${item.days} ngày`.trim()
}
