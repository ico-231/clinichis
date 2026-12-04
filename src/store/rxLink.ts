import type { PrescriptionItem, PrescriptionLink, VisitStatus } from './types'

/**
 * Liên thông Hệ thống đơn thuốc quốc gia — MÔ PHỎNG (dự án portfolio, không gọi hệ thống thật).
 * Mã đơn 14 ký tự (bảng dữ liệu kèm QĐ 808/QĐ-BYT): 5 ký tự mã cơ sở + 7 ký tự ngẫu nhiên + "-" + loại đơn.
 */

/** Loại đơn: c = đơn thuốc thường (app không kê thuốc gây nghiện / hướng thần / y học cổ truyền) */
export const RX_KIND = 'c'

/** Mã cơ sở ghép vào mã đơn: 5 ký tự chữ / số (Hệ thống › Cài đặt chung › Mã liên thông cơ sở) */
export const isFacilityCode = (s: string) => /^[A-Za-z0-9]{5}$/.test(s.trim())

/** Nội dung đơn (thuốc, liều từng buổi, số ngày, số lượng, cách dùng): đổi bất kỳ thứ gì ⇒ đơn đã sửa sau khi liên thông */
export function rxSignature(items: readonly PrescriptionItem[]): string {
  return JSON.stringify(items.map((i) => [i.drugId, i.name, i.morning, i.noon, i.afternoon, i.evening, i.days, i.quantity, i.quantityUnit, i.usage]))
}

const ALNUM = 'abcdefghijklmnopqrstuvwxyz0123456789'

export function nationalRxCode(facility: string, rand: () => number = Math.random): string {
  let r = ''
  for (let i = 0; i < 7; i++) r += ALNUM[Math.floor(rand() * ALNUM.length)]
  return `${facility.trim()}${r}-${RX_KIND}`
}

export type RxLinkState = 'none' | 'linked' | 'stale'

/** Chưa liên thông / đã liên thông đúng đơn hiện tại / đơn đã sửa sau khi liên thông */
export function rxLinkState(exam?: { prescription?: readonly PrescriptionItem[]; prescriptionLink?: PrescriptionLink }): RxLinkState {
  const link = exam?.prescriptionLink
  if (!link) return 'none'
  return link.signature === rxSignature(exam?.prescription ?? []) ? 'linked' : 'stale'
}

/** Lý do chưa liên thông được (null = được). missing: các mục bắt buộc còn thiếu trên đơn (rxMissing) */
export function rxLinkBlock(a: { status: VisitStatus; facilityCode: string; items: number; missing: readonly string[] }): string | null {
  if (a.status === 'cancelled') return 'Lượt khám đã huỷ.'
  if (!a.items) return 'Đơn chưa có thuốc.'
  if (!isFacilityCode(a.facilityCode)) return 'Chưa khai Mã liên thông cơ sở (5 ký tự) ở Hệ thống › Cài đặt chung.'
  if (a.missing.length) return `Đơn thuốc còn thiếu: ${a.missing.join('; ')}.`
  return null
}
