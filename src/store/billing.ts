import { serviceById } from './catalog.js'
import { PARACLINICAL_SERVICES } from './paraclinicalCatalog.js'
import type { ParaclinicalOrderItem, PaymentMethod, PaymentRecord, PaymentStatus, ReceiptLine, Visit } from './types.js'

import { RUNTIME } from './runtime.js'

export const lineKey = (l: Pick<ReceiptLine, 'kind' | 'refId'>) => `${l.kind}:${l.refId}`

/** Giá trị thực của dòng sau giảm giá */
export const lineNet = (l: ReceiptLine) => Math.max(l.unitPrice * l.quantity - l.discount, 0)

/** Tổng tiền đã thu (trừ phần đã hoàn) */
export function paidAmount(visit: Pick<Visit, 'payments'>) {
  return visit.payments.reduce((sum, p) => sum + (p.kind === 'payment' ? p.amount : -p.amount), 0)
}

/** Tổng giảm giá đã áp dụng trên các phiếu thu */
export function discountAmount(visit: Pick<Visit, 'payments'>) {
  return visit.payments
    .filter((p) => p.kind === 'payment')
    .reduce((sum, p) => sum + (p.discount ?? 0) + (p.lines ?? []).reduce((s, l) => s + l.discount, 0), 0)
}

/** Số tiền còn phải thu = tổng phí − đã thu − đã giảm */
export function remainingAmount(visit: Pick<Visit, 'payments' | 'fee'>) {
  return Math.max(visit.fee - paidAmount(visit) - discountAmount(visit), 0)
}

export function derivePaymentStatus(visit: Pick<Visit, 'payments' | 'fee'>, current: PaymentStatus): PaymentStatus {
  if (current === 'refunded' || current === 'cancelled') return current
  const paid = paidAmount(visit)
  const due = Math.max(visit.fee - discountAmount(visit), 0)
  const hasReceipt = visit.payments.some((p) => p.kind === 'payment')
  // Lượt 0đ (miễn phí) không cần thu: "Không thanh toán" – trừ khi đã xác nhận phiếu thu 0đ
  if (due === 0) return hasReceipt || current === 'paid' ? 'paid' : 'none'
  if (paid <= 0) return 'unpaid'
  return paid < due ? 'partial' : 'paid'
}

/** Chỉ định bị huỷ / người bệnh không đến */
export const isVoidOrder = (o: Pick<ParaclinicalOrderItem, 'performStatus'>) => o.performStatus === 'cancelled' || o.performStatus === 'no_show'

/**
 * Chỉ định có tính tiền không: huỷ / NB không đến thì không tính,
 * trừ khi dòng đó đã nằm trong phiếu thu (khi ấy cần hoàn tiền thủ công nên vẫn giữ).
 */
export function isOrderCharged(o: ParaclinicalOrderItem, payments: PaymentRecord[] = []) {
  if (!isVoidOrder(o)) return true
  return payments.some((p) => p.kind === 'payment' && p.lines?.some((l) => l.kind === 'paraclinical' && l.refId === o.id))
}

/** Tổng tiền CLS tính phí của một lượt khám */
export const clsCharge = (orders: ParaclinicalOrderItem[] = [], payments: PaymentRecord[] = []) =>
  orders.filter((o) => isOrderCharged(o, payments)).reduce((s, o) => s + o.unitPrice * o.quantity, 0)

/** Đơn vị tính của dịch vụ CLS theo danh mục (Thiết lập › Đơn vị) để phiếu thu khớp danh mục */
export const clsUnit = (serviceId: string) => PARACLINICAL_SERVICES.find((s) => s.id === serviceId)?.unit || 'Lượt'

/** Mọi dòng có thể thu của lượt khám: công khám + từng chỉ định CLS (bỏ chỉ định huỷ chưa thu) */
export function billableLines(visit: Visit): ReceiptLine[] {
  const ck = visit.consultationFee ?? 0
  // Không có công khám (0đ, vd. dịch vụ "Mặc định" khi chỉ làm CLS) => không hiện dòng 0đ trên phiếu thu
  const lines: ReceiptLine[] =
    ck > 0
      ? [{ kind: 'consultation', refId: 'ck', name: serviceById(visit.serviceId)?.name ?? 'Công khám', unit: 'Lần', quantity: 1, unitPrice: ck, discount: 0 }]
      : []
  for (const o of visit.paraclinicalOrders ?? []) {
    if (!isOrderCharged(o, visit.payments)) continue
    lines.push({ kind: 'paraclinical', refId: o.id, name: o.name, unit: clsUnit(o.serviceId), quantity: o.quantity, unitPrice: o.unitPrice, discount: 0 })
  }
  return lines
}

/**
 * Tập khoá các dòng đã thu. Phiếu thu mới ghi rõ dòng; dữ liệu cũ (không có dòng)
 * được phân bổ lần lượt từ công khám tới CLS theo số tiền đã thu.
 */
/**
 * Dữ liệu lượt khám không bị sửa tại chỗ (mỗi thay đổi tạo đối tượng mới) nên nhớ kết quả theo đối tượng:
 * bảng CLS / báo cáo gọi lại cho từng dòng chỉ định mà không tính lại cả lượt.
 */
const paidKeysCache = new WeakMap<Visit, ReadonlySet<string>>()

export function paidLineKeys(visit: Visit): ReadonlySet<string> {
  const cached = paidKeysCache.get(visit)
  if (cached) return cached
  const keys = computePaidLineKeys(visit)
  paidKeysCache.set(visit, keys)
  return keys
}

function computePaidLineKeys(visit: Visit): Set<string> {
  const keys = new Set<string>()
  if (visit.paymentStatus === 'refunded') return keys
  let legacy = 0
  for (const p of visit.payments) {
    if (p.kind !== 'payment') continue
    if (p.lines?.length) {
      p.lines.forEach((l) => keys.add(lineKey(l)))
      // Tiền tạm thu trước đã được trừ vào phiếu này: không phân bổ lần nữa cho dòng khác
      legacy -= p.prepaid ?? 0
    } else legacy += p.amount
  }
  if (legacy > 0) {
    for (const l of billableLines(visit)) {
      if (keys.has(lineKey(l))) continue
      const cost = l.unitPrice * l.quantity
      if (legacy >= cost) {
        keys.add(lineKey(l))
        legacy -= cost
      } else break
    }
  }
  // Công khám 0đ được xem như đã thu khi lượt khám đã "Đã thanh toán"
  if (visit.paymentStatus === 'paid' && (visit.consultationFee ?? 0) === 0) keys.add('consultation:ck')
  // Dòng đã hoàn (phiếu hoàn ghi dòng) không còn là đã thu
  refundedLineKeys(visit).forEach((k) => keys.delete(k))
  return keys
}

/** Khoá các dòng đã hoàn tiền (phiếu hoàn ghi dòng; phiếu hoàn cũ không ghi dòng là hoàn cả lượt) */
export function refundedLineKeys(visit: Pick<Visit, 'payments'>): Set<string> {
  const keys = new Set<string>()
  for (const p of visit.payments) if (p.kind === 'refund') p.lines?.forEach((l) => keys.add(lineKey(l)))
  return keys
}

/** Một dòng còn hoàn được: value = số đã thu thực của dòng (sau giảm giá) */
export interface RefundLine {
  line: ReceiptLine
  value: number
  /** Dịch vụ đã làm (CLS xong / có kết quả; công khám khi lượt đã khám xong) */
  performed: boolean
}

/** Khoá giả cho tiền đã thu mà không gắn được vào dịch vụ nào (tạm thu trước, phiếu cũ) */
export const UNASSIGNED_REFUND_KEY = 'consultation:prepaid'

/** Chia số tiền theo tỉ lệ giá các dòng, dòng cuối nhận phần làm tròn */
function splitByNet(lines: ReceiptLine[], total: number): number[] {
  const base = lines.reduce((s, l) => s + lineNet(l), 0)
  let left = total
  return lines.map((l, i) => {
    const v = i === lines.length - 1 ? left : base > 0 ? Math.round((total * lineNet(l)) / base) : 0
    left -= v
    return v
  })
}

/**
 * Các dòng đã thu mà chưa hoàn của lượt, kèm số đã thu thực của từng dòng — chia giống báo cáo Doanh thu: giảm giá trên
 * phiếu trừ vào công khám trước, phần dư trừ vào CLS theo tỉ lệ; phiếu cũ không ghi dòng phân bổ từ công khám tới CLS.
 * Tiền còn lại không gắn được dòng nào thành một dòng "Tiền tạm thu chưa gắn dịch vụ". Tổng các dòng = số đã thu thuần.
 */
export function refundableLines(visit: Visit): RefundLine[] {
  const net = paidAmount(visit)
  if (visit.paymentStatus === 'refunded' || net <= 0) return []
  const refunded = refundedLineKeys(visit)
  const values = new Map<string, { line: ReceiptLine; value: number }>()
  let legacy = 0
  for (const p of visit.payments) {
    if (p.kind !== 'payment') continue
    const ls = p.lines ?? []
    if (!ls.length) {
      legacy += p.amount
      continue
    }
    legacy -= p.prepaid ?? 0
    const ck = ls.filter((l) => l.kind === 'consultation')
    const cls = ls.filter((l) => l.kind !== 'consultation')
    const ckNet = ck.reduce((s, l) => s + lineNet(l), 0)
    const clsNet = cls.reduce((s, l) => s + lineNet(l), 0)
    const d = p.discount ?? 0
    const ckValue = Math.max(ckNet - d, 0)
    const clsValue = Math.max(ckNet + clsNet - d, 0) - ckValue
    splitByNet(ck, ckValue).forEach((v, i) => values.set(lineKey(ck[i]), { line: ck[i], value: v }))
    splitByNet(cls, clsValue).forEach((v, i) => values.set(lineKey(cls[i]), { line: cls[i], value: v }))
  }
  if (legacy > 0) {
    for (const l of billableLines(visit)) {
      if (values.has(lineKey(l))) continue
      const cost = l.unitPrice * l.quantity
      if (legacy < cost) break
      values.set(lineKey(l), { line: l, value: cost })
      legacy -= cost
    }
  }
  const orders = new Map((visit.paraclinicalOrders ?? []).map((o) => [o.id, o]))
  const out: RefundLine[] = []
  let left = net
  for (const [key, { line, value }] of values) {
    if (refunded.has(key) || value <= 0 || left <= 0) continue
    const o = line.kind === 'paraclinical' ? orders.get(line.refId) : undefined
    const performed = line.kind === 'consultation' ? visit.status === 'done' : !!o && !isVoidOrder(o) && (o.performStatus === 'done' || o.resultStatus === 'has_result')
    const v = Math.min(value, left)
    out.push({ line, value: v, performed })
    left -= v
  }
  if (left > 0) {
    const line: ReceiptLine = { kind: 'consultation', refId: 'prepaid', name: 'Tiền tạm thu chưa gắn dịch vụ', unit: '', quantity: 1, unitPrice: left, discount: 0 }
    out.push({ line, value: left, performed: false })
  }
  return out
}

/** Dòng ghi trên phiếu hoàn: giữ tên / giá gốc, phần giảm ghi sao cho giá trị thực (lineNet) đúng bằng số hoàn */
export const refundRecordLines = (list: RefundLine[]): ReceiptLine[] =>
  list.map(({ line, value }) => ({ ...line, discount: line.unitPrice * line.quantity - value }))

/**
 * Phần đã hoàn của một phiếu thu: phiếu hoàn cũ không ghi dòng = hoàn cả lượt; phiếu hoàn ghi dòng tính theo các dòng của
 * phiếu thu này (phiếu thu cũ không ghi dòng nhận các dòng không thuộc phiếu thu nào).
 */
export function receiptRefund(visit: Pick<Visit, 'payments'>, receipt: PaymentRecord): { amount: number; full: boolean; at?: string } {
  const refunds = visit.payments.filter((p) => p.kind === 'refund').sort((a, b) => a.at.localeCompare(b.at))
  if (!refunds.length) return { amount: 0, full: false }
  const legacy = refunds.filter((r) => !r.lines?.length)
  if (legacy.length) return { amount: receipt.amount, full: true, at: legacy[legacy.length - 1].at }
  const own = receipt.lines?.length
    ? new Set(receipt.lines.map(lineKey))
    : null
  const lined = new Set(visit.payments.filter((p) => p.kind === 'payment').flatMap((p) => (p.lines ?? []).map(lineKey)))
  let amount = 0
  let at: string | undefined
  const done = new Set<string>()
  for (const r of refunds)
    for (const l of r.lines ?? []) {
      const k = lineKey(l)
      if (own ? !own.has(k) : lined.has(k)) continue
      amount += lineNet(l)
      done.add(k)
      at = r.at
    }
  amount = Math.min(amount, receipt.amount)
  const full = own ? [...own].every((k) => done.has(k)) : amount >= receipt.amount
  return { amount, full: amount > 0 && full, at }
}

/**
 * Tiền đã tạm thu nhưng chưa gắn được vào dòng nào (thu trước khi phát sinh thêm CLS, phiếu cũ không ghi dòng):
 * = tổng giá các dòng chưa thu − số còn phải thu. Hộp Thu tiền trừ khoản này để không thu trùng.
 */
export function prepaidCredit(visit: Visit) {
  const unpaidGross = unpaidLines(visit).reduce((s, l) => s + l.unitPrice * l.quantity, 0)
  return Math.max(unpaidGross - remainingAmount(visit), 0)
}

export const isLinePaid = (visit: Visit, line: Pick<ReceiptLine, 'kind' | 'refId'>) => paidLineKeys(visit).has(lineKey(line))

export function unpaidLines(visit: Visit) {
  const paid = paidLineKeys(visit)
  return billableLines(visit).filter((l) => !paid.has(lineKey(l)))
}

/** Mã phiếu thu theo ngày: YMD + yyyymmdd + số thứ tự (số chữ số = độ dài tối thiểu, mặc định 8) */
export function nextReceiptCode(visits: Visit[], dateIso: string) {
  const prefix = `${RUNTIME.codePrefix}${dateIso.replace(/-/g, '')}`
  const max = visits
    .flatMap((v) => v.payments)
    .map((p) => (p.code?.startsWith(prefix) ? Number(p.code.slice(prefix.length)) : 0))
    .reduce((m, n) => Math.max(m, n), 0)
  return `${prefix}${String(max + 1).padStart(RUNTIME.seqDigits, '0')}`
}

/** Hình thức hoàn mặc định: theo cách khách đã trả ở phiếu thu gần nhất (chưa có phiếu thì Tiền mặt) */
export function defaultRefundMethod(visit: Pick<Visit, 'payments'>): PaymentMethod {
  const last = [...visit.payments].sort((a, b) => a.at.localeCompare(b.at)).reverse().find((p) => p.kind === 'payment' && p.amount > 0)
  return last?.method ?? 'cash'
}

/** Phiếu thu hiển thị được (có mã); phiếu cũ được gán mã hiển thị từ id */
export const receiptsOf = (visit: Visit): PaymentRecord[] => visit.payments.filter((p) => p.kind === 'payment')

/**
 * Lý do không được xoá hồ sơ người bệnh (null = được xoá).
 * Bệnh án và chứng từ thu tiền phải lưu trữ, nên chỉ xoá được hồ sơ chưa khám và chưa thu tiền
 * (vd. tạo nhầm, đăng ký rồi huỷ).
 */
export function patientDeleteBlock(visits: Pick<Visit, 'status' | 'payments'>[]): string | null {
  const examined = visits.filter((v) => v.status === 'done' || v.status === 'in_progress').length
  const receipts = visits.reduce((n, v) => n + v.payments.filter((p) => p.kind === 'payment').length, 0)
  if (!examined && !receipts) return null
  const parts = [examined && `${examined} lượt đã khám`, receipts && `${receipts} phiếu thu`].filter(Boolean).join(' và ')
  return `Người bệnh đã có ${parts}. Bệnh án và chứng từ thu tiền cần được lưu trữ nên không thể xoá hồ sơ.`
}
