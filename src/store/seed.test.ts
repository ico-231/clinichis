import { describe, expect, it } from 'vitest'
import { addDays } from '../lib/date'
import { createSeedState, HISTORY_DAYS } from './seed'

const TODAY = '2026-12-04'

describe('Dữ liệu mẫu: lịch sử ~2 tháng', () => {
  const state = createSeedState({ today: TODAY })
  const recent = createSeedState({ today: TODAY, historyDays: 0 })

  it('có lượt khám từ khoảng 2 tháng trước, đủ cho báo cáo theo tháng', () => {
    const first = state.visits.map((v) => v.date).sort()[0]
    expect(first <= addDays(TODAY, -7 - HISTORY_DAYS + 3)).toBe(true)
    const months = new Set(state.visits.map((v) => v.date.slice(0, 7)))
    expect(months.size).toBeGreaterThanOrEqual(3)
  })

  it('10 ngày gần đây giữ nguyên như khi chưa có lịch sử (E2E và ảnh chụp dựa vào)', () => {
    const near = (s: typeof state) => s.visits.filter((v) => v.date >= addDays(TODAY, -7)).map((v) => [v.id, v.code, v.patientId, v.status, v.paymentStatus])
    expect(near(state)).toEqual(near(recent))
  })

  it('lượt lịch sử chỉ của bé đã có hồ sơ trước ngày khám, mã / id không trùng', () => {
    const created = new Map(state.patients.map((p) => [p.id, p.createdAt.slice(0, 10)]))
    for (const v of state.visits.filter((x) => x.date < addDays(TODAY, -7))) {
      expect(created.get(v.patientId)! <= v.date).toBe(true)
      expect(v.patientType).toBe('returning')
    }
    expect(new Set(state.visits.map((v) => v.id)).size).toBe(state.visits.length)
    expect(new Set(state.visits.map((v) => v.code)).size).toBe(state.visits.length)
  })

  it('mỗi bé chỉ khám vài lần như phòng khám thật: lượt lịch sử cách mọi lượt khác của bé ≥ 21 ngày', () => {
    const byPatient = new Map<string, string[]>()
    for (const v of state.visits) byPatient.set(v.patientId, [...(byPatient.get(v.patientId) ?? []), v.date])
    for (const v of state.visits.filter((x) => x.date < addDays(TODAY, -7))) {
      const others = byPatient.get(v.patientId)!.filter((d) => d !== v.date)
      for (const d of others) expect(Math.abs(Date.parse(d) - Date.parse(v.date)) / 86_400_000).toBeGreaterThanOrEqual(21)
    }
    expect(Math.max(...[...byPatient.values()].map((d) => d.length))).toBeLessThanOrEqual(10)
    expect(new Set(state.patients.map((p) => p.code)).size).toBe(state.patients.length)
    expect(new Set(state.patients.map((p) => p.fullName.toLowerCase())).size).toBe(state.patients.length)
  })

  it('chẩn đoán mẫu khớp lý do khám và tuổi', () => {
    const dob = new Map(state.patients.map((p) => [p.id, p.dob]))
    const MATCH: [RegExp, RegExp][] = [
      [/^Tái khám viêm phổi/, /^J18/],
      [/^Tái khám viêm tai/, /^H66/],
      [/tiêu chảy/i, /^A0/],
      [/^Tư vấn tiêm/, /^Z27/],
      [/^Đau tai/, /^H66/],
      [/dinh dưỡng|ăn dặm|Biếng ăn|Thừa cân/, /^(E|Z71|D50)/],
    ]
    for (const v of state.visits.filter((x) => x.exam)) {
      const code = v.exam!.diagnoses[0].code
      for (const [r, c] of MATCH) if (r.test(v.reason)) expect(code, `${v.reason} → ${code}`).toMatch(c)
      const days = (Date.parse(v.date) - Date.parse(dob.get(v.patientId)!)) / 86_400_000
      if (code === 'J21.9') expect(days).toBeLessThan(2 * 365)
      if (v.reason === 'Tư vấn ăn dặm 6 tháng') expect(days).toBeLessThanOrEqual(365)
      if (v.reason === 'Tư vấn tiêm 6 trong 1') expect(days).toBeLessThanOrEqual(2 * 365)
    }
  })

  it('đơn mẫu theo tuổi: paracetamol đúng hàm lượng (bé lớn không còn gói 150mg của trẻ 10–15 kg)', () => {
    const dob = new Map(state.patients.map((p) => [p.id, p.dob]))
    let checked = 0
    for (const v of state.visits) {
      const para = v.exam?.prescription.find((it) => /^Paracetamol/.test(it.name))
      if (!para) continue
      const years = (Date.parse(v.date) - Date.parse(dob.get(v.patientId)!)) / (365 * 86_400_000)
      const want = years < 1 ? '80mg' : years < 3 ? '150mg' : years < 9 ? '250mg' : '500mg'
      expect(para.strength).toBe(want)
      checked++
    }
    expect(checked).toBeGreaterThan(20)
  })

  it('máy chủ sinh từng ngày (không lịch sử) không thêm hồ sơ', () => {
    expect(recent.patients.length).toBe(41)
  })

  it('vừa localStorage (dưới 3 MB)', () => {
    expect(JSON.stringify(state).length).toBeLessThan(3_000_000)
  })
})
