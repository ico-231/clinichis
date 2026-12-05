import { afterEach, describe, expect, it } from 'vitest'
import { createSeedState } from './seed'
import { SERVICES } from './catalog'
import { checkAccessKey, diffForServer, loadServerState, pushChanges, SyncError } from './serverSync'
import { route } from '../../server/router'
import { setReposForTest } from '../../server/http'
import { createMemoryRepos } from '../../server/memoryRepo'
import type { ClinicState } from './types'

/** fetch giả gọi thẳng bộ định tuyến API (kho trong bộ nhớ): thử trọn đường app ⇄ máy chủ không cần mạng */
const apiFetch = (async (input: RequestInfo | URL, init?: RequestInit) => route(new Request(new URL(String(input), 'http://x'), init))) as typeof fetch

// Có 60 ngày lịch sử ⇒ hơn 600 lượt khám, tải về qua nhiều trang
const base = createSeedState()

describe('serverSync — chế độ dữ liệu dùng chung', () => {
  afterEach(() => {
    setReposForTest(null)
    delete process.env.CLINIC_API_KEY
  })

  it('diffForServer chỉ lấy bản ghi / danh mục / cài đặt đã đổi (so theo tham chiếu)', () => {
    expect(diffForServer(base, { ...base, ui: { ...base.ui, activeRoute: 'lab' } }).empty).toBe(true)
    const v0 = base.visits[0]
    const next: ClinicState = {
      ...base,
      visits: base.visits.map((v) => (v.id === v0.id ? { ...v, note: 'sửa' } : v)),
      patients: base.patients.slice(1),
      services: [...(base.services ?? [])],
      system: base.system ? { ...base.system } : base.system,
    }
    const d = diffForServer(base, next)
    expect(d.visits.map((v) => v.id)).toEqual([v0.id])
    expect(d.patients).toEqual([])
    expect(d.removedPatientIds).toEqual([base.patients[0].id])
    expect(Object.keys(d.catalogs)).toEqual(['services'])
    expect(Object.keys(d.settings)).toEqual(base.system ? ['system'] : [])
    expect(d.empty).toBe(false)
  })

  it('sai mã truy cập → báo "Sai mã truy cập."; đúng mã thì qua', async () => {
    setReposForTest(createMemoryRepos())
    process.env.CLINIC_API_KEY = 'k1'
    await expect(checkAccessKey('sai', apiFetch)).rejects.toThrow('Sai mã truy cập.')
    await expect(checkAccessKey('sai', apiFetch)).rejects.toBeInstanceOf(SyncError)
    await expect(checkAccessKey('k1', apiFetch)).resolves.toBeUndefined()
  })

  it('địa chỉ không có API (trả trang HTML) → báo rõ, không coi là kết nối được', async () => {
    const htmlFetch = (async () => new Response('<!doctype html><html></html>', { status: 200, headers: { 'Content-Type': 'text/html' } })) as typeof fetch
    await expect(checkAccessKey('bat-ky', htmlFetch)).rejects.toThrow('Máy chủ này không có API dữ liệu chung.')
    await expect(loadServerState('bat-ky', base, htmlFetch)).rejects.toBeInstanceOf(SyncError)
  })

  it('đẩy lên rồi tải về trên "máy khác": cùng người bệnh, lượt khám (nhiều trang), danh mục', async () => {
    setReposForTest(createMemoryRepos())
    process.env.CLINIC_API_KEY = 'k1'
    const empty: ClinicState = { ...base, patients: [], visits: [] }
    // State mẫu không có trường services (dùng danh mục mặc định) ⇒ sửa giá một dịch vụ của danh mục mặc định
    const changed: ClinicState = { ...base, services: SERVICES.map((s, i) => (i === 0 ? { ...s, price: s.price + 1000 } : s)) }
    await pushChanges('k1', diffForServer(empty, changed), apiFetch)

    const other = await loadServerState('k1', { ...base, patients: [], visits: [] }, apiFetch)
    expect(other.patients).toHaveLength(base.patients.length)
    expect(other.visits.length).toBe(base.visits.length)
    expect(new Set(other.visits.map((v) => v.id))).toEqual(new Set(base.visits.map((v) => v.id)))
    expect(other.services?.[0].price).toBe(SERVICES[0].price + 1000)
    // Lượt khám đầy đủ như lúc gửi (exam, payments...)
    const sample = base.visits.find((v) => v.exam && v.payments.length)!
    expect(other.visits.find((v) => v.id === sample.id)).toEqual(sample)
  })
})
