---
id: DOC-SRS-MED-001
title: Tài liệu Đặc tả Yêu cầu Hệ thống (SRS Master) — Medlira Phòng khám Ngoại trú
version: 1.1.0
phase: Specification
domain: Outpatient Clinic HIS / EMR
tags: [medlira, srs, his, emr, rbac, billing, paraclinical]
depends_on:
  - clinichis/docs/2.0/nghiep-vu.md
  - clinichis/src/navigation.ts
  - clinichis/src/store/roles.ts
  - clinichis/src/store/storeLogic.ts
  - clinichis/src/store/billing.ts
related_diagrams:
  - DIAG-UC-MED-001
  - DIAG-BPMN-MED-001
  - DIAG-STATE-MED-001..004
  - DIAG-SEQ-MED-001
  - DIAG-ERD-MED-001
author: Nguyễn Đắc Nghĩa
last_updated: 2026-12-15
---

# Đặc tả Yêu cầu Hệ thống (SRS Master) — Medlira

## 1. Giới thiệu, Phạm vi & Quy ước đọc

### 1.1 Bối cảnh & Mục tiêu sản phẩm
- **Tên hệ thống:** **Medlira** (mã nguồn `clinichis`) — Hệ thống Quản lý Phòng khám Tư nhân Ngoại trú (HIS/EMR) tại Việt Nam.
- **Mục tiêu định lượng:** Chuẩn hóa quy trình tiếp nhận – điều phối – thu ngân – khám chữa bệnh và lưu trữ bệnh án điện tử (EMR) cho phòng khám quy mô **1 cơ sở, 2–10 phòng khám, 3–30 nhân sự**, công suất thiết kế **≤ 300 lượt khám/ngày**.

> ⚠️ **Assumption (Portfolio Baseline):** Medlira là dự án portfolio hoàn chỉnh ở tầng giao diện và nghiệp vụ client-side; các chỉ số tải vận hành, lưu trữ dài hạn và kết nối cơ quan quản lý nhà nước ngoài thực tế được gắn nhãn `🧪 Mô phỏng` hoặc `Assumption` để tách bạch trung thực giữa phần đã chạy trong ứng dụng và tiêu chuẩn triển khai thực tế (To-Be).

### 1.2 Phân định Phạm vi (Scope Boundary)

| Trạng thái triển khai | Phân hệ / Khả năng | Ghi chú thực tế trong hệ thống |
|---|---|---|
| **In-Scope (Đã triển khai)** | Tiếp nhận, điều phối hàng chờ, phát hiện trùng hồ sơ & trùng lượt khám | Chạy đầy đủ tại phân hệ Lễ tân (`reception/`) |
| **In-Scope (Đã triển khai)** | Khám bệnh ngoại trú, sinh hiệu, ICD-10, kê đơn (đơn mẫu, chép đơn cũ, cảnh báo dị ứng/nhi khoa), in phiếu | Chạy đầy đủ tại phân hệ Khám bệnh (`examination/`) |
| **In-Scope (Đã triển khai)** | Chỉ định & trả kết quả Cận lâm sàng (CĐHA & Xét nghiệm), mẫu kết quả, báo cáo & thiết lập CLS | Chạy đầy đủ tại phân hệ Cận lâm sàng (`paraclinical/`) |
| **In-Scope (Đã triển khai)** | Thu ngân nhiều lần, giảm giá theo dòng/toàn phiếu, tạm thu, hoàn tiền theo dòng, in phiếu thu | Chạy đầy đủ tại phân hệ Thu ngân (`billing/`) |
| **In-Scope (Đã triển khai)** | Bệnh án điện tử (EMR) ngoại trú, đóng/mở lại, nhật ký truy cập, in A4 / xuất HTML | Chạy đầy đủ tại phân hệ Bệnh án điện tử (`emr/`) |
| **In-Scope (Đã triển khai)** | Lịch hẹn, lịch làm việc cố định/linh hoạt, lịch nghỉ & cảnh báo lượt bị ảnh hưởng | Chạy đầy đủ tại phân hệ Lịch (`schedule/`) |
| **In-Scope (Đã triển khai)** | Danh bạ người bệnh, báo cáo tổng quan/doanh thu/hiệu suất, thiết lập hệ thống & danh mục | Chạy đầy đủ tại `dashboard/`, `reports/`, `system/` |
| **🧪 Mô phỏng (Demo)** | Chọn vai trò không mật khẩu (5 vai trò), lưu trạng thái phiên trên trình duyệt | `roles.ts`, `demoStorage.ts` — thay thế cho Auth/RBAC Backend |
| **🧪 Mô phỏng (Demo)** | Liên thông Hệ thống đơn thuốc quốc gia (mã 14 ký tự), gửi đơn SMS/Zalo, ký số EMR, phát hành HĐĐT, VietQR | Sinh mã và lưu cục bộ trong phiên; không gọi cổng Bộ Y tế / Thuế / Ngân hàng thật |
| **Out-of-Scope (Ngoài phạm vi MVP)** | Quản lý tồn kho dược & bán lẻ thuốc tại quầy; điều trị nội trú; thanh toán & xuất XML BHYT; đa chi nhánh; chữ ký số USB Token / HSM thật | Xem lộ trình mở rộng tại [02-gap-analysis.md](./02-gap-analysis.md) |

### 1.3 Từ điển thuật ngữ (Glossary)

| Thuật ngữ | Diễn giải chuẩn trong Medlira |
|---|---|
| **CLS / CĐHA / XN** | Cận lâm sàng / Chẩn đoán hình ảnh (siêu âm, X-quang) / Xét nghiệm (sinh hóa, huyết học…) |
| **EMR** | Hồ sơ bệnh án điện tử (*Electronic Medical Record*) |
| **ICD-10** | Bảng phân loại bệnh tật quốc tế lần thứ 10 |
| **HĐĐT** | Hóa đơn điện tử (mô phỏng theo Nghị định 123/2020/NĐ-CP, thuế suất y tế `KCT` — Không chịu thuế GTGT) |
| **STT** | Số thứ tự lượt khám cấp theo từng ngày khám |
| **RTM / AC / TBD** | Ma trận truy vết yêu cầu (*Requirements Traceability Matrix*) / Tiêu chí nghiệm thu (*Acceptance Criteria*) / Điểm cần xác nhận (*To Be Determined*) |

---

## 2. Kiến trúc Tổng quan, RBAC & Vòng đời Thực thể

### 2.1 Năm vai trò người dùng (Actors)

| Mã vai trò | Tên hiển thị | Trách nhiệm chính | Màn hình mặc định |
|---|---|---|---|
| `admin` | Quản trị viên | Toàn quyền truy cập 13 màn hình, quản lý nhân sự, danh mục, cài đặt hệ thống & HĐĐT | `SCR-MED-02` (Lễ tân) |
| `reception` | Lễ tân | Tiếp nhận khách mới/cũ, xếp hàng đợi, quản lý lịch hẹn, lịch làm việc & hồ sơ người bệnh | `SCR-MED-02` (Lễ tân) |
| `doctor` | Bác sĩ | Khám bệnh, đo sinh hiệu, chẩn đoán ICD-10, chỉ định CLS, kê đơn, đóng/mở lại/ký EMR | `SCR-MED-03` (Khám bệnh) |
| `cashier` | Thu ngân | Thu tiền theo dòng dịch vụ, áp giảm giá, phát hành HĐĐT `🧪`, hoàn tiền & xem báo cáo | `SCR-MED-02` (Lễ tân) |
| `technician` | Kỹ thuật viên CLS | Tiếp nhận chỉ định CĐHA/XN, cập nhật trạng thái thực hiện, nhập/tải tệp kết quả, thiết lập & báo cáo CLS | `SCR-MED-08` (CĐHA) |

### 2.2 Ma trận Phân quyền 5 Vai trò × 13 Màn hình (RBAC)

> Ghi chú thực tế ứng dụng (`roles.ts`): Ở bản demo, phân quyền thực thi ở tầng điều hướng và ẩn các nút thao tác không thuộc vai trò hiện tại.

| Mã màn hình | Màn hình (`RouteKey`) | Quản trị viên | Lễ tân | Bác sĩ | Thu ngân | KTV CLS |
|---|---|---|---|---|---|---|
| `SCR-MED-01` | Tổng quan (`dashboard`) | Xem tất cả | Xem | Xem | Xem | — |
| `SCR-MED-02` | Lễ tân & Thu ngân (`reception`) | Toàn quyền | Xem / Tạo / Sửa / Hủy / Chuyển chờ | Xem / Tạo / Chuyển chờ | Xem / Thu tiền / Hoàn tiền | — |
| `SCR-MED-03` | Khám bệnh (`examination`) | Toàn quyền | — | Xem / Lưu nháp / Chỉ định CLS / Kê đơn / Hoàn thành | — | — |
| `SCR-MED-04` | Lịch hẹn (`appointments`) | Toàn quyền | Xem / Tạo / Sửa / Tiếp nhận / Hủy | Xem / Tạo / Tiếp nhận | — | — |
| `SCR-MED-05` | Lịch làm việc (`schedule`) | Toàn quyền | Xem / Sửa lịch cố định, linh hoạt, nghỉ | Xem / Sửa lịch | — | — |
| `SCR-MED-06` | Bệnh án điện tử (`emr`) | Toàn quyền | — | Xem / Đóng / Mở lại / Ký số `🧪` / In | — | — |
| `SCR-MED-07` | Người bệnh (`patients`) | Toàn quyền | Xem / Tạo / Sửa / Xóa* | Xem / Tạo / Sửa | Xem / Sửa TT xuất HĐ | Xem |
| `SCR-MED-08` | Chẩn đoán hình ảnh (`imaging`) | Toàn quyền | — | Xem kết quả | — | Xem / Thực hiện / Trả KQ / Hủy* |
| `SCR-MED-09` | Xét nghiệm (`lab`) | Toàn quyền | — | Xem kết quả | — | Xem / Thực hiện / Trả KQ / Hủy* |
| `SCR-MED-10` | Báo cáo CLS (`paraclinical-reports`) | Xem / Xuất | — | — | — | Xem / Xuất |
| `SCR-MED-11` | Thiết lập CLS (`paraclinical-settings`) | Toàn quyền | — | — | — | Xem / Tạo / Sửa dịch vụ, mẫu KQ |
| `SCR-MED-12` | Báo cáo (`reports`) | Xem / Xuất | — | — | Xem / Xuất | — |
| `SCR-MED-13` | Hệ thống (`system`) | Toàn quyền | — | — | — | — |

*\*Xóa người bệnh bị chặn nếu đã phát sinh lượt đang/đã khám hoặc phiếu thu (`BR-PAT-004`). Hủy chỉ định CLS bị chặn nếu đã có kết quả (`BR-CLS-001`).*

### 2.3 Bốn vòng đời thực thể song song

| Thực thể | Các trạng thái | Điều kiện chuyển & Chốt chặn |
|---|---|---|
| **Lượt khám** | `Đã đăng ký` → `Chờ khám` → `Đang khám` → `Đã khám` \| `Đã hủy` | Lễ tân không được đóng sang `Đã khám`. Lượt `Đã hủy` không thu thêm tiền; lượt đã có chẩn đoán/đơn thuốc/CLS hoàn tất không cho hủy. |
| **Chỉ định CLS** | `Chờ thực hiện` → `Đang thực hiện` → `Hoàn thành` \| `Đã hủy` \| `Người bệnh không đến` | Kèm trạng thái kết quả (`Chờ kết quả` / `Đã có kết quả`). Đã có kết quả thì khóa cứng ở `Hoàn thành`, không cho hủy. |
| **Thanh toán** | `Không thanh toán` \| `Chưa thanh toán` \| `Thanh toán một phần` \| `Đã thanh toán` \| `Đã hoàn tiền` \| `Đã hủy` \| `Thất bại` | Lượt miễn phí (`0đ`) mặc định là `Không thanh toán`. Hoàn đủ mọi khoản đã thu chuyển sang `Đã hoàn tiền`. |
| **Bệnh án EMR** | `Bản nháp` → `Đã tạo (Mở)` → `Đã đóng (Chỉ xem)` → `Đã ký số` | Chỉ cho phép đóng/ký sau khi lượt khám ở trạng thái `Đã khám`. Bản `Đã đóng` được phép **Mở lại** (ghi nhật ký); bản `Đã ký số` khóa vĩnh viễn. |

---

## 3. Quy định chung về xử lý giao diện (Áp dụng toàn hệ thống)

1. **Textbox & Textarea:** Tự động cắt khoảng trắng đầu/cuối khi kiểm tra & lưu. Trường bắt buộc gắn dấu `*` đỏ; nếu bỏ trống khi gửi biểu mẫu phải báo lỗi ngay dưới trường hoặc tại vùng thông báo của Modal theo mẫu `<Tên trường> không được để trống`. Riêng ô Tìm kiếm không đặt ràng buộc độ dài tối thiểu hay định dạng.
2. **Định dạng dữ liệu chuẩn:**
   - Ngày tháng: hiển thị `DD/MM/YYYY` hoặc `DD/MM/YYYY HH:mm` theo giờ địa phương; lưu trữ chuẩn ngày ISO.
   - Tiền tệ: đơn vị `VNĐ`, tự động chèn dấu `.` phân cách hàng nghìn khi nhập số tiền, canh lề phải.
   - Địa chỉ: hỗ trợ mô hình 2 cấp (Tỉnh/TP + Phường/Xã từ `01/7/2025`) và cho phép lưu kèm địa chỉ 3 cấp cũ theo CCCD.
3. **Căn lề Bảng dữ liệu (Grid):** Tiêu đề cột căn khớp theo kiểu dữ liệu cột; cột văn bản căn trái; STT / Ngày giờ / Trạng thái / Số lượng căn giữa; Đơn giá / Thành tiền / Giảm giá căn phải; Tên tệp đính kèm căn trái cho phép xem/tải về.
4. **Quy tắc Tìm kiếm mặc định:** Kết hợp điều kiện `AND` giữa các bộ lọc đang chọn (ô để trống hoặc chọn "Tất cả" thì bỏ qua tiêu chí đó). Tìm tên/SĐT dùng so khớp không phân biệt dấu và chữ hoa/thường; lọc theo Trạng thái / Bác sĩ / Phòng / Phương thức thanh toán khớp chính xác.
5. **Upload tệp Kết quả CLS:** Chỉ chấp nhận ảnh (`JPG`, `JPEG`, `PNG`) hoặc `PDF`. Ảnh được tự động thu nhỏ cạnh dài tối đa `960px` (nén JPEG), tệp PDF tối đa **`2MB`**, tối đa **`5` tệp/phiếu** và tổng quỹ lưu trữ demo tối đa **`2,5MB`** (`> ⚠️ Assumption (Portfolio Baseline):` bản Production dùng Object Storage cho phép tối đa `10MB/tệp`, không bị giới hạn tổng `2,5MB` của bộ nhớ trình duyệt).
6. **4 tầng hiển thị phản hồi UI & Chống Double-click:**
   - **Inline Error:** Lỗi nhập liệu cấp trường (CCCD, BHYT, SĐT, Email, tên đơn mẫu, sinh hiệu bắt buộc).
   - **Inline Alert / Banner:** Cảnh báo cấp biểu mẫu (dị ứng thuốc, trùng hồ sơ, trùng lượt mở trong ngày, đơn thuốc đã sửa cần liên thông lại).
   - **Toast / Snackbar:** Kết quả lưu/gửi/thu tiền/cập nhật trạng thái thành công hoặc cảnh báo thao tác nhanh.
   - **Modal / Popup:** Xác nhận thao tác rủi ro hoặc không hoàn tác (Hủy lượt, Xóa hồ sơ, Hoàn tiền, Hoàn thành khám khi chưa có chẩn đoán, Xác nhận rời trang khi đang nhập dở).
   - **Chống nhấn đúp:** Nút hành động chính trên form/Modal thu tiền phải Disable khi thiếu điều kiện hợp lệ và khóa ngay trong lúc đang xử lý tránh tạo 2 giao dịch trùng.

---

## 4. Danh mục Yêu cầu Chức năng (`FR-`)

| Mã FR | Tên chức năng | Mô tả yêu cầu hành vi | Vai trò | Ưu tiên | Tham chiếu | Trạng thái & Nguồn |
|---|---|---|---|---|---|---|
| `FR-REC-001` | Tiếp nhận người bệnh mới | Hệ thống cho phép tạo đồng thời hồ sơ người bệnh mới (cấp mã `BN000001+`) và lượt khám đầu tiên, tự kiểm tra trùng hồ sơ và cho phép thu tiền ngay hoặc xếp hàng đợi. | Lễ tân, Bác sĩ, Admin | Must | `SCR-MED-02`, `UC-MED-001`, `BR-PAT-001..003` | `Active` — `ReceptionIntakeView.tsx` |
| `FR-REC-002` | Tiếp nhận người bệnh cũ | Hệ thống cho phép tìm nhanh người bệnh theo họ tên, mã `BN` hoặc tối thiểu 3 chữ số SĐT của người bệnh lẫn người thân; bật cảnh báo xác nhận nếu người bệnh đang có lượt mở trong ngày. | Lễ tân, Bác sĩ, Admin | Must | `SCR-MED-02`, `UC-MED-001`, `BR-REC-001` | `Active` — `patientRules.ts`, `visitFlow.ts` |
| `FR-REC-003` | Điều phối trạng thái lượt khám | Hệ thống cho phép chuyển trạng thái lượt theo luồng `Đã đăng ký → Chờ khám → Đang khám` và kiểm tra đúng ngày hẹn; khi tiếp nhận lượt đặt trước có chỉ định CLS sẵn, hệ thống tự động gửi chỉ định sang phòng CLS. | Lễ tân, Bác sĩ, Admin | Must | `SCR-MED-02`, `UC-MED-001`, `BR-REC-002` | `Active` — `storeLogic.ts` |
| `FR-REC-004` | Hủy lượt khám có hoàn/giữ tiền | Hệ thống cho phép hủy lượt khi còn ở trạng thái chưa khám xong và chưa phát sinh dữ liệu lâm sàng, bắt buộc nhập lý do và cho chọn hoàn toàn bộ, không hoàn, hoặc hoàn từng dịch vụ. | Lễ tân, Admin, Thu ngân | Must | `SCR-MED-02`, `UC-MED-004`, `BR-BIL-003` | `Active` — `storeLogic.ts` |
| `FR-EXM-001` | Ghi nhận sinh hiệu & lâm sàng | Hệ thống cho phép bác sĩ ghi nhận triệu chứng, tiền sử, yếu tố rủi ro/dị ứng (tự điền sẵn từ hồ sơ người bệnh nếu có) và 8 chỉ số sinh hiệu kèm tự động tính chỉ số BMI. | Bác sĩ, Admin | Must | `SCR-MED-03`, `UC-MED-002` | `Active` — `ExamWorkspace.tsx` |
| `FR-EXM-002` | Chẩn đoán ICD-10 & Hoàn thành khám | Hệ thống cho phép tìm/chọn nhiều mã ICD-10 hoặc nhập chẩn đoán tự do; khi bấm Hoàn thành khám, hệ thống khóa bắt buộc Chiều cao + Cân nặng, bắt buộc Chẩn đoán nếu đã kê đơn, và tự động gửi chỉ định CLS chưa gửi. | Bác sĩ, Admin | Must | `SCR-MED-03`, `UC-MED-002`, `BR-EXM-001` | `Active` — `ExamWorkspace.tsx` |
| `FR-EXM-003` | Chỉ định Cận lâm sàng & Combo | Hệ thống cho phép bác sĩ chọn dịch vụ CLS đơn lẻ hoặc áp dụng Combo mẫu từ phòng khám nội bộ hoặc đối tác ngoài, đồng thời giữ nguyên trạng thái các chỉ định đã gửi hoặc đã có kết quả khi cập nhật. | Bác sĩ, Admin | Must | `SCR-MED-03`, `UC-MED-002`, `BR-CLS-001` | `Active` — `examDraft.ts` |
| `FR-EXM-004` | Kê đơn thuốc, Đơn mẫu & Cảnh báo | Hệ thống hỗ trợ kê đơn từ danh mục thuốc, tự tính tổng số lượng thuốc, áp dụng/quản lý đơn mẫu, sao chép đơn cũ, cảnh báo xung đột dị ứng và thiếu thông tin nhi khoa. | Bác sĩ, Admin | Must | `SCR-MED-03`, `UC-MED-002`, `BR-EXM-002`, `BR-PAT-002` | `Active` — `PrescriptionSection.tsx` |
| `FR-EXM-005` | Gửi đơn thuốc cho người bệnh & liên thông mẫu `🧪` | Cho phép bác sĩ xem trước bản in đơn thuốc và gửi đơn tới SĐT người bệnh; hỗ trợ cấp mã liên thông mẫu 14 ký tự và phát hiện đơn bị sửa sau khi gửi. | Bác sĩ, Admin | Should | `SCR-MED-03`, `BR-EXM-003` | `Active` (`🧪 Mô phỏng`) — `rxLink.ts` |
| `FR-CLS-001` | Quản lý danh sách & Thực hiện CLS | KTV CLS xem danh sách chỉ định CĐHA / XN kèm trạng thái thanh toán, lọc theo ngày/trạng thái, chuyển sang Đang thực hiện hoặc đánh dấu Hủy / Không đến (nếu chưa có kết quả). | KTV CLS, Bác sĩ, Admin | Must | `SCR-MED-08`, `SCR-MED-09`, `UC-MED-003`, `BR-CLS-001` | `Active` — `ParaclinicalListPage.tsx` |
| `FR-CLS-002` | Nhập & Trả kết quả CĐHA / XN | KTV nhập mô tả, kết luận, khuyến nghị theo mẫu dựng sẵn, đính kèm tối đa 5 ảnh/PDF (CĐHA) hoặc tệp kết quả (XN); khi lưu kết quả, chỉ định tự khóa ở Hoàn thành và đồng bộ về màn khám/EMR. | KTV CLS, Admin | Must | `SCR-MED-08`, `SCR-MED-09`, `UC-MED-003`, `BR-CLS-002` | `Active` — `ImagingResultEditor.tsx`, `LabResultModal.tsx` |
| `FR-CLS-003` | Thiết lập & Báo cáo CLS | KTV/Admin cấu hình danh mục dịch vụ CLS (giá, đơn vị, phòng thực hiện, khổ in, tạm ngưng), Combo chỉ định, mẫu kết quả và xuất báo cáo chỉ định/doanh thu CLS. | KTV CLS, Admin | Should | `SCR-MED-10`, `SCR-MED-11` | `Active` — `ClsSettingsPage.tsx` |
| `FR-BIL-001` | Thu tiền nhiều lần & Giảm giá theo dòng | Thu ngân chọn các dòng dịch vụ chưa thu (Công khám, từng chỉ định CLS), áp giảm giá theo `VNĐ`/`%` trên từng dòng hoặc toàn phiếu, tự trừ khoản tạm thu trước, tính tiền thừa và sinh phiếu thu. | Thu ngân, Lễ tân, Admin | Must | `SCR-MED-02`, `UC-MED-004`, `BR-BIL-001..002` | `Active` — `CheckoutModal.tsx`, `billing.ts` |
| `FR-BIL-002` | Thông tin HĐĐT `🧪` & In phiếu thu | Cho phép bật phát hành HĐĐT (Cá nhân/Doanh nghiệp kèm kiểm tra MST/Email/SĐT), hiển thị mã VietQR & biên lai chi tiết, hỗ trợ xem/in lại từng phiếu thu. | Thu ngân, Admin | Should | `SCR-MED-02`, `UC-MED-004` | `Active` (`🧪 Mô phỏng`) — `InvoiceInfoModal.tsx`, `ReceiptModal.tsx` |
| `FR-BIL-003` | Hoàn tiền sau hủy lượt / theo từng dòng | Cho phép hoàn tiền toàn phần hoặc chọn từng dòng dịch vụ đã thu (hiển thị rõ dịch vụ đã thực hiện hay chưa), sinh phiếu hoàn âm vào tổng thu thuần và cập nhật trạng thái thanh toán. | Thu ngân, Admin | Must | `SCR-MED-02`, `UC-MED-004`, `BR-BIL-003` | `Active` — `billing.ts`, `storeLogic.ts` |
| `FR-EMR-001` | Tổng hợp, xem A4 & xuất HTML EMR | Hệ thống tự động tổng hợp dữ liệu khám, kết quả CLS, chẩn đoán và đơn thuốc thành Bệnh án ngoại trú (`yy.mm.dd.000STT`), hỗ trợ xem trước bản in A4 chuẩn và tải tệp `.html`. | Bác sĩ, Admin | Must | `SCR-MED-06`, `UC-MED-005`, `BR-EMR-001` | `Active` — `EmrDetail.tsx`, `emrData.ts` |
| `FR-EMR-002` | Đóng/Mở lại, Ký số `🧪` & Nhật ký EMR | Cho phép Bác sĩ Đóng bệnh án (chuyển chỉ xem), Mở lại bệnh án đã đóng, thực hiện Ký số `🧪` (khóa vĩnh viễn) sau khi lượt khám hoàn thành, và lưu vết nhật ký truy cập. | Bác sĩ, Admin | Must | `SCR-MED-06`, `UC-MED-005`, `BR-EMR-001` | `Active` — `EmrDetail.tsx` |
| `FR-SCH-001` | Quản lý Lịch hẹn đặt trước | Cho phép Lễ tân/Bác sĩ đặt lịch hẹn trước (qua trực tiếp, web, app, Zalo, tổng đài), theo dõi danh sách lịch hẹn, chuyển sang tiếp nhận khi khách đến hoặc hủy lịch. | Lễ tân, Bác sĩ, Admin | Should | `SCR-MED-04`, `UC-MED-006`, `BR-REC-002` | `Active` — `AppointmentsPage.tsx` |
| `FR-SCH-002` | Thiết lập Lịch làm việc & Lịch nghỉ | Cho phép cấu hình lịch làm việc cố định theo thứ, lịch linh hoạt theo ngày (kiểm tra trùng khung giờ), và khai báo lịch nghỉ kèm cảnh báo các lượt đã hẹn bị ảnh hưởng. | Lễ tân, Bác sĩ, Admin | Should | `SCR-MED-05`, `UC-MED-006`, `BR-SCH-001` | `Active` — `SchedulePage.tsx`, `scheduleRules.ts` |
| `FR-PAT-001` | Quản lý Danh bạ Hồ sơ Người bệnh | Cho phép xem, thêm mới, chỉnh sửa hồ sơ người bệnh (thông tin hành chính, người thân, tiền sử dị ứng, ghi chú) và chặn xóa nếu đã có lượt khám hoặc chứng từ thu tiền. | Lễ tân, Bác sĩ, Thu ngân, Admin | Must | `SCR-MED-07`, `BR-PAT-001..004` | `Active` — `PatientsPage.tsx` |
| `FR-RPT-001` | Tổng quan & Báo cáo Doanh thu / Hiệu suất | Hệ thống tổng hợp biểu đồ doanh thu, lượt khám mới/cũ, tỉ lệ hoàn tất trên Tổng quan và cho phép lọc, tải xuất báo cáo chi tiết dưới dạng CSV/HTML kèm lịch sử tải về. | Admin, Thu ngân, Lễ tân, Bác sĩ | Should | `SCR-MED-01`, `SCR-MED-12` | `Active` — `DashboardPage.tsx`, `ReportsPage.tsx` |
| `FR-SYS-001` | Cấu hình Hệ thống, Danh mục & Nhân sự | Quản trị viên cấu hình thông tin phòng khám, chuyên khoa, khu vực, phòng khám, danh mục dịch vụ công khám, tài khoản nhân sự, mã liên thông cơ sở và thông số phát hành HĐĐT `🧪`. | Admin | Should | `SCR-MED-13` | `Active` — `SystemPage.tsx`, `systemDefaults.ts` |

---

## 5. Danh mục Quy tắc Nghiệp vụ (`BR-`)

| Mã BR | Phân loại | Nội dung quy tắc (Khi … thì …) | Cấu hình? (Y/N) | Căn cứ / Nguồn | Liên quan |
|---|---|---|---|---|---|
| `BR-PAT-001` | Suy luận (Trùng hồ sơ) | Khi tạo hoặc sửa người bệnh, nếu tồn tại hồ sơ khác có cùng Họ tên chuẩn hóa VÀ (cùng Ngày sinh HOẶC cùng SĐT người bệnh hoặc SĐT người thân) thì hệ thống cảnh báo nghi trùng hồ sơ. Không tính trùng nếu chỉ giống riêng SĐT (do nhiều thành viên gia đình dùng chung 1 SĐT). | N | `patientRules.ts` (`findDuplicatePatients`) | `FR-REC-001`, `FR-PAT-001` |
| `BR-PAT-002` | Ràng buộc (Nhi khoa) | Khi người bệnh dưới `16 tuổi` tính tại ngày khám thì bắt buộc khai báo thông tin người thân/giám hộ. Khi kê đơn thuốc cho trẻ dưới `72 tháng tuổi`, hệ thống kiểm tra bổ sung Cân nặng và Họ tên bố/mẹ trên đơn thuốc. | N | TT 26/2025/TT-BYT (`patientRules.ts`, `examDraft.ts`) | `FR-REC-001`, `FR-EXM-004`, `ERR-PAT-003`, `ERR-EXM-004` |
| `BR-PAT-003` | Ràng buộc (Định danh & Địa chỉ) | Số CCCD (nếu nhập) phải đúng `12 chữ số`; mã BHYT (nếu nhập) phải đúng `15 ký tự` (2 chữ cái đầu + 13 chữ số); SĐT phải bắt đầu bằng `0` và đủ `10 chữ số`. Địa chỉ lưu theo mô hình 2 cấp từ `01/7/2025` và cho phép giữ kèm địa chỉ 3 cấp cũ theo CCCD. | N | `patientRules.ts` | `FR-REC-001`, `FR-PAT-001`, `ERR-PAT-001`, `ERR-PAT-002`, `ERR-PAT-004` |
| `BR-PAT-004` | Ràng buộc (Lưu trữ) | Khi người bệnh đã có ít nhất 1 lượt từng vào khám (`Đang khám` hoặc `Đã khám`) HOẶC đã có ít nhất 1 phiếu thu thì hệ thống cấm xóa hồ sơ nhằm bảo toàn bệnh án và chứng từ thu tiền. | N | `billing.ts` (`patientDeleteBlock`) | `FR-PAT-001`, `ERR-PAT-005` |
| `BR-REC-001` | Ràng buộc (Chống trùng lượt) | Khi tiếp nhận người bệnh cũ đang có sẵn một lượt chưa đóng (`Đã đăng ký`, `Chờ khám`, hoặc `Đang khám`) trong cùng ngày khám thì hệ thống phải bật xác nhận cảnh báo để tránh cấp STT thứ hai và tính công khám hai lần. | N | `visitFlow.ts` (`findOpenVisit`) | `FR-REC-002` |
| `BR-REC-002` | Ràng buộc (Chuyển trạng thái lượt) | Chỉ cho phép tiếp nhận lượt `Đã đăng ký` sang `Chờ khám` hoặc `Đang khám` đúng vào ngày hẹn; lượt hẹn ngày đã qua hoặc ngày tương lai bắt buộc hủy lịch cũ rồi đăng ký lượt mới cho hôm nay. Chỉ Bác sĩ tại màn khám mới được đóng lượt từ `Đang khám` sang `Đã khám`. | N | `storeLogic.ts` (`checkInDateBlock`, `STATUS_FLOW`) | `FR-REC-003`, `ERR-REC-001`, `ERR-REC-002` |
| `BR-EXM-001` | Ràng buộc (Hoàn thành khám) | Khi Bác sĩ bấm Hoàn thành khám: bắt buộc đã nhập `Chiều cao` và `Cân nặng`; nếu đơn đã kê ít nhất 1 thuốc thì bắt buộc có ít nhất 1 `Chẩn đoán` (ICD-10 hoặc chẩn đoán tự do). Nếu chưa có chẩn đoán và không kê thuốc, hệ thống hỏi xác nhận trước khi đóng lượt. | N | `ExamWorkspace.tsx` | `FR-EXM-002`, `ERR-EXM-001`, `ERR-EXM-002` |
| `BR-EXM-002` | Tính toán (Kê đơn & Dị ứng) | Tổng số lượng mỗi thuốc bằng `(Số ngày × Tổng liều 4 buổi/ngày)` làm tròn lên số nguyên gần nhất. Thời gian kê tối đa mặc định `30 ngày/đơn` (tối đa `90 ngày` với bệnh mạn tính thuộc danh mục cho phép). Hệ thống gộp ghi chú dị ứng tại phiếu khám với tiền sử dị ứng trong hồ sơ để cảnh báo khi thêm thuốc hoặc sao chép đơn cũ. | Y (Số ngày kê tối đa) | TT 26/2025/TT-BYT (`examDraft.ts`) | `FR-EXM-004` |
| `BR-EXM-003` | Kích hoạt (Liên thông đơn `🧪`) | Mã liên thông đơn gồm `14 ký tự` (`[5 ký tự Mã cơ sở][7 ký tự ngẫu nhiên]-c`). Khi bất kỳ thông tin thuốc, liều buổi, số ngày, số lượng hoặc cách dùng thay đổi sau thời điểm đã gửi thì trạng thái liên thông tự chuyển sang `"Đã sửa sau khi liên thông"`, yêu cầu bác sĩ liên thông lại. | Y (Mã liên thông cơ sở 5 ký tự) | QĐ 808/QĐ-BYT (`rxLink.ts`) | `FR-EXM-005`, `ERR-EXM-003`, `ERR-EXM-004` |
| `BR-CLS-001` | Ràng buộc (Cận lâm sàng) | Chỉ định có trạng thái `Đã hủy` hoặc `Người bệnh không đến` không được tính vào tổng phí trừ khi dòng đó đã nằm trong một phiếu thu trước đó (thu ngân phải hoàn tiền thủ công). Chỉ định đã có kết quả tự khóa cứng ở trạng thái `Hoàn thành`, không cho hủy. | N | `billing.ts`, `storeLogic.ts` | `FR-CLS-001`, `ERR-CLS-001` |
| `BR-CLS-002` | Ràng buộc (Tệp kết quả CLS) | Mỗi phiếu kết quả được đính kèm tối đa `5` tệp; chỉ chấp nhận ảnh (`JPG`, `JPEG`, `PNG`) hoặc `PDF <= 2MB`; bản demo giới hạn tổng dung lượng tệp toàn phiên `<= 2,5MB`. Khi lưu kết quả CĐHA bắt buộc nhập ít nhất Mô tả, Kết luận hoặc 1 ảnh đính kèm. | Y (Nâng hạn mức trên Production) | `files.ts`, `ImagingResultEditor.tsx` | `FR-CLS-002`, `ERR-CLS-002`, `ERR-CLS-003`, `ERR-CLS-004` |
| `BR-BIL-001` | Tính toán (Công nợ & Trạng thái) | `Số đã thu` = Tổng tiền các phiếu thu − Tổng tiền các phiếu hoàn. `Còn phải thu` = `Số lớn hơn giữa 0 và (Tổng phí − Số đã thu − Tổng giảm giá)`. Lượt miễn phí (`0đ`) mang trạng thái `Không thanh toán`, trừ khi thu ngân xác nhận lập phiếu thu `0đ`. | N | `billing.ts` | `FR-BIL-001` |
| `BR-BIL-002` | Tính toán (Phân bổ giảm giá & Tạm thu) | Giảm giá chung toàn phiếu thu được trừ vào dòng **Công khám** trước, phần giảm giá dư (nếu có) phân bổ theo tỷ lệ giá trị vào các dòng **CLS** (dòng cuối nhận phần chênh làm tròn). Số tiền đã tạm thu trước chưa gắn dịch vụ sẽ tự động khấu trừ khỏi số cần trả để không thu trùng khi phát sinh thêm chỉ định CLS. | N | `billing.ts` (`refundableLines`, `prepaidCredit`) | `FR-BIL-001`, `FR-BIL-003` |
| `BR-BIL-003` | Ràng buộc (Hoàn tiền & Chống thu trùng) | Mỗi dòng dịch vụ chỉ được thu tối đa 1 lần (chặn thu trùng khi mở sẵn hộp thu ở nhiều tab). Khi hoàn tiền, hệ thống đánh dấu rõ từng dịch vụ đã thực hiện hay chưa để thu ngân quyết định; hình thức hoàn mặc định lấy theo phương thức của phiếu thu gần nhất. | N | `billing.ts`, `storeLogic.ts` | `FR-BIL-003`, `FR-REC-004`, `ERR-BIL-004` |
| `BR-EMR-001` | Ràng buộc (Khóa & Ký số EMR) | Mã bệnh án có định dạng `yy.mm.dd.000STT`. `Điều trị đến ngày` phải lớn hơn hoặc bằng `Điều trị từ ngày`. Bệnh án của lượt đã khám từ các ngày trước mặc định ở trạng thái `Đã đóng`. Chỉ cho phép Đóng hoặc Ký số khi lượt khám đã `Đã khám`. Bệnh án `Đã đóng` có thể **Mở lại** (ghi nhật ký truy cập); bệnh án `Đã ký số` `🧪` bị **khóa vĩnh viễn**. | Y (`alwaysSignExam`) | `emrData.ts`, `EmrDetail.tsx` | `FR-EMR-001`, `FR-EMR-002`, `ERR-EMR-001`, `ERR-EMR-002` |
| `BR-SCH-001` | Ràng buộc (Trùng lịch & Lịch nghỉ) | Hai khung giờ làm việc đang bật không được chồng lấn thời gian trong cùng thứ + loại lịch (với lịch cố định) hoặc cùng ngày (với lịch linh hoạt). Khai báo Lịch nghỉ không tự động hủy các lượt đã hẹn mà liệt kê danh sách các lượt trùng khung nghỉ để lễ tân liên hệ dời lịch. | N | `scheduleRules.ts` | `FR-SCH-002`, `ERR-SCH-001`, `ERR-SCH-002` |

---

## 6. Ma trận Lỗi & Thông báo (`ERR-`)

> Nguyên tắc thiết kế: Mỗi mã `ERR-` tương ứng với **1 điều kiện lỗi nguyên tử duy nhất**, khớp 1-1 với tham chiếu trong bảng `BR-` và văn bản thực tế trong ứng dụng.

| Mã lỗi | Màn hình / Field | Loại UI | Trigger | Điều kiện xảy ra | Nội dung thông báo nguyên văn (Tiếng Việt) | Hành vi UI & Trạng thái sau lỗi |
|---|---|---|---|---|---|---|
| `ERR-PAT-001` | `SCR-MED-02` / `07` · CCCD | Inline Error | Nhập hoặc Lưu hồ sơ | Số CCCD có nhập nhưng khác đúng `12 chữ số` | `"CCCD gồm 12 chữ số"` | Đổi viền ô CCCD sang đỏ, hiện chữ đỏ dưới ô, chặn lưu |
| `ERR-PAT-002` | `SCR-MED-02` / `07` · Mã BHYT | Inline Error | Nhập hoặc Lưu hồ sơ | Mã BHYT có nhập nhưng sai định dạng `2 chữ cái + 13 chữ số` | `"Mã BHYT gồm 15 ký tự (vd: TE1790123456789)"` | Đổi viền ô BHYT sang đỏ, hiện chữ đỏ dưới ô, chặn lưu |
| `ERR-PAT-003` | `SCR-MED-02` / `07` · Người thân | Inline Error | Lưu hồ sơ người bệnh | Người bệnh `< 16 tuổi` tại ngày khám nhưng chưa khai báo người thân | `"Người bệnh dưới 16 tuổi cần thông tin người thân"` | Hiện chữ đỏ tại trường Họ tên người thân, giữ nguyên dữ liệu đã nhập |
| `ERR-PAT-004` | `SCR-MED-02` / `07` · SĐT / Tên người thân | Inline Error | Nhập hoặc Lưu hồ sơ | Đã bật thông tin người thân nhưng bỏ trống Họ tên hoặc SĐT khác `10 chữ số` bắt đầu bằng `0` | `"Nhập họ tên người thân"` / `"Số điện thoại gồm 10 chữ số"` | Viền đỏ ô tương ứng dưới khối Người thân, chặn lưu |
| `ERR-PAT-005` | `SCR-MED-07` · Nút Xóa hồ sơ | Modal / Toast | Nhấn Xóa người bệnh | Người bệnh đã có ít nhất 1 lượt đang/đã khám hoặc có phiếu thu (`BR-PAT-004`) | `"Người bệnh đã có [X] lượt đã khám và [Y] phiếu thu. Bệnh án và chứng từ thu tiền cần được lưu trữ nên không thể xoá hồ sơ."` | Không xóa dữ liệu; giữ nguyên hồ sơ và lịch sử lượt khám |
| `ERR-REC-001` | `SCR-MED-02` / `04` · Nút Tiếp nhận | Toast | Nhấn Tiếp nhận lượt hẹn | Lượt đang ở trạng thái `Đã đăng ký` nhưng ngày hẹn nhỏ hơn ngày hiện tại | `"Lượt hẹn ngày [dd/mm/yyyy] đã qua. Huỷ lịch này rồi đăng ký lượt mới cho hôm nay."` | Giữ nguyên trạng thái `Đã đăng ký`, không đẩy vào hàng chờ hôm nay |
| `ERR-REC-002` | `SCR-MED-02` / `04` · Nút Tiếp nhận | Toast | Nhấn Tiếp nhận lượt hẹn | Lượt đang ở trạng thái `Đã đăng ký` nhưng ngày hẹn lớn hơn ngày hiện tại | `"Lượt hẹn ngày [dd/mm/yyyy]: chỉ tiếp nhận vào đúng ngày hẹn. Người bệnh đến sớm thì huỷ lịch này rồi đăng ký lượt mới cho hôm nay."` | Giữ nguyên trạng thái `Đã đăng ký`, hướng dẫn hủy lịch và tạo lượt hôm nay |
| `ERR-EXM-001` | `SCR-MED-03` · Sinh hiệu | Inline Error + Toast | Nhấn `Hoàn thành` | Thiếu giá trị `Chiều cao` hoặc `Cân nặng` khi hoàn thành khám | `"Vui lòng nhập chiều cao và cân nặng — Chỉ số bắt buộc trước khi hoàn thành khám"` | Cuộn tự động tới vùng Chỉ số sinh hiệu, tô đỏ ô thiếu, giữ lượt ở `Đang khám` |
| `ERR-EXM-002` | `SCR-MED-03` · Chẩn đoán | Toast | Nhấn `Hoàn thành` | Đơn đã kê ít nhất 1 thuốc nhưng chưa có Chẩn đoán | `"Nhập chẩn đoán trước khi hoàn thành — Đơn thuốc đã kê phải ghi chẩn đoán (mã ICD-10 hoặc tên bệnh)."` | Cuộn tự động tới vùng Chẩn đoán, giữ lượt ở `Đang khám` |
| `ERR-EXM-003` | `SCR-MED-03` · Nút Liên thông | Toast / Inline Alert | Nhấn Liên thông đơn `🧪` | Mã liên thông cơ sở trong Cấu hình chung chưa đủ đúng 5 ký tự chữ/số | `"Chưa khai Mã liên thông cơ sở (5 ký tự) ở Hệ thống › Cài đặt chung."` | Không cấp mã liên thông; giữ nguyên trạng thái đơn hiện tại |
| `ERR-EXM-004` | `SCR-MED-03` · Nút Liên thông | Inline Alert / Toast | Nhấn Liên thông đơn `🧪` | Đơn thuốc còn thiếu chẩn đoán, liều dùng, số lượng, hoặc thiếu cân nặng / họ tên bố mẹ (với trẻ `< 72 tháng`) | `"Đơn thuốc còn thiếu: [danh sách mục bắt buộc còn thiếu]."` | Chặn liên thông cho đến khi bổ sung đủ mục bắt buộc trên đơn |
| `ERR-CLS-001` | `SCR-MED-08` / `09` · Hành động dòng | Toast | Chọn Hủy / Không đến | Các chỉ định được chọn đều đã có kết quả hoặc đã hoàn thành (`BR-CLS-001`) | `"Không có chỉ định nào đổi được — Chỉ định đã có kết quả hoặc đã làm xong được giữ nguyên trạng thái"` | Giữ nguyên trạng thái `Hoàn thành`, không thay đổi tổng phí |
| `ERR-CLS-002` | `SCR-MED-08` / `09` · Upload tệp | Toast | Chọn tệp đính kèm KQ | Tệp không thuộc định dạng ảnh (`JPG`, `JPEG`, `PNG`) hoặc `PDF` | `"[Tên tệp]: chỉ hỗ trợ ảnh (jpg, jpeg, png) hoặc PDF"` | Từ chối tệp sai định dạng, giữ nguyên danh sách tệp hợp lệ |
| `ERR-CLS-003` | `SCR-MED-08` / `09` · Upload tệp | Toast | Chọn tệp đính kèm KQ | Tệp PDF `> 2MB`, vượt quá `5` tệp/phiếu hoặc tổng dung lượng phiên vượt `2,5MB` | `"[Tên tệp]: tệp PDF vượt quá 2MB"` / `"Chỉ thêm được tối đa 5 tệp"` / `"vượt bộ nhớ tệp của bản demo — đã dùng [X] / 2,5 MB"` | Không nạp tệp vượt ngưỡng; yêu cầu xóa bớt tệp cũ (trên bản demo) |
| `ERR-CLS-004` | `SCR-MED-08` / `09` · Lưu KQ CĐHA | Toast | Nhấn Lưu kết quả CĐHA | Bỏ trống đồng thời cả Mô tả, Kết luận và không có ảnh đính kèm | `"Nhập mô tả, kết luận hoặc thêm ảnh trước khi lưu"` | Giữ Modal mở để KTV bổ sung nội dung kết quả |
| `ERR-BIL-001` | `SCR-MED-02` · Modal Thu tiền | Inline Alert | Bỏ chọn dòng dịch vụ | Không chọn dịch vụ nào trong bảng danh sách thu tiền | `"Chọn ít nhất một dịch vụ để thu"` | Disable nút `Thanh toán` cho đến khi chọn ít nhất 1 dòng |
| `ERR-BIL-002` | `SCR-MED-02` · Khách thanh toán | Inline Alert | Nhập tiền mặt | Số tiền khách đưa nhỏ hơn số tiền khách cần trả | `"Khách thanh toán chưa đủ số tiền cần trả"` | Disable nút `Thanh toán` cho đến khi số tiền đưa `>=` số cần trả |
| `ERR-BIL-003` | `SCR-MED-02` · Phát hành HĐĐT | Inline Alert | Bật công tắc HĐĐT | Đã bật phát hành HĐĐT cho dịch vụ nhưng chưa lưu thông tin hóa đơn | `"Nhập thông tin hoá đơn trước khi thanh toán"` | Disable nút `Thanh toán`, mở/nhắc nhập Modal Thông tin HĐĐT |
| `ERR-BIL-004` | `SCR-MED-02` · Xử lý Thu tiền | Toast | Nhấn `Thanh toán` | Các dòng dịch vụ chọn vừa được thu ở phiếu khác/tab khác hoặc lượt vừa bị hủy | `"Không có dịch vụ nào cần thu — Các dòng đã chọn vừa được thu ở phiếu khác, hoặc lượt đã huỷ."` | Không tạo phiếu thu trùng; làm mới danh sách dịch vụ chưa thu |
| `ERR-BIL-005` | `SCR-MED-02` · Modal TT HĐĐT | Inline Error | Nhấn `Lưu thông tin` | Thiếu tên cá nhân/công ty hoặc sai định dạng MST (`10` hoặc `10-3` số), Email, SĐT | `"Mã số thuế gồm 10 số (hoặc 10 số + \"-\" + 3 số)"` / `"Email không hợp lệ"` / `"Số điện thoại gồm 10 chữ số"` | Viền đỏ ô lỗi ngay dưới label, không đóng Modal cho đến khi hợp lệ |
| `ERR-EMR-001` | `SCR-MED-06` · Thời gian điều trị | Toast | Nhấn `Lưu bệnh án` | `Điều trị đến ngày` nhỏ hơn `Điều trị từ ngày` | `"“Điều trị đến ngày” phải sau “Điều trị từ ngày”."` | Không lưu bệnh án; giữ nguyên dữ liệu đang soạn để bác sĩ chỉnh |
| `ERR-EMR-002` | `SCR-MED-06` · Đóng / Ký số EMR | Toast + Hint | Bật Đóng / Ký số & Lưu | Bật công tắc Đóng hoặc Ký số khi lượt khám chưa ở trạng thái `Đã khám` | `"Đóng / ký số bệnh án sau khi bác sĩ bấm Hoàn thành khám."` | Disable công tắc tương ứng hoặc chặn lưu Đóng/Ký cho tới khi lượt hoàn thành |
| `ERR-SCH-001` | `SCR-MED-05` · Ngày lịch mới | Inline Error / Toast | Lưu lịch nghỉ / linh hoạt | Tạo mới khung lịch linh hoạt hoặc lịch nghỉ vào ngày nhỏ hơn ngày hiện tại | `"Chọn ngày từ hôm nay trở đi"` | Không lưu lịch mới; giữ hộp thoại mở để chọn lại ngày hợp lệ |
| `ERR-SCH-002` | `SCR-MED-05` · Khung giờ | Inline Error / Toast | Bật / Lưu khung giờ | Hai khung giờ đang bật có khoảng thời gian giao nhau trong cùng thứ hoặc cùng ngày | `"Khung giờ bị trùng với khung giờ đang bật khác"` | Không lưu khung giờ chồng chéo; giữ người dùng tại hộp thoại cấu hình |

---

## 7. Yêu cầu Phi chức năng (`NFR-`) & Giả định Portfolio

> ⚠️ **Assumption (Portfolio Baseline):** Các chỉ tiêu `NFR-001..005` dưới đây là ngưỡng chuẩn thiết kế mục tiêu cho phòng khám 1 cơ sở (3–30 nhân sự) khi triển khai trên môi trường Production thực tế.

| Mã NFR | Hạng mục | Tiêu chuẩn định lượng kiểm chứng được |
|---|---|---|
| `NFR-001` | Hiệu năng phản hồi (Performance) | Thời gian tìm kiếm hồ sơ người bệnh / tra cứu mã ICD-10 / lọc danh sách lượt khám `P95 < 500ms` với tập dữ liệu `<= 50.000` hồ sơ và `<= 30` người dùng truy cập đồng thời. |
| `NFR-002` | Tính sẵn sàng & Môi trường (Availability) | Hoạt động ổn định trên trình duyệt Chrome/Edge bản mới nhất, độ phân giải Desktop tối thiểu `1280×720` (tối ưu `1440×900`); thời gian uptime mục tiêu bản Production `>= 99,5%` trong khung giờ khám (`07:00–21:00`). |
| `NFR-003` | Bảo mật & Phân quyền (Security) | Bản Production bắt buộc truyền tải qua `HTTPS (TLS 1.3)`, mật khẩu băm `Argon2id`/`bcrypt`, kiểm tra phân quyền RBAC tại cả tầng API/RLS database (không chỉ ẩn menu UI). |
| `NFR-004` | Truy vết & Lưu trữ Y tế (Audit & Retention) | Mọi thao tác xem/chỉnh sửa/mở lại bệnh án, hủy lượt khám, hoàn tiền phải ghi nhận đủ `người thực hiện`, `thời điểm`, `hành động`, `lý do`; lưu trữ tối thiểu `10 năm` cho bệnh án ngoại trú theo định hướng TT 46/2018/TT-BYT (và văn bản kế thừa). |
| `NFR-005` | Toàn vẹn Dữ liệu & Giao dịch (Integrity) | Thao tác thu tiền, cấp STT hàng chờ và sinh mã phiếu thu ở bản Production phải thực thi trong transaction nguyên tử (ACID), đảm bảo `0%` sinh trùng mã khi từ 2 lễ tân/thu ngân trở lên thao tác đồng thời. |
