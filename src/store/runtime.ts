/**
 * Giá trị dùng chung đọc lúc chạy, đồng bộ từ cài đặt Hệ thống (xem catalogSync.ts):
 * tên người dùng đang đăng nhập, tiền tố & độ dài mã phiếu.
 */
export const RUNTIME = {
  userName: 'Nguyễn Đắc Nghĩa',
  codePrefix: 'YMD',
  /** Số chữ số phần thứ tự của mã = "Độ dài tối thiểu" ở Hệ thống › Cài đặt chung (ảnh 042: YMD20261113 + 00000003) */
  seqDigits: 8,
}

/** "Độ dài tối thiểu" (ô nhập 4–11) → số chữ số phần thứ tự của mã */
export const seqDigitsFor = (codeMinLength?: number) => Math.min(11, Math.max(4, Math.round(codeMinLength ?? 8) || 8))

export const currentUser = () => RUNTIME.userName

/** Mã khám / mã phiếu: TIỀN_TỐ + yyyymmdd + số thứ tự */
export const runtimeCode = (dateIso: string, seq: number) => `${RUNTIME.codePrefix}${dateIso.replace(/-/g, '')}${String(seq).padStart(RUNTIME.seqDigits, '0')}`
