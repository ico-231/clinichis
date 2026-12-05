/**
 * Reducer và các thao tác nghiệp vụ của store — không phụ thuộc React/DOM để test được bằng Vitest
 * (ClinicStore.tsx chỉ lo Provider, lưu localStorage và đồng bộ danh mục).
 */
import type { Dispatch } from 'react'
import { createSeedState } from './seed'
import { migrateState } from './migrations'
import { clsCharge, clsUnit, defaultRefundMethod, derivePaymentStatus, lineKey, nextReceiptCode, paidAmount, paidLineKeys, patientDeleteBlock, prepaidCredit, refundableLines, refundRecordLines } from './billing'
import { currentUser, runtimeCode } from './runtime'
import { nationalRxCode, rxLinkBlock, rxSignature } from './rxLink'
import { addMinutesToTime, formatDateVN, todayISO } from '@/lib/date'
import { serviceById } from './catalog'
import type {
  ClinicState,
  ParaclinicalCombo,
  Patient,
  PatientInput,
  PaymentMethod,
  PaymentRecord,
  PrescriptionLink,
  PaymentStatus,
  ParaclinicalOrderItem,
  EmrAccessLog,
  ReportDownload,
  Schedules,
  ClinicProfile,
  SystemSettings,
  Service,
  ParaclinicalServiceItem,
  ResultTemplate,
  PrescriptionTemplate,
  InvoiceInfo,
  ReceiptLine,
  ReceptionViewState,
  RouteKey,
  UIState,
  Visit,
  VisitInput,
  VisitStatus,
} from './types'

/* ------------------------------------------------------------------ */
/* Reducer                                                             */
/* ------------------------------------------------------------------ */

export type Action =
  | { type: 'HYDRATE'; state: ClinicState }
  | { type: 'RESET_DEMO' }
  | { type: 'NAVIGATE'; route: RouteKey }
  | { type: 'SET_UI'; patch: Partial<Omit<UIState, 'reception'>> }
  | { type: 'SET_RECEPTION_VIEW'; patch: Partial<ReceptionViewState> }
  | { type: 'ADD_PATIENT'; patient: Patient }
  | { type: 'UPDATE_PATIENT'; id: string; patch: Partial<Patient> }
  | { type: 'DELETE_PATIENT'; id: string }
  | { type: 'ADD_VISIT'; visit: Visit }
  | { type: 'UPDATE_VISIT'; id: string; patch: Partial<Visit> }
  | { type: 'ADD_COMBO'; combo: ParaclinicalCombo }
  | { type: 'ADD_PRESCRIPTION_TEMPLATE'; template: PrescriptionTemplate }
  | { type: 'UPDATE_PRESCRIPTION_TEMPLATE'; id: string; patch: Partial<Omit<PrescriptionTemplate, 'id'>> }
  | { type: 'DELETE_PRESCRIPTION_TEMPLATE'; id: string }
  | { type: 'ADD_EMR_LOG'; log: EmrAccessLog }
  | { type: 'ADD_DOWNLOAD'; item: ReportDownload }
  | { type: 'SET_SCHEDULES'; schedules: Schedules }
  | { type: 'SET_SYSTEM'; system: SystemSettings }
  | { type: 'SET_SERVICES'; services: Service[] }
  | { type: 'SET_CLS_SERVICES'; services: ParaclinicalServiceItem[] }
  | { type: 'UPDATE_RESULT_TEMPLATES'; templates: ResultTemplate[] }
  | { type: 'SET_CLINIC_PROFILE'; profile: ClinicProfile }
  | { type: 'SET_DEFAULT_PROVIDER'; providerId: string }

export function reducer(state: ClinicState, action: Action): ClinicState {
  switch (action.type) {
    case 'HYDRATE':
      return action.state
    case 'RESET_DEMO': {
      const fresh = createSeedState()
      return { ...fresh, ui: { ...fresh.ui, activeRoute: state.ui.activeRoute, sidebarCollapsed: state.ui.sidebarCollapsed } }
    }
    case 'NAVIGATE':
      return { ...state, ui: { ...state.ui, activeRoute: action.route } }
    case 'SET_UI':
      return { ...state, ui: { ...state.ui, ...action.patch } }
    case 'SET_RECEPTION_VIEW':
      return { ...state, ui: { ...state.ui, reception: { ...state.ui.reception, ...action.patch } } }
    case 'ADD_PATIENT':
      return { ...state, patients: [action.patient, ...state.patients] }
    case 'UPDATE_PATIENT':
      return { ...state, patients: state.patients.map((p) => (p.id === action.id ? { ...p, ...action.patch } : p)) }
    case 'DELETE_PATIENT':
      return {
        ...state,
        patients: state.patients.filter((p) => p.id !== action.id),
        visits: state.visits.filter((v) => v.patientId !== action.id),
        ui: { ...state.ui, examVisitId: state.visits.some((v) => v.id === state.ui.examVisitId && v.patientId === action.id) ? null : state.ui.examVisitId },
      }
    case 'ADD_VISIT':
      return { ...state, visits: [...state.visits, action.visit] }
    case 'UPDATE_VISIT':
      return { ...state, visits: state.visits.map((v) => (v.id === action.id ? { ...v, ...action.patch } : v)) }
    case 'ADD_COMBO':
      return { ...state, paraclinicalCombos: [action.combo, ...state.paraclinicalCombos] }
    case 'SET_SYSTEM':
      return { ...state, system: action.system }
    case 'SET_SERVICES':
      return { ...state, services: action.services }
    case 'SET_CLS_SERVICES':
      return { ...state, clsServices: action.services }
    case 'UPDATE_RESULT_TEMPLATES':
      return { ...state, resultTemplates: action.templates }
    case 'SET_SCHEDULES':
      return { ...state, schedules: action.schedules }
    case 'SET_CLINIC_PROFILE':
      return { ...state, clinicProfile: action.profile }
    case 'ADD_DOWNLOAD':
      return { ...state, reportDownloads: [action.item, ...(state.reportDownloads ?? [])].slice(0, 50) }
    case 'ADD_EMR_LOG':
      return { ...state, emrLogs: [action.log, ...(state.emrLogs ?? [])].slice(0, 500) }
    case 'ADD_PRESCRIPTION_TEMPLATE':
      return { ...state, prescriptionTemplates: [action.template, ...(state.prescriptionTemplates ?? [])] }
    case 'UPDATE_PRESCRIPTION_TEMPLATE':
      return { ...state, prescriptionTemplates: (state.prescriptionTemplates ?? []).map((t) => (t.id === action.id ? { ...t, ...action.patch } : t)) }
    case 'DELETE_PRESCRIPTION_TEMPLATE':
      return { ...state, prescriptionTemplates: (state.prescriptionTemplates ?? []).filter((t) => t.id !== action.id) }
    case 'SET_DEFAULT_PROVIDER':
      return { ...state, defaultProviderId: action.providerId }
    default:
      return state
  }
}

/**
 * Dữ liệu vừa được tab khác lưu (sự kiện `storage`): lấy dữ liệu đó, giữ màn / bộ lọc / lượt đang mở của tab này.
 * Trả null nếu chuỗi hỏng hoặc phiên bản lạ (giữ nguyên dữ liệu đang có).
 */
export function adoptSavedState(raw: string | null, local: ClinicState): ClinicState | null {
  if (!raw) return null
  try {
    const next = migrateState(JSON.parse(raw))
    return next ? { ...next, ui: local.ui } : null
  } catch {
    return null
  }
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

const uid = (prefix: string) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`

/** Gửi các chỉ định chưa gửi tới nơi thực hiện (giống nút "Gửi" ở màn khám) */
function sendOrders(orders: ParaclinicalOrderItem[], at: string): ParaclinicalOrderItem[] {
  return orders.map((o) => (o.sentAt ? o : { ...o, sentAt: at, resultStatus: o.resultStatus ?? 'waiting' }))
}

function nextPatientCode(patients: Patient[]) {
  const max = patients.reduce((m, p) => Math.max(m, Number(p.code.replace(/\D/g, '')) || 0), 0)
  return `BN${String(max + 1).padStart(6, '0')}`
}

/**
 * Bước chuyển trạng thái được phép (5 trạng thái lượt khám). Huỷ đi qua `cancelVisit` (kèm hoàn tiền),
 * Hoàn thành do bác sĩ bấm ở màn khám. Màn khác (tab khác vừa đổi) gửi bước sai thì store bỏ qua.
 */
export const STATUS_FLOW: Record<VisitStatus, VisitStatus[]> = {
  registered: ['waiting', 'in_progress'],
  waiting: ['in_progress'],
  in_progress: ['done'],
  done: [],
  cancelled: [],
}

/** Bác sĩ đã ghi nội dung có hệ quả: chẩn đoán, đơn thuốc, hoặc CLS đã làm / có kết quả */
export const hasClinicalRecord = (v: Pick<Visit, 'exam' | 'paraclinicalOrders'>) =>
  !!v.exam?.diagnoses?.length ||
  !!v.exam?.prescription?.length ||
  (v.paraclinicalOrders ?? []).some((o) => o.performStatus === 'done' || o.resultStatus === 'has_result')

/**
 * Huỷ được khi lượt chưa vào khám (Đã đăng ký / Chờ khám) — menu trên dòng (ảnh 017–019).
 * Đang khám: đã có chẩn đoán / đơn thuốc / CLS đã làm ⇒ không huỷ, bác sĩ kết thúc bằng Hoàn thành; chưa ghi gì (bé bỏ về trước
 * khi được đo, khám — Hoàn thành lại bắt buộc chiều cao, cân nặng) thì vẫn huỷ được ở ngăn chi tiết.
 */
export const canCancelVisit = (v: Pick<Visit, 'status' | 'exam' | 'paraclinicalOrders'>) =>
  v.status === 'registered' || v.status === 'waiting' || (v.status === 'in_progress' && !hasClinicalRecord(v))

/**
 * Tiếp nhận (Đã đăng ký → Chờ khám / Đang khám) chỉ trong ngày khám của lượt — như form Tiếp nhận ("Khám ngay chỉ dùng cho
 * hôm nay"). Lượt hẹn ngày mai mà bấm Tiếp nhận hôm nay sẽ thành Chờ khám của ngày mai (không có trong hàng chờ hôm nay);
 * lượt hẹn đã qua ngày thì Chờ khám của hôm qua. Được phép ⇒ null.
 */
export function checkInDateBlock(v: Pick<Visit, 'status' | 'date'>, to: VisitStatus, today: string): string | null {
  if (v.status !== 'registered' || (to !== 'waiting' && to !== 'in_progress') || v.date === today) return null
  return v.date < today
    ? `Lượt hẹn ngày ${formatDateVN(v.date)} đã qua. Huỷ lịch này rồi đăng ký lượt mới cho hôm nay.`
    : `Lượt hẹn ngày ${formatDateVN(v.date)}: chỉ tiếp nhận vào đúng ngày hẹn. Người bệnh đến sớm thì huỷ lịch này rồi đăng ký lượt mới cho hôm nay.`
}

/** Lỗi tên đơn mẫu (rỗng / trùng đơn mẫu khác, không phân biệt hoa thường); hợp lệ ⇒ null */
export function templateNameError(list: Pick<PrescriptionTemplate, 'id' | 'name'>[], name: string, exceptId?: string): string | null {
  const clean = name.trim().replace(/\s+/g, ' ')
  if (!clean) return 'Tên đơn mẫu không được để trống'
  const key = clean.toLocaleLowerCase('vi')
  return list.some((t) => t.id !== exceptId && t.name.toLocaleLowerCase('vi') === key) ? 'Đã có đơn mẫu cùng tên' : null
}

function nextQueue(visits: Visit[], date: string) {
  const sameDay = visits.filter((v) => v.date === date)
  const queue = sameDay.reduce((m, v) => Math.max(m, v.queueNumber), 0) + 1
  const code = runtimeCode(date, queue)
  return { queue, code }
}

/* ------------------------------------------------------------------ */
/* Context                                                             */
/* ------------------------------------------------------------------ */

/**
 * Chốt chặn rời màn đang nhập dở. `proceed` là việc sẽ làm nếu người dùng đồng ý bỏ thay đổi (chuyển màn, đăng xuất,
 * đổi vai trò…); trả false = đang hỏi lại, chưa làm.
 */
type NavGuard = (nextRoute: RouteKey | null, proceed: () => void) => boolean

export function createActions(dispatch: Dispatch<Action>, getState: () => ClinicState) {
  const now = () => new Date().toISOString()
  let navGuard: NavGuard | null = null

  const buildVisit = (patientId: string, input: VisitInput, patientType: Visit['patientType']): Visit => {
    const state = getState()
    const { queue, code } = nextQueue(state.visits, input.date)
    const clsTotal = (input.paraclinicalOrders ?? []).reduce((s, item) => s + item.unitPrice * item.quantity, 0)
    const ck = input.consultationFee ?? Math.max(input.fee - clsTotal, 0)
    const totalFee = ck + clsTotal
    const payAmt = input.payNow ? (input.paidAmountNow ?? totalFee) : 0
    // Không sinh phiếu thu 0đ (lượt 0đ là "Không thanh toán")
    const payments: PaymentRecord[] =
      input.payNow && payAmt > 0
        ? [
            {
              id: uid('pay'),
              kind: 'payment',
              amount: payAmt,
              method: input.payMethod,
              at: now(),
              code: nextReceiptCode(state.visits, todayISO()),
              cashier: currentUser(),
              // Thu đủ lúc tiếp nhận => ghi rõ các dòng; thu thiếu => để phân bổ theo thứ tự
              lines:
                payAmt >= totalFee
                  ? [
                      ...(ck > 0 ? [{ kind: 'consultation' as const, refId: 'ck', name: serviceById(input.serviceId)?.name ?? 'Công khám', unit: 'Lần', quantity: 1, unitPrice: ck, discount: 0 }] : []),
                      ...(input.paraclinicalOrders ?? []).map((o) => ({ kind: 'paraclinical' as const, refId: o.id, name: o.name, unit: clsUnit(o.serviceId), quantity: o.quantity, unitPrice: o.unitPrice, discount: 0 })),
                    ]
                  : undefined,
            },
          ]
        : []
    const status: VisitStatus = input.initialStatus ?? (input.checkInNow ? 'waiting' : 'registered')
    // Chỉ định nhập ở quầy: tiếp nhận xong là gửi tới nơi thực hiện (lượt chỉ làm CLS không qua bác sĩ vẫn làm được)
    const orders = status === 'registered' ? (input.paraclinicalOrders ?? []) : sendOrders(input.paraclinicalOrders ?? [], now())
    const paymentStatus: PaymentStatus =
      totalFee === 0 ? 'none' : input.payNow && payAmt >= totalFee ? 'paid' : input.payNow && payAmt > 0 ? 'partial' : 'unpaid'

    return {
      id: uid('v'),
      code,
      patientId,
      queueNumber: queue,
      date: input.date,
      time: input.time,
      endTime: input.endTime || addMinutesToTime(input.time, 30),
      doctorId: input.doctorId,
      roomId: input.roomId,
      serviceId: input.serviceId,
      consultationFee: ck,
      medicationFee: 0,
      paraclinicalOrders: orders,
      fee: totalFee,
      payments,
      paymentStatus,
      status,
      patientType,
      visitKind: input.visitKind ?? 'Lịch khám',
      // Đặt lịch cho ngày tới ngay tại quầy là lịch đặt trước (hiện trong Lịch hẹn), không phải khách tại phòng khám
      category: input.category === 'walk_in' && input.date > todayISO() ? 'booked' : input.category,
      source: input.source,
      reason: input.reason.trim(),
      symptoms: input.symptoms?.trim() ?? '',
      note: input.note.trim(),
      vitals: input.vitals,
      createdAt: now(),
      checkedInAt: status === 'waiting' || status === 'in_progress' ? now() : undefined,
      startedAt: status === 'in_progress' ? now() : undefined,
    }
  }

  return {
    navigate: (route: RouteKey) => {
      if (route === getState().ui.activeRoute) return
      const go = () => dispatch({ type: 'NAVIGATE', route })
      if (navGuard && !navGuard(route, go)) return
      go()
    },
    /** Việc làm rời màn hiện tại mà không qua menu (đăng xuất, đổi vai trò): màn đang nhập dở được hỏi lại trước */
    runGuarded: (proceed: () => void) => {
      if (navGuard && !navGuard(null, proceed)) return
      proceed()
    },
    forceNavigate: (route: RouteKey) => dispatch({ type: 'NAVIGATE', route }),
    setNavigationGuard: (guard: NavGuard | null) => {
      navGuard = guard
    },
    setUI: (patch: Partial<Omit<UIState, 'reception'>>) => dispatch({ type: 'SET_UI', patch }),
    setReceptionView: (patch: Partial<ReceptionViewState>) => dispatch({ type: 'SET_RECEPTION_VIEW', patch }),
    resetDemoData: () => dispatch({ type: 'RESET_DEMO' }),
    setDefaultProvider: (providerId: string) => dispatch({ type: 'SET_DEFAULT_PROVIDER', providerId }),
    saveParaclinicalCombo: (
      name: string,
      providerId: string,
      items: { serviceId: string; quantity: number; instruction?: string }[],
    ) => {
      const combo: ParaclinicalCombo = { id: uid('combo'), name: name.trim(), providerId, items }
      dispatch({ type: 'ADD_COMBO', combo })
      return combo
    },

    /** Thêm bệnh mới: tạo hồ sơ người bệnh + lượt khám */
    registerNewPatient: (patientInput: PatientInput, visitInput: VisitInput) => {
      const patient: Patient = {
        ...patientInput,
        fullName: patientInput.fullName.trim(),
        id: uid('p'),
        code: nextPatientCode(getState().patients),
        createdAt: now(),
      }
      dispatch({ type: 'ADD_PATIENT', patient })
      const visit = buildVisit(patient.id, visitInput, 'new')
      dispatch({ type: 'ADD_VISIT', visit })
      return { patient, visit }
    },

    /** Thêm bệnh cũ: tạo lượt khám mới cho người bệnh đã có hồ sơ */
    registerVisit: (patientId: string, visitInput: VisitInput, patientPatch?: Partial<PatientInput>) => {
      if (patientPatch) {
        dispatch({ type: 'UPDATE_PATIENT', id: patientId, patch: patientPatch })
      }
      const visit = buildVisit(patientId, visitInput, 'returning')
      dispatch({ type: 'ADD_VISIT', visit })
      return visit
    },

    /**
     * Lưu dữ liệu khám của bác sĩ. Tự tính lại tổng phí (CK + CLS + Th)
     * và trạng thái thanh toán theo số đã thu.
     */
    saveExam: (id: string, patch: Partial<Visit>) => {
      const visit = getState().visits.find((v) => v.id === id)
      if (!visit) return
      // Công khám đã thu thì giữ nguyên dịch vụ + giá đã chốt (đổi giá sẽ sinh khoản chênh không thu / hoàn được)
      if (patch.serviceId && patch.serviceId !== visit.serviceId && (visit.consultationFee ?? 0) > 0 && paidLineKeys(visit).has('consultation:ck')) {
        const { serviceId: _s, consultationFee: _c, ...rest } = patch
        patch = rest
      }
      // Đổi ngày khám: cấp STT + mã lượt theo ngày mới (giữ số của ngày cũ sẽ trùng với lượt có sẵn ở ngày đó)
      if (patch.date && patch.date !== visit.date) {
        const { queue, code } = nextQueue(
          getState().visits.filter((v) => v.id !== id),
          patch.date,
        )
        patch = { ...patch, queueNumber: queue, code }
      }
      const merged = { ...visit, ...patch }
      const cls = clsCharge(merged.paraclinicalOrders, merged.payments)
      const fee = (merged.consultationFee ?? 0) + cls + (merged.medicationFee ?? 0)
      const paymentStatus = merged.status === 'cancelled' ? merged.paymentStatus : derivePaymentStatus({ payments: merged.payments, fee }, merged.paymentStatus)
      dispatch({ type: 'UPDATE_VISIT', id, patch: { ...patch, fee, paymentStatus } })
    },

    /** Lưu đơn mẫu mới; tên rỗng / trùng đơn mẫu khác ⇒ không lưu, trả null */
    savePrescriptionTemplate: (template: Omit<PrescriptionTemplate, 'id'>): PrescriptionTemplate | null => {
      const name = template.name.trim().replace(/\s+/g, ' ')
      if (templateNameError(getState().prescriptionTemplates ?? [], name)) return null
      const full: PrescriptionTemplate = { ...template, name, id: uid('tpl') }
      dispatch({ type: 'ADD_PRESCRIPTION_TEMPLATE', template: full })
      return full
    },

    /** Đổi tên đơn mẫu; tên rỗng hoặc trùng (không phân biệt hoa thường) ⇒ trả lỗi, không đổi */
    renamePrescriptionTemplate: (id: string, name: string): string | null => {
      const clean = name.trim().replace(/\s+/g, ' ')
      const error = templateNameError(getState().prescriptionTemplates ?? [], clean, id)
      if (error) return error
      dispatch({ type: 'UPDATE_PRESCRIPTION_TEMPLATE', id, patch: { name: clean } })
      return null
    },

    deletePrescriptionTemplate: (id: string) => dispatch({ type: 'DELETE_PRESCRIPTION_TEMPLATE', id }),

    /** Cập nhật một chỉ định CLS (trạng thái thực hiện, kết quả...) – dùng ở phòng CĐHA / Xét nghiệm */
    updateOrder: (visitId: string, orderId: string, patch: Partial<ParaclinicalOrderItem>) => {
      const visit = getState().visits.find((v) => v.id === visitId)
      if (!visit) return
      const current = (visit.paraclinicalOrders ?? []).find((o) => o.id === orderId)
      // Chỉ định đã có kết quả thì luôn "Hoàn thành" (không huỷ / NB không đến / về chờ được nữa)
      if (current && patch.performStatus && patch.performStatus !== 'done' && (patch.resultStatus ?? current.resultStatus) === 'has_result') {
        const { performStatus: _p, ...rest } = patch
        patch = rest
      }
      const paraclinicalOrders = (visit.paraclinicalOrders ?? []).map((o) => (o.id === orderId ? { ...o, ...patch } : o))
      // Huỷ / NB không đến làm đổi số tiền phải thu => tính lại phí và trạng thái thanh toán
      const fee = (visit.consultationFee ?? 0) + clsCharge(paraclinicalOrders, visit.payments) + (visit.medicationFee ?? 0)
      const paymentStatus = visit.status === 'cancelled' ? visit.paymentStatus : derivePaymentStatus({ payments: visit.payments, fee }, visit.paymentStatus)
      dispatch({ type: 'UPDATE_VISIT', id: visitId, patch: { paraclinicalOrders, fee, paymentStatus } })
    },

    setSchedules: (schedules: Schedules) => dispatch({ type: 'SET_SCHEDULES', schedules }),
    setSystem: (system: SystemSettings) => dispatch({ type: 'SET_SYSTEM', system }),
    setServices: (services: Service[]) => dispatch({ type: 'SET_SERVICES', services }),
    setClsServices: (services: ParaclinicalServiceItem[]) => dispatch({ type: 'SET_CLS_SERVICES', services }),
    setResultTemplates: (templates: ResultTemplate[]) => dispatch({ type: 'UPDATE_RESULT_TEMPLATES', templates }),
    setClinicProfile: (profile: ClinicProfile) => dispatch({ type: 'SET_CLINIC_PROFILE', profile }),

    /** Ghi lịch sử tải báo cáo (giữ nội dung nhỏ để tải lại) */
    recordDownload: (item: Omit<ReportDownload, 'id' | 'at' | 'status'>) =>
      dispatch({ type: 'ADD_DOWNLOAD', item: { ...item, content: item.content && item.content.length < 200_000 ? item.content : undefined, id: uid('dl'), at: now(), status: 'success' } }),

    /** Ghi nhật ký truy cập bệnh án */
    logEmrAccess: (log: Omit<EmrAccessLog, 'id' | 'at' | 'user'>) =>
      dispatch({ type: 'ADD_EMR_LOG', log: { ...log, id: uid('log'), at: now(), user: currentUser() } }),

    /** Chuyển sang Lễ tân và mở Thêm bệnh cũ / mới (dùng ở Lịch khám, màn khám) */
    startReception: (mode: 'existing' | 'new') => {
      dispatch({ type: 'SET_UI', patch: { receptionAction: mode } })
      dispatch({ type: 'NAVIGATE', route: 'reception' })
    },

    /** Mở màn khám cho một lượt khám (null = về danh sách) */
    openExam: (visitId: string | null) => {
      dispatch({ type: 'SET_UI', patch: { examVisitId: visitId } })
      if (getState().ui.activeRoute !== 'examination') dispatch({ type: 'NAVIGATE', route: 'examination' })
    },

    updatePatient: (id: string, patch: Partial<Patient>) => dispatch({ type: 'UPDATE_PATIENT', id, patch: { ...patch, updatedAt: now() } }),

    /** Thêm hồ sơ người bệnh (không tạo lượt khám) – trang Người bệnh */
    addPatient: (input: PatientInput) => {
      const patient: Patient = { ...input, fullName: input.fullName.trim(), id: uid('p'), code: nextPatientCode(getState().patients), createdAt: now(), updatedAt: now() }
      dispatch({ type: 'ADD_PATIENT', patient })
      return patient
    },

    /** Xoá hồ sơ người bệnh cùng mọi lượt khám của người bệnh đó */
    deletePatient: (id: string) => {
      if (patientDeleteBlock(getState().visits.filter((v) => v.patientId === id))) return false
      dispatch({ type: 'DELETE_PATIENT', id })
      return true
    },
    updateVisit: (id: string, patch: Partial<Visit>) => dispatch({ type: 'UPDATE_VISIT', id, patch }),

    /** Trả false (không đổi gì) nếu bước chuyển không hợp lệ với trạng thái hiện tại */
    setVisitStatus: (id: string, status: VisitStatus): boolean => {
      const patch: Partial<Visit> = { status }
      const visit = getState().visits.find((v) => v.id === id)
      if (!visit || !STATUS_FLOW[visit.status].includes(status) || checkInDateBlock(visit, status, todayISO())) return false
      // Tiếp nhận lượt đặt trước: chỉ định nhập lúc đặt lịch được gửi tới nơi thực hiện
      if (visit.status === 'registered' && (status === 'waiting' || status === 'in_progress') && visit.paraclinicalOrders?.some((o) => !o.sentAt)) {
        patch.paraclinicalOrders = sendOrders(visit.paraclinicalOrders, now())
      }
      if (status === 'waiting') patch.checkedInAt = now()
      if (status === 'in_progress') patch.startedAt = now()
      if (status === 'done') patch.finishedAt = now()
      dispatch({ type: 'UPDATE_VISIT', id, patch })
      return true
    },

    collectPayment: (id: string, amount: number, method: PaymentMethod, note?: string) => {
      const visit = getState().visits.find((v) => v.id === id)
      if (!visit || (amount < 0 || (amount === 0 && visit.fee > 0))) return
      const payments = [...visit.payments, { id: uid('pay'), kind: 'payment' as const, amount, method, at: now(), note, cashier: currentUser() }]
      dispatch({ type: 'UPDATE_VISIT', id, patch: { payments, paymentStatus: derivePaymentStatus({ payments, fee: visit.fee }, visit.paymentStatus) } })
    },

    /**
     * Thu tiền theo dòng (công khám / từng CLS), có giảm giá dòng và giảm giá tổng.
     * Trả về phiếu thu vừa tạo.
     */
    checkout: (
      id: string,
      input: { lines: ReceiptLine[]; discount: number; customerPaid: number; method: PaymentMethod; invoice?: InvoiceInfo; note?: string; prepaid?: number },
    ): PaymentRecord | null => {
      const state = getState()
      const visit = state.visits.find((v) => v.id === id)
      if (!visit || visit.status === 'cancelled') return null
      // Bỏ dòng đã thu ở phiếu khác (hộp thu mở từ trước, bấm hai lần, tab khác vừa thu) để không thu trùng
      const paid = paidLineKeys(visit)
      const seen = new Set<string>()
      const lines = input.lines.filter((l) => {
        const key = `${l.kind}:${l.refId}`
        if (paid.has(key) || seen.has(key)) return false
        seen.add(key)
        return true
      })
      if (lines.length === 0) return null
      const gross = lines.reduce((s, l) => s + Math.max(l.unitPrice * l.quantity - l.discount, 0), 0)
      // Trừ phần đã tạm thu trước (không vượt quá số của phiếu này) để không thu trùng
      const prepaid = Math.min(Math.max(input.prepaid ?? 0, 0), Math.max(gross - input.discount, 0), prepaidCredit(visit))
      const amount = Math.max(gross - input.discount - prepaid, 0)
      const at = now()
      const record: PaymentRecord = {
        id: uid('pay'),
        kind: 'payment',
        amount,
        method: input.method,
        at,
        note: input.note,
        code: nextReceiptCode(state.visits, todayISO()),
        lines,
        discount: input.discount,
        customerPaid: input.customerPaid,
        ...(prepaid > 0 ? { prepaid } : {}),
        cashier: currentUser(),
        invoice: input.invoice,
      }
      const payments = [...visit.payments, record]
      dispatch({ type: 'UPDATE_VISIT', id, patch: { payments, paymentStatus: derivePaymentStatus({ payments, fee: visit.fee }, visit.paymentStatus) } })
      return record
    },

    /** Cập nhật thông tin / trạng thái hoá đơn điện tử của một phiếu thu */
    updateReceiptInvoice: (visitId: string, paymentId: string, invoice: InvoiceInfo) => {
      const visit = getState().visits.find((v) => v.id === visitId)
      if (!visit) return
      dispatch({ type: 'UPDATE_VISIT', id: visitId, patch: { payments: visit.payments.map((p) => (p.id === paymentId ? { ...p, invoice } : p)) } })
    },

    /**
     * Huỷ lượt. refund: true = hoàn mọi dòng đã thu, false = không hoàn, danh sách khoá dòng (`kind:refId`, xem
     * refundableLines) = chỉ hoàn các dòng đó (vd. hoàn công khám, giữ tiền xét nghiệm đã làm).
     * Không truyền hình thức hoàn ⇒ hoàn theo cách khách đã trả ở phiếu thu gần nhất.
     */
    cancelVisit: (id: string, reason: string, refund: boolean | readonly string[], refundMethod?: PaymentMethod): boolean => {
      const visit = getState().visits.find((v) => v.id === id)
      // Lượt đã khám xong / đang khám đã có chẩn đoán, đơn thuốc, CLS đã làm (bệnh án, chứng từ phải giữ) hoặc đã huỷ thì không huỷ được
      if (!visit || !canCancelVisit(visit)) return false
      const paid = paidAmount(visit)
      const all = refundableLines(visit)
      const pick = refund === true ? all : refund === false ? [] : all.filter((r) => refund.includes(lineKey(r.line)))
      const amount = pick.reduce((s, r) => s + r.value, 0)
      const method = refundMethod ?? defaultRefundMethod(visit)
      const payments =
        amount > 0
          ? [...visit.payments, { id: uid('pay'), kind: 'refund' as const, amount, method, at: now(), note: 'Hoàn tiền do huỷ lượt khám', lines: refundRecordLines(pick), cashier: currentUser() }]
          : visit.payments
      const left = paid - amount
      dispatch({
        type: 'UPDATE_VISIT',
        id,
        patch: {
          status: 'cancelled',
          cancelReason: reason,
          payments,
          // Chỉ định chưa làm xong của lượt bị huỷ cũng huỷ theo (đã có kết quả thì giữ nguyên)
          paraclinicalOrders: (visit.paraclinicalOrders ?? []).map((o) =>
            o.resultStatus === 'has_result' || o.performStatus === 'done' ? o : { ...o, performStatus: 'cancelled' as const },
          ),
          // Hoàn hết ⇒ "Đã hoàn tiền"; còn giữ tiền (vd. xét nghiệm đã làm) ⇒ giữ trạng thái thanh toán
          paymentStatus: amount > 0 && left <= 0 ? 'refunded' : left > 0 ? visit.paymentStatus : visit.fee === 0 ? 'none' : 'cancelled',
        },
      })
      return true
    },

    /**
     * Liên thông Hệ thống đơn thuốc quốc gia (mô phỏng, ảnh 029): cấp mã đơn 14 ký tự, ghi lúc / người gửi và nội dung đơn
     * lúc gửi. Màn gọi kiểm thêm các mục bắt buộc của đơn (rxMissing) trước khi gọi.
     */
    linkPrescription: (id: string): PrescriptionLink | null => {
      const state = getState()
      const visit = state.visits.find((v) => v.id === id)
      const facility = state.system?.general.rxFacilityCode ?? ''
      const items = visit?.exam?.prescription ?? []
      if (!visit?.exam || rxLinkBlock({ status: visit.status, facilityCode: facility, items: items.length, missing: [] })) return null
      const link: PrescriptionLink = { code: nationalRxCode(facility), at: now(), by: currentUser(), signature: rxSignature(items) }
      dispatch({ type: 'UPDATE_VISIT', id, patch: { exam: { ...visit.exam, prescriptionLink: link } } })
      return link
    },

    /** Hoàn tiền cho lượt đã huỷ còn giữ tiền (huỷ không hoàn rồi người nhà xin lại): chỉ các dòng được chọn */
    refundVisit: (id: string, keys: readonly string[], method: PaymentMethod): PaymentRecord | null => {
      const visit = getState().visits.find((v) => v.id === id)
      if (!visit || visit.status !== 'cancelled') return null
      const pick = refundableLines(visit).filter((r) => keys.includes(lineKey(r.line)))
      const amount = pick.reduce((s, r) => s + r.value, 0)
      if (amount <= 0) return null
      const record: PaymentRecord = { id: uid('pay'), kind: 'refund', amount, method, at: now(), note: 'Hoàn tiền sau khi huỷ lượt', lines: refundRecordLines(pick), cashier: currentUser() }
      const left = paidAmount(visit) - amount
      dispatch({ type: 'UPDATE_VISIT', id, patch: { payments: [...visit.payments, record], paymentStatus: left <= 0 ? 'refunded' : visit.paymentStatus } })
      return record
    },
  }
}

export type ClinicActions = ReturnType<typeof createActions>
