import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'

/**
 * Render thẳng vào document.body ngay lần render đầu (ứng dụng chỉ chạy trên trình duyệt).
 * Không đợi mount: hook của hộp thoại (useOverlayBehavior) cần thấy hộp trên trang ngay trong effect
 * để đưa focus vào hộp và giữ phím Tab bên trong.
 */
export function Portal({ children }: { children: ReactNode }) {
  return typeof document === 'undefined' ? null : createPortal(children, document.body)
}
