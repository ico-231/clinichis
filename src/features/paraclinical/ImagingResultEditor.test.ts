import { describe, expect, it } from 'vitest'
import { resultChanged } from './ImagingResultEditor'
import type { ResultFile } from '@/store/types'

const img = (id: string): ResultFile => ({ id, name: `${id}.jpg`, type: 'image/jpeg', size: 1, dataUrl: 'data:,', at: '2026-12-03T00:00:00.000Z' })
const empty = { description: '', conclusion: '', recommendation: '', images: [], files: [] }

describe('resultChanged — hỏi lại khi đóng phiếu CĐHA chưa lưu', () => {
  it('phiếu mới chưa nhập gì: không hỏi', () => {
    expect(resultChanged(undefined, empty)).toBe(false)
  })

  it('đã gõ mô tả hoặc thêm ảnh: hỏi', () => {
    expect(resultChanged(undefined, { ...empty, description: '<p>Gan to</p>' })).toBe(true)
    expect(resultChanged(undefined, { ...empty, images: [img('a')] })).toBe(true)
  })

  it('mở lại kết quả đã lưu, không sửa: không hỏi; xoá một ảnh: hỏi', () => {
    const saved = { ...empty, conclusion: 'Bình thường', images: [img('a'), img('b')] }
    expect(resultChanged(saved, { ...saved, images: [img('a'), img('b')] })).toBe(false)
    expect(resultChanged(saved, { ...saved, images: [img('a')] })).toBe(true)
  })
})
