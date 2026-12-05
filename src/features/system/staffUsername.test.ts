import { describe, expect, it } from 'vitest'
import { staffUsername } from './systemSections'

describe('Tên đăng nhập nhân viên', () => {
  const list = [
    { id: 'a', firstName: 'Hồng' },
    { id: 'b', firstName: 'Khoa' },
    { id: 'c', firstName: 'Hồng' },
  ]
  it('trùng tên thì thêm số theo thứ tự trong danh sách', () => {
    expect(staffUsername(list, list[0], 'pknhi')).toBe('pknhi_hong')
    expect(staffUsername(list, list[1], 'pknhi')).toBe('pknhi_khoa')
    expect(staffUsername(list, list[2], 'pknhi')).toBe('pknhi_hong2')
  })
  it('tên không có chữ cái Latin vẫn có tên đăng nhập', () => {
    expect(staffUsername([{ id: 'x', firstName: '  ' }], { id: 'x', firstName: '  ' }, 'pknhi')).toBe('pknhi_nv')
  })
})
