import { NEW_PROVINCES, NEW_WARDS, OLD_PROVINCES, OLD_WARDS } from './addressData.js'
import type { OldAddress } from './types.js'

/**
 * Địa chỉ cũ / mới sau sắp xếp đơn vị hành chính 01/7/2025.
 * Địa chỉ mới (tỉnh + phường/xã) là địa chỉ chính; địa chỉ cũ (tỉnh + quận/huyện + phường/xã) lưu kèm nếu người nhập dùng.
 */

const collator = new Intl.Collator('vi', { numeric: true, sensitivity: 'base' })
const bare = (s: string) => s.replace(/^(TP\.|Tỉnh|Quận|Huyện|Thị xã|Phường|Xã|Thị trấn)\s+/, '')
const byName = (a: string, b: string) => collator.compare(bare(a), bare(b)) || collator.compare(a, b)

export const NEW_PROVINCE_LIST: readonly string[] = [...NEW_PROVINCES].sort(byName)
export const OLD_PROVINCE_LIST: readonly string[] = Object.keys(OLD_PROVINCES).sort(byName)

export const isNewProvince = (name: string) => NEW_PROVINCES.includes(name)
export const isOldProvince = (name: string) => name in OLD_PROVINCES

/** Phường/xã mới của một tỉnh (bản demo chỉ có vài tỉnh). Giá trị đang có mà không nằm trong danh mục vẫn được giữ lại. */
export function newWardsOf(province: string, keep?: string): string[] {
  const list = [...(NEW_WARDS[province] ?? [])].sort(byName)
  if (keep && !list.includes(keep)) list.unshift(keep)
  return list
}

export const oldDistrictsOf = (province: string): string[] => Object.keys(OLD_WARDS[province] ?? {}).sort(byName)
export const oldWardsOf = (province: string, district: string): string[] => Object.keys(OLD_WARDS[province]?.[district] ?? {}).sort(byName)

export interface Conversion {
  /** Tỉnh/thành mới (luôn xác định được từ tỉnh cũ) */
  province: string
  /** Phường/xã mới tương ứng: rỗng = chưa có trong danh mục demo; nhiều = phường cũ bị chia, phần tử đầu là gợi ý chính */
  wards: string[]
}

/** Đổi địa chỉ cũ sang mới. Tỉnh cũ không có trong danh mục → null. */
export function convertOld(old: Pick<OldAddress, 'province' | 'district' | 'ward'>): Conversion | null {
  const province = OLD_PROVINCES[old.province]
  if (!province) return null
  const wards = (old.district && old.ward && OLD_WARDS[old.province]?.[old.district]?.[old.ward]) || []
  return { province, wards: [...wards] }
}

export type AddressMode = 'new' | 'old'

/** Trạng thái ô địa chỉ trong form (không gồm số nhà, tên đường) */
export interface AddressValue {
  mode: AddressMode
  province: string
  ward: string
  oldProvince: string
  oldDistrict: string
  oldWard: string
}

export const EMPTY_ADDRESS: AddressValue = { mode: 'new', province: '', ward: '', oldProvince: '', oldDistrict: '', oldWard: '' }

/**
 * Nhập theo địa chỉ cũ: tính lại tỉnh và phường/xã mới.
 * Một phường mới tương ứng → tự đính kèm. Phường cũ bị chia → giữ lựa chọn của người dùng nếu còn hợp lệ, không thì lấy gợi ý chính.
 */
export function applyOld(v: AddressValue): AddressValue {
  if (v.mode !== 'old') return v
  const c = convertOld({ province: v.oldProvince, district: v.oldDistrict, ward: v.oldWard })
  if (!c) return { ...v, province: '', ward: '' }
  const keepWard = v.province === c.province ? v.ward : ''
  const ward = c.wards.length === 0 ? (newWardsOf(c.province).includes(keepWard) ? keepWard : '') : c.wards.includes(keepWard) ? keepWard : c.wards[0]
  return { ...v, province: c.province, ward }
}

/**
 * Đọc địa chỉ đã lưu của hồ sơ. Hồ sơ lưu trước khi có danh mục mới (tỉnh cũ như "Tỉnh Bình Dương",
 * hay phường kèm quận như "Phường 11, Quận 5") được hiểu là địa chỉ cũ để app gợi ý đổi.
 */
export function addressFromStored(p: { province?: string; ward?: string; oldAddress?: OldAddress }): AddressValue {
  if (p.oldAddress?.province) {
    const o = p.oldAddress
    return { mode: 'old', province: p.province ?? '', ward: p.ward ?? '', oldProvince: o.province, oldDistrict: o.district, oldWard: o.ward }
  }
  const province = p.province ?? ''
  const ward = p.ward ?? ''
  const legacyWard = ward.includes(',')
  if (province && (!isNewProvince(province) || legacyWard) && isOldProvince(province)) {
    const [w, d] = legacyWard ? ward.split(',').map((s) => s.trim()) : [ward, '']
    return applyOld({ mode: 'old', province: '', ward: '', oldProvince: province, oldDistrict: d ?? '', oldWard: w ?? '' })
  }
  return { ...EMPTY_ADDRESS, province, ward }
}

/** Giá trị lưu vào hồ sơ: địa chỉ mới là chính, địa chỉ cũ chỉ lưu khi người dùng nhập theo địa chỉ cũ */
export function addressToStored(v: AddressValue): { province: string; ward: string; oldAddress?: OldAddress } {
  if (v.mode === 'old' && v.oldProvince) {
    return { province: v.province, ward: v.ward, oldAddress: { province: v.oldProvince, district: v.oldDistrict, ward: v.oldWard } }
  }
  return { province: v.province, ward: v.ward, oldAddress: undefined }
}

/** "Phường 14, Quận 3, TP. Hồ Chí Minh" */
export const formatOldAddress = (o?: OldAddress) => (o ? [o.ward, o.district, o.province].filter(Boolean).join(', ') : '')

/** Hồ sơ còn lưu theo kiểu cũ mà chưa có địa chỉ mới đi kèm (để nhắc cập nhật) */
export function needsNewAddress(p: { province?: string; ward?: string; oldAddress?: OldAddress }): boolean {
  if (p.oldAddress) return false
  const v = addressFromStored(p)
  return v.mode === 'old'
}
