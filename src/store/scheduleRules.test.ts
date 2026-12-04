import { describe, expect, it } from 'vitest'
import { leaveAt, visitsInLeave } from './scheduleRules'
import type { LeaveSlot, Visit } from './types'

const leave = (p: Partial<LeaveSlot> = {}): LeaveSlot => ({ id: 'l1', date: '2026-12-05', start: '08:00', end: '12:00', enabled: true, ...p })
const v = (time: string, status: Visit['status'], date = '2026-12-05') => ({ date, time, status })

describe('Lịch nghỉ và lượt khám', () => {
  it('leaveAt: chỉ khung đang bật, đúng ngày, giờ trong [bắt đầu, kết thúc)', () => {
    const sch = { leaves: [leave(), leave({ id: 'l2', date: '2026-12-06', enabled: false })] }
    expect(leaveAt(sch, '2026-12-05', '08:00')?.id).toBe('l1')
    expect(leaveAt(sch, '2026-12-05', '11:59')?.id).toBe('l1')
    expect(leaveAt(sch, '2026-12-05', '12:00')).toBeUndefined()
    expect(leaveAt(sch, '2026-12-05', '07:30')).toBeUndefined()
    expect(leaveAt(sch, '2026-12-06', '09:00')).toBeUndefined()
    expect(leaveAt(undefined, '2026-12-05', '09:00')).toBeUndefined()
  })

  it('visitsInLeave: lượt đã hẹn / đang chờ trong khung, xếp theo giờ; bỏ lượt đã khám, đã huỷ, ngoài giờ, ngày khác', () => {
    const list = [v('10:30', 'waiting'), v('08:15', 'registered'), v('09:00', 'done'), v('09:30', 'cancelled'), v('13:00', 'registered'), v('09:00', 'registered', '2026-12-04')]
    expect(visitsInLeave(list, leave()).map((x) => x.time)).toEqual(['08:15', '10:30'])
  })
})
