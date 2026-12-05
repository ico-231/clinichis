/**
 * Test luồng nghiệp vụ đầu-cuối trên store thật (reducer + thao tác), không cần trình duyệt:
 * tiếp nhận → khám → chỉ định CLS → thu tiền → làm CLS → kết thúc / huỷ / hoàn tiền.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { adoptSavedState, canCancelVisit, checkInDateBlock, createActions, reducer, type Action, type ClinicActions } from './storeLogic'
import { createSeedState } from './seed'
import { paidAmount, paidLineKeys, prepaidCredit, receiptRefund, refundableLines, remainingAmount, unpaidLines } from './billing'
import { todayISO } from '@/lib/date'
import { draftFromVisit, draftToVisitPatch } from '@/features/examination/examDraft'
import { rxLinkState } from './rxLink'
import type { ClinicState, ExamRecord, ParaclinicalOrderItem, PatientInput, PrescriptionItem, VisitInput } from './types'

let state: ClinicState
let actions: ClinicActions

/** Giống ClinicProvider: dispatch chạy reducer đồng bộ, getState luôn trả bản mới nhất */
function makeStore(initial: ClinicState) {
  state = initial
  const dispatch = (a: Action) => {
    state = reducer(state, a)
  }
  actions = createActions(dispatch, () => state)
}

const patientInput = (patch: Partial<PatientInput> = {}): PatientInput => ({
  fullName: '  Bé Thử Nghiệm  ',
  dob: '2022-05-01',
  gender: 'female',
  phone: '0900000001',
  address: '',
  ...patch,
})

const visitInput = (patch: Partial<VisitInput> = {}): VisitInput => ({
  date: todayISO(),
  time: '08:00',
  serviceId: 's1',
  consultationFee: 150_000,
  fee: 150_000,
  doctorId: 'd1',
  roomId: 'r1',
  category: 'walk_in',
  source: 'direct',
  reason: ' Sốt ',
  note: '',
  checkInNow: true,
  payNow: false,
  payMethod: 'cash',
  ...patch,
})

const order = (id: string, price: number, patch: Partial<ParaclinicalOrderItem> = {}): ParaclinicalOrderItem => ({
  id,
  serviceId: `svc_${id}`,
  providerId: 'lab_internal',
  providerName: 'Lab nội bộ',
  providerAddress: '',
  name: `CLS ${id}`,
  groupLabel: '',
  category: 'lab',
  unitPrice: price,
  quantity: 1,
  instruction: '',
  ...patch,
})

const visitOf = (id: string) => state.visits.find((v) => v.id === id)!

beforeEach(() => makeStore(createSeedState()))

describe('Tiếp nhận', () => {
  it('tạo hồ sơ + lượt khám: mã BN tăng dần, tên đã cắt khoảng trắng, chờ khám, chưa thu', () => {
    const before = state.patients.length
    const { patient, visit } = actions.registerNewPatient(patientInput(), visitInput())
    expect(state.patients).toHaveLength(before + 1)
    expect(patient.fullName).toBe('Bé Thử Nghiệm')
    expect(patient.code).toMatch(/^BN\d{6}$/)
    const maxOld = Math.max(...state.patients.filter((p) => p.id !== patient.id).map((p) => Number(p.code.slice(2))))
    expect(Number(patient.code.slice(2))).toBe(maxOld + 1)
    expect(visit.status).toBe('waiting')
    expect(visit.checkedInAt).toBeTruthy()
    expect(visit.paymentStatus).toBe('unpaid')
    expect(visit.reason).toBe('Sốt')
    expect(visit.patientType).toBe('new')
  })

  it('số thứ tự trong ngày tăng liên tiếp và mã khám không trùng', () => {
    const a = actions.registerNewPatient(patientInput(), visitInput()).visit
    const b = actions.registerNewPatient(patientInput({ fullName: 'Bé B', phone: '0900000002' }), visitInput()).visit
    expect(b.queueNumber).toBe(a.queueNumber + 1)
    expect(b.code).not.toBe(a.code)
  })

  it('thu đủ ngay khi tiếp nhận: phiếu có dòng công khám + CLS, trạng thái Đã thu', () => {
    const orders = [order('x', 100_000)]
    const { visit } = actions.registerNewPatient(patientInput(), visitInput({ paraclinicalOrders: orders, fee: 250_000, payNow: true }))
    expect(visit.fee).toBe(250_000)
    expect(visit.paymentStatus).toBe('paid')
    expect(visit.payments).toHaveLength(1)
    expect(visit.payments[0].code).toBeTruthy()
    expect(visit.payments[0].lines?.map((l) => l.kind)).toEqual(['consultation', 'paraclinical'])
    expect(unpaidLines(visitOf(visit.id))).toHaveLength(0)
  })

  it('thu một phần khi tiếp nhận => Thu một phần, còn nợ đúng số', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput({ payNow: true, paidAmountNow: 50_000 }))
    expect(visit.paymentStatus).toBe('partial')
    expect(remainingAmount(visit)).toBe(100_000)
  })

  it('lượt 0đ không thu => Không thanh toán, không sinh dòng công khám 0đ', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput({ serviceId: 's0', consultationFee: 0, fee: 0 }))
    expect(visit.paymentStatus).toBe('none')
    expect(unpaidLines(visit)).toHaveLength(0)
  })

  it('xác nhận thu trên lượt 0đ: không sinh phiếu thu 0đ, trạng thái Không thanh toán', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput({ serviceId: 's0', consultationFee: 0, fee: 0, payNow: true, paidAmountNow: 0 }))
    expect(visit.payments).toEqual([])
    expect(visit.paymentStatus).toBe('none')
  })

  it('đặt lịch ngày tới ở quầy là lịch đặt trước (hiện trong Lịch hẹn); trong ngày vẫn là tại phòng khám', () => {
    const tomorrow = new Date(Date.now() + 86_400_000).toLocaleDateString('sv')
    const later = actions.registerNewPatient(patientInput(), visitInput({ date: tomorrow, checkInNow: false })).visit
    expect(later.category).toBe('booked')
    const now = actions.registerNewPatient(patientInput({ phone: '0900000003' }), visitInput()).visit
    expect(now.category).toBe('walk_in')
  })

  it('đặt lịch (không tiếp nhận ngay) => Đã đăng ký, chưa có giờ check-in', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput({ checkInNow: false }))
    expect(visit.status).toBe('registered')
    expect(visit.checkedInAt).toBeUndefined()
  })

  it('chỉ định nhập ở quầy được gửi tới phòng CLS khi tiếp nhận (lượt đặt trước thì gửi lúc tiếp nhận)', () => {
    const now = actions.registerNewPatient(patientInput(), visitInput({ paraclinicalOrders: [order('a', 200_000)], fee: 350_000 })).visit
    expect(now.paraclinicalOrders![0].sentAt).toBeTruthy()
    expect(now.paraclinicalOrders![0].resultStatus).toBe('waiting')
    const later = actions.registerNewPatient(patientInput({ phone: '0900000002' }), visitInput({ checkInNow: false, paraclinicalOrders: [order('b', 200_000)], fee: 350_000 })).visit
    expect(later.status).toBe('registered')
    expect(later.paraclinicalOrders![0].sentAt).toBeUndefined()
    actions.setVisitStatus(later.id, 'waiting')
    expect(visitOf(later.id).paraclinicalOrders![0].sentAt).toBeTruthy()
    expect(visitOf(later.id).paraclinicalOrders![0].resultStatus).toBe('waiting')
  })

  it('thêm lượt cho bệnh cũ: patientType returning và cập nhật thông tin hồ sơ', () => {
    const p = state.patients[0]
    const v = actions.registerVisit(p.id, visitInput(), { phone: '0911111111' })
    expect(v.patientType).toBe('returning')
    expect(state.patients.find((x) => x.id === p.id)!.phone).toBe('0911111111')
  })
})

describe('Khám → chỉ định → thu tiền', () => {
  it('bác sĩ thêm CLS sau khi đã thu công khám: phí tăng, trạng thái về Thu một phần, chỉ còn dòng CLS', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput({ payNow: true }))
    expect(visit.paymentStatus).toBe('paid')
    actions.saveExam(visit.id, { paraclinicalOrders: [order('a', 200_000)] })
    const v = visitOf(visit.id)
    expect(v.fee).toBe(350_000)
    expect(v.paymentStatus).toBe('partial')
    expect(unpaidLines(v).map((l) => l.refId)).toEqual(['a'])
  })

  it('công khám đã thu thì lưu khám không đổi được dịch vụ / giá công khám (không sinh nợ treo)', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput({ payNow: true }))
    actions.saveExam(visit.id, { serviceId: 's2', consultationFee: 300_000, reason: 'Ho' })
    const v = visitOf(visit.id)
    expect(v.serviceId).toBe('s1')
    expect(v.consultationFee).toBe(150_000)
    expect(v.reason).toBe('Ho')
    expect(v.fee).toBe(150_000)
    expect(v.paymentStatus).toBe('paid')
    expect(remainingAmount(v)).toBe(0)
  })

  it('công khám chưa thu thì vẫn đổi được dịch vụ, phí theo giá mới', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput())
    actions.saveExam(visit.id, { serviceId: 's2', consultationFee: 300_000 })
    const v = visitOf(visit.id)
    expect(v.serviceId).toBe('s2')
    expect(v.fee).toBe(300_000)
    expect(v.paymentStatus).toBe('unpaid')
  })

  it('checkout theo dòng có giảm giá dòng + giảm tổng: số tiền phiếu đúng, mã phiếu tăng', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput({ paraclinicalOrders: [order('a', 200_000)], fee: 350_000 }))
    const lines = unpaidLines(visitOf(visit.id)).map((l) => (l.refId === 'a' ? { ...l, discount: 20_000 } : l))
    const r1 = actions.checkout(visit.id, { lines, discount: 30_000, customerPaid: 300_000, method: 'cash' })!
    expect(r1.amount).toBe(350_000 - 20_000 - 30_000)
    const v = visitOf(visit.id)
    // giảm giá được tính là đã thanh toán đủ
    expect(v.paymentStatus).toBe('paid')
    expect(unpaidLines(v)).toHaveLength(0)
    const other = actions.registerNewPatient(patientInput({ fullName: 'Bé C', phone: '0900000003' }), visitInput()).visit
    const r2 = actions.checkout(other.id, { lines: unpaidLines(visitOf(other.id)), discount: 0, customerPaid: 150_000, method: 'transfer' })!
    expect(r2.code).not.toBe(r1.code)
  })

  it('hai lần thu liên tiếp trong cùng một sự kiện đọc state mới nhất (không mất phiếu)', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput({ consultationFee: 100_000, fee: 100_000 }))
    actions.collectPayment(visit.id, 40_000, 'cash')
    actions.collectPayment(visit.id, 60_000, 'cash')
    const v = visitOf(visit.id)
    expect(v.payments).toHaveLength(2)
    expect(paidAmount(v)).toBe(100_000)
    expect(v.paymentStatus).toBe('paid')
  })

  it('collectPayment từ chối số âm và 0đ khi còn phí', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput())
    actions.collectPayment(visit.id, -1, 'cash')
    actions.collectPayment(visit.id, 0, 'cash')
    expect(visitOf(visit.id).payments).toHaveLength(0)
  })

  it('checkout không có dòng => null, không ghi phiếu', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput())
    expect(actions.checkout(visit.id, { lines: [], discount: 0, customerPaid: 0, method: 'cash' })).toBeNull()
    expect(visitOf(visit.id).payments).toHaveLength(0)
  })

  it('CLS chưa thu bị huỷ => bỏ khỏi số phải thu; đã thu rồi thì vẫn tính', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput({ paraclinicalOrders: [order('a', 200_000), order('b', 100_000)], fee: 450_000 }))
    // thu công khám + CLS a
    const lines = unpaidLines(visitOf(visit.id)).filter((l) => l.refId !== 'b')
    actions.checkout(visit.id, { lines, discount: 0, customerPaid: 350_000, method: 'cash' })
    actions.updateOrder(visit.id, 'b', { performStatus: 'cancelled' })
    let v = visitOf(visit.id)
    expect(v.fee).toBe(350_000)
    expect(v.paymentStatus).toBe('paid')
    actions.updateOrder(visit.id, 'a', { performStatus: 'no_show' })
    v = visitOf(visit.id)
    expect(v.fee).toBe(350_000)
  })

  it('đã tạm thu một phần (phiếu không ghi dòng) rồi thêm CLS: hộp Thu tiền không thu trùng phần đã thu', () => {
    // CK 150k + CLS a 200k + CLS b 200k = 550k; thu trước 300k không ghi dòng ⇒ phủ CK, dư 150k chưa gắn dòng nào
    const { visit } = actions.registerNewPatient(patientInput(), visitInput({ paraclinicalOrders: [order('a', 200_000), order('b', 200_000)], fee: 550_000 }))
    actions.collectPayment(visit.id, 300_000, 'cash')
    let v = visitOf(visit.id)
    expect(remainingAmount(v)).toBe(250_000)
    expect(prepaidCredit(v)).toBe(150_000)
    const r = actions.checkout(visit.id, { lines: unpaidLines(v), discount: 0, customerPaid: 250_000, method: 'cash', prepaid: prepaidCredit(v) })!
    expect(r.amount).toBe(250_000)
    expect(r.prepaid).toBe(150_000)
    v = visitOf(visit.id)
    expect(paidAmount(v)).toBe(550_000)
    expect(v.paymentStatus).toBe('paid')
    expect(remainingAmount(v)).toBe(0)
  })

  it('chỉ định đã có kết quả không chuyển sang Huỷ / NB không đến / Chờ được (không thôi tính tiền)', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput({ paraclinicalOrders: [order('a', 200_000)], fee: 350_000 }))
    actions.updateOrder(visit.id, 'a', { resultStatus: 'has_result', performStatus: 'done' })
    actions.updateOrder(visit.id, 'a', { performStatus: 'cancelled' })
    actions.updateOrder(visit.id, 'a', { performStatus: 'pending' })
    const v = visitOf(visit.id)
    expect(v.paraclinicalOrders![0].performStatus).toBe('done')
    expect(v.fee).toBe(350_000)
    // Bỏ kết quả cùng lúc với đổi trạng thái thì vẫn được
    actions.updateOrder(visit.id, 'a', { resultStatus: 'waiting', performStatus: 'in_progress' })
    expect(visitOf(visit.id).paraclinicalOrders![0].performStatus).toBe('in_progress')
  })

  it('không cho trừ "tạm thu" nhiều hơn số thực có', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput())
    const r = actions.checkout(visit.id, { lines: unpaidLines(visitOf(visit.id)), discount: 0, customerPaid: 150_000, method: 'cash', prepaid: 999_999 })!
    expect(r.amount).toBe(150_000)
    expect(r.prepaid).toBeUndefined()
  })

  it('KTV trả kết quả rồi bác sĩ kết thúc khám: có giờ kết thúc', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput({ paraclinicalOrders: [order('a', 200_000)], fee: 350_000 }))
    actions.setVisitStatus(visit.id, 'in_progress')
    actions.updateOrder(visit.id, 'a', { performStatus: 'done', resultStatus: 'has_result' })
    actions.setVisitStatus(visit.id, 'done')
    const v = visitOf(visit.id)
    expect(v.startedAt).toBeTruthy()
    expect(v.finishedAt).toBeTruthy()
    expect(v.paraclinicalOrders![0].resultStatus).toBe('has_result')
  })
})

describe('Huỷ lượt khám', () => {
  it('huỷ có hoàn tiền: phiếu hoàn = số đã thu, trạng thái Đã hoàn, CLS chưa làm bị huỷ theo', () => {
    const { visit } = actions.registerNewPatient(
      patientInput(),
      visitInput({ paraclinicalOrders: [order('a', 200_000), order('b', 100_000, { performStatus: 'done', resultStatus: 'has_result' })], fee: 450_000, payNow: true }),
    )
    actions.cancelVisit(visit.id, 'Người nhà đổi ý', true, 'transfer')
    const v = visitOf(visit.id)
    expect(v.status).toBe('cancelled')
    expect(v.paymentStatus).toBe('refunded')
    const refund = v.payments.find((p) => p.kind === 'refund')!
    expect(refund.amount).toBe(450_000)
    expect(refund.method).toBe('transfer')
    expect(paidAmount(v)).toBe(0)
    expect(v.paraclinicalOrders!.find((o) => o.id === 'a')!.performStatus).toBe('cancelled')
    expect(v.paraclinicalOrders!.find((o) => o.id === 'b')!.performStatus).toBe('done')
  })

  it('huỷ có hoàn tiền, không chọn hình thức: hoàn theo cách khách đã trả', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput({ payNow: true, payMethod: 'ewallet' }))
    actions.cancelVisit(visit.id, 'Đổi ngày', true)
    const refund = visitOf(visit.id).payments.find((p) => p.kind === 'refund')!
    expect(refund.method).toBe('ewallet')
    // Chọn rõ hình thức khác thì theo lựa chọn
    const other = actions.registerNewPatient(patientInput({ fullName: 'Bé B', phone: '0900000002' }), visitInput({ payNow: true, payMethod: 'transfer' })).visit
    actions.cancelVisit(other.id, 'x', true, 'cash')
    expect(visitOf(other.id).payments.find((p) => p.kind === 'refund')!.method).toBe('cash')
  })

  it('huỷ lượt chưa thu => Đã huỷ, không sinh phiếu hoàn', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput())
    actions.cancelVisit(visit.id, 'Không đến', true)
    const v = visitOf(visit.id)
    expect(v.paymentStatus).toBe('cancelled')
    expect(v.payments).toHaveLength(0)
  })

  it('đổi ngày khám khi lưu: STT và mã lượt cấp lại theo ngày mới, không trùng lượt có sẵn', () => {
    const tomorrow = new Date(Date.now() + 86_400_000)
    const day2 = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, '0')}-${String(tomorrow.getDate()).padStart(2, '0')}`
    const a = actions.registerNewPatient(patientInput(), visitInput()).visit
    const b = actions.registerNewPatient(patientInput({ fullName: 'Bé B', phone: '0900000002' }), visitInput({ date: day2, checkInNow: false })).visit
    actions.saveExam(a.id, { date: day2 })
    const moved = visitOf(a.id)
    expect(moved.date).toBe(day2)
    expect(moved.queueNumber).toBe(visitOf(b.id).queueNumber + 1)
    expect(moved.code).not.toBe(visitOf(b.id).code)
    const sameDay = state.visits.filter((v) => v.date === day2)
    expect(new Set(sameDay.map((v) => v.queueNumber)).size).toBe(sameDay.length)
    expect(new Set(sameDay.map((v) => v.code)).size).toBe(sameDay.length)
    // Lưu lại không đổi ngày: giữ nguyên số
    actions.saveExam(a.id, { note: 'x', date: day2 })
    expect(visitOf(a.id).queueNumber).toBe(moved.queueNumber)
  })

  it('lưu khám trên lượt đã huỷ không làm đổi trạng thái thanh toán', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput({ payNow: true }))
    actions.cancelVisit(visit.id, 'x', true)
    actions.saveExam(visit.id, { note: 'ghi chú' })
    expect(visitOf(visit.id).paymentStatus).toBe('refunded')
  })
})

describe('Hoàn tiền theo dòng (Q-4)', () => {
  const keysOf = (v: ReturnType<typeof visitOf>) => refundableLines(v).map((r) => `${r.line.kind}:${r.line.refId}`)

  it('huỷ: hoàn công khám, giữ tiền xét nghiệm đã làm; mặc định gợi ý = dòng chưa làm', () => {
    const orders = [order('a', 90_000, { performStatus: 'done', resultStatus: 'has_result' }), order('b', 60_000)]
    const { visit } = actions.registerNewPatient(patientInput(), visitInput({ paraclinicalOrders: orders, fee: 300_000, payNow: true }))
    const before = refundableLines(visitOf(visit.id))
    expect(before.map((r) => [r.line.refId, r.value, r.performed])).toEqual([['ck', 150_000, false], ['a', 90_000, true], ['b', 60_000, false]])
    expect(actions.cancelVisit(visit.id, 'Bé bỏ về', ['consultation:ck', 'paraclinical:b'], 'cash')).toBe(true)
    const v = visitOf(visit.id)
    const refund = v.payments.find((p) => p.kind === 'refund')!
    expect(refund.amount).toBe(210_000)
    expect(refund.lines!.map((l) => l.refId)).toEqual(['ck', 'b'])
    expect(paidAmount(v)).toBe(90_000)
    // Còn giữ tiền xét nghiệm: chưa phải "Đã hoàn tiền"; dòng đã hoàn không còn là đã thu
    expect(v.paymentStatus).toBe('paid')
    expect([...paidLineKeys(v)]).toEqual(['paraclinical:a'])
    expect(keysOf(v)).toEqual(['paraclinical:a'])
    // Phiếu thu: hoàn một phần
    const receipt = v.payments.find((p) => p.kind === 'payment')!
    expect(receiptRefund(v, receipt)).toMatchObject({ amount: 210_000, full: false })
  })

  it('huỷ không hoàn, sau đó hoàn: chỉ lượt đã huỷ, chỉ dòng chọn; hoàn hết ⇒ Đã hoàn tiền', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput({ paraclinicalOrders: [order('a', 100_000)], fee: 250_000, payNow: true, payMethod: 'transfer' }))
    expect(actions.refundVisit(visit.id, ['consultation:ck'], 'cash')).toBeNull() // chưa huỷ
    actions.cancelVisit(visit.id, 'Người nhà báo bận', false)
    expect(visitOf(visit.id).paymentStatus).toBe('paid')
    const r1 = actions.refundVisit(visit.id, ['consultation:ck'], 'transfer')!
    expect(r1).toMatchObject({ kind: 'refund', amount: 150_000, method: 'transfer' })
    expect(visitOf(visit.id).paymentStatus).toBe('paid')
    expect(actions.refundVisit(visit.id, ['consultation:ck'], 'cash')).toBeNull() // đã hoàn rồi
    actions.refundVisit(visit.id, ['paraclinical:a'], 'cash')
    const v = visitOf(visit.id)
    expect(paidAmount(v)).toBe(0)
    expect(v.paymentStatus).toBe('refunded')
    expect(refundableLines(v)).toEqual([])
    expect(receiptRefund(v, v.payments.find((p) => p.kind === 'payment')!)).toMatchObject({ amount: 250_000, full: true })
  })

  it('giảm giá trên phiếu trừ vào công khám trước: số hoàn từng dòng = số đã thu thực', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput({ paraclinicalOrders: [order('a', 100_000)], fee: 250_000 }))
    actions.checkout(visit.id, { lines: unpaidLines(visitOf(visit.id)), discount: 50_000, customerPaid: 200_000, method: 'cash' })
    const lines = refundableLines(visitOf(visit.id))
    expect(lines.map((r) => r.value)).toEqual([100_000, 100_000])
    expect(lines.reduce((s, r) => s + r.value, 0)).toBe(paidAmount(visitOf(visit.id)))
  })

  it('tạm thu chưa gắn dòng: thành một dòng riêng, tổng các dòng = số đã thu', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput({ payNow: true, paidAmountNow: 80_000 }))
    const lines = refundableLines(visitOf(visit.id))
    expect(lines).toHaveLength(1)
    expect(lines[0]).toMatchObject({ value: 80_000, line: { refId: 'prepaid' } })
    actions.cancelVisit(visit.id, 'x', true)
    expect(visitOf(visit.id).paymentStatus).toBe('refunded')
  })
})

describe('Liên thông đơn thuốc quốc gia (mô phỏng, Q-5)', () => {
  const rx: PrescriptionItem = { id: 'r1', drugId: 'dr01', name: 'Paracetamol 80mg', activeIngredient: 'Paracetamol', strength: '80mg', days: 3, doseUnit: 'Gói', morning: 1, noon: 0, afternoon: 1, evening: 0, quantity: 6, quantityUnit: 'Gói', usage: 'Uống' }
  const withRx = (id: string) => actions.saveExam(id, { exam: { ...visitOf(id).exam, prescription: [rx], diagnoses: [{ code: 'J02.9', name: 'Viêm họng cấp' }] } as ExamRecord })

  it('chưa có đơn: không liên thông; có đơn: cấp mã 14 ký tự theo mã cơ sở, ghi người / lúc gửi', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput())
    expect(actions.linkPrescription(visit.id)).toBeNull()
    withRx(visit.id)
    const link = actions.linkPrescription(visit.id)!
    expect(link.code).toMatch(/^DEMO1[a-z0-9]{7}-c$/)
    expect(visitOf(visit.id).exam!.prescriptionLink).toEqual(link)
    expect(rxLinkState(visitOf(visit.id).exam)).toBe('linked')
  })

  it('lưu lại màn khám giữ lần liên thông; sửa đơn sau đó ⇒ báo liên thông lại', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput())
    withRx(visit.id)
    actions.linkPrescription(visit.id)
    const v = visitOf(visit.id)
    actions.saveExam(v.id, draftToVisitPatch(draftFromVisit(v), v))
    expect(rxLinkState(visitOf(v.id).exam)).toBe('linked')
    const d = draftFromVisit(visitOf(v.id))
    actions.saveExam(v.id, draftToVisitPatch({ ...d, prescription: [{ ...rx, days: 5, quantity: 10 }] }, visitOf(v.id)))
    expect(rxLinkState(visitOf(v.id).exam)).toBe('stale')
  })

  it('chưa khai mã cơ sở / lượt đã huỷ: không liên thông', () => {
    makeStore({ ...state, system: { ...state.system!, general: { ...state.system!.general, rxFacilityCode: '' } } })
    const { visit } = actions.registerNewPatient(patientInput(), visitInput())
    withRx(visit.id)
    expect(actions.linkPrescription(visit.id)).toBeNull()
    makeStore(createSeedState())
    const other = actions.registerNewPatient(patientInput(), visitInput()).visit
    withRx(other.id)
    actions.cancelVisit(other.id, 'x', false)
    expect(actions.linkPrescription(other.id)).toBeNull()
  })
})

describe('Chốt chặn trong store (màn cũ / tab khác gửi thao tác sai)', () => {
  it('lượt hẹn ngày khác hôm nay: không Tiếp nhận / Vào khám được (như form Tiếp nhận), vẫn huỷ lịch được', () => {
    const tomorrow = new Date(Date.now() + 86_400_000).toLocaleDateString('sv')
    const { visit } = actions.registerNewPatient(patientInput(), visitInput({ date: tomorrow, checkInNow: false }))
    expect(visit.status).toBe('registered')
    expect(actions.setVisitStatus(visit.id, 'waiting')).toBe(false)
    expect(actions.setVisitStatus(visit.id, 'in_progress')).toBe(false)
    expect(visitOf(visit.id).status).toBe('registered')
    expect(visitOf(visit.id).checkedInAt).toBeUndefined()
    expect(canCancelVisit(visitOf(visit.id))).toBe(true)
    // Thông báo nói rõ ngày hẹn và cách làm khi người bệnh đến sớm / lỡ hẹn
    expect(checkInDateBlock({ status: 'registered', date: '2026-12-06' }, 'waiting', '2026-12-05')).toContain('chỉ tiếp nhận vào đúng ngày hẹn')
    expect(checkInDateBlock({ status: 'registered', date: '2026-12-04' }, 'in_progress', '2026-12-05')).toContain('đã qua')
    expect(checkInDateBlock({ status: 'registered', date: '2026-12-05' }, 'waiting', '2026-12-05')).toBeNull()
    expect(checkInDateBlock({ status: 'registered', date: '2026-12-06' }, 'cancelled', '2026-12-05')).toBeNull()
    // Lượt đã tiếp nhận (Chờ khám) của ngày trước vẫn vào khám được: bác sĩ ghi nốt lượt còn sót
    expect(checkInDateBlock({ status: 'waiting', date: '2026-12-04' }, 'in_progress', '2026-12-05')).toBeNull()
  })

  it('chỉ cho chuyển trạng thái theo đúng luồng 5 trạng thái', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput())
    expect(actions.setVisitStatus(visit.id, 'done')).toBe(false)
    expect(actions.setVisitStatus(visit.id, 'cancelled')).toBe(false)
    expect(actions.setVisitStatus(visit.id, 'registered')).toBe(false)
    expect(visitOf(visit.id).status).toBe('waiting')
    expect(actions.setVisitStatus(visit.id, 'in_progress')).toBe(true)
    expect(actions.setVisitStatus(visit.id, 'done')).toBe(true)
    expect(actions.setVisitStatus(visit.id, 'in_progress')).toBe(false)
    expect(visitOf(visit.id).status).toBe('done')
  })

  it('không huỷ được lượt đã khám xong / đã huỷ, không sinh phiếu hoàn', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput({ payNow: true }))
    actions.setVisitStatus(visit.id, 'in_progress')
    actions.setVisitStatus(visit.id, 'done')
    expect(actions.cancelVisit(visit.id, 'x', true)).toBe(false)
    expect(visitOf(visit.id).status).toBe('done')
    expect(visitOf(visit.id).payments.some((p) => p.kind === 'refund')).toBe(false)
    const other = actions.registerNewPatient(patientInput({ fullName: 'Bé B', phone: '0900000002' }), visitInput({ payNow: true })).visit
    expect(actions.cancelVisit(other.id, 'x', true)).toBe(true)
    expect(actions.cancelVisit(other.id, 'x', true)).toBe(false)
    expect(visitOf(other.id).payments.filter((p) => p.kind === 'refund')).toHaveLength(1)
  })

  it('lượt đang khám đã có chẩn đoán / đơn thuốc / CLS đã làm thì không huỷ được: bác sĩ kết thúc bằng Hoàn thành', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput({ payNow: true }))
    expect(canCancelVisit(visitOf(visit.id))).toBe(true)
    actions.setVisitStatus(visit.id, 'in_progress')
    actions.saveExam(visit.id, { exam: { ...visitOf(visit.id).exam!, diagnoses: [{ code: 'J02.9', name: 'Viêm họng cấp' }] } })
    expect(canCancelVisit(visitOf(visit.id))).toBe(false)
    expect(actions.cancelVisit(visit.id, 'x', true)).toBe(false)
    expect(visitOf(visit.id).status).toBe('in_progress')
    expect(visitOf(visit.id).payments.some((p) => p.kind === 'refund')).toBe(false)
    // Đang khám nhưng chưa ghi gì (bé bỏ về trước khi đo, khám): vẫn huỷ được — Hoàn thành bắt buộc chiều cao, cân nặng
    const left = actions.registerNewPatient(patientInput({ fullName: 'Bé C', phone: '0900000003' }), visitInput()).visit
    actions.setVisitStatus(left.id, 'in_progress')
    expect(actions.cancelVisit(left.id, 'Người nhà báo bận', false)).toBe(true)
    // CLS đã làm cũng tính là đã có hồ sơ
    expect(canCancelVisit({ status: 'in_progress', paraclinicalOrders: [order('x', 1, { performStatus: 'done' })] })).toBe(false)
    // Đã đăng ký (chưa tiếp nhận) vẫn huỷ được
    const booked = actions.registerNewPatient(patientInput({ fullName: 'Bé B', phone: '0900000002' }), visitInput({ checkInNow: false })).visit
    expect(actions.cancelVisit(booked.id, 'Đổi ngày', false)).toBe(true)
  })

  it('CLS đã thu + đã làm: đánh dấu "Đã làm" để hộp Huỷ lượt mặc định không hoàn dòng đó', () => {
    const orders = [order('a', 200_000), order('b', 100_000, { performStatus: 'done', resultStatus: 'has_result' }), order('c', 50_000, { performStatus: 'done' })]
    const paid = actions.registerNewPatient(patientInput(), visitInput({ paraclinicalOrders: orders, fee: 500_000, payNow: true })).visit
    expect(refundableLines(visitOf(paid.id)).filter((r) => r.performed).map((r) => r.line.refId)).toEqual(['b', 'c'])
    // Chưa thu thì không có gì để hoàn
    const unpaid = actions.registerNewPatient(patientInput({ fullName: 'Bé B', phone: '0900000002' }), visitInput({ paraclinicalOrders: orders, fee: 500_000 })).visit
    expect(refundableLines(visitOf(unpaid.id))).toEqual([])
  })

  it('thu tiền không thu lại dòng đã thu (bấm hai lần / hộp thu mở từ trước), lượt đã huỷ không thu', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput({ paraclinicalOrders: [order('a', 100_000)], fee: 250_000 }))
    const lines = unpaidLines(visitOf(visit.id))
    const first = actions.checkout(visit.id, { lines: [...lines, lines[0]], discount: 0, customerPaid: 250_000, method: 'cash' })!
    expect(first.lines).toHaveLength(2)
    expect(first.amount).toBe(250_000)
    expect(actions.checkout(visit.id, { lines, discount: 0, customerPaid: 250_000, method: 'cash' })).toBeNull()
    expect(paidAmount(visitOf(visit.id))).toBe(250_000)
    const cancelled = actions.registerNewPatient(patientInput({ fullName: 'Bé C', phone: '0900000003' }), visitInput()).visit
    actions.cancelVisit(cancelled.id, 'x', false)
    expect(actions.checkout(cancelled.id, { lines: unpaidLines(visitOf(cancelled.id)), discount: 0, customerPaid: 150_000, method: 'cash' })).toBeNull()
  })
})

describe('Hồ sơ người bệnh', () => {
  it('xoá được hồ sơ chỉ có lượt chưa khám, chưa thu (kèm lượt khám)', () => {
    const { patient, visit } = actions.registerNewPatient(patientInput(), visitInput({ checkInNow: false }))
    expect(actions.deletePatient(patient.id)).toBe(true)
    expect(state.patients.some((p) => p.id === patient.id)).toBe(false)
    expect(state.visits.some((v) => v.id === visit.id)).toBe(false)
  })

  it('không xoá hồ sơ đã có phiếu thu hoặc đã khám', () => {
    const paid = actions.registerNewPatient(patientInput(), visitInput({ payNow: true })).patient
    expect(actions.deletePatient(paid.id)).toBe(false)
    const examined = actions.registerNewPatient(patientInput({ fullName: 'Bé D', phone: '0900000004' }), visitInput())
    actions.setVisitStatus(examined.visit.id, 'in_progress')
    actions.setVisitStatus(examined.visit.id, 'done')
    expect(actions.deletePatient(examined.patient.id)).toBe(false)
    expect(state.patients.some((p) => p.id === paid.id)).toBe(true)
  })

  it('addPatient tạo mã mới không trùng mã cũ', () => {
    const codes = new Set(state.patients.map((p) => p.code))
    const p = actions.addPatient(patientInput())
    expect(codes.has(p.code)).toBe(false)
  })
})

describe('Nhiều tab', () => {
  it('nhận dữ liệu tab khác vừa lưu, giữ màn đang mở của tab này; chuỗi hỏng thì bỏ qua', () => {
    const other = createSeedState()
    const otherTab = { ...other, patients: [{ ...other.patients[0], id: 'p_other', code: 'BN999999' }, ...other.patients], ui: { ...other.ui, activeRoute: 'reports' as const } }
    const local = { ...state, ui: { ...state.ui, activeRoute: 'examination' as const, examVisitId: 'v1' } }
    const next = adoptSavedState(JSON.stringify(otherTab), local)!
    expect(next.patients[0].id).toBe('p_other')
    expect(next.ui.activeRoute).toBe('examination')
    expect(next.ui.examVisitId).toBe('v1')
    expect(adoptSavedState('{hỏng', local)).toBeNull()
    expect(adoptSavedState(null, local)).toBeNull()
  })
})

describe('Điều hướng', () => {
  it('chốt chặn rời trang: từ chối thì giữ nguyên màn, forceNavigate vẫn đi', () => {
    const start = state.ui.activeRoute
    const target = start === 'patients' ? 'reception' : 'patients'
    actions.setNavigationGuard(() => false)
    actions.navigate(target)
    expect(state.ui.activeRoute).toBe(start)
    actions.forceNavigate(target)
    expect(state.ui.activeRoute).toBe(target)
    actions.setNavigationGuard(null)
  })

  it('đăng xuất / đổi vai trò khi màn đang nhập dở: hỏi lại trước, đồng ý mới làm', () => {
    let pending: (() => void) | null = null
    let ran = 0
    actions.setNavigationGuard((route, proceed) => {
      expect(route).toBeNull()
      pending = proceed
      return false
    })
    actions.runGuarded(() => ran++)
    expect(ran).toBe(0)
    pending!()
    expect(ran).toBe(1)
    // Không có màn nào chặn: làm ngay
    actions.setNavigationGuard(null)
    actions.runGuarded(() => ran++)
    expect(ran).toBe(2)
  })

  it('openExam chuyển sang màn khám và nhớ lượt đang mở', () => {
    const { visit } = actions.registerNewPatient(patientInput(), visitInput())
    actions.openExam(visit.id)
    expect(state.ui.activeRoute).toBe('examination')
    expect(state.ui.examVisitId).toBe(visit.id)
  })

  it('RESET_DEMO trả về dữ liệu mẫu', () => {
    const seedCount = createSeedState().patients.length
    actions.addPatient(patientInput())
    actions.resetDemoData()
    expect(state.patients).toHaveLength(seedCount)
  })
})

describe('Đơn mẫu', () => {
  beforeEach(() => makeStore(createSeedState()))

  it('đổi tên (cắt khoảng trắng), chặn tên rỗng / trùng, xoá', () => {
    const a = actions.savePrescriptionTemplate({ name: 'Mẫu thử A', advice: '', items: [] })!
    const b = actions.savePrescriptionTemplate({ name: 'Mẫu thử B', advice: '', items: [] })!
    expect(actions.renamePrescriptionTemplate(a.id, '  Mẫu   thử A1 ')).toBeNull()
    expect(state.prescriptionTemplates!.find((t) => t.id === a.id)!.name).toBe('Mẫu thử A1')
    expect(actions.renamePrescriptionTemplate(a.id, '   ')).toMatch(/trống/)
    expect(actions.renamePrescriptionTemplate(a.id, 'mẫu THỬ b')).toMatch(/trùng|cùng tên/)
    expect(state.prescriptionTemplates!.find((t) => t.id === a.id)!.name).toBe('Mẫu thử A1')
    actions.deletePrescriptionTemplate(b.id)
    expect(state.prescriptionTemplates!.some((t) => t.id === b.id)).toBe(false)
    expect(state.prescriptionTemplates!.some((t) => t.id === a.id)).toBe(true)
  })

  it('lưu đơn mẫu mới: chặn tên rỗng / trùng (không phân biệt hoa thường), gom khoảng trắng', () => {
    const before = state.prescriptionTemplates!.length
    expect(actions.savePrescriptionTemplate({ name: '  Viêm   họng ', advice: '', items: [] })!.name).toBe('Viêm họng')
    expect(actions.savePrescriptionTemplate({ name: 'VIÊM HỌNG', advice: '', items: [] })).toBeNull()
    expect(actions.savePrescriptionTemplate({ name: '   ', advice: '', items: [] })).toBeNull()
    expect(state.prescriptionTemplates!.length).toBe(before + 1)
  })
})
