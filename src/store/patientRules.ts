import { normalizeText } from '@/lib/format'
import { ageInYears, todayISO } from '@/lib/date'
import type { Patient } from './types'

/**
 * Hồ sơ có thể trùng với người bệnh sắp tạo: cùng họ tên VÀ (cùng ngày sinh HOẶC cùng số điện thoại).
 * Chỉ trùng số điện thoại không tính (anh chị em thường dùng chung số của bố mẹ).
 * Số điện thoại so cả số của bé lẫn số người thân (trẻ thường đăng ký bằng số bố mẹ).
 */
export function findDuplicatePatients(patients: Patient[], input: { fullName: string; dob: string; phone: string }, excludeId?: string): Patient[] {
  const name = normalizeText(input.fullName).replace(/\s+/g, ' ').trim()
  const phone = input.phone.replace(/\D/g, '')
  if (!name) return []
  return patients.filter(
    (p) => p.id !== excludeId && normalizeText(p.fullName).replace(/\s+/g, ' ').trim() === name && ((!!input.dob && p.dob === input.dob) || (!!phone && (p.phone === phone || p.relative?.phone?.replace(/\D/g, '') === phone))),
  )
}

/**
 * Ô tìm kiếm người bệnh: các chữ số gõ vào (≥ `minDigits`) khớp SĐT của bé HOẶC của người thân. Ở phòng khám nhi, bố mẹ thường đọc số
 * của mình (bé nhỏ chưa có số riêng) nên chỉ so SĐT của bé sẽ không tìm ra hồ sơ cũ.
 */
export function phoneMatches(p: Pick<Patient, 'phone' | 'relative'>, digits: string, minDigits = 3) {
  return digits.length >= minDigits && [p.phone, p.relative?.phone].some((x) => !!x && x.replace(/\D/g, '').includes(digits))
}

/** SĐT người thân đã khớp ô tìm (SĐT của bé không khớp) — danh sách gợi ý hiện số này để lễ tân thấy vì sao bé hiện ra; không ⇒ '' */
export function relativePhoneHit(p: Pick<Patient, 'phone' | 'relative'>, digits: string, minDigits = 3) {
  if (digits.length < minDigits || p.phone.replace(/\D/g, '').includes(digits)) return ''
  const rel = p.relative?.phone?.replace(/\D/g, '') ?? ''
  return rel.includes(digits) ? rel : ''
}

/**
 * Luật kiểm tra hồ sơ dùng chung cho ngăn Người bệnh và form Tiếp nhận (Q-1: hai nơi phải kiểm như nhau, nếu không hồ sơ tạo ở quầy
 * sau này sửa ở ngăn Người bệnh không lưu được). `relative` = null khi không khai người thân.
 * Bé dưới 16 tuổi bắt buộc có người thân (đơn thuốc bé dưới 72 tháng còn phải ghi họ tên bố / mẹ — TT 26/2025).
 */
export function patientRuleErrors(
  f: { dob: string; cccd?: string; insuranceNumber?: string; email?: string; relative: { name: string; phone: string } | null },
  today: string = todayISO(),
): Record<string, string> {
  const e: Record<string, string> = {}
  if (f.cccd?.trim() && !/^\d{12}$/.test(f.cccd.trim())) e.cccd = 'CCCD gồm 12 chữ số'
  if (f.insuranceNumber?.trim() && !/^[A-Za-z]{2}\d{13}$/.test(f.insuranceNumber.trim())) e.insuranceNumber = 'Mã BHYT gồm 15 ký tự (vd: TE1790123456789)'
  if (f.email?.trim() && !/^\S+@\S+\.\S+$/.test(f.email.trim())) e.email = 'Email không hợp lệ'
  if (f.relative) {
    if (!f.relative.name.trim()) e.relName = 'Nhập họ tên người thân'
    if (f.relative.phone.trim() && !/^0\d{9}$/.test(f.relative.phone.replace(/\D/g, ''))) e.relPhone = 'Số điện thoại gồm 10 chữ số'
  } else if (f.dob && f.dob <= today && ageInYears(f.dob, today) < 16) {
    e.relName = 'Người bệnh dưới 16 tuổi cần thông tin người thân'
  }
  return e
}
