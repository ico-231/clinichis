import { describe, expect, it } from 'vitest'
import { comboQuantity } from './ParaclinicalOrderModal'
import type { ParaclinicalOrderItem } from '@/store/types'

const order = (id: string, quantity: number) =>
  ({ id, serviceId: 's', providerId: 'lab_internal', providerName: '', providerAddress: '', name: id, groupLabel: '', category: 'lab', unitPrice: 100_000, quantity, instruction: '' }) as ParaclinicalOrderItem

describe('Áp combo vào chỉ định đã có', () => {
  it('lấy số lượng lớn hơn, nhưng không đổi chỉ định đã khoá (đã thu / đang làm)', () => {
    expect(comboQuantity(order('a', 1), 2, new Map()).quantity).toBe(2)
    expect(comboQuantity(order('a', 3), 2, new Map()).quantity).toBe(3)
    const locked = new Map([['b', 'Đã thu tiền nên không bỏ được chỉ định này']])
    expect(comboQuantity(order('b', 1), 2, locked).quantity).toBe(1)
  })
})
