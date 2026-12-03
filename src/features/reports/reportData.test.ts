import { describe, expect, it } from 'vitest'
import { netOf, revenueEntries } from './reportData'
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
