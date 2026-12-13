import type { Diagnosis } from './types.js'

/**
 * Trích danh mục ICD-10 hay gặp ở phòng khám nhi (bản rút gọn cho demo, không phải danh mục đầy đủ).
 * Tên ghi đúng từng chữ theo danh mục kèm Thông tư 06/2026/TT-BYT, đối chiếu trang tra cứu icd10.kcb.vn
 * của Cục Quản lý Khám, chữa bệnh (05/12/2026).
 */
export const ICD10: Diagnosis[] = [
  { code: 'A08.4', name: 'Nhiễm trùng đường ruột do virus, không xác định' },
  // A09 là mã nhóm, không dùng ghi chẩn đoán ⇒ mã con A09.0
  { code: 'A09.0', name: 'Viêm dạ dày - ruột và/hoặc đại tràng do nhiễm trùng khác và/hoặc không xác định' },
  // A90 / A91 không còn trong danh mục ⇒ A97.x (ca ngoại trú điển hình: không có dấu hiệu cảnh báo)
  { code: 'A97.0', name: 'Bệnh sốt xuất huyết Dengue không có dấu hiệu cảnh báo' },
  { code: 'B01.9', name: 'Bệnh thủy đậu không biến chứng' },
  { code: 'B05.9', name: 'Bệnh sởi không biến chứng' },
  { code: 'B08.4', name: 'Viêm họng có mụn nước do virus đường ruột có phát ban' },
  { code: 'B09', name: 'Nhiễm virus không xác định, có biểu hiện tổn thương tại da và/hoặc niêm mạc' },
  { code: 'B34.9', name: 'Nhiễm virus, không xác định' },
  { code: 'B35.0', name: 'Bệnh nấm ở cằm và/hoặc nấm da đầu [chốc đầu]' },
  { code: 'B86', name: 'Bệnh ghẻ' },
  { code: 'D50.9', name: 'Thiếu máu thiếu sắt, không xác định' },
  { code: 'E44.0', name: 'Suy dinh dưỡng vừa do thiếu protein - năng lượng' },
  { code: 'E55.0', name: 'Bệnh còi xương, tiến triển' },
  { code: 'E66.9', name: 'Bệnh béo phì, không xác định' },
  { code: 'H10.9', name: 'Viêm kết mạc, không xác định' },
  { code: 'H65.9', name: 'Viêm tai giữa không có mủ, không xác định' },
  { code: 'H66.9', name: 'Viêm tai giữa, không xác định' },
  { code: 'J00', name: 'Viêm mũi họng cấp tính [cảm thường]' },
  { code: 'J01.9', name: 'Viêm xoang cấp tính, không xác định' },
  { code: 'J02.9', name: 'Viêm họng cấp tính, không xác định' },
  { code: 'J03.9', name: 'Viêm amydan cấp tính, không xác định' },
  { code: 'J05.0', name: 'Viêm thanh quản tắc nghẽn cấp tính [yết hầu]' },
  { code: 'J06.9', name: 'Nhiễm trùng đường hô hấp trên cấp tính, không xác định' },
  // Cúm: danh mục CLS có "Test nhanh cúm A/B" nên cần mã để ghi chẩn đoán có ICD (không phải gõ chữ tự do)
  { code: 'J10.1', name: 'Cúm với biểu hiện hô hấp khác, đã xác định được virus cúm mùa' },
  { code: 'J11.1', name: 'Cúm có biểu hiện hô hấp khác, không xác định được virus' },
  { code: 'J18.9', name: 'Viêm phổi, không xác định' },
  { code: 'J20.9', name: 'Viêm phế quản cấp tính, không xác định' },
  { code: 'J21.9', name: 'Viêm tiểu phế quản cấp tính, không xác định' },
  { code: 'J30.4', name: 'Viêm mũi dị ứng, không xác định' },
  { code: 'J35.0', name: 'Viêm amydan mạn tính' },
  { code: 'J45.9', name: 'Hen phế quản [hen suyễn] [hen], không xác định' },
  { code: 'K00.7', name: 'Hội chứng mọc răng' },
  { code: 'K12.0', name: 'Loét miệng tái phát' },
  { code: 'K21.9', name: 'Bệnh trào ngược dạ dày - thực quản không kèm viêm thực quản' },
  { code: 'K29.7', name: 'Viêm dạ dày, không xác định' },
  { code: 'K30', name: 'Rối loạn tiêu hóa chức năng [không do loét]' },
  { code: 'K40.9', name: 'Thoát vị bẹn một bên hoặc không xác định, không tắc nghẽn hoặc hoại thư' },
  { code: 'K59.0', name: 'Táo bón' },
  { code: 'L01.0', name: 'Bệnh chốc [bất kỳ vi sinh vật nào] [bất kỳ vị trí nào]' },
  { code: 'L20.9', name: 'Viêm da cơ địa, không xác định' },
  { code: 'L22', name: 'Viêm da vùng tã (bỉm) [hăm tã]' },
  { code: 'L50.9', name: 'Bệnh mày đay, không xác định' },
  { code: 'N39.0', name: 'Nhiễm trùng đường tiết niệu, vị trí không xác định' },
  { code: 'N47', name: 'Bao quy đầu dài, hẹp bao quy đầu và/hoặc thắt nghẹt bao quy đầu' },
  { code: 'P59.9', name: 'Vàng da sơ sinh, không xác định' },
  { code: 'R05', name: 'Ho' },
  { code: 'R10.4', name: 'Đau bụng khác và/hoặc không xác định' },
  { code: 'R11', name: 'Buồn nôn và/hoặc nôn' },
  { code: 'R50.9', name: 'Sốt, không xác định' },
  { code: 'R56.0', name: 'Co giật do sốt' },
  { code: 'R62.8', name: 'Phát triển sinh lý không bình thường như kỳ vọng khác' },
  { code: 'R63.0', name: 'Chán ăn [lười ăn]' },
  { code: 'T78.4', name: 'Dị ứng, không xác định' },
  { code: 'Z00.1', name: 'Khám sức khỏe thường quy cho trẻ em' },
  { code: 'Z23.8', name: 'Nhu cầu tiêm chủng phòng các bệnh nhiễm khuẩn đơn lẻ khác' },
  // Lượt tiêm theo lịch thường dùng vắc xin phối hợp (5 trong 1, 6 trong 1, MMR…) ⇒ nhóm Z27. Tên theo danh mục kèm TT 06/2026/TT-BYT
  { code: 'Z27.1', name: 'Nhu cầu tiêm chủng phòng bạch hầu - uốn ván - ho gà phối hợp [DTP]' },
  { code: 'Z27.8', name: 'Nhu cầu tiêm chủng phòng các bệnh nhiễm trùng kết hợp khác' },
  { code: 'Z71.3', name: 'Tư vấn và/hoặc theo dõi chế độ ăn uống' },
]

export const formatDiagnosis = (d: Diagnosis) => (d.code ? `(${d.code}) ${d.name}` : d.name)

/**
 * Từ quen dùng ở phòng khám nhưng không có trong tên chính thức — chỉ để ô tìm chẩn đoán gõ là ra
 * (vd "tay chân miệng" → B08.4), không hiển thị, không lưu vào bệnh án.
 */
export const ICD_SEARCH_ALIASES: Record<string, string> = {
  'A08.4': 'tiêu chảy do virus rota nôn',
  'A09.0': 'tiêu chảy nhiễm khuẩn viêm dạ dày ruột cấp',
  'A97.0': 'sốt xuất huyết dengue',
  'B01.9': 'thuỷ đậu trái rạ',
  'B08.4': 'tay chân miệng enterovirus',
  'J00': 'cảm lạnh sổ mũi',
  'J03.9': 'viêm amidan',
  'J05.0': 'croup viêm thanh quản rít',
  'J35.0': 'viêm amidan',
  'J45.9': 'suyễn',
  'K30': 'khó tiêu',
  'L01.0': 'chốc lở',
  'L50.9': 'mề đay',
  'N39.0': 'nhiễm khuẩn tiết niệu',
  'R62.8': 'chậm tăng cân chậm phát triển thể chất',
  'R63.0': 'biếng ăn',
  'Z00.1': 'khám sức khoẻ định kỳ',
}
