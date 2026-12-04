import { NEW_PROVINCE_LIST, newWardsOf } from './addressCatalog'

export interface ProvinceItem {
  name: string
  wards: string[]
}

/** 34 tỉnh/thành từ 01/7/2025 kèm phường/xã có trong bản demo (địa chỉ cũ / mới: `addressCatalog.ts`) */
export const PROVINCES: ProvinceItem[] = NEW_PROVINCE_LIST.map((name) => ({ name, wards: newWardsOf(name) }))

export const BLOOD_TYPES = ['A', 'B', 'AB', 'O', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const

export const OCCUPATIONS = [
  'Trẻ em (còn nhỏ)',
  'Học sinh',
  'Sinh viên',
  'Nhân viên văn phòng',
  'Giáo viên',
  'Kinh doanh / Tự do',
  'Công nhân',
  'Nội trợ',
  'Khác',
]

export const ETHNICITIES = ['Kinh', 'Tày', 'Thái', 'Hoa', 'Khmer', 'Mường', 'Nùng', "H'Mông", 'Dao', 'Gia Rai', 'Ê Đê', 'Khác']

export const NATIONALITIES = ['Việt Nam', 'Hàn Quốc', 'Nhật Bản', 'Hoa Kỳ', 'Trung Quốc', 'Úc', 'Singapore', 'Khác']
