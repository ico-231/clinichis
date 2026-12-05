import { describe, expect, it } from 'vitest'
import { findDuplicatePatients, patientRuleErrors, phoneMatches, relativePhoneHit } from './patientRules'
import type { Patient } from './types'

const p = (id: string, fullName: string, dob: string, phone: string) => ({ id, fullName, dob, phone }) as Patient
const list = [p('a', 'Nguyễn Minh An', '2020-01-05', '0901111111'), p('b', 'Nguyễn Minh Bảo', '2021-02-02', '0901111111')]

describe('findDuplicatePatients', () => {
  it('trùng họ tên + ngày sinh (không phân biệt hoa thường, dấu cách)', () => {
    expect(findDuplicatePatients(list, { fullName: '  NGUYỄN  MINH AN ', dob: '2020-01-05', phone: '' }).map((x) => x.id)).toEqual(['a'])
  })
  it('trùng họ tên + số điện thoại', () => {
    expect(findDuplicatePatients(list, { fullName: 'Nguyễn Minh An', dob: '2019-01-01', phone: '0901 111 111' }).map((x) => x.id)).toEqual(['a'])
  })
  it('anh chị em chung số điện thoại không bị coi là trùng', () => {
    expect(findDuplicatePatients(list, { fullName: 'Nguyễn Minh Châu', dob: '2023-03-03', phone: '0901111111' })).toEqual([])
  })
  it('bỏ qua chính hồ sơ đang sửa', () => {
    expect(findDuplicatePatients(list, { fullName: 'Nguyễn Minh An', dob: '2020-01-05', phone: '' }, 'a')).toEqual([])
  })
})

describe('patientRuleErrors — luật chung form Tiếp nhận và ngăn Người bệnh', () => {
  const T = '2026-12-04'
  const base = { dob: '2000-01-01', relative: null }
  it('bỏ trống CCCD / BHYT / email: không lỗi; người lớn không cần người thân', () => {
    expect(patientRuleErrors({ ...base, cccd: '', insuranceNumber: '', email: '' }, T)).toEqual({})
  })
  it('CCCD 12 số, BHYT 2 chữ + 13 số, email có @ và tên miền', () => {
    const e = patientRuleErrors({ ...base, cccd: '07920', insuranceNumber: 'TE179', email: 'me@x' }, T)
    expect(Object.keys(e).sort()).toEqual(['cccd', 'email', 'insuranceNumber'])
    expect(patientRuleErrors({ ...base, cccd: '079201001234', insuranceNumber: 'TE1790123456789', email: 'me@x.vn' }, T)).toEqual({})
  })
  it('dưới 16 tuổi không có người thân: lỗi relName; đủ 16 tuổi: không', () => {
    expect(patientRuleErrors({ dob: '2015-06-01', relative: null }, T).relName).toMatch(/dưới 16 tuổi/)
    expect(patientRuleErrors({ dob: '2010-12-04', relative: null }, T)).toEqual({})
  })
  it('có nhập người thân: cần họ tên, SĐT nếu có phải 10 số', () => {
    expect(patientRuleErrors({ dob: '2015-06-01', relative: { name: '', phone: '0901' } }, T)).toEqual({
      relName: 'Nhập họ tên người thân',
      relPhone: 'Số điện thoại gồm 10 chữ số',
    })
    expect(patientRuleErrors({ dob: '2015-06-01', relative: { name: 'Lê Thị Mai', phone: '090 123 4567' } }, T)).toEqual({})
  })
})

describe('Tìm người bệnh theo số điện thoại', () => {
  const kid = { phone: '0901111111', relative: { phone: '0907 654 321' } } as Patient
  it('khớp SĐT của bé hoặc của người thân (bố mẹ đọc số của mình)', () => {
    expect(phoneMatches(kid, '0901111')).toBe(true)
    expect(phoneMatches(kid, '0907654')).toBe(true)
    expect(phoneMatches(kid, '654321')).toBe(true)
    expect(phoneMatches(kid, '0912')).toBe(false)
    // dưới số chữ số tối thiểu thì không lọc theo SĐT
    expect(phoneMatches(kid, '09')).toBe(false)
    expect(phoneMatches(kid, '7', 1)).toBe(true)
  })
  it('chỉ báo SĐT người thân khi chính số đó khớp (số của bé không khớp)', () => {
    expect(relativePhoneHit(kid, '0907654')).toBe('0907654321')
    expect(relativePhoneHit(kid, '0901111')).toBe('')
    expect(relativePhoneHit({ phone: '0901111111' } as Patient, '0907654')).toBe('')
  })
})
