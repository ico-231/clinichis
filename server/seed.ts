import { todayISO } from '../src/lib/date.js'
import { createSeedState } from '../src/store/seed.js'
import { DEMO_DAY_SETTING } from './catalog.js'
import { rowIn, supabaseAuthHeaders } from './supabaseRepo.js'

/**
 * Chạy `fn` theo giờ Việt Nam. Dữ liệu mẫu của 1.0 lấy "hôm nay" và giờ khám theo giờ của máy;
 * máy chủ Vercel chạy giờ UTC nên nạp lúc 0h–7h sáng VN sẽ lệch sang ngày hôm trước, giờ khám lệch 7 tiếng.
 * Node đọc lại process.env.TZ mỗi lần gán (nhưng xoá thì không) ⇒ xong thì gán lại múi giờ cũ của máy.
 */
export function inVietnamTime<T>(fn: () => T): T {
  const prev = process.env.TZ || Intl.DateTimeFormat().resolvedOptions().timeZone
  process.env.TZ = 'Asia/Ho_Chi_Minh'
  try {
    return fn()
  } finally {
    process.env.TZ = prev
  }
}

/**
 * Dữ liệu cho bản demo trên Supabase (theo giờ VN): **đúng dữ liệu mẫu của chế độ thường** (`createSeedState`: ~2 tháng lịch sử,
 * 7 ngày gần đây, hôm nay đủ trạng thái, lịch hẹn 2 tuần tới đã đặt / trả trước). `today` là ngày gốc, ghi vào cài đặt
 * `demo_day` (`DEMO_DAY_SETTING`); app tải về thì dời mọi mốc ngày từ ngày gốc tới hôm nay (`src/store/serverSync.ts`) ⇒ cron
 * không chạy thì hôm nào mở ra vẫn có một ngày đang làm việc, mà ngày chưa tới không có ca "đã khám" / phiếu thu / hoá đơn.
 * (Trước 05/12: sinh trước 60 ngày tới, mỗi ngày như một ngày đã làm xong — báo cáo tính cả doanh thu ngày chưa tới, mất lịch hẹn
 * đặt trước của mẫu.)
 */
export function buildDemoData() {
  return inVietnamTime(() => {
    const today = todayISO()
    const s = createSeedState({ today })
    return { today, patients: s.patients, visits: s.visits }
  })
}

/**
 * Đẩy dữ liệu demo (người bệnh, lượt khám, phiếu thu, chỉ định — xem `buildDemoData`) lên Supabase qua REST, ghi đè theo id.
 * Muốn sạch hẳn (không sót lượt cũ) thì dùng `resetDemo`.
 */
export async function seedSupabase(url: string, serviceKey: string, fetchImpl: typeof fetch = fetch) {
  const state = buildDemoData()
  const patients = state.patients.map((p) => rowIn(p as unknown as Record<string, unknown>))
  const visits = state.visits.map((v) => rowIn(v as unknown as Record<string, unknown>))
  const base = url.replace(/\/$/, '')
  async function upsert(table: string, rows: Record<string, unknown>[]) {
    for (let i = 0; i < rows.length; i += 200) {
      const chunk = rows.slice(i, i + 200)
      // PostgREST đòi mọi dòng trong một lần ghi có cùng bộ khoá: khai báo đủ cột (?columns=),
      // dòng nào thiếu trường tuỳ chọn thì lấy giá trị mặc định của cột (missing=default).
      const columns = [...new Set(chunk.flatMap((r) => Object.keys(r)))].join(',')
      const res = await fetchImpl(`${base}/rest/v1/${table}?on_conflict=id&columns=${columns}`, {
        method: 'POST',
        headers: { ...supabaseAuthHeaders(serviceKey), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,missing=default' },
        body: JSON.stringify(chunk),
      })
      if (!res.ok) throw new Error(`Ghi ${table} lỗi ${res.status}: ${(await res.text()).slice(0, 300)}`)
    }
  }
  await upsert('patients', patients)
  await upsert('visits', visits)
  // Ghi ngày gốc sau cùng: nạp hỏng giữa chừng thì không có ngày gốc ⇒ app không dời ngày (dữ liệu vẫn theo hôm nay)
  const res = await fetchImpl(`${base}/rest/v1/settings?on_conflict=key`, {
    method: 'POST',
    headers: { ...supabaseAuthHeaders(serviceKey), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates' },
    body: JSON.stringify({ key: DEMO_DAY_SETTING, data: state.today, updated_at: new Date().toISOString() }),
  })
  if (!res.ok) throw new Error(`Ghi ngày gốc lỗi ${res.status}: ${(await res.text()).slice(0, 300)}`)
  return {
    patients: patients.length,
    visits: visits.length,
    payments: state.visits.reduce((n, v) => n + v.payments.length, 0),
    from: state.visits.reduce((m, v) => (v.date < m ? v.date : m), state.today),
    to: state.visits.reduce((m, v) => (v.date > m ? v.date : m), state.today),
    demoDay: state.today,
  }
}

/**
 * Đặt lại bản demo: xoá hết dữ liệu (lượt khám, người bệnh, bộ đếm, danh mục, cài đặt — hàm SQL `reset_demo_data`,
 * một giao dịch) rồi nạp lại dữ liệu demo theo ngày hôm nay (như chế độ thường, ngày gốc = hôm nay). Dùng cho /api/admin/seed và
 * lịch chạy mỗi đêm /api/admin/reset-demo (khi đã đặt CRON_SECRET) — dọn luôn dữ liệu người xem tự nhập.
 */
export async function resetDemo(url: string, serviceKey: string, fetchImpl: typeof fetch = fetch) {
  const res = await fetchImpl(`${url.replace(/\/$/, '')}/rest/v1/rpc/reset_demo_data`, {
    method: 'POST',
    headers: { ...supabaseAuthHeaders(serviceKey), 'Content-Type': 'application/json' },
    body: '{}',
  })
  if (!res.ok) throw new Error(`Xoá dữ liệu cũ lỗi ${res.status}: ${(await res.text()).slice(0, 300)}`)
  return seedSupabase(url, serviceKey, fetchImpl)
}
