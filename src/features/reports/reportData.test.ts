import { describe, expect, it } from 'vitest'
import { groupUnpaid, netOf, revenueEntries, unpaidReportLines } from './reportData'
import type { Visit } from '@/store/types'

const visit = (payments: Visit['payments'], consultationFee?: number) => ({ id: 'v1', payments, consultationFee }) as Visit

const at = '2026-11-20T02:00:00.000Z'
const ckLine = (price: number) => ({ kind: 'consultation' as const, refId: 'ck', name: 'Công khám', unit: 'Lần', quantity: 1, unitPrice: price, discount: 0 })
const clsLine = (id: string, price: number) => ({ kind: 'paraclinical' as const, refId: id, name: id, unit: 'Lần', quantity: 1, unitPrice: price, discount: 0 })
const sumOf = (es: ReturnType<typeof revenueEntries>, k: 'consultation' | 'paraclinical') => es.reduce((s, e) => s + e[k], 0)

describe('revenueEntries', () => {
  it('hoàn tiền được chia theo tỉ lệ công khám / CLS đã thu', () => {
    const v = visit([
      {
        id: 'p1',
        kind: 'payment',
        amount: 400_000,
        method: 'cash',
        at: '2026-11-20T02:00:00.000Z',
        lines: [
          { kind: 'consultation', refId: 'ck', name: 'Công khám', unit: 'Lần', quantity: 1, unitPrice: 100_000, discount: 0 },
          { kind: 'paraclinical', refId: 'o1', name: 'Siêu âm', unit: 'Lần', quantity: 1, unitPrice: 300_000, discount: 0 },
        ],
      },
      { id: 'r1', kind: 'refund', amount: 400_000, method: 'cash', at: '2026-11-20T03:00:00.000Z' },
    ])
    const [pay, refund] = revenueEntries([v])
    expect(pay).toMatchObject({ consultation: 100_000, paraclinical: 300_000 })
    expect(refund).toMatchObject({ consultation: -100_000, paraclinical: -300_000 })
    expect(netOf(pay) + netOf(refund)).toBe(0)
  })

  it('phiếu cũ không có dòng: tính vào công khám', () => {
    const [e] = revenueEntries([visit([{ id: 'p', kind: 'payment', amount: 150_000, method: 'cash', at: '2026-11-20T02:00:00.000Z' }])])
    expect(e).toMatchObject({ consultation: 150_000, paraclinical: 0 })
  })

  it('thu thiếu lúc tiếp nhận (phiếu không dòng) rồi thu nốt có "đã tạm thu": công khám không tính hai lần, CLS không âm', () => {
    // CK 150k, đã tạm thu 80k (không dòng); sau đó thu nốt dòng CK có trừ 80k đã tạm thu
    const es = revenueEntries([
      visit(
        [
          { id: 'p1', kind: 'payment', amount: 80_000, method: 'cash', at },
          { id: 'p2', kind: 'payment', amount: 70_000, method: 'cash', at, lines: [ckLine(150_000)], prepaid: 80_000 },
        ],
        150_000,
      ),
    ])
    expect(sumOf(es, 'consultation')).toBe(150_000)
    expect(sumOf(es, 'paraclinical')).toBe(0)
    es.forEach((e) => expect(e.paraclinical).toBeGreaterThanOrEqual(0))
  })

  it('tạm thu không dòng vượt phí công khám: phần dư là CLS', () => {
    // CK 150k + CLS 200k; tạm thu 200k không dòng, sau đó thu nốt dòng CLS 200k trừ 50k đã tạm thu
    const es = revenueEntries([
      visit(
        [
          { id: 'p1', kind: 'payment', amount: 200_000, method: 'cash', at },
          { id: 'p2', kind: 'payment', amount: 150_000, method: 'cash', at, lines: [clsLine('o1', 200_000)], prepaid: 50_000 },
        ],
        150_000,
      ),
    ])
    expect(sumOf(es, 'consultation')).toBe(150_000)
    expect(sumOf(es, 'paraclinical')).toBe(200_000)
  })

  it('giảm giá tổng trừ vào công khám trước, hoàn tiền chia theo tỉ lệ đã thu', () => {
    const es = revenueEntries([
      visit(
        [
          { id: 'p1', kind: 'payment', amount: 280_000, method: 'cash', at, lines: [ckLine(100_000), clsLine('o1', 200_000)], discount: 20_000 },
          { id: 'r1', kind: 'refund', amount: 280_000, method: 'cash', at },
        ],
        100_000,
      ),
    ])
    expect(es[0]).toMatchObject({ consultation: 80_000, paraclinical: 200_000 })
    expect(es[1]).toMatchObject({ consultation: -80_000, paraclinical: -200_000 })
  })
})

describe('Dịch vụ chưa thu', () => {
  it('trừ phần đã tạm thu: tổng các dòng bằng số còn lại của lượt', () => {
    // CK 150k, đã tạm thu 80k (phiếu không dòng) => còn 70k
    const v = {
      id: 'v1',
      serviceId: 's1',
      consultationFee: 150_000,
      fee: 150_000,
      paymentStatus: 'partial',
      paraclinicalOrders: [],
      payments: [{ id: 'p1', kind: 'payment', amount: 80_000, method: 'cash', at }],
    } as unknown as Visit
    const lines = unpaidReportLines(v)
    expect(lines.map((l) => l.name)).toContain('Đã tạm thu trước')
    expect(lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0)).toBe(70_000)
  })

  it('lượt đã thu đủ: không có dòng nào', () => {
    const v = { id: 'v2', serviceId: 's1', consultationFee: 150_000, fee: 150_000, paymentStatus: 'paid', paraclinicalOrders: [], payments: [{ id: 'p', kind: 'payment', amount: 150_000, method: 'cash', at }] } as unknown as Visit
    expect(unpaidReportLines(v)).toEqual([])
  })
})

describe('groupUnpaid — Ngày › Bác sĩ › Người bệnh (ảnh 142)', () => {
  const line = (unitPrice: number, quantity = 1) => ({ kind: 'consultation', refId: 'x', name: 'Khám', unit: 'Lượt', unitPrice, quantity, discount: 0 }) as const
  const it_ = (date: string, doctorId: string, pid: string, price: number) => ({ visit: { date, doctorId }, patient: { id: pid }, line: line(price) })
  it('ngày mới nhất trước; tổng tiền và số người bệnh từng cấp; hai lượt cùng bé gộp một nhóm', () => {
    const g = groupUnpaid([
      it_('2026-12-03', 'd1', 'p1', 100_000),
      it_('2026-12-04', 'd1', 'p1', 150_000),
      it_('2026-12-04', 'd1', 'p1', 50_000),
      it_('2026-12-04', 'd1', 'p2', 80_000),
      it_('2026-12-04', 'd2', 'p3', 20_000),
    ])
    expect(g.map((d) => d.date)).toEqual(['2026-12-04', '2026-12-03'])
    expect(g[0]).toMatchObject({ total: 300_000, patients: 3 })
    expect(g[0].doctors.map((d) => [d.doctorId, d.total, d.patients])).toEqual([['d1', 280_000, 2], ['d2', 20_000, 1]])
    expect(g[0].doctors[0].byPatient.map((p) => [p.patient.id, p.total, p.items.length])).toEqual([['p1', 200_000, 2], ['p2', 80_000, 1]])
  })
})

describe('Doanh thu — phiếu hoàn theo dòng (Q-4)', () => {
  it('hoàn công khám, giữ xét nghiệm: phần hoàn trừ đúng vào công khám, không chia tỉ lệ; không tính là giảm giá', () => {
    const ck = { kind: 'consultation', refId: 'ck', name: 'Khám', unit: 'Lần', quantity: 1, unitPrice: 150_000, discount: 0 } as const
    const xn = { kind: 'paraclinical', refId: 'a', name: 'XN', unit: 'Lần', quantity: 1, unitPrice: 90_000, discount: 0 } as const
    const v = {
      id: 'v9',
      serviceId: 's1',
      consultationFee: 150_000,
      fee: 240_000,
      paymentStatus: 'paid',
      paraclinicalOrders: [],
      payments: [
        { id: 'p1', kind: 'payment', amount: 240_000, method: 'cash', at, lines: [ck, xn] },
        { id: 'p2', kind: 'refund', amount: 150_000, method: 'cash', at, lines: [ck] },
      ],
    } as unknown as Visit
    const [pay, ref] = revenueEntries([v])
    expect([pay.consultation, pay.paraclinical]).toEqual([150_000, 90_000])
    expect([ref.consultation, ref.paraclinical, ref.discount]).toEqual([-150_000, 0, 0])
  })
})
