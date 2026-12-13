import { SERVICES } from './catalog.js'
import { convertOld } from './addressCatalog.js'
import { doctorsForService } from './doctorAssign.js'
import { INITIAL_COMBOS } from './paraclinicalCatalog.js'
import { INITIAL_PRESCRIPTION_TEMPLATES, allergyConflict, drugById, item as rxItem } from './drugCatalog.js'
import { ICD10 } from './icd10.js'
import { enrichVisits, INTERNAL_CLS_SEED, SEED_STAFF, seedSchedules } from './seedExtras.js'
import {
  clsOnlyVisits,
  clsOrdersFor,
  enrichExams,
  enrichPatients,
  EXTRA_COMBOS,
  EXTRA_INTERNAL_CLS,
  EXTRA_STAFF,
  invoiceFor,
  linkPrescriptions,
  richOrg,
  richSchedules,
  savedEmrs,
  settleFutureBookings,
  SEED_RESULT_TEMPLATES,
  seedEmrLogs,
  seedClinicProfile,
  seedReportDownloads,
} from './seedRich.js'
import { defaultSystem } from './systemDefaults.js'
import { addDays, addMinutesToTime, pad, toISODate, todayISO } from '../lib/date.js'
import type {
  OldAddress,
  ClinicState,
  ExamRecord,
  GuardianRelation,
  Patient,
  PaymentMethod,
  PaymentRecord,
  PaymentStatus,
  PrescriptionTemplate,
  ReceptionColumnKey,
  ReceptionViewState,
  Visit,
  VisitCategory,
  VisitSource,
  VisitStatus,
  VitalSigns,
} from './types.js'

/** v3: thêm danh mục CLS nội bộ, lịch làm việc, cấu hình hệ thống, phiếu thu có dòng (xem migrations.ts) */
export const STATE_VERSION = 6

export const DEFAULT_COLUMNS: ReceptionColumnKey[] = [
  'stt',
  'fullName',
  'dob',
  'gender',
  'phone',
  'visitDate',
  'visitTime',
  'fee',
  'payment',
  'note',
  'patientType',
]

export function defaultReceptionView(): ReceptionViewState {
  const today = todayISO()
  return {
    searchInput: '',
    filters: {
      search: '',
      dateFrom: today,
      dateTo: today,
      status: 'all',
      payment: 'all',
      category: 'all',
      source: 'all',
      doctorId: 'all',
      roomId: 'all',
      patientType: 'all',
    },
    visibleColumns: DEFAULT_COLUMNS,
    sort: null,
    page: 1,
    pageSize: 20,
  }
}

/* ------------------------------------------------------------------ */
/* Dữ liệu mẫu có tính quyết định (cùng kết quả mỗi lần tạo)           */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const CHILDREN: { name: string; gender: 'male' | 'female' }[] = [
  { name: 'Nguyễn Minh Khang', gender: 'male' },
  { name: 'Trần Ngọc Hân', gender: 'female' },
  { name: 'Lê Hoàng Phúc', gender: 'male' },
  { name: 'Phạm Thảo Vy', gender: 'female' },
  { name: 'Võ Nhật Minh', gender: 'male' },
  { name: 'Hoàng Minh Châu', gender: 'female' },
  { name: 'Đặng Quốc Huy', gender: 'male' },
  { name: 'Bùi Tường Vi', gender: 'female' },
  { name: 'Hồ Thiên Ân', gender: 'male' },
  { name: 'Ngô Phương Anh', gender: 'female' },
  { name: 'Dương Khôi Nguyên', gender: 'male' },
  { name: 'Đặng An Nhiên', gender: 'female' },
  { name: 'Phan Anh Khoa', gender: 'male' },
  { name: 'Huỳnh Kim Ngân', gender: 'female' },
  { name: 'Huỳnh Tấn Phát', gender: 'male' },
  { name: 'Đỗ Bảo Trâm', gender: 'female' },
  { name: 'Đỗ Minh Quân', gender: 'male' },
  { name: 'Vũ Hà My', gender: 'female' },
  { name: 'Vũ Hải Đăng', gender: 'male' },
  { name: 'Lý Thanh Trúc', gender: 'female' },
  { name: 'Lý Gia Huy', gender: 'male' },
  { name: 'Tô Diệp Chi', gender: 'female' },
  { name: 'Trương Đăng Khoa', gender: 'male' },
  { name: 'Lâm Uyên Nhi', gender: 'female' },
  { name: 'Mai Phúc Lâm', gender: 'male' },
  { name: 'Trần Bảo Ngọc', gender: 'female' },
  { name: 'Châu Minh Trí', gender: 'male' },
  { name: 'Lê Khánh Linh', gender: 'female' },
  { name: 'Ngô Bảo Long', gender: 'male' },
  { name: 'Võ Gia Hân', gender: 'female' },
  { name: 'Bùi Tuấn Kiệt', gender: 'male' },
  { name: 'Hồ Ngọc Diệp', gender: 'female' },
  { name: 'Trần Gia Bảo', gender: 'male' },
  { name: 'Dương Tuệ Nhi', gender: 'female' },
  { name: 'Phạm Đức Anh', gender: 'male' },
  { name: 'Phan Mai Anh', gender: 'female' },
  { name: 'Nguyễn Hoàng Nam', gender: 'male' },
  { name: 'Nguyễn Ngọc Bích', gender: 'female' },
  { name: 'Lê Minh Đức', gender: 'male' },
  { name: 'Đinh Khả Hân', gender: 'female' },
]

/**
 * Bé khám trong 2 tháng lịch sử (khách cũ, không có lượt gần đây): ghép họ / tên đệm / tên theo bộ sinh số cố định.
 * Có nhóm này để mỗi bé chỉ khám vài lần trong 2 tháng như phòng khám thật (trước đây 41 bé chia nhau ~650 lượt).
 */
const HISTORY_PATIENTS = 180
const FAMILY_NAMES = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Hồ', 'Ngô', 'Dương', 'Lý', 'Trương', 'Đinh', 'Lâm', 'Mai', 'Cao', 'Tạ', 'Lưu', 'Hà']
const MIDDLE_NAMES = {
  male: ['Minh', 'Gia', 'Quốc', 'Đức', 'Hoàng', 'Anh', 'Bảo', 'Nhật', 'Tuấn', 'Thành', 'Hữu', 'Khánh'],
  female: ['Ngọc', 'Bảo', 'Gia', 'Khánh', 'Minh', 'Thanh', 'Thảo', 'Phương', 'Mỹ', 'Hoài', 'Diệu', 'Tuệ'],
}
const GIVEN_NAMES = {
  male: ['An', 'Bách', 'Duy', 'Dũng', 'Hiếu', 'Hưng', 'Khải', 'Khôi', 'Kiên', 'Long', 'Luân', 'Nam', 'Nghĩa', 'Phong', 'Quang', 'Sơn', 'Tài', 'Thịnh', 'Tín', 'Toàn', 'Trung', 'Tùng', 'Vinh', 'Việt'],
  female: ['An', 'Anh', 'Châu', 'Chi', 'Dung', 'Giang', 'Hà', 'Hạnh', 'Hương', 'Khuê', 'Lam', 'Linh', 'Mai', 'My', 'Nga', 'Ngân', 'Nhi', 'Như', 'Quyên', 'Quỳnh', 'Thư', 'Trang', 'Uyên', 'Yến'],
}
/** Hai lượt lịch sử của cùng một bé cách nhau ít nhất bấy nhiêu ngày */
const HISTORY_MIN_GAP_DAYS = 21

const MOTHER_NAMES = [
  'Nguyễn Thị Thu Hà', 'Trần Thị Mỹ Linh', 'Lê Thị Ngọc Trâm', 'Phạm Thị Hồng Nhung', 'Võ Thị Kim Oanh',
  'Huỳnh Thị Thanh Thảo', 'Đỗ Thị Lan Anh', 'Bùi Thị Phương', 'Đặng Thị Bích Ngọc', 'Hồ Thị Minh Tâm',
]
const FATHER_NAMES = [
  'Nguyễn Văn Hùng', 'Trần Quốc Bảo', 'Lê Văn Thành', 'Phạm Minh Tuấn', 'Võ Đức Trung', 'Huỳnh Văn Lộc',
]
const GRAND_NAMES = ['Nguyễn Thị Lựu', 'Trần Văn Sáu', 'Lê Thị Hai']

/**
 * Địa chỉ mẫu: phần lớn ghi theo đơn vị hành chính cũ (như CCCD cấp trước 01/7/2025) để demo đổi sang địa chỉ mới.
 * Phường 14, Quận 10 bị chia cho hai phường mới (Diên Hồng, Hòa Hưng): ca chọn phường.
 */
const HCM = 'TP. Hồ Chí Minh'
const ADDRESSES: { street: string; old?: OldAddress; ward?: string }[] = [
  { street: '12 Nguyễn Trãi', old: { province: HCM, district: 'Quận 1', ward: 'Phường Bến Thành' } },
  { street: '88/5 Lê Văn Sỹ', old: { province: HCM, district: 'Quận 3', ward: 'Phường 14' } },
  { street: '27 Đường số 8, Khu phố 2', ward: 'Phường Bình Trị Đông' },
  { street: '19 Trần Hưng Đạo', old: { province: HCM, district: 'Quận 5', ward: 'Phường 11' } },
  { street: '402 Nguyễn Thị Minh Khai', old: { province: HCM, district: 'Quận 3', ward: 'Phường 5' } },
  { street: '57 Lý Thường Kiệt', old: { province: HCM, district: 'Quận 10', ward: 'Phường 14' } },
  { street: '130/12 Âu Cơ', old: { province: HCM, district: 'Quận Tân Bình', ward: 'Phường 9' } },
  { street: '76 Phan Văn Trị', old: { province: HCM, district: 'Quận Gò Vấp', ward: 'Phường 10' } },
  { street: '21 Đường số 7', old: { province: HCM, district: 'Quận Bình Tân', ward: 'Phường Bình Trị Đông B' } },
  { street: 'Chung cư Sunrise City', old: { province: HCM, district: 'Quận 7', ward: 'Phường Tân Hưng' } },
  { street: '15 Võ Văn Ngân', old: { province: HCM, district: 'TP. Thủ Đức', ward: 'Phường Linh Chiểu' } },
  { street: '302 Kinh Dương Vương', old: { province: HCM, district: 'Quận Bình Tân', ward: 'Phường An Lạc' } },
  { street: '9 Hùng Vương', old: { province: 'Tỉnh Đồng Nai', district: 'TP. Biên Hòa', ward: 'Phường Trảng Dài' } },
  { street: '44 Đại lộ Bình Dương', old: { province: 'Tỉnh Bình Dương', district: 'TP. Thủ Dầu Một', ward: 'Phường Phú Cường' } },
  { street: '118 Nguyễn Văn Linh', old: { province: HCM, district: 'Quận 7', ward: 'Phường Tân Phong' } },
]

/** Địa chỉ mẫu → tỉnh / phường mới (phường bị chia: lấy gợi ý chính), địa chỉ cũ giữ kèm */
function seedAddress(a: (typeof ADDRESSES)[number]) {
  const c = a.old ? convertOld(a.old) : null
  const province = c?.province ?? HCM
  const ward = c ? (c.wards[0] ?? '') : (a.ward ?? '')
  return {
    address: [a.street, ward, province].filter(Boolean).join(', '),
    province,
    ward,
    streetAddress: a.street,
    oldAddress: a.old,
  }
}

const PHONE_PREFIXES = ['090', '091', '093', '097', '098', '086', '035', '038', '070', '079', '081', '089']

const ALLERGIES = ['', '', '', '', '', 'Amoxicillin', 'Hải sản', 'Đạm sữa bò', 'Paracetamol (nổi mề đay)', 'Ibuprofen']

/** Dị ứng đã bốc ngẫu nhiên, trước khi lọc (ghi chú lượt khám vẫn hỏi theo giá trị này ⇒ chuỗi số ngẫu nhiên giữ nguyên) */
const drawnAllergy = new Map<string, string>()
/**
 * Bốc trên danh sách trúng ~1/2 số bé — quá nhiều so với thực tế. Chỉ giữ ~3/10 số bé trúng (theo mã hồ sơ, không gọi thêm
 * bộ sinh số) ⇒ ~15% hồ sơ có dị ứng, gần phòng khám nhi thật; mã / trạng thái lượt khám không đổi.
 */
function keepAllergy(id: string, drawn: string) {
  drawnAllergy.set(id, drawn)
  let h = 2166136261
  for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return drawn && (h >>> 0) % 10 < 3 ? drawn : ''
}

const REASONS_BY_SERVICE: Record<string, string[]> = {
  s1: ['Sốt cao 2 ngày, quấy khóc', 'Tiêu chảy 3 lần/ngày', 'Nôn ói sau ăn', 'Phát ban đỏ toàn thân', 'Đau bụng quanh rốn', 'Sổ mũi, nghẹt mũi về đêm', 'Đau tai trái, sốt nhẹ'],
  s2: ['Sốt kéo dài 5 ngày chưa rõ nguyên nhân', 'Co giật do sốt (tiền sử)', 'Nổi hạch cổ, sốt về chiều'],
  s3: ['Tái khám viêm phổi', 'Tái khám viêm tai giữa', 'Tái khám sau điều trị tiêu chảy', 'Tái khám hen phế quản'],
  s4: ['Ho khan kéo dài 1 tuần', 'Khò khè, thở nhanh', 'Ho đờm, sốt nhẹ', 'Viêm họng, ho về đêm'],
  s5: ['Biếng ăn, chậm tăng cân', 'Khám dinh dưỡng định kỳ', 'Tư vấn ăn dặm 6 tháng', 'Thừa cân, tư vấn chế độ ăn'],
  s6: ['Sốt cao về đêm', 'Nôn nhiều, mệt lả', 'Ho nhiều, khó ngủ'],
  s7: ['Tư vấn tiêm 6 trong 1', 'Tư vấn tiêm phế cầu', 'Tư vấn tiêm cúm mùa', 'Tư vấn tiêm sởi - quai bị - rubella'],
}

/** Ghi chú phải hợp với người bệnh: "trẻ dưới 6 tháng" chỉ cho bé dưới 6 tháng, "Dị ứng X" chỉ khi hồ sơ có dị ứng đó.
 * Đổi sau khi đã bốc ngẫu nhiên nên chuỗi số ngẫu nhiên (và mọi dữ liệu khác) giữ nguyên. */
function fitNote(note: string, patient: { id: string; dob: string; allergies?: string }, date: string) {
  if (note === 'Ưu tiên – trẻ dưới 6 tháng' && daysBetween(patient.dob, date) >= 183) return 'Mẹ đi cùng'
  if (note.startsWith('Dị ứng ') && !(patient.allergies && note === `Dị ứng ${patient.allergies}`)) {
    // Phần lớn lượt khám không có ghi chú; chọn theo mã hồ sơ + ngày (không gọi bộ sinh số)
    let h = 2166136261
    for (const c of `${patient.id}${date}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
    return ['', '', '', '', 'Bé sợ tiêm, cần dỗ', 'Mang theo kết quả XN cũ', 'Đã gọi xác nhận lịch'][(h >>> 0) % 7]
  }
  return note
}

/** Lý do khám phải hợp tuổi (đổi sau khi bốc ngẫu nhiên ⇒ chuỗi số ngẫu nhiên giữ nguyên) */
function fitReason(reason: string, dob: string, date: string) {
  const days = daysBetween(dob, date)
  if (reason === 'Tư vấn ăn dặm 6 tháng' && (days < 120 || days > 365)) return 'Khám dinh dưỡng định kỳ'
  // 6 trong 1: mũi cơ bản 2–4 tháng, nhắc lại 16–18 tháng
  if (reason === 'Tư vấn tiêm 6 trong 1' && days > 2 * 365) return 'Tư vấn tiêm cúm mùa'
  if (reason === 'Tư vấn tiêm sởi - quai bị - rubella' && days < 270) return 'Tư vấn tiêm phế cầu'
  if (reason === 'Thừa cân, tư vấn chế độ ăn' && days < 2 * 365) return 'Khám dinh dưỡng định kỳ'
  return reason
}

const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)

const NOTES = [
  '', '', '', '', '', '', '',
  'Mẹ đi cùng',
  'Ưu tiên – trẻ dưới 6 tháng',
  'Đã gọi xác nhận lịch',
  'Dị ứng Amoxicillin',
  'Cần xuất hoá đơn công ty',
  'Bé sợ tiêm, cần dỗ',
  'Mang theo kết quả XN cũ',
  'Chuyển tuyến từ TYT phường',
]

function makePhone(rand: () => number) {
  const prefix = PHONE_PREFIXES[Math.floor(rand() * PHONE_PREFIXES.length)]
  let rest = ''
  for (let i = 0; i < 7; i++) rest += Math.floor(rand() * 10)
  return prefix + rest
}

function pick<T>(rand: () => number, list: T[]) {
  return list[Math.floor(rand() * list.length)]
}

function isoAt(date: string, time: string, plusMinutes = 0) {
  const [h, m] = time.split(':').map(Number)
  const d = new Date(`${date}T00:00:00`)
  d.setHours(h, m + plusMinutes, 0, 0)
  return d.toISOString()
}

export function formatVisitCode(date: string, seq: number) {
  return `YMD${date.replace(/-/g, '')}${String(seq).padStart(8, '0')}`
}

/** Bệnh án mẫu cho lượt đã khám (dùng bộ sinh số riêng để không đổi dữ liệu lượt khám) */
type SeedPlan = { codes: string[]; tplId?: string; history: string }
const FEVER: SeedPlan = { codes: ['J00'], tplId: 'tpl_fever', history: 'Sốt 1–2 ngày, sổ mũi, ho ít.' }
const PHARYNGITIS: SeedPlan = { codes: ['J02.9'], tplId: 'tpl_pharyngitis', history: 'Sốt, đau họng, nuốt vướng 2 ngày.' }
const DIARRHEA: SeedPlan = { codes: ['A09.0'], tplId: 'tpl_diarrhea', history: 'Đi ngoài phân lỏng 4–5 lần/ngày, không máu.' }
const HFMD: SeedPlan = { codes: ['B08.4'], tplId: 'tpl_fever', history: 'Sốt, nổi bóng nước ở lòng bàn tay, bàn chân, loét miệng.' }
const BRONCHITIS: SeedPlan = { codes: ['J20.9'], tplId: 'tpl_cough', history: 'Ho đờm 4 ngày, sốt nhẹ, không khó thở.' }
const BRONCHIOLITIS: SeedPlan = { codes: ['J21.9'], tplId: 'tpl_cough', history: 'Ho, khò khè 3 ngày, bú kém hơn.' }
const ASTHMA: SeedPlan = { codes: ['J45.9'], history: 'Khò khè tái phát khi thay đổi thời tiết.' }
const FLU: SeedPlan = { codes: ['J10.1'], tplId: 'tpl_fever', history: 'Sốt cao đột ngột 39°C, đau mỏi người, sổ mũi; trong lớp có nhiều bạn bị cúm.' }
/** Sốt xuất huyết: không dùng đơn mẫu (đơn mẫu có thể đổi sang Ibuprofen khi dị ứng paracetamol) */
const DENGUE: SeedPlan = { codes: ['A97.0'], history: 'Sốt cao liên tục 4 ngày, đau đầu, mỏi người; khu nhà có người mắc sốt xuất huyết.' }
/**
 * Chẩn đoán mẫu theo lý do khám (trước đây bốc ngẫu nhiên ⇒ "Tái khám viêm phổi" ra "Cảm thường").
 * Danh sách hàm theo tuổi (ngày): viêm tiểu phế quản chỉ dưới 2 tuổi.
 */
const PLANS_BY_REASON: Record<string, (days: number) => SeedPlan[]> = {
  'Sốt cao 2 ngày, quấy khóc': () => [FEVER, PHARYNGITIS, HFMD, FLU],
  'Tiêu chảy 3 lần/ngày': () => [DIARRHEA],
  'Nôn ói sau ăn': () => [{ codes: ['A08.4'], history: 'Nôn 3–4 lần sau ăn từ tối qua, đi ngoài phân hơi lỏng, không sốt.' }],
  'Phát ban đỏ toàn thân': () => [
    { codes: ['L50.9'], history: 'Nổi mẩn đỏ từng mảng toàn thân, ngứa, xuất hiện sau ăn.' },
    { codes: ['B09'], tplId: 'tpl_fever', history: 'Sốt 2 ngày, hết sốt thì nổi ban đỏ toàn thân, không ngứa.' },
  ],
  'Đau bụng quanh rốn': () => [
    { codes: ['K59.0'], history: 'Đau bụng quanh rốn từng cơn, 3 ngày chưa đi ngoài.' },
    { codes: ['R10.4'], history: 'Đau bụng quanh rốn từng cơn, ăn uống, đi ngoài bình thường.' },
  ],
  'Sổ mũi, nghẹt mũi về đêm': () => [{ codes: ['J00'], tplId: 'tpl_cough', history: 'Sổ mũi, nghẹt mũi về đêm 3 ngày, không sốt.' }],
  'Đau tai trái, sốt nhẹ': () => [{ codes: ['H66.9'], history: 'Đau tai trái 2 ngày, sốt nhẹ 38°C, quấy khóc về đêm.' }],
  'Sốt kéo dài 5 ngày chưa rõ nguyên nhân': () => [
    { codes: ['B34.9'], tplId: 'tpl_fever', history: 'Sốt 5 ngày, không ho, không tiêu chảy, chưa rõ ổ nhiễm.' },
    { codes: ['R50.9'], tplId: 'tpl_fever', history: 'Sốt 5 ngày từng cơn, ăn kém, chưa rõ nguyên nhân.' },
    DENGUE,
  ],
  'Co giật do sốt (tiền sử)': () => [{ codes: ['R56.0', 'J00'], tplId: 'tpl_fever', history: 'Tiền sử co giật khi sốt cao; lần này sốt 38,8°C, chưa co giật.' }],
  'Nổi hạch cổ, sốt về chiều': () => [{ codes: ['B34.9'], tplId: 'tpl_fever', history: 'Nổi hạch cổ hai bên, sốt nhẹ về chiều 3 ngày.' }],
  'Tái khám viêm phổi': () => [{ codes: ['J18.9'], history: 'Tái khám sau 7 ngày điều trị viêm phổi: hết sốt, còn ho ít, ăn uống tốt hơn.' }],
  'Tái khám viêm tai giữa': () => [{ codes: ['H66.9'], history: 'Tái khám viêm tai giữa: hết đau tai, không sốt.' }],
  'Tái khám sau điều trị tiêu chảy': () => [{ codes: ['A09.0'], history: 'Tái khám sau tiêu chảy: đi ngoài 1–2 lần/ngày, phân đã thành khuôn.' }],
  'Tái khám hen phế quản': () => [{ codes: ['J45.9'], history: 'Tái khám hen phế quản: ít khò khè, ngủ được, không lên cơn.' }],
  'Ho khan kéo dài 1 tuần': () => [{ codes: ['J20.9'], tplId: 'tpl_cough', history: 'Ho khan 7 ngày, không sốt, không khó thở.' }],
  'Khò khè, thở nhanh': (days) => (days < 2 * 365 ? [BRONCHIOLITIS] : [ASTHMA]),
  'Ho đờm, sốt nhẹ': () => [BRONCHITIS],
  'Viêm họng, ho về đêm': () => [PHARYNGITIS],
  'Biếng ăn, chậm tăng cân': () => [
    { codes: ['E44.0'], history: 'Biếng ăn, chậm tăng cân 2 tháng gần đây.' },
    { codes: ['D50.9'], history: 'Biếng ăn, da xanh, chậm tăng cân 2 tháng gần đây.' },
  ],
  'Khám dinh dưỡng định kỳ': () => [{ codes: ['Z71.3'], history: 'Khám dinh dưỡng định kỳ, ăn uống bình thường.' }],
  'Tư vấn ăn dặm 6 tháng': () => [{ codes: ['Z71.3'], history: 'Bé sắp tròn 6 tháng, mẹ cần tư vấn ăn dặm.' }],
  'Thừa cân, tư vấn chế độ ăn': () => [{ codes: ['E66.9', 'Z71.3'], history: 'Tăng cân nhanh 6 tháng nay, ăn nhiều đồ ngọt, ít vận động.' }],
  'Sốt cao về đêm': () => [FEVER, PHARYNGITIS, FLU, DENGUE],
  'Nôn nhiều, mệt lả': () => [{ codes: ['A08.4'], tplId: 'tpl_diarrhea', history: 'Nôn nhiều lần từ chiều, đi ngoài phân lỏng, mệt.' }],
  'Ho nhiều, khó ngủ': () => [BRONCHITIS],
}

function makeSeedExam(seq: number, serviceId: string, date: string, allergies = '', reason = '', dob = ''): ExamRecord {
  const rand = mulberry32(seq * 7919 + 17)
  const icd = (code: string) => ICD10.find((d) => d.code === code)!
  const tpl = (id: string) => INITIAL_PRESCRIPTION_TEMPLATES.find((t) => t.id === id)!
  let plan: SeedPlan
  const byReason = PLANS_BY_REASON[reason]?.(dob ? daysBetween(dob, date) : 0)
  if (serviceId === 's7') plan = { codes: ['Z27.8'], history: 'Đến tiêm chủng theo lịch, không sốt, ăn bú tốt.' }
  else if (byReason) plan = pick(rand, byReason)
  else if (serviceId === 's5') plan = { codes: [pick(rand, ['E44.0', 'Z71.3', 'D50.9'])], history: 'Biếng ăn, chậm tăng cân 2 tháng gần đây.' }
  else if (serviceId === 's4') plan = pick(rand, [
    { codes: ['J20.9'], tplId: 'tpl_cough', history: 'Ho đờm 4 ngày, sốt nhẹ, không khó thở.' },
    { codes: ['J21.9'], tplId: 'tpl_cough', history: 'Ho, khò khè 3 ngày, bú kém hơn.' },
    { codes: ['J45.9'], history: 'Khò khè tái phát khi thay đổi thời tiết.' },
  ])
  else plan = pick(rand, [
    { codes: ['J00'], tplId: 'tpl_fever', history: 'Sốt 1–2 ngày, sổ mũi, ho ít.' },
    { codes: ['J02.9'], tplId: 'tpl_pharyngitis', history: 'Sốt, đau họng, nuốt vướng 2 ngày.' },
    { codes: ['A09.0'], tplId: 'tpl_diarrhea', history: 'Đi ngoài phân lỏng 4–5 lần/ngày, không máu.' },
    { codes: ['B08.4'], tplId: 'tpl_fever', history: 'Sốt, nổi bóng nước ở lòng bàn tay, bàn chân, loét miệng.' },
    { codes: ['L20.9'], history: 'Ngứa, nổi mẩn đỏ vùng má và khuỷu tay tái đi tái lại.' },
  ])
  const t = plan.tplId ? tpl(plan.tplId) : undefined
  // Đơn mẫu viết cho trẻ 10–15 kg: đổi hàm lượng / số gói theo tuổi (paracetamol ~10–15 mg/kg/lần, amoxicillin ~50 mg/kg/ngày)
  const ageDays = dob ? daysBetween(dob, date) : 2 * 365
  const paraId = ageDays < 365 ? 'dr01' : ageDays < 3 * 365 ? 'dr02' : ageDays < 9 * 365 ? 'dr03' : 'dr04'
  const amoxPerDose = ageDays < 4 * 365 ? 1 : ageDays < 8 * 365 ? 2 : 3
  const byAge = (it: PrescriptionTemplate['items'][number]) => {
    const dose: [number, number, number, number] = [it.morning, it.noon, it.afternoon, it.evening]
    if (it.drugId === 'dr02' && paraId !== 'dr02') return rxItem(paraId, it.days, dose, it.usage)
    if (it.drugId === 'dr06' && amoxPerDose > 1) return rxItem('dr06', it.days, dose.map((n) => n * amoxPerDose) as typeof dose, it.usage)
    return it
  }
  // Không kê thuốc bé đã dị ứng: dị ứng Amoxicillin (nhóm penicillin) đổi sang Azithromycin, thuốc khác thì bỏ
  const azi = drugById('dr09')!
  const prescription = (t?.items ?? []).map(byAge).flatMap((it) => {
    if (!allergyConflict(it, allergies)) return [it]
    if (/amoxicillin/i.test(it.activeIngredient ?? '') && !allergyConflict(azi, allergies))
      return [{ ...it, drugId: azi.id, name: azi.name, activeIngredient: azi.activeIngredient, strength: azi.strength, days: 3, doseUnit: 'ml', morning: 2.5, noon: 0, afternoon: 0, evening: 0, quantity: 8, quantityUnit: 'ml', usage: 'Uống 1 lần/ngày, xa bữa ăn, đủ 3 ngày' }]
    return []
  })
  const followUp = rand() < 0.55
  const followUpDays = pick(rand, [3, 5, 7])
  return {
    medicalHistory: plan.history,
    allergy: !!allergies,
    allergyNote: allergies,
    otherRisk: false,
    otherRiskNote: '',
    labNote: '',
    diagnoses: plan.codes.map(icd),
    prescription: prescription.map((it, i) => ({ ...it, id: `rx${seq}_${i}` })),
    advice: t?.advice ?? '',
    followUpEnabled: followUp,
    followUpDays,
    followUpDate: followUp ? addDays(date, followUpDays) : '',
    notes: [],
  }
}

/**
 * Sinh hiệu mẫu hợp tuổi (bộ sinh số riêng theo lượt ⇒ không đổi phần còn lại của dữ liệu mẫu).
 * Chiều cao / cân nặng xấp xỉ trung vị theo tuổi, có dao động nhỏ.
 */
function seedVitals(seq: number, dob: string, date: string): VitalSigns {
  const rand = mulberry32(seq * 104729 + 31)
  const months = Math.max(0, (new Date(`${date}T00:00:00`).getTime() - new Date(`${dob}T00:00:00`).getTime()) / (30.44 * 86_400_000))
  const years = months / 12
  const jitter = (n: number, pct: number) => n * (1 + (rand() * 2 - 1) * pct)
  const height = jitter(months < 12 ? 50 + months * 2.1 : months < 24 ? 75 + (months - 12) * 1 : 87 + (years - 2) * 6.3, 0.04)
  const weight = jitter(months < 12 ? 3.3 + months * 0.55 : years < 10 ? 2 * years + 8 : 3 * years, 0.08)
  const fever = rand() < 0.35
  const temp = fever ? 37.8 + rand() * 1.2 : 36.6 + rand() * 0.6
  const pulse = Math.round(jitter(months < 12 ? 130 : years < 5 ? 110 : years < 10 ? 95 : 85, 0.08) + (fever ? 10 : 0))
  const rr = Math.round(jitter(months < 12 ? 40 : years < 5 ? 30 : years < 10 ? 22 : 18, 0.1))
  const h = Math.round(height)
  const w = Math.round(weight * 10) / 10
  return {
    heightCm: String(h),
    weightKg: String(w),
    temperatureC: temp.toFixed(1),
    pulse: String(pulse),
    respiratoryRate: String(rr),
    spo2: String(97 + Math.floor(rand() * 3)),
    bmi: (w / (h / 100) ** 2).toFixed(1),
  }
}

/**
 * Tuỳ chọn cho máy chủ nạp nhiều ngày (app 1.0 gọi không tham số, dữ liệu giữ nguyên như cũ):
 * - `today`: ngày làm mốc thay cho hôm nay
 * - `visitSeed`: bộ sinh số riêng cho phần lượt khám (người bệnh vẫn như cũ) ⇒ mỗi ngày một bộ lượt khám khác nhau
 * - `seqOffset`: cộng vào số thứ tự nội bộ ⇒ id lượt khám / phiếu thu / đơn thuốc không trùng giữa các lần tạo
 */
export interface SeedOptions {
  today?: string
  visitSeed?: number
  seqOffset?: number
  /** Số ngày lịch sử trước 7 ngày gần đây (mặc định HISTORY_DAYS khi gọi không có visitSeed, 0 khi máy chủ sinh từng ngày) */
  historyDays?: number
}

const normalizeName = (s: string) => s.normalize('NFC').toLowerCase()

/** Nhóm bé chỉ có lượt trong 2 tháng lịch sử (bộ sinh số riêng ⇒ không đổi 41 hồ sơ cũ); tên không trùng hồ sơ đã có */
function historyPatients(today: string, taken: Set<string>): Patient[] {
  const r = mulberry32(20261205)
  const list: Patient[] = []
  for (let i = 0; list.length < HISTORY_PATIENTS && i < HISTORY_PATIENTS * 20; i++) {
    const gender: 'male' | 'female' = r() < 0.5 ? 'male' : 'female'
    const fullName = `${pick(r, FAMILY_NAMES)} ${pick(r, MIDDLE_NAMES[gender])} ${pick(r, GIVEN_NAMES[gender])}`
    if (taken.has(normalizeName(fullName))) continue
    taken.add(normalizeName(fullName))
    const n = list.length
    // 4 tháng → 14 tuổi; hồ sơ tạo từ 75 ngày trước trở về trước (trước ngày lịch sử đầu tiên), sau ngày sinh
    const ageDays = Math.floor(120 + r() * 365 * 14)
    const createdAgo = 75 + Math.floor(r() * Math.max(1, Math.min(700, ageDays - 90)))
    const relation: GuardianRelation = r() < 0.62 ? 'mother' : r() < 0.8 ? 'father' : 'grandparent'
    const guardianName = relation === 'mother' ? pick(r, MOTHER_NAMES) : relation === 'father' ? pick(r, FATHER_NAMES) : pick(r, GRAND_NAMES)
    const addr = seedAddress(pick(r, ADDRESSES))
    list.push({
      id: `ph${n + 1}`,
      code: `BN${String(1241 + n).padStart(6, '0')}`,
      fullName,
      dob: addDays(today, -ageDays),
      gender,
      phone: makePhone(r),
      address: addr.address,
      ethnicity: 'Kinh',
      nationality: 'Việt Nam',
      occupation: ageDays < 365 * 6 ? 'Trẻ em (còn nhỏ)' : 'Học sinh',
      province: addr.province,
      ward: addr.ward,
      streetAddress: addr.streetAddress,
      oldAddress: addr.oldAddress,
      relative: {
        fullName: guardianName,
        phone: makePhone(r),
        dob: addDays(today, -Math.floor(365 * (26 + r() * 14))),
        gender: relation === 'mother' ? 'female' : 'male',
        relation,
        address: addr.address,
      },
      guardianName,
      guardianRelation: relation,
      insuranceNumber: r() < 0.45 ? `TE179${String(Math.floor(r() * 1e10)).padStart(10, '0')}` : '',
      allergies: keepAllergy(`ph${n + 1}`, pick(r, ALLERGIES)),
      createdAt: isoAt(addDays(today, -createdAgo), '08:00'),
    })
  }
  return list
}

/** Lịch sử mẫu: thêm ~2 tháng trước 7 ngày gần đây để báo cáo theo tháng có số liệu */
export const HISTORY_DAYS = 60

export function createSeedState(opts: SeedOptions = {}): ClinicState {
  let rand = mulberry32(20261113)
  const today = opts.today ?? todayISO()

  /* ---------- Người bệnh ---------- */
  const patients: Patient[] = CHILDREN.map((child, i) => {
    // tuổi từ ~2 tháng đến ~14 tuổi
    const ageDays = Math.floor(60 + rand() * 365 * 14)
    const relation: GuardianRelation = rand() < 0.62 ? 'mother' : rand() < 0.8 ? 'father' : 'grandparent'
    const guardianName =
      relation === 'mother' ? pick(rand, MOTHER_NAMES) : relation === 'father' ? pick(rand, FATHER_NAMES) : pick(rand, GRAND_NAMES)
    const preExisting = i % 2 === 0
    const addr = seedAddress(pick(rand, ADDRESSES))
    const guardianPhone = makePhone(rand)
    return {
      id: `p${i + 1}`,
      code: `BN${String(1201 + i).padStart(6, '0')}`,
      fullName: child.name,
      dob: addDays(today, -ageDays),
      gender: child.gender,
      phone: makePhone(rand),
      address: addr.address,
      ethnicity: 'Kinh',
      nationality: 'Việt Nam',
      occupation: ageDays < 365 * 6 ? 'Trẻ em (còn nhỏ)' : 'Học sinh',
      province: addr.province,
      ward: addr.ward,
      streetAddress: addr.streetAddress,
      oldAddress: addr.oldAddress,
      relative: {
        fullName: guardianName,
        phone: guardianPhone,
        dob: addDays(today, -Math.floor(365 * (26 + rand() * 14))),
        gender: relation === 'mother' ? 'female' : 'male',
        relation,
        address: addr.address,
      },
      guardianName,
      guardianRelation: relation,
      insuranceNumber: rand() < 0.45 ? `TE1${79}${String(Math.floor(rand() * 1e10)).padStart(10, '0')}` : '',
      allergies: keepAllergy(`p${i + 1}`, pick(rand, ALLERGIES)),
      createdAt: isoAt(addDays(today, preExisting ? -Math.floor(40 + rand() * 500) : -7), '08:00'),
    }
  })

  // Thêm hồ sơ mẫu khớp ảnh spotlight "Thêm bệnh cũ"
  patients.unshift({
    id: 'p_loc',
    code: 'BN001200',
    fullName: 'Hoàng Minh Lộc',
    dob: '2000-10-23',
    gender: 'male',
    phone: '0354444444',
    address: 'Xã Châu Phú, Tỉnh An Giang',
    province: 'Tỉnh An Giang',
    ward: 'Xã Châu Phú',
    streetAddress: '',
    ethnicity: 'Kinh',
    nationality: 'Việt Nam',
    occupation: 'Nhân viên văn phòng',
    createdAt: isoAt(addDays(today, -90), '09:00'),
  })

  /* ---------- Lượt khám: 7 ngày trước -> 2 ngày tới ---------- */
  const visits: Visit[] = []
  const seenPatients = new Set<string>(patients.filter((_, i) => i % 2 === 0).map((p) => p.id))
  let visitSeq = 1 + (opts.seqOffset ?? 0)
  if (opts.visitSeed !== undefined) rand = mulberry32(opts.visitSeed)

  /** Sinh lượt khám của một ngày. `pool`: người bệnh được chọn; `history`: ngày cũ (mọi lượt là bệnh cũ) */
  const genDay = (offset: number, pool: Patient[], history = false) => {
    const date = addDays(today, offset)
    const count = offset === 0 ? 18 : offset > 0 ? 5 + Math.floor(rand() * 3) : 7 + Math.floor(rand() * 5)

    // khung giờ 07:30 -> 17:00, cách nhau ngẫu nhiên
    const times: string[] = []
    let minutes = 7 * 60 + 30
    for (let i = 0; i < count; i++) {
      times.push(`${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`)
      minutes += 15 + Math.floor(rand() * 4) * 10
      if (minutes >= 11 * 60 + 30 && minutes < 13 * 60 + 30) minutes = 13 * 60 + 30
    }

    const used = new Set<string>()
    for (let i = 0; i < Math.min(count, pool.length); i++) {
      let patient = pick(rand, pool)
      while (used.has(patient.id)) patient = pick(rand, pool)
      used.add(patient.id)

      const time = times[i]
      const r = rand()
      const category: VisitCategory = offset > 0 ? 'booked' : r < 0.36 ? 'booked' : r < 0.86 ? 'walk_in' : 'referral'
      const source: VisitSource =
        category === 'walk_in'
          ? 'direct'
          : category === 'referral'
            ? 'referral'
            : pick<VisitSource>(rand, ['website', 'app', 'app', 'zalo', 'hotline'])

      const age = (new Date(today).getTime() - new Date(patient.dob).getTime()) / (365 * 86_400_000)
      let serviceId = pick(rand, ['s1', 's1', 's1', 's2', 's3', 's4', 's4', 's5', 's7'])
      if (age < 1.5 && rand() < 0.4) serviceId = 's7'
      if (time >= '17:00') serviceId = 's6'
      // Bé lần đầu đến phòng khám không dùng công khám "Tái khám" ⇒ khám nhi tổng quát (cùng nhóm bác sĩ nên chuỗi số ngẫu nhiên giữ nguyên)
      if (serviceId === 's3' && !history && !seenPatients.has(patient.id)) serviceId = 's1'
      const service = SERVICES.find((s) => s.id === serviceId)!
      const doctors = doctorsForService(serviceId)
      const doctor = doctors.length > 1 ? pick(rand, doctors) : doctors[0]

      /* trạng thái */
      let status: VisitStatus
      if (offset < 0) status = rand() < 0.9 ? 'done' : 'cancelled'
      else if (offset > 0) status = rand() < 0.9 ? 'registered' : 'cancelled'
      else {
        const ratio = i / count
        status =
          ratio < 0.4 ? (i === 3 ? 'cancelled' : 'done') : ratio < 0.52 ? 'in_progress' : ratio < 0.75 ? 'waiting' : 'registered'
      }

      /* thanh toán */
      const fee = service.price
      let paymentStatus: PaymentStatus
      const pr = rand()
      if (fee === 0) paymentStatus = status === 'cancelled' ? 'cancelled' : 'none'
      else if (status === 'done') paymentStatus = pr < 0.86 ? 'paid' : pr < 0.95 ? 'partial' : 'unpaid'
      else if (status === 'in_progress') paymentStatus = pr < 0.5 ? 'paid' : 'unpaid'
      else if (status === 'waiting') paymentStatus = pr < 0.4 ? 'paid' : 'unpaid'
      else if (status === 'registered')
        paymentStatus = category === 'booked' && source !== 'hotline' ? (pr < 0.45 ? 'paid' : pr < 0.85 ? 'unpaid' : 'failed') : 'unpaid'
      else paymentStatus = pr < 0.35 ? 'refunded' : 'cancelled'

      const method: PaymentMethod =
        source === 'app' || source === 'website' ? pick<PaymentMethod>(rand, ['ewallet', 'transfer', 'card']) : pick<PaymentMethod>(rand, ['cash', 'cash', 'transfer', 'card'])
      const payments: PaymentRecord[] = []
      const paidAt = isoAt(date, time, -5)
      if (paymentStatus === 'paid' || paymentStatus === 'refunded') {
        payments.push({ id: `pay${visitSeq}a`, kind: 'payment', amount: fee, method, at: paidAt })
      }
      if (paymentStatus === 'partial') {
        payments.push({ id: `pay${visitSeq}a`, kind: 'payment', amount: Math.round(fee / 2 / 10_000) * 10_000, method, at: paidAt })
      }
      if (paymentStatus === 'refunded') {
        payments.push({ id: `pay${visitSeq}b`, kind: 'refund', amount: fee, method, at: isoAt(date, time, 20), note: 'Hoàn tiền do huỷ lịch' })
      }

      // bốc lý do đúng chỗ cũ trong chuỗi số ngẫu nhiên (trước đây nằm trong object lượt khám), rồi chỉnh cho hợp tuổi
      const reason = fitReason(pick(rand, REASONS_BY_SERVICE[serviceId] ?? REASONS_BY_SERVICE.s1), patient.dob, date)
      const patientType = history || seenPatients.has(patient.id) ? 'returning' : 'new'
      if (!history) seenPatients.add(patient.id)

      visits.push({
        id: `v${visitSeq}`,
        code: formatVisitCode(date, i + 1),
        patientId: patient.id,
        queueNumber: i + 1,
        date,
        time,
        endTime: addMinutesToTime(time, 30),
        doctorId: doctor.id,
        roomId: doctor.defaultRoomId,
        serviceId,
        consultationFee: fee,
        medicationFee: 0,
        paraclinicalOrders: [],
        fee,
        payments,
        paymentStatus,
        status,
        patientType,
        visitKind: 'Lịch khám',
        category,
        source,
        reason,
        note: fitNote((drawnAllergy.get(patient.id) ?? patient.allergies) && rand() < 0.5 ? `Dị ứng ${patient.allergies}` : pick(rand, NOTES), patient, date),
        exam: status === 'done' || status === 'in_progress' ? makeSeedExam(visitSeq, serviceId, date, patient.allergies, reason, patient.dob) : undefined,
        vitals: status === 'done' || status === 'in_progress' ? seedVitals(visitSeq, patient.dob, date) : undefined,
        cancelReason: status === 'cancelled' ? pick(rand, ['Người nhà báo bận', 'Bé đã hết sốt', 'Đổi sang ngày khác', 'Không liên lạc được']) : undefined,
        createdAt: isoAt(category === 'booked' ? addDays(date, -1) : date, time, -10),
        checkedInAt: ['waiting', 'in_progress', 'done'].includes(status) ? isoAt(date, time, -5) : undefined,
        startedAt: ['in_progress', 'done'].includes(status) ? isoAt(date, time, 10) : undefined,
        finishedAt: status === 'done' ? isoAt(date, time, 25) : undefined,
      })
      visitSeq++
    }
  }

  for (let offset = -7; offset <= 2; offset++) genDay(offset, patients)

  /* ---------- Lịch sử cũ hơn (báo cáo, biểu đồ theo tháng có số liệu) ----------
     Bộ sinh số riêng, nối sau ⇒ 10 ngày gần đây giữ nguyên như trước. Chỉ chọn bé đã có hồ sơ trước ngày khám đó,
     và chưa khám trong vòng HISTORY_MIN_GAP_DAYS ngày (tính cả lượt gần đây) ⇒ mỗi bé vài lượt / 2 tháng. */
  const historyDays = opts.historyDays ?? (opts.visitSeed === undefined ? HISTORY_DAYS : 0)
  if (historyDays > 0) {
    patients.push(...historyPatients(today, new Set(patients.map((p) => normalizeName(p.fullName)))))
    const seenOn = new Map<string, string[]>()
    const remember = (v: Visit) => seenOn.set(v.patientId, [...(seenOn.get(v.patientId) ?? []), v.date])
    visits.forEach(remember)
    rand = mulberry32(20261204)
    for (let offset = -7 - historyDays; offset <= -8; offset++) {
      const date = addDays(today, offset)
      const free = (p: Patient) => (seenOn.get(p.id) ?? []).every((d) => Math.abs(Date.parse(d) - Date.parse(date)) / 86_400_000 >= HISTORY_MIN_GAP_DAYS)
      const before = visits.length
      genDay(offset, patients.filter((p) => p.createdAt.slice(0, 10) <= date && free(p)), true)
      visits.slice(before).forEach(remember)
    }
    // Lịch hẹn 2 tuần tới (màn Lịch hẹn, Lễ tân lọc ngày tới có dữ liệu); bộ sinh số riêng, bỏ Chủ nhật
    rand = mulberry32(20261206)
    for (let offset = 3; offset <= 14; offset++) {
      const date = addDays(today, offset)
      if (new Date(`${date}T00:00:00`).getDay() === 0) continue
      const near = (p: Patient) => (seenOn.get(p.id) ?? []).every((d) => Math.abs(Date.parse(d) - Date.parse(date)) / 86_400_000 >= HISTORY_MIN_GAP_DAYS || d >= addDays(today, -7))
      const before = visits.length
      genDay(offset, patients.filter(near), true)
      visits.slice(before).forEach(remember)
    }
  }

  /* ---------- Làm giàu chi tiết (seedRich.ts): khám, CLS theo chẩn đoán, hoá đơn, bệnh án, hệ thống ---------- */
  const patientById = new Map(patients.map((p) => [p.id, p]))
  const patientOf = (id: string) => patientById.get(id)
  const clsCatalog = [...INTERNAL_CLS_SEED, ...EXTRA_INTERNAL_CLS]
  const richOpts = { today, patientOf, clsCatalog }
  const examined = enrichExams(settleFutureBookings(visits, today), { today, patientOf })
  let allVisits = enrichVisits(examined, patientOf, today, (v) => clsOrdersFor(v, patientOf(v.patientId), richOpts))
  allVisits = linkPrescriptions(allVisits, today).map((v) => ({
    ...v,
    payments: v.payments.map((p) => {
      if (p.kind !== 'payment' || !p.lines) return p
      const invoice = invoiceFor(p.id, toISODate(new Date(p.at)), today, patientOf(v.patientId), v.note === 'Cần xuất hoá đơn công ty')
      return invoice ? { ...p, invoice } : p
    }),
  }))
  allVisits = savedEmrs(allVisits, today, patientOf)
  if (historyDays > 0) allVisits.push(...clsOnlyVisits(allVisits, patients, { ...richOpts, code: formatVisitCode }))
  const system = defaultSystem()
  const now = new Date().toISOString()
  return {
    version: STATE_VERSION,
    patients: enrichPatients(patients, today),
    visits: allVisits,
    clsServices: clsCatalog,
    schedules: { ...seedSchedules(), ...richSchedules(today) },
    system: { ...system, org: { ...system.org, ...richOrg(now) }, staff: [...SEED_STAFF, ...EXTRA_STAFF] },
    emrLogs: seedEmrLogs(allVisits, today),
    reportDownloads: seedReportDownloads(today),
    resultTemplates: SEED_RESULT_TEMPLATES,
    clinicProfile: seedClinicProfile(),
    paraclinicalCombos: [...INITIAL_COMBOS, ...EXTRA_COMBOS],
    prescriptionTemplates: INITIAL_PRESCRIPTION_TEMPLATES,
    defaultProviderId: 'lab_internal',
    ui: {
      activeRoute: 'reception',
      sidebarCollapsed: false,
      reception: defaultReceptionView(),
    },
  }
}
