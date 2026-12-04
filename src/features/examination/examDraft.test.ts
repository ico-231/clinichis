import { describe, expect, it } from 'vitest'
import { allergyTextFor, computeBmi, computeQuantity, doseSummary, mergeOrderStatus, serializeDraft, type ExamDraft } from './examDraft'
import { allergyConflict, drugById } from '@/store/drugCatalog'
import { RUNTIME, runtimeCode, seqDigitsFor } from '@/store/runtime'
import { emrCodeOf } from '../emr/emrData'
import type { ParaclinicalOrderItem, PrescriptionItem, Visit } from '@/store/types'

describe('tính toán khi khám', () => {
  it('chọn lại dịch vụ CLS đã bị huỷ / NB không đến thành chỉ định mới; chỉ định còn hiệu lực giữ trạng thái', () => {
    const base = { providerId: 'lab', providerName: '', providerAddress: '', groupLabel: '', category: 'lab', unitPrice: 1, quantity: 1, instruction: '' } as const
    const prev: ParaclinicalOrderItem[] = [
      { ...base, id: 'old_void', serviceId: 'crp', name: 'CRP', sentAt: 't', performStatus: 'no_show', resultStatus: 'waiting' },
      { ...base, id: 'old_ok', serviceId: 'cbc', name: 'CBC', sentAt: 't', performStatus: 'in_progress', resultStatus: 'waiting' },
    ]
    const next: ParaclinicalOrderItem[] = [
      { ...base, id: 'new_crp', serviceId: 'crp', name: 'CRP' },
      { ...base, id: 'new_cbc', serviceId: 'cbc', name: 'CBC' },
    ]
    const [crp, cbc] = mergeOrderStatus(prev, next)
    expect(crp.id).toBe('new_crp')
    expect(crp.performStatus).toBeUndefined()
    expect(crp.sentAt).toBeUndefined()
    expect(cbc.id).toBe('old_ok')
    expect(cbc.performStatus).toBe('in_progress')
    // Giữ nguyên chỉ định huỷ (cùng id) khi không chọn lại
    expect(mergeOrderStatus(prev, [prev[0]])[0].performStatus).toBe('no_show')
  })

  it('bản chụp "chưa lưu" bỏ qua kết quả CLS (ảnh nặng), vẫn nhận thay đổi của bác sĩ', () => {
    const base = { providerId: 'lab', providerName: '', providerAddress: '', groupLabel: '', category: 'imaging', unitPrice: 1, quantity: 1, instruction: '' } as const
    const order: ParaclinicalOrderItem = { ...base, id: 'o1', serviceId: 'xq', name: 'X-quang' }
    const withResult: ParaclinicalOrderItem = {
      ...order,
      result: { description: 'x', conclusion: 'y', recommendation: '', images: [{ id: 'i', name: 'a.jpg', type: 'image/jpeg', size: 9, dataUrl: 'data:image/jpeg;base64,' + 'A'.repeat(5000), at: 't' }], files: [], updatedAt: 't', by: 'u' },
    }
    const draft = { orders: [order], note: '' } as unknown as ExamDraft
    const snap = serializeDraft(draft)
    expect(serializeDraft({ ...draft, orders: [withResult] })).toBe(snap)
    expect(snap.length).toBeLessThan(1000)
    expect(serializeDraft({ ...draft, note: 'mới' } as ExamDraft)).not.toBe(snap)
    expect(serializeDraft({ ...draft, orders: [{ ...order, instruction: 'nhịn ăn' }] })).not.toBe(snap)
  })

  it('cảnh báo dị ứng dựa cả vào hồ sơ người bệnh, không chỉ ô dị ứng của phiếu khám', () => {
    const amox = drugById('dr06')!
    const note = allergyTextFor({ allergy: false, allergyNote: '' }, 'Penicillin')
    expect(note).toBe('Penicillin')
    expect(allergyConflict(amox, note)).toBe(true)
    expect(allergyTextFor({ allergy: true, allergyNote: 'Penicillin' }, 'penicillin')).toBe('Penicillin')
    expect(allergyTextFor({ allergy: true, allergyNote: 'Sữa bò' }, 'Penicillin')).toBe('Sữa bò; Penicillin')
    expect(allergyTextFor({ allergy: false, allergyNote: 'cũ' }, undefined)).toBe('')
  })

  it('BMI = cân nặng / (chiều cao m)^2, chấp nhận dấu phẩy', () => {
    expect(computeBmi('68', '8,2')).toBe('17.7')
    expect(computeBmi('', '20')).toBe('')
  })

  it('số lượng thuốc = số ngày × tổng liều/ngày (làm tròn lên)', () => {
    expect(computeQuantity({ days: 3, morning: 1, noon: 0, afternoon: 1, evening: 0 })).toBe(6)
    expect(computeQuantity({ days: 5, morning: 0.5, noon: 0, afternoon: 0.5, evening: 0 })).toBe(5)
    expect(computeQuantity({ days: 3, morning: 0.5, noon: 0, afternoon: 0, evening: 0 })).toBe(2)
    // lỗi số thực: 0,2 + 0,2 + 0,2 = 0,6000000000000001 ⇒ × 5 ngày không được làm tròn lên 4
    expect(computeQuantity({ days: 5, morning: 0.2, noon: 0.2, afternoon: 0.2, evening: 0 })).toBe(3)
    expect(computeQuantity({ days: 7, morning: 0.1, noon: 0.1, afternoon: 0.1, evening: 0 })).toBe(3)
    expect(computeQuantity({ days: 7, morning: 0.3, noon: 0, afternoon: 0.3, evening: 0.3 })).toBe(7)
  })

  it('diễn giải liều cho bản in', () => {
    const item = { morning: 1, noon: 0, afternoon: 1.5, evening: 0, doseUnit: 'Gói' } as PrescriptionItem
    expect(doseSummary(item)).toBe('Sáng: 1 Gói, Chiều: 1,5 Gói')
  })
})

describe('mã khám / mã bệnh án', () => {
  it('mã khám theo tiền tố và độ dài cấu hình', () => {
    expect(runtimeCode('2026-11-17', 12)).toBe('YMD2026111700000012')
    const saved = { ...RUNTIME }
    Object.assign(RUNTIME, { codePrefix: 'PKN', seqDigits: 4 })
    expect(runtimeCode('2026-11-17', 12)).toBe('PKN202611170012')
    Object.assign(RUNTIME, saved)
  })

  it('phần số thứ tự dài đúng "Độ dài tối thiểu" (ảnh 042: độ dài 8 → YMD20261113 + 00000003)', () => {
    expect(seqDigitsFor(8)).toBe(8)
    expect(seqDigitsFor(undefined)).toBe(8)
    expect(seqDigitsFor(4)).toBe(4)
    expect(seqDigitsFor(20)).toBe(11)
    expect(seqDigitsFor(2)).toBe(4)
  })

  it('mã bệnh án yy.mm.dd.STT', () => {
    expect(emrCodeOf({ date: '2026-11-13', queueNumber: 3 } as Visit)).toBe('26.11.13.000003')
  })
})
