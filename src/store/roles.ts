import { useSyncExternalStore } from 'react'
import type { RouteKey } from './types'

/**
 * Vai trò bản demo (chọn vai trò, không mật khẩu — người dùng chốt 04/12). Chỉ phân quyền theo màn hình:
 * mỗi vai trò thấy các màn của mình trên menu. Không phải bảo mật thật; dữ liệu vẫn nằm trên trình duyệt.
 */
export type Role = 'admin' | 'reception' | 'doctor' | 'cashier' | 'technician'

export const ROLES: { id: Role; label: string; description: string }[] = [
  { id: 'admin', label: 'Quản trị viên', description: 'Toàn bộ màn hình, cài đặt hệ thống' },
  { id: 'reception', label: 'Lễ tân', description: 'Tiếp nhận, lịch hẹn, hồ sơ người bệnh' },
  { id: 'doctor', label: 'Bác sĩ', description: 'Khám bệnh, kê đơn, bệnh án, kết quả CLS' },
  { id: 'cashier', label: 'Thu ngân', description: 'Thu tiền tại quầy, hoá đơn, doanh thu' },
  { id: 'technician', label: 'Kỹ thuật viên CLS', description: 'Xét nghiệm, chẩn đoán hình ảnh' },
]

const ROLE_ROUTES: Record<Exclude<Role, 'admin'>, RouteKey[]> = {
  reception: ['dashboard', 'reception', 'appointments', 'schedule', 'patients'],
  // Màn Khám bệnh có sẵn nút "Thêm bệnh mới" (tiếp nhận) ⇒ bác sĩ cũng vào được Lễ tân; màn mở đầu vẫn là Khám bệnh
  doctor: ['dashboard', 'examination', 'reception', 'appointments', 'schedule', 'emr', 'patients', 'imaging', 'lab'],
  cashier: ['dashboard', 'reception', 'patients', 'reports'],
  technician: ['imaging', 'lab', 'paraclinical-reports', 'paraclinical-settings', 'patients'],
}

export const roleLabel = (role: Role) => ROLES.find((r) => r.id === role)?.label ?? ''

export function canAccess(role: Role, route: RouteKey): boolean {
  return role === 'admin' || ROLE_ROUTES[role].includes(route)
}

/** Màn mở đầu sau khi đăng nhập với vai trò */
export function homeRoute(role: Role): RouteKey {
  return role === 'admin' ? 'reception' : ROLE_ROUTES[role].find((r) => r !== 'dashboard') ?? ROLE_ROUTES[role][0]
}

/** Vai trò mở được màn này (để gợi ý khi đang ở vai trò không có quyền) */
export const rolesFor = (route: RouteKey) => ROLES.filter((r) => r.id !== 'admin' && canAccess(r.id, route)).map((r) => r.label)

/* ---------- Lưu vai trò: khoá localStorage riêng (không nằm trong state, không đổi STATE_VERSION) ---------- */

const KEY = 'clinic-his:role'
/** Chưa từng chọn ⇒ Quản trị viên (mở bản demo là dùng được ngay); "Đăng xuất" ⇒ null ⇒ màn chọn vai trò */
const LOGGED_OUT = 'none'
const listeners = new Set<() => void>()

function read(): Role | null {
  try {
    const v = localStorage.getItem(KEY)
    if (v === LOGGED_OUT) return null
    return ROLES.some((r) => r.id === v) ? (v as Role) : 'admin'
  } catch {
    return 'admin'
  }
}

export function setRole(role: Role | null) {
  try {
    localStorage.setItem(KEY, role ?? LOGGED_OUT)
  } catch {
    /* bộ nhớ đầy / bị chặn: vẫn đổi trong phiên này */
  }
  current = role
  listeners.forEach((l) => l())
}

let current: Role | null = typeof localStorage === 'undefined' ? 'admin' : read()

const subscribe = (l: () => void) => {
  listeners.add(l)
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return
    current = read()
    l()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(l)
    window.removeEventListener('storage', onStorage)
  }
}

export const useRole = () => useSyncExternalStore(subscribe, () => current, () => 'admin' as Role | null)

/** Vai trò đang chọn mở được màn này không — để ẩn nút chuyển sang màn không thuộc vai trò (vd. Lễ tân không có "Mở màn khám") */
export function useCanAccess(route: RouteKey): boolean {
  const role = useRole()
  return role !== null && canAccess(role, route)
}
