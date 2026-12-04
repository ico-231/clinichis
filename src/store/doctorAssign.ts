import { DOCTORS } from './catalog.js'
import type { Doctor, Visit, VisitStatus } from './types.js'

/** Công khám chuyên khoa → bác sĩ chuyên khoa đó (khớp dữ liệu mẫu). Công khám khác → bác sĩ Nhi tổng quát. */
const SERVICE_SPECIALTY: Readonly<Record<string, string>> = { s4: 'Hô hấp nhi', s5: 'Dinh dưỡng nhi', s7: 'Tiêm chủng' }
const GENERAL = 'Nhi tổng quát'

/** Bác sĩ khám được công khám này (theo thứ tự danh mục). Không còn ai đúng chuyên khoa thì trả về cả danh sách. */
export function doctorsForService(serviceId: string, doctors: readonly Doctor[] = DOCTORS): Doctor[] {
  const want = SERVICE_SPECIALTY[serviceId] ?? GENERAL
  const pool = doctors.filter((d) => d.specialty === want)
  return pool.length ? pool : [...doctors]
}

/** Lượt còn phải khám trong ngày: đã đăng ký, chờ khám, đang khám */
const OPEN: readonly VisitStatus[] = ['registered', 'waiting', 'in_progress']

type LoadVisit = Pick<Visit, 'date' | 'doctorId' | 'status' | 'visitKind'>

/**
 * Chia đều khi tiếp nhận: chọn bác sĩ hợp công khám đang có ít lượt chưa khám xong nhất trong ngày khám.
 * Lượt chỉ làm cận lâm sàng không tính (không chờ bác sĩ). Bằng nhau → ít lượt trong ngày hơn → thứ tự danh mục.
 */
export function pickDoctor(serviceId: string, date: string, visits: readonly LoadVisit[], doctors: readonly Doctor[] = DOCTORS): Doctor {
  const pool = doctorsForService(serviceId, doctors)
  const day = visits.filter((v) => v.date === date && v.status !== 'cancelled' && v.visitKind !== 'Cận lâm sàng')
  const score = (d: Doctor) => {
    const mine = day.filter((v) => v.doctorId === d.id)
    return [mine.filter((v) => OPEN.includes(v.status)).length, mine.length] as const
  }
  let best = pool[0]
  let bestScore = score(best)
  for (const d of pool.slice(1)) {
    const s = score(d)
    if (s[0] < bestScore[0] || (s[0] === bestScore[0] && s[1] < bestScore[1])) {
      best = d
      bestScore = s
    }
  }
  return best
}
