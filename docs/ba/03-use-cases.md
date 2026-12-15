---
id: DOC-UC-MED-001
title: Đặc tả Use Case & Màn hình Trọng tâm — Medlira Phòng khám Ngoại trú
version: 1.0.0
phase: Specification
domain: Outpatient Clinic HIS / EMR
tags: [medlira, use-case, cockburn, screen-spec, api-process]
depends_on:
  - DOC-SRS-MED-001
related_diagrams:
  - DIAG-UC-MED-001
  - DIAG-BPMN-MED-001
  - DIAG-SEQ-MED-001
author: Nguyễn Đắc Nghĩa
last_updated: 2026-12-15
---

# Đặc tả Use Case & Màn hình Trọng tâm — Medlira

## 1. Danh mục 6 Use Case Cốt lõi

| Mã UC | Tên Use Case | Phân loại | Tác nhân chính | Màn hình | Mã FR liên quan |
|---|---|---|---|---|---|
| `UC-MED-001` | Tiếp nhận người bệnh & xếp hàng đợi | Actor con người | Lễ tân | `SCR-MED-02` | `FR-REC-001`, `FR-REC-002`, `FR-REC-003` |
| `UC-MED-002` | Khám bệnh, chỉ định CLS & kê đơn ngoại trú | Actor con người | Bác sĩ | `SCR-MED-03` | `FR-EXM-001`..`FR-EXM-004` |
| `UC-MED-003` | Thực hiện & trả kết quả Cận lâm sàng | Actor con người | Kỹ thuật viên CLS | `SCR-MED-08`, `SCR-MED-09` | `FR-CLS-001`, `FR-CLS-002` |
| `UC-MED-004` | Thu tiền theo dòng, phát hành HĐĐT `🧪` & hoàn tiền | Actor con người | Thu ngân | `SCR-MED-02` | `FR-BIL-001`..`FR-BIL-003`, `FR-REC-004` |
| `UC-MED-005` | Quản lý, đóng/mở lại & ký số Bệnh án điện tử `🧪` | Actor con người | Bác sĩ | `SCR-MED-06` | `FR-EMR-001`, `FR-EMR-002` |
| `UC-MED-006` | Quản lý lịch hẹn, lịch làm việc & lịch nghỉ | Actor con người | Lễ tân | `SCR-MED-04`, `SCR-MED-05` | `FR-SCH-001`, `FR-SCH-002` |

---

## 2. Đặc tả 6 Use Case Cốt lõi (Chuẩn Cockburn)

### `UC-MED-001`: Tiếp nhận người bệnh & xếp hàng đợi

| Trường thông tin | Nội dung đặc tả |
|---|---|
| **Mã & Tên Use Case** | `UC-MED-001` — Tiếp nhận người bệnh & xếp hàng đợi |
| **Tác nhân (Actors)** | Chính: Lễ tân (hoặc Bác sĩ khi dùng nút tiếp nhận nhanh) · Phụ: Không |
| **Mô tả tóm tắt** | Lễ tân tiếp nhận người bệnh mới hoặc người bệnh cũ quay lại, kiểm tra trùng hồ sơ/lượt mở trong ngày, gán dịch vụ – bác sĩ – phòng khám và đưa vào hàng chờ khám. |
| **Trigger** | Lễ tân nhấn `"Thêm bệnh mới"` hoặc `"Thêm bệnh cũ"` trên thanh công cụ màn `SCR-MED-02`. |
| **Pre-conditions** | 1. Người dùng đang ở phiên làm việc có vai trò `Lễ tân`, `Bác sĩ` hoặc `Quản trị viên`.<br>2. Phòng khám có ít nhất 1 dịch vụ công khám và 1 bác sĩ đang hoạt động trong danh mục. |
| **Success Guarantee** | Hồ sơ người bệnh (nếu mới) được cấp mã `BN000001+`; lượt khám mới được tạo kèm STT theo ngày khám ở trạng thái `Chờ khám` (hoặc `Đang khám` / `Đã đăng ký`), tự động gửi chỉ định CLS nếu tiếp nhận có chỉ định sẵn. |
| **Minimal Guarantee** | Nếu kiểm tra trùng hoặc định dạng thất bại, không phát sinh hồ sơ hay lượt khám rác. |
| **Luồng sự kiện chính (Main Success Scenario)** | 1. Hệ thống hiển thị form tiếp nhận với ngày giờ mặc định là hiện tại và danh sách dịch vụ, bác sĩ, phòng khám đang hoạt động.<br>2. Lễ tân nhập thông tin hành chính người bệnh (họ tên, ngày sinh, giới tính, SĐT, địa chỉ, CCCD/BHYT nếu có), lý do khám và chọn dịch vụ công khám + bác sĩ/phòng.<br>3. Hệ thống kiểm tra hợp lệ các trường định danh (`BR-PAT-003`), điều kiện người thân trẻ dưới 16 tuổi (`BR-PAT-002`) và đối chiếu trùng hồ sơ (`BR-PAT-001`).<br>4. Lễ tân chọn hành động `"Tiếp nhận (Chờ khám)"` (hoặc kèm `"Thu tiền ngay"`).<br>5. Hệ thống cấp mã người bệnh mới, tính STT lượt khám theo ngày hiện tại, lưu lượt ở trạng thái `Chờ khám`, và hiển thị thông báo Toast thành công. |
| **Luồng thay thế (Alternative Flows)** | **2a. Tiếp nhận người bệnh cũ quay lại:**<br>Lễ tân mở tab Tìm người bệnh cũ → gõ tên, mã `BN` hoặc tối thiểu 3 chữ số cuối SĐT (khớp cả SĐT người bệnh và SĐT người thân) → chọn đúng hồ sơ → Hệ thống tự điền thông tin hành chính (cho phép cập nhật nếu thay đổi) → Tiếp tục bước 3.<br>**4a. Tiếp nhận lượt đã đặt lịch trước từ danh sách:**<br>Lễ tân chọn lượt trạng thái `Đã đăng ký` có ngày hẹn trùng hôm nay → nhấn `"Tiếp nhận"` → Hệ thống chuyển lượt sang `Chờ khám`, gửi ngay các chỉ định CLS gắn sẵn ở lịch hẹn sang phòng CLS (`FR-REC-003`) → Kết thúc Use Case.<br>**5a. Lễ tân chọn `"Thu tiền ngay"` lúc tiếp nhận:**<br>Hệ thống tạo lượt khám và sinh ngay phiếu thu đầu tiên theo phương thức đã chọn (`FR-BIL-001`), cập nhật trạng thái `Đã thanh toán` (hoặc `Thanh toán một phần`) → Kết thúc Use Case. |
| **Luồng ngoại lệ (Exception Flows)** | **3a. Sai định dạng CCCD / BHYT / SĐT hoặc thiếu người thân cho trẻ dưới 16 tuổi:**<br>Hệ thống hiển thị lỗi Inline Error (`ERR-PAT-001`..`ERR-PAT-004`) dưới các trường lỗi → Quay lại bước 2.<br>**3b. Phát hiện hồ sơ nghi trùng (`BR-PAT-001`) hoặc lượt đang mở trong ngày (`BR-REC-001`):**<br>Hệ thống hiển thị Inline Alert / Modal xác nhận thông tin bản ghi đang tồn tại → Lễ tân chọn mở hồ sơ/lượt có sẵn (Kết thúc Use Case) hoặc xác nhận tạo mới (Tiếp tục bước 4).<br>**4a.1. Nhấn tiếp nhận lượt đặt lịch khác ngày hôm nay (`BR-REC-002`):**<br>Hệ thống từ chối chuyển trạng thái và hiển thị Toast `ERR-REC-001` (ngày đã qua) hoặc `ERR-REC-002` (ngày tương lai) → Kết thúc Use Case. |
| **Tham chiếu** | `FR-REC-001`, `FR-REC-002`, `FR-REC-003`, `BR-PAT-001..003`, `BR-REC-001..002`, `ERR-PAT-001..004`, `ERR-REC-001..002`. |

---

### `UC-MED-002`: Khám bệnh, chỉ định CLS & kê đơn ngoại trú

| Trường thông tin | Nội dung đặc tả |
|---|---|
| **Mã & Tên Use Case** | `UC-MED-002` — Khám bệnh, chỉ định CLS & kê đơn ngoại trú |
| **Tác nhân (Actors)** | Chính: Bác sĩ · Phụ: Kỹ thuật viên CLS (nhận chỉ định) |
| **Mô tả tóm tắt** | Bác sĩ mở lượt khám trong hàng chờ, ghi nhận sinh hiệu và bệnh sử, chỉ định xét nghiệm/CĐHA (nếu cần), chẩn đoán ICD-10, kê đơn thuốc an toàn và hoàn thành lượt khám. |
| **Trigger** | Bác sĩ chọn một lượt khám từ hàng chờ trên `SCR-MED-03` và nhấn `"Khám bệnh"` (hoặc chọn trong hàng đợi bên trái phiếu khám). |
| **Pre-conditions** | 1. Người dùng đăng nhập vai trò `Bác sĩ` hoặc `Quản trị viên`.<br>2. Lượt khám đang ở trạng thái `Chờ khám` hoặc `Đang khám` (hoặc `Đã khám` khi mở xem/bổ sung). |
| **Success Guarantee** | Thông tin sinh hiệu, chẩn đoán, đơn thuốc và chỉ định CLS được lưu vào lượt khám; lượt chuyển sang trạng thái `Đã khám` kèm thời điểm kết thúc; các chỉ định CLS chưa gửi được tự động chuyển tới phòng CLS. |
| **Minimal Guarantee** | Nếu thiếu chỉ số bắt buộc hoặc bác sĩ rời trang chưa lưu, hệ thống hỏi xác nhận tránh mất dữ liệu dở dang; không đóng lượt khám khi thiếu dữ liệu bắt buộc. |
| **Luồng sự kiện chính (Main Success Scenario)** | 1. Hệ thống mở workspace phiếu khám `SCR-MED-03`, tự động điền sẵn tiền sử dị ứng từ hồ sơ người bệnh (nếu có) và hiển thị lịch sử lượt cũ ở bảng tham chiếu.<br>2. Bác sĩ nhập triệu chứng, tiền sử, các yếu tố rủi ro/dị ứng và chỉ số sinh hiệu (hệ thống tự tính BMI khi đủ chiều cao và cân nặng).<br>3. Bác sĩ chọn dịch vụ Cận lâm sàng (hoặc Combo mẫu) và nhấn `"Gửi chỉ định"` tới phòng thực hiện.<br>4. Sau khi có kết quả CLS (hoặc khám lâm sàng xong), bác sĩ chọn mã bệnh ICD-10 (hoặc chẩn đoán tự do), chọn thuốc từ danh mục, nhập liều sáng/trưa/chiều/tối + số ngày để hệ thống tính tổng số lượng (`BR-EXM-002`).<br>5. Bác sĩ nhập lời dặn/lịch tái khám và nhấn `"Hoàn thành"`.<br>6. Hệ thống kiểm tra hợp lệ điều kiện hoàn thành (`BR-EXM-001`), gửi các chỉ định CLS còn lại (nếu có), chuyển lượt sang `Đã khám` và hiển thị Toast xác nhận. |
| **Luồng thay thế (Alternative Flows)** | **4a. Bác sĩ áp dụng Đơn mẫu hoặc Sao chép đơn từ lượt khám cũ:**<br>Bác sĩ chọn đơn mẫu / lượt cũ → Hệ thống thêm các thuốc chưa có vào đơn hiện tại và chạy kiểm tra cảnh báo xung đột dị ứng + cân nặng/tuổi nhi khoa (`BR-PAT-002`, `BR-EXM-002`) → Tiếp tục bước 5.<br>**5a. Bác sĩ lưu nháp trong lúc chờ kết quả CLS hoặc in trước đơn thuốc / phiếu chỉ định:**<br>Bác sĩ nhấn `"Lưu"` (giữ lượt ở `Đang khám`) hoặc `"Xem trước / In"` / `"Gửi đơn cho NB"` (`FR-EXM-005`) → Lượt chưa đóng → Tiếp tục khám khi có kết quả. |
| **Luồng ngoại lệ (Exception Flows)** | **6a. Thiếu Chiều cao hoặc Cân nặng khi nhấn `"Hoàn thành"` (`BR-EXM-001`):**<br>Hệ thống cuộn tự động tới vùng Chỉ số sinh hiệu, tô đỏ ô còn thiếu và hiện Toast `ERR-EXM-001` → Quay lại bước 2.<br>**6b. Đã kê đơn thuốc nhưng chưa có Chẩn đoán (`BR-EXM-001`):**<br>Hệ thống cuộn tự động tới vùng Chẩn đoán và hiện Toast `ERR-EXM-002` → Quay lại bước 4.<br>**6c. Không kê thuốc và chưa nhập Chẩn đoán (khám tư vấn/chỉ làm CLS):**<br>Hệ thống bật Modal xác nhận đóng lượt không có chẩn đoán → Nếu bác sĩ xác nhận đồng ý thì đóng lượt; nếu hủy thì quay lại bước 4. |
| **Tham chiếu** | `FR-EXM-001`..`FR-EXM-004`, `BR-EXM-001`, `BR-EXM-002`, `BR-PAT-002`, `ERR-EXM-001`, `ERR-EXM-002`. |

---

### `UC-MED-003`: Thực hiện & trả kết quả Cận lâm sàng

| Trường thông tin | Nội dung đặc tả |
|---|---|
| **Mã & Tên Use Case** | `UC-MED-003` — Thực hiện & trả kết quả Cận lâm sàng (CĐHA / Xét nghiệm) |
| **Tác nhân (Actors)** | Chính: Kỹ thuật viên CLS · Phụ: Bác sĩ (xem kết quả) |
| **Mô tả tóm tắt** | KTV CLS theo dõi danh sách chỉ định đã gửi từ phòng khám/lễ tân, cập nhật trạng thái thực hiện, nhập nội dung/đính kèm ảnh hoặc PDF kết quả và trả kết quả về hồ sơ khám. |
| **Trigger** | KTV mở màn `SCR-MED-08` (CĐHA) hoặc `SCR-MED-09` (Xét nghiệm) và chọn một chỉ định cần thực hiện. |
| **Pre-conditions** | 1. Người dùng có vai trò `KTV CLS`, `Bác sĩ` hoặc `Quản trị viên`.<br>2. Chỉ định đã được gửi từ Lễ tân hoặc Bác sĩ (`sentAt` có giá trị). |
| **Success Guarantee** | Nội dung kết quả (Mô tả, Kết luận, Khuyến nghị, ảnh/tệp đính kèm) được lưu; chỉ định tự động chuyển sang trạng thái `Hoàn thành` + `Đã có kết quả` và đồng bộ ngay về `SCR-MED-03` và `SCR-MED-06`. |
| **Minimal Guarantee** | Nếu tệp đính kèm sai định dạng/vượt dung lượng hoặc thiếu nội dung bắt buộc, kết quả không bị lưu lỗi và không làm mất danh sách tệp hợp lệ trước đó. |
| **Luồng sự kiện chính (Main Success Scenario)** | 1. Hệ thống hiển thị danh sách chỉ định CLS kèm thông tin người bệnh, dịch vụ, trạng thái thực hiện và trạng thái thanh toán.<br>2. KTV chuyển trạng thái chỉ định sang `Đang thực hiện` và nhấn `"Nhập kết quả"`.<br>3. Hệ thống mở trình soạn kết quả CĐHA (hoặc hộp thoại tải tệp kết quả Xét nghiệm) kèm danh sách mẫu kết quả dựng sẵn theo dịch vụ.<br>4. KTV chọn mẫu kết quả nhanh (nếu có), chỉnh sửa Mô tả / Kết luận / Khuyến nghị và tải lên ảnh siêu âm hoặc tệp PDF kết quả.<br>5. KTV nhấn `"Lưu kết quả"`.<br>6. Hệ thống kiểm tra hợp lệ nội dung & tệp (`BR-CLS-002`), khóa chỉ định ở `Hoàn thành` (`Đã có kết quả`), đồng bộ về màn khám/EMR và báo Toast thành công. |
| **Luồng thay thế (Alternative Flows)** | **2a. Người bệnh hủy chỉ định hoặc không đến thực hiện trước khi có kết quả:**<br>KTV chọn `"Hủy chỉ định"` hoặc `"Người bệnh không đến"` → Hệ thống bật Modal xác nhận → Nếu xác nhận, chuyển trạng thái `Đã hủy`/`Người bệnh không đến` và tự động cập nhật giảm tổng phí nếu dòng đó chưa thu tiền (`BR-CLS-001`) → Kết thúc Use Case. |
| **Luồng ngoại lệ (Exception Flows)** | **2a.1. Cố hủy chỉ định đã có kết quả hoặc đã hoàn thành (`BR-CLS-001`):**<br>Hệ thống giữ nguyên trạng thái `Hoàn thành` và hiển thị Toast `ERR-CLS-001` → Kết thúc Use Case.<br>**4a. Chọn tệp sai định dạng hoặc vượt quá số lượng / dung lượng (`BR-CLS-002`):**<br>Hệ thống từ chối thêm tệp và hiển thị Toast `ERR-CLS-002` hoặc `ERR-CLS-003` → Quay lại bước 4.<br>**5a. Lưu kết quả CĐHA khi để trống đồng thời Mô tả, Kết luận và Ảnh:**<br>Hệ thống giữ nguyên hộp thoại và hiển thị Toast `ERR-CLS-004` → Quay lại bước 4. |
| **Tham chiếu** | `FR-CLS-001`, `FR-CLS-002`, `BR-CLS-001`, `BR-CLS-002`, `ERR-CLS-001..004`. |

---

### `UC-MED-004`: Thu tiền theo dòng, phát hành HĐĐT `🧪` & hoàn tiền

| Trường thông tin | Nội dung đặc tả |
|---|---|
| **Mã & Tên Use Case** | `UC-MED-004` — Thu tiền theo dòng dịch vụ, phát hành HĐĐT `🧪` & hoàn tiền |
| **Tác nhân (Actors)** | Chính: Thu ngân (hoặc Lễ tân) · Phụ: Người bệnh (thanh toán) |
| **Mô tả tóm tắt** | Thu ngân thu tiền nhiều lần theo từng dịch vụ phát sinh (công khám, từng chỉ định CLS), áp dụng giảm giá, khấu trừ tiền tạm thu, nhập thông tin HĐĐT `🧪` và xử lý hoàn tiền nếu hủy lượt/dịch vụ. |
| **Trigger** | Thu ngân nhấn `"Thu tiền"` (hoặc `"Hoàn tiền"` / `"Huỷ lượt"`) tại dòng lượt khám trên `SCR-MED-02`. |
| **Pre-conditions** | 1. Người dùng có vai trò `Thu ngân`, `Lễ tân` (chỉ thu/hủy theo quyền) hoặc `Quản trị viên`.<br>2. Lượt khám tồn tại và không ở trạng thái `Đã hủy` (khi thu tiền), hoặc còn số dư đã thu có thể hoàn (khi hoàn tiền). |
| **Success Guarantee** | Sinh phiếu thu mã `YMDyyyymmddxxxxxxxx` (hoặc phiếu hoàn âm), cập nhật chính xác tổng đã thu/còn phải thu/trạng thái thanh toán (`BR-BIL-001`), lưu kèm thông tin HĐĐT `🧪` nếu bật và cho phép in phiếu thu. |
| **Minimal Guarantee** | Chống thu trùng khi mở hộp thu từ 2 tab song song (`BR-BIL-003`); không tạo phiếu thu/phiếu hoàn nếu vi phạm điều kiện số tiền. |
| **Luồng sự kiện chính (Main Success Scenario)** | 1. Hệ thống mở Modal Thu tiền hiển thị các dòng dịch vụ chưa thu (nhóm Công khám và CLS), số tiền đã tạm thu trước (nếu có) và tổng tiền cần trả.<br>2. Thu ngân tích chọn các dịch vụ thu đợt này, nhập giảm giá theo dòng hoặc toàn phiếu (`VNĐ`/`%`), chọn phương thức thanh toán và nhập số tiền khách đưa (nếu là Tiền mặt).<br>3. Hệ thống tự động khấu trừ tạm thu (`BR-BIL-002`), tính số tiền cần trả, tiền thừa trả khách và kích hoạt nút `"Thanh toán"`.<br>4. Thu ngân nhấn `"Thanh toán"`.<br>5. Hệ thống kiểm tra lại danh sách dòng chưa bị thu ở phiếu khác (`BR-BIL-003`), sinh phiếu thu mới, cập nhật trạng thái thanh toán của lượt và mở ngay Modal Xem/In Phiếu thu (kèm mã VietQR `🧪`). |
| **Luồng thay thế (Alternative Flows)** | **2a. Người bệnh yêu cầu xuất Hóa đơn điện tử `🧪`:**<br>Thu ngân gạt bật `"Phát hành hoá đơn cho dịch vụ"` → Hệ thống mở Modal Thông tin HĐĐT (Cá nhân/Doanh nghiệp) → Thu ngân nhập tên, MST, Email, SĐT, địa chỉ và nhấn `"Lưu thông tin"` → Tiếp tục bước 3.<br>**1a. Hoàn tiền theo dòng dịch vụ (sau khi hủy lượt hoặc hoàn riêng dịch vụ chưa dùng):**<br>Thu ngân mở Modal Hoàn tiền → Hệ thống liệt kê các dòng đã thu thực (đã trừ giảm giá theo tỷ lệ `BR-BIL-002`) và gắn nhãn rõ dịch vụ đã thực hiện hay chưa → Thu ngân chọn các dòng cần hoàn và phương thức hoàn (mặc định theo phiếu thu gần nhất) → Xác nhận sinh phiếu hoàn tiền và cập nhật trạng thái `Đã hoàn tiền` (nếu hoàn hết). |
| **Luồng ngoại lệ (Exception Flows)** | **2b. Thiếu dịch vụ chọn, tiền khách đưa nhỏ hơn số cần trả, hoặc bật HĐĐT mà chưa lưu thông tin:**<br>Hệ thống hiển thị Inline Alert `ERR-BIL-001` / `ERR-BIL-002` / `ERR-BIL-003` và giữ nút `"Thanh toán"` ở trạng thái Disable → Quay lại bước 2.<br>**2a.1. Nhập sai MST / Email / SĐT hoặc bỏ trống tên trong Modal HĐĐT:**<br>Hệ thống báo Inline Error `ERR-BIL-005` dưới ô tương ứng → Quay lại bước 2a.<br>**5a. Các dòng chọn vừa bị thu ở tab/phiếu khác hoặc lượt vừa bị hủy trước khi bấm Thanh toán:**<br>Hệ thống không tạo phiếu thu trùng, hiển thị Toast `ERR-BIL-004` → Kết thúc Use Case. |
| **Tham chiếu** | `FR-BIL-001..003`, `FR-REC-004`, `BR-BIL-001..003`, `ERR-BIL-001..005`. |

---

### `UC-MED-005`: Quản lý, đóng/mở lại & ký số Bệnh án điện tử `🧪`

| Trường thông tin | Nội dung đặc tả |
|---|---|
| **Mã & Tên Use Case** | `UC-MED-005` — Quản lý, đóng/mở lại & ký số Bệnh án điện tử `🧪` |
| **Tác nhân (Actors)** | Chính: Bác sĩ · Phụ: Không |
| **Mô tả tóm tắt** | Bác sĩ rà soát hồ sơ bệnh án ngoại trú được tổng hợp tự động từ dữ liệu khám, bổ sung nội dung tổng kết, xem trước bản in A4 / xuất HTML, đóng hồ sơ và thực hiện ký số khóa vĩnh viễn. |
| **Trigger** | Bác sĩ mở một hồ sơ bệnh án trên danh sách màn `SCR-MED-06`. |
| **Pre-conditions** | 1. Người dùng có vai trò `Bác sĩ` hoặc `Quản trị viên`.<br>2. Lượt khám đã tồn tại trong hệ thống (mặc định tự sinh bản nháp EMR với mã `yy.mm.dd.000STT`). |
| **Success Guarantee** | Bệnh án được lưu kèm vết nhật ký truy cập (`view` / `edit`), cập nhật đúng trạng thái `Đã đóng` (chỉ xem) hoặc `Đã ký số` (khóa vĩnh viễn). |
| **Minimal Guarantee** | Nếu lượt khám chưa `Đã khám`, hệ thống khóa thao tác Đóng/Ký số; nếu rời trang đang sửa dở, hệ thống bật hộp thoại xác nhận giữ/bỏ thay đổi. |
| **Luồng sự kiện chính (Main Success Scenario)** | 1. Hệ thống ghi log thao tác `view`, hiển thị chi tiết bệnh án ngoại trú với các phần dữ liệu được đổ sẵn từ phiếu khám & kết quả CLS và bản xem trước A4.<br>2. Bác sĩ bổ sung đối tượng, tiền sử gia đình, khám bộ phận, tổng kết quá trình bệnh lý, phương pháp điều trị và thời gian điều trị.<br>3. Khi lượt khám đã ở trạng thái `Đã khám`, bác sĩ bật công tắc `"Đóng bệnh án"` và/hoặc `"Ký số"` rồi nhấn `"Lưu bệnh án"`.<br>4. Hệ thống kiểm tra hợp lệ thời gian điều trị và trạng thái lượt (`BR-EMR-001`), lưu bệnh án, chuyển trạng thái ký sang `Đã ký` (nếu bật Ký số `🧪`), ghi nhận `emrLogs` và báo Toast thành công. |
| **Luồng thay thế (Alternative Flows)** | **1a. Mở lại bệnh án đã đóng (chưa ký số):**<br>Bác sĩ nhấn `"Mở lại bệnh án"` trên thanh trạng thái chỉ xem → Hệ thống mở khóa cho phép chỉnh sửa, ghi nhận log chỉnh sửa và báo Toast thông tin → Tiếp tục bước 2.<br>**2a. Xuất/In Bệnh án A4:**<br>Bác sĩ nhấn `"In bệnh án"` hoặc `"Tải HTML"` → Hệ thống xuất bản in chuẩn A4 kèm số phim X-quang/siêu âm/XN đã thực hiện. |
| **Luồng ngoại lệ (Exception Flows)** | **3a. Thời gian điều trị không hợp lệ (`Điều trị đến ngày < Điều trị từ ngày`) hoặc cố Đóng/Ký khi lượt chưa hoàn thành:**<br>Hệ thống từ chối lưu và hiển thị Toast `ERR-EMR-001` hoặc `ERR-EMR-002` → Quay lại bước 2.<br>**1b. Bệnh án đã ký số trước đó:**<br>Toàn bộ các trường và công tắc bị khóa vĩnh viễn ở chế độ chỉ xem, ẩn nút `"Mở lại bệnh án"`. |
| **Tham chiếu** | `FR-EMR-001`, `FR-EMR-002`, `BR-EMR-001`, `ERR-EMR-001`, `ERR-EMR-002`. |

---

### `UC-MED-006`: Quản lý lịch hẹn, lịch làm việc & lịch nghỉ

| Trường thông tin | Nội dung đặc tả |
|---|---|
| **Mã & Tên Use Case** | `UC-MED-006` — Quản lý lịch hẹn, lịch làm việc & lịch nghỉ bác sĩ |
| **Tác nhân (Actors)** | Chính: Lễ tân (hoặc Bác sĩ) · Phụ: Không |
| **Mô tả tóm tắt** | Lễ tân đặt lịch hẹn cho khách từ các kênh (Zalo, hotline, web, tại quầy), thiết lập khung giờ làm việc cố định/linh hoạt của bác sĩ và khai báo lịch nghỉ đột xuất mà không bỏ sót các lịch hẹn bị trùng. |
| **Trigger** | Lễ tân mở màn `SCR-MED-04` (Lịch hẹn) hoặc `SCR-MED-05` (Lịch làm việc). |
| **Pre-conditions** | Người dùng đang ở vai trò `Lễ tân`, `Bác sĩ` hoặc `Quản trị viên`. |
| **Success Guarantee** | Lịch hẹn mới lưu ở trạng thái `Đã đăng ký`; khung giờ làm việc hoặc lịch nghỉ được lưu không chồng chéo và hiển thị danh sách lượt hẹn bị ảnh hưởng (nếu có) để lễ tân liên hệ dời lịch. |
| **Minimal Guarantee** | Khung giờ chồng chéo hoặc ngày quá khứ bị từ chối lưu; việc tạo lịch nghỉ tuyệt đối không tự động hủy lịch hẹn của người bệnh. |
| **Luồng sự kiện chính (Main Success Scenario)** | 1. Tại `SCR-MED-05`, Lễ tân chọn thiết lập lịch cố định theo tuần, lịch linh hoạt theo ngày hoặc lịch nghỉ.<br>2. Lễ tân nhập ngày/thứ, khung giờ bắt đầu–kết thúc, bác sĩ/phòng phụ trách và nhấn `"Lưu"`.<br>3. Hệ thống kiểm tra hợp lệ ngày (`BR-SCH-001`) và kiểm tra chồng lấn với các khung giờ đang bật khác.<br>4. Hệ thống lưu cấu hình lịch mới và hiển thị Toast xác nhận. |
| **Luồng thay thế (Alternative Flows)** | **1a. Đặt lịch hẹn trước cho người bệnh tại `SCR-MED-04` (hoặc đặt hẹn cho ngày tương lai ngay tại quầy):**<br>Lễ tân chọn khách cũ/mới, ngày giờ hẹn, nguồn tiếp nhận (Zalo/Hotline/Web/App) và lưu → Hệ thống tạo lượt trạng thái `Đã đăng ký` (`category = booked`) → Kết thúc Use Case.<br>**3a. Khai báo Lịch nghỉ trùng vào các lượt đã hẹn (`Đã đăng ký` / `Chờ khám`):**<br>Hệ thống lưu lịch nghỉ, giữ nguyên trạng thái các lượt hẹn đó và hiển thị danh sách cảnh báo các lượt bị ảnh hưởng ngay trong hộp thoại Lịch nghỉ để lễ tân chủ động gọi điện báo dời lịch. |
| **Luồng ngoại lệ (Exception Flows)** | **3b. Tạo mới lịch linh hoạt/lịch nghỉ vào ngày đã qua:**<br>Hệ thống chặn lưu và hiển thị lỗi `ERR-SCH-001` → Quay lại bước 2.<br>**3c. Khung giờ bật mới bị chồng chéo thời gian với khung giờ đang bật khác:**<br>Hệ thống chặn lưu và hiển thị cảnh báo `ERR-SCH-002` → Quay lại bước 2. |
| **Tham chiếu** | `FR-SCH-001`, `FR-SCH-002`, `BR-SCH-001`, `ERR-SCH-001`, `ERR-SCH-002`. |

---

## 3. Phụ lục: Đặc tả Control mẫu cho 2 Màn hình Trọng tâm (`m2mba.com` 8.7.2)

### 3.1 Màn hình A — Modal Thu tiền (`SCR-MED-02 · CheckoutModal`)

| STT | Tên control | Loại control | Bắt buộc | Mô tả & Quy tắc hiển thị | Mã lỗi |
|---|---|---|---|---|---|
| 1 | Bảng Dịch vụ chưa thu | Data Table + Checkbox | M (≥ 1 dòng) | Hiển thị 2 nhóm: `Công khám` và `Cận lâm sàng` (chỉ gồm các dòng chưa thanh toán và chưa hủy). Mặc định tích chọn tất cả; tích ô tiêu đề để chọn/bỏ chọn toàn bộ. Cột Đơn giá, Giảm giá, Thành tiền canh phải. | `ERR-BIL-001` |
| 2 | Giảm giá theo dòng | Numeric Input + Toggle (`VNĐ`/`%`) | O | Mặc định `0 VNĐ`. Nếu chọn `%` chặn giá trị trong khoảng `0–100`; nếu chọn `VNĐ` chặn tối đa bằng `Đơn giá × SL`. Disable khi dòng dịch vụ chưa được tích chọn. | — |
| 3 | Giảm giá dịch vụ (toàn phiếu) | Numeric Input + Toggle (`VNĐ`/`%`) | O | Mặc định `0 VNĐ`, tối đa bằng Tổng tiền các dòng đã chọn. Áp phân bổ trừ vào Công khám trước rồi tới CLS theo tỷ lệ (`BR-BIL-002`). | — |
| 4 | Đã tạm thu trước | Label (động) | — | Chỉ hiển thị khi lượt có khoản tiền tạm thu chưa gắn dòng (`prepaidCredit > 0`). Hiển thị giá trị âm canh phải để khấu trừ khỏi số cần trả. | — |
| 5 | Khách thanh toán | Numeric Input | M (nếu Tiền mặt) | Mặc định điền sẵn bằng `Khách cần trả`, tự chèn dấu `.` hàng nghìn khi nhập. Chỉ cho phép sửa khi Phương thức là `Tiền mặt`; các phương thức khác tự khóa bằng đúng `Khách cần trả`. | `ERR-BIL-002` |
| 6 | Phương thức thanh toán | Dropdown (Fix cứng) | M | Fix cứng 4 giá trị: `Ví điện tử`, `Chuyển khoản`, `Tiền mặt` (mặc định), `Thẻ`. Đổi khỏi `Tiền mặt` tự động đồng bộ `Khách thanh toán = Khách cần trả` và ẩn Tiền thừa. | — |
| 7 | Phát hành HĐĐT `🧪` & Sửa thông tin | Switch + Link | O | Mặc định `Tắt`. Khi bật lần đầu mà chưa có thông tin hóa đơn sẽ tự mở Modal Thông tin HĐĐT; hiển thị tóm tắt `Cá nhân/Doanh nghiệp · Tên · MST` ngay bên dưới. | `ERR-BIL-003`, `ERR-BIL-005` |
| 8 | Thanh toán | Primary Button | — | Disable khi không thỏa `ERR-BIL-001..003`. `onClick`: kiểm tra chống thu trùng (`BR-BIL-003`), khóa nút chống Double-click, sinh phiếu thu, hiện Toast và chuyển sang Modal Phiếu thu. | `ERR-BIL-004` |

### 3.2 Màn hình B — Phiếu khám bệnh & Kê đơn (`SCR-MED-03 · ExamWorkspace`)

| STT | Tên control | Loại control | Bắt buộc | Mô tả & Quy tắc hiển thị | Mã lỗi |
|---|---|---|---|---|---|
| 1 | Chỉ số sinh hiệu (8 ô) & BMI | Numeric Input + Label (động) | M (`Chiều cao`, `Cân nặng` khi Hoàn thành) | Gồm Chiều cao (cm), Cân nặng (kg), Nhiệt độ, Huyết áp (tâm thu/tâm trương), Mạch, Nhịp thở, SpO2. BMI tự động tính và hiển thị dạng Label làm tròn 1 chữ số thập phân khi có Chiều cao & Cân nặng. | `ERR-EXM-001` |
| 2 | Yếu tố rủi ro / Dị ứng | Checkbox + Textbox | O | Tự động đánh dấu và điền sẵn nếu hồ sơ người bệnh đã có tiền sử dị ứng. Nội dung được gộp tự động với hồ sơ để cảnh báo khi kê thuốc (`BR-EXM-002`). | — |
| 3 | Chỉ định Cận lâm sàng & Combo | Searchable Modal + Table | O | Cho chọn dịch vụ đơn lẻ hoặc Combo từ danh mục nội bộ/đối tác ngoài. Hiển thị trạng thái `Chờ gửi / Chờ KQ / Đã có KQ`; giữ nguyên KQ cũ khi cập nhật danh sách (`mergeOrderStatus`). | — |
| 4 | Chẩn đoán (ICD-10) | Searchable Multi-select | C (M khi đã kê đơn) | Cho phép tìm theo mã hoặc tên bệnh tiếng Việt trong danh mục ICD-10 hoặc tự nhập chẩn đoán ngoài danh mục. Bắt buộc có ít nhất 1 chẩn đoán trước khi hoàn thành nếu đơn đã có thuốc (`BR-EXM-001`). | `ERR-EXM-002` |
| 5 | Bảng Kê đơn thuốc & Số lượng | Data Table + Numeric Inputs | O | Cho chọn thuốc từ danh mục, nhập liều 4 buổi (`Sáng/Trưa/Chiều/Tối`) + `Số ngày` (mặc định tối đa `30`). Cột `Số lượng` tự tính theo `BR-EXM-002` nhưng cho phép bác sĩ sửa tay. Cảnh báo ngay nếu trùng dị ứng hoặc thiếu cân nặng/bố mẹ (`< 72 tháng`). | `ERR-EXM-004` |
| 6 | Hoàn thành | Primary Button | — | Chỉ hiển thị/Enable khi vai trò có quyền khám và lượt chưa bị hủy. `onClick`: kiểm tra `BR-EXM-001`, tự gửi các chỉ định CLS chưa gửi, đóng lượt sang `Đã khám` và hiện Toast. | `ERR-EXM-001`, `ERR-EXM-002` |
