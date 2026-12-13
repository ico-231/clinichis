import { DOCTORS, ROOMS, SERVICES } from '../src/store/catalog.js'
import { DRUGS } from '../src/store/drugCatalog.js'
import { PARACLINICAL_PROVIDERS, PARACLINICAL_SERVICES } from '../src/store/paraclinicalCatalog.js'
import { createSeedState } from '../src/store/seed.js'
import type { ClinicState, ParaclinicalServiceItem } from '../src/store/types.js'
import { ApiError } from './errors.js'
import type { Repos } from './repo.js'
import { isISODate, todayVN } from './time.js'

type Item = { id: string } & Record<string, unknown>
const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isMoney = (n: unknown) => typeof n === 'number' && Number.isInteger(n) && n >= 0
const text = (v: unknown) => typeof v === 'string' && v.trim().length > 0

/** Kiểm tra từng mục theo loại danh mục; trả về lỗi (rỗng = hợp lệ) */
type Check = (it: Record<string, unknown>) => string | null
const nameRequired: Check = (it) => (text(it.name) ? null : 'Thiếu tên')

/**
 * Khoá cài đặt ghi "ngày của bộ dữ liệu mẫu" trên máy chủ (ngày nạp mẫu, giờ VN — `server/seed.ts` ghi khi nạp).
 * App ở chế độ dữ liệu dùng chung dời mọi mốc ngày từ ngày này tới hôm nay lúc tải về, dời ngược lúc ghi lên
 * (`src/store/serverSync.ts`), như chế độ thường dời dữ liệu của tab (`demoShift.ts`). Chưa có (dữ liệu nạp trước 05/12) ⇒ không dời.
 */
export const DEMO_DAY_SETTING = 'demo_day'

/** Ngày gốc của dữ liệu trên máy chủ: ngày nạp mẫu nếu có, không thì hôm nay (giờ VN) */
export async function demoAnchorDay(repos: Repos): Promise<string> {
  const saved = await repos.settings.get<string>(DEMO_DAY_SETTING)
  return isISODate(saved) ? saved : todayVN()
}

/**
 * Danh mục / cài đặt mặc định (khi máy chủ chưa lưu) lấy đúng phần tương ứng của dữ liệu mẫu ở chế độ thường
 * (`createSeedState`) ⇒ hai chế độ không lệch nhau (lab nội bộ đủ dịch vụ, combo, mẫu kết quả, nhân viên, lịch nghỉ...).
 * Không cần lượt khám lịch sử (historyDays: 0, ~25 ms); giữ vài ngày gần nhất trong bộ nhớ của hàm máy chủ.
 */
const seedCache = new Map<string, ClinicState>()
function seedParts(day: string): ClinicState {
  let s = seedCache.get(day)
  if (!s) {
    const prevTZ = process.env.TZ || Intl.DateTimeFormat().resolvedOptions().timeZone
    process.env.TZ = 'Asia/Ho_Chi_Minh' // như inVietnamTime (server/seed.ts): mốc giờ theo giờ VN
    try {
      s = createSeedState({ today: day, historyDays: 0 })
    } finally {
      process.env.TZ = prevTZ
    }
    if (seedCache.size >= 3) seedCache.delete(seedCache.keys().next().value!)
    seedCache.set(day, s)
  }
  return s
}
/** Danh mục không phụ thuộc ngày: lấy bản đã tính bất kỳ, chưa có thì tính theo hôm nay */
const anySeed = () => seedCache.values().next().value ?? seedParts(todayVN())

/** Danh mục sửa được: mặc định lấy đúng dữ liệu mẫu của 1.0 khi chưa từng lưu */
const EDITABLE: Record<string, { defaults: () => unknown[]; check: Check }> = {
  services: { defaults: () => SERVICES, check: (it) => nameRequired(it) ?? (isMoney(it.price) ? null : 'Giá phải là số nguyên không âm') },
  cls_services: {
    defaults: () => anySeed().clsServices ?? [],
    check: (it) =>
      nameRequired(it) ??
      (isMoney(it.price) ? null : 'Giá phải là số nguyên không âm') ??
      (it.category === 'imaging' || it.category === 'lab' ? null : 'category: imaging | lab') ??
      (text(it.providerId) ? null : 'Thiếu nơi thực hiện (providerId)'),
  },
  paraclinical_combos: {
    defaults: () => anySeed().paraclinicalCombos ?? [],
    check: (it) => nameRequired(it) ?? (Array.isArray(it.items) && it.items.every((x) => isObject(x) && text(x.serviceId)) ? null : 'items: [{ serviceId, quantity }]'),
  },
  prescription_templates: { defaults: () => anySeed().prescriptionTemplates ?? [], check: (it) => nameRequired(it) ?? (Array.isArray(it.items) ? null : 'items phải là danh sách') },
  result_templates: { defaults: () => anySeed().resultTemplates ?? [], check: nameRequired },
}

/** Danh mục chỉ đọc (cố định trong 1.0) */
const READONLY: Record<string, () => unknown[]> = {
  drugs: () => DRUGS,
  providers: () => PARACLINICAL_PROVIDERS,
  doctors: () => DOCTORS,
  rooms: () => ROOMS,
  external_cls: () => PARACLINICAL_SERVICES,
}

/**
 * Cài đặt: khoá hợp lệ và giá trị mặc định khi chưa lưu (cùng nguồn với chế độ thường, xem `seedParts`).
 * `dated`: giá trị mặc định có mốc ngày (lịch nghỉ / linh hoạt) ⇒ tính theo ngày gốc của dữ liệu để app dời ngày khớp.
 * `readonly`: chỉ máy chủ ghi (lúc nạp mẫu), API không cho sửa. `null` = để app giữ bản của nó.
 */
const SETTINGS: Record<string, { defaults: (seed: () => ClinicState) => unknown; check: (v: unknown) => string | null; dated?: true; readonly?: true }> = {
  clinic_profile: { defaults: (seed) => seed().clinicProfile ?? null, check: (v) => (isObject(v) ? null : 'Phải là đối tượng') },
  system: { defaults: (seed) => seed().system, check: (v) => (isObject(v) ? null : 'Phải là đối tượng') },
  schedules: { defaults: (seed) => seed().schedules, dated: true, check: (v) => (isObject(v) && Array.isArray(v.fixed) ? null : 'Cần { fixed: [...], leaves, flex }') },
  default_provider_id: {
    defaults: (seed) => seed().defaultProviderId ?? null,
    check: (v) => (typeof v === 'string' && PARACLINICAL_PROVIDERS.some((p) => p.id === v) ? null : 'Không có nơi thực hiện này'),
  },
  // Nhật ký truy cập bệnh án, lịch sử tải báo cáo: chưa lưu ⇒ null (app giữ bản mẫu của nó), app ghi cả danh sách khi có mục mới
  emr_logs: { defaults: () => null, check: (v) => (Array.isArray(v) && v.every(isObject) ? null : 'Phải là danh sách') },
  report_downloads: { defaults: () => null, check: (v) => (Array.isArray(v) && v.every(isObject) ? null : 'Phải là danh sách') },
  [DEMO_DAY_SETTING]: { defaults: () => null, readonly: true, check: (v) => (isISODate(v) ? null : 'Ngày YYYY-MM-DD') },
}

export const EDITABLE_KINDS = Object.keys(EDITABLE)
export const CATALOG_KINDS = [...EDITABLE_KINDS, ...Object.keys(READONLY)]
export const SETTING_KEYS = Object.keys(SETTINGS)

/** Dịch vụ CLS chỉ định được: danh mục đơn vị bên ngoài (cố định) + lab nội bộ (sửa được); dịch vụ tạm ngưng vẫn trả về để giữ lượt cũ */
export async function orderableClsServices(repos: Repos): Promise<ParaclinicalServiceItem[]> {
  const internal = (await repos.catalog.list<ParaclinicalServiceItem>('cls_services')) ?? anySeed().clsServices ?? []
  const byId = new Map(PARACLINICAL_SERVICES.map((s) => [s.id, s]))
  for (const s of internal) byId.set(s.id, s)
  return [...byId.values()]
}

export function catalogService(repos: Repos) {
  return {
    async list(kind: string) {
      if (READONLY[kind]) return { kind, editable: false, source: 'default' as const, items: READONLY[kind]() }
      const conf = EDITABLE[kind]
      if (!conf) throw new ApiError('not_found', `Không có danh mục "${kind}"`, { kind: CATALOG_KINDS.join(' | ') })
      const saved = await repos.catalog.list(kind)
      return { kind, editable: true, source: saved ? ('saved' as const) : ('default' as const), items: saved ?? conf.defaults() }
    },

    /** Thay toàn bộ danh mục một loại: { items: [...] } (mỗi mục cần id duy nhất) */
    async replace(kind: string, body: unknown) {
      if (READONLY[kind]) throw new ApiError('conflict', `Danh mục "${kind}" chỉ đọc`)
      const conf = EDITABLE[kind]
      if (!conf) throw new ApiError('not_found', `Không có danh mục "${kind}"`, { kind: CATALOG_KINDS.join(' | ') })
      const items = isObject(body) && Array.isArray(body.items) ? body.items : null
      if (!items) throw new ApiError('validation', 'Cần { items: [...] }', { items: 'Phải là danh sách' })
      const e: Record<string, string> = {}
      const ids = new Set<string>()
      items.forEach((it, i) => {
        if (!isObject(it) || !text(it.id)) return void (e[`items.${i}`] = 'Thiếu id')
        if (ids.has(it.id as string)) return void (e[`items.${i}`] = 'Trùng id')
        ids.add(it.id as string)
        const err = conf.check(it)
        if (err) e[`items.${i}`] = err
      })
      if (Object.keys(e).length) throw new ApiError('validation', 'Danh mục chưa hợp lệ', e)
      return { kind, editable: true, source: 'saved' as const, items: await repos.catalog.replace(kind, items as Item[]) }
    },

    async getSetting(key: string) {
      const conf = SETTINGS[key]
      if (!conf) throw new ApiError('not_found', `Không có cài đặt "${key}"`, { key: SETTING_KEYS.join(' | ') })
      const saved = await repos.settings.get(key)
      if (saved !== null) return { key, source: 'saved' as const, data: saved }
      const dated = conf.dated ? seedParts(await demoAnchorDay(repos)) : null
      return { key, source: 'default' as const, data: conf.defaults(() => dated ?? anySeed()) }
    },

    /** Lưu cài đặt: { data } */
    async setSetting(key: string, body: unknown) {
      const conf = SETTINGS[key]
      if (!conf) throw new ApiError('not_found', `Không có cài đặt "${key}"`, { key: SETTING_KEYS.join(' | ') })
      if (conf.readonly) throw new ApiError('conflict', `Cài đặt "${key}" chỉ đọc`)
      const data = isObject(body) && 'data' in body ? body.data : undefined
      const err = conf.check(data)
      if (err) throw new ApiError('validation', 'Cài đặt chưa hợp lệ', { data: err })
      return { key, source: 'saved' as const, data: await repos.settings.set(key, data) }
    },
  }
}
