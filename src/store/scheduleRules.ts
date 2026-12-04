import type { LeaveSlot, Schedules, Visit } from './types'

/** Giờ "HH:mm" nằm trong khung [bắt đầu, kết thúc) */
const within = (time: string, start: string, end: string) => !!time && time >= start && time < end

/** Khung nghỉ đang bật (Lịch làm việc › Lịch nghỉ, ảnh 082–084) chứa ngày giờ khám này */
export function leaveAt(schedules: Pick<Schedules, 'leaves'> | undefined, date: string, time: string): LeaveSlot | undefined {
  return schedules?.leaves.find((l) => l.enabled && l.date === date && within(time, l.start, l.end))
}

/**
 * Lượt đã hẹn (Đã đăng ký / Chờ khám) rơi vào khung nghỉ: lịch nghỉ không tự huỷ lượt nào,
 * nên hộp Lịch nghỉ liệt kê để lễ tân báo lại người bệnh.
 */
export function visitsInLeave<T extends Pick<Visit, 'date' | 'time' | 'status'>>(visits: readonly T[], leave: Pick<LeaveSlot, 'date' | 'start' | 'end'>): T[] {
  return visits
    .filter((v) => v.date === leave.date && (v.status === 'registered' || v.status === 'waiting') && within(v.time, leave.start, leave.end))
    .sort((a, b) => a.time.localeCompare(b.time))
}
