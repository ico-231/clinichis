import { describe, expect, it } from 'vitest'
import { ICD10 } from './icd10'
import { PARACLINICAL_SERVICES } from './paraclinicalCatalog'
import { normalizeText } from '@/lib/format'

describe('Danh mục ICD-10 rút gọn', () => {
  it('mã không trùng, xếp theo thứ tự mã (danh sách chọn và bộ lọc báo cáo dễ dò)', () => {
    const codes = ICD10.map((d) => d.code)
    expect(new Set(codes).size).toBe(codes.length)
    expect([...codes].sort((a, b) => a.localeCompare(b))).toEqual(codes)
  })

  it('có mã cúm khi danh mục CLS có test cúm: gõ "cum" (không dấu) ra chẩn đoán có mã', () => {
    expect(PARACLINICAL_SERVICES.some((s) => normalizeText(s.name).includes('cum'))).toBe(true)
    const found = ICD10.filter((d) => normalizeText(`${d.code} ${d.name}`).includes('cum')).map((d) => d.code)
    expect(found).toEqual(expect.arrayContaining(['J10.1', 'J11.1']))
  })
})
