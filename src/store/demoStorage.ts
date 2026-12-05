/**
 * Nơi lưu dữ liệu bản demo (người dùng chốt 05/12): **mỗi tab một bộ dữ liệu**.
 * - `sessionStorage`: tải lại trang vẫn giữ thao tác; mở tab mới / đóng rồi mở lại link ⇒ dữ liệu mẫu mới.
 * - Người xem portfolio không thấy lại thao tác cũ của chính mình, và không ai đụng được dữ liệu của người khác.
 * Riêng lựa chọn "Dữ liệu dùng chung" (`clinic-his:data-source`) vẫn ở `localStorage` — đó là cài đặt của chủ bản demo, phải nhớ qua các lần mở.
 */
export function demoStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage
  } catch {
    return null
  }
}

/** Khoá vẫn giữ trong `localStorage` */
const KEEP_IN_LOCAL = new Set(['clinic-his:data-source'])

/**
 * Trước 05/12 dữ liệu demo, bản sao lưu và vai trò nằm trong `localStorage` (giữ mãi, mọi tab dùng chung).
 * Xoá các khoá đó để trình duyệt từng mở bản cũ không giữ vài MB dữ liệu không còn dùng.
 */
export function clearLegacyDemoKeys(storage: Pick<Storage, 'length' | 'key' | 'removeItem'> | null) {
  if (!storage) return
  try {
    const stale: string[] = []
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i)
      if (k && k.startsWith('clinic-his:') && !KEEP_IN_LOCAL.has(k)) stale.push(k)
    }
    stale.forEach((k) => storage.removeItem(k))
  } catch {
    /* bị chặn truy cập bộ nhớ – bỏ qua */
  }
}
