import { describe, expect, it } from 'vitest'
import type { PatientInput } from '@/store/types'
import { patientChanges } from './intakePatch'

const base: PatientInput = {
  fullName: 'NGUYỄN AN',
  dob: '2020-02-01',
  gender: 'male',
  phone: '0912345678',
  address: '12 Lê Lợi, Phường Bến Thành, TP. Hồ Chí Minh',
  cccd: '',
  email: '',
  bloodType: '',
  insuranceNumber: '',
  occupation: '',
  ethnicity: 'Kinh',
  nationality: 'Việt Nam',
  province: 'TP. Hồ Chí Minh',
  ward: 'Phường Bến Thành',
  oldAddress: undefined,
  streetAddress: '12 Lê Lợi',
  relative: { fullName: 'LÊ THỊ MẸ', phone: '0900000000', dob: '', gender: 'female', relation: 'mother', address: '' },
  guardianName: 'LÊ THỊ MẸ',
  guardianRelation: 'mother',
}

describe('Nhận bệnh cũ: chỉ ghi những gì đã sửa', () => {
  it('không sửa gì → không ghi gì vào hồ sơ', () => {
    expect(patientChanges(base, { ...base })).toEqual({ patch: {}, labels: [] })
  })

  it('sửa SĐT → chỉ ghi SĐT', () => {
    expect(patientChanges(base, { ...base, phone: '0987654321' })).toEqual({ patch: { phone: '0987654321' }, labels: ['điện thoại'] })
  })

  it('sửa một phần địa chỉ → ghi cả nhóm địa chỉ cho khớp nhau (kể cả bỏ địa chỉ cũ)', () => {
    const before = { ...base, oldAddress: { province: 'TP. Hồ Chí Minh', district: 'Quận 1', ward: 'Phường Bến Thành' } }
    const { patch, labels } = patientChanges(before, { ...base, streetAddress: '14 Lê Lợi', address: '14 Lê Lợi, Phường Bến Thành, TP. Hồ Chí Minh' })
    expect(labels).toEqual(['địa chỉ'])
    expect(patch).toEqual({
      address: '14 Lê Lợi, Phường Bến Thành, TP. Hồ Chí Minh',
      province: 'TP. Hồ Chí Minh',
      ward: 'Phường Bến Thành',
      oldAddress: undefined,
      streetAddress: '14 Lê Lợi',
    })
    expect('oldAddress' in patch).toBe(true)
  })

  it('đổi người thân → ghi cả người thân lẫn tên người giám hộ', () => {
    const relative = { ...base.relative!, fullName: 'TRẦN VĂN BỐ', relation: 'father' as const, gender: 'male' as const }
    const { patch, labels } = patientChanges(base, { ...base, relative, guardianName: 'TRẦN VĂN BỐ', guardianRelation: 'father' })
    expect(labels).toEqual(['người thân'])
    expect(patch).toEqual({ relative, guardianName: 'TRẦN VĂN BỐ', guardianRelation: 'father' })
  })

  it('thêm dị ứng ở form tiếp nhận → ghi dị ứng vào hồ sơ; hồ sơ chưa có dị ứng mà ô để trống thì không ghi', () => {
    expect(patientChanges(base, { ...base, allergies: 'Amoxicillin' })).toEqual({ patch: { allergies: 'Amoxicillin' }, labels: ['dị ứng'] })
    expect(patientChanges({ ...base, allergies: undefined }, { ...base, allergies: undefined })).toEqual({ patch: {}, labels: [] })
  })

  it('nhiều mục cùng lúc → báo đủ tên các mục theo thứ tự trên form', () => {
    const { labels } = patientChanges(base, { ...base, fullName: 'NGUYỄN BÌNH AN', insuranceNumber: 'TE1797912345678' })
    expect(labels).toEqual(['họ tên', 'mã BHYT'])
  })
})
