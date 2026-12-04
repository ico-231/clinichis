import { describe, expect, it } from 'vitest'
import { DRUGS, pediatricLimit } from './drugCatalog'
import { ICD10 } from './icd10'
import { createSeedState } from './seed'
import { cbcRanges } from './seedExtras'

describe('Góp ý chuyên môn nhi', () => {
  it('Domperidon: nhắc khi bé dưới 12 tuổi hoặc dưới 35 kg; thuốc khác không nhắc', () => {
    const dom = DRUGS.find((d) => d.activeIngredient === 'Domperidon')!
    expect(pediatricLimit(dom, 5)).toBe('Không dùng cho trẻ dưới 12 tuổi hoặc dưới 35 kg')
    expect(pediatricLimit(dom, 13, 30)).not.toBeNull()
    expect(pediatricLimit(dom, 13, 40)).toBeNull()
    // Chưa nhập cân nặng: chỉ xét tuổi
    expect(pediatricLimit(dom, 14)).toBeNull()
    const para = DRUGS.find((d) => /paracetamol/i.test(d.activeIngredient ?? ''))!
    expect(pediatricLimit(para, 2, 12)).toBeNull()
  })

  it('khoảng tham chiếu công thức máu đổi theo tuổi (trẻ nhỏ khác người lớn), HGB tuổi dậy thì theo giới', () => {
    expect(cbcRanges(12, 'male').hgb).toBe('105 – 135')
    expect(cbcRanges(12, 'male').neu).toBe('21 – 67')
    expect(cbcRanges(48, 'female').wbc).toBe('5,0 – 13,2')
    expect(cbcRanges(180, 'male').hgb).toBe('130 – 160')
    expect(cbcRanges(180, 'female').hgb).toBe('120 – 160')
    expect(cbcRanges(300, 'male').wbc).toBe('3,5 – 10,8')
  })

  it('kết quả xét nghiệm mẫu ghi khoảng tham chiếu đúng tuổi của bé', () => {
    const { patients, visits } = createSeedState()
    const sheets = visits.flatMap((v) =>
      (v.paraclinicalOrders ?? []).flatMap((o) => (o.result?.files ?? []).filter((f) => f.name === 'ket-qua-cls_i1.svg').map((f) => ({ v, svg: decodeURIComponent(f.dataUrl) }))),
    )
    expect(sheets.length).toBeGreaterThan(0)
    const byId = new Map(patients.map((p) => [p.id, p]))
    for (const { v, svg } of sheets) {
      const p = byId.get(v.patientId)!
      const months = (Number(v.date.slice(0, 4)) - Number(p.dob.slice(0, 4))) * 12 + Number(v.date.slice(5, 7)) - Number(p.dob.slice(5, 7))
      // Bé 6 tháng – 2 tuổi: HGB 105 – 135 g/L, không phải khoảng người lớn
      if (months >= 7 && months <= 22) expect(svg).toContain('105 – 135 g/L')
      expect(svg).not.toContain('4,0 – 10,0 G/L')
    }
  })

  it('lượt tư vấn tiêm chủng mẫu dùng mã nhóm Z27 (vắc xin phối hợp), mã có trong danh mục', () => {
    for (const code of ['Z27.1', 'Z27.8']) expect(ICD10.some((d) => d.code === code)).toBe(true)
    const { visits } = createSeedState()
    const vaccine = visits.filter((v) => v.serviceId === 's7' && v.exam?.diagnoses?.length)
    expect(vaccine.length).toBeGreaterThan(0)
    for (const v of vaccine) expect(v.exam!.diagnoses.map((d) => d.code)).toEqual(['Z27.8'])
  })
})
