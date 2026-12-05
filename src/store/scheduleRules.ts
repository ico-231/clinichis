import type { LeaveSlot, ScheduleKind, Schedules, Visit } from './types'

/** Giờ "HH:mm" nằm trong khung [bắt đầu, kết thúc) */
const within = (time: string, start: string, end: string) => !!time && time >= start && time < end

/** Ngày của lịch nghỉ / lịch linh hoạt: bắt buộc; lịch mới không đặt vào ngày đã qua (như ô lịch tháng) */
export function validateDay(date: string | undefined, isNew: boolean, today: string) {
  if (!date) return 'Chọn ngày'
  if (isNew && date < today) return 'Chọn ngày từ hôm nay trở đi'
  return null
}

/** Hai khung giờ [bắt đầu, kết thúc) chồng lên nhau */
const overlap = (a: { start: string; end: string }, b: { start: string; end: string }) => a.start < b.end && b.start < a.end

/**
 * Khung giờ đang bật khác trùng giờ với khung đang sửa — tính theo thứ / ngày / loại lịch ĐANG CHỌN trong hộp
 * (đổi sang thứ khác thì so với các khung của thứ đó): lịch cố định cùng thứ, cùng loại; lịch linh hoạt cùng ngày.
 */
export function slotConflict(
  sch: Pick<Schedules, 'fixed' | 'flexible'>,
  s: { id: string; start: string; end: string; enabled: boolean; kind: ScheduleKind; weekday?: number; date?: string },
) {
  if (!s.enabled) return undefined
  const pool: { id: string; start: string; end: string }[] =
    s.date !== undefined
      ? sch.flexible.filter((f) => f.enabled && f.date === s.date)
      : sch.fixed.filter((f) => f.enabled && f.weekday === s.weekday && f.kind === s.kind)
  return pool.find((o) => o.id !== s.id && overlap(o, s))
}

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
