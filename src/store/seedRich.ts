/**
 * Làm giàu dữ liệu mẫu (người dùng bảo 05/12: mục nào cũng có dữ liệu đầy đủ, như thật, ngày nào mở cũng có).
 * Chạy SAU khi seed.ts sinh lượt khám, với bộ sinh số riêng theo từng bản ghi ⇒ không đổi trạng thái / mã / người bệnh
 * của lượt khám đã có (E2E và ảnh chụp dựa vào), chỉ điền thêm chi tiết.
 */
import { allergyConflict, drugById, item as rxItem } from './drugCatalog.js'
import { DOCTORS, doctorById } from './catalog.js'
import { PARACLINICAL_PROVIDERS, PARACLINICAL_SERVICES } from './paraclinicalCatalog.js'
import { nationalRxCode, rxSignature } from './rxLink.js'
import { addDays, ageInMonths } from '../lib/date.js'
import type {
  ClinicProfile,
  EmrAccessLog,
  EmrRecord,
  Gender,
  InvoiceInfo,
  OrgItem,
  ParaclinicalCombo,
  ParaclinicalOrderItem,
  ParaclinicalServiceItem,
  Patient,
  PrescriptionItem,
  ReceiptLine,
  ReportDownload,
  ResultFile,
  ResultTemplate,
  Schedules,
  SignStatus,
  StaffMember,
  SystemSettings,
  Visit,
  VisitNote,
} from './types.js'

/* ------------------------------------------------------------------ */
/* Tiện ích                                                            */
/* ------------------------------------------------------------------ */

export function rng(seed: number) {
  let a = seed | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const hash = (s: string) => {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}
const pick = <T,>(r: () => number, list: readonly T[]) => list[Math.floor(r() * list.length)]
const between = (r: () => number, a: number, b: number) => a + r() * (b - a)
const vn = (n: number, digits = 1) => n.toFixed(digits).replace('.', ',')
const isoAt = (date: string, time: string, plus = 0) => {
  const [h, m] = time.split(':').map(Number)
  const d = new Date(`${date}T00:00:00`)
  d.setHours(h, m + plus, 0, 0)
  return d.toISOString()
}
const doctorName = (id: string) => {
  const d = doctorById(id)
  return d ? `${d.title} ${d.name}` : 'BS.CKII Phạm Thu Hà'
}
const mainCode = (v: Visit) => v.exam?.diagnoses[0]?.code ?? ''

/* ------------------------------------------------------------------ */
/* Danh mục CLS nội bộ mở rộng (phòng khám nhi tư nhân nhỏ)            */
/* ------------------------------------------------------------------ */

const lab = (id: string, name: string, group: string, cls: string, price: number): ParaclinicalServiceItem => ({
  id, providerId: 'lab_internal', name, groupLabel: `${group} (lần)`, category: 'lab', price, unit: 'Lần', classification: cls, room: 'Phòng xét nghiệm', returnsResult: true, printLayout: 'portrait',
})
const img = (id: string, name: string, group: string, cls: string, price: number, returnsResult = true): ParaclinicalServiceItem => ({
  id, providerId: 'lab_internal', name, groupLabel: `${group} (lượt)`, category: 'imaging', price, unit: 'Lượt', classification: cls, room: cls === 'X-quang' ? 'Phòng X-quang' : 'Phòng siêu âm', returnsResult, printLayout: returnsResult ? 'portrait' : 'landscape',
})

/** Dịch vụ thêm vào danh mục lab nội bộ (7 dịch vụ cũ giữ nguyên mã) */
export const EXTRA_INTERNAL_CLS: ParaclinicalServiceItem[] = [
  lab('cls_i8', 'Test nhanh Dengue NS1 / IgM / IgG', 'VI SINH', 'Vi sinh', 180_000),
  lab('cls_i9', 'Test nhanh RSV dịch tỵ hầu', 'VI SINH', 'Vi sinh', 180_000),
  lab('cls_i10', 'Test nhanh Adenovirus', 'VI SINH', 'Vi sinh', 160_000),
  lab('cls_i11', 'Test nhanh liên cầu nhóm A (Strep A)', 'VI SINH', 'Vi sinh', 130_000),
  lab('cls_i12', 'Soi phân tìm hồng cầu, bạch cầu, ký sinh trùng', 'VI SINH', 'Vi sinh', 60_000),
  lab('cls_i13', 'Điện giải đồ (Na⁺, K⁺, Cl⁻)', 'SINH HOÁ', 'Sinh hoá', 90_000),
  lab('cls_i14', 'Glucose máu', 'SINH HOÁ', 'Sinh hoá', 35_000),
  lab('cls_i15', 'AST (GOT), ALT (GPT)', 'SINH HOÁ', 'Sinh hoá', 80_000),
  lab('cls_i16', 'Ferritin huyết thanh', 'MIỄN DỊCH', 'Miễn dịch', 150_000),
  lab('cls_i17', '25-OH Vitamin D', 'MIỄN DỊCH', 'Miễn dịch', 300_000),
  lab('cls_i18', 'Nhóm máu ABO, Rh(D)', 'HUYẾT HỌC', 'Huyết học', 80_000),
  img('cls_i19', 'Siêu âm phổi', 'SIÊU ÂM', 'Siêu âm', 150_000),
  img('cls_i20', 'Siêu âm hạch vùng cổ', 'SIÊU ÂM', 'Siêu âm', 150_000),
  img('cls_i21', 'X-quang xoang (Blondeau, Hirtz)', 'X-QUANG', 'X-quang', 140_000),
  img('cls_i22', 'X-quang bụng không chuẩn bị', 'X-QUANG', 'X-quang', 120_000),
]

/* ------------------------------------------------------------------ */
/* Triệu chứng / khám lâm sàng theo chẩn đoán                          */
/* ------------------------------------------------------------------ */

const SIGNS: Record<string, string[]> = {
  J00: ['Tỉnh, sốt 38,3°C. Mũi chảy dịch trong, họng đỏ nhẹ. Phổi thông khí đều, không ran.', 'Sổ mũi trong, hắt hơi, họng hơi đỏ, amidan không sưng. Phổi trong.'],
  'J02.9': ['Sốt 38,9°C, họng đỏ, amidan sưng độ II có ít chấm mủ, hạch góc hàm nhỏ di động. Phổi trong.', 'Họng đỏ rực, thành sau họng có hạt lympho, nuốt đau. Không ban, phổi không ran.'],
  'A09.0': ['Môi hơi khô, mắt không trũng, véo da mất nhanh. Bụng mềm, nhu động ruột tăng, không chướng.', 'Tỉnh, uống háo hức vừa. Bụng mềm, ấn đau nhẹ quanh rốn, không phản ứng thành bụng.'],
  'A08.4': ['Tỉnh, mệt nhẹ, môi hơi khô. Bụng mềm, không chướng, không điểm đau khu trú.'],
  'B08.4': ['Sốt 38,2°C. Loét miệng vòm khẩu cái 3–4 vết, phỏng nước lòng bàn tay, bàn chân. Không giật mình, không run chi.'],
  'J20.9': ['Ho đờm, phổi ran ngáy rải rác hai bên, không ran nổ. Không co kéo, SpO₂ 97%.'],
  'J21.9': ['Thở 48 lần/phút, co kéo hạ sườn nhẹ, phổi ran rít, ran ẩm nhỏ hạt hai đáy. Bú được.'],
  'J45.9': ['Phổi ran rít rải rác hai bên khi thở ra, không co kéo, nói được câu.', 'Hiện không khò khè, phổi thông khí đều, không ran.'],
  'L50.9': ['Sẩn phù màu hồng từng mảng ở thân, chi, ấn mất màu, ngứa. Không phù môi, không khó thở.'],
  B09: ['Hết sốt ngày 1. Ban dát hồng nhỏ ở thân mình, cổ, không ngứa. Hạch sau tai nhỏ.'],
  'K59.0': ['Bụng hơi chướng, sờ thấy khối phân hố chậu trái, không phản ứng. Hậu môn không nứt.'],
  'R10.4': ['Bụng mềm, ấn đau nhẹ quanh rốn, không phản ứng thành bụng, McBurney (–).'],
  'H66.9': ['Soi tai trái: màng nhĩ đỏ, phồng, mất tam giác sáng. Tai phải bình thường. Họng đỏ nhẹ.', 'Màng nhĩ trái đã bớt đỏ, không phồng, không chảy mủ.'],
  'B34.9': ['Sốt 38,6°C, họng đỏ nhẹ, không ban, không xuất huyết. Gan lách không sờ thấy. Phổi trong.', 'Hạch cổ hai bên 1–1,5 cm, di động, không đau, không đỏ. Họng đỏ nhẹ.'],
  'R50.9': ['Sốt 38,7°C, không ổ nhiễm khu trú rõ, không ban, không dấu màng não.'],
  'R56.0': ['Tỉnh, không dấu thần kinh khu trú, cổ mềm. Sốt 38,8°C, họng đỏ, mũi chảy dịch trong.'],
  'J18.9': ['Hết sốt, phổi còn ít ran ẩm đáy phải, không co kéo, SpO₂ 98%.'],
  'E44.0': ['Gầy, lớp mỡ dưới da mỏng, cân nặng dưới −2SD theo tuổi. Da niêm hồng nhạt. Tim phổi bình thường.'],
  'D50.9': ['Da xanh, niêm mạc mắt nhợt nhẹ, móng tay mỏng. Tim nhịp đều, có âm thổi tâm thu nhẹ cơ năng.'],
  'Z71.3': ['Phát triển thể chất trong giới hạn bình thường, cân nặng, chiều cao theo kênh trung bình.'],
  'E66.9': ['BMI trên bách phân vị 95 theo tuổi, giới. Không rạn da, không gai đen. Tim phổi bình thường.'],
  'Z27.8': ['Tỉnh, không sốt, ăn bú tốt. Tim phổi bình thường, không có chống chỉ định tiêm.'],
  'L20.9': ['Mảng da khô, đỏ, tróc vảy ở hai má và nếp khuỷu, có vết gãi. Không nhiễm trùng thứ phát.'],
  'A97.0': ['Sốt ngày 4, chấm xuất huyết rải rác hai cẳng chân, dấu dây thắt (+). Gan 1 cm dưới bờ sườn, không đau bụng, chi ấm.'],
  'J10.1': ['Sốt 39,2°C, đau mỏi người, họng đỏ, mũi chảy dịch trong. Phổi thông khí đều, không ran.'],
}

/** Lời người nhà khai lúc tiếp nhận (trước khi bác sĩ khám) theo lý do khám */
const INTAKE: Record<string, string> = {
  'Sốt cao 2 ngày, quấy khóc': 'Mẹ khai bé sốt 39°C từ 2 ngày nay, uống hạ sốt có giảm rồi sốt lại, quấy khóc, bú kém.',
  'Tiêu chảy 3 lần/ngày': 'Đi ngoài phân lỏng 3 lần/ngày, không máu, còn ăn được, không sốt.',
  'Nôn ói sau ăn': 'Nôn 3 lần sau ăn từ tối qua, còn uống nước được.',
  'Phát ban đỏ toàn thân': 'Nổi mẩn đỏ toàn thân từ sáng, ngứa, không sốt.',
  'Đau bụng quanh rốn': 'Kêu đau bụng quanh rốn từng cơn, đi ngoài khó.',
  'Sổ mũi, nghẹt mũi về đêm': 'Sổ mũi, nghẹt mũi, ngủ hay giật mình, không sốt.',
  'Đau tai trái, sốt nhẹ': 'Kêu đau tai trái, hay lấy tay dụi tai, sốt nhẹ.',
  'Sốt kéo dài 5 ngày chưa rõ nguyên nhân': 'Sốt 5 ngày nay, đã khám nơi khác uống thuốc không đỡ.',
  'Co giật do sốt (tiền sử)': 'Bé có tiền sử co giật khi sốt cao, nay sốt 38,8°C, người nhà lo lắng.',
  'Nổi hạch cổ, sốt về chiều': 'Mẹ sờ thấy hạch cổ 2 bên, sốt nhẹ về chiều.',
  'Ho khan kéo dài 1 tuần': 'Ho khan 1 tuần, ho nhiều về đêm, không sốt.',
  'Khò khè, thở nhanh': 'Khò khè, thở nhanh từ tối qua, bú ít hơn.',
  'Ho đờm, sốt nhẹ': 'Ho có đờm, sốt nhẹ 38°C.',
  'Viêm họng, ho về đêm': 'Kêu đau họng, ho về đêm.',
  'Biếng ăn, chậm tăng cân': 'Biếng ăn, 2 tháng nay không tăng cân.',
  'Khám dinh dưỡng định kỳ': 'Đến khám dinh dưỡng định kỳ theo hẹn.',
  'Tư vấn ăn dặm 6 tháng': 'Mẹ muốn được hướng dẫn cho bé ăn dặm.',
  'Thừa cân, tư vấn chế độ ăn': 'Tăng cân nhanh, gia đình muốn tư vấn chế độ ăn.',
  'Sốt cao về đêm': 'Sốt cao về đêm 39,5°C, đã uống hạ sốt 1 lần.',
  'Nôn nhiều, mệt lả': 'Nôn nhiều lần từ chiều, mệt, uống vào là nôn.',
  'Ho nhiều, khó ngủ': 'Ho nhiều, khó ngủ, không sốt.',
  'Tái khám viêm phổi': 'Tái khám theo hẹn sau 7 ngày điều trị viêm phổi.',
  'Tái khám viêm tai giữa': 'Tái khám viêm tai giữa theo hẹn.',
  'Tái khám sau điều trị tiêu chảy': 'Tái khám, đã hết tiêu chảy.',
  'Tái khám hen phế quản': 'Tái khám hen theo hẹn, gần đây ít khò khè.',
  'Tư vấn tiêm 6 trong 1': 'Đến tiêm 6 trong 1 theo lịch, không sốt.',
  'Tư vấn tiêm phế cầu': 'Đến tư vấn tiêm phế cầu.',
  'Tư vấn tiêm cúm mùa': 'Đến tiêm cúm mùa, gần đây khoẻ.',
  'Tư vấn tiêm sởi - quai bị - rubella': 'Đến tiêm sởi – quai bị – rubella theo lịch.',
}

const RISKS: { note: string; minMonths?: number }[] = [
  { note: 'Sinh non 34 tuần, cân nặng lúc sinh 2,1 kg' },
  { note: 'Tiền sử co giật do sốt lúc 18 tháng tuổi', minMonths: 24 },
  { note: 'Hen phế quản, đang khí dung Budesonid dự phòng', minMonths: 36 },
  { note: 'Thông liên thất lỗ nhỏ, đang theo dõi tim mạch định kỳ' },
  { note: 'Đi nhà trẻ, trong lớp có bé mắc tay chân miệng tuần trước', minMonths: 12 },
  { note: 'Viêm da cơ địa từ nhỏ' },
]

/* ------------------------------------------------------------------ */
/* Đơn thuốc cho chẩn đoán chưa có đơn mẫu                             */
/* ------------------------------------------------------------------ */

type RxPlan = { items: Omit<PrescriptionItem, 'id'>[]; advice: string }

function rxFor(code: string, ageDays: number, allergies: string): RxPlan | null {
  const paraId = ageDays < 365 ? 'dr01' : ageDays < 3 * 365 ? 'dr02' : ageDays < 9 * 365 ? 'dr03' : 'dr04'
  const amoxPerDose = ageDays < 4 * 365 ? 1 : ageDays < 8 * 365 ? 2 : 3
  // Dị ứng paracetamol: đổi Ibuprofen — trừ sốt xuất huyết (chống chỉ định NSAID) và bé dưới 6 tháng: chỉ lau mát
  const fever = (days = 3, noNsaid = false): Omit<PrescriptionItem, 'id'>[] =>
    !allergyConflict(drugById(paraId)!, allergies)
      ? [rxItem(paraId, days, [1, 0, 1, 0], 'Uống khi sốt ≥ 38,5°C, cách nhau tối thiểu 4–6 giờ')]
      : noNsaid || ageDays < 183 || allergyConflict(drugById('dr05')!, allergies)
        ? []
        : [rxItem('dr05', days, [5, 0, 5, 0], 'Uống khi sốt ≥ 38,5°C, sau ăn')]
  const antihist = ageDays >= 2 * 365 ? rxItem('dr15', 5, [0, 0, 0, ageDays >= 6 * 365 ? 10 : 5], 'Uống buổi tối') : rxItem('dr14', 5, [0, 0, 0, ageDays < 365 ? 2 : 2.5], 'Uống buổi tối')
  const amox = allergyConflict(drugById('dr06')!, allergies)
    ? rxItem('dr09', 3, [2.5, 0, 0, 0], 'Uống 1 lần/ngày, xa bữa ăn, đủ 3 ngày')
    : rxItem('dr06', 7, [amoxPerDose, 0, amoxPerDose, 0], 'Uống sau ăn, đủ 7 ngày')
  switch (code) {
    case 'J45.9':
      return { items: [rxItem('dr19', 5, [1, 0, 1, 1], 'Khí dung qua mặt nạ khi khò khè'), rxItem('dr20', 14, [1, 0, 0, 1], 'Khí dung dự phòng sáng – tối, súc miệng sau dùng')], advice: 'Tránh khói thuốc, bụi, lông thú. Khí dung đúng kỹ thuật. Đến ngay khi khó thở, nói không thành câu, tím tái.' }
    case 'L50.9':
    case 'T78.4':
      return { items: [antihist], advice: 'Tạm ngưng thức ăn nghi dị ứng, ghi lại món ăn trước khi nổi mẩn. Đến ngay nếu phù môi, khó thở.' }
    case 'L20.9':
      return { items: [rxItem('dr25', 7, [1, 0, 1, 0], 'Bôi lớp mỏng vùng da đỏ, tối đa 7 ngày'), antihist], advice: 'Dưỡng ẩm da 2–3 lần/ngày, tắm nước ấm ngắn, mặc đồ cotton, cắt móng tay cho bé.' }
    case 'H66.9':
      return { items: [amox, ...fever(3)], advice: 'Uống đủ ngày kháng sinh. Không tự nhỏ thuốc vào tai. Tái khám nếu chảy mủ tai hoặc sốt lại.' }
    case 'B09':
    case 'R50.9':
    case 'B34.9':
    case 'A97.0':
    case 'J10.1':
      return {
        items: [...fever(code === 'A97.0' ? 5 : 3, code === 'A97.0'), rxItem('dr10', 3, [1, 0, 1, 0], 'Pha đúng 200ml nước chín, uống rải rác trong ngày')],
        advice: code === 'A97.0'
          ? 'Không dùng Ibuprofen, Aspirin. Uống nhiều nước, Oresol. Đến ngay nếu đau bụng, nôn nhiều, chảy máu cam, chân tay lạnh, li bì — nhất là ngày 4–6 của bệnh.'
          : 'Uống nhiều nước, lau mát khi sốt. Tái khám ngay nếu sốt cao liên tục > 48 giờ, co giật, li bì.',
      }
    case 'A09.0':
      return { items: [rxItem('dr11', 7, [5, 0, 0, 0], 'Uống sau ăn sáng, đủ 10–14 ngày kể từ khi bắt đầu tiêu chảy')], advice: 'Ăn uống bình thường, rửa tay trước khi ăn và sau khi đi vệ sinh.' }
    case 'A08.4':
      return { items: [rxItem('dr10', 3, [1, 1, 1, 0], 'Uống từng ngụm nhỏ sau mỗi lần nôn / đi ngoài'), rxItem('dr12', 5, [1, 0, 1, 0], 'Uống trước ăn')], advice: 'Chia nhỏ bữa ăn, uống từng ngụm. Đến ngay nếu nôn liên tục, không tiểu 6 giờ, li bì.' }
    case 'K59.0':
    case 'R10.4':
      return { items: [rxItem('dr12', 7, [1, 0, 1, 0], 'Uống trước ăn')], advice: 'Ăn nhiều rau xanh, trái cây, uống đủ nước, tập cho bé đi vệ sinh giờ cố định.' }
    case 'J18.9':
      return { items: [rxItem('dr07', 3, [amoxPerDose, 0, amoxPerDose, 0], 'Uống nốt 3 ngày kháng sinh, sau ăn'), rxItem('dr16', 5, [2.5, 0, 2.5, 0], 'Uống sau ăn')], advice: 'Hoàn thành đủ liệu trình kháng sinh. Tái khám nếu sốt lại, thở nhanh.' }
    case 'E44.0':
      return { items: [rxItem('dr11', 30, [5, 0, 0, 0], 'Uống sau ăn sáng'), ...(ageDays < 2 * 365 ? [rxItem('dr22', 30, [1, 0, 0, 0], 'Nhỏ 1 giọt vào miệng buổi sáng')] : [])], advice: 'Tăng bữa phụ giàu năng lượng (sữa, trứng, dầu ăn trong cháo). Theo dõi cân nặng mỗi 2 tuần.' }
    case 'D50.9':
      return { items: [rxItem('dr23', 30, [ageDays < 3 * 365 ? 2.5 : 5, 0, 0, 0], 'Uống xa bữa ăn, không uống cùng sữa')], advice: 'Ăn thịt đỏ, gan, rau xanh đậm; uống sắt cùng nước cam. Phân có thể sẫm màu khi uống sắt.' }
    case 'Z71.3':
      return ageDays < 2 * 365 ? { items: [rxItem('dr22', 30, [1, 0, 0, 0], 'Nhỏ 1 giọt vào miệng buổi sáng')], advice: 'Ăn dặm từ loãng đến đặc, mỗi lần một món mới trong 3 ngày; tiếp tục bú mẹ.' } : null
    case 'E66.9':
      return null
    default:
      return null
  }
}

/* ------------------------------------------------------------------ */
/* Kết quả xét nghiệm / CĐHA theo chẩn đoán                           */
/* ------------------------------------------------------------------ */

type Row = [string, string, string]
type Flavor = 'viral' | 'bacterial' | 'dengue' | 'anemia' | 'flu' | 'rsv' | 'strep' | 'gastro' | 'vomit' | 'normal' | 'malnutrition'

function flavorOf(code: string, r: () => number): Flavor {
  if (code === 'A97.0') return 'dengue'
  if (code === 'J10.1') return 'flu'
  if (code === 'J21.9') return r() < 0.7 ? 'rsv' : 'viral'
  if (code === 'J02.9') return r() < 0.6 ? 'strep' : 'viral'
  if (code === 'H66.9' || code === 'J18.9' || code === 'J20.9') return r() < 0.5 ? 'bacterial' : 'viral'
  if (code === 'D50.9') return 'anemia'
  if (code === 'E44.0') return 'malnutrition'
  if (code === 'A09.0') return 'gastro'
  if (code === 'A08.4') return 'vomit'
  if (['J00', 'B34.9', 'R50.9', 'B08.4', 'B09', 'R56.0'].includes(code)) return 'viral'
  return 'normal'
}

const flag = (v: number, lo: number, hi: number, d = 1) => `${vn(v, d)}${v > hi ? ' ↑' : v < lo ? ' ↓' : ''}`

/** Khoảng tham chiếu công thức máu theo tuổi (cùng bảng với seedExtras.cbcRanges) */
function cbcRef(ageMonths: number, gender: Gender) {
  const male = gender === 'male'
  if (ageMonths < 6) return { wbc: [7.4, 16.3], neu: [14, 54], hgb: [95, 140], plt: [250, 600] }
  if (ageMonths < 24) return { wbc: [6.3, 14.8], neu: [21, 67], hgb: [105, 135], plt: [250, 600] }
  if (ageMonths < 72) return { wbc: [5.0, 13.2], neu: [30, 74], hgb: [115, 135], plt: [200, 450] }
  if (ageMonths < 144) return { wbc: [4.8, 11.8], neu: [36, 77], hgb: [115, 155], plt: [200, 450] }
  return { wbc: [4.9, 15.5], neu: [41, 76], hgb: male ? [130, 160] : [120, 160], plt: [150, 400] }
}

function labRows(svcId: string, f: Flavor, r: () => number, ageMonths: number, gender: Gender): Row[] {
  const rg = (a: number[]) => `${vn(a[0])} – ${vn(a[1])}`.replace(/,0(?=\s|$)/g, '')
  switch (svcId) {
    case 'cls_i1': {
      const ref = cbcRef(ageMonths, gender)
      const wbc = f === 'bacterial' || f === 'strep' ? between(r, ref.wbc[1] + 1, ref.wbc[1] + 6) : f === 'dengue' ? between(r, 2.9, 4.4) : between(r, ref.wbc[0] + 0.5, ref.wbc[1] - 2)
      const neu = f === 'bacterial' || f === 'strep' ? between(r, 72, 84) : f === 'rsv' || f === 'viral' ? between(r, ref.neu[0], ref.neu[0] + 18) : between(r, 40, 60)
      const hgb = f === 'anemia' ? between(r, 88, 102) : f === 'malnutrition' ? between(r, ref.hgb[0] - 6, ref.hgb[0] + 4) : between(r, ref.hgb[0] + 4, ref.hgb[1] - 5)
      const plt = f === 'dengue' ? between(r, 62, 118) : between(r, ref.plt[0] + 30, ref.plt[1] - 60)
      const mcv = f === 'anemia' ? between(r, 64, 71) : between(r, 76, 86)
      return [
        ['WBC (bạch cầu)', flag(wbc, ref.wbc[0], ref.wbc[1]), `${rg(ref.wbc)} G/L`],
        ['NEU % (trung tính)', flag(neu, ref.neu[0], ref.neu[1], 0), `${ref.neu[0]} – ${ref.neu[1]} %`],
        ['LYM % (lympho)', vn(Math.max(8, 96 - neu - between(r, 4, 9)), 0), '20 – 60 %'],
        ['HGB (huyết sắc tố)', flag(hgb, ref.hgb[0], ref.hgb[1], 0), `${ref.hgb[0]} – ${ref.hgb[1]} g/L`],
        ['MCV', flag(mcv, 75, 90, 0), '75 – 90 fL'],
        ['PLT (tiểu cầu)', flag(plt, ref.plt[0], ref.plt[1], 0), `${ref.plt[0]} – ${ref.plt[1]} G/L`],
      ]
    }
    case 'cls_i2': {
      const crp = f === 'bacterial' || f === 'strep' ? between(r, 24, 78) : f === 'dengue' || f === 'flu' ? between(r, 3, 9) : between(r, 0.6, 6.5)
      return [['CRP định lượng', flag(crp, 0, 5), '< 5 mg/L']]
    }
    case 'cls_i3':
      return [
        ['Bạch cầu', 'Âm tính', 'Âm tính'],
        ['Nitrit', 'Âm tính', 'Âm tính'],
        ['Protein', 'Âm tính', '< 0,15 g/L'],
        ['Tỷ trọng', vn(between(r, 1.012, 1.024), 3), '1,005 – 1,030'],
        ['pH', vn(between(r, 5.5, 7), 1), '5,0 – 8,0'],
      ]
    case 'cls_i4':
      return f === 'flu' ? [['Cúm A', 'Dương tính', 'Âm tính'], ['Cúm B', 'Âm tính', 'Âm tính']] : [['Cúm A', 'Âm tính', 'Âm tính'], ['Cúm B', 'Âm tính', 'Âm tính']]
    case 'cls_i8':
      return f === 'dengue'
        ? [['NS1 Ag', 'Dương tính', 'Âm tính'], ['IgM', r() < 0.5 ? 'Dương tính' : 'Âm tính', 'Âm tính'], ['IgG', 'Âm tính', 'Âm tính']]
        : [['NS1 Ag', 'Âm tính', 'Âm tính'], ['IgM', 'Âm tính', 'Âm tính'], ['IgG', 'Âm tính', 'Âm tính']]
    case 'cls_i9':
      return [['RSV Ag', f === 'rsv' ? 'Dương tính' : 'Âm tính', 'Âm tính']]
    case 'cls_i10':
      return [['Adenovirus Ag', r() < 0.25 ? 'Dương tính' : 'Âm tính', 'Âm tính']]
    case 'cls_i11':
      return [['Strep A Ag', f === 'strep' ? 'Dương tính' : 'Âm tính', 'Âm tính']]
    case 'cls_i12':
      return f === 'gastro'
        ? [['Hồng cầu', 'Âm tính', 'Âm tính'], ['Bạch cầu', r() < 0.5 ? '(++)' : '(+)', 'Âm tính'], ['Ký sinh trùng', 'Không thấy', 'Không thấy'], ['Hạt mỡ', '(+)', 'Âm tính']]
        : [['Hồng cầu', 'Âm tính', 'Âm tính'], ['Bạch cầu', 'Âm tính', 'Âm tính'], ['Ký sinh trùng', 'Không thấy', 'Không thấy']]
    case 'cls_i13': {
      const na = f === 'vomit' ? between(r, 129, 134) : between(r, 135, 141)
      const k = f === 'vomit' || f === 'gastro' ? between(r, 3.1, 3.6) : between(r, 3.6, 4.8)
      return [['Na⁺', flag(na, 135, 145, 0), '135 – 145 mmol/L'], ['K⁺', flag(k, 3.5, 5.0), '3,5 – 5,0 mmol/L'], ['Cl⁻', vn(between(r, 98, 106), 0), '98 – 107 mmol/L']]
    }
    case 'cls_i14':
      return [['Glucose', flag(between(r, 4.2, 6.1), 3.9, 6.4), '3,9 – 6,4 mmol/L']]
    case 'cls_i15': {
      const ast = f === 'dengue' ? between(r, 68, 140) : between(r, 22, 38)
      const alt = f === 'dengue' ? between(r, 45, 96) : between(r, 12, 30)
      return [['AST (GOT)', flag(ast, 0, 40, 0), '< 40 U/L'], ['ALT (GPT)', flag(alt, 0, 40, 0), '< 40 U/L']]
    }
    case 'cls_i16':
      return [['Ferritin', flag(f === 'anemia' ? between(r, 5, 11) : between(r, 22, 85), 12, 150), '12 – 150 ng/mL']]
    case 'cls_i17':
      return [['25-OH Vitamin D', flag(f === 'malnutrition' || f === 'anemia' ? between(r, 13, 22) : between(r, 21, 38), 30, 100), '30 – 100 ng/mL (thiếu < 20)']]
    case 'cls_i18':
      return [['Nhóm máu ABO', pick(r, ['O', 'O', 'B', 'B', 'A', 'AB']), ''], ['Rh(D)', 'Dương tính', '']]
    default:
      return [['Kết quả', 'Trong giới hạn bình thường', '']]
  }
}

/** Kết luận ngắn cho phiếu xét nghiệm (dòng bất thường) */
const labConclusion = (rows: Row[]) => {
  const bad = rows.filter(([, v]) => /[↑↓]|Dương tính|\(\+/.test(v)).map(([k, v]) => `${k.split(' (')[0]}: ${v}`)
  return bad.length ? `<b>Bất thường: ${bad.join('; ')}.</b>` : 'Các chỉ số trong giới hạn tham chiếu.'
}

type Imaging = { description: string; conclusion: string; recommendation: string; images: string[] }
const ul = (items: string[]) => `<ul>${items.map((s) => `<li>${s}</li>`).join('')}</ul>`

function imagingResult(svcId: string, code: string, r: () => number): Imaging {
  if (svcId === 'cls_i6') {
    if (code === 'J18.9')
      return { description: ul(['Còn vài nốt mờ nhỏ cạnh tim phải, mật độ giảm so với phim lần trước.', 'Không tràn dịch màng phổi, góc sườn hoành nhọn.', 'Bóng tim không to.']), conclusion: '<b>Viêm phổi thuỳ dưới phải đang thoái lui.</b>', recommendation: 'Đối chiếu lâm sàng, chụp lại nếu sốt tái phát.', images: ['/demo/cls/xq-nguc-viem-phoi.svg'] }
    if (['J20.9', 'J21.9', 'J45.9', 'R05'].includes(code) || r() < 0.4)
      return { description: ul(['Rốn phổi hai bên đậm, tăng đậm nhánh phế quản cạnh tim.', 'Không thấy đám mờ khu trú, không tràn dịch màng phổi.', 'Bóng tim không to, chỉ số tim – lồng ngực 0,5.']), conclusion: code === 'J21.9' ? '<b>Hình ảnh viêm tiểu phế quản.</b>' : '<b>Hình ảnh viêm phế quản.</b>', recommendation: '', images: ['/demo/cls/xq-nguc-viem-phe-quan.svg'] }
    return { description: ul(['Hai phế trường sáng đều, không thấy tổn thương nhu mô.', 'Bóng tim không to, trung thất không rộng.', 'Góc sườn hoành hai bên nhọn.']), conclusion: '<b>Phim phổi thẳng chưa thấy bất thường.</b>', recommendation: '', images: ['/demo/cls/xq-nguc-binh-thuong.svg'] }
  }
  if (svcId === 'cls_i5') {
    if (code === 'R10.4' || code === 'K59.0' || r() < 0.4)
      return { description: ul(['Gan không to, nhu mô đồng nhất. Túi mật thành mỏng, không sỏi.', 'Vùng quanh rốn có 4–5 hạch mạc treo hình bầu dục, lớn nhất 8,6 × 4,2 mm, rốn hạch rõ.', code === 'K59.0' ? 'Khung đại tràng chứa nhiều phân và hơi.' : 'Quai ruột không dày thành, không dịch tự do ổ bụng.', 'Hai thận không ứ nước. Ruột thừa không thấy.']), conclusion: code === 'K59.0' ? '<b>Ứ phân đại tràng. Hạch mạc treo phản ứng.</b>' : '<b>Hạch mạc treo phản ứng.</b>', recommendation: 'Theo dõi lâm sàng; siêu âm lại nếu đau bụng tăng.', images: ['/demo/cls/sa-bung-hach-mac-treo.svg', '/demo/cls/sa-bung.svg'] }
    if (code === 'A09.0' || code === 'A08.4')
      return { description: ul(['Các quai ruột non tăng nhu động, chứa ít dịch, thành không dày.', 'Gan, lách, tuỵ không to. Không dịch tự do ổ bụng.', 'Hai thận không ứ nước.']), conclusion: '<b>Hình ảnh viêm ruột cấp.</b>', recommendation: '', images: ['/demo/cls/sa-bung.svg'] }
    return { description: ul(['Gan không to, nhu mô đồng nhất, đường mật không giãn.', 'Lách, tuỵ kích thước bình thường.', 'Hai thận không ứ nước, bàng quang thành mỏng.', 'Không dịch tự do ổ bụng.']), conclusion: '<b>Siêu âm bụng chưa ghi nhận bất thường.</b>', recommendation: '', images: ['/demo/cls/sa-bung.svg'] }
  }
  if (svcId === 'cls_i20')
    return { description: ul(['Hai bên cổ nhóm II–III có vài hạch hình bầu dục, cấu trúc rốn hạch rõ.', 'Hạch lớn nhất bên phải 14,2 × 6,8 mm, tăng sinh mạch rốn hạch, không hoại tử.', 'Tuyến giáp, tuyến nước bọt không bất thường.']), conclusion: '<b>Hạch cổ hai bên dạng viêm phản ứng.</b>', recommendation: 'Siêu âm kiểm tra sau 2–4 tuần.', images: ['/demo/cls/sa-hach-co.svg'] }
  if (svcId === 'cls_i19')
    return { description: ul(['Màng phổi trượt tốt hai bên.', 'Đường B rải rác vùng đáy phổi hai bên, đông đặc nhỏ dưới màng phổi đáy phải 6 mm.', 'Không tràn dịch màng phổi.']), conclusion: '<b>Hội chứng mô kẽ hai đáy phổi, đông đặc nhỏ dưới màng phổi.</b>', recommendation: '', images: ['/demo/cls/sa-phoi.svg'] }
  if (svcId === 'cls_i7')
    return { description: ul(['Nhịp xoang đều, tần số 108 lần/phút.', 'Trục trung gian, PR 0,12 s, QRS 0,06 s, QTc 0,40 s.', 'Không dày thất, không rối loạn tái cực.']), conclusion: '<b>Điện tim trong giới hạn bình thường theo tuổi.</b>', recommendation: '', images: ['/demo/cls/dien-tim.svg'] }
  return { description: ul(['Không thấy hình ảnh bất thường.']), conclusion: '<b>Chưa ghi nhận bất thường.</b>', recommendation: '', images: [] }
}

/** Dịch vụ lab nội bộ ↔ cùng dịch vụ ở lab vệ tinh (gửi mẫu ra ngoài khi máy bảo trì / xét nghiệm ít làm) */
const OUTSOURCE: Record<string, string> = { cls_i1: 'cls_m10', cls_i2: 'cls_m11', cls_i3: 'cls_m16', cls_i4: 'cls_m12', cls_i8: 'cls_m13', cls_i12: 'cls_m17', cls_i16: 'cls_m14', cls_i17: 'cls_m15' }

const RECENT_IMAGING: Record<string, string> = {
  'J20.9': 'cls_i6', 'J18.9': 'cls_i6', 'J45.9': 'cls_i6', 'J21.9': 'cls_i19', 'A09.0': 'cls_i5', 'A08.4': 'cls_i5', 'R50.9': 'cls_i5', 'B34.9': 'cls_i5',
}

/** Chẩn đoán dự kiến theo lý do khám (lượt chưa có chẩn đoán: đang khám / chờ khám lại) */
function guessCode(reason: string, ageMonths: number): string {
  const rules: [RegExp, string][] = [
    [/^Tái khám viêm phổi/, 'J18.9'], [/tai/i, 'H66.9'], [/tiêu chảy/i, 'A09.0'], [/^Nôn/, 'A08.4'], [/ban/i, 'L50.9'], [/bụng/i, 'R10.4'],
    [/Sổ mũi/, 'J00'], [/Sốt kéo dài|hạch/i, 'B34.9'], [/Co giật/, 'R56.0'], [/Khò khè|hen/i, ageMonths < 24 ? 'J21.9' : 'J45.9'],
    [/Ho|họng/i, 'J20.9'], [/Biếng ăn/, 'D50.9'], [/Sốt/, 'J02.9'],
  ]
  return rules.find(([re]) => re.test(reason))?.[1] ?? ''
}

/** Chỉ định CLS hợp chẩn đoán (đơn giản như phòng khám nhi nhỏ) */
function clsFor(code: string, ageMonths: number, reason: string, r: () => number): string[] {
  switch (code) {
    case 'J00': return r() < 0.5 ? ['cls_i1', 'cls_i2'] : ['cls_i4']
    case 'J02.9': return ['cls_i11', ...(r() < 0.6 ? ['cls_i1', 'cls_i2'] : [])]
    case 'J10.1': return ['cls_i4', 'cls_i1']
    case 'A97.0': return ['cls_i1', 'cls_i8', 'cls_i15']
    case 'B34.9':
    case 'R50.9':
      return reason.startsWith('Nổi hạch') ? ['cls_i1', 'cls_i2', 'cls_i20'] : ['cls_i1', 'cls_i2', 'cls_i8', ...(r() < 0.4 ? ['cls_i3'] : [])]
    case 'R56.0': return ['cls_i1', 'cls_i13', 'cls_i14']
    case 'J20.9': return ['cls_i1', 'cls_i2', ...(r() < 0.6 ? ['cls_i6'] : [])]
    case 'J21.9': return ['cls_i9', 'cls_i1', ...(r() < 0.5 ? ['cls_i19'] : ['cls_i6'])]
    case 'J18.9': return ['cls_i1', 'cls_i2', 'cls_i6']
    case 'J45.9': return r() < 0.5 ? ['cls_i6'] : []
    case 'A09.0': return ['cls_i12', ...(r() < 0.4 ? ['cls_i5'] : [])]
    case 'A08.4': return ['cls_i13', ...(r() < 0.5 ? ['cls_i5'] : [])]
    case 'K59.0':
    case 'R10.4':
      return ['cls_i5']
    case 'H66.9': return r() < 0.4 ? ['cls_i1', 'cls_i2'] : []
    case 'B08.4': return ['cls_i1']
    case 'D50.9': return ['cls_i1', 'cls_i16']
    case 'E44.0': return ['cls_i1', 'cls_i16', 'cls_i17']
    case 'E66.9': return ['cls_i14', 'cls_i15']
    case 'Z71.3': return ageMonths < 24 && r() < 0.4 ? ['cls_i17'] : []
    case 'L50.9': return r() < 0.3 ? ['cls_i1'] : []
    default: return []
  }
}

/* ------------------------------------------------------------------ */
/* Phiếu kết quả xét nghiệm dạng ảnh (SVG gọn, để vừa bộ nhớ của tab)  */
/* ------------------------------------------------------------------ */

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/'/g, '&#39;')
function labSheet(o: { name: string; code: string; lab: string }, rows: Row[], patient: Patient, at: string, by: string): string {
  const h = 150 + rows.length * 26
  const d = new Date(at)
  const when = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
  const body = rows
    .map(([k, v, ref], i) => {
      const y = 132 + i * 26
      const bad = /[↑↓]|Dương|\(\+/.test(v)
      return `<text x='24' y='${y}'>${esc(k)}</text><text x='270' y='${y}' font-weight='bold'${bad ? " fill='#c0262d'" : ''}>${esc(v)}</text><text x='390' y='${y}' fill='#555'>${esc(ref)}</text>`
    })
    .join('')
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='560' height='${h}' font-family='Arial' font-size='13'><rect width='100%' height='100%' fill='#fff'/><text x='24' y='28' font-size='12' fill='#0f766e' font-weight='bold'>${esc(o.lab)}</text><text x='24' y='52' font-size='15' font-weight='bold'>${esc(o.name)}</text><text x='24' y='74' font-size='12'>Người bệnh: ${esc(patient.fullName)} · ${esc(patient.code)} · Mã phiếu ${esc(o.code)}</text><text x='24' y='92' font-size='12' fill='#444'>Trả kết quả: ${when} · Người thực hiện: ${esc(by)}</text><line x1='24' x2='536' y1='104' y2='104' stroke='#999'/><text x='24' y='${h - 14}' font-size='11' fill='#777'>Giá trị in đỏ: ngoài khoảng tham chiếu (↑ cao, ↓ thấp).</text>${body}</svg>`
  return `data:image/svg+xml;utf8,${svg.replace(/%/g, '%25').replace(/#/g, '%23').replace(/\n/g, ' ')}`
}

/* ------------------------------------------------------------------ */
/* Làm giàu lượt khám                                                  */
/* ------------------------------------------------------------------ */

const TECHNICIANS = ['KTV Phạm Văn Khoa', 'KTV Trần Thị Mỹ Duyên']
const RADIOLOGISTS = ['BS.CKI Đỗ Thành Nhân', 'BS.CKII Phạm Thu Hà']
const LAB_NOTES = ['Bé sợ kim, cần người nhà giữ khi lấy máu', 'Ưu tiên trả kết quả CRP trong 30 phút', 'Lấy mẫu phân tại nhà, mang đến trong 2 giờ', 'Không cần nhịn ăn', 'Lấy máu mao mạch đầu ngón tay']
const EXAM_NOTES = ['Mẹ hỏi chế độ ăn khi sốt, đã tư vấn', 'Đã hướng dẫn cách nhỏ mũi bằng nước muối sinh lý', 'Người nhà xin giấy nghỉ học 3 ngày', 'Đã gọi điện hỏi thăm sau 2 ngày: bé đã hết sốt', 'Hẹn gửi kết quả qua Zalo cho mẹ', 'Đã hướng dẫn kỹ thuật khí dung tại nhà']
const BOOKING_NOTES = ['Mẹ đặt qua ứng dụng, xin khám sớm', 'Đã gọi xác nhận lịch', 'Bé đi học về mới đến được, có thể trễ 15 phút']

const COMPANIES = [
  { name: 'Công ty TNHH Thương mại Dịch vụ Minh Phát', taxCode: '0315827461', address: '45 Đường số 12, Khu phố 3, TP. Hồ Chí Minh' },
  { name: 'Công ty Cổ phần Công nghệ An Khang', taxCode: '0316290538', address: 'Lầu 6, 102 Đường số 9, TP. Hồ Chí Minh' },
  { name: 'Công ty TNHH Sản xuất Bao bì Tân Tiến', taxCode: '3702418865', address: 'Lô C3, Khu công nghiệp Tân Tiến, TP. Hồ Chí Minh' },
  { name: 'Công ty TNHH Giáo dục Hoa Mai', taxCode: '0314776092', address: '8 Đường số 5, Khu dân cư Hoa Mai, TP. Hồ Chí Minh' },
]

export interface RichOptions {
  today: string
  patientOf: (id: string) => Patient | undefined
  /** Danh mục CLS nội bộ (đã gồm dịch vụ mở rộng) */
  clsCatalog: ParaclinicalServiceItem[]
}

/** Điền triệu chứng, sinh hiệu, hỏi bệnh, đơn, ghi chú; lượt đang khám / chờ khám lại điền sẵn như đang làm dở */
export function enrichExams(visits: Visit[], { today, patientOf }: Pick<RichOptions, 'today' | 'patientOf'>): Visit[] {
  // Chờ khám lại sau khi có kết quả CLS: lượt chờ khám có số thứ tự lớn nhất hôm nay (lượt chờ đầu tiên vẫn trống — E2E khám từ đầu)
  const waitingToday = visits.filter((v) => v.date === today && v.status === 'waiting').sort((a, b) => b.queueNumber - a.queueNumber)
  const reExamId = waitingToday.length >= 2 ? waitingToday[0].id : undefined
  const inProgress = visits.filter((v) => v.date === today && v.status === 'in_progress').map((v) => v.id)

  return visits.map((v) => {
    const r = rng(hash(v.id) ^ 0x5eed)
    const p = patientOf(v.patientId)
    const ageMonths = p ? ageInMonths(p.dob, v.date) : 60
    let next: Visit = { ...v }
    // Lời khai lúc tiếp nhận: mọi lượt (đặt lịch trước cũng ghi khi gọi xác nhận)
    if (!next.symptoms && v.status !== 'cancelled') next.symptoms = INTAKE[v.reason] ?? ''
    // Huyết áp: đo cho bé từ 3 tuổi
    const withBp = (vit = next.vitals) =>
      vit && ageMonths >= 36 && !vit.bpSystolic
        ? { ...vit, bpSystolic: String(Math.round(between(r, 92, 108) + Math.min(14, ageMonths / 12))), bpDiastolic: String(Math.round(between(r, 55, 66) + Math.min(8, ageMonths / 24))) }
        : vit
    // Chờ khám: điều dưỡng đã đo sinh hiệu
    if (v.status === 'waiting' && !next.vitals && p) next.vitals = basicVitals(r, p.dob, v.date)
    next.vitals = withBp()

    const exam = next.exam
    if (exam && p) {
      const code = exam.diagnoses[0]?.code ?? ''
      const signs = SIGNS[code]
      // Bác sĩ ghi triệu chứng thực thể khi khám (thay lời khai)
      if (signs && v.status !== 'registered') next.symptoms = pick(r, signs)
      let prescription = exam.prescription
      let advice = exam.advice
      if (!prescription.length) {
        const plan = rxFor(code, Math.round((Date.parse(v.date) - Date.parse(p.dob)) / 86_400_000), p.allergies ?? '')
        if (plan) {
          prescription = plan.items.map((it, i) => ({ ...it, id: `rx_${v.id}_${i}` }))
          advice = advice || plan.advice
        }
      }
      if (!advice && code === 'Z27.8') advice = 'Theo dõi tại phòng khám 30 phút sau tiêm. Có thể sốt nhẹ, sưng đau chỗ tiêm 1–2 ngày; chườm mát, uống hạ sốt khi ≥ 38,5°C.'
      if (!advice && code === 'E66.9') advice = 'Giảm đồ ngọt, nước ngọt, đồ chiên; tăng rau xanh. Vận động ít nhất 60 phút mỗi ngày, hạn chế màn hình dưới 2 giờ.'
      const riskPool = RISKS.filter((x) => !x.minMonths || ageMonths >= x.minMonths)
      const risk = r() < 0.18 ? pick(r, riskPool).note : ''
      const notes: VisitNote[] = r() < 0.2 ? [{ id: `vn_${v.id}`, text: pick(r, EXAM_NOTES), at: isoAt(v.date, v.time, 28) }] : exam.notes
      next.exam = {
        ...exam,
        otherRisk: exam.otherRisk || !!risk,
        otherRiskNote: exam.otherRiskNote || risk,
        prescription,
        advice,
        notes,
      }
    }

    // Đang khám hôm nay: bác sĩ đã hỏi bệnh, khám; lượt đầu đã có chẩn đoán + đơn (sắp hoàn thành), lượt sau còn chờ kết quả CLS
    if (inProgress.includes(v.id) && next.exam) {
      const first = inProgress.indexOf(v.id) === 0
      next.exam = {
        ...next.exam,
        prescriptionSentAt: undefined,
        prescriptionLink: undefined,
        followUpEnabled: first && next.exam.followUpEnabled,
        diagnoses: first ? next.exam.diagnoses : [],
        prescription: first ? next.exam.prescription : [],
        advice: first ? next.exam.advice : '',
        notes: [],
      }
    }
    // Chờ khám lại: đã khám lần đầu, đã có kết quả CLS, chưa chẩn đoán
    if (v.id === reExamId && p) {
      next.vitals = withBp(next.vitals ?? basicVitals(r, p.dob, v.date))
      next.startedAt = isoAt(v.date, v.time, 8)
      next.exam = {
        medicalHistory: INTAKE[v.reason] ?? v.reason,
        allergy: !!p.allergies,
        allergyNote: p.allergies ?? '',
        otherRisk: false,
        otherRiskNote: '',
        labNote: 'Bác sĩ chỉ định CLS, khám lại khi có kết quả',
        diagnoses: [],
        prescription: [],
        advice: '',
        followUpEnabled: false,
        followUpDays: 3,
        followUpDate: '',
        notes: [{ id: `vn_${v.id}`, text: 'Đã lấy mẫu, chờ kết quả CLS rồi khám lại', at: isoAt(v.date, v.time, 15) }],
      }
    }
    if (v.status === 'registered' && v.category === 'booked' && !v.note && r() < 0.35) next.note = pick(r, BOOKING_NOTES)
    return next
  })
}

function basicVitals(r: () => number, dob: string, date: string) {
  const months = ageInMonths(dob, date)
  const years = months / 12
  const h = Math.round((months < 12 ? 50 + months * 2.1 : months < 24 ? 75 + (months - 12) : 87 + (years - 2) * 6.3) * (1 + (r() * 2 - 1) * 0.03))
  const w = Math.round((months < 12 ? 3.3 + months * 0.55 : years < 10 ? 2 * years + 8 : 3 * years) * (1 + (r() * 2 - 1) * 0.07) * 10) / 10
  const t = r() < 0.4 ? 37.8 + r() * 1.1 : 36.6 + r() * 0.5
  return {
    heightCm: String(h),
    weightKg: String(w),
    temperatureC: t.toFixed(1),
    pulse: String(Math.round((months < 12 ? 128 : years < 5 ? 108 : years < 10 ? 94 : 84) + (t > 37.7 ? 10 : 0) + (r() * 10 - 5))),
    respiratoryRate: String(Math.round((months < 12 ? 38 : years < 5 ? 28 : years < 10 ? 22 : 18) + (r() * 4 - 2))),
    spo2: String(97 + Math.floor(r() * 3)),
    bmi: (w / (h / 100) ** 2).toFixed(1),
  }
}

/**
 * Chỉ định CLS theo chẩn đoán + kết quả (bảng chỉ số có giá trị bất thường hợp bệnh, ảnh CĐHA).
 * Lượt đang khám hôm nay: có phiếu đã trả kết quả, phiếu đang làm, phiếu chờ; một số phiếu gửi lab vệ tinh.
 */
export function clsOrdersFor(v: Visit, patient: Patient | undefined, opts: RichOptions): ParaclinicalOrderItem[] | null {
  if (v.serviceId === 's7') return null
  const r = rng(hash(v.id) ^ 0xc15)
  const code = mainCode(v)
  const ageMonths = patient ? ageInMonths(patient.dob, v.date) : 60
  const today = v.date === opts.today
  let ids: string[]
  if (v.status === 'done') {
    // Mấy ngày gần đây dày hơn để màn CLS (mặc định "Hôm nay") luôn có việc
    if (r() > (v.date === opts.today ? 1 : v.date >= addDays(opts.today, -2) ? 0.85 : 0.62)) return null
    ids = clsFor(code, ageMonths, v.reason, r)
    // Mấy ngày gần đây: bệnh hô hấp / tiêu hoá / sốt kéo dài thường kèm X-quang hoặc siêu âm (màn CĐHA "Hôm nay" có việc)
    if (v.date >= addDays(opts.today, -2) && ids.length && !ids.some((id) => opts.clsCatalog.find((s) => s.id === id)?.category === 'imaging')) {
      const extra = RECENT_IMAGING[code]
      if (extra) ids = [...ids, extra]
    }
  } else if (v.status === 'in_progress' && today) {
    ids = clsFor(code || guessCode(v.reason, ageMonths), ageMonths, v.reason, r)
    if (!ids.length) ids = ['cls_i1', 'cls_i2']
  } else if (v.status === 'waiting' && v.exam && today) {
    ids = clsFor(code || guessCode(v.reason, ageMonths), ageMonths, v.reason, r)
    if (!ids.length) ids = ['cls_i1', 'cls_i2']
  } else return null
  if (!ids.length) return null
  return makeOrders(v, patient, ids, code || guessCode(v.reason, ageMonths), opts, r)
}

/** Phiếu chỉ định + kết quả cho danh sách dịch vụ (dùng cho lượt khám và lượt chỉ làm CLS) */
function makeOrders(v: Visit, patient: Patient | undefined, ids: string[], code: string, opts: RichOptions, r: () => number): ParaclinicalOrderItem[] {
  const ageMonths = patient ? ageInMonths(patient.dob, v.date) : 60
  const f = flavorOf(code, r)
  const sentAt = isoAt(v.date, v.time, 12)
  // Một phần xét nghiệm đặc biệt gửi lab vệ tinh (Báo cáo CLS › Gửi ra ngoài có số liệu)
  const external = v.status === 'done' && v.visitKind !== 'Cận lâm sàng' && r() < 0.14
  const firstInProgress = v.status === 'in_progress'
  return ids.map((sid, k) => {
    let svc = opts.clsCatalog.find((s) => s.id === sid)!
    if (external && OUTSOURCE[sid]) svc = PARACLINICAL_SERVICES.find((s) => s.id === OUTSOURCE[sid]) ?? svc
    const prov = PARACLINICAL_PROVIDERS.find((x) => x.id === svc.providerId)!
    const base: ParaclinicalOrderItem = {
      id: `o_${v.id}_${k}`,
      serviceId: svc.id,
      providerId: prov.id,
      providerName: prov.name,
      providerAddress: prov.address,
      name: svc.name,
      groupLabel: svc.groupLabel,
      category: svc.category,
      unitPrice: svc.price,
      quantity: 1,
      instruction: svc.category === 'imaging' ? (sid === 'cls_i6' ? 'Chụp thẳng, tư thế đứng' : 'Nhịn ăn 2 giờ trước siêu âm') : '',
      sentAt,
    }
    // Lượt đang khám: xét nghiệm nhanh đã có kết quả, CĐHA đang làm / chờ
    if (firstInProgress) {
      const lagMin = svc.category === 'lab' ? (k === 0 ? 'done' : 'in_progress') : 'pending'
      if (lagMin !== 'done') return { ...base, resultStatus: 'waiting' as const, performStatus: lagMin as 'in_progress' | 'pending' }
    }
    const at = isoAt(v.date, v.time, svc.category === 'lab' ? 35 + k * 5 : 45)
    if (svc.category === 'lab') {
      const internal = prov.id === 'lab_internal'
      const by = internal ? pick(r, TECHNICIANS) : `KTV ${prov.name.split(' - ')[0]}`
      const rows = labRows(svc.id.startsWith('cls_m') ? sid : svc.id, f, r, ageMonths, patient?.gender ?? 'male')
      // Chỉ đính kèm ảnh SVG phiếu xét nghiệm cho 7 ngày gần đây (tránh vượt ngưỡng 3 MB localStorage; kết quả chi tiết vẫn nằm trong description)
      const attachSheet = Boolean(patient) && v.date >= addDays(opts.today, -7)
      const file: ResultFile | null = attachSheet
        ? { id: `f_${base.id}`, name: `ket-qua-${svc.id}.svg`, type: 'image/svg+xml', size: 2400, dataUrl: labSheet({ lab: internal ? 'PHÒNG KHÁM NHI KHOA · PHÒNG XÉT NGHIỆM' : prov.name.toUpperCase(), name: svc.name, code: `I${v.date.slice(2).replace(/-/g, '')}${String(v.queueNumber).padStart(3, '0')}${k}` }, rows, patient!, at, by), at }
        : null
      return { ...base, performStatus: 'done' as const, resultStatus: 'has_result' as const, result: { description: ul(rows.map(([k, v, ref]) => `${esc(k)}: <b>${esc(v)}</b>${ref ? ` (tham chiếu ${esc(ref)})` : ''}`)), conclusion: labConclusion(rows), recommendation: '', images: [], files: file ? [file] : [], updatedAt: at, by } }
    }
    const res = imagingResult(svc.id, code, r)
    const images: ResultFile[] = res.images.map((src, i) => ({ id: `im_${base.id}_${i}`, name: src.split('/').pop()!, type: 'image/svg+xml', size: 4000, dataUrl: src, at }))
    return { ...base, performStatus: 'done' as const, resultStatus: 'has_result' as const, result: { description: res.description, conclusion: res.conclusion, recommendation: res.recommendation, images, files: [], updatedAt: at, by: pick(r, RADIOLOGISTS) } }
  })
}

/** Hoá đơn điện tử cho một phần phiếu thu (cá nhân / công ty), đã phát hành với ngày trước hôm nay */
export function invoiceFor(seedKey: string, date: string, today: string, patient: Patient | undefined, wantsCompany = false): InvoiceInfo | undefined {
  const r = rng(hash(seedKey) ^ 0x1e)
  if ((r() > 0.2 && !wantsCompany) || !patient) return undefined
  const company = wantsCompany || r() < 0.45
  const c = pick(r, COMPANIES)
  const parent = patient.relative?.fullName || patient.guardianName || patient.fullName
  return {
    type: company ? 'company' : 'personal',
    name: company ? c.name : parent,
    taxCode: company ? c.taxCode : '',
    email: company ? `ketoan.${c.taxCode.slice(-4)}@example.com` : patient.email ?? '',
    phone: patient.relative?.phone || patient.phone,
    address: company ? c.address : patient.address,
    status: date < today ? 'issued' : 'not_issued',
    issuedAt: date < today ? isoAt(date, '17:30') : undefined,
  }
}

/** Liên thông đơn thuốc quốc gia (mô phỏng) và thời điểm gửi đơn cho lượt đã khám */
export function linkPrescriptions(visits: Visit[], today: string): Visit[] {
  return visits.map((v0) => {
    // Ghi chú gửi phòng xét nghiệm cho một phần lượt có chỉ định
    const v = v0.exam && !v0.exam.labNote && v0.paraclinicalOrders?.length && rng(hash(v0.id) ^ 0x1ab)() < 0.3
      ? { ...v0, exam: { ...v0.exam, labNote: pick(rng(hash(v0.id)), LAB_NOTES) } }
      : v0
    if (v.status !== 'done' || !v.exam?.prescription.length) return v
    const r = rng(hash(v.id) ^ 0x7a)
    const at = v.finishedAt ?? isoAt(v.date, v.time, 25)
    const linked = v.date < today && r() < 0.7
    return {
      ...v,
      exam: {
        ...v.exam,
        prescriptionSentAt: v.exam.prescriptionSentAt ?? (r() < 0.6 ? at : undefined),
        prescriptionLink: linked ? { code: nationalRxCode('DEMO1', r), at, by: doctorName(v.doctorId), signature: rxSignature(v.exam.prescription) } : v.exam.prescriptionLink,
      },
    }
  })
}

/**
 * Giảm giá trên một phần nhỏ phiếu thu (~8%), theo cách phòng khám nhi tư hay áp dụng: giảm công khám cho con thứ hai /
 * người nhà nhân viên, giảm xét nghiệm theo chương trình, phiếu ưu đãi trừ thẳng trên phiếu. Chỉ phiếu đã thu đủ một lần
 * (không hoàn tiền): số thu = tổng dòng sau giảm − giảm cả phiếu, như phiếu tạo ở màn Thu tiền ⇒ lượt vẫn "Đã thanh toán".
 */
export function seedDiscounts(visits: Visit[], today: string): Visit[] {
  const round1k = (n: number) => Math.round(n / 1000) * 1000
  return visits.map((v) => {
    if (v.status !== 'done' || v.paymentStatus !== 'paid' || v.date > today || v.fee <= 0) return v
    const receipts = v.payments.filter((p) => p.kind === 'payment')
    if (receipts.length !== 1 || v.payments.length !== 1 || !receipts[0].lines?.length) return v
    const p = receipts[0]
    const lines = p.lines!
    const gross = lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0)
    if (gross !== v.fee || p.amount !== gross) return v
    const r = rng(hash(v.id) ^ 0xd15c)
    if (r() >= 0.08) return v
    const ck = lines.find((l) => l.kind === 'consultation' && l.unitPrice > 0)
    const hasCls = lines.some((l) => l.kind === 'paraclinical')
    const roll = r()
    let next: ReceiptLine[] = lines
    let overall = 0
    let note: string
    if (ck && roll < 0.35) {
      next = lines.map((l) => (l === ck ? { ...l, discount: round1k(l.unitPrice * 0.1) } : l))
      note = 'Giảm 10% công khám: con thứ hai cùng gia đình'
    } else if (ck && roll < 0.5) {
      next = lines.map((l) => (l === ck ? { ...l, discount: round1k(l.unitPrice * 0.5) } : l))
      note = 'Người nhà nhân viên phòng khám: giảm 50% công khám'
    } else if (hasCls && roll < 0.75) {
      next = lines.map((l) => (l.kind === 'paraclinical' ? { ...l, discount: round1k(l.unitPrice * l.quantity * 0.1) } : l))
      note = 'Chương trình tháng: giảm 10% xét nghiệm, chẩn đoán hình ảnh'
    } else {
      overall = gross >= 200_000 ? 50_000 : 20_000
      note = `Phiếu ưu đãi khách hàng thân thiết: giảm ${overall === 50_000 ? '50.000' : '20.000'}đ`
    }
    const net = next.reduce((s, l) => s + Math.max(l.unitPrice * l.quantity - l.discount, 0), 0) - overall
    if (net <= 0 || net === gross) return v
    return { ...v, payments: [{ ...p, lines: next, discount: overall, amount: net, note: p.note ?? note }] }
  })
}

/* ------------------------------------------------------------------ */
/* Bệnh án điện tử đã lưu, nhật ký truy cập, lịch sử tải báo cáo        */
/* ------------------------------------------------------------------ */

const PERSONAL = ['Con thứ nhất, sinh thường đủ tháng, cân nặng lúc sinh 3,1 kg. Tiêm chủng đủ theo chương trình TCMR.', 'Con thứ hai, sinh mổ 38 tuần, 3,3 kg. Tiêm chủng đủ, có tiêm dịch vụ phế cầu, cúm.', 'Sinh thường 39 tuần, 2,9 kg. Bú mẹ hoàn toàn 6 tháng. Tiêm chủng đủ.']
const FAMILY = ['Chưa ghi nhận bệnh lý di truyền.', 'Bố viêm mũi dị ứng, mẹ khoẻ.', 'Mẹ hen phế quản. Anh trai khoẻ.', 'Ông nội tăng huyết áp. Bố mẹ khoẻ.']

export function savedEmrs(visits: Visit[], today: string, patientOf: (id: string) => Patient | undefined): Visit[] {
  return visits.map((v) => {
    if (v.status !== 'done' || !v.exam || v.date < addDays(today, -30) || v.date > today) return v
    const r = rng(hash(v.id) ^ 0xe3)
    // Bác sĩ lưu bệnh án ngay khi hoàn thành khám: hôm nay đủ mọi lượt đã khám (chưa ký số hết);
    // ngày trước ~9/10 lượt (còn vài lượt bác sĩ chưa kịp lưu, xem trước để trống)
    if (r() > (v.date === today ? 1 : 0.9)) return v
    const p = patientOf(v.patientId)
    const dx = v.exam.diagnoses
    const cls = (v.paraclinicalOrders ?? [])
      .filter((o) => o.resultStatus === 'has_result')
      .map((o) => `${o.name}: ${(o.result?.conclusion ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()}`)
      .join('\n')
    const start = (v.startedAt ?? isoAt(v.date, v.time)).slice(0, 16)
    const end = (v.finishedAt ?? isoAt(v.date, v.time, 25)).slice(0, 16)
    const toLocal = (iso: string) => {
      const d = new Date(iso.length === 16 ? `${iso}:00Z` : iso)
      const pad = (n: number) => String(n).padStart(2, '0')
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
    }
    const vit = v.vitals
    const signRoll = r()
    // Hôm nay: còn nhiều bệnh án chờ ký / chưa ký; tuần này phần lớn đã ký; cũ hơn gần như đã ký hết
    const signStatus: SignStatus =
      v.date === today ? (signRoll < 0.35 ? 'signed' : signRoll < 0.6 ? 'pending' : 'unsigned')
      : v.date >= addDays(today, -7) ? (signRoll < 0.62 ? 'signed' : signRoll < 0.74 ? 'pending' : 'unsigned')
      : signRoll < 0.9 ? 'signed' : signRoll < 0.94 ? 'pending' : 'unsigned'
    const savedAt = isoAt(v.date, v.time, 40)
    const emr: EmrRecord = {
      type: 'outpatient_general',
      specialty: doctorById(v.doctorId)?.specialty ?? 'Nhi tổng quát',
      createdAt: toLocal(start),
      subject: p?.insuranceNumber ? 'insurance' : 'fee',
      insuranceExpiry: p?.insuranceNumber ? `${Number(v.date.slice(0, 4)) + 1}-12-31` : '',
      referralDiagnosis: v.category === 'referral' ? dx.slice(0, 1) : [],
      admissionReason: v.reason,
      personalHistory: [pick(r, PERSONAL), v.exam.allergy ? `Dị ứng: ${v.exam.allergyNote}.` : 'Chưa ghi nhận dị ứng thuốc, thức ăn.', v.exam.otherRisk ? v.exam.otherRiskNote : ''].filter(Boolean).join(' '),
      familyHistory: pick(r, FAMILY),
      generalExam: `Tỉnh, tiếp xúc tốt. Da niêm hồng, không phù, không dấu xuất huyết.${vit ? ` Mạch ${vit.pulse} l/p, nhiệt độ ${vit.temperatureC?.replace('.', ',')}°C, nhịp thở ${vit.respiratoryRate} l/p, SpO₂ ${vit.spo2}%, cân nặng ${vit.weightKg?.replace('.', ',')} kg.` : ''}`,
      organExam: v.symptoms ?? '',
      clsSummary: cls,
      initialDiagnosis: dx,
      treatmentGiven: v.exam.prescription.map((i) => `${i.name} × ${i.days} ngày`).join('; '),
      dischargeDiagnosis: dx,
      treatFrom: toLocal(start),
      treatTo: toLocal(end),
      summary: {
        course: v.exam.medicalHistory,
        clsValue: cls,
        mainDisease: dx.slice(0, 1),
        comorbid: dx.slice(1),
        method: v.exam.prescription.length ? 'Điều trị nội khoa ngoại trú' : 'Tư vấn, theo dõi',
        dischargeState: 'Ổn định, cho về',
        plan: [v.exam.advice, v.exam.followUpEnabled && v.exam.followUpDate ? `Tái khám ngày ${v.exam.followUpDate.split('-').reverse().join('/')}` : ''].filter(Boolean).join('. '),
        films: {
          xray: String((v.paraclinicalOrders ?? []).filter((o) => /x-quang/i.test(o.name)).length || ''),
          ct: '',
          ultrasound: String((v.paraclinicalOrders ?? []).filter((o) => /siêu âm/i.test(o.name)).length || ''),
          lab: String((v.paraclinicalOrders ?? []).filter((o) => o.category === 'lab').length || ''),
          total: String((v.paraclinicalOrders ?? []).length || ''),
        },
      },
      closed: signStatus === 'signed' || r() < 0.5,
      signStatus,
      signedAt: signStatus === 'signed' ? isoAt(v.date, v.time, 55) : undefined,
      savedAt,
    }
    return { ...v, emr }
  })
}

const LOG_USERS = ['Nguyễn Đắc Nghĩa', ...DOCTORS.slice(0, 4).map((d) => `${d.title} ${d.name}`), 'Lê Thị Hồng']
const emrCode = (v: Visit) => `${v.date.slice(2, 4)}.${v.date.slice(5, 7)}.${v.date.slice(8, 10)}.${String(v.queueNumber).padStart(6, '0')}`

export function seedEmrLogs(visits: Visit[], today: string): EmrAccessLog[] {
  const logs: EmrAccessLog[] = []
  const recent = visits.filter((v) => v.status !== 'cancelled' && v.date <= today && v.date >= addDays(today, -14))
  for (const v of recent) {
    const r = rng(hash(v.id) ^ 0x10)
    const emr = v.emr
    const state = emr ? (emr.closed ? 'closed' : 'created') : 'draft'
    const sign = emr?.signStatus ?? 'unsigned'
    if (emr?.savedAt) logs.push({ id: `log_${v.id}_e`, at: emr.savedAt, user: doctorName(v.doctorId), action: 'edit', visitId: v.id, emrCode: emrCode(v), signStatus: sign, state })
    if (r() < 0.45) logs.push({ id: `log_${v.id}_v`, at: isoAt(v.date, v.time, 60 + Math.floor(r() * 300)), user: pick(r, LOG_USERS), action: 'view', visitId: v.id, emrCode: emrCode(v), signStatus: sign, state })
    if (r() < 0.12) logs.push({ id: `log_${v.id}_v2`, at: isoAt(addDays(v.date, 1 + Math.floor(r() * 3)) > today ? v.date : addDays(v.date, 1 + Math.floor(r() * 3)), '09:10', Math.floor(r() * 400)), user: pick(r, LOG_USERS), action: 'view', visitId: v.id, emrCode: emrCode(v), signStatus: sign, state })
    if (!emr && r() < 0.02) logs.push({ id: `log_${v.id}_d`, at: isoAt(v.date, v.time, 50), user: 'Nguyễn Đắc Nghĩa', action: 'delete', visitId: v.id, emrCode: emrCode(v), signStatus: 'unsigned', state: 'draft' })
  }
  const now = Date.now()
  return logs.filter((l) => Date.parse(l.at) <= now || l.at.slice(0, 10) < today).sort((a, b) => b.at.localeCompare(a.at))
}

export function seedReportDownloads(today: string): ReportDownload[] {
  const d = (n: number) => addDays(today, -n)
  const vnDate = (iso: string) => iso.split('-').reverse().join('/')
  const month = (back: number) => {
    const t = new Date(`${today}T00:00:00`)
    t.setDate(1)
    t.setMonth(t.getMonth() - back)
    const from = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-01`
    const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate()
    return { from, to: `${from.slice(0, 8)}${last}` }
  }
  const m1 = month(1)
  const rows: [string, string, string, string, string][] = [
    ['Doanh thu bán hàng', `doanh-thu-ban-hang_${m1.from}_${m1.to}.csv`, `${vnDate(m1.from)} - ${vnDate(m1.to)}`, d(3), '17:42'],
    ['Sổ khám bệnh', `so-kham-benh_${d(7)}_${d(1)}.csv`, `${vnDate(d(7))} - ${vnDate(d(1))}`, d(1), '18:05'],
    ['Chẩn đoán ICD', `chan-doan-icd_${m1.from}_${m1.to}.csv`, `${vnDate(m1.from)} - ${vnDate(m1.to)}`, d(4), '10:20'],
    ['Dịch vụ chưa thu', `dich-vu-chua-thu_${d(30)}_${d(0)}.csv`, `${vnDate(d(30))} - ${vnDate(d(0))}`, d(0), '08:15'],
    ['Báo cáo khám bệnh', `bao-cao-kham-benh_${d(14)}_${d(1)}.csv`, `${vnDate(d(14))} - ${vnDate(d(1))}`, d(2), '16:30'],
    ['Hoá đơn phòng khám', `hoa-don-phong-kham_${m1.from}_${m1.to}.csv`, `${vnDate(m1.from)} - ${vnDate(m1.to)}`, d(5), '09:05'],
    ['Đối soát thanh toán', `doi-soat-thanh-toan_${d(7)}_${d(1)}.csv`, `${vnDate(d(7))} - ${vnDate(d(1))}`, d(1), '17:55'],
    ['Báo cáo khám mới', `bao-cao-kham-moi_${m1.from}_${m1.to}.csv`, `${vnDate(m1.from)} - ${vnDate(m1.to)}`, d(6), '11:12'],
  ]
  return rows.map(([report, , rangeLabel, day, time], i) => ({
    id: `dl_seed_${i}`,
    name: `(${rangeLabel}) ${report}`,
    report,
    rangeLabel,
    fileType: 'CSV',
    at: isoAt(day, time),
    status: 'success',
    content: `﻿"Báo cáo","${report}"\n"Khoảng thời gian","${rangeLabel}"\n"Ghi chú","Bản lưu mẫu của bản demo — xuất lại ở màn báo cáo để có số liệu mới nhất"\n`,
  }))
}

export const SEED_RESULT_TEMPLATES: ResultTemplate[] = [
  { id: 'rt_sa_viem_ruot', name: 'Siêu âm bụng – viêm ruột cấp', serviceId: 'cls_i5', printTitle: 'PHIẾU KẾT QUẢ SIÊU ÂM BỤNG', description: ul(['Các quai ruột non tăng nhu động, chứa ít dịch, thành không dày.', 'Gan, lách, tuỵ không to. Không dịch tự do ổ bụng.', 'Hai thận không ứ nước.']), conclusion: '<b>Hình ảnh viêm ruột cấp.</b>' },
  { id: 'rt_sa_hach_mac_treo', name: 'Hạch mạc treo phản ứng', serviceId: 'cls_i5', printTitle: 'PHIẾU KẾT QUẢ SIÊU ÂM BỤNG', description: ul(['Vùng quanh rốn có vài hạch mạc treo hình bầu dục, rốn hạch rõ, kích thước lớn nhất … mm.', 'Quai ruột không dày thành, không dịch tự do ổ bụng.']), conclusion: '<b>Hạch mạc treo phản ứng.</b>', recommendation: 'Theo dõi lâm sàng.' },
  { id: 'rt_xq_viem_phoi', name: 'X-quang ngực – viêm phổi thuỳ', serviceId: 'cls_i6', printTitle: 'PHIẾU KẾT QUẢ X-QUANG', description: ul(['Đám mờ không đều thuỳ … phổi …, có hình phế quản hơi.', 'Không tràn dịch màng phổi, góc sườn hoành nhọn.', 'Bóng tim không to.']), conclusion: '<b>Viêm phổi thuỳ ….</b>', recommendation: 'Đối chiếu lâm sàng, chụp kiểm tra sau điều trị nếu cần.' },
  { id: 'rt_sa_phoi', name: 'Siêu âm phổi – hội chứng mô kẽ', serviceId: 'cls_i19', printTitle: 'PHIẾU KẾT QUẢ SIÊU ÂM PHỔI', description: ul(['Màng phổi trượt tốt hai bên.', 'Đường B rải rác vùng …, đông đặc nhỏ dưới màng phổi … mm.', 'Không tràn dịch màng phổi.']), conclusion: '<b>Hội chứng mô kẽ vùng ….</b>' },
  { id: 'rt_sa_hach_co', name: 'Hạch cổ viêm phản ứng', serviceId: 'cls_i20', printTitle: 'PHIẾU KẾT QUẢ SIÊU ÂM', description: ul(['Hai bên cổ có vài hạch hình bầu dục, cấu trúc rốn hạch rõ, kích thước lớn nhất … mm.', 'Không hoại tử, không vôi hoá.']), conclusion: '<b>Hạch cổ dạng viêm phản ứng.</b>', recommendation: 'Siêu âm kiểm tra sau 2–4 tuần.' },
  { id: 'rt_dien_tim_bt', name: 'Điện tim bình thường theo tuổi', serviceId: 'cls_i7', printTitle: 'PHIẾU KẾT QUẢ ĐIỆN TIM', description: ul(['Nhịp xoang đều, tần số … lần/phút.', 'Trục trung gian, PR, QRS, QTc trong giới hạn theo tuổi.']), conclusion: '<b>Điện tim trong giới hạn bình thường.</b>' },
]

/* ------------------------------------------------------------------ */
/* Hồ sơ người bệnh                                                    */
/* ------------------------------------------------------------------ */

const PATIENT_NOTES = ['Bé sợ kim tiêm, cần dỗ trước khi lấy máu', 'Gia đình muốn nhận kết quả qua Zalo', 'Mẹ làm ca tối, liên hệ số của bà ngoại sau 18 giờ', 'Có sổ tiêm chủng điện tử, đã đối chiếu', 'Hay quên lịch tái khám, nhắc trước 1 ngày']
const BLOOD = ['O+', 'O+', 'O+', 'O+', 'B+', 'B+', 'B+', 'A+', 'A+', 'AB+']
const PROVINCE_CODE: Record<string, string> = { 'TP. Hồ Chí Minh': '079', 'Tỉnh An Giang': '089', 'Tỉnh Đồng Nai': '075', 'Thành phố Hà Nội': '001', 'Tỉnh Bình Dương': '074', 'Tỉnh Long An': '080' }
const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z]/g, '')

export function enrichPatients(patients: Patient[], today: string): Patient[] {
  return patients.map((p) => {
    if (p.id === 'p_loc') return p
    const r = rng(hash(p.id) ^ 0xbb)
    const next: Patient = { ...p }
    // Số định danh cá nhân 12 số (cấp từ khi làm giấy khai sinh): mã tỉnh + giới/thế kỷ + năm sinh + 6 số
    if (!next.cccd && r() < 0.72) {
      const yy = p.dob.slice(2, 4)
      const century = Number(p.dob.slice(0, 4)) >= 2000 ? (p.gender === 'male' ? '2' : '3') : p.gender === 'male' ? '0' : '1'
      next.cccd = `${PROVINCE_CODE[p.province ?? ''] ?? '079'}${century}${yy}${String(Math.floor(r() * 1e6)).padStart(6, '0')}`
    }
    if (!next.bloodType && r() < 0.5) next.bloodType = pick(r, BLOOD)
    if (!next.email && r() < 0.35 && p.relative?.fullName) next.email = `${slug(p.relative.fullName.split(' ').slice(-1)[0])}.${slug(p.relative.fullName.split(' ')[0])}${Math.floor(r() * 90 + 10)}@example.com`
    if (!next.notes?.length && r() < 0.14) next.notes = [{ id: `pn_${p.id}`, text: pick(r, PATIENT_NOTES), at: `${addDays(today, -Math.floor(r() * 60) - 1)}T02:30:00.000Z` }]
    return next
  })
}

/* ------------------------------------------------------------------ */
/* Lượt chỉ làm CLS (bác sĩ nơi khác chỉ định, đến lab phòng khám)      */
/* ------------------------------------------------------------------ */

const CLS_ONLY_SETS: { ids: string[]; code: string; note: string }[] = [
  { ids: ['cls_i1', 'cls_i2'], code: 'B34.9', note: 'BS phòng khám khác chỉ định, mang theo giấy chỉ định' },
  { ids: ['cls_i1', 'cls_i8', 'cls_i15'], code: 'A97.0', note: 'Trạm Y tế phường giới thiệu, nghi sốt xuất huyết' },
  { ids: ['cls_i5'], code: 'R10.4', note: 'Theo giấy hẹn của bác sĩ ngoại viện' },
  { ids: ['cls_i6'], code: 'J20.9', note: 'Chụp phim theo chỉ định bác sĩ tư' },
  { ids: ['cls_i1', 'cls_i16', 'cls_i17'], code: 'D50.9', note: 'Kiểm tra định kỳ theo hẹn của bác sĩ dinh dưỡng' },
  { ids: ['cls_i18'], code: 'Z71.3', note: 'Xét nghiệm nhóm máu theo yêu cầu gia đình' },
  { ids: ['cls_i7'], code: 'Z71.3', note: 'Đo điện tim trước khi tham gia lớp bơi, thể thao ở trường' },
  { ids: ['cls_i7', 'cls_i1'], code: 'Z71.3', note: 'Khám sức khoẻ theo yêu cầu, bác sĩ tim mạch nơi khác hẹn đo điện tim' },
]

/**
 * Vài lượt chỉ làm cận lâm sàng trong 30 ngày qua (Báo cáo CLS › Nhận từ ngoài có số liệu).
 * Bé đã có hồ sơ trước ngày làm, không có lượt nào khác trong vòng 21 ngày (như lượt lịch sử).
 */
export function clsOnlyVisits(base: Visit[], patients: Patient[], opts: RichOptions & { code: (date: string, seq: number) => string }): Visit[] {
  const r = rng(0xc1a55)
  const out: Visit[] = []
  const datesOf = new Map<string, string[]>()
  for (const v of base) datesOf.set(v.patientId, [...(datesOf.get(v.patientId) ?? []), v.date])
  // 7 ngày gần đây, 1–2 lượt mỗi ngày (ngày cũ hơn đã kín lịch sử). Bé không có lượt nào khác trong 7 ngày quanh đó,
  // và cách lượt lịch sử (cũ hơn 7 ngày) ≥ 21 ngày như quy ước của dữ liệu lịch sử
  const historyEnd = addDays(opts.today, -7)
  const slots = Array.from({ length: 7 }, (_, i) => -7 + i).flatMap((offset) => (r() < 0.5 ? [offset, offset] : [offset]))
  for (const [k, offset] of slots.entries()) {
    const date = addDays(opts.today, offset)
    if (new Date(`${date}T00:00:00`).getDay() === 0) continue
    const free = patients.filter(
      (p) =>
        p.id !== 'p_loc' &&
        p.createdAt.slice(0, 10) < date &&
        (datesOf.get(p.id) ?? []).every((d) => Math.abs(Date.parse(d) - Date.parse(date)) / 86_400_000 >= (d < historyEnd ? 21 : 7)),
    )
    if (!free.length) continue
    const p = pick(r, free)
    const set = pick(r, CLS_ONLY_SETS)
    const day = [...base, ...out].filter((v) => v.date === date)
    const queue = Math.max(0, ...day.map((v) => v.queueNumber)) + 1
    const time = pick(r, ['07:15', '07:40', '09:50', '14:10', '15:20', '16:30'])
    const id = `vc${date.replace(/-/g, '')}_${k}`
    const shell: Visit = {
      id, code: opts.code(date, queue), patientId: p.id, queueNumber: queue, date, time, endTime: time,
      doctorId: DOCTORS[0].id, roomId: DOCTORS[0].defaultRoomId, serviceId: 's1', consultationFee: 0, medicationFee: 0,
      paraclinicalOrders: [], fee: 0, payments: [], paymentStatus: 'paid', status: 'done', patientType: 'returning',
      visitKind: 'Cận lâm sàng', category: 'referral', source: 'referral', reason: '', symptoms: '', note: set.note,
      createdAt: isoAt(date, time, -5), checkedInAt: isoAt(date, time, -5), startedAt: isoAt(date, time), finishedAt: isoAt(date, time, 50),
    }
    const orders = makeOrders(shell, p, set.ids, set.code, opts, r)
    const fee = orders.reduce((s, o) => s + o.unitPrice, 0)
    const daySeq = day.flatMap((v) => v.payments).filter((x) => x.code).length + 1
    const method = pick(r, ['cash', 'cash', 'transfer', 'ewallet'] as const)
    out.push({
      ...shell,
      paraclinicalOrders: orders,
      fee,
      payments: [{
        id: `pay_${id}`, kind: 'payment', amount: fee, method, at: isoAt(date, time, -3),
        code: `YMD${date.replace(/-/g, '')}${String(daySeq).padStart(8, '0')}`, cashier: 'Nguyễn Đắc Nghĩa',
        lines: orders.map((o) => ({ kind: 'paraclinical' as const, refId: o.id, name: o.name, unit: o.category === 'lab' ? 'Lần' : 'Lượt', quantity: 1, unitPrice: o.unitPrice, discount: 0 })),
      }],
    })
    datesOf.set(p.id, [...(datesOf.get(p.id) ?? []), date])
  }
  return out
}

/* ------------------------------------------------------------------ */
/* Hệ thống: nhân viên, cơ cấu tổ chức, lịch nghỉ / linh hoạt, combo    */
/* ------------------------------------------------------------------ */

const staff = (id: string, lastName: string, firstName: string, email: string, phone: string, gender: Gender, dob: string, createdAt: string, extra: Partial<StaffMember> = {}): StaffMember => ({
  id, lastName, firstName, email: `${email}@pknhi.example.com`, phone, gender, dob, role: 'member', signProvider: 'Viettel', signUsername: '', status: 'active', createdAt: `${createdAt}T08:00:00.000Z`, ...extra,
})

/** Nhân viên thêm (2 nhân viên cũ giữ nguyên): bác sĩ, điều dưỡng, kỹ thuật viên, thu ngân; 1 tài khoản đã khoá */
export const EXTRA_STAFF: StaffMember[] = [
  staff('st3', 'Phạm Thu', 'Hà', 'ha.pham', '0903118826', 'female', '1979-06-02', '2025-11-20', { role: 'admin', signUsername: 'pkn_phamthuha' }),
  staff('st4', 'Nguyễn Hoàng', 'Nam', 'nam.nguyen', '0938452210', 'male', '1985-03-17', '2025-11-20', { signUsername: 'pkn_nguyenhoangnam' }),
  staff('st5', 'Trần Minh', 'Thư', 'thu.tran', '0977315640', 'female', '1988-12-08', '2025-12-01', { signUsername: 'pkn_tranminhthu' }),
  staff('st6', 'Đỗ Thành', 'Nhân', 'nhan.do', '0918662047', 'male', '1983-08-25', '2026-01-05'),
  staff('st7', 'Võ Thị Kim', 'Oanh', 'oanh.vo', '0866204519', 'female', '1994-02-14', '2026-01-05'),
  staff('st8', 'Trần Thị Mỹ', 'Duyên', 'duyen.tran', '0352781906', 'female', '1997-10-03', '2026-03-12'),
  staff('st9', 'Lý Thanh', 'Tùng', 'tung.ly', '0789034412', 'male', '1999-05-21', '2026-06-01'),
  staff('st10', 'Huỳnh Ngọc', 'Bích', 'bich.huynh', '0898127734', 'female', '1993-07-11', '2025-12-15', { status: 'locked' }),
]

export function richOrg(now: string): Pick<SystemSettings['org'], 'specialties' | 'areas' | 'visitTypes' | 'subjects'> {
  const it = (id: string, name: string, description = ''): OrgItem => ({ id, name, description, updatedAt: now })
  return {
    specialties: [
      it('sp1', 'Nhi khoa', 'Khám và điều trị bệnh trẻ em'),
      it('sp2', 'Dinh dưỡng', 'Tư vấn dinh dưỡng, theo dõi tăng trưởng'),
      it('sp3', 'Hô hấp nhi', 'Hen, viêm tiểu phế quản, ho kéo dài'),
      it('sp4', 'Tiêu hoá nhi', 'Tiêu chảy, táo bón, đau bụng'),
      it('sp5', 'Tư vấn tiêm chủng', 'Khám sàng lọc trước tiêm'),
    ],
    areas: [
      it('ar1', 'Khu khám tầng 1', 'Tiếp đón, thu ngân, 2 phòng khám'),
      it('ar2', 'Khu khám tầng 2', 'Phòng khám dinh dưỡng, phòng tư vấn'),
      it('ar3', 'Khu cận lâm sàng', 'Phòng xét nghiệm, siêu âm, X-quang'),
      it('ar4', 'Khu theo dõi sau tiêm', 'Theo dõi 30 phút sau tiêm'),
    ],
    visitTypes: [
      it('vt1', 'Khám thường', 'Khám trong giờ hành chính'),
      it('vt2', 'Khám ngoài giờ', 'Sau 17:00 và cuối tuần'),
      it('vt3', 'Tái khám', 'Khám lại theo hẹn của bác sĩ'),
      it('vt4', 'Tư vấn trực tuyến', 'Gọi video, tối thứ 3 và thứ 5'),
      it('vt5', 'Khám sàng lọc trước tiêm', ''),
    ],
    subjects: [
      it('sj1', 'Thu phí', 'Người bệnh tự chi trả'),
      it('sj2', 'Bảo hiểm y tế', 'Trẻ dưới 6 tuổi có thẻ BHYT'),
      it('sj3', 'Bảo hiểm bảo lãnh', 'Bảo hiểm sức khoẻ tư nhân, bảo lãnh viện phí'),
      it('sj4', 'Miễn giảm', 'Con nhân viên, hộ nghèo'),
    ],
  }
}

/** Lịch nghỉ (Tết Dương lịch, một buổi hội thảo) và lịch khám linh hoạt sáng Chủ nhật — luôn ở phía trước hôm nay */
export function richSchedules(today: string): Pick<Schedules, 'leaves' | 'flexible'> {
  const t = new Date(`${today}T00:00:00`)
  const nextJan1 = `${t.getMonth() === 0 && t.getDate() === 1 ? t.getFullYear() : t.getFullYear() + 1}-01-01`
  const sundays: string[] = []
  for (let i = 1; sundays.length < 3 && i < 30; i++) {
    const d = addDays(today, i)
    if (new Date(`${d}T00:00:00`).getDay() === 0) sundays.push(d)
  }
  const seminar = addDays(today, 18)
  return {
    leaves: [
      { id: 'lv_tet', date: nextJan1, start: '00:00', end: '23:59', enabled: true },
      { id: 'lv_hoithao', date: seminar, start: '13:30', end: '17:00', enabled: true },
    ],
    flexible: sundays.map((date, i) => ({ id: `flx_${i}`, date, kind: 'exam' as const, start: '08:00', end: '11:00', perSlot: 2, slotMinutes: 15, enabled: true, fee: i === 0 ? 200_000 : undefined })),
  }
}

/** Combo xét nghiệm của lab nội bộ (combo cũ của lab vệ tinh giữ nguyên) */
export const EXTRA_COMBOS: ParaclinicalCombo[] = [
  { id: 'combo_sot_noi_bo', name: 'Sốt cấp (CTM + CRP)', providerId: 'lab_internal', items: [{ serviceId: 'cls_i1', quantity: 1 }, { serviceId: 'cls_i2', quantity: 1 }] },
  { id: 'combo_sxh', name: 'Nghi sốt xuất huyết (CTM + Dengue + men gan)', providerId: 'lab_internal', items: [{ serviceId: 'cls_i1', quantity: 1 }, { serviceId: 'cls_i8', quantity: 1 }, { serviceId: 'cls_i15', quantity: 1 }] },
  { id: 'combo_ho_kho_khe', name: 'Khò khè trẻ nhỏ (RSV + CTM + X-quang)', providerId: 'lab_internal', items: [{ serviceId: 'cls_i9', quantity: 1 }, { serviceId: 'cls_i1', quantity: 1 }, { serviceId: 'cls_i6', quantity: 1, instruction: 'Chụp thẳng' }] },
  { id: 'combo_thieu_mau', name: 'Thiếu máu, biếng ăn (CTM + Ferritin + Vitamin D)', providerId: 'lab_internal', items: [{ serviceId: 'cls_i1', quantity: 1 }, { serviceId: 'cls_i16', quantity: 1 }, { serviceId: 'cls_i17', quantity: 1 }] },
  { id: 'combo_tieu_chay', name: 'Tiêu chảy, nôn (Soi phân + Điện giải)', providerId: 'lab_internal', items: [{ serviceId: 'cls_i12', quantity: 1 }, { serviceId: 'cls_i13', quantity: 1 }] },
]

/**
 * Lịch hẹn ngày tới: đặt và trả trước từ hôm nay trở về trước (trước đây mốc tạo / thu tiền là "hôm trước ngày hẹn",
 * với hẹn xa thành ngày chưa tới).
 */
export function settleFutureBookings(visits: Visit[], today: string): Visit[] {
  const nowIso = new Date().toISOString()
  return visits.map((v) => {
    if (v.date <= today) return v
    const r = rng(hash(v.id) ^ 0xf0)
    const bookedDay = addDays(today, -Math.floor(r() * 6))
    let createdAt = isoAt(bookedDay, pick(r, ['07:12', '09:48', '12:05', '15:31', '20:16', '21:40']))
    if (bookedDay === today && createdAt > nowIso) createdAt = isoAt(addDays(today, -1), '21:40')
    const after = (ms: number) => {
      const t = new Date(Date.parse(createdAt) + ms).toISOString()
      return t > nowIso ? nowIso : t
    }
    return { ...v, createdAt, payments: v.payments.map((p) => ({ ...p, at: after(p.kind === 'refund' ? 3_600_000 : 120_000) })) }
  })
}

/** Thông tin phòng khám (Hệ thống › Thông tin phòng khám; Tổng quan › Kích hoạt đủ 3/3). Địa chỉ, số máy minh hoạ như `CLINIC`. */
export function seedClinicProfile(): ClinicProfile {
  const d = DOCTORS[0]
  return {
    clinicName: 'Phòng khám Nhi Khoa',
    phone: '0123456789',
    email: 'lienhe@pknhi.example.com',
    logo: '/demo/logo-phong-kham.svg',
    doctorName: d.name,
    practiceSince: '2008',
    specialty: 'Nhi khoa',
    examSpecialty: d.specialty,
    workplace: 'Phòng khám Nhi Khoa',
    position: 'Giám đốc chuyên môn',
    degree: d.title,
    province: 'TP. Hồ Chí Minh',
    ward: '',
    address: '18 Đường số 3, Khu phố 5',
    qualifications: ['Bác sĩ chuyên khoa II Nhi khoa', 'Chứng chỉ hành nghề khám bệnh, chữa bệnh chuyên khoa Nhi'],
    prices: [
      { name: 'Khám nhi tổng quát', price: 150_000 },
      { name: 'Khám chuyên gia', price: 300_000 },
      { name: 'Tái khám', price: 100_000 },
      { name: 'Khám ngoài giờ', price: 250_000 },
    ],
    workingHours: [
      { days: 'Thứ 2 - Thứ 6', hours: '07:30 - 11:30, 13:30 - 17:00' },
      { days: 'Thứ 7', hours: '07:30 - 11:30' },
      { days: 'Tối thứ 3, thứ 5', hours: '19:00 - 20:30 (tư vấn trực tuyến)' },
    ],
    training: [],
    introduction: 'Phòng khám chuyên khoa Nhi: khám bệnh thường gặp ở trẻ, hô hấp, tiêu hoá, dinh dưỡng, tư vấn tiêm chủng; có xét nghiệm, siêu âm, X-quang tại chỗ.',
    experience: 'Hơn 15 năm khám và điều trị bệnh nhi.',
    awards: '',
    images: [],
    status: 'draft',
  }
}
