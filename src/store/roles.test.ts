import { describe, expect, it } from 'vitest'
import { NAV_SECTIONS } from '@/navigation'
import { canAccess, homeRoute, ROLES, rolesFor } from './roles'

const ALL = NAV_SECTIONS.flatMap((s) => s.items.map((i) => i.key))

describe('Vai trò bản demo (phân quyền theo màn hình)', () => {
  it('Quản trị viên mở được mọi màn', () => {
    for (const r of ALL) expect(canAccess('admin', r)).toBe(true)
  })

  it('mỗi vai trò có màn của mình, màn mở đầu nằm trong quyền và không phải Tổng quan', () => {
    for (const { id } of ROLES) {
      expect(canAccess(id, homeRoute(id))).toBe(true)
      expect(homeRoute(id)).not.toBe('dashboard')
    }
    expect(homeRoute('doctor')).toBe('examination')
    expect(homeRoute('technician')).toBe('imaging')
  })

  it('màn nào cũng có ít nhất một vai trò ngoài quản trị dùng được, trừ Hệ thống', () => {
    for (const r of ALL.filter((x) => x !== 'system')) expect(rolesFor(r).length).toBeGreaterThan(0)
    expect(rolesFor('system')).toEqual([])
  })

  it('lễ tân không vào Khám bệnh / Hệ thống; bác sĩ không vào Báo cáo doanh thu; thu ngân vào được Lễ tân để thu tiền', () => {
    expect(canAccess('reception', 'examination')).toBe(false)
    expect(canAccess('reception', 'system')).toBe(false)
    expect(canAccess('doctor', 'reports')).toBe(false)
    expect(canAccess('cashier', 'reception')).toBe(true)
  })
})
