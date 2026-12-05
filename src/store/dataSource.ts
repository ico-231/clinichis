/**
 * Nguồn dữ liệu của app (người dùng chốt 04/12: "Hai chế độ"):
 * - Mặc định: dữ liệu demo riêng của từng tab (sessionStorage, xem demoStorage.ts). Lựa chọn chế độ thì vẫn lưu localStorage.
 * - Dữ liệu dùng chung: tải từ máy chủ (Supabase qua /api), ghi ngược lên. Phải nhập mã truy cập
 *   (CLINIC_API_KEY trên Vercel) — mã KHÔNG nằm trong mã nguồn giao diện, nên người xem lạ không ghi được.
 * Đổi chế độ thì tải lại trang: hai bộ dữ liệu không bao giờ trộn vào nhau, dữ liệu trên máy giữ nguyên.
 */
const KEY = 'clinic-his:data-source'

export interface ServerSource {
  mode: 'server'
  /** Mã truy cập (header x-clinic-key) */
  key: string
}

export function readDataSource(): ServerSource | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const v = JSON.parse(raw) as Partial<ServerSource>
    return v.mode === 'server' && typeof v.key === 'string' && v.key ? { mode: 'server', key: v.key } : null
  } catch {
    return null
  }
}

export function saveDataSource(source: ServerSource | null) {
  try {
    if (source) localStorage.setItem(KEY, JSON.stringify(source))
    else localStorage.removeItem(KEY)
  } catch {
    /* bị chặn bộ nhớ: không đổi được chế độ */
  }
}

/** Đổi chế độ rồi tải lại trang */
export function switchDataSource(source: ServerSource | null) {
  saveDataSource(source)
  window.location.reload()
}
