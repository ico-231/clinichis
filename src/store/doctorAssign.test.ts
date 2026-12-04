import { describe, expect, it } from 'vitest'
import { doctorsForService, pickDoctor } from './doctorAssign'
import { createSeedState } from './seed'
import type { Doctor, VisitStatus } from './types'

const D = '2026-12-04'
const v = (doctorId: string, status: VisitStatus = 'waiting', extra: { date?: string; visitKind?: 'Lịch khám' | 'Cận lâm sàng' } = {}) => ({
  date: extra.date ?? D,
  doctorId,
  status,
  visitKind: extra.visitKind,
})

describe('Giao bác sĩ khi tiếp nhận — chia đều theo công khám', () => {
  it('công khám chuyên khoa vào bác sĩ chuyên khoa đó, công khám khác vào bác sĩ Nhi tổng quát', () => {
    expect(doctorsForService('s4').map((d) => d.id)).toEqual(['d3'])
    expect(doctorsForService('s5').map((d) => d.id)).toEqual(['d4'])
    expect(doctorsForService('s7').map((d) => d.id)).toEqual(['d5'])
    for (const s of ['s0', 's1', 's2', 's3', 's6', 'dich-vu-moi']) expect(doctorsForService(s).map((d) => d.id)).toEqual(['d1', 'd2'])
  })

  it('chọn bác sĩ còn ít lượt chưa khám xong nhất trong ngày', () => {
    expect(pickDoctor('s1', D, []).id).toBe('d1')
    expect(pickDoctor('s1', D, [v('d1')]).id).toBe('d2')
    expect(pickDoctor('s1', D, [v('d1'), v('d2', 'in_progress'), v('d2', 'registered')]).id).toBe('d1')
    // Hô hấp chỉ có một bác sĩ: đông mấy cũng vào bác sĩ đó
    expect(pickDoctor('s4', D, [v('d3'), v('d3')]).id).toBe('d3')
  })

  it('không tính lượt đã huỷ, lượt ngày khác, lượt chỉ làm cận lâm sàng; đã khám xong thì không còn chờ', () => {
    const list = [v('d1', 'cancelled'), v('d1', 'waiting', { date: '2026-12-05' }), v('d1', 'waiting', { visitKind: 'Cận lâm sàng' })]
    expect(pickDoctor('s1', D, list).id).toBe('d1')
    // d1 đã khám xong 2, d2 còn 1 người chờ → vào d1
    expect(pickDoctor('s1', D, [v('d1', 'done'), v('d1', 'done'), v('d2')]).id).toBe('d1')
  })

  it('số người chờ bằng nhau: vào bác sĩ ít lượt trong ngày hơn', () => {
    expect(pickDoctor('s1', D, [v('d1', 'done'), v('d1'), v('d2')]).id).toBe('d2')
  })

  it('liên tiếp nhiều bé cùng công khám thì chia luân phiên', () => {
    const visits: ReturnType<typeof v>[] = []
    const got: string[] = []
    for (let i = 0; i < 4; i++) {
      const d = pickDoctor('s1', D, visits)
      got.push(d.id)
      visits.push(v(d.id))
    }
    expect(got).toEqual(['d1', 'd2', 'd1', 'd2'])
  })

  it('không còn bác sĩ đúng chuyên khoa thì chọn trong cả danh sách', () => {
    const only: Doctor[] = [{ id: 'x1', title: 'BS', name: 'A', specialty: 'Nhi tổng quát', defaultRoomId: 'r1' }]
    expect(pickDoctor('s4', D, [], only).id).toBe('x1')
  })

  it('dữ liệu mẫu gán bác sĩ đúng nhóm công khám', () => {
    const s = createSeedState()
    for (const visit of s.visits) expect(doctorsForService(visit.serviceId).map((d) => d.id)).toContain(visit.doctorId)
  })
})
