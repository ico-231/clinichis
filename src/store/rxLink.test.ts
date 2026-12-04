import { describe, expect, it } from 'vitest'
import { isFacilityCode, nationalRxCode, rxLinkBlock, rxLinkState, rxSignature } from './rxLink'
import type { PrescriptionItem } from './types'

const it1 = { id: 'a', drugId: 'dr01', name: 'Paracetamol', activeIngredient: '', strength: '', days: 3, doseUnit: 'Gói', morning: 1, noon: 0, afternoon: 1, evening: 0, quantity: 6, quantityUnit: 'Gói', usage: 'Uống' } as PrescriptionItem

describe('Liên thông đơn thuốc quốc gia (mô phỏng)', () => {
  it('mã đơn 14 ký tự: 5 ký tự mã cơ sở + 7 ký tự ngẫu nhiên + "-c"', () => {
    const code = nationalRxCode('DEMO1', () => 0.5)
    expect(code).toHaveLength(14)
    expect(code).toMatch(/^DEMO1[a-z0-9]{7}-c$/)
  })

  it('mã cơ sở phải đủ 5 chữ / số', () => {
    expect(['DEMO1', '79001'].map(isFacilityCode)).toEqual([true, true])
    expect(['', '7900', '790011', '79 01'].map(isFacilityCode)).toEqual([false, false, false, false])
  })

  it('đơn sửa sau khi liên thông (đổi liều / số ngày / thêm thuốc) ⇒ "stale"; đổi id dòng thì không', () => {
    const link = { code: 'x', at: '', by: '', signature: rxSignature([it1]) }
    expect(rxLinkState({ prescription: [it1] })).toBe('none')
    expect(rxLinkState({ prescription: [{ ...it1, id: 'khac' }], prescriptionLink: link })).toBe('linked')
    expect(rxLinkState({ prescription: [{ ...it1, days: 5 }], prescriptionLink: link })).toBe('stale')
    expect(rxLinkState({ prescription: [it1, it1], prescriptionLink: link })).toBe('stale')
  })

  it('lý do chưa liên thông được: huỷ / chưa có thuốc / chưa khai mã cơ sở / đơn thiếu mục', () => {
    const ok = { status: 'done' as const, facilityCode: 'DEMO1', items: 1, missing: [] }
    expect(rxLinkBlock(ok)).toBeNull()
    expect(rxLinkBlock({ ...ok, status: 'cancelled' })).toMatch(/đã huỷ/)
    expect(rxLinkBlock({ ...ok, items: 0 })).toMatch(/chưa có thuốc/)
    expect(rxLinkBlock({ ...ok, facilityCode: '' })).toMatch(/Mã liên thông cơ sở/)
    expect(rxLinkBlock({ ...ok, missing: ['chẩn đoán'] })).toBe('Đơn thuốc còn thiếu: chẩn đoán.')
  })
})
