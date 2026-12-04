const currency = new Intl.NumberFormat('vi-VN')

export function formatMoney(value: number) {
  return `${currency.format(Math.round(value))}đ`
}

export function formatNumber(value: number) {
  return currency.format(value)
}

/**
 * Làm sạch ô số đo khi gõ: chỉ chữ số, tối đa một dấu thập phân (giữ dấu gõ đầu tiên), tối đa `maxDigits` chữ số.
 * `decimal: false` (mạch, nhịp thở, SpO2, huyết áp) ⇒ chỉ số nguyên. Trước đây "95,5." hay "36.5.2" lọt qua ⇒ BMI không tính được.
 */
export function cleanMeasure(raw: string, { decimal = true, maxDigits = 5 } = {}) {
  let out = ''
  let digits = 0
  let sep = false
  for (const ch of raw) {
    if (ch >= '0' && ch <= '9') {
      if (digits >= maxDigits) continue
      out += ch
      digits++
    } else if (decimal && (ch === '.' || ch === ',') && !sep && out) {
      out += ch
      sep = true
    }
  }
  return out
}

/** Số đo nhập dạng chuỗi ("16.1") in theo kiểu Việt Nam: dấu phẩy thập phân ("16,1") */
export const formatDecimal = (value?: string) => (value ?? '').replace('.', ',')

export function formatPhone(phone: string) {
  const digits = phone.replace(/\D/g, '')
  if (digits.length === 10) return `${digits.slice(0, 4)} ${digits.slice(4, 7)} ${digits.slice(7)}`
  return phone
}

/** Bỏ dấu tiếng Việt để tìm kiếm không phân biệt dấu */
export function normalizeText(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()
}

export function initials(name: string) {
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}
