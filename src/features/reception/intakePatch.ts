import type { PatientInput } from '@/store/types'

/**
 * Nhận bệnh cũ: chỉ ghi vào hồ sơ những gì lễ tân thật sự sửa trên form.
 * Form hiển thị họ tên IN HOA, ghép lại địa chỉ…; nếu ghi cả form thì hồ sơ bị đổi dù không ai sửa.
 * Các trường đi cùng nhau (địa chỉ, người thân) được ghi theo nhóm để không lệch nhau.
 */
const GROUPS: { keys: (keyof PatientInput)[]; label: string }[] = [
  { keys: ['fullName'], label: 'họ tên' },
  { keys: ['dob'], label: 'ngày sinh' },
  { keys: ['gender'], label: 'giới tính' },
  { keys: ['phone'], label: 'điện thoại' },
  { keys: ['cccd'], label: 'CCCD' },
  { keys: ['email'], label: 'email' },
  { keys: ['bloodType'], label: 'nhóm máu' },
  { keys: ['insuranceNumber'], label: 'mã BHYT' },
  { keys: ['occupation'], label: 'nghề nghiệp' },
  { keys: ['ethnicity'], label: 'dân tộc' },
  { keys: ['nationality'], label: 'quốc gia' },
  { keys: ['allergies'], label: 'dị ứng' },
  { keys: ['address', 'province', 'ward', 'oldAddress', 'streetAddress'], label: 'địa chỉ' },
  { keys: ['relative', 'guardianName', 'guardianRelation'], label: 'người thân' },
]

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)

export interface PatientChanges {
  /** Phần cần ghi vào hồ sơ; rỗng = không đổi gì */
  patch: Partial<PatientInput>
  /** Tên các mục đã đổi, để báo cho lễ tân */
  labels: string[]
}

/**
 * So giá trị form lúc nạp hồ sơ (`before`) với lúc lưu (`after`), cả hai dựng bằng cùng một cách
 * nên phần chuẩn hoá (in hoa, ghép địa chỉ) không bị tính là thay đổi.
 */
export function patientChanges(before: PatientInput, after: PatientInput): PatientChanges {
  const patch: Partial<PatientInput> = {}
  const labels: string[] = []
  for (const g of GROUPS) {
    if (g.keys.every((k) => same(before[k], after[k]))) continue
    for (const k of g.keys) (patch as Record<string, unknown>)[k] = after[k]
    labels.push(g.label)
  }
  return { patch, labels }
}
