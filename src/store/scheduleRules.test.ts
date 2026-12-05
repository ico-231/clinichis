import { describe, expect, it } from 'vitest'
import { leaveAt, slotConflict, validateDay, visitsInLeave } from './scheduleRules'
import type { FixedSlot, FlexSlot, LeaveSlot, Visit } from './types'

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

describe('Trùng khung giờ khi sửa lịch làm việc', () => {
  const fx = (id: string, weekday: number, start: string, end: string, p: Partial<FixedSlot> = {}): FixedSlot => ({ id, weekday, kind: 'exam', start, end, perSlot: 1, slotMinutes: 30, enabled: true, ...p })
  const fl = (id: string, date: string, start: string, end: string, p: Partial<FlexSlot> = {}): FlexSlot => ({ id, date, kind: 'exam', start, end, perSlot: 1, slotMinutes: 30, enabled: true, ...p })
  const sch = {
    fixed: [fx('a', 1, '07:30', '11:30'), fx('b', 2, '07:30', '11:30'), fx('c', 2, '19:00', '20:30', { kind: 'online' })],
    flexible: [fl('x', '2026-12-10', '08:00', '10:00'), fl('y', '2026-12-11', '08:00', '10:00')],
  }

  it('lịch cố định: đổi sang thứ khác thì so với khung của thứ đó (trước đây vẫn so với thứ cũ)', () => {
    expect(slotConflict(sch, fx('a', 1, '07:30', '11:30'))).toBeUndefined()
    expect(slotConflict(sch, fx('a', 2, '09:00', '10:00'))?.id).toBe('b')
    expect(slotConflict(sch, fx('a', 3, '09:00', '10:00'))).toBeUndefined()
    // Khác loại lịch không tính trùng; đổi loại thì so với khung cùng loại mới
    expect(slotConflict(sch, fx('a', 2, '19:30', '20:00'))).toBeUndefined()
    expect(slotConflict(sch, fx('a', 2, '19:30', '20:00', { kind: 'online' }))?.id).toBe('c')
    // Khung đang tắt không kiểm
    expect(slotConflict(sch, fx('a', 2, '09:00', '10:00', { enabled: false }))).toBeUndefined()
  })

  it('lịch linh hoạt: đổi ngày thì so với lịch của ngày mới', () => {
    expect(slotConflict(sch, fl('x', '2026-12-10', '08:00', '10:00'))).toBeUndefined()
    expect(slotConflict(sch, fl('x', '2026-12-11', '09:00', '11:00'))?.id).toBe('y')
    expect(slotConflict(sch, fl('new', '2026-12-10', '10:00', '11:00'))).toBeUndefined()
  })
})

describe('Ngày của lịch nghỉ / lịch linh hoạt', () => {
  it('bắt buộc chọn ngày; lịch mới không đặt vào ngày đã qua, lịch cũ đã qua vẫn sửa được', () => {
    expect(validateDay('', true, '2026-12-05')).toBe('Chọn ngày')
    expect(validateDay('2026-12-04', true, '2026-12-05')).toBe('Chọn ngày từ hôm nay trở đi')
    expect(validateDay('2026-12-05', true, '2026-12-05')).toBeNull()
    expect(validateDay('2026-12-01', false, '2026-12-05')).toBeNull()
  })
})
