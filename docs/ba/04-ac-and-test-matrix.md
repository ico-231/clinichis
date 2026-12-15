---
id: DOC-TC-MED-001
title: User Story, Acceptance Criteria, Test Case & Ma trận Truy vết (RTM) — Medlira
version: 1.0.0
phase: Verification
domain: Outpatient Clinic HIS / EMR
tags: [medlira, user-story, gherkin, test-case, uat, rtm]
depends_on:
  - DOC-SRS-MED-001
  - DOC-UC-MED-001
author: Nguyễn Đắc Nghĩa
last_updated: 2026-12-15
---

# User Story, Acceptance Criteria, Test Case & RTM — Medlira

## 1. Thông tin Đợt Kiểm thử / UAT & Dữ liệu Mồi (Seed Data)

- **Phiên bản đối chiếu:** Medlira Portfolio v2.0 (`clinichis`, nhánh `ui/2026-11`).
- **Môi trường kiểm thử:** Trình duyệt Chrome / Microsoft Edge bản mới nhất, độ phân giải `1440×900`, chế độ phiên Demo (`sessionStorage`).
- **Dữ liệu mồi chuẩn (Seed Data):**
  - Tài khoản vai trò: `admin`, `reception`, `doctor`, `cashier`, `technician`.
  - Người bệnh mẫu: `NB-NHI` (trẻ 4 tuổi — 48 tháng, có mẹ Nguyễn Thị A đi cùng, dị ứng `Penicillin`), `NB-LON` (người lớn 28 tuổi, không dị ứng, số dư cần thu `0đ` hoặc có công khám `200.000đ` + Siêu âm `250.000đ`).
  - Cấu hình Hệ thống: `Mã liên thông cơ sở = DEMO1` (và kịch bản xóa rỗng mã để kiểm thử lỗi `ERR-EXM-003`).
- **Tiêu chí đạt nghiệm thu (Exit Criteria):** 100% Test Case mức `Must` (Happy, Boundary, Negative, Security/Role) đạt `Pass`; không phát sinh thu trùng tiền, sai công nợ hoặc mất dấu vết bệnh án đã ký.

---

## 2. User Story (INVEST) & Acceptance Criteria (Gherkin)

### `US-MED-001` — Tiếp nhận người bệnh nhi & cảnh báo trùng thông minh
> **Story:** Là **Lễ tân phòng khám**, tôi muốn **tiếp nhận nhanh người bệnh mới/cũ kèm kiểm tra trùng hồ sơ, trùng lượt mở và quy tắc người thân trẻ nhỏ**, để **cấp đúng STT vào phòng khám mà không tạo hồ sơ rác hay thu trùng công khám**. *(Tham chiếu: `FR-REC-001`, `FR-REC-002`, `SCR-MED-02`, `BR-PAT-001..003`, `BR-REC-001`)*

| Mã AC | Loại kịch bản | Đặc tả Gherkin (`Given / When / Then`) |
|---|---|---|
| `AC-001-1` | **Happy Path** *(Trẻ dưới 16 tuổi có đủ người thân)* | **Given** Lễ tân đang ở form Tiếp nhận người bệnh mới (`SCR-MED-02`).<br>**When** Lễ tân nhập họ tên `"Trần Gia Bảo"`, ngày sinh cách ngày khám `10 năm`, chọn giới tính Nam, nhập đủ thông tin người thân (`"Trần Văn B"`, SĐT `"0912345678"`), chọn dịch vụ & bác sĩ rồi nhấn `"Tiếp nhận"`.<br>**Then** Hệ thống tạo hồ sơ người bệnh mã `BNxxxxxx`, tạo lượt khám trạng thái `Chờ khám` với STT tăng dần theo ngày hiện tại và hiện Toast xác nhận tiếp nhận thành công. |
| `AC-001-2` | **Edge Case / Boundary** *(Gia đình dùng chung SĐT nhưng khác tên)* | **Given** Hệ thống đã có hồ sơ `"Trần Gia Bảo"` dùng SĐT `"0912345678"`.<br>**When** Lễ tân tạo hồ sơ mới cho em gái `"Trần Bảo Ngọc"`, cùng SĐT `"0912345678"` và nhấn lưu.<br>**Then** Hệ thống **không** coi là hồ sơ trùng (`BR-PAT-001`), cho phép tạo hồ sơ mới bình thường, và khi gõ `"5678"` ở ô tìm người bệnh cũ sẽ hiển thị cả hai hồ sơ để chọn. |
| `AC-001-3` | **Negative / Error** *(Trẻ 15 tuổi 11 tháng thiếu thông tin người thân)* | **Given** Lễ tân đang tạo hồ sơ người bệnh có tuổi tại ngày khám là `15 tuổi 11 tháng` (`< 16 tuổi`).<br>**When** Lễ tân để trống phần thông tin người thân và nhấn `"Tiếp nhận"`.<br>**Then** Hệ thống chặn lưu, giữ nguyên dữ liệu đã nhập và hiển thị Inline Error `ERR-PAT-003`: `"Người bệnh dưới 16 tuổi cần thông tin người thân"`. |

---

### `US-MED-002` — Hoàn thành khám bệnh & kiểm soát an toàn kê đơn
> **Story:** Là **Bác sĩ khám ngoại trú**, tôi muốn **hệ thống tự động kiểm tra sinh hiệu bắt buộc, chẩn đoán gắn với đơn thuốc và cảnh báo dị ứng/nhi khoa trước khi đóng lượt**, để **đảm bảo đơn thuốc an toàn và đúng quy định Bộ Y tế**. *(Tham chiếu: `FR-EXM-001..004`, `SCR-MED-03`, `BR-EXM-001..002`, `BR-PAT-002`)*

| Mã AC | Loại kịch bản | Đặc tả Gherkin (`Given / When / Then`) |
|---|---|---|
| `AC-002-1` | **Happy Path** *(Đủ sinh hiệu, ICD-10 và đơn thuốc hợp lệ)* | **Given** Bác sĩ đang mở lượt khám `Đang khám` trên `SCR-MED-03`.<br>**When** Bác sĩ nhập Chiều cao `110 cm`, Cân nặng `18 kg`, chọn ICD-10 `J06.9`, kê `Paracetamol 250mg` (Sáng 1, Chiều 1 × `5` ngày) và nhấn `"Hoàn thành"`.<br>**Then** Hệ thống tính số lượng `10 Gói`, cập nhật lượt sang `Đã khám`, tự động gửi các chỉ định CLS chưa gửi (nếu có) và hiển thị Toast hoàn thành khám. |
| `AC-002-2` | **Edge Case / Boundary** *(Làm tròn số thực dấu phẩy động khi tính thuốc)* | **Given** Bác sĩ đang kê thuốc trong đơn trên `SCR-MED-03`.<br>**When** Bác sĩ nhập liều `0,2` viên/lần × `3` buổi/ngày × `5` ngày.<br>**Then** Hệ thống tính tổng số lượng chính xác là `3` viên (không bị sai số thành `4` viên do biểu diễn số thực). |
| `AC-002-3` | **Negative / Error** *(Đã kê thuốc nhưng chưa nhập Chẩn đoán)* | **Given** Phiếu khám đã nhập đủ Chiều cao, Cân nặng và có ít nhất 1 thuốc trong đơn nhưng chưa có Chẩn đoán.<br>**When** Bác sĩ nhấn `"Hoàn thành"`.<br>**Then** Hệ thống giữ nguyên lượt ở trạng thái `Đang khám`, cuộn tự động tới vùng Chẩn đoán và hiển thị Toast `ERR-EXM-002`. |

---

### `US-MED-003` — Trả kết quả CLS & khóa hủy chỉ định đã có kết quả
> **Story:** Là **Kỹ thuật viên Cận lâm sàng**, tôi muốn **nhập kết quả kèm ảnh/PDF theo mẫu chuẩn và khóa chặt các chỉ định đã trả kết quả**, để **bác sĩ xem được kết quả ngay và tránh hủy nhầm dịch vụ đã làm**. *(Tham chiếu: `FR-CLS-001`, `FR-CLS-002`, `SCR-MED-08`, `SCR-MED-09`, `BR-CLS-001`, `BR-CLS-002`)*

| Mã AC | Loại kịch bản | Đặc tả Gherkin (`Given / When / Then`) |
|---|---|---|
| `AC-003-1` | **Happy Path** *(Lưu kết quả CĐHA kèm ảnh hợp lệ)* | **Given** KTV mở trình soạn kết quả CĐHA cho một chỉ định đang ở trạng thái `Đang thực hiện`.<br>**When** KTV chọn mẫu kết quả, tải lên `1` ảnh JPG và nhấn `"Lưu kết quả"`.<br>**Then** Hệ thống nén ảnh (cạnh dài `<= 960px`), chuyển chỉ định sang `Hoàn thành` + `Đã có kết quả`, đồng bộ ngay kết quả sang phiếu khám của bác sĩ và hiện Toast thành công. |
| `AC-003-2` | **Edge Case / Boundary** *(Chạm giới hạn 5 tệp / PDF 2MB)* | **Given** Phiếu kết quả Xét nghiệm đã đính kèm `5` tệp PDF hợp lệ (mỗi tệp `<= 2MB`, tổng trong hạn mức `2,5MB`).<br>**When** KTV chọn tải thêm tệp thứ `6`.<br>**Then** Hệ thống từ chối nạp tệp thứ `6`, giữ nguyên `5` tệp hợp lệ đã có và hiển thị Toast `ERR-CLS-003`. |
| `AC-003-3` | **Negative / Error** *(Cố hủy chỉ định đã có kết quả)* | **Given** Chỉ định siêu âm đã lưu kết quả (`Hoàn thành` + `Đã có kết quả`).<br>**When** KTV chọn thao tác chuyển chỉ định đó sang `Đã hủy` hoặc `Người bệnh không đến`.<br>**Then** Hệ thống không thay đổi trạng thái chỉ định, giữ nguyên phí dịch vụ và hiển thị Toast `ERR-CLS-001`. |

---

### `US-MED-004` — Thu tiền nhiều lần, phân bổ giảm giá & hoàn tiền từng dòng
> **Story:** Là **Thu ngân phòng khám**, tôi muốn **thu tiền tách đợt (công khám trước, CLS phát sinh sau), trừ đúng khoản tạm thu/giảm giá và hoàn tiền theo từng dòng dịch vụ**, để **doanh thu và công nợ luôn khớp chính xác tuyệt đối**. *(Tham chiếu: `FR-BIL-001..003`, `SCR-MED-02`, `BR-BIL-001..003`)*

| Mã AC | Loại kịch bản | Đặc tả Gherkin (`Given / When / Then`) |
|---|---|---|
| `AC-004-1` | **Happy Path** *(Thu bổ sung chỉ định CLS phát sinh sau khi đã thu công khám)* | **Given** Lượt khám đã thu Công khám (`200.000đ`) ở phiếu thu thứ 1, sau đó bác sĩ chỉ định thêm Siêu âm (`250.000đ`).<br>**When** Thu ngân mở Modal Thu tiền trên `SCR-MED-02`, chọn dòng Siêu âm, chọn `Chuyển khoản` và nhấn `"Thanh toán"`.<br>**Then** Modal chỉ hiển thị dòng Siêu âm chưa thu (`250.000đ`), sinh phiếu thu thứ 2 mã `YMDyyyymmddxxxxxxxx`, và chuyển trạng thái lượt từ `Thanh toán một phần` sang `Đã thanh toán`. |
| `AC-004-2` | **Edge Case / Boundary** *(Lượt miễn phí 0đ & Hoàn tiền giữ lại dịch vụ đã làm)* | **Given** Lượt khám đã thu Công khám (`200.000đ`) và Xét nghiệm (`300.000đ`, đã có kết quả), sau đó người bệnh hủy lượt trước khi vào khám.<br>**When** Thu ngân chọn hoàn tiền chỉ tích dòng Công khám (giữ lại dòng Xét nghiệm đã làm).<br>**Then** Hệ thống sinh phiếu hoàn `-200.000đ`, ghi nhận số thu thuần còn lại `300.000đ` và đánh dấu rõ dịch vụ Xét nghiệm đã thực hiện. |
| `AC-004-3` | **Negative / Error** *(Tiền mặt đưa thiếu hoặc thu trùng giữa 2 tab)* | **Given** Khách cần trả `250.000đ` bằng Tiền mặt trong Modal Thu tiền.<br>**When** Thu ngân nhập số tiền khách đưa là `249.000đ`.<br>**Then** Hệ thống hiển thị Inline Alert `ERR-BIL-002`: `"Khách thanh toán chưa đủ số tiền cần trả"` và giữ nút `"Thanh toán"` ở trạng thái Disable. |

---

### `US-MED-005` — Đóng, mở lại & ký số khóa vĩnh viễn Bệnh án điện tử
> **Story:** Là **Bác sĩ điều trị**, tôi muốn **đóng bệnh án sau khi hoàn tất khám (cho phép mở lại có ghi vết nếu cần sửa) và ký số khóa vĩnh viễn hồ sơ hoàn chỉnh**, để **đáp ứng tính toàn vẹn hồ sơ bệnh án điện tử**. *(Tham chiếu: `FR-EMR-001`, `FR-EMR-002`, `SCR-MED-06`, `BR-EMR-001`)*

| Mã AC | Loại kịch bản | Đặc tả Gherkin (`Given / When / Then`) |
|---|---|---|
| `AC-005-1` | **Happy Path** *(Đóng rồi Mở lại bệnh án chưa ký)* | **Given** Lượt khám đã ở trạng thái `Đã khám` và bệnh án đã bật Đóng (chưa Ký số).<br>**When** Bác sĩ mở chi tiết bệnh án trên `SCR-MED-06` và nhấn `"Mở lại bệnh án"`.<br>**Then** Bệnh án chuyển về trạng thái cho phép chỉnh sửa, hệ thống ghi nhận bản ghi nhật ký truy cập mới và hiện Toast `"Đã mở lại bệnh án"`. |
| `AC-005-2` | **Edge Case / Boundary** *(Ký số khóa vĩnh viễn sau khi hoàn thành khám)* | **Given** Bệnh án thuộc lượt `Đã khám`, bác sĩ bật công tắc `"Ký số"` và thời gian điều trị hợp lệ (`Đến ngày >= Từ ngày`).<br>**When** Bác sĩ nhấn `"Lưu bệnh án"`.<br>**Then** Trạng thái ký chuyển sang `Đã ký`, toàn bộ trường dữ liệu bị khóa vĩnh viễn ở chế độ chỉ xem và ẩn nút `"Mở lại bệnh án"`. |
| `AC-005-3` | **Negative / Error** *(Cố đóng/ký khi lượt khám đang dở)* | **Given** Lượt khám vẫn đang ở trạng thái `Đang khám` (chưa bấm Hoàn thành khám).<br>**When** Bác sĩ mở `SCR-MED-06` và thử bật Đóng hoặc Ký số bệnh án.<br>**Then** Hệ thống khóa công tắc kèm gợi ý `ERR-EMR-002` và không cho lưu trạng thái Đóng/Ký số. |

---

## 3. Bộ Test Case / Kịch bản UAT Chi tiết (`TC-MED-001..016`)

| Mã TC | Mã FR / UC / BR / ERR | Loại Test | Tên kịch bản | Điều kiện & Test Data cụ thể | Các bước thực hiện | Kết quả mong đợi (3 tầng: UI · DB/Store · Tác dụng phụ) | Trạng thái |
|---|---|---|---|---|---|---|---|
| `TC-MED-001` | `FR-REC-001`, `UC-MED-001`, `BR-PAT-003` | Positive | Tiếp nhận mới thành công với đủ dữ liệu hợp lệ | Vai trò `Lễ tân`; Tên `"Lê Minh Anh"`, NS `1996-05-10`, SĐT `0901234567`, CCCD `079096001234`, DV `Khám Nhi (200.000đ)` | 1. Mở `SCR-MED-02` → `"Thêm bệnh mới"`.<br>2. Nhập đủ Test Data.<br>3. Nhấn `"Tiếp nhận"`. | 1. UI hiện Toast thành công.<br>2. Tạo `Patient` mã `BNxxxxxx` + `Visit` trạng thái `Chờ khám`, STT tăng +1.<br>3. Ghi `checkedInAt`, trạng thái TT `Chưa thanh toán`. | Not Run |
| `TC-MED-002` | `FR-REC-001`, `BR-PAT-002`, `ERR-PAT-003` | Boundary / Negative | Chặn tạo hồ sơ trẻ 15 tuổi 11 tháng thiếu người thân | NS cách ngày khám `15 năm 11 tháng`; khối người thân để trống | 1. Mở form Thêm bệnh mới.<br>2. Nhập ngày sinh Test Data, bỏ trống người thân.<br>3. Nhấn lưu. | 1. UI hiện Inline Error `"Người bệnh dưới 16 tuổi cần thông tin người thân"`.<br>2. Không tạo bản ghi `Patient` hoặc `Visit`.<br>3. Giữ nguyên dữ liệu đã gõ trên form. | Not Run |
| `TC-MED-003` | `FR-REC-002`, `BR-PAT-001` | Boundary | Phân biệt trùng hồ sơ vs dùng chung SĐT gia đình | Đã có `"Nguyễn Văn A"` (`1990-01-01`, SĐT `0988777666`) | 1. Tạo `"Nguyễn Văn B"` cùng SĐT `0988777666`.<br>2. Tạo `"Nguyễn Văn A"` cùng SĐT `0988777666`. | 1. Trường hợp (1) lưu thẳng không báo trùng.<br>2. Trường hợp (2) bật cảnh báo nghi trùng hồ sơ.<br>3. Ô tìm kiếm gõ `666` ra cả 2 hồ sơ. | Not Run |
| `TC-MED-004` | `FR-REC-003`, `BR-REC-002`, `ERR-REC-002` | Negative | Chặn tiếp nhận lượt đặt lịch ngày tương lai | Lượt `Đã đăng ký` có ngày hẹn = `Hôm nay + 1 ngày` | 1. Mở `SCR-MED-02` hoặc `SCR-MED-04`.<br>2. Chọn thao tác `"Tiếp nhận"` trên lượt ngày mai. | 1. UI hiện Toast `ERR-REC-002` nhắc hủy lịch và tạo lượt hôm nay.<br>2. Trạng thái lượt giữ nguyên `Đã đăng ký`.<br>3. Không thêm vào hàng chờ hôm nay. | Not Run |
| `TC-MED-005` | `FR-EXM-002`, `BR-EXM-001`, `ERR-EXM-001` | Negative | Chặn hoàn thành khám khi thiếu Cân nặng | Lượt `Đang khám`; đã nhập `Chiều cao = 120`, để trống `Cân nặng` | 1. Mở `SCR-MED-03`.<br>2. Xóa trống Cân nặng.<br>3. Nhấn `"Hoàn thành"`. | 1. UI tự cuộn tới Sinh hiệu, tô viền đỏ ô Cân nặng, hiện Toast `ERR-EXM-001`.<br>2. Lượt giữ nguyên `Đang khám`.<br>3. Chưa ghi `finishedAt`. | Not Run |
| `TC-MED-006` | `FR-EXM-002`, `BR-EXM-001`, `ERR-EXM-002` | Negative | Chặn hoàn thành khám khi có đơn thuốc nhưng thiếu Chẩn đoán | Đủ Chiều cao/Cân nặng; kê `1` thuốc; danh sách ICD-10 trống | 1. Thêm 1 thuốc vào đơn.<br>2. Không chọn Chẩn đoán.<br>3. Nhấn `"Hoàn thành"`. | 1. UI cuộn tới Chẩn đoán, hiện Toast `ERR-EXM-002`.<br>2. Lượt giữ ở `Đang khám`.<br>3. Dữ liệu thuốc nháp không bị xóa mất. | Not Run |
| `TC-MED-007` | `FR-EXM-004`, `BR-EXM-002` | Boundary | Kiểm tra làm tròn số lượng thuốc với liều thập phân | Thuốc có `Sáng = 0,2`, `Trưa = 0,2`, `Chiều = 0,2`, `Số ngày = 5` | 1. Thêm thuốc vào đơn.<br>2. Nhập liều và số ngày theo Test Data. | 1. UI hiển thị tổng số lượng = `3` (không thành `4`).<br>2. Dòng diễn giải in đơn khớp chuẩn TT 26/2025. | Not Run |
| `TC-MED-008` | `FR-EXM-005`, `BR-EXM-003`, `ERR-EXM-004` | Positive & Stale | Kiểm tra gửi đơn & phát hiện sửa đơn (`stale`) | Trẻ `48 tháng`, đủ Cân nặng `16kg`, Người thân `"Mẹ A"`, Mã cơ sở `DEMO1`, đủ Chẩn đoán & Thuốc | 1. Nhấn `"Liên thông đơn thuốc"`.<br>2. Sau khi thành công, sửa tăng `Số ngày` thuốc thêm `1`. | 1. Bước 1 hiện badge mã 14 ký tự `DEMO1xxxxxxx-c`.<br>2. Bước 2 chữ ký đơn thay đổi → badge chuyển cảnh báo `"Đã sửa sau khi liên thông"`. | Not Run |
| `TC-MED-009` | `FR-CLS-002`, `UC-MED-003`, `BR-CLS-002`, `ERR-CLS-002` | Negative | Từ chối tệp kết quả CLS sai định dạng & vượt 2MB | Tệp `.docx` hoặc tệp `.pdf` dung lượng `2,1MB` | 1. Mở Modal trả kết quả XN trên `SCR-MED-09`.<br>2. Tải lên lần lượt 2 tệp lỗi. | 1. UI hiện Toast `ERR-CLS-002` (với `.docx`) và `ERR-CLS-003` (với PDF `>2MB`).<br>2. Không thêm tệp vào danh sách kết quả. | Not Run |
| `TC-MED-010` | `FR-CLS-001`, `BR-CLS-001`, `ERR-CLS-001` | Negative | Khóa hủy chỉ định CLS đã trả kết quả | Chỉ định Siêu âm đang ở trạng thái `Hoàn thành` (`has_result`) | 1. Chọn chỉ định trên `SCR-MED-08`.<br>2. Bấm hủy hoặc đổi về `Người bệnh không đến`. | 1. UI hiện Toast `ERR-CLS-001`.<br>2. Trạng thái giữ nguyên `Hoàn thành`.<br>3. Tổng phí `fee` của lượt không giảm. | Not Run |
| `TC-MED-011` | `FR-BIL-001`, `UC-MED-004`, `BR-BIL-002` | Positive | Phân bổ giảm giá toàn phiếu & khấu trừ tạm thu trước | Công khám `200.000đ` + Siêu âm `300.000đ`; Giảm giá toàn phiếu `250.000đ`; Tạm thu trước `100.000đ` | 1. Mở Modal Thu tiền.<br>2. Chọn cả 2 dòng, nhập giảm giá toàn phiếu `250.000đ`.<br>3. Nhấn `"Thanh toán"`. | 1. Cần trả hiển thị `150.000đ`.<br>2. Sinh phiếu thu `150.000đ` + trừ `100.000đ` tạm thu.<br>3. Nếu hoàn toàn phần sau đó: dòng Công khám giá trị hoàn `0đ` (vì giảm 250k đã trừ hết 200k công khám trước), dòng Siêu âm còn `250.000đ`. | Not Run |
| `TC-MED-012` | `FR-BIL-001`, `BR-BIL-003`, `ERR-BIL-004` | Concurrency / Negative | Chặn thu trùng khi mở hộp Thu tiền song song | Mở sẵn Modal Thu tiền ở Tab A; ở Tab B đã thu xong Công khám `200.000đ` | 1. Quay lại Tab A chưa reload.<br>2. Nhấn `"Thanh toán"` trên Modal đã mở sẵn. | 1. UI hiện Toast `ERR-BIL-004` báo dịch vụ đã được thu.<br>2. Không sinh phiếu thu thứ 2 trùng lặp.<br>3. Tổng `paidAmount` giữ nguyên `200.000đ`. | Not Run |
| `TC-MED-013` | `FR-BIL-002`, `ERR-BIL-005` | Negative | Kiểm tra validate Thông tin HĐĐT Doanh nghiệp | Chuyển tab `Doanh nghiệp`; nhập MST `12345` (thiếu số), để trống Tên công ty | 1. Bật công tắc HĐĐT.<br>2. Nhập Test Data và nhấn `"Lưu thông tin"`. | 1. UI viền đỏ ô MST & Tên công ty, hiện lỗi nguyên văn `ERR-BIL-005`.<br>2. Không đóng Modal HĐĐT; nút Thanh toán ở Modal cha giữ Disable. | Not Run |
| `TC-MED-014` | `FR-EMR-002`, `UC-MED-005`, `BR-EMR-001`, `ERR-EMR-002` | Security / Lifecycle | Khóa ký số khi chưa hoàn thành khám & khóa vĩnh viễn sau khi ký | Lượt A đang `Đang khám`; Lượt B đã `Đã khám` | 1. Mở EMR Lượt A thử bật Đóng/Ký.<br>2. Mở EMR Lượt B, bật Ký số và nhấn Lưu. | 1. Lượt A khóa công tắc kèm thông báo `ERR-EMR-002`.<br>2. Lượt B chuyển `Đã ký`, toàn bộ ô nhập chuyển Read-only, ẩn nút `"Mở lại bệnh án"`, ghi `emrLogs`. | Not Run |
| `TC-MED-015` | `FR-PAT-001`, `BR-PAT-004`, `ERR-PAT-005` | Negative | Chặn xóa hồ sơ người bệnh đã có chứng từ / lượt khám | Người bệnh đã có `1` lượt `Đã khám` và `1` phiếu thu | 1. Mở `SCR-MED-07`.<br>2. Chọn xóa hồ sơ người bệnh trên. | 1. UI hiện thông báo `ERR-PAT-005` nêu rõ số lượt đã khám và số phiếu thu.<br>2. Hồ sơ người bệnh và toàn bộ lượt khám vẫn tồn tại nguyên vẹn. | Not Run |
| `TC-MED-016` | `FR-SCH-002`, `UC-MED-006`, `BR-SCH-001`, `ERR-SCH-002` | Boundary / Negative | Chặn trùng khung giờ lịch làm việc & cảnh báo lịch nghỉ | Đã bật ca Cố định Thứ 2 `08:00–11:30`; có 1 lịch hẹn Thứ 4 `09:00` | 1. Thêm ca Cố định Thứ 2 `11:00–12:00`.<br>2. Thêm Lịch nghỉ Thứ 4 `08:00–12:00`. | 1. Bước (1) chặn lưu kèm `ERR-SCH-002` (chồng `11:00–11:30`).<br>2. Bước (2) cho phép lưu lịch nghỉ, giữ nguyên lịch hẹn `09:00` Thứ 4 và liệt kê cảnh báo trong danh sách bị ảnh hưởng. | Not Run |

---

## 4. Ma trận Truy vết Yêu cầu Hai chiều (RTM — 100% Độ phủ `FR-`)

| Mã FR | Mã UC | Mã Screen | Mã BR liên quan | Mã ERR liên quan | Mã TC bao phủ | Trạng thái REQ | Ghi chú kiểm soát |
|---|---|---|---|---|---|---|---|
| `FR-REC-001` | `UC-MED-001` | `SCR-MED-02` | `BR-PAT-001`, `BR-PAT-002`, `BR-PAT-003` | `ERR-PAT-001..004` | `TC-MED-001`, `TC-MED-002`, `TC-MED-003` | Active | Đủ Happy + Boundary + Negative |
| `FR-REC-002` | `UC-MED-001` | `SCR-MED-02` | `BR-PAT-001`, `BR-REC-001` | — | `TC-MED-003` | Active | Bao phủ chung SĐT gia đình |
| `FR-REC-003` | `UC-MED-001` | `SCR-MED-02` | `BR-REC-002` | `ERR-REC-001`, `ERR-REC-002` | `TC-MED-004` | Active | Khóa tiếp nhận sai ngày hẹn |
| `FR-REC-004` | `UC-MED-004` | `SCR-MED-02` | `BR-BIL-003` | — | `TC-MED-011` | Active | Kết hợp hoàn tiền theo dòng |
| `FR-EXM-001` | `UC-MED-002` | `SCR-MED-03` | `BR-EXM-001` | `ERR-EXM-001` | `TC-MED-005` | Active | Prefill dị ứng + BMI |
| `FR-EXM-002` | `UC-MED-002` | `SCR-MED-03` | `BR-EXM-001` | `ERR-EXM-001`, `ERR-EXM-002` | `TC-MED-005`, `TC-MED-006` | Active | Khóa chẩn đoán khi có đơn |
| `FR-EXM-003` | `UC-MED-002` | `SCR-MED-03` | `BR-CLS-001` | — | `TC-MED-010` | Active | Giữ nguyên trạng thái CLS cũ |
| `FR-EXM-004` | `UC-MED-002` | `SCR-MED-03` | `BR-EXM-002`, `BR-PAT-002` | — | `TC-MED-007` | Active | Làm tròn liều + cảnh báo dị ứng |
| `FR-EXM-005` | — | `SCR-MED-03` | `BR-EXM-003`, `BR-PAT-002` | `ERR-EXM-003`, `ERR-EXM-004` | `TC-MED-008` | Active (`🧪`) | Tính năng phụ (không đưa vào UC lõi); kiểm tra mã & `stale` |
| `FR-CLS-001` | `UC-MED-003` | `SCR-MED-08`, `SCR-MED-09` | `BR-CLS-001` | `ERR-CLS-001` | `TC-MED-010` | Active | Khóa hủy khi đã có kết quả |
| `FR-CLS-002` | `UC-MED-003` | `SCR-MED-08`, `SCR-MED-09` | `BR-CLS-002` | `ERR-CLS-002`, `ERR-CLS-003`, `ERR-CLS-004` | `TC-MED-009` | Active | Giới hạn 5 tệp / PDF 2MB / 2,5MB |
| `FR-CLS-003` | — | `SCR-MED-10`, `SCR-MED-11` | — | — | *(Smoke UAT)* | Active | Màn cấu hình danh mục & báo cáo CLS |
| `FR-BIL-001` | `UC-MED-004` | `SCR-MED-02` | `BR-BIL-001`, `BR-BIL-002`, `BR-BIL-003` | `ERR-BIL-001`, `ERR-BIL-002`, `ERR-BIL-004` | `TC-MED-011`, `TC-MED-012` | Active | Phân bổ giảm giá + chống thu trùng |
| `FR-BIL-002` | `UC-MED-004` | `SCR-MED-02` | — | `ERR-BIL-003`, `ERR-BIL-005` | `TC-MED-013` | Active (`🧪`) | Validate MST/Email/SĐT HĐĐT |
| `FR-BIL-003` | `UC-MED-004` | `SCR-MED-02` | `BR-BIL-002`, `BR-BIL-003` | — | `TC-MED-011` | Active | Hoàn chọn lọc + hiển thị `performed` |
| `FR-EMR-001` | `UC-MED-005` | `SCR-MED-06` | `BR-EMR-001` | `ERR-EMR-001` | `TC-MED-014` | Active | Tự tổng hợp từ khám & CLS, in A4 |
| `FR-EMR-002` | `UC-MED-005` | `SCR-MED-06` | `BR-EMR-001` | `ERR-EMR-002` | `TC-MED-014` | Active (`🧪`) | Đóng/Mở lại ghi log + Ký số khóa cứng |
| `FR-SCH-001` | `UC-MED-006` | `SCR-MED-04` | `BR-REC-002` | `ERR-REC-001`, `ERR-REC-002` | `TC-MED-004` | Active | Tiếp nhận từ lịch hẹn đặt trước |
| `FR-SCH-002` | `UC-MED-006` | `SCR-MED-05` | `BR-SCH-001` | `ERR-SCH-001`, `ERR-SCH-002` | `TC-MED-016` | Active | Chống trùng giờ + giữ lịch khi nghỉ |
| `FR-PAT-001` | — | `SCR-MED-07` | `BR-PAT-001..004` | `ERR-PAT-001..005` | `TC-MED-002`, `TC-MED-003`, `TC-MED-015` | Active | Khóa xóa hồ sơ đã khám/thu tiền |
| `FR-RPT-001` | — | `SCR-MED-01`, `SCR-MED-12` | — | — | *(Smoke UAT)* | Active | Tổng quan & tải xuất CSV/HTML |
| `FR-SYS-001` | — | `SCR-MED-13` | `BR-EXM-003` | `ERR-EXM-003` | `TC-MED-008` | Active (`🧪`) | Cấu hình mã cơ sở & tham số HĐĐT |
