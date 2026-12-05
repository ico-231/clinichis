import { describe, expect, it } from 'vitest'
import { toCsv } from './csv'
import { addDays, addMinutesToTime, ageInMonths, ageInYears, ageLabel, monthsBefore, formatDateVN, isoToTyped, isUnder72Months, localDateOf, readTypedDate } from './date'
import { cleanMeasure, formatDecimal, formatMoney, formatPhone, initials, moneyInWords, normalizeText } from './format'
import { FILE_BUDGET_BYTES, formatBytes, overBudget, storedFileBytes } from './files'

const BOM = '﻿'
const body = (csv: string) => csv.slice(BOM.length).split('\r\n')

describe('toCsv', () => {
  it('có BOM, phân tách dòng CRLF, bọc ô có dấu phẩy / ngoặc kép / xuống dòng', () => {
    const csv = toCsv(['Tên', 'Ghi chú'], [['A, B', 'nói "chào"'], ['x', 'dòng 1\ndòng 2']])
    expect(csv.startsWith(BOM)).toBe(true)
    const [h, r1] = body(csv)
    expect(h).toBe('Tên,Ghi chú')
    expect(r1).toBe('"A, B","nói ""chào"""')
    expect(csv).toContain('"dòng 1\ndòng 2"')
  })

  it('chặn CSV injection với chuỗi bắt đầu bằng = + - @', () => {
    const [, r] = body(toCsv(['a', 'b', 'c', 'd'], [['=HYPERLINK("x")', '+1+1', '@SUM(A1)', '-2+3']]))
    expect(r).toBe(`"'=HYPERLINK(""x"")",'+1+1,'@SUM(A1),'-2+3`)
  })

  it('giữ nguyên số âm, chuỗi số âm và ô "--"', () => {
    const [, r] = body(toCsv(['a', 'b', 'c'], [[-150000, '-150.000', '--']]))
    expect(r).toBe('-150000,-150.000,--')
  })
})

describe('ngày giờ', () => {
  it('tuổi nhi khoa: ngày / tháng / tuổi', () => {
    expect(ageLabel('2026-11-10', '2026-11-22')).toBe('12 ngày')
    expect(ageLabel('2026-05-22', '2026-11-22')).toBe('6 tháng')
    expect(ageLabel('2025-01-23', '2026-11-22')).toBe('21 tháng')
    expect(ageLabel('2020-11-23', '2026-11-22')).toBe('5 tuổi')
    expect(ageLabel('2027-01-01', '2026-11-22')).toBe('')
  })

  it('đơn thuốc trẻ dưới 72 tháng ghi số tháng tuổi', () => {
    expect(ageLabel('2023-06-10', '2026-12-04', 72)).toBe('41 tháng')
    expect(ageLabel('2020-12-05', '2026-12-04', 72)).toBe('71 tháng')
    expect(ageLabel('2020-12-04', '2026-12-04', 72)).toBe('6 tuổi')
    expect(isUnder72Months('2020-12-05', '2026-12-04')).toBe(true)
    expect(isUnder72Months('2020-12-04', '2026-12-04')).toBe(false)
    expect(isUnder72Months('', '2026-12-04')).toBe(false)
  })

  it('ageInYears tính đúng trước / sau sinh nhật', () => {
    expect(ageInYears('2020-11-22', '2026-11-22')).toBe(6)
    expect(ageInYears('2020-11-23', '2026-11-22')).toBe(5)
  })

  it('addDays qua cuối tháng / năm nhuận, addMinutesToTime qua nửa đêm', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addMinutesToTime('23:45', 30)).toBe('00:15')
    expect(addMinutesToTime('bad', 30)).toBe('bad')
    expect(formatDateVN('2026-11-22')).toBe('22/11/2026')
  })
})

describe('định dạng', () => {
  it('tiền, số điện thoại, chữ viết tắt', () => {
    expect(formatMoney(150000)).toBe('150.000đ')
    expect(formatPhone('0901234567')).toBe('0901 234 567')
    expect(formatPhone('+84 90')).toBe('+84 90')
    expect(initials('Nguyễn Văn An')).toBe('NA')
  })

  it('tìm không dấu: bỏ dấu, đ -> d, chữ thường', () => {
    expect(normalizeText('  Đặng Thị Ánh ')).toBe('dang thi anh')
  })

  it('số thập phân hiển thị dấu phẩy (sinh hiệu, số lần khám trung bình, dung lượng tệp)', () => {
    expect(formatDecimal('36.5')).toBe('36,5')
    expect(formatDecimal('16,1')).toBe('16,1')
    expect(formatDecimal(undefined)).toBe('')
    expect(formatDecimal((6.888).toFixed(2))).toBe('6,89')
    expect(formatBytes(2.5 * 1024 * 1024)).toBe('2,5 MB')
    expect(formatBytes(300)).toBe('1 KB')
  })
})

describe('moneyInWords — số tiền bằng chữ trên phiếu thu', () => {
  it('đọc đúng cách đọc tiếng Việt', () => {
    expect(moneyInWords(0)).toBe('Không đồng')
    expect(moneyInWords(150_000)).toBe('Một trăm năm mươi nghìn đồng')
    expect(moneyInWords(15_000)).toBe('Mười lăm nghìn đồng')
    expect(moneyInWords(21_000)).toBe('Hai mươi mốt nghìn đồng')
    expect(moneyInWords(24_000)).toBe('Hai mươi tư nghìn đồng')
    expect(moneyInWords(105_000)).toBe('Một trăm linh năm nghìn đồng')
    expect(moneyInWords(1_250_500)).toBe('Một triệu hai trăm năm mươi nghìn năm trăm đồng')
    expect(moneyInWords(1_005_000)).toBe('Một triệu không trăm linh năm nghìn đồng')
    expect(moneyInWords(2_000_050)).toBe('Hai triệu không trăm năm mươi đồng')
    expect(moneyInWords(3_000_000_000)).toBe('Ba tỷ đồng')
  })
})

describe('cleanMeasure — ô sinh hiệu', () => {
  it('một dấu thập phân, bỏ chữ, giới hạn số chữ số', () => {
    expect(cleanMeasure('9a5,5.')).toBe('95,5')
    expect(cleanMeasure('36.5.2')).toBe('36.52')
    expect(cleanMeasure(',5')).toBe('5')
    expect(cleanMeasure('1234567')).toBe('12345')
  })
  it('số nguyên cho mạch / SpO2 / huyết áp', () => {
    expect(cleanMeasure('98,5', { decimal: false, maxDigits: 3 })).toBe('985')
    expect(cleanMeasure('1200', { decimal: false, maxDigits: 3 })).toBe('120')
  })
})

describe('monthsBefore — ô Tuổi theo tháng ở ngăn người bệnh', () => {
  it('cùng ngày của n tháng trước; tháng ngắn hơn thì ngày cuối tháng; đọc lại đúng n tháng', () => {
    expect(monthsBefore('2026-12-05', 1)).toBe('2026-11-05')
    expect(monthsBefore('2026-12-05', 12)).toBe('2025-12-05')
    expect(monthsBefore('2026-03-31', 1)).toBe('2026-02-28')
    expect(monthsBefore('2026-01-15', 2)).toBe('2025-11-15')
    for (const today of ['2026-12-05', '2026-03-31', '2026-01-01', '2028-02-29']) {
      for (const n of [0, 1, 2, 3, 6, 11, 12, 23, 35, 71]) expect(ageInMonths(monthsBefore(today, n), today)).toBe(n)
    }
  })
})

describe('readTypedDate — gõ ngày tay ở ô ngày', () => {
  it('tự chèn dấu "/" khi đang gõ, chưa đủ 8 số thì chưa có ngày', () => {
    expect(readTypedDate('0102')).toEqual({ text: '01 / 02', iso: null })
    expect(readTypedDate('010220')).toEqual({ text: '01 / 02 / 20', iso: null })
  })

  it('đủ 8 số của ngày có thật: trả ngày ISO; ngày không có thật / trước 1900: không', () => {
    expect(readTypedDate('01/02/2020')).toEqual({ text: '01 / 02 / 2020', iso: '2020-02-01' })
    expect(readTypedDate('31022020').iso).toBeNull()
    expect(readTypedDate('01011899').iso).toBeNull()
  })

  it('ngoài khoảng min–max thì không nhận', () => {
    expect(readTypedDate('05122026', '2026-12-04').iso).toBe('2026-12-05')
    expect(readTypedDate('03122026', '2026-12-04').iso).toBeNull()
    expect(readTypedDate('03122026', undefined, '2026-12-02').iso).toBeNull()
  })

  it('isoToTyped hiển thị lại đúng định dạng', () => {
    expect(isoToTyped('2020-02-01')).toBe('01 / 02 / 2020')
    expect(isoToTyped('')).toBe('')
  })
})

describe('localDateOf — ngày theo giờ máy của mốc thời gian UTC', () => {
  it('tạo lúc 6 giờ sáng ngày 04/12 ở Việt Nam (23:00 UTC ngày 03) vẫn là ngày 04/12', () => {
    const at = new Date(2026, 11, 4, 6, 0).toISOString()
    expect(localDateOf(at)).toBe('2026-12-04')
  })
  it('chuỗi chỉ có ngày giữ nguyên', () => {
    expect(localDateOf('2026-12-04')).toBe('2026-12-04')
  })
})

describe('Hạn mức tệp kết quả (bản demo lưu trong trình duyệt)', () => {
  const f = (size: number) => ({ size })
  const visits = [
    { id: 'v1', paraclinicalOrders: [{ id: 'o1', result: { images: [f(100)], files: [f(200)] } }, { id: 'o2' }] },
    { id: 'v2', paraclinicalOrders: [{ id: 'o3', result: { images: [], files: [f(1000)] } }] },
    { id: 'v3' },
  ]
  it('cộng ảnh + tệp mọi phiếu; bỏ qua phiếu đang sửa', () => {
    expect(storedFileBytes(visits)).toBe(1300)
    expect(storedFileBytes(visits, { visitId: 'v2', orderId: 'o3' })).toBe(300)
  })
  it('chặn khi tổng vượt hạn mức, vừa khít thì cho', () => {
    expect(overBudget(FILE_BUDGET_BYTES - 10, f(10))).toBe(false)
    expect(overBudget(FILE_BUDGET_BYTES - 10, f(11))).toBe(true)
  })
})
