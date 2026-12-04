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

  it('vừa localStorage (dưới 3 MB)', () => {
    expect(JSON.stringify(state).length).toBeLessThan(3_000_000)
  })
})
