import { addDays, ageInYears, parseISODate, toISODate } from '@/lib/date'
import { lineNet, prepaidCredit, unpaidLines } from '@/store/billing'
import type { PaymentMethod, Patient, ReceiptLine, Visit } from '@/store/types'

/** Ngày địa phương (YYYY-MM-DD) của một ISO datetime */
export const localDate = (iso: string) => toISODate(new Date(iso))

export const inRange = (d: string, from: string, to: string) => d >= from && d <= to

/** Lượt "đến khám" = đã tiếp nhận trở đi, không tính huỷ */
export const isAttended = (v: Visit) => v.status === 'waiting' || v.status === 'in_progress' || v.status === 'done'

export function daysBetween(from: string, to: string) {
  const out: string[] = []
  for (let d = from; d <= to && out.length < 400; d = addDays(d, 1)) out.push(d)
  return out
}

export const dayLabel = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`

export interface DayPoint {
  date: string
  label: string
  old: number
  new: number
  visits: number
}

/** Chuỗi theo ngày: người bệnh mới / cũ (đếm người, không trùng trong ngày) và tổng lượt khám */
export function dailyAttendance(visits: Visit[], from: string, to: string): DayPoint[] {
  return daysBetween(from, to).map((date) => {
    const day = visits.filter((v) => v.date === date && isAttended(v))
    const pts = new Map<string, Visit['patientType']>()
    day.forEach((v) => pts.set(v.patientId, pts.get(v.patientId) === 'new' ? 'new' : v.patientType))
    const vals = [...pts.values()]
    return { date, label: dayLabel(date), old: vals.filter((t) => t === 'returning').length, new: vals.filter((t) => t === 'new').length, visits: day.length }
  })
}

export interface RevenueEntry {
  visit: Visit
  date: string
  at: string
  kind: 'payment' | 'refund'
  amount: number
  consultation: number
  paraclinical: number
  discount: number
  method: PaymentMethod
  code?: string
  cashier?: string
}

/**
 * Phần công khám của từng phiếu thu (theo thứ tự thu), phần còn lại là CLS:
 * - phiếu không ghi dòng (thu trước / thu thiếu lúc tiếp nhận): tính vào công khám tới hết phí công khám của lượt, phần dư là CLS;
 * - phiếu ghi dòng: công khám thực thu = dòng công khám − giảm giá tổng − phần "đã tạm thu trước" (khoản tạm thu đã được tính ở phiếu trước).
 */
function consultationShares(v: Visit): Map<string, number> {
  const out = new Map<string, number>()
  let ckLeft = v.consultationFee ?? Number.POSITIVE_INFINITY
  for (const p of v.payments) {
    if (p.kind !== 'payment') continue
    const ls = p.lines ?? []
    const ck = ls.length
      ? Math.max(ls.filter((l) => l.kind === 'consultation').reduce((s, l) => s + lineNet(l), 0) - (p.discount ?? 0) - (p.prepaid ?? 0), 0)
      : Math.max(ckLeft, 0)
    const share = Math.min(ck, p.amount)
    ckLeft -= share
    out.set(p.id, share)
  }
  return out
}

/** Mọi khoản thu / hoàn (theo ngày thu thực tế) */
export function revenueEntries(visits: Visit[]): RevenueEntry[] {
  const out: RevenueEntry[] = []
  for (const v of visits) {
    const ckOf = consultationShares(v)
    // Tỉ lệ công khám / CLS đã thu của lượt, dùng để chia khoản hoàn tiền cho đúng từng phần
    let paidCk = 0
    let paidAll = 0
    for (const p of v.payments) {
      if (p.kind !== 'payment') continue
      paidCk += ckOf.get(p.id) ?? 0
      paidAll += p.amount
    }
    const ckShare = paidAll > 0 ? paidCk / paidAll : 1
    for (const p of v.payments) {
      const lines = p.lines ?? []
      // Phiếu hoàn ghi rõ dòng nào được hoàn (Q-4): giảm giá ghi trên dòng hoàn chỉ để ra đúng số hoàn, không phải giảm giá
      const discount = p.kind === 'refund' ? 0 : (p.discount ?? 0) + lines.reduce((s, l) => s + l.discount, 0)
      const consultation =
        p.kind !== 'refund'
          ? (ckOf.get(p.id) ?? 0)
          : lines.length
            ? 0 - lines.filter((l) => l.kind === 'consultation').reduce((s, l) => s + lineNet(l), 0)
            : 0 - Math.round(p.amount * ckShare)
      out.push({
        visit: v,
        date: localDate(p.at),
        at: p.at,
        kind: p.kind,
        amount: p.amount,
        consultation,
        paraclinical: p.kind === 'refund' ? -p.amount - consultation : p.amount - consultation,
        discount,
        method: p.method,
        code: p.code,
        cashier: p.cashier,
      })
    }
  }
  return out
}

/**
 * Các dòng còn phải thu của một lượt (báo cáo "Dịch vụ chưa thu"): dịch vụ chưa thu (giá > 0) và, nếu đã tạm thu trước
 * một phần chưa gắn dòng nào, thêm một dòng âm "Đã tạm thu trước" để tổng khớp số "Còn lại" của lượt.
 */
export function unpaidReportLines(visit: Visit): ReceiptLine[] {
  const lines = unpaidLines(visit).filter((l) => l.unitPrice > 0)
  if (!lines.length) return []
  const credit = prepaidCredit(visit)
  return credit > 0 ? [...lines, { kind: 'consultation', refId: 'prepaid', name: 'Đã tạm thu trước', unit: '', quantity: 1, unitPrice: -credit, discount: 0 }] : lines
}

type UnpaidItem = { visit: Pick<Visit, 'date' | 'doctorId'>; patient: Pick<Patient, 'id'>; line: ReceiptLine }

/**
 * Nhóm các dòng chưa thu theo Ngày › Bác sĩ › Người bệnh (ảnh 142). Ngày mới nhất lên trước; mỗi cấp có tổng tiền và
 * số người bệnh (một bé có hai lượt cùng ngày, cùng bác sĩ vẫn là một nhóm).
 */
export function groupUnpaid<T extends UnpaidItem>(items: readonly T[]) {
  const sum = (list: readonly T[]) => list.reduce((s, x) => s + x.line.unitPrice * x.line.quantity, 0)
  const people = (list: readonly T[]) => new Set(list.map((x) => x.patient.id)).size
  const groupBy = (list: readonly T[], key: (x: T) => string) => {
    const m = new Map<string, T[]>()
    list.forEach((x) => m.set(key(x), [...(m.get(key(x)) ?? []), x]))
    return [...m.entries()]
  }
  return groupBy(items, (x) => x.visit.date)
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([date, dayItems]) => ({
      date,
      total: sum(dayItems),
      patients: people(dayItems),
      doctors: groupBy(dayItems, (x) => x.visit.doctorId).map(([doctorId, docItems]) => ({
        doctorId,
        total: sum(docItems),
        patients: people(docItems),
        byPatient: groupBy(docItems, (x) => x.patient.id).map(([, list]) => ({ patient: list[0].patient as T['patient'], total: sum(list), items: list })),
      })),
    }))
}

export const netOf = (e: RevenueEntry) => (e.kind === 'payment' ? e.amount : -e.amount)

export type AgeGroup = 'newborn' | 'child' | 'teen' | 'adult' | 'senior'
export const AGE_GROUP_LABEL: Record<AgeGroup, string> = { newborn: 'Sơ sinh', child: 'Trẻ em', teen: 'Vị thành niên', adult: 'Trưởng thành', senior: 'Cao tuổi' }

export function ageGroupOf(p: Patient, ref: string): AgeGroup {
  const days = (parseISODate(ref).getTime() - parseISODate(p.dob).getTime()) / 86_400_000
  if (days < 28) return 'newborn'
  const y = ageInYears(p.dob, ref)
  if (y < 10) return 'child'
  if (y < 19) return 'teen'
  if (y < 60) return 'adult'
  return 'senior'
}

/** Kỳ so sánh liền trước có cùng độ dài */
export function previousRange(from: string, to: string) {
  const len = daysBetween(from, to).length
  return { from: addDays(from, -len), to: addDays(from, -1) }
}

export function pctChange(cur: number, prev: number) {
  if (!prev) return cur ? 100 : 0
  return Math.round(((cur - prev) / prev) * 100)
}

export function countBy<T>(items: T[], key: (t: T) => string) {
  const m = new Map<string, number>()
  items.forEach((i) => m.set(key(i), (m.get(key(i)) ?? 0) + 1))
  return [...m.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value)
}
