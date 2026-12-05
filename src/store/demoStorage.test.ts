import { describe, expect, it } from 'vitest'
import { clearLegacyDemoKeys } from './demoStorage'

function fakeStorage(entries: Record<string, string>) {
  const m = new Map(Object.entries(entries))
  return {
    get length() {
      return m.size
    },
    key: (i: number) => [...m.keys()][i] ?? null,
    removeItem: (k: string) => void m.delete(k),
    keys: () => [...m.keys()].sort(),
  }
}

describe('clearLegacyDemoKeys', () => {
  it('xoá dữ liệu demo / vai trò / sao lưu cũ của app, giữ lựa chọn dữ liệu dùng chung và khoá của trang khác', () => {
    const s = fakeStorage({
      'clinic-his:state': '{}',
      'clinic-his:demo-day': '2026-12-01',
      'clinic-his:role': 'doctor',
      'clinic-his:backup-v5': '{}',
      'clinic-his:state:broken-backup': '{}',
      'clinic-his:data-source': '{"mode":"server"}',
      'other-app:key': 'x',
    })
    clearLegacyDemoKeys(s)
    expect(s.keys()).toEqual(['clinic-his:data-source', 'other-app:key'])
  })

  it('không có bộ nhớ (bị chặn) thì bỏ qua', () => {
    expect(() => clearLegacyDemoKeys(null)).not.toThrow()
  })
})
