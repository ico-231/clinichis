import { ApiError } from '../errors.js'
import { getRepos, handle, json, readJson } from '../http.js'
import { syncService } from '../sync.js'

/** GET /api/sync — tải dữ liệu chung về app (người bệnh, danh mục, cài đặt, trang lượt khám đầu); ?offset=N: trang lượt khám tiếp theo */
export function GET(request: Request) {
  return handle(request, async () => {
    const sp = new URL(request.url).searchParams
    const svc = syncService(getRepos())
    return json(sp.has('offset') ? await svc.visitsPage(Number(sp.get('offset'))) : await svc.snapshot())
  })
}

/**
 * POST /api/sync — đẩy bản ghi đã đổi lên: { patients, visits, removedPatientIds }.
 * Ghi đè nguyên bản ghi nên chỉ mở khi máy chủ đã đặt mã truy cập (CLINIC_API_KEY); chạy thử trong bộ nhớ thì không cần.
 */
export function POST(request: Request) {
  return handle(request, async () => {
    if (!process.env.CLINIC_API_KEY && process.env.CLINIC_DATA !== 'memory') throw new ApiError('not_found', 'Không có chức năng này')
    return json(await syncService(getRepos()).push(await readJson(request)))
  })
}
