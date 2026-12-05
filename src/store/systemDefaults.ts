import type { EInvoiceSettings, SystemSettings } from './types.js'
import { SEED_STAFF } from './seedExtras.js'
import { ROOMS } from './catalog.js'

const iso = new Date().toISOString()
const item = (id: string, name: string, description = '') => ({ id, name, description, updatedAt: iso })

export function defaultSystem(): SystemSettings {
  return {
    account: {
      email: 'quantri@phongkham.demo',
      lastName: 'Nguyễn Đắc',
      firstName: 'Nghĩa',
      signProvider: 'Viettel',
      signUsername: '',
      alwaysSignExam: false,
      requireSignRx: false,
    },
    general: {
      accountPrefix: 'pknhi',
      printTicketOnCheckIn: false,
      defaultLabId: 'lab_internal',
      rxInsuranceCode: '',
      // Bản demo: mã cơ sở giả để thử Liên thông toa thuốc (mô phỏng); phòng khám thật nhập mã Sở Y tế cấp
      rxFacilityCode: 'DEMO1',
      codePrefix: 'YMD',
      codeMinLength: 8,
    },
    org: {
      specialties: [item('sp1', 'Nhi khoa', 'Khám và điều trị bệnh trẻ em'), item('sp2', 'Dinh dưỡng')],
      areas: [item('ar1', 'Khu khám tầng 1'), item('ar2', 'Khu khám tầng 2')],
      // Cùng mã với danh mục phòng dùng ở Lễ tân / Khám bệnh (đồng bộ qua catalogSync)
      rooms: ROOMS.map((r) => item(r.id, r.name, r.floor)),
      visitTypes: [],
      subjects: [],
    },
    staff: SEED_STAFF,
    einvoice: defaultEInvoice(),
  }
}

/** Bản demo: nhà cung cấp, MST, ký hiệu giả (mô phỏng); dịch vụ y tế không chịu thuế GTGT (Luật Thuế GTGT) */
export function defaultEInvoice(): EInvoiceSettings {
  return {
    provider: 'Viettel S-Invoice',
    sellerTaxCode: '0318273645',
    sellerName: 'Công ty TNHH Phòng khám Nhi Khoa',
    templateNo: '1',
    series: `C${String(new Date().getFullYear()).slice(2)}TPK`,
    username: 'pknhi_hddt',
    issueMode: 'end_of_day',
    emailBuyer: true,
    taxRate: 'KCT',
  }
}
