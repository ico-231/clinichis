import { describe, expect, it } from 'vitest'
import { buildOrderGroups, groupPayLabel, groupPerformTargets, performChoices } from './clsData'
import type { Patient, Visit } from '@/store/types'
import type { ParaclinicalOrderItem } from '@/store/types'

const o = (id: string, patch: Partial<ParaclinicalOrderItem> = {}): ParaclinicalOrderItem => ({
  id,
  serviceId: `svc_${id}`,
  providerId: 'lab_internal',
  providerName: 'Lab nội bộ',
  providerAddress: '',
  name: id,
  groupLabel: '',
  category: 'lab',
  unitPrice: 100_000,
  quantity: 1,
  instruction: '',
  ...patch,
})

describe('Trạng thái thực hiện CLS', () => {
  it('đã có kết quả thì chỉ còn "Hoàn thành"', () => {
    expect(performChoices(o('a', { resultStatus: 'has_result', performStatus: 'done' }))).toEqual(['done'])
    expect(performChoices(o('b'))).toContain('cancelled')
  })

  it('huỷ cả phiếu không đụng chỉ định đã làm xong / đã có kết quả / đã huỷ', () => {
    const items = [
      o('pending'),
      o('doing', { performStatus: 'in_progress' }),
      o('done', { performStatus: 'done' }),
      o('result', { performStatus: 'done', resultStatus: 'has_result' }),
      o('void', { performStatus: 'cancelled' }),
    ]
    expect(groupPerformTargets(items, 'cancelled').map((x) => x.id)).toEqual(['pending', 'doing'])
    expect(groupPerformTargets(items, 'no_show').map((x) => x.id)).toEqual(['pending', 'doing'])
    // Về "Chờ thực hiện": không kéo chỉ định đã có kết quả về
    expect(groupPerformTargets(items, 'pending').map((x) => x.id)).toEqual(['doing', 'done'])
    expect(groupPerformTargets(items, 'done').map((x) => x.id)).toEqual(['pending', 'doing'])
  })
})

describe('Phiếu chỉ định (danh sách CLS / Báo cáo CLS)', () => {
  const patient = { id: 'p1', fullName: 'Bé A' } as Patient
  const visit = (orders: ParaclinicalOrderItem[], payments: Visit['payments'] = []) =>
    ({ id: 'v1', code: 'YMD202612030000001', status: 'in_progress', paymentStatus: 'unpaid', consultationFee: 0, paraclinicalOrders: orders, payments }) as unknown as Visit
  const sent = { sentAt: '2026-12-03T02:00:00.000Z' }

  it('tổng tiền bỏ chỉ định huỷ / NB không đến chưa thu; phiếu có 1 chỉ định huỷ vẫn "Đã thanh toán" khi phần còn lại đã thu', () => {
    const v = visit([o('a', { ...sent }), o('b', { ...sent, performStatus: 'cancelled' })], [
      { id: 'p', kind: 'payment', amount: 100_000, method: 'cash', at: sent.sentAt, lines: [{ kind: 'paraclinical', refId: 'a', name: 'a', unit: 'Lần', quantity: 1, unitPrice: 100_000, discount: 0 }] },
    ])
    const [g] = buildOrderGroups([{ visit: v, patient }], 'lab')
    expect(g.total).toBe(100_000)
    expect(g.paid).toBe(true)
    expect(groupPayLabel(g)).toBe('Đã thanh toán')
  })

  it('phiếu xét nghiệm và phiếu CĐHA của cùng lượt có mã khác nhau (đánh số chung trong lượt)', () => {
    const v = visit([o('x', { ...sent, category: 'imaging' }), o('l', { ...sent, category: 'lab' }), o('s', { ...sent, category: 'lab', providerId: 'lab_sat', providerName: 'Lab vệ tinh' })])
    const codes = [...buildOrderGroups([{ visit: v, patient }], 'imaging'), ...buildOrderGroups([{ visit: v, patient }], 'lab')].map((g) => g.code)
    expect(codes).toEqual(['I202612030000001', 'I202612030000001-2', 'I202612030000001-3'])
  })

  it('phiếu toàn chỉ định huỷ chưa thu: tổng 0, "Không tính tiền"', () => {
    const [g] = buildOrderGroups([{ visit: visit([o('a', { ...sent, performStatus: 'no_show' })]), patient }], 'lab')
    expect(g.total).toBe(0)
    expect(groupPayLabel(g)).toBe('Không tính tiền')
  })
})
