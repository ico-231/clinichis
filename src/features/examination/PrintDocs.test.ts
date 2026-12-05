import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { OrderSheetDoc, PrescriptionDoc } from './PrintDocs'
import { rxIngredientNote, rxMissing, rxQuantity, rxUsageLine, type ExamDraft } from './examDraft'
import { rxSignature } from '@/store/rxLink'
import type { ParaclinicalOrderItem, Patient, PrescriptionItem, Visit } from '@/store/types'

const item = (p: Partial<PrescriptionItem>): PrescriptionItem => ({
  id: `rx_${p.drugId}`,
  drugId: 'dr01',
  name: 'Paracetamol 80mg',
  activeIngredient: 'Paracetamol',
  strength: '80mg',
  days: 3,
  doseUnit: 'Gói',
  morning: 1,
  noon: 0,
  afternoon: 1,
  evening: 0,
  quantity: 6,
  quantityUnit: 'Gói',
  usage: '',
  ...p,
})

const para = item({ usage: 'Uống sau ăn' })
const eyeDrop = item({ drugId: 'dr26', name: 'Tobramycin 0,3%', activeIngredient: 'Tobramycin', doseUnit: 'Giọt', noon: 1, evening: 1, days: 7, quantity: 1, quantityUnit: 'Lọ', usage: 'Nhỏ mắt' })

const visit = { id: 'v1', code: 'YMD202612040000001', date: '2026-12-04', doctorId: 'd1' } as Visit
const draft = (prescription: PrescriptionItem[], weightKg = '13') =>
  ({ vitals: { weightKg }, diagnoses: [], prescription, advice: '', followUpEnabled: false, followUpDate: '' }) as unknown as ExamDraft
const child: Patient = {
  id: 'p1',
  code: 'BN000001',
  fullName: 'NGUYỄN VĂN AN',
  dob: '2023-06-10',
  gender: 'male',
  phone: '0901234567',
  address: 'Phường Láng, Hà Nội',
  cccd: '001223000111',
  relative: { fullName: 'Trần Thị Bình', phone: '0907654321', dob: '', gender: 'female', relation: 'mother', address: '' },
  createdAt: '2026-01-01T00:00:00Z',
}

const text = (patient: Patient, d: ExamDraft) => renderToStaticMarkup(createElement(PrescriptionDoc, { visit, patient, draft: d })).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

describe('Đơn thuốc in theo TT 26/2025/TT-BYT', () => {
  it('dòng cách dùng có đường dùng + số lần / ngày + liều + số ngày', () => {
    expect(rxUsageLine(para)).toBe('Uống, ngày 2 lần — Sáng: 1 Gói, Chiều: 1 Gói × 3 ngày')
    expect(rxUsageLine(eyeDrop)).toBe('Nhỏ mắt, ngày 4 lần — Sáng: 1 Giọt, Trưa: 1 Giọt, Chiều: 1 Giọt, Tối: 1 Giọt × 7 ngày')
    // thuốc không còn trong danh mục: bỏ đường dùng, vẫn đủ phần còn lại
    expect(rxUsageLine(item({ drugId: 'khong-co' }))).toBe('Ngày 2 lần — Sáng: 1 Gói, Chiều: 1 Gói × 3 ngày')
  })

  it('số lượng một chữ số viết thêm số 0 phía trước', () => {
    expect([1, 6, 9, 10, 24].map(rxQuantity)).toEqual(['01', '06', '09', '10', '24'])
    expect(rxQuantity(0)).toBe('0')
  })

  it('trẻ dưới 72 tháng: số tháng tuổi, số định danh, họ tên bố / mẹ; dòng 05 ngày', () => {
    const t = text(child, draft([para, eyeDrop]))
    expect(t).toContain('(41 tháng)')
    expect(t).toContain('Số định danh / CCCD: 001223000111')
    expect(t).toContain('Họ tên bố / mẹ / người giám hộ: Trần Thị Bình (Mẹ)')
    expect(t).toContain('Cân nặng: 13 kg')
    expect(t).toContain('06 Gói')
    expect(t).toContain('01 Lọ')
    expect(t).toContain('Nhỏ mắt, ngày 4 lần')
    expect(t).toContain('trong 05 ngày kể từ ngày kê đơn')
    // ghi chú chỉ lặp lại đường dùng thì bỏ; ghi chú có thêm thông tin (thời điểm dùng) thì giữ
    expect(t).not.toContain('Ghi chú: Nhỏ mắt')
    expect(t).toContain('Ghi chú: Uống sau ăn')
  })

  it('trẻ dưới 72 tháng thiếu người thân: vẫn in dòng, để trống "—" cho bác sĩ thấy', () => {
    const t = text({ ...child, relative: undefined, cccd: undefined }, draft([para]))
    expect(t).toContain('Họ tên bố / mẹ / người giám hộ: —')
    expect(t).not.toContain('Số định danh')
  })

  it('người lớn: tuổi theo năm, giữ dòng "Người giám hộ" như cũ', () => {
    const t = text({ ...child, dob: '1990-03-02' }, draft([para]))
    expect(t).toContain('(36 tuổi)')
    expect(t).toContain('Người giám hộ: Trần Thị Bình')
    expect(t).not.toContain('bố / mẹ')
  })
})

describe('Tên thuốc trên đơn in (TT 26/2025 Điều 6 khoản 5)', () => {
  it('tên chung + hàm lượng thì không lặp hoạt chất; tên thương mại / nhiều hoạt chất thì ghi hoạt chất trong ngoặc', () => {
    expect(rxIngredientNote({ name: 'Paracetamol 250mg', activeIngredient: 'Paracetamol' })).toBe('')
    expect(rxIngredientNote({ name: 'Vitamin D3 400IU', activeIngredient: 'Cholecalciferol' })).toBe('Cholecalciferol')
    expect(rxIngredientNote({ name: 'Oresol 245', activeIngredient: 'Natri clorid; Kali clorid' })).toBe('Natri clorid; Kali clorid')
    expect(rxIngredientNote({ name: 'Amoxicillin + Acid clavulanic 250mg/31,25mg', activeIngredient: 'Amoxicillin; Acid clavulanic' })).toBe('Amoxicillin; Acid clavulanic')
  })
})

describe('Nhắc mục bắt buộc của đơn thuốc khi kê', () => {
  const dx = [{ code: 'J02.9', name: 'Viêm họng cấp' }]
  const d = (weightKg: string, diagnoses = dx) => ({ diagnoses, vitals: { weightKg } })

  it('bé dưới 72 tháng: thiếu cân nặng / người thân thì nhắc, đủ thì không; người lớn không nhắc hai mục này', () => {
    expect(rxMissing(child, visit.date, d('13'))).toEqual([])
    expect(rxMissing({ ...child, relative: undefined }, visit.date, d(' '))).toEqual([
      'cân nặng — bé dưới 72 tháng (nhập ở Chỉ số sinh hiệu)',
      'họ tên bố / mẹ / người giám hộ — bé dưới 72 tháng (bổ sung ở hồ sơ người bệnh)',
    ])
    // hồ sơ cũ chỉ có guardianName (chưa có khối người thân) vẫn tính là có
    expect(rxMissing({ ...child, relative: undefined, guardianName: 'Lê Văn Cường' }, visit.date, d('13'))).toEqual([])
    expect(rxMissing({ ...child, dob: '2020-12-04', relative: undefined }, visit.date, d(''))).toEqual([])
  })

  it('chưa có chẩn đoán: nhắc với mọi tuổi', () => {
    expect(rxMissing({ ...child, dob: '1990-03-02' }, visit.date, d('', []))).toEqual(['chẩn đoán (phần Chẩn đoán)'])
  })

  it('thuốc chưa có liều (cả 4 buổi bằng 0) hoặc số lượng 0: nhắc kèm tên thuốc', () => {
    const rx = (p: Partial<PrescriptionItem>) => ({ ...para, ...p })
    const withRx = (items: PrescriptionItem[]) => ({ ...d('13'), prescription: items })
    expect(rxMissing(child, visit.date, withRx([para]))).toEqual([])
    expect(rxMissing(child, visit.date, withRx([rx({ morning: 0, noon: 0, afternoon: 0, evening: 0, quantity: 0 })]))).toEqual([
      `liều dùng — ${para.name}`,
      `số lượng — ${para.name}`,
    ])
    expect(rxMissing(child, visit.date, withRx([rx({ quantity: 0 })]))).toEqual([`số lượng — ${para.name}`])
  })
})

describe('Mã đơn thuốc quốc gia trên đơn in (mô phỏng)', () => {
  const linkFor = (items: PrescriptionItem[]) => ({ code: 'DEMO1ab12cd3-c', at: '2026-12-04T03:00:00.000Z', by: 'BS', signature: rxSignature(items) })
  const print = (v: Visit, d: ExamDraft) => renderToStaticMarkup(createElement(PrescriptionDoc, { visit: v, patient: child, draft: d })).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

  it('đơn đã liên thông: in mã; đơn sửa sau khi liên thông: không in mã cũ', () => {
    const v = { ...visit, exam: { prescriptionLink: linkFor([para]) } } as Visit
    expect(print(v, draft([para]))).toContain('Mã đơn thuốc quốc gia (mô phỏng): DEMO1ab12cd3-c')
    expect(print(v, draft([para, eyeDrop]))).not.toContain('Mã đơn thuốc quốc gia')
    expect(print(visit, draft([para]))).not.toContain('Mã đơn thuốc quốc gia')
  })
})

describe('Phiếu chỉ định in ra', () => {
  const order = (id: string, name: string, performStatus?: ParaclinicalOrderItem['performStatus']) =>
    ({ id, name, serviceId: id, providerId: 'lab', providerName: 'Phòng xét nghiệm', providerAddress: '', quantity: 1, unitPrice: 100_000, performStatus }) as ParaclinicalOrderItem
  const sheet = (d: Partial<ExamDraft>) =>
    renderToStaticMarkup(createElement(OrderSheetDoc, { visit, patient: child, draft: { ...draft([]), labNote: '', reason: '', ...d } as ExamDraft }))
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')

  it('không in chỉ định đã huỷ / NB không đến; số thứ tự liền mạch', () => {
    const t = sheet({ orders: [order('o1', 'Công thức máu', 'cancelled'), order('o2', 'CRP định lượng'), order('o3', 'Siêu âm bụng', 'no_show')] })
    expect(t).not.toContain('Công thức máu')
    expect(t).not.toContain('Siêu âm bụng')
    expect(t).toContain('1 CRP định lượng')
  })

  it('chưa có chẩn đoán thì in lý do khám', () => {
    expect(sheet({ orders: [order('o2', 'CRP định lượng')], reason: 'Sốt 3 ngày' })).toContain('Lý do khám: Sốt 3 ngày')
    expect(sheet({ orders: [order('o2', 'CRP định lượng')], reason: 'Sốt 3 ngày', diagnoses: [{ code: 'J06.9', name: 'Nhiễm trùng đường hô hấp trên' }] as ExamDraft['diagnoses'] })).not.toContain('Lý do khám')
  })
})
