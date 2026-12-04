import { describe, expect, it } from 'vitest'
import { findOpenVisit } from './visitFlow'
import type { Visit } from '@/store/types'

const v = (id: string, patientId: string, date: string, status: Visit['status']) => ({ id, patientId, date, status })

describe('findOpenVisit — bé đã có lượt chưa khám xong trong ngày', () => {
  const visits = [
    v('a', 'p1', '2026-12-04', 'done'),
    v('b', 'p1', '2026-12-04', 'cancelled'),
    v('c', 'p2', '2026-12-04', 'waiting'),
    v('d', 'p1', '2026-12-05', 'registered'),
  ]

  it('lượt đã khám / đã huỷ, lượt ngày khác, người khác: không tính', () => {
    expect(findOpenVisit(visits, 'p1', '2026-12-04')).toBeUndefined()
  })

  it('Đã đăng ký / Chờ khám / Đang khám cùng ngày: trả về lượt đó', () => {
    expect(findOpenVisit(visits, 'p1', '2026-12-05')?.id).toBe('d')
    expect(findOpenVisit(visits, 'p2', '2026-12-04')?.id).toBe('c')
    expect(findOpenVisit([...visits, v('e', 'p1', '2026-12-04', 'in_progress')], 'p1', '2026-12-04')?.id).toBe('e')
  })
})
