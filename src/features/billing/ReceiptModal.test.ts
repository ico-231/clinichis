import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SalesReceiptDoc } from './ReceiptModal'
import type { Patient, PaymentRecord, Visit } from '@/store/types'

const visit = { id: 'v1', code: 'YMD202612010000003', date: '2026-12-01', doctorId: 'd1' } as Visit
const patient = { id: 'p1', code: 'BN000001', fullName: 'NGUYỄN VĂN AN', dob: '2020-06-10', gender: 'male', phone: '0901234567', address: 'Phường Láng, Hà Nội', createdAt: '2026-01-01T00:00:00Z' } as Patient
const receipt: PaymentRecord = {
  id: 'pay1',
  kind: 'payment',
  amount: 250_000,
  method: 'cash',
  at: '2026-12-01T02:30:00.000Z',
  code: 'YMD20261201000001',
  lines: [
    { kind: 'consultation', refId: 'ck', name: 'Khám nhi', unit: 'Lần', quantity: 1, unitPrice: 150_000, discount: 0 },
    { kind: 'paraclinical', refId: 'o1', name: 'Công thức máu', unit: 'Lần', quantity: 1, unitPrice: 100_000, discount: 0 },
  ],
  cashier: 'Thu ngân A',
}

const text = () => renderToStaticMarkup(createElement(SalesReceiptDoc, { visit, patient, receipt })).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

describe('Phiếu bán hàng in ra', () => {
  it('ghi thời gian thu tiền của phiếu (in lại phiếu cũ không lấy ngày in) và số tiền bằng chữ', () => {
    const t = text()
    // 02:30 UTC = 09:30 giờ Việt Nam (bộ test chạy theo giờ máy; chỉ kiểm phần ngày)
    expect(t).toContain('Thời gian thu:')
    expect(t).toMatch(/Thời gian thu: [^·]*01\/12\/2026/)
    expect(t).toContain('Bằng chữ: Hai trăm năm mươi nghìn đồng')
    expect(t).toContain('250.000')
  })
})
