import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  Check,
  CreditCard,
  FlaskConical,
  IdCard,
  Landmark,
  Minus,
  Plus,
  Printer,
  ScanLine,
  Trash2,
  Wallet,
} from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { ConfirmDiscardModal } from '@/components/ui/ConfirmDiscardModal'
import { findDuplicatePatients, patientRuleErrors, phoneMatches, relativePhoneHit } from '@/store/patientRules'
import { leaveAt } from '@/store/scheduleRules'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Field'
import { Popover } from '@/components/ui/Popover'
import { useToast } from '@/components/ui/Toast'
import { useClinicActions, useClinicState } from '@/store/ClinicStore'
import {
  BLOOD_TYPES,
  ETHNICITIES,
  NATIONALITIES,
  OCCUPATIONS,
} from '@/store/administrativeCatalog'
import { addressFromStored, addressToStored, EMPTY_ADDRESS, type AddressValue } from '@/store/addressCatalog'
import { AddressCells, AddressModeToggle, AddressSuggestion } from '@/features/patients/AddressPicker'
import { doctorLabel, PAYMENT_METHOD_LABEL, RELATION_LABEL, roomById, SERVICES, serviceById, toOptions, VISIT_STATUS } from '@/store/catalog'
import { pickDoctor } from '@/store/doctorAssign'
import { addMinutesToTime, ageInYears, formatDateVN, nowTime, pad, todayISO } from '@/lib/date'
import { formatDecimal, formatMoney, formatPhone, normalizeText } from '@/lib/format'
import { cn } from '@/lib/cn'
import { CostSummary } from '@/components/clinic/CostSummary'
import { TimeInput } from '@/components/ui/TimeInput'
import { ParaclinicalOrderModal } from './ParaclinicalOrderModal'
import { findOpenVisit } from './visitFlow'
import { patientChanges } from './intakePatch'
import { useCanAccess } from '@/store/roles'
import {
  CardSectionHeader,
  FieldLabel,
  underlineBase,
  UnderlineDateField,
  UnderlineInput,
  UnderlineRadioGender,
  UnderlineSelect,
  VitalUnderlineInput,
} from './UnderlineControls'
import type {
  Gender,
  GuardianRelation,
  ParaclinicalOrderItem,
  Patient,
  PatientInput,
  PaymentMethod,
  Visit,
  VisitStatus,
  VitalSigns,
} from '@/store/types'

export interface IntakeInit {
  mode: 'new' | 'existing'
  patientId?: string
  prefillQuery?: string
}

interface ReceptionIntakeViewProps {
  init: IntakeInit
  onCancel: () => void
  /** print = true khi bấm "In phiếu tiếp nhận" (Đăng ký + in phiếu tiếp nhận) */
  onSaved: (visit: Visit, status: VisitStatus, opts?: { print?: boolean }) => void
}

interface PatientFormState {
  existingPatientId: string | null
  fullName: string
  gender: Gender
  cccd: string
  phone: string
  dob: string
  email: string
  bloodType: string
  insuranceNumber: string
  occupation: string
  ethnicity: string
  nationality: string
  addr: AddressValue
  streetAddress: string
  /** Tiền sử dị ứng (thuốc / thức ăn) — lưu vào hồ sơ, bác sĩ thấy ở màn khám và khi kê đơn */
  allergies: string
}

interface RelativeFormState {
  fullName: string
  phone: string
  dob: string
  gender: Gender
  relation: GuardianRelation
  address: string
}

interface VisitFormState {
  date: string
  time: string
  serviceId: string
  reason: string
  symptoms: string
  note: string
}

function roundedNowTime() {
  const [h, m] = nowTime().split(':').map(Number)
  return `${pad(h)}:${pad(m)}`
}

function buildInitialPatientState(init: IntakeInit, existing: Patient | undefined): PatientFormState {
  if (existing) {
    return {
      existingPatientId: existing.id,
      fullName: existing.fullName.toLocaleUpperCase('vi'),
      gender: existing.gender,
      cccd: existing.cccd ?? '',
      phone: existing.phone,
      dob: existing.dob,
      email: existing.email ?? '',
      bloodType: existing.bloodType ?? '',
      insuranceNumber: existing.insuranceNumber ?? '',
      occupation: existing.occupation ?? '',
      ethnicity: existing.ethnicity || 'Kinh',
      nationality: existing.nationality || 'Việt Nam',
      addr: addressFromStored(existing),
      streetAddress: existing.streetAddress ?? existing.address ?? '',
      allergies: existing.allergies ?? '',
    }
  }
  const q = init.prefillQuery?.trim() ?? ''
  const digitsOnly = /^\d+$/.test(q.replace(/\s+/g, ''))
  return {
    existingPatientId: null,
    fullName: digitsOnly ? '' : q.toLocaleUpperCase('vi'),
    gender: 'male',
    cccd: '',
    phone: digitsOnly ? q.replace(/\D/g, '').slice(0, 10) : '',
    dob: '',
    email: '',
    bloodType: '',
    insuranceNumber: '',
    occupation: '',
    ethnicity: 'Kinh',
    nationality: 'Việt Nam',
    addr: EMPTY_ADDRESS,
    streetAddress: '',
    allergies: '',
  }
}

function buildInitialRelativeState(existing: Patient | undefined): RelativeFormState {
  if (existing?.relative) {
    return { ...existing.relative }
  }
  if (existing?.guardianName) {
    return {
      fullName: existing.guardianName.toLocaleUpperCase('vi'),
      phone: '',
      dob: '',
      gender: existing.guardianRelation === 'mother' ? 'female' : 'male',
      relation: existing.guardianRelation ?? 'other',
      address: existing.address ?? '',
    }
  }
  return {
    fullName: '',
    phone: '',
    dob: '',
    gender: 'male',
    relation: 'other',
    address: '',
  }
}

/** Dữ liệu hồ sơ từ form (chuẩn hoá: bỏ khoảng trắng thừa, SĐT chỉ còn số, ghép địa chỉ đầy đủ) */
function buildPatientInput(pForm: PatientFormState, rForm: RelativeFormState): PatientInput {
  const where = addressToStored(pForm.addr)
  const composedAddress = [pForm.streetAddress.trim(), where.ward, where.province].filter(Boolean).join(', ')
  const hasRelative = rForm.fullName.trim().length > 0 || rForm.phone.trim().length > 0
  return {
    fullName: pForm.fullName.trim().replace(/\s+/g, ' '),
    dob: pForm.dob,
    gender: pForm.gender,
    phone: pForm.phone.replace(/\D/g, ''),
    address: composedAddress,
    cccd: pForm.cccd.trim(),
    email: pForm.email.trim(),
    bloodType: pForm.bloodType,
    insuranceNumber: pForm.insuranceNumber.trim().toUpperCase(),
    occupation: pForm.occupation,
    ethnicity: pForm.ethnicity || 'Kinh',
    nationality: pForm.nationality || 'Việt Nam',
    province: where.province,
    ward: where.ward,
    oldAddress: where.oldAddress,
    streetAddress: pForm.streetAddress.trim(),
    allergies: pForm.allergies.trim().replace(/\s+/g, ' '),
    relative: hasRelative
      ? {
          fullName: rForm.fullName.trim(),
          phone: rForm.phone.replace(/\D/g, ''),
          dob: rForm.dob,
          gender: rForm.gender,
          relation: rForm.relation,
          address: rForm.address.trim(),
        }
      : undefined,
    guardianName: rForm.fullName.trim() || undefined,
    guardianRelation: hasRelative ? rForm.relation : undefined,
  }
}

export function ReceptionIntakeView({ init, onCancel, onSaved }: ReceptionIntakeViewProps) {
  const { patients, visits, schedules } = useClinicState()
  const { registerNewPatient, registerVisit, setNavigationGuard } = useClinicActions()
  /** Nút "Khám bệnh" (đăng ký rồi vào khám ngay) chỉ cho vai trò mở được màn Khám bệnh */
  const canExam = useCanAccess('examination')
  const toast = useToast()

  const initialExisting = init.patientId ? patients.find((p) => p.id === init.patientId) : undefined

  const [pForm, setPForm] = useState<PatientFormState>(() => buildInitialPatientState(init, initialExisting))
  const [rForm, setRForm] = useState<RelativeFormState>(() => buildInitialRelativeState(initialExisting))
  /** Giá trị form lúc nạp hồ sơ cũ: lúc lưu so với nó để chỉ ghi những gì đã sửa */
  const [baseline, setBaseline] = useState<{ patientId: string; p: PatientFormState; r: RelativeFormState } | null>(() =>
    initialExisting ? { patientId: initialExisting.id, p: pForm, r: rForm } : null,
  )
  const [vForm, setVForm] = useState<VisitFormState>(() => ({
    date: todayISO(),
    time: roundedNowTime(),
    serviceId: 's0',
    reason: '',
    symptoms: '',
    note: '',
  }))
  const [vitals, setVitals] = useState<VitalSigns>({
    heightCm: '',
    weightKg: '',
    temperatureC: '',
    bpSystolic: '',
    bpDiastolic: '',
    pulse: '',
    respiratoryRate: '',
    spo2: '',
    bmi: '',
  })
  const [orders, setOrders] = useState<ParaclinicalOrderItem[]>([])
  /** Thu trước tại quầy: `amount` là số tiền ĐÃ xác nhận thu (chốt tại thời điểm bấm Xác nhận thu) */
  const [prepay, setPrepay] = useState<{ paid: boolean; method: PaymentMethod; amount: number }>({
    paid: false,
    method: 'cash',
    amount: 0,
  })

  const [clsModalOpen, setClsModalOpen] = useState(false)
  const [payModalOpen, setPayModalOpen] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitted, setSubmitted] = useState(false)
  // Bấm Khám bệnh / Đăng ký khi còn lỗi: đưa con trỏ tới ô lỗi đầu tiên (form dài, ô lỗi thường khuất phía trên)
  const rootRef = useRef<HTMLDivElement>(null)
  const [errorTick, setErrorTick] = useState(0)
  useEffect(() => {
    if (!errorTick) return
    const target = rootRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'center' })
  }, [errorTick])
  const [dupPrompt, setDupPrompt] = useState<{ patient: Patient; status: VisitStatus; opts?: { print?: boolean } } | null>(null)
  const [openVisitPrompt, setOpenVisitPrompt] = useState<{ visit: Visit; status: VisitStatus; opts?: { print?: boolean } } | null>(null)

  // Xác nhận huỷ thay đổi (khi bấm quay lại hoặc chuyển menu bên trái)
  /** Đang hỏi bỏ thay đổi: 'back' = nút Huỷ / quay lại; hàm = việc rời màn (chuyển menu, đăng xuất, đổi vai trò) */
  const [discardTarget, setDiscardTarget] = useState<'back' | { proceed: () => void } | null>(null)

  const initialSnapshotRef = useRef<string>('')
  const currentSnapshot = JSON.stringify({ pForm, rForm, vForm, vitals, orders, prepay })
  if (!initialSnapshotRef.current) {
    initialSnapshotRef.current = currentSnapshot
  }
  const isDirty = currentSnapshot !== initialSnapshotRef.current

  // Chặn chuyển route trên Sidebar nếu đang nhập dở
  useEffect(() => {
    setNavigationGuard((_route, proceed) => {
      if (!isDirty) return true
      setDiscardTarget({ proceed })
      return false
    })
    return () => setNavigationGuard(null)
  }, [isDirty, setNavigationGuard])

  const requestBack = useCallback(() => {
    if (isDirty) setDiscardTarget('back')
    else onCancel()
  }, [isDirty, onCancel])

  // Gợi ý tìm kiếm nhanh người bệnh khi gõ Họ và tên / SĐT
  const [patientLookupOpen, setPatientLookupOpen] = useState(false)
  const patientNameWrapRef = useRef<HTMLDivElement>(null)
  const matchingPatients = useMemo(() => {
    const raw = pForm.fullName.trim()
    if (raw.length < 2 || pForm.existingPatientId) return []
    const q = normalizeText(raw)
    const digits = raw.replace(/\D/g, '')
    return patients
      .filter((p) => {
        const hay = normalizeText(`${p.fullName} ${p.phone}`)
        return hay.includes(q) || phoneMatches(p, digits)
      })
      .slice(0, 6)
  }, [pForm.fullName, pForm.existingPatientId, patients])

  const applyExistingPatient = (p: Patient) => {
    const nextP = buildInitialPatientState({ mode: 'existing', patientId: p.id }, p)
    const nextR = buildInitialRelativeState(p)
    setPForm(nextP)
    setRForm(nextR)
    setBaseline({ patientId: p.id, p: nextP, r: nextR })
    setPatientLookupOpen(false)
    toast({
      title: `Đã nạp hồ sơ ${p.fullName}`,
      description: `${p.code} · ${formatPhone(p.phone)}${p.allergies ? ` · Dị ứng: ${p.allergies}` : ''}`,
      tone: p.allergies ? 'warning' : 'info',
    })
  }

  // Gợi ý tìm kiếm cho Người thân
  const [relativeLookupOpen, setRelativeLookupOpen] = useState(false)
  const relativeNameWrapRef = useRef<HTMLDivElement>(null)
  const matchingRelatives = useMemo(() => {
    const raw = rForm.fullName.trim()
    if (raw.length < 2) return []
    const q = normalizeText(raw)
    const digits = raw.replace(/\D/g, '')
    return patients
      .filter((p) => {
        const hay = normalizeText(`${p.fullName} ${p.phone}`)
        return hay.includes(q) || (digits.length >= 3 && p.phone.includes(digits))
      })
      .slice(0, 5)
  }, [rForm.fullName, patients])

  // Tự tính BMI khi có chiều cao & cân nặng
  const updateVitals = (patch: Partial<VitalSigns>) => {
    setVitals((prev) => {
      const next = { ...prev, ...patch }
      const h = parseFloat((next.heightCm ?? '').replace(',', '.'))
      const w = parseFloat((next.weightKg ?? '').replace(',', '.'))
      if (h > 30 && w > 0) {
        const bmi = w / ((h / 100) * (h / 100))
        next.bmi = bmi.toFixed(1)
      } else {
        next.bmi = ''
      }
      return next
    })
  }

  // Tính tổng tiền dưới thanh cố định
  const medicationTotal = 0 // Th
  const clsTotal = useMemo(
    () => orders.reduce((sum, o) => sum + o.unitPrice * o.quantity, 0),
    [orders],
  )
  const ckTotal = serviceById(vForm.serviceId)?.price ?? 0
  const grandTotal = medicationTotal + clsTotal + ckTotal
  /** Đã xác nhận thu nhưng tổng chi phí đổi sau đó (thêm/bớt CLS, đổi công khám) */
  const prepayMismatch = prepay.paid && prepay.amount !== grandTotal
  const onLeave = leaveAt(schedules, vForm.date, vForm.time)


  // Dưới 16 tuổi bắt buộc có người thân (cùng luật ngăn Người bệnh)
  const relRequired = !!pForm.dob && pForm.dob <= todayISO() && ageInYears(pForm.dob) < 16

  // Nút vừa bấm (Đăng ký / Khám bệnh): kiểm tra lại khi sửa form phải theo đúng nút đó
  const [submitTarget, setSubmitTarget] = useState<VisitStatus>('registered')
  const validateAll = useCallback((pf: PatientFormState, vf: VisitFormState, rf: RelativeFormState, target: VisitStatus = 'registered') => {
    const e: Record<string, string> = {}
    if (pf.fullName.trim().split(/\s+/).filter(Boolean).length < 2) {
      e.fullName = 'Nhập đầy đủ họ và tên'
    }
    const cleanPhone = pf.phone.replace(/\D/g, '')
    if (!/^0\d{9}$/.test(cleanPhone)) {
      e.phone = 'SĐT gồm 10 chữ số (bắt đầu bằng 0)'
    }
    if (!pf.dob) {
      e.dob = 'Chọn ngày sinh'
    } else if (pf.dob > todayISO()) {
      e.dob = 'Ngày sinh không hợp lệ'
    }
    if (!pf.addr.province) {
      e.province = 'Chọn tỉnh/thành phố'
    }
    // CCCD, Mã BHYT, Email, người thân: cùng luật với ngăn Người bệnh (patientRuleErrors)
    const hasRel = !!(rf.fullName.trim() || rf.phone.trim())
    Object.assign(
      e,
      patientRuleErrors({
        dob: pf.dob,
        cccd: pf.cccd,
        insuranceNumber: pf.insuranceNumber,
        email: pf.email,
        relative: hasRel ? { name: rf.fullName, phone: rf.phone } : null,
      }),
    )
    if (!vf.date) {
      e.visitDate = 'Chọn ngày khám'
    } else if (vf.date < todayISO()) {
      // Lượt ngày đã qua không ai khám, phiếu thu lại mang ngày hôm nay (lệch báo cáo)
      e.visitDate = 'Ngày khám không được trước hôm nay'
    } else if (target !== 'registered' && vf.date !== todayISO()) {
      // "Khám bệnh" = vào khám ngay: lượt Đang khám ngày khác không hiện ở hàng chờ hôm nay
      e.visitDate = 'Khám ngay chỉ dùng cho hôm nay; ngày khác bấm Đăng ký khám'
    }
    if (!/^\d{2}:\d{2}$/.test(vf.time)) {
      e.visitTime = 'Chọn giờ khám'
    }
    return e
  }, [])

  useEffect(() => {
    if (!submitted) return
    setErrors(validateAll(pForm, vForm, rForm, submitTarget))
  }, [submitted, pForm, vForm, rForm, validateAll, submitTarget])

  const handleSubmit = useCallback(
    (targetStatus: VisitStatus, opts?: { print?: boolean; allowDuplicate?: boolean; allowOpenVisit?: boolean }) => {
      setSubmitted(true)
      setSubmitTarget(targetStatus)
      const errs = validateAll(pForm, vForm, rForm, targetStatus)
      setErrors(errs)
      if (Object.keys(errs).length > 0) {
        setErrorTick((n) => n + 1)
        toast({
          title: 'Vui lòng kiểm tra các trường bắt buộc (*)',
          description: Object.values(errs)[0],
          tone: 'warning',
        })
        return
      }

      // Bệnh mới nhưng trùng họ tên + ngày sinh / SĐT với hồ sơ đã có => hỏi trước khi tạo hồ sơ thứ hai
      if (!pForm.existingPatientId && !opts?.allowDuplicate) {
        const dup = findDuplicatePatients(patients, { fullName: pForm.fullName, dob: pForm.dob, phone: pForm.phone })[0]
        if (dup) {
          setDupPrompt({ patient: dup, status: targetStatus, opts })
          return
        }
      }

      // Bệnh cũ đã có lượt chưa khám xong trong ngày khám => hỏi trước khi tạo lượt thứ hai (STT mới, công khám tính hai lần)
      if (pForm.existingPatientId && !opts?.allowOpenVisit) {
        const open = findOpenVisit(visits, pForm.existingPatientId, vForm.date)
        if (open) {
          setOpenVisitPrompt({ visit: open, status: targetStatus, opts })
          return
        }
      }

      const patientInput = buildPatientInput(pForm, rForm)
      // Bệnh cũ: chỉ ghi các mục lễ tân đã sửa (không đổi họ tên sang IN HOA, không ghép lại địa chỉ khi không ai sửa)
      const changes =
        pForm.existingPatientId && baseline?.patientId === pForm.existingPatientId
          ? patientChanges(buildPatientInput(baseline.p, baseline.r), patientInput)
          : null

      // Chia đều: bác sĩ hợp công khám đang có ít lượt chưa khám xong nhất trong ngày khám
      const doctor = pickDoctor(vForm.serviceId, vForm.date, visits)
      const visitInput = {
        date: vForm.date,
        time: vForm.time,
        endTime: addMinutesToTime(vForm.time, 30),
        serviceId: vForm.serviceId,
        consultationFee: ckTotal,
        paraclinicalOrders: orders,
        fee: grandTotal,
        doctorId: doctor.id,
        roomId: doctor.defaultRoomId,
        category: 'walk_in' as const,
        source: 'direct' as const,
        reason: vForm.reason.trim(),
        symptoms: vForm.symptoms.trim(),
        note: vForm.note.trim(),
        vitals,
        visitKind: (orders.length > 0 && ckTotal === 0 && !vForm.reason.trim() ? 'Cận lâm sàng' : 'Lịch khám') as Visit['visitKind'],
        initialStatus: targetStatus,
        checkInNow: targetStatus !== 'registered',
        // Tổng đã về 0đ sau khi xác nhận thu: không có gì để thu (không sinh phiếu thu 0đ)
        payNow: prepay.paid && grandTotal > 0,
        // Chỉ ghi nhận đúng số đã xác nhận thu; nếu tổng tăng sau đó, phần chênh còn nợ (thu một phần)
        paidAmountNow: Math.min(prepay.amount, grandTotal),
        payMethod: prepay.method,
      }

      let createdVisit: Visit
      if (pForm.existingPatientId) {
        const patch = changes ? changes.patch : patientInput
        createdVisit = registerVisit(pForm.existingPatientId, visitInput, Object.keys(patch).length ? patch : undefined)
      } else {
        createdVisit = registerNewPatient(patientInput, visitInput).visit
      }

      const room = roomById(createdVisit.roomId)
      toast({
        title:
          targetStatus === 'in_progress'
            ? `Đã chuyển ${patientInput.fullName} vào khám`
            : `Đã đăng ký khám: ${patientInput.fullName}`,
        description: `${createdVisit.code} · STT ${createdVisit.queueNumber} · ${formatDateVN(createdVisit.date)} ${createdVisit.time} · ${doctorLabel(createdVisit.doctorId)}${room ? ` · ${room.name}` : ''}${changes?.labels.length ? ` · Đã cập nhật hồ sơ: ${changes.labels.join(', ')}` : ''}`,
        tone: 'success',
      })
      onSaved(createdVisit, targetStatus, opts)
    },
    [
      validateAll,
      pForm,
      vForm,
      rForm,
      ckTotal,
      orders,
      grandTotal,
      vitals,
      prepay,
      registerVisit,
      registerNewPatient,
      toast,
      onSaved,
      patients,
      visits,
      baseline,
    ],
  )

  const updateOrderQty = (id: string, delta: number) => {
    setOrders((list) => list.map((o) => (o.id === id ? { ...o, quantity: Math.max(1, o.quantity + delta) } : o)))
  }

  return (
    <div ref={rootRef} className="flex h-full flex-col bg-subtle/75">
      <PageHeader
        title="Lễ tân"
        subtitle={
          pForm.existingPatientId
            ? `Nhận bệnh cũ · ${pForm.fullName}`
            : 'Tiếp nhận người bệnh mới'
        }
        actions={
          <div className="flex items-center gap-2">
            {pForm.existingPatientId && (
              <button
                type="button"
                onClick={() => setPForm((f) => ({ ...f, existingPatientId: null }))}
                className="rounded-md bg-brand-tint px-2.5 py-1 text-[12px] font-medium text-brand-ink hover:bg-brand-soft"
              >
                Tách thành hồ sơ mới
              </button>
            )}
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
              onClick={requestBack}
            >
              Danh sách lễ tân
            </Button>
          </div>
        }
      />

      {/* Nội dung cuộn 3 hàng thẻ */}
      <div className="thin-scroll flex-1 space-y-3 overflow-y-auto p-3">
        {/* HÀNG 1: THÔNG TIN (2/3) + THÔNG TIN NGƯỜI THÂN (1/3) */}
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-[2fr_1fr]">
          {/* THÔNG TIN */}
          <section className="rounded-lg border border-line/80 bg-surface p-4 shadow-2xs">
            <CardSectionHeader title="Thông tin" accent="blue" />
            <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-12">
              {/* Họ và tên + gợi ý tìm kiếm */}
              <div ref={patientNameWrapRef} className="sm:col-span-6">
                <UnderlineInput
                  label="Họ và tên"
                  required
                  autoFocus
                  placeholder="HỌ VÀ TÊN"
                  value={pForm.fullName}
                  error={errors.fullName}
                  helper="Nhập tên hoặc số điện thoại để tìm kiếm."
                  onFocus={() => setPatientLookupOpen(true)}
                  onChange={(e) => {
                    setPForm((f) => ({
                      ...f,
                      existingPatientId: null,
                      fullName: e.target.value.toLocaleUpperCase('vi'),
                    }))
                    setPatientLookupOpen(true)
                  }}
                />
                <Popover
                  open={patientLookupOpen && matchingPatients.length > 0}
                  onClose={() => setPatientLookupOpen(false)}
                  anchorRef={patientNameWrapRef}
                  matchWidth
                  className="py-1"
                >
                  <p className="px-3 py-1 text-[11px] font-medium text-ink-4">
                    Hồ sơ người bệnh đã tồn tại — chọn để tự động điền:
                  </p>
                  {matchingPatients.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyExistingPatient(p)}
                      className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-[12.5px] hover:bg-canvas"
                    >
                      <span className="font-semibold text-ink uppercase">{p.fullName}</span>
                      <span className="text-ink-4 tabular-nums">
                        {formatPhone(p.phone)} · {formatDateVN(p.dob)}
                        {relativePhoneHit(p, pForm.fullName.replace(/\D/g, '')) && ` · SĐT người thân ${formatPhone(relativePhoneHit(p, pForm.fullName.replace(/\D/g, '')))}`}
                      </span>
                    </button>
                  ))}
                </Popover>
              </div>

              <UnderlineRadioGender
                className="sm:col-span-3"
                value={pForm.gender}
                onChange={(gender) => setPForm((f) => ({ ...f, gender }))}
              />

              <UnderlineInput
                wrapperClassName="sm:col-span-3"
                label="CCCD"
                placeholder="Số CCCD"
                inputMode="numeric"
                value={pForm.cccd}
                error={errors.cccd}
                onChange={(e) => setPForm((f) => ({ ...f, cccd: e.target.value.replace(/\D/g, '').slice(0, 12) }))}
              />

              {/* Dòng 2 */}
              <UnderlineInput
                wrapperClassName="sm:col-span-3"
                label="Điện thoại"
                required
                inputMode="tel"
                placeholder="Số điện thoại liên hệ"
                value={pForm.phone}
                error={errors.phone}
                onChange={(e) =>
                  setPForm((f) => ({ ...f, phone: e.target.value.replace(/[^\d\s]/g, '').slice(0, 13) }))
                }
              />

              <UnderlineDateField
                className="sm:col-span-3"
                label="Ngày sinh"
                required
                max={todayISO()}
                value={pForm.dob}
                error={errors.dob}
                onChange={(dob) => setPForm((f) => ({ ...f, dob }))}
              />

              <UnderlineInput
                wrapperClassName="sm:col-span-3"
                label="Email"
                type="email"
                placeholder="Email"
                value={pForm.email}
                error={errors.email}
                onChange={(e) => setPForm((f) => ({ ...f, email: e.target.value }))}
              />

              <UnderlineSelect
                className="sm:col-span-3"
                label="Nhóm máu"
                placeholder="Chọn nhóm máu"
                value={pForm.bloodType}
                options={BLOOD_TYPES.map((b) => ({ value: b, label: `Nhóm máu ${b}` }))}
                onChange={(bloodType) => setPForm((f) => ({ ...f, bloodType }))}
              />

              {/* Dòng 3 */}
              <UnderlineInput
                wrapperClassName="sm:col-span-3"
                label="Mã BHYT"
                placeholder="Mã BHYT"
                value={pForm.insuranceNumber}
                error={errors.insuranceNumber}
                onChange={(e) =>
                  setPForm((f) => ({ ...f, insuranceNumber: e.target.value.toUpperCase().slice(0, 15) }))
                }
              />

              <UnderlineSelect
                className="sm:col-span-3"
                label="Nghề nghiệp"
                placeholder="Nghề nghiệp"
                searchable
                value={pForm.occupation}
                options={OCCUPATIONS.map((o) => ({ value: o, label: o }))}
                onChange={(occupation) => setPForm((f) => ({ ...f, occupation }))}
              />

              <UnderlineSelect
                className="sm:col-span-3"
                label="Dân tộc"
                searchable
                value={pForm.ethnicity}
                options={ETHNICITIES.map((et) => ({ value: et, label: et }))}
                onChange={(ethnicity) => setPForm((f) => ({ ...f, ethnicity }))}
              />

              <UnderlineSelect
                className="sm:col-span-3"
                label="Quốc gia"
                searchable
                value={pForm.nationality}
                options={NATIONALITIES.map((na) => ({ value: na, label: na }))}
                onChange={(nationality) => setPForm((f) => ({ ...f, nationality }))}
              />

              {/* Dòng 4: địa chỉ mới (tỉnh > phường/xã) hoặc địa chỉ cũ (tỉnh > quận/huyện > phường/xã) */}
              <div className="flex flex-wrap items-center gap-2 sm:col-span-12">
                <span className="text-[12px] font-medium text-ink-3">Nhập địa chỉ theo</span>
                <AddressModeToggle value={pForm.addr} onChange={(addr) => setPForm((f) => ({ ...f, addr }))} />
              </div>
              <AddressCells
                variant="underline"
                cellClassName="sm:col-span-3"
                value={pForm.addr}
                provinceError={errors.province}
                onChange={(addr) => setPForm((f) => ({ ...f, addr }))}
              />

              <UnderlineInput
                wrapperClassName={pForm.addr.mode === 'old' ? 'sm:col-span-3' : 'sm:col-span-6'}
                label="Địa chỉ"
                placeholder="Số nhà, tên đường...."
                value={pForm.streetAddress}
                onChange={(e) => setPForm((f) => ({ ...f, streetAddress: e.target.value }))}
              />
              <AddressSuggestion variant="underline" className="sm:col-span-12" value={pForm.addr} onChange={(addr) => setPForm((f) => ({ ...f, addr }))} />

              {/* Dòng 5: dị ứng — ghi vào hồ sơ; bác sĩ thấy ở màn khám, kê thuốc trùng thì được cảnh báo */}
              <UnderlineInput
                wrapperClassName="sm:col-span-12"
                label="Dị ứng"
                placeholder="Thuốc / thức ăn gây dị ứng (nếu có), vd: Amoxicillin, hải sản"
                maxLength={200}
                value={pForm.allergies}
                className={pForm.allergies.trim() ? 'font-semibold text-accent-ink!' : undefined}
                onChange={(e) => setPForm((f) => ({ ...f, allergies: e.target.value }))}
              />
            </div>
          </section>

          {/* THÔNG TIN NGƯỜI THÂN */}
          <section className="rounded-lg border border-line/80 bg-surface p-4 shadow-2xs">
            <CardSectionHeader title="Thông tin người thân" accent="orange" />
            <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-2">
              <div ref={relativeNameWrapRef} className="sm:col-span-2">
                <UnderlineInput
                  label="Họ và tên"
                  required={relRequired}
                  placeholder="HỌ VÀ TÊN"
                  helper="Nhập tên hoặc số điện thoại để tìm kiếm."
                  value={rForm.fullName}
                  error={errors.relName}
                  onFocus={() => setRelativeLookupOpen(true)}
                  onChange={(e) => {
                    setRForm((f) => ({ ...f, fullName: e.target.value.toLocaleUpperCase('vi') }))
                    setRelativeLookupOpen(true)
                  }}
                  rightSlot={
                    <button
                      type="button"
                      title="Sao chép địa chỉ & SĐT của người bệnh"
                      onClick={() => {
                        const addr = [pForm.streetAddress, pForm.addr.ward, pForm.addr.province].filter(Boolean).join(', ')
                        setRForm((f) => ({
                          ...f,
                          phone: f.phone || pForm.phone,
                          address: f.address || addr,
                        }))
                        toast({ title: 'Đã sao chép liên hệ sang Người thân', tone: 'info' })
                      }}
                      className="flex h-6 w-6 items-center justify-center rounded border border-line bg-canvas text-ink-3 hover:bg-subtle"
                    >
                      <IdCard className="h-3.5 w-3.5" />
                    </button>
                  }
                />
                <Popover
                  open={relativeLookupOpen && matchingRelatives.length > 0}
                  onClose={() => setRelativeLookupOpen(false)}
                  anchorRef={relativeNameWrapRef}
                  matchWidth
                  className="py-1"
                >
                  {matchingRelatives.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setRForm((f) => ({
                          ...f,
                          fullName: p.fullName.toLocaleUpperCase('vi'),
                          phone: p.phone,
                          dob: p.dob,
                          gender: p.gender,
                          address: p.address,
                        }))
                        setRelativeLookupOpen(false)
                      }}
                      className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-[12.5px] hover:bg-canvas"
                    >
                      <span className="font-medium text-ink uppercase">{p.fullName}</span>
                      <span className="text-ink-4 tabular-nums">{formatPhone(p.phone)}</span>
                    </button>
                  ))}
                </Popover>
              </div>

              <UnderlineInput
                label="Điện thoại"
                inputMode="tel"
                placeholder="Số điện thoại liên hệ"
                value={rForm.phone}
                error={errors.relPhone}
                onChange={(e) =>
                  setRForm((f) => ({ ...f, phone: e.target.value.replace(/[^\d\s]/g, '').slice(0, 13) }))
                }
              />

              <UnderlineDateField
                label="Ngày sinh"
                max={todayISO()}
                value={rForm.dob}
                onChange={(dob) => setRForm((f) => ({ ...f, dob }))}
              />

              <UnderlineRadioGender
                value={rForm.gender}
                onChange={(gender) => setRForm((f) => ({ ...f, gender }))}
              />

              <UnderlineSelect
                label="Mối quan hệ"
                value={rForm.relation}
                options={toOptions(RELATION_LABEL)}
                onChange={(relation) => setRForm((f) => ({ ...f, relation }))}
              />

              <UnderlineInput
                wrapperClassName="sm:col-span-2"
                label="Địa chỉ"
                placeholder="Số nhà, tên đường...."
                value={rForm.address}
                onChange={(e) => setRForm((f) => ({ ...f, address: e.target.value }))}
              />
            </div>
          </section>
        </div>

        {/* HÀNG 2: THÔNG TIN NHẬN BỆNH (2/3) + CHỈ SỐ SINH HIỆU (1/3) */}
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-[2fr_1fr]">
          {/* THÔNG TIN NHẬN BỆNH */}
          <section className="rounded-lg border border-line/80 bg-surface p-4 shadow-2xs">
            <CardSectionHeader title="Thông tin nhận bệnh" accent="blue" />
            <div className="grid grid-cols-1 gap-x-4 gap-y-4 sm:grid-cols-12">
              <UnderlineDateField
                className="sm:col-span-4"
                label="Ngày khám"
                required
                value={vForm.date}
                error={errors.visitDate}
                onChange={(date) => setVForm((f) => ({ ...f, date }))}
              />

              <div className="sm:col-span-2">
                <FieldLabel label="Giờ khám" required />
                <TimeInput
                  value={vForm.time}
                  onChange={(time) => setVForm((f) => ({ ...f, time }))}
                  aria-label="Giờ khám"
                  className={cn(underlineBase, 'mt-0.5 tabular-nums', errors.visitTime && 'border-danger')}
                />
                {errors.visitTime && <p className="mt-1 text-[11px] text-danger-ink">{errors.visitTime}</p>}
              </div>

              <UnderlineSelect
                className="sm:col-span-6"
                label="Công khám"
                required
                iconType="updown"
                value={vForm.serviceId}
                options={SERVICES.map((s) => ({
                  value: s.id,
                  label: `${s.name} (${formatMoney(s.price)})`,
                }))}
                onChange={(serviceId) => setVForm((f) => ({ ...f, serviceId }))}
              />

              {onLeave && (
                // Lịch nghỉ không chặn tiếp nhận (khám ngoài giờ vẫn có), chỉ nhắc lễ tân trước khi hẹn
                <p role="note" className="flex items-start gap-1.5 rounded-md border border-warn-line bg-warn-tint px-2.5 py-1.5 text-[12.5px] text-warn-strong sm:col-span-12">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    Giờ khám trùng lịch nghỉ {onLeave.start}–{onLeave.end} ngày {formatDateVN(onLeave.date)} (Lịch làm việc). Kiểm tra lại với bác sĩ trước khi hẹn.
                  </span>
                </p>
              )}

              <UnderlineInput
                wrapperClassName="sm:col-span-12"
                label="Lý do khám"
                placeholder=""
                value={vForm.reason}
                onChange={(e) => setVForm((f) => ({ ...f, reason: e.target.value }))}
              />

              <UnderlineInput
                wrapperClassName="sm:col-span-6"
                label="Triệu chứng"
                placeholder=""
                value={vForm.symptoms}
                onChange={(e) => setVForm((f) => ({ ...f, symptoms: e.target.value }))}
              />

              <UnderlineInput
                wrapperClassName="sm:col-span-6"
                label="Ghi chú lượt khám"
                placeholder=""
                value={vForm.note}
                onChange={(e) => setVForm((f) => ({ ...f, note: e.target.value }))}
              />
            </div>
          </section>

          {/* CHỈ SỐ SINH HIỆU */}
          <section className="rounded-lg border border-line/80 bg-surface p-4 shadow-2xs">
            <CardSectionHeader title="Chỉ số sinh hiệu" accent="orange" />
            <div className="grid grid-cols-2 gap-x-4 gap-y-3.5">
              <VitalUnderlineInput
                label="Chiều cao"
                unit="cm"
                value={vitals.heightCm ?? ''}
                onChange={(heightCm) => updateVitals({ heightCm })}
              />
              <VitalUnderlineInput
                label="Cân nặng"
                unit="kg"
                value={vitals.weightKg ?? ''}
                onChange={(weightKg) => updateVitals({ weightKg })}
              />
              <VitalUnderlineInput
                label="Nhiệt độ"
                unit="°C"
                value={vitals.temperatureC ?? ''}
                onChange={(temperatureC) => updateVitals({ temperatureC })}
              />

              {/* Huyết áp tâm thu / tâm trương */}
              <div>
                <FieldLabel label="Huyết áp" />
                <div className={cn(underlineBase, 'mt-0.5 flex items-center justify-between gap-1')}>
                  <div className="flex min-w-0 flex-1 items-center gap-1 text-[13px] tabular-nums">
                    <input
                      value={vitals.bpSystolic ?? ''}
                      aria-label="Huyết áp tâm thu"
                      inputMode="numeric"
                      placeholder=""
                      onChange={(e) => updateVitals({ bpSystolic: e.target.value.replace(/\D/g, '').slice(0, 3) })}
                      className="w-9 bg-transparent text-ink outline-none"
                    />
                    {(vitals.bpSystolic || vitals.bpDiastolic) && <span className="text-ink-4">/</span>}
                    <input
                      value={vitals.bpDiastolic ?? ''}
                      aria-label="Huyết áp tâm trương"
                      inputMode="numeric"
                      placeholder=""
                      onChange={(e) => updateVitals({ bpDiastolic: e.target.value.replace(/\D/g, '').slice(0, 3) })}
                      className="w-9 bg-transparent text-ink outline-none"
                    />
                  </div>
                  <span className="shrink-0 text-[11.5px] text-ink-4">mmHg / mmHg</span>
                </div>
              </div>

              <VitalUnderlineInput
                label="Mạch"
                unit="lần/phút"
                value={vitals.pulse ?? ''}
                integer
                onChange={(pulse) => updateVitals({ pulse })}
              />
              <VitalUnderlineInput
                label="Nhịp thở"
                unit="lần/phút"
                value={vitals.respiratoryRate ?? ''}
                integer
                onChange={(respiratoryRate) => updateVitals({ respiratoryRate })}
              />
              <VitalUnderlineInput
                label="SpO2"
                unit="%"
                value={vitals.spo2 ?? ''}
                integer
                onChange={(spo2) => updateVitals({ spo2 })}
              />
              <VitalUnderlineInput label="BMI" unit="kg/m²" value={formatDecimal(vitals.bmi)} readOnly />
            </div>
          </section>
        </div>

        {/* HÀNG 3: CẬN LÂM SÀNG */}
        <section className="rounded-lg border border-line/80 bg-surface p-4 shadow-2xs">
          <CardSectionHeader
            title="Cận lâm sàng"
            accent="orange"
            rightSlot={
              orders.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setClsModalOpen(true)}
                  className="inline-flex h-8 items-center gap-2 rounded-lg bg-brand-tint px-3 text-[12.5px] font-semibold text-brand-ink transition hover:bg-brand-soft"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Thêm chỉ định</span>
                </button>
              ) : null
            }
          />

          {orders.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-line-soft bg-canvas/30 px-4 py-9 text-center">
              <p className="mt-2 text-[13px] font-medium text-ink-2">
                Chưa có chỉ định cận lâm sàng. Thêm chỉ định để bắt đầu.
              </p>
              <button
                type="button"
                onClick={() => setClsModalOpen(true)}
                className="mt-3.5 inline-flex h-8.5 items-center gap-2 rounded-lg bg-brand-tint px-3.5 text-[12.5px] font-semibold text-brand-ink transition hover:bg-brand-soft"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Thêm chỉ định</span>
              </button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border border-line">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-canvas text-[12px] text-ink-3">
                  <tr className="border-b border-line">
                    <th className="px-3 py-2 font-semibold">Chỉ định</th>
                    <th className="px-3 py-2 font-semibold">Nơi thực hiện</th>
                    <th className="px-3 py-2 font-semibold">Hướng dẫn người bệnh</th>
                    <th className="w-28 px-3 py-2 text-center font-semibold">Số lượng</th>
                    <th className="w-32 px-3 py-2 text-right font-semibold">Thành tiền</th>
                    <th className="w-10 px-2 py-2" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-soft">
                  {orders.map((item) => (
                    <tr key={item.id} className="hover:bg-canvas/60">
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={cn(
                              'flex h-7 w-7 shrink-0 items-center justify-center rounded-md',
                              item.category === 'imaging'
                                ? 'bg-aux-soft text-aux-ink'
                                : 'bg-accent-tint text-accent-ink',
                            )}
                          >
                            {item.category === 'imaging' ? (
                              <ScanLine className="h-3.5 w-3.5" />
                            ) : (
                              <FlaskConical className="h-3.5 w-3.5" />
                            )}
                          </span>
                          <div>
                            <p className="font-semibold text-ink">{item.name}</p>
                            <p className="text-[11px] text-ink-4">{item.groupLabel}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-[12.5px] text-ink-3">{item.providerName}</td>
                      <td className="px-3 py-2.5">
                        <input
                          value={item.instruction}
                          onChange={(e) =>
                            setOrders((list) =>
                              list.map((o) => (o.id === item.id ? { ...o, instruction: e.target.value } : o)),
                            )
                          }
                          placeholder="Thêm hướng dẫn..."
                          className="h-7 w-full rounded border border-transparent bg-transparent px-2 text-[12.5px] text-ink-2 outline-none placeholder:text-ink-4 hover:border-line focus:border-brand focus:bg-surface"
                        />
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <div className="inline-flex h-7 items-center rounded-md border border-line bg-surface">
                          <button
                            type="button"
                            disabled={item.quantity <= 1}
                            onClick={() => updateOrderQty(item.id, -1)}
                            aria-label="Giảm số lượng"
                            className="flex h-full w-6 items-center justify-center text-ink-4 hover:text-ink disabled:opacity-35"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-5 text-center text-[12.5px] font-semibold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateOrderQty(item.id, 1)}
                            aria-label="Tăng số lượng"
                            className="flex h-full w-6 items-center justify-center text-ink-4 hover:text-ink"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold text-brand-ink tabular-nums">
                        {formatMoney(item.unitPrice * item.quantity)}
                      </td>
                      <td className="px-2 py-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => setOrders((list) => list.filter((o) => o.id !== item.id))}
                          className="rounded p-1 text-danger-ink hover:bg-danger-soft hover:text-danger-ink"
                          aria-label={`Xoá ${item.name}`}
                          title="Xoá"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* THANH CỐ ĐỊNH BÊN DƯỚI: Th / CLS / CK / TT + Thu tiền | In phiếu | Khám bệnh | Đăng ký khám */}
      <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-line bg-surface px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-4">
          <CostSummary medication={medicationTotal} cls={clsTotal} consultation={ckTotal} total={grandTotal} />

          <button
            type="button"
            onClick={() => setPayModalOpen(true)}
            className={cn(
              'inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-[13px] font-semibold transition',
              prepayMismatch
                ? 'border-warn-line bg-warn-tint text-warn-strong'
                : prepay.paid
                  ? 'border-brand-line bg-brand-soft text-brand-ink'
                  : 'border-brand-line bg-surface text-brand-ink hover:bg-brand-tint/50',
            )}
            title={prepayMismatch ? 'Tổng chi phí đã thay đổi sau khi xác nhận thu. Mở lại để thu theo tổng mới.' : undefined}
          >
            {prepayMismatch ? <AlertTriangle className="h-3.5 w-3.5" /> : prepay.paid && <Check className="h-3.5 w-3.5" />}
            <span>
              {prepayMismatch
                ? `Đã thu ${formatMoney(prepay.amount)} · TT đổi`
                : prepay.paid
                  ? `Đã thu (${PAYMENT_METHOD_LABEL[prepay.method]})`
                  : 'Thu tiền'}
            </span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleSubmit('registered', { print: true })}
            title="Đăng ký khám và in phiếu tiếp nhận"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-3.5 text-[13px] font-semibold text-ink-2 hover:bg-canvas"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>In phiếu tiếp nhận</span>
          </button>

          {canExam && (
            <button
              type="button"
              onClick={() => handleSubmit('in_progress')}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand px-3.5 text-[13px] font-semibold text-white shadow-xs transition hover:bg-brand-strong"
            >
              <span>Khám bệnh</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => handleSubmit('registered')}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand px-3.5 text-[13px] font-semibold text-white shadow-xs transition hover:bg-brand-strong"
          >
            <span>Đăng ký khám</span>
          </button>
        </div>
      </footer>

      {/* Modal chỉ định cận lâm sàng */}
      <ParaclinicalOrderModal
        open={clsModalOpen}
        initialOrders={orders}
        onClose={() => setClsModalOpen(false)}
        onConfirm={(nextOrders) => {
          setOrders(nextOrders)
          setClsModalOpen(false)
        }}
      />

      {/* Modal thu tiền ngay tại bước tiếp nhận */}
      <Modal
        open={payModalOpen}
        onClose={() => setPayModalOpen(false)}
        size="sm"
        title="Thu tiền tiếp nhận"
        description="Xác nhận thu phí trước khi hoàn tất đăng ký khám"
        footer={
          <>
            {prepay.paid && (
              <Button
                variant="ghost"
                onClick={() => {
                  setPrepay((p) => ({ ...p, paid: false }))
                  setPayModalOpen(false)
                }}
              >
                Huỷ thu trước
              </Button>
            )}
            <Button variant="outline" onClick={() => setPayModalOpen(false)}>
              Đóng
            </Button>
            <Button
              variant="success"
              // Tổng 0đ: không có gì để thu, không sinh phiếu thu 0đ (lượt sẽ là "Không thanh toán")
              disabled={grandTotal <= 0}
              title={grandTotal <= 0 ? 'Tổng chi phí 0đ, không cần thu' : undefined}
              onClick={() => {
                setPrepay((p) => ({ ...p, paid: true, amount: grandTotal }))
                setPayModalOpen(false)
                toast({
                  title: `Đã ghi nhận thu ${formatMoney(grandTotal)}`,
                  description: `Hình thức: ${PAYMENT_METHOD_LABEL[prepay.method]}`,
                })
              }}
            >
              Xác nhận thu {formatMoney(grandTotal)}
            </Button>
          </>
        }
      >
        <dl className="divide-y divide-line-soft rounded-lg border border-line text-[13px]">
          <div className="flex justify-between px-3 py-2">
            <dt className="text-ink-4">Công khám (CK)</dt>
            <dd className="font-medium text-ink tabular-nums">{formatMoney(ckTotal)}</dd>
          </div>
          <div className="flex justify-between px-3 py-2">
            <dt className="text-ink-4">Cận lâm sàng (CLS · {orders.length} chỉ định)</dt>
            <dd className="font-medium text-ink tabular-nums">{formatMoney(clsTotal)}</dd>
          </div>
          <div className="flex justify-between bg-canvas px-3 py-2.5">
            <dt className="font-semibold text-ink">Tổng phải thu (TT)</dt>
            <dd className="text-[15px] font-bold text-brand-ink tabular-nums">{formatMoney(grandTotal)}</dd>
          </div>
        </dl>

        {prepayMismatch && (
          <div className="mt-3 flex gap-2 rounded-lg border border-warn-line bg-warn-tint px-3 py-2 text-[12.5px] text-warn-strong">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Đã xác nhận thu {formatMoney(prepay.amount)} trước khi tổng chi phí thay đổi.{' '}
              {prepay.amount < grandTotal
                ? `Bấm “Xác nhận thu” để thu theo tổng mới; nếu không, lượt khám được lưu là thu một phần (còn ${formatMoney(grandTotal - prepay.amount)}).`
                : grandTotal > 0
                  ? `Tổng mới thấp hơn: lượt khám chỉ ghi thu ${formatMoney(grandTotal)}, trả lại khách ${formatMoney(prepay.amount - grandTotal)}.`
                  : `Tổng mới 0đ: không ghi phiếu thu, trả lại khách ${formatMoney(prepay.amount)}.`}
            </span>
          </div>
        )}

        <div className="mt-4">
          <Segmented
            label="Hình thức thanh toán"
            value={prepay.method}
            onChange={(method) => setPrepay((p) => ({ ...p, method }))}
            options={[
              { value: 'cash', label: 'Tiền mặt', icon: <Banknote className="h-3.5 w-3.5" /> },
              { value: 'transfer', label: 'Chuyển khoản', icon: <Landmark className="h-3.5 w-3.5" /> },
              { value: 'card', label: 'Thẻ', icon: <CreditCard className="h-3.5 w-3.5" /> },
              { value: 'ewallet', label: 'Ví', icon: <Wallet className="h-3.5 w-3.5" /> },
            ]}
          />
        </div>
      </Modal>

      {/* Cảnh báo trùng hồ sơ khi tiếp nhận bệnh mới */}
      <Modal
        open={dupPrompt !== null}
        onClose={() => setDupPrompt(null)}
        size="sm"
        title="Có thể đã có hồ sơ này"
        description="Một người bệnh cùng họ tên và ngày sinh / số điện thoại đã có trong hệ thống."
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                const d = dupPrompt
                setDupPrompt(null)
                if (d) handleSubmit(d.status, { ...d.opts, allowDuplicate: true })
              }}
            >
              Vẫn tạo hồ sơ mới
            </Button>
            <Button
              autoFocus
              onClick={() => {
                const d = dupPrompt
                setDupPrompt(null)
                if (d) applyExistingPatient(d.patient)
              }}
            >
              Dùng hồ sơ cũ
            </Button>
          </>
        }
      >
        {dupPrompt && (
          <div className="space-y-2 text-[13px]">
            <div className="rounded-lg border border-line p-3">
              <p className="font-semibold text-ink uppercase">{dupPrompt.patient.fullName}</p>
              <p className="mt-0.5 text-ink-3">
                {dupPrompt.patient.code} · {formatDateVN(dupPrompt.patient.dob)} · {formatPhone(dupPrompt.patient.phone)}
              </p>
            </div>
            <p className="text-ink-3">Dùng hồ sơ cũ để lịch sử khám, dị ứng và bệnh án của bé nằm liền một mạch. Kiểm tra lại thông tin rồi bấm lưu lần nữa.</p>
          </div>
        )}
      </Modal>

      {/* Bệnh cũ đã có lượt chưa khám xong trong ngày */}
      <Modal
        open={openVisitPrompt !== null}
        onClose={() => setOpenVisitPrompt(null)}
        size="sm"
        title="Bé đã có lượt khám trong ngày"
        description="Lượt này chưa khám xong. Tạo thêm lượt sẽ cấp STT mới và tính công khám thêm một lần."
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                const d = openVisitPrompt
                setOpenVisitPrompt(null)
                if (d) handleSubmit(d.status, { ...d.opts, allowOpenVisit: true })
              }}
            >
              Vẫn tạo lượt mới
            </Button>
            <Button autoFocus onClick={() => setOpenVisitPrompt(null)}>
              Quay lại
            </Button>
          </>
        }
      >
        {openVisitPrompt && (
          <div className="space-y-2 text-[13px]">
            <div className="rounded-lg border border-line p-3">
              <p className="font-semibold text-ink uppercase">{pForm.fullName}</p>
              <p className="mt-0.5 text-ink-3 tabular-nums">
                {openVisitPrompt.visit.code} · STT {openVisitPrompt.visit.queueNumber} · {formatDateVN(openVisitPrompt.visit.date)} {openVisitPrompt.visit.time} ·{' '}
                {VISIT_STATUS[openVisitPrompt.visit.status].label}
              </p>
            </div>
            <p className="text-ink-3">Chỉ cần thu tiền, thêm chỉ định hay đổi giờ thì làm trên lượt đang có ở danh sách Lễ tân.</p>
          </div>
        )}
      </Modal>

      {/* Hộp thoại xác nhận huỷ thay đổi */}
      <ConfirmDiscardModal
        open={discardTarget !== null}
        onCancel={() => setDiscardTarget(null)}
        onConfirm={() => {
          const target = discardTarget
          setDiscardTarget(null)
          if (target === 'back') onCancel()
          else if (target) {
            setNavigationGuard(null)
            target.proceed()
          }
        }}
      />
    </div>
  )
}
