import { todayISO } from '@/lib/date'
import { daysBetweenISO, shiftDemoDates } from './demoShift'
import type { ClinicState, Patient, Visit } from './types'

/**
 * Chế độ dữ liệu dùng chung: tải dữ liệu từ /api/sync về thành ClinicState, và tính phần đã đổi để đẩy lên.
 * Mã truy cập do người dùng tự nhập lúc chạy; không lấy từ biến VITE_* (Vite sẽ đóng gói mã vào giao diện).
 */

export class SyncError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
  }
}

/** Danh mục sửa được: khoá trên máy chủ → trường trong state */
const CATALOGS = {
  services: 'services',
  cls_services: 'clsServices',
  paraclinical_combos: 'paraclinicalCombos',
  prescription_templates: 'prescriptionTemplates',
  result_templates: 'resultTemplates',
} as const satisfies Record<string, keyof ClinicState>
/** Cài đặt: khoá trên máy chủ → trường trong state */
const SETTINGS = {
  clinic_profile: 'clinicProfile',
  system: 'system',
  schedules: 'schedules',
  default_provider_id: 'defaultProviderId',
  emr_logs: 'emrLogs',
  report_downloads: 'reportDownloads',
} as const satisfies Record<string, keyof ClinicState>
/** Cài đặt máy chủ ghi ngày gốc của dữ liệu mẫu (`server/catalog.ts` DEMO_DAY_SETTING); app chỉ đọc */
const DEMO_DAY = 'demo_day'

/**
 * Số ngày đã dời dữ liệu máy chủ lúc tải về (hôm nay − ngày gốc). Dữ liệu trên máy chủ giữ theo ngày gốc (ngày nạp mẫu); app dời
 * mọi mốc ngày tới hôm nay như chế độ thường (`demoShift.ts`), lúc ghi lên thì dời ngược lại ⇒ cron làm mới mỗi đêm không chạy thì
 * hôm nào mở ra vẫn có ngày đang làm việc, ngày chưa tới chỉ có lịch hẹn. Máy chủ chưa ghi ngày gốc ⇒ 0 (không dời).
 */
let serverShift = 0

const shiftJson = <T>(value: T, days: number): T => (days ? (JSON.parse(shiftDemoDates(JSON.stringify(value), days)) as T) : value)

/** Mỗi lần đẩy tối đa bấy nhiêu bản ghi (máy chủ nhận ≤ 500, giữ thân request nhỏ) */
const PUSH_BATCH = 200

type FetchFn = typeof fetch

async function call<T>(key: string, method: string, path: string, body?: unknown, fetchImpl: FetchFn = fetch): Promise<T> {
  let res: Response
  try {
    res = await fetchImpl(`/api/${path}`, {
      method,
      headers: { 'x-clinic-key': key, ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new SyncError(0, 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.')
  }
  const data = (await res.json().catch(() => null)) as { error?: { message?: string } } | null
  if (!res.ok) {
    if (res.status === 401) throw new SyncError(401, 'Sai mã truy cập.')
    if (res.status === 404 && !data?.error) throw new SyncError(404, 'Máy chủ này không có API dữ liệu chung.')
    throw new SyncError(res.status, data?.error?.message ?? `Máy chủ báo lỗi ${res.status}.`)
  }
  // Trả về trang HTML / không phải JSON (địa chỉ không có API, vd. bản xem thử tĩnh) ⇒ không coi là kết nối được
  if (res.status === 204) return null as T
  if (data === null || typeof data !== 'object') throw new SyncError(404, 'Máy chủ này không có API dữ liệu chung.')
  return data as T
}

/** Thử mã truy cập trước khi chuyển chế độ (đọc một cài đặt, không ghi gì) */
export async function checkAccessKey(key: string, fetchImpl?: FetchFn) {
  await call(key, 'GET', 'settings/system', undefined, fetchImpl)
}

interface Snapshot {
  patients: Patient[]
  visits: Visit[]
  nextOffset: number | null
  catalog: Record<string, unknown[]>
  settings: Record<string, unknown>
}

/** Tải toàn bộ dữ liệu chung; phần giao diện (màn đang mở, bộ lọc...) giữ theo `base`, mục máy chủ chưa lưu (null) cũng giữ theo `base` */
export async function loadServerState(key: string, base: ClinicState, fetchImpl?: FetchFn, today = todayISO()): Promise<ClinicState> {
  const first = await call<Snapshot>(key, 'GET', 'sync', undefined, fetchImpl)
  const visits = [...first.visits]
  for (let at = first.nextOffset; at !== null; ) {
    const page = await call<{ visits: Visit[]; nextOffset: number | null }>(key, 'GET', `sync?offset=${at}`, undefined, fetchImpl)
    visits.push(...page.visits)
    at = page.nextOffset
  }
  const anchor = first.settings?.[DEMO_DAY]
  const shift = typeof anchor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(anchor) ? daysBetweenISO(anchor, today) : 0
  const data = shiftJson({ patients: first.patients, visits, catalog: first.catalog, settings: first.settings }, shift)
  serverShift = shift
  const next: ClinicState = { ...base, patients: data.patients, visits: data.visits }
  const loose = next as unknown as Record<string, unknown>
  for (const [kind, field] of Object.entries(CATALOGS)) if (Array.isArray(data.catalog[kind])) loose[field] = data.catalog[kind]
  for (const [k, field] of Object.entries(SETTINGS)) if (data.settings[k] !== undefined && data.settings[k] !== null) loose[field] = data.settings[k]
  return next
}

export interface ServerDiff {
  patients: Patient[]
  visits: Visit[]
  removedPatientIds: string[]
  catalogs: Record<string, unknown[]>
  settings: Record<string, unknown>
  empty: boolean
}

/**
 * Phần đã đổi so với lần đồng bộ trước. State bất biến (reducer chỉ tạo object mới cho bản ghi bị sửa)
 * ⇒ so theo tham chiếu là đủ, không phải so sâu cả nghìn lượt khám.
 */
export function diffForServer(prev: ClinicState, next: ClinicState): ServerDiff {
  const changed = <T extends { id: string }>(a: T[], b: T[]) => {
    const old = new Map(a.map((x) => [x.id, x]))
    return b.filter((x) => old.get(x.id) !== x)
  }
  const patients = prev.patients === next.patients ? [] : changed(prev.patients, next.patients)
  const visits = prev.visits === next.visits ? [] : changed(prev.visits, next.visits)
  const ids = new Set(next.patients.map((p) => p.id))
  const removedPatientIds = prev.patients === next.patients ? [] : prev.patients.filter((p) => !ids.has(p.id)).map((p) => p.id)
  const catalogs: Record<string, unknown[]> = {}
  for (const [kind, field] of Object.entries(CATALOGS)) {
    const v = next[field]
    if (v !== prev[field] && Array.isArray(v)) catalogs[kind] = v
  }
  const settings: Record<string, unknown> = {}
  for (const [k, field] of Object.entries(SETTINGS)) {
    const v = next[field]
    if (v !== prev[field] && v !== undefined && v !== null) settings[k] = v
  }
  const empty = !patients.length && !visits.length && !removedPatientIds.length && !Object.keys(catalogs).length && !Object.keys(settings).length
  return { patients, visits, removedPatientIds, catalogs, settings, empty }
}

/** Đẩy phần đã đổi lên (dời ngày ngược về ngày gốc của máy chủ): người bệnh trước (lượt khám tham chiếu tới), chia lô; rồi danh mục, cài đặt */
export async function pushChanges(key: string, diff: ServerDiff, fetchImpl?: FetchFn) {
  const d = shiftJson(diff, -serverShift)
  for (let i = 0; i < d.patients.length; i += PUSH_BATCH) {
    await call(key, 'POST', 'sync', { patients: d.patients.slice(i, i + PUSH_BATCH) }, fetchImpl)
  }
  for (let i = 0; i < d.visits.length; i += PUSH_BATCH) {
    await call(key, 'POST', 'sync', { visits: d.visits.slice(i, i + PUSH_BATCH) }, fetchImpl)
  }
  if (d.removedPatientIds.length) await call(key, 'POST', 'sync', { removedPatientIds: d.removedPatientIds }, fetchImpl)
  for (const [kind, items] of Object.entries(d.catalogs)) await call(key, 'PUT', `catalog/${kind}`, { items }, fetchImpl)
  for (const [k, data] of Object.entries(d.settings)) await call(key, 'PUT', `settings/${k}`, { data }, fetchImpl)
}
