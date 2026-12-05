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
    // lượt chỉ làm CLS và lịch hẹn 2 tuần tới chỉ có khi có lịch sử
    const near = (s: typeof state) =>
      s.visits.filter((v) => v.date >= addDays(TODAY, -7) && v.date <= addDays(TODAY, 2) && v.visitKind !== 'Cận lâm sàng').map((v) => [v.id, v.code, v.patientId, v.status, v.paymentStatus])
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
    // lượt đang khám / chờ khám lại có thể chưa có chẩn đoán
    for (const v of state.visits.filter((x) => x.exam?.diagnoses.length)) {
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

  it('mục nào cũng có dữ liệu: khám dở điền sẵn, CLS có kết quả, hoá đơn, bệnh án, nhân viên, combo, lịch hẹn tới', () => {
    const today = state.visits.filter((v) => v.date === TODAY)
    const inProgress = today.filter((v) => v.status === 'in_progress')
    expect(inProgress.length).toBeGreaterThan(0)
    for (const v of inProgress) expect(v.exam?.medicalHistory && v.vitals && v.paraclinicalOrders?.length).toBeTruthy()
    // một ca khám lại: đã có kết quả CLS, chưa chẩn đoán; lượt chờ khám đầu tiên vẫn trống cho E2E
    const waiting = today.filter((v) => v.status === 'waiting').sort((a, b) => a.queueNumber - b.queueNumber)
    expect(waiting.at(-1)!.exam?.diagnoses).toEqual([])
    expect(waiting.at(-1)!.paraclinicalOrders?.some((o) => o.resultStatus === 'has_result')).toBe(true)
    expect(waiting[0].exam).toBeUndefined()
    const pays = state.visits.flatMap((v) => v.payments)
    expect(pays.filter((p) => p.invoice).length).toBeGreaterThan(20)
    expect(state.visits.filter((v) => v.emr).length).toBeGreaterThan(30)
    expect(state.visits.filter((v) => v.visitKind === 'Cận lâm sàng').length).toBeGreaterThan(0)
    expect(state.visits.filter((v) => v.date > addDays(TODAY, 7)).length).toBeGreaterThan(20)
    expect(state.system!.staff.length).toBeGreaterThanOrEqual(10)
    expect(state.paraclinicalCombos.length).toBeGreaterThanOrEqual(5)
    expect(state.emrLogs!.length).toBeGreaterThan(0)
    expect(state.reportDownloads!.length).toBeGreaterThan(0)
    // lịch hẹn ngày tới đặt / trả trước từ hôm nay trở về trước
    for (const v of state.visits.filter((x) => x.date > TODAY)) for (const p of v.payments) expect(p.at.slice(0, 10) <= TODAY).toBe(true)
  })

  it('vừa localStorage (dưới 3 MB)', () => {
    expect(JSON.stringify(state).length).toBeLessThan(3_000_000)
  })
})
