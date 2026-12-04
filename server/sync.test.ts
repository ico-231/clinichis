import { afterEach, describe, expect, it } from 'vitest'
import type { Patient, Visit } from '../src/store/types'
import { setReposForTest } from './http'
import { createMemoryRepos } from './memoryRepo'
import { createSupabaseRepos } from './supabaseRepo'
import { SYNC_PAGE, syncService } from './sync'
import * as route from './routes/sync'

const patient = (patch: Partial<Patient> = {}): Patient => ({
  id: 'p1', code: 'BN00000001', fullName: 'Lê Gia Bảo', dob: '2021-03-04', gender: 'male', phone: '0912000111', address: 'Hà Nội',
  createdAt: '2026-11-20T02:00:00.000Z', ...patch,
})
const visit = (patch: Partial<Visit> = {}): Visit => ({
  id: 'v1', code: 'YMD2026112000000001', patientId: 'p1', queueNumber: 1, date: '2026-11-20', time: '08:00', doctorId: 'd1', roomId: 'r1',
  serviceId: 's1', fee: 150000, payments: [], paymentStatus: 'unpaid', status: 'waiting', patientType: 'new', category: 'walk_in',
  source: 'direct', reason: 'Sốt', note: '', createdAt: '2026-11-20T01:00:00.000Z', ...patch,
})

describe('syncService', () => {
  it('tải về: người bệnh + danh mục mặc định + cài đặt + lượt khám theo trang', async () => {
    const visits = Array.from({ length: SYNC_PAGE + 5 }, (_, i) => visit({ id: `v${i}`, code: `C${i}`, queueNumber: i + 1 }))
    const svc = syncService(createMemoryRepos({ patients: [patient()], visits }))
    const first = await svc.snapshot()
    expect(first.patients.map((p) => p.id)).toEqual(['p1'])
    expect(first.catalog.services?.length).toBeGreaterThan(0)
    expect(Object.keys(first.settings)).toEqual(expect.arrayContaining(['system', 'schedules', 'default_provider_id']))
    expect(first.visits).toHaveLength(SYNC_PAGE)
    expect(first.nextOffset).toBe(SYNC_PAGE)
    const rest = await svc.visitsPage(SYNC_PAGE)
    expect(rest.visits).toHaveLength(5)
    expect(rest.nextOffset).toBeNull()
  })

  it('đẩy lên: ghi đè theo id (cả địa chỉ cũ), bỏ trường lạ, xoá người bệnh kéo theo lượt khám', async () => {
    const repos = createMemoryRepos()
    const svc = syncService(repos)
    const old = { province: 'Tỉnh Hà Tây', district: 'Huyện Ba Vì', ward: 'Xã Tản Lĩnh' }
    await svc.push({ patients: [{ ...patient({ oldAddress: old }), hack: 1 }], visits: [visit()] })
    expect(await repos.patients.get('p1')).toMatchObject({ oldAddress: old })
    expect(await repos.patients.get('p1')).not.toHaveProperty('hack')
    await svc.push({ visits: [visit({ status: 'done' })] })
    expect((await repos.visits.get('v1'))?.status).toBe('done')
    await svc.push({ removedPatientIds: ['p1'] })
    expect(await repos.patients.get('p1')).toBeNull()
    expect(await repos.visits.get('v1')).toBeNull()
  })

  it('từ chối dữ liệu sai (422) và STT trùng trong ngày (409)', async () => {
    const svc = syncService(createMemoryRepos({ patients: [patient()], visits: [visit()] }))
    await expect(svc.push({ patients: [patient({ gender: 'x' as Patient['gender'] })] })).rejects.toMatchObject({ status: 422, fields: { 'patients.0': expect.any(String) } })
    await expect(svc.push({ visits: [visit({ status: 'lạ' as Visit['status'] })] })).rejects.toMatchObject({ status: 422 })
    await expect(svc.push({ visits: 'abc' })).rejects.toMatchObject({ status: 422 })
    await expect(svc.push({ visits: [visit({ id: 'v2', code: 'C2' })] })).rejects.toMatchObject({ status: 409 })
  })
})

describe('/api/sync', () => {
  afterEach(() => {
    setReposForTest(null)
    delete process.env.CLINIC_API_KEY
    delete process.env.CLINIC_DATA
  })

  it('POST bị ẩn (404) khi máy chủ chưa đặt mã truy cập; đặt rồi thì cần đúng mã', async () => {
    setReposForTest(createMemoryRepos())
    const body = JSON.stringify({ patients: [patient()] })
    expect((await route.POST(new Request('http://x/api/sync', { method: 'POST', body }))).status).toBe(404)
    process.env.CLINIC_API_KEY = 'k1'
    expect((await route.POST(new Request('http://x/api/sync', { method: 'POST', body }))).status).toBe(401)
    const ok = await route.POST(new Request('http://x/api/sync', { method: 'POST', body, headers: { 'x-clinic-key': 'k1' } }))
    expect(ok.status).toBe(200)
    expect(await ok.json()).toEqual({ patients: 1, visits: 0, removed: 0 })
    const got = await route.GET(new Request('http://x/api/sync', { headers: { 'x-clinic-key': 'k1' } }))
    expect(((await got.json()) as { patients: Patient[] }).patients).toHaveLength(1)
  })

  it('Supabase: ghi đè theo id có khai báo cột, tải trang lượt khám theo ngày tăng dần', async () => {
    const calls: { url: string; init?: RequestInit }[] = []
    const fake = (async (url: string, init?: RequestInit) => {
      calls.push({ url, init })
      return new Response('[]', { status: 200 })
    }) as typeof fetch
    const repos = createSupabaseRepos('https://db.example', 'sb_secret_x', fake)
    await repos.patients.upsert([patient({ oldAddress: { province: 'A', district: 'B', ward: 'C' } })])
    expect(calls[0].url).toContain('/rest/v1/patients?on_conflict=id&columns=')
    expect(calls[0].url).toContain('old_address')
    expect(new Headers(calls[0].init?.headers).get('Prefer')).toBe('resolution=merge-duplicates,missing=default')
    await repos.visits.page(300, 300)
    expect(calls[1].url).toContain('order=date.asc%2Cid.asc&limit=300&offset=300')
  })
})
