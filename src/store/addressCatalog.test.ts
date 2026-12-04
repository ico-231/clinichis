import { describe, expect, it } from 'vitest'
import {
  addressFromStored,
  addressToStored,
  applyOld,
  convertOld,
  EMPTY_ADDRESS,
  formatOldAddress,
  needsNewAddress,
  NEW_PROVINCE_LIST,
  newWardsOf,
  OLD_PROVINCE_LIST,
  oldDistrictsOf,
} from './addressCatalog'
import { NEW_WARDS, OLD_PROVINCES, OLD_WARDS } from './addressData'
import { createSeedState } from './seed'

const HCM = 'TP. Hồ Chí Minh'

describe('Danh mục đơn vị hành chính cũ / mới (01/7/2025)', () => {
  it('34 tỉnh/thành mới, 63 tỉnh/thành cũ; tỉnh cũ nào cũng về một tỉnh mới có thật', () => {
    expect(NEW_PROVINCE_LIST).toHaveLength(34)
    expect(OLD_PROVINCE_LIST).toHaveLength(63)
    for (const p of OLD_PROVINCE_LIST) expect(NEW_PROVINCE_LIST).toContain(OLD_PROVINCES[p])
    expect(OLD_PROVINCES['Tỉnh Bình Dương']).toBe(HCM)
    expect(OLD_PROVINCES['Tỉnh Bình Định']).toBe('Tỉnh Gia Lai')
    expect(NEW_PROVINCE_LIST).not.toContain('Tỉnh Bình Dương')
  })

  it('mọi phường/xã mới trong bảng nối đều có trong danh mục phường/xã mới của đúng tỉnh', () => {
    for (const [op, districts] of Object.entries(OLD_WARDS)) {
      const np = OLD_PROVINCES[op]
      for (const wards of Object.values(districts)) for (const targets of Object.values(wards)) for (const t of targets) expect(NEW_WARDS[np]).toContain(t)
    }
  })

  it('sắp xếp theo tên tiếng Việt, số theo thứ tự số', () => {
    expect(NEW_PROVINCE_LIST.indexOf('Tỉnh Cà Mau')).toBeLessThan(NEW_PROVINCE_LIST.indexOf('Tỉnh Cao Bằng'))
    expect(NEW_PROVINCE_LIST.indexOf('Tỉnh Đắk Lắk')).toBeGreaterThan(NEW_PROVINCE_LIST.indexOf('Tỉnh Cao Bằng'))
    const q = oldDistrictsOf(HCM)
    expect(q.indexOf('Quận 3')).toBeLessThan(q.indexOf('Quận 10'))
  })

  it('đổi địa chỉ cũ: một phường mới, phường bị chia (gợi ý chính đứng đầu), chỉ có tỉnh', () => {
    expect(convertOld({ province: HCM, district: 'Quận 3', ward: 'Phường 14' })).toEqual({ province: HCM, wards: ['Phường Nhiêu Lộc'] })
    expect(convertOld({ province: HCM, district: 'Quận 10', ward: 'Phường 14' })).toEqual({ province: HCM, wards: ['Phường Diên Hồng', 'Phường Hòa Hưng'] })
    expect(convertOld({ province: 'Tỉnh Bình Phước', district: '', ward: '' })).toEqual({ province: 'Tỉnh Đồng Nai', wards: [] })
    expect(convertOld({ province: 'Tỉnh Không Có', district: '', ward: '' })).toBeNull()
  })

  it('nhập theo địa chỉ cũ: tự đính kèm địa chỉ mới, phường bị chia giữ lựa chọn của người dùng', () => {
    const base = { ...EMPTY_ADDRESS, mode: 'old' as const, oldProvince: 'Tỉnh Bình Dương', oldDistrict: 'TP. Thủ Dầu Một', oldWard: 'Phường Phú Cường' }
    expect(applyOld(base)).toMatchObject({ province: HCM, ward: 'Phường Thủ Dầu Một' })
    const split = applyOld({ ...base, oldProvince: HCM, oldDistrict: 'Quận 10', oldWard: 'Phường 14' })
    expect(split.ward).toBe('Phường Diên Hồng')
    expect(applyOld({ ...split, ward: 'Phường Hòa Hưng' }).ward).toBe('Phường Hòa Hưng')
    // Đổi sang phường cũ khác thì lựa chọn cũ không còn hợp lệ
    expect(applyOld({ ...split, ward: 'Phường Hòa Hưng', oldDistrict: 'Quận 3', oldWard: 'Phường 14' }).ward).toBe('Phường Nhiêu Lộc')
    // Tỉnh cũ không có phường trong danh mục: chỉ đổi tỉnh, phường/xã để người dùng chọn
    expect(applyOld({ ...base, oldProvince: 'Tỉnh Bình Phước', oldDistrict: '', oldWard: '' })).toMatchObject({ province: 'Tỉnh Đồng Nai', ward: '' })
  })

  it('lưu: địa chỉ mới là chính, địa chỉ cũ chỉ lưu khi nhập theo địa chỉ cũ', () => {
    const v = applyOld({ ...EMPTY_ADDRESS, mode: 'old', oldProvince: HCM, oldDistrict: 'Quận 3', oldWard: 'Phường 14' })
    expect(addressToStored(v)).toEqual({ province: HCM, ward: 'Phường Nhiêu Lộc', oldAddress: { province: HCM, district: 'Quận 3', ward: 'Phường 14' } })
    expect(addressToStored({ ...v, mode: 'new' }).oldAddress).toBeUndefined()
    expect(formatOldAddress({ province: HCM, district: 'Quận 3', ward: 'Phường 14' })).toBe('Phường 14, Quận 3, TP. Hồ Chí Minh')
  })

  it('hồ sơ lưu theo kiểu cũ vẫn đọc được và được gợi ý đổi', () => {
    // Danh mục trước đây: phường kèm quận
    expect(addressFromStored({ province: HCM, ward: 'Phường 11, Quận 5' })).toMatchObject({ mode: 'old', oldDistrict: 'Quận 5', oldWard: 'Phường 11', province: HCM, ward: 'Phường Chợ Lớn' })
    // Tỉnh đã sáp nhập
    expect(addressFromStored({ province: 'Tỉnh Bình Dương', ward: '' })).toMatchObject({ mode: 'old', oldProvince: 'Tỉnh Bình Dương', province: HCM })
    expect(needsNewAddress({ province: 'Tỉnh Bình Dương' })).toBe(true)
    // Đã là địa chỉ mới
    expect(addressFromStored({ province: HCM, ward: 'Phường Nhiêu Lộc' })).toMatchObject({ mode: 'new', ward: 'Phường Nhiêu Lộc' })
    expect(needsNewAddress({ province: HCM, ward: 'Phường Nhiêu Lộc' })).toBe(false)
    // Phường không có trong danh mục demo vẫn giữ được trong ô chọn
    expect(newWardsOf('Tỉnh Gia Lai', 'Phường Yên Đỗ')[0]).toBe('Phường Yên Đỗ')
  })

  it('dữ liệu mẫu: địa chỉ mới thuộc 34 tỉnh/thành, địa chỉ cũ đổi ra đúng phường mới đã lưu', () => {
    const { patients } = createSeedState()
    const withOld = patients.filter((p) => p.oldAddress)
    expect(withOld.length).toBeGreaterThan(5)
    for (const p of patients) expect(NEW_PROVINCE_LIST).toContain(p.province)
    for (const p of withOld) {
      const c = convertOld(p.oldAddress!)
      expect(c?.province).toBe(p.province)
      expect(c?.wards).toContain(p.ward)
      expect(p.address).toContain(p.ward!)
    }
  })
})
