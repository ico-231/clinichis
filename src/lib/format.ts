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

const DIGIT_WORDS = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín']

/** Đọc một nhóm 3 chữ số; `full` = không phải nhóm đầu ⇒ đọc đủ "không trăm", "linh" */
function readTriple(n: number, full: boolean) {
  const h = Math.floor(n / 100)
  const t = Math.floor((n % 100) / 10)
  const u = n % 10
  const out: string[] = []
  if (h > 0 || full) out.push(`${DIGIT_WORDS[h]} trăm`)
  if (t === 0) {
    if (u > 0 && (h > 0 || full)) out.push('linh')
  } else out.push(t === 1 ? 'mười' : `${DIGIT_WORDS[t]} mươi`)
  if (u > 0) out.push(u === 1 && t >= 2 ? 'mốt' : u === 5 && t >= 1 ? 'lăm' : u === 4 && t >= 2 ? 'tư' : DIGIT_WORDS[u])
  return out.join(' ')
}

/**
 * Số tiền viết bằng chữ cho phiếu thu: 150000 ⇒ "Một trăm năm mươi nghìn đồng", 1250500 ⇒ "Một triệu hai trăm năm mươi nghìn năm trăm đồng".
 * Nhóm toàn số 0 bỏ qua; nhóm sau nhóm đầu đọc đủ "không trăm", "linh" (1005000 ⇒ "Một triệu không trăm linh năm nghìn đồng").
 */
export function moneyInWords(value: number) {
  let n = Math.round(Math.abs(value))
  if (n === 0) return 'Không đồng'
  const units = ['', ' nghìn', ' triệu', ' tỷ']
  const groups: number[] = []
  while (n > 0) {
    groups.push(n % 1000)
    n = Math.floor(n / 1000)
  }
  const parts: string[] = []
  for (let i = groups.length - 1; i >= 0; i--) {
    if (!groups[i]) continue
    // Từ nghìn tỷ trở lên: "nghìn tỷ", "triệu tỷ"
    const unit = i < 4 ? units[i] : `${units[i % 3 || 3]} tỷ`.replace('  ', ' ')
    parts.push(`${readTriple(groups[i], i < groups.length - 1)}${unit}`)
  }
  const s = `${value < 0 ? 'âm ' : ''}${parts.join(' ')} đồng`
  return s.charAt(0).toLocaleUpperCase('vi') + s.slice(1)
}
