import type { Patient, Visit } from '../src/store/types.js'
import { catalogService, EDITABLE_KINDS, SETTING_KEYS } from './catalog.js'
import { ApiError } from './errors.js'
import type { Repos } from './repo.js'

/**
 * Đồng bộ cho chế độ "dữ liệu dùng chung" của app 1.0: app tải toàn bộ dữ liệu về, chạy nghiệp vụ trên trình duyệt như
 * chế độ riêng, rồi đẩy nguyên các bản ghi đã đổi lên (ghi đè theo id, bản ghi sau thắng).
 * Không thay các API nghiệp vụ (đăng ký, thu tiền...) — các API đó vẫn tự kiểm tra như cũ.
 */

/** Số lượt khám mỗi lần tải (giữ phản hồi dưới giới hạn 4,5 MB của Vercel) */
export const SYNC_PAGE = 300
/** Tối đa bản ghi mỗi lần đẩy lên (app tự chia nhỏ) */
export const SYNC_MAX_ITEMS = 500

/** Chỉ nhận các trường có cột trong bảng (trường lạ sẽ làm PostgREST báo lỗi, và không cho ghi rác) */
const PATIENT_FIELDS: (keyof Patient)[] = [
  'id', 'code', 'fullName', 'dob', 'gender', 'phone', 'address', 'cccd', 'email', 'bloodType', 'occupation', 'ethnicity', 'nationality',
  'province', 'ward', 'streetAddress', 'oldAddress', 'relative', 'guardianName', 'guardianRelation', 'insuranceNumber', 'allergies',
  'notes', 'createdAt', 'updatedAt',
]
const VISIT_FIELDS: (keyof Visit)[] = [
  'id', 'code', 'patientId', 'queueNumber', 'date', 'time', 'endTime', 'doctorId', 'roomId', 'serviceId', 'consultationFee', 'medicationFee',
  'paraclinicalOrders', 'fee', 'payments', 'paymentStatus', 'status', 'patientType', 'visitKind', 'category', 'source', 'reason', 'symptoms',
  'note', 'vitals', 'exam', 'emr', 'cancelReason', 'createdAt', 'checkedInAt', 'startedAt', 'finishedAt',
]
const VISIT_STATUSES = ['registered', 'waiting', 'in_progress', 'done', 'cancelled']

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown, max = 200) => typeof v === 'string' && v.length > 0 && v.length <= max
const isDate = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)
const isMoney = (v: unknown) => typeof v === 'number' && Number.isInteger(v) && v >= 0

function pick<T>(obj: Record<string, unknown>, fields: (keyof T)[]): T {
  const out: Record<string, unknown> = {}
  for (const f of fields as string[]) if (obj[f] !== undefined) out[f] = obj[f]
  return out as T
}

function checkPatient(p: Record<string, unknown>): string | null {
  if (!str(p.id, 64) || !str(p.code, 40)) return 'Thiếu id / mã người bệnh'
  if (!str(p.fullName)) return 'Thiếu họ tên'
  if (!isDate(p.dob)) return 'Ngày sinh không hợp lệ'
  if (p.gender !== 'male' && p.gender !== 'female') return 'Giới tính: male | female'
  if (!str(p.createdAt, 40)) return 'Thiếu thời điểm tạo'
  return null
}

function checkVisit(v: Record<string, unknown>): string | null {
  if (!str(v.id, 64) || !str(v.code, 40) || !str(v.patientId, 64)) return 'Thiếu id / mã lượt khám / người bệnh'
  if (!Number.isInteger(v.queueNumber)) return 'STT không hợp lệ'
  if (!isDate(v.date) || typeof v.time !== 'string') return 'Ngày / giờ không hợp lệ'
  if (!str(v.doctorId) || !str(v.roomId) || !str(v.serviceId)) return 'Thiếu bác sĩ / phòng / dịch vụ'
  if (!isMoney(v.fee) || !Array.isArray(v.payments)) return 'Tiền / phiếu thu không hợp lệ'
  if (!VISIT_STATUSES.includes(v.status as string)) return 'Trạng thái không hợp lệ'
  if (!str(v.paymentStatus) || !str(v.patientType) || !str(v.category) || !str(v.source)) return 'Thiếu phân loại lượt khám'
  if (typeof v.reason !== 'string' || typeof v.note !== 'string' || !str(v.createdAt, 40)) return 'Thiếu lý do / ghi chú / thời điểm tạo'
  return null
}

function list(body: Record<string, unknown>, key: string): Record<string, unknown>[] {
  const v = body[key]
  if (v === undefined) return []
  if (!Array.isArray(v) || !v.every(isObject)) throw new ApiError('validation', `${key} phải là danh sách`, { [key]: 'Phải là danh sách' })
  return v
}

export function syncService(repos: Repos) {
  return {
    /** Một trang lượt khám (ngày tăng dần); nextOffset = null là hết */
    async visitsPage(offset: number) {
      const start = Math.max(0, Math.trunc(offset) || 0)
      const visits = await repos.visits.page(start, SYNC_PAGE)
      return { visits, nextOffset: visits.length < SYNC_PAGE ? null : start + SYNC_PAGE }
    },

    /** Người bệnh + danh mục + cài đặt + trang lượt khám đầu */
    async snapshot() {
      const { visits, nextOffset } = await this.visitsPage(0)
      const patients: Patient[] = []
      for (let at = 0; ; at += 1000) {
        const { items } = await repos.patients.list({ limit: 1000, offset: at })
        patients.push(...items)
        if (items.length < 1000) break
      }
      const cat = catalogService(repos)
      const catalog: Record<string, unknown[]> = {}
      for (const kind of EDITABLE_KINDS) catalog[kind] = (await cat.list(kind)).items
      const settings: Record<string, unknown> = {}
      for (const key of SETTING_KEYS) settings[key] = (await cat.getSetting(key)).data
      return { patients, catalog, settings, visits, nextOffset }
    },

    /** { patients?: Patient[], visits?: Visit[], removedPatientIds?: string[] } — ghi người bệnh trước, lượt khám sau */
    async push(body: unknown) {
      if (!isObject(body)) throw new ApiError('bad_request', 'Cần { patients, visits, removedPatientIds }')
      const patients = list(body, 'patients')
      const visits = list(body, 'visits')
      const removed = body.removedPatientIds === undefined ? [] : body.removedPatientIds
      if (!Array.isArray(removed) || !removed.every((x) => str(x, 64))) throw new ApiError('validation', 'removedPatientIds phải là danh sách id')
      if (patients.length + visits.length + removed.length > SYNC_MAX_ITEMS) throw new ApiError('validation', `Mỗi lần gửi tối đa ${SYNC_MAX_ITEMS} bản ghi`)
      const e: Record<string, string> = {}
      patients.forEach((p, i) => {
        const err = checkPatient(p)
        if (err) e[`patients.${i}`] = err
      })
      visits.forEach((v, i) => {
        const err = checkVisit(v)
        if (err) e[`visits.${i}`] = err
      })
      if (Object.keys(e).length) throw new ApiError('validation', 'Dữ liệu đồng bộ chưa hợp lệ', e)
      if (patients.length) await repos.patients.upsert(patients.map((p) => pick<Patient>(p, PATIENT_FIELDS)))
      if (visits.length) await repos.visits.upsert(visits.map((v) => pick<Visit>(v, VISIT_FIELDS)))
      for (const id of removed as string[]) await repos.patients.remove(id)
      return { patients: patients.length, visits: visits.length, removed: removed.length }
    },
  }
}
