# PM backlog — hoàn thiện tính năng sẵn có (nhánh `auto/hoan-thien`)

> `[CC]` làm theo vòng, trong worktree `clinic-auto/` (tách từ `ui/2026-11` @ `f9fa69b`, 03/12/2026).
> Mức: **P0** sai tiền / mất-hỏng dữ liệu / sập màn / sai trạng thái · **P1** luồng vướng, ca biên, chữ gây hiểu nhầm,
> bàn phím / trình đọc màn hình, lệch giữa các màn · **P2** đánh bóng, hiệu năng, nâng cấp sâu.
> Trạng thái: `[ ]` chưa làm · `[x]` xong (kèm commit) · `[-]` bỏ (kèm lý do).
> Mục ở "Chờ tôi quyết": người dùng đánh `[duyệt]` thì lần chạy sau làm luôn.
> Vai: LT = lễ tân, BS = bác sĩ, CLS = kỹ thuật viên CLS, TN = thu ngân, QL = quản lý.
> **Phạm vi (người dùng chốt 04/12):** chỉ màn máy tính 1280–2560px, giao diện sáng — không cần quan tâm điện thoại và giao diện tối
> (phần đã làm cho hai thứ này giữ nguyên, không đầu tư thêm).
> **Người bệnh (người dùng chốt 04/12):** nhi là chính, **không chặn người lớn** — không thêm luật chặn tuổi, không chuyển sang đa khoa
> (không thêm dịch vụ / thuốc / ICD cho người lớn). Quy tắc riêng cho trẻ giữ nguyên: người thân với bé dưới 16 tuổi, các mục đơn thuốc
> cho bé dưới 72 tháng (TT 26/2025).
> **Dự án portfolio / CV (người dùng nói 04/12):** kết nối ra ngoài (liên thông Bộ Y tế, hoá đơn điện tử, SMS / Zalo, ký số) chỉ cần mô phỏng
> ở mức hiển thị, kể cả khi có máy chủ; nghiệp vụ bên trong app (tiền, trạng thái, báo cáo) vẫn phải chạy đúng.

## Chờ tôi quyết

> **04/12 người dùng chốt:** Q-1 (a), Q-2 (a), Q-3 (a), Q-4 (a), Q-5 (a) — làm ở vòng 7 (Q-5 để sau, khi làm thì chỉ mô phỏng).
> **Đã làm ở vòng 7:** Q-1 → 7-01, Q-3 → 7-02, Q-2 → 7-03, Q-4 → 7-04. Q-5 → làm 04/12 theo lệnh người dùng, chỉ mô phỏng (mục "Q-5 (04/12)" cuối file).

- **Q-1. Quy tắc hồ sơ lệch giữa 2 form** (từ 1-31 ngăn chi tiết lượt dùng chung ngăn Người bệnh). Ngăn Người bệnh bắt buộc người thân cho bé dưới 16 tuổi + kiểm
  định dạng CCCD/BHYT; form Tiếp nhận không kiểm. Hồ sơ tạo ở quầy sau này sửa không lưu được nếu chưa thêm người thân.
  Chọn: (a) thêm kiểm tra vào form Tiếp nhận (chặn thêm khi nhập) hay (b) nới ở ngăn Người bệnh. File:
  `patients/PatientFormDrawer.tsx:74-84`, `reception/ReceptionIntakeView.tsx:323-346`. Lợi: LT.
- **Q-2. Bộ nhớ trình duyệt đầy (~5 MB) khi đính kèm nhiều tệp kết quả.** 5 tệp × 2 MB / chỉ định là vượt hạn mức; sau đó mọi thay đổi
  không lưu được. Đã làm trong phạm vi: báo rõ hơn khi lưu hỏng. Cần quyết: giới hạn tổng dung lượng tệp (chặn khi vượt) hay chuyển
  tệp sang IndexedDB (đổi cách lưu). File: `lib/files.ts`, `store/ClinicStore.tsx`. Lợi: CLS, mọi vai.
- **Q-3. Báo cáo "Dịch vụ chưa thu" lệch bố cục ảnh 142** (thấy ở vòng 4). Ảnh nhóm 3 cấp Ngày › Bác sĩ › **Người bệnh (mã)**, cuối bảng có
  "Tổng cộng N người bệnh"; app chỉ nhóm Ngày › Bác sĩ, tên người bệnh ghép vào từng dòng dịch vụ. Số tiền đúng, chỉ khác cách nhóm.
  Chọn: (a) làm theo ảnh (thêm cấp Người bệnh + dòng tổng số người bệnh) hay (b) giữ như hiện nay. File: `reports/ReportsPage.tsx`
  (khối Dịch vụ chưa thu, quanh dòng 520–580). Lợi: TN, QL.
- **Q-4. Hoàn tiền theo từng dòng khi huỷ lượt** (thấy ở vòng 5). Hiện huỷ lượt chỉ có "hoàn toàn bộ" hoặc "không hoàn". Ca thường gặp ở
  phòng khám nhỏ: đã thu công khám + xét nghiệm, bé làm xét nghiệm rồi bỏ về không gặp bác sĩ ⇒ đúng ra hoàn công khám, giữ tiền xét nghiệm.
  Cần chính sách hoàn tiền của phòng khám, và đụng 3 chỗ: hộp Huỷ lượt (chọn dòng hoàn), báo cáo Doanh thu theo loại dịch vụ (đang chia tiền
  hoàn theo tỉ lệ), danh sách Hoá đơn (đang gạch cả phiếu khi có hoàn). Đã làm trong phạm vi (5-03): cảnh báo + mặc định không tích hoàn khi
  có CLS đã làm. Hiện cũng **không có cách hoàn sau khi đã huỷ** (huỷ không hoàn rồi người nhà xin lại tiền công khám). Đề xuất: (a) hoàn theo
  dòng — mặc định chọn các dòng chưa thực hiện, kèm nút hoàn tiền trên lượt đã huỷ còn tiền; (b) giữ như nay. File: `reception/PaymentModals.tsx`,
  `store/storeLogic.ts` (`cancelVisit`), `reports/reportData.ts`, `reports/ReportsPage.tsx`. Lợi: TN, QL.
- **Q-5. Liên thông đơn thuốc quốc gia.** TT 26/2025/TT-BYT (Điều 13 k3b) bắt cơ sở khám chữa bệnh ngoài bệnh viện — gồm phòng khám tư —
  kê đơn điện tử và gửi lên Hệ thống đơn thuốc quốc gia từ 01/01/2026. Ảnh 029 có nút "Liên thông toa thuốc"; app chỉ mô phỏng "Gửi đơn
  thuốc" (SMS/Zalo). Làm thật cần tài khoản cơ sở + mã liên thông của bác sĩ trên hệ thống của Bộ Y tế và máy chủ gọi API (không gọi từ trình
  duyệt được), tức là việc của bản có máy chủ (Supabase), không phải bản demo. Chọn: (a) để sau khi có máy chủ; (b) thêm ô "Mã đơn
  thuốc quốc gia" nhập tay (BS dán mã lấy từ cổng của Bộ). Lợi: BS, QL.

## Vòng 1 (03/12)

Nguồn: 3 agent chỉ đọc (nghiệp vụ, giao diện, code/test) + tự kiểm chứng code. Đã lọc trùng, bỏ mục đã chờ quyết ở `HANDOFF.md` mục 9.

### P0

- [x] **1-01. Đổi Công khám sau khi đã thu ⇒ nợ treo không thu được / thu thừa.** Màn khám, ô Công khám không khoá khi dòng CK đã thu;
  phí tính theo giá mới nhưng dòng `consultation:ck` vẫn "đã thu". `examination/ExamSections.tsx:122`, `billing.ts:63-99`.
  Tái hiện: tiếp nhận 150k thu đủ → màn khám đổi sang dịch vụ 200k → Lưu → Thu tiền báo "đã thanh toán đủ" nhưng Lễ tân còn nợ 50k. Lợi: TN, QL.
  _Đã sửa:_ ô Công khám khoá + chú thích khi dòng CK đã thu; `saveExam` cũng giữ dịch vụ/giá đã chốt. +2 test.
- [x] **1-02. Phòng CLS đổi trạng thái thực hiện tuỳ ý.** Chỉ định đã có kết quả vẫn chuyển được sang Đã huỷ / NB không đến (thôi tính tiền) hoặc
  về Chờ thực hiện; đổi theo cả phiếu ghi đè cả chỉ định đã xong; không hỏi lại. `paraclinical/ParaclinicalListPage.tsx:104-110, 443`.
  Tái hiện: CLS › Xét nghiệm → phiếu đã có KQ chưa thu → menu trạng thái → Đã huỷ → phí lượt giảm. Lợi: CLS, TN.
  _Đã sửa:_ đã có KQ thì chip cố định "Hoàn thành" (store cũng chặn); đổi cả phiếu bỏ qua chỉ định đã làm / có KQ; Huỷ / NB không đến hỏi lại. +3 test.
- [x] **1-03. Chỉ định CLS nhập ở form Tiếp nhận không tới phòng CLS.** Không có `sentAt` nên danh sách CLS / Báo cáo CLS bỏ qua; lượt "Cận lâm sàng"
  (không qua bác sĩ) không làm được. `reception/ReceptionIntakeView.tsx:418`, `paraclinical/clsData.ts:68`. Tái hiện: Thêm bệnh mới → CK "Mặc định"
  → thêm XN → Đăng ký khám → CLS › Xét nghiệm trống. Lợi: LT, CLS, QL.
  _Đã sửa:_ tiếp nhận (Khám bệnh / chuyển Chờ khám) là gửi chỉ định chưa gửi tới nơi thực hiện, như nút "Gửi" ở màn khám. +1 test, +1 E2E.
- [x] **1-04. Chia doanh thu Công khám / CLS sai, có thể âm.** Phiếu không ghi dòng tính hết vào CK; phiếu có "Đã tạm thu trước" tính CK đủ giá.
  `reports/reportData.ts:55-95` (Tổng quan + Báo cáo). Tái hiện: Lễ tân lọc "Một phần" → Thu tiền → Tổng quan: Doanh thu dịch vụ bị trừ. Lợi: QL.
  _Đã sửa:_ phiếu không dòng tính vào CK tới hết phí CK (dư là CLS); phiếu có dòng trừ phần đã tạm thu khỏi CK. +3 test.
- [x] **1-05. Mở app ở 2 tab thì tab lưu sau xoá thao tác của tab kia.** Không nghe sự kiện `storage`. `store/ClinicStore.tsx:109-142`.
  Tái hiện: tab A tiếp nhận bé mới → tab B (mở trước) bấm đổi màn → tải lại: bé mới mất. Lợi: mọi vai.
  _Đã sửa:_ nghe sự kiện `storage`: tab khác lưu thì nạp dữ liệu đó, giữ màn / bộ lọc của tab này, không ghi ngược lại. +1 test; thử 2 tab trên trình duyệt.
- [x] **1-06. Để tab mở qua đêm ⇒ lần tải sau dời ngày cả lượt thật vừa nhập.** `demo-day` chỉ ghi lúc nạp. `store/ClinicStore.tsx:21-49`,
  `demoShift.ts`. Tái hiện: mở 03/12, để qua 04/12 tiếp nhận vài bé, tải lại ⇒ các lượt đó nhảy sang 05/12. Lợi: mọi vai.
  _Đã sửa:_ mỗi lần lưu thành công ghi ngày của bộ dữ liệu = hôm nay (`saveWithDemoDay`). +1 test.
- [x] **1-07. Chọn khoảng ngày "Tuỳ chọn" không bấm được ngày** (nghi: lịch con nằm portal khác, Popover cha đóng khi mousedown).
  `ui/DateRangePicker.tsx:109`, `ui/Popover.tsx:58-70`; dùng ở Báo cáo, Báo cáo CLS, danh sách CLS. Lợi: QL, TN, CLS.
  _Đã sửa:_ Popover biết lớp nổi lồng nhau (bấm trong lớp mở sau không đóng lớp trước; Esc chỉ đóng lớp trên cùng). +1 E2E.

### P1

- [x] **1-08. Cảnh báo dị ứng khi kê chỉ dựa vào bản nháp.** Thêm dị ứng vào hồ sơ trong lúc khám / sau lần lưu đầu thì kê đúng thuốc đó không cảnh báo.
  `examination/PrescriptionSection.tsx:56-75`. Lợi: BS.
  _Đã sửa:_ đối chiếu cả ô Dị ứng của phiếu khám lẫn tiền sử dị ứng trong hồ sơ (`allergyTextFor`). +1 test.
- [x] **1-09. Áp combo làm tăng số lượng chỉ định đã thu / đang làm** (bỏ qua khoá). `reception/ParaclinicalOrderModal.tsx:159`. Lợi: TN.
  _Đã sửa:_ `comboQuantity` giữ nguyên chỉ định đã khoá. +1 test.
- [x] **1-10. Thu trước ở Tiếp nhận rồi tổng về 0đ ⇒ phiếu thu 0đ + "Đã thanh toán"** (trái K5); tổng giảm thì không nhắc trả lại khách.
  `reception/ReceptionIntakeView.tsx:431-433, 1131`, `storeLogic.ts:165-190`. Lợi: LT, TN.
  _Đã sửa:_ tổng 0đ thì không thu trước, store không sinh phiếu 0đ (lượt 0đ luôn "Không thanh toán"); cảnh báo ghi rõ số trả lại khách. +1 test.
- [x] **1-11. Màn khám không hiện chỉ định bị CLS huỷ / NB không đến;** "Tạm tính" nhóm CLS cộng cả chúng ⇒ lệch thanh tổng.
  `examination/ParaclinicalSection.tsx:131, 180-191`. Lợi: BS.
  _Đã sửa:_ nhãn "Đã huỷ" / "NB không đến" + "Không tính tiền"; tạm tính và số hoàn thành bỏ chỉ định đó (trừ khi đã thu).
- [x] **1-12. Báo cáo CLS: doanh thu cộng cả chỉ định huỷ / chưa thu; phiếu có 1 chỉ định huỷ thì mãi "Chưa thanh toán".**
  `paraclinical/clsData.ts:83-84`, `ClsReportPage.tsx:54-62`. Lợi: QL.
  _Đã sửa:_ `buildOrderGroups` (thuần): tổng tiền chỉ tính chỉ định còn tính phí, "Đã thanh toán" xét trên chỉ định tính phí, phiếu toàn huỷ là "Không tính tiền"; lọc thanh toán theo đó. +2 test.
- [x] **1-13. "Dịch vụ chưa thu" báo nợ cao hơn thực tế** (không trừ tiền đã tạm thu). `reports/ReportsPage.tsx:507`. Lượt mẫu "Một phần"
  CK 150k đã thu 80k ⇒ báo nợ 150k. Lợi: TN, QL.
  _Đã sửa:_ thêm dòng âm "Đã tạm thu trước" cho lượt có tạm thu (`unpaidReportLines`), tổng khớp số còn lại. +2 test.
- [x] **1-14. Chỉ định lại dịch vụ đã huỷ / NB không đến vẫn mang trạng thái cũ** (`mergeOrders` ghép theo nơi làm + dịch vụ).
  `examination/ExamWorkspace.tsx:198-206`. Lợi: BS, CLS.
  _Đã sửa:_ `mergeOrderStatus` (thuần): chọn lại dịch vụ đã huỷ / NB không đến thành chỉ định mới. +1 test.
- [x] **1-15. Đặt lịch ngày tới ở quầy không hiện trong Lịch hẹn** (luôn `walk_in`). `ReceptionIntakeView.tsx:422`, `schedule/AppointmentsPage.tsx:51`. Lợi: LT.
  _Đã sửa:_ lượt tạo ở quầy cho ngày sau hôm nay là "Đặt trước" (`booked`). +1 test, +1 E2E.
- [x] **1-16. Hoàn thành khi còn chỉ định chờ kết quả không có nhắc.** `ExamWorkspace.tsx:138-165` — thêm dòng nhắc vào hộp xác nhận sẵn có. Lợi: BS.
  _Đã sửa:_ nhắc "Còn N chỉ định chờ kết quả…" trong hộp xác nhận chưa chẩn đoán và trong thông báo hoàn thành (không chặn).
- [x] **1-17. Hộp xác nhận focus sẵn nút nguy hiểm; nút xoá không đồng bộ** (xoá người bệnh / CLS / mục Hệ thống là nút xanh "Xác nhận").
  `ui/ConfirmDiscardModal.tsx:52`, `PatientsPage.tsx:197`, `PatientProfile.tsx:248`, `ClsSettingsPage.tsx:220`, `systemSections.tsx:503,801`. Lợi: mọi vai.
  _Đã sửa:_ hộp xác nhận focus sẵn nút Huỷ/Không; 5 hộp xoá dùng nút "Xác nhận" đỏ như ảnh 117. Đã thử: xoá người bệnh → focus "Huỷ", nút đỏ.
- [x] **1-18. Đóng hộp thoại có ô autoFocus thì focus rơi về `body`.** `ui/Modal.tsx:30, 72`. Lợi: người dùng bàn phím.
  _Đã sửa:_ nhớ lịch sử focus, tìm đúng nút đã mở (kể cả mở từ menu Thao tác đã đóng). +1 E2E; thử tay: Thêm / Thao tác → Chỉnh sửa → Esc trả focus đúng nút.
- [x] **1-19. Thiếu hỏi lại khi đóng lúc còn thay đổi / thao tác xoá hàng loạt:** Trả kết quả CĐHA (Esc mất chữ + ảnh, chọn mẫu ghi đè, xoá tất cả ảnh),
  "Xoá toàn bộ thuốc", ngăn Thêm/Sửa người bệnh, Xoá lịch làm việc/nghỉ. `paraclinical/ImagingResultEditor.tsx`, `PrescriptionSection.tsx:106`,
  `PatientFormDrawer.tsx:119`, `schedule/scheduleModals.tsx:288,365`. Lợi: CLS, BS, LT, QL.
  _Đã sửa:_ CĐHA: đóng khi chưa lưu / chọn mẫu đè chữ đang nhập / xoá tất cả ảnh đều hỏi lại; Xoá toàn bộ thuốc, Xoá lịch (làm việc, nghỉ) hỏi lại; ngăn Thêm/Sửa người bệnh đóng khi đã sửa thì hỏi "Huỷ các thay đổi?". +3 test, +1 E2E; thử tay CĐHA và Xoá lịch.
- [x] **1-20. Hộp "Tìm người bệnh cũ" chặn mọi Enter ⇒ Tab tới "Thêm bệnh mới" + Enter lại chọn người đang tô sáng.**
  `reception/ExistingPatientSpotlightModal.tsx:68-93`. Lợi: LT.
  _Đã sửa:_ phím mũi tên / Enter chỉ điều khiển danh sách khi đang ở ô tìm; Tab tới nút nào thì tô sáng nút đó. +1 E2E; thử tay: gõ tên + Enter vẫn chọn đúng người.
- [x] **1-21. Lịch làm việc: Enter trên lịch có sẵn lại mở hộp "Thêm".** `schedule/SchedulePage.tsx:181-185`. Lợi: QL.
  _Đã sửa:_ ô ngày chỉ nhận Enter/Space khi chính ô được focus; ngày đã qua không còn là nút. Trước đây hộp "Điều chỉnh" mở ra với form trống (lưu sẽ sai) — thêm `key` theo id lịch để form luôn nạp đúng. +1 E2E (đã xác nhận test hỏng trên code cũ).
- [x] **1-22. Toast che nút Lưu / Hoàn thành / Đăng ký ở thanh cuối, rê chuột vào thì không tắt.** `ui/Toast.tsx:50`. Lợi: BS, LT.
  _Đã sửa:_ toast tự nâng lên trên thanh nút cuối đang hiện (chân màn Khám / Tiếp nhận, chân ngăn kéo / hộp thoại, cột nút CĐHA), đo lại khi đổi cỡ cửa sổ. +4 test; thử tay: Lưu ở màn Khám → toast nằm trên thanh nút.
- [x] **1-23. Tên người bệnh bị cắt không xem được tên đủ** (bảng Lễ tân/Khám/Lịch hẹn, thẻ điều phối, hàng chờ). `reception/columns.tsx:44`. Lợi: LT, BS.
  _Đã sửa:_ rê chuột hiện tên đủ (`title`) ở cột Họ và tên (bảng Lễ tân / Khám bệnh), thẻ điều phối, hàng chờ khám, hộp Thêm bệnh cũ (cả địa chỉ). Thử tay: bảng Lễ tân có `title`.
- [x] **1-24. `UnderlineSelect` (Công khám, Nhóm máu, Mối quan hệ ở Tiếp nhận) không chọn được bằng phím, nút thiếu nhãn.**
  `reception/UnderlineControls.tsx:206-221`. Lợi: LT.
  _Đã sửa:_ nút là `combobox` có nhãn "Tên ô: giá trị", danh sách `listbox/option`; ô không tìm kiếm: ↓/↑ mở và đi dòng, Home/End, Enter/Space chọn, Tab đóng; lỗi gắn `aria-invalid`/`aria-describedby`. +1 E2E, sửa 3 bộ chọn E2E cũ theo vai mới.
- [x] **1-25. Lỗi kiểm tra ô không gắn `aria-invalid`/`aria-describedby`; ngăn Người bệnh bấm Lưu có lỗi không đưa tới ô lỗi.**
  `UnderlineControls.tsx:34,79,226`, `PatientFormDrawer.tsx:302`. Lợi: LT.
  _Đã sửa:_ ô nhập / ô ngày / ô chọn ở Tiếp nhận gắn `aria-invalid` + `aria-describedby` tới dòng lỗi; ngăn Người bệnh bấm Lưu còn lỗi thì focus ô lỗi đầu tiên (ô Họ tên, SĐT… giờ được gắn nhãn tự động). +1 E2E; thử tay form Tiếp nhận: 4 ô lỗi đều được đánh dấu.
- [x] **1-26. `DatePicker` không gõ được ngày, nút không có nhãn cho trình đọc màn hình.** `ui/DatePicker.tsx:38-56`. Lợi: LT, BS.
  _Đã sửa:_ ô ngày gõ thẳng dd/mm/yyyy (tự chèn "/", ngày sai / ngoài khoảng thì trả lại khi rời ô), nút lịch có nhãn "Mở lịch: <tên ô>"; ô ngày tái khám có nhãn riêng. Gộp phần đọc ngày gõ tay với ô ngày ở Tiếp nhận vào `lib/date.ts`. +4 test, +1 E2E; thử tay ô ngày tái khám.
- [x] **1-27. Bản in dài có thể chỉ ra trang đầu** (lớp phủ `fixed overflow` khi in); thiếu `break-inside: avoid`. `index.css:305-320`. Lợi: BS, TN.
  _Đã sửa:_ khi in: phần không chứa vùng in ẩn hẳn (không ra trang trắng), lớp phủ / hộp thoại / khung cuộn bao quanh bỏ cố định và bỏ cắt, dòng bảng / ảnh không bị cắt đôi, tiêu đề bảng lặp lại mỗi trang; phiếu tiếp nhận in hết (bỏ giới hạn cao 70vh khi in). +1 E2E (in bệnh án, đã xác nhận hỏng trên CSS cũ). Chưa in ra giấy / PDF thật.
- [x] **1-28. Đổi "Ngày khám" ở màn khám giữ STT/mã của ngày cũ ⇒ trùng STT, trùng mã bệnh án ở ngày mới.** `ExamSections.tsx:118`. Lợi: LT, BS.
  _Đã sửa:_ lưu khám với ngày khác ⇒ cấp lại STT + mã lượt theo ngày mới (trong `saveExam`). +1 test; thử tay: đổi 03/12 → 04/12, mã thành `YMD20261204…07`, không trùng.
- [x] **1-29. Số lượng thuốc tính sai do số thực** (0,2 × 3 × 5 = 3,0000000004 ⇒ làm tròn lên 4). `examination/examDraft.ts:131-134`. Lợi: BS.
  _Đã sửa:_ làm tròn tới 6 chữ số thập phân trước khi làm tròn lên. +3 ca test (0,2×3×5 = 3; 0,1×3×7 = 3; 0,3×3×7 = 7).
- [x] **1-30. Ngày tạo hồ sơ lấy theo giờ UTC** (tạo lúc 0–7h hiện ngày hôm trước). `PatientsPage.tsx:55,184`, `VisitDetailDrawer.tsx:357`. Lợi: LT.
  _Đã sửa:_ hàm `localDateOf` (lib/date) đổi mốc UTC sang ngày giờ máy; dùng cho cột/lọc "Ngày tạo" ở Người bệnh và ngăn chi tiết lượt. +2 test; thử tay cột Ngày tạo.
- [x] **1-31. Sửa hồ sơ trong ngăn chi tiết lượt chỉ sửa địa chỉ chữ tự do ⇒ lượt sau form Tiếp nhận nạp lại địa chỉ / người thân cũ.**
  `reception/forms.tsx:64-75`, `VisitDetailDrawer.tsx:319`. Lợi: LT.
  _Đã sửa:_ nút "Sửa hồ sơ" ở tab Hành chính mở đúng ngăn Chỉnh sửa người bệnh (tỉnh / phường / số nhà, người thân) ⇒ một dữ liệu chung cho mọi màn. Form rút gọn cũ `reception/forms.tsx` không còn nơi dùng nên đã xoá (một phần 1-37). +1 E2E.

### P2

- [x] **1-32.** Hộp Quản lý đơn mẫu mở lại còn dữ liệu cũ; "Lưu thành đơn mẫu" không chặn tên trùng. `TemplateManagerModal.tsx:21`, `PrescriptionSection.tsx:396`.
  _Đã sửa:_ hộp Quản lý đơn mẫu gắn lại mỗi lần mở; "Lưu thành đơn mẫu" dùng chung quy tắc tên với Đổi tên (`templateNameError`): báo trùng ngay khi gõ, store cũng chặn. +1 test, +1 E2E. Chưa thử tay hộp Lưu thành đơn mẫu.
- [x] **1-33.** Hoàn tiền khi huỷ lượt mặc định Tiền mặt dù khách trả bằng ví/chuyển khoản. `reception/PaymentModals.tsx:40`.
  _Đã sửa:_ hình thức hoàn mặc định theo phiếu thu gần nhất (`defaultRefundMethod`), cả ở hộp Huỷ lượt và trong store; vẫn đổi được. +1 test; thử tay: lượt trả bằng ví ⇒ hộp huỷ chọn sẵn "Ví điện tử".
- [x] **1-34.** Store không tự chặn chuyển trạng thái sai (`setVisitStatus`, `cancelVisit` lượt đã khám, `checkout` dòng đã thu) + test.
  _Đã sửa:_ `STATUS_FLOW` (Đã đăng ký → Chờ / Đang khám → Đã khám; huỷ chỉ qua `cancelVisit`); không huỷ lượt đã khám / đã huỷ; thu tiền bỏ dòng đã thu, dòng lặp, lượt đã huỷ. Các nơi gọi báo cảnh báo khi bị chặn thay vì báo thành công giả. +3 test; thử tay: Tiếp nhận từ ngăn chi tiết vẫn chạy.
- [x] **1-35.** Còn `ink-5` cho chữ (`ClsSettingsPage.tsx:141`, `PatientProfile.tsx:161`, `index.css:333`); tiêu đề cột tiền căn trái ở Báo cáo / Báo cáo CLS.
  _Đã sửa:_ chữ `ink-5` → `ink-4` (dịch vụ tạm dừng, lượt đã huỷ trong hồ sơ, chữ "đ" ở ô tiền, dấu "/" huyết áp, ngày ngoài tháng ở Lịch làm việc, gợi ý ô soạn thảo); giữ `ink-5` cho biểu tượng trang trí, nút bị khoá, dòng chấm in. Tiêu đề cột số / tiền căn phải ở 5 bảng Báo cáo và Báo cáo CLS. Thử tay: Doanh thu bán hàng.
- [x] **1-36.** Hiệu năng màn khám: `JSON.stringify` cả bản nháp (kèm ảnh base64) mỗi phím; `revenueEntries` gọi 2 lần; `paidLineKeys` lặp theo từng chỉ định.
  _Đã sửa:_ bản chụp "chưa lưu" bỏ kết quả CLS (ảnh / tệp) và chỉ tính lại khi bản nháp đổi; `paidLineKeys` nhớ theo đối tượng lượt (WeakMap, dữ liệu không sửa tại chỗ); báo cáo tổng quan tính doanh thu một lần. +1 test; thử tay: gõ → "Chưa lưu", xoá lại → hết.
- [x] **1-37.** Dọn mã chết: ~~`forms.tsx`~~ (đã xoá ở 1-31), action `ADD_RESULT_TEMPLATE`, import rỗng `ExamWorkspace.tsx:20`.
  _Đã sửa:_ bỏ action `ADD_RESULT_TEMPLATE` (không nơi nào gọi) và import rỗng (trùng với thay đổi chưa commit ở `clinic/` — gộp không xung đột vì giống hệt).
- [x] **1-38.** Trạng thái trống khi đang lọc ở Người bệnh / Bệnh án / CLS chỉ "Không có dữ liệu" (Lễ tân ghi rõ + nút xoá lọc).
  _Đã sửa:_ Người bệnh (tìm không ra ⇒ nêu từ khoá + "Xoá từ khoá"; không từ khoá ⇒ nhắc tìm trên toàn bộ hồ sơ), Bệnh án điện tử và danh sách CLS (đang lọc ⇒ "Xoá bộ lọc"). Chỉ chữ + nút, như Lễ tân. +1 E2E; thử tay danh sách Xét nghiệm.
- [x] **1-39.** Nhãn trình đọc màn hình chung chung ("Thao tác", "Xoá", "Giảm giá" mọi dòng); ô chọn số dòng / phương thức thu thiếu nhãn; thiếu `aria-sort`.
  _Đã sửa:_ nút từng dòng đọc kèm tên (Thao tác: <tên NB>, Xoá <tên dịch vụ>, Giảm giá <tên dòng>, Thao tác chỉ định: <tên>, hoá đơn <mã>, danh mục/nhân viên ở Quản lý); nút VNĐ/% có `aria-pressed`; `Select` nhận `ariaLabel` → "Số dòng mỗi trang", "Phương thức thanh toán"; cột sắp xếp ở Người bệnh, Bệnh án có `aria-sort` (Tiếp nhận đã có).
- [x] **1-40.** Định dạng tiền "150.000 đ" vs "150.000đ", ngày giờ 4 kiểu khác nhau.
  _Đã sửa:_ tiền thống nhất một kiểu `formatMoney` ("150.000đ") ở Tổng quan, bảng Lễ tân dạng thẻ, ô chọn Công khám (khám + tiếp nhận), thẻ số liệu Báo cáo / Báo cáo CLS. Ngày giờ theo kiểu chung "giờ ngày" (như ảnh tham chiếu 021, 028: "14:53 13/11/2026"): sửa đầu ngăn chi tiết lượt (trước là "ngày · giờ"). _Giữ nguyên:_ "giờ - ngày" ở Lịch sử bệnh / Hồ sơ (đúng ảnh 021), nhật ký truy cập bệnh án có giây (cần cho nhật ký).
- [x] **1-41.** Điện thoại: Hồ sơ người bệnh / Xem kết quả / Trả kết quả CĐHA / Bệnh án 2 cột cố định; khung `h-screen` bị thanh địa chỉ che.
  _Đã sửa:_ dưới 768px 4 màn xếp dọc, cuộn cả trang (máy tính giữ nguyên 2 cột); đầu Hồ sơ người bệnh xuống dòng thay vì vỡ chữ; ô thông tin Bệnh án 2 cột, mã dài tự xuống dòng; hộp kết quả CĐHA: nút đóng luôn ở dòng tiêu đề. Khung app `h-dvh`. **Phát hiện thêm:** trạng thái trống trong bảng rộng (cuộn ngang) nằm giữa bảng 960px nên trôi khỏi màn hình điện thoại — `EmptyState` dính mép trái, rộng tối đa bằng màn hình. +1 E2E (375px); thử tay 4 màn ở 375×812 và 1280×800.
- [x] **1-42.** Enter không gửi form ở các hộp sửa; chuyển màn không đưa focus vào nội dung; màn khám 2 `h1`.
  _Đã sửa:_ `Modal`/`Drawer` nhận `onSubmit` (thân + chân hộp nằm trong `<form>`, nút lưu `type="submit"`): Enter lưu ở hộp Công khám, Cơ cấu tổ chức, Nhân viên, Hoá đơn điện tử, Khung giờ / Lịch linh hoạt / Lịch nghỉ, Điều chỉnh CLS (hộp thu tiền **không** dùng để tránh thu nhầm). Chuyển màn ⇒ focus vào vùng nội dung (bỏ qua khi có hộp thoại hoặc màn mới tự focus ô). Màn khám: hàng chờ là `h2`, chỉ còn 1 `h1` (lượt đang khám). **Phát hiện thêm khi thử tay:** `Portal` chỉ vẽ ở lần render thứ hai nên hộp thoại không có ô tự focus không nhận focus và Tab thoát ra ngoài hộp — sửa `Portal` vẽ ngay. +2 E2E (Enter lưu; focus + Tab vòng trong hộp), sửa 2 E2E theo hành vi mới.
- [x] **1-43.** Dời ngày demo dời cả Lịch nghỉ / Lịch linh hoạt người dùng tự đặt; báo cáo Hoá đơn không đánh dấu phiếu đã hoàn.
  _Đã sửa:_ báo cáo Hoá đơn: phiếu của lượt đã hoàn tiền gạch số tiền + nhãn "Đã hoàn tiền" (rê chuột xem số và giờ hoàn), file tải về ghi kèm. _Giữ nguyên:_ dời ngày demo áp cho mọi dữ liệu người xem đã tạo (lượt khám cũng dời) nên lịch nghỉ / linh hoạt dời theo là nhất quán. Thử tay: 30 ngày có 2 phiếu đã hoàn.

### Báo cáo vòng 1 (03–04/12)

- **Kết quả:** 43/43 mục xong (P0 7, P1 24, P2 12), không mục nào bỏ. 44 commit `[CC]` từ `f985c26` tới `d959955`, mỗi commit đã qua
  `tsc` + Vitest + Playwright E2E + thử trên trình duyệt cổng 8445. Test: Vitest 139 → **179**, E2E 12 → **29**.
- **Phát hiện thêm trong lúc làm (đã sửa luôn trong task):** `Portal` vẽ chậm một nhịp nên hộp thoại không có ô tự focus không nhận
  focus và Tab thoát ra ngoài hộp (1-42); trạng thái trống trong bảng rộng trôi khỏi màn điện thoại (1-41).
- **Chạy tay ca đủ luồng (04/12, cổng 8445, 1280 px):** tiếp nhận NB mới (đăng ký → Tiếp nhận → Vào khám) → khám (sinh hiệu) → chỉ định
  X-quang + Công thức máu, gửi lab → CĐHA trả kết quả (mô tả, kết luận), XN trả kết quả kèm tệp PDF → khám lại (thấy "Kết quả 2", sinh hiệu
  còn nguyên) → chẩn đoán J20.9 → kê Paracetamol (3 ngày × 2 = 6 gói) → thu tiền (giảm 20.000đ toàn phiếu, khách đưa 400.000đ, thừa 60.000đ)
  → Hoàn thành. 0 lỗi console.
- **Đối chiếu báo cáo (hôm nay, trước → sau):** Tổng quan 650.000 → 990.000đ (Phòng khám 780.000 + Dịch vụ 210.000), lượt khám 2 → 3,
  đơn thuốc 0 → 1, chỉ định 1 → 3, khách mới 0 → 1. Doanh thu bán hàng: 4 phiếu, gốc 1.010.000 − giảm 20.000 = thuần 990.000đ — khớp Tổng quan.
  Báo cáo CLS: 2 dòng của ca này "Đã thanh toán", 120.000 + 90.000, giảm 0 (giảm toàn phiếu tính vào công khám) — khớp phần Dịch vụ 210.000.
- **Ghi lại cho vòng 2:** thông báo nổi đè lên chân hộp Thu tiền / phiếu thu (chân hộp cách đáy màn > 48px nên không được nâng);
  ô tìm chẩn đoán còn giữ chữ sau khi chọn mã.
- **Chưa kiểm:** in ra giấy / PDF thật; điện thoại thật (mới thử khổ 375×812 giả lập); giao diện tối sau các thay đổi vòng 1.

## Vòng 2 (04/12)

Nguồn: lỗi thấy khi chạy tay ca đủ luồng cuối vòng 1 + tự rà (giao diện tối, khổ điện thoại 375px, nút thiếu `type` trong form mới,
sắp xếp làm đổi mảng gốc của store — hai mục sau không thấy lỗi). `ui/2026-11` không có commit mới (vẫn `f9fa69b`).

### P1
- [x] **2-01.** Thông báo nổi đè lên nút ở chân hộp Thu tiền / phiếu thu (TN). Nguyên nhân: toast vẫn né thanh nút của màn khám nằm dưới
  lớp phủ nên bị nâng đúng vào chân hộp, và không đo lại khi hộp mở / đóng.
  _Đã sửa:_ có hộp thoại thì chỉ né thanh nút của lớp trên cùng; đo lại khi lớp phủ mở / đóng; xét cả chiều cao chồng toast (chân hộp
  lọt vào chỗ toast đang nằm thì nâng lên). +1 test đơn vị, +1 E2E (1280×600: lưu ở màn khám rồi mở Thu tiền, toast không chồng chân hộp).
- [x] **2-04.** Form Tiếp nhận bấm Khám bệnh / Đăng ký khi còn lỗi: chỉ có thông báo, con trỏ nằm lại ở nút cuối màn, ô lỗi khuất phía trên
  (LT; thấy khi chạy tay ca vòng 2). _Đã sửa:_ đưa con trỏ tới ô lỗi đầu tiên và cuộn tới giữa màn (như ngăn Người bệnh ở 1-25). Bổ sung E2E.

### P2
- [x] **2-02.** Ô tìm chẩn đoán còn giữ chữ (vd. "J02") sau khi đã chọn mã và đóng danh sách — trông như chưa nhập xong (BS).
  _Đã sửa:_ chữ tìm đã dùng để chọn mã thì đóng danh sách (Esc, bấm ra ngoài, Tab) là xoá; chữ chưa dùng vẫn giữ để thêm chẩn đoán tự do. Ô này dùng chung ở màn khám và Bệnh án. Bổ sung E2E khám bệnh.
- [x] **2-05.** Hộp Thêm chỉ định CLS: nút "+" / "Bỏ chọn" mỗi dòng, nút tăng / giảm / xoá số lượng đều cùng một tên — trình đọc màn hình
  không biết đang thêm dịch vụ nào (BS, LT).
  _Đã sửa (`5559dbf`):_ đọc kèm tên dịch vụ ("Thêm chỉ định Siêu âm bụng tổng quát", "Tăng số lượng …", "Xoá chỉ định …"). Ô chọn mẫu /
  camera ở hộp trả kết quả CĐHA đã có nhãn (kiểm lại, không sửa).
- [x] **2-03.** Điện thoại: cột "Người bệnh" ở danh sách CĐHA / Xét nghiệm bị bóp còn vài chữ một dòng (CLS).
  _Đã sửa:_ cột giữ tối thiểu 180px (bảng cuộn ngang). Thử 375px: các bảng khác không có cột chữ nào bị bóp (cột hẹp còn lại là STT / ô tích / liều).

### Báo cáo vòng 2 (04/12)

- **Kết quả:** 5/5 mục xong (P1: 2-01, 2-04; P2: 2-02, 2-03, 2-05), không mục nào bỏ. Commit `0da14b5`, `320090e`, `5e195d3`, `3172a72`,
  `5559dbf`; mỗi commit qua `tsc` + Vitest (180) + E2E (30) + thử trên trình duyệt cổng 8445.
- **Chạy tay ca đủ luồng lần 2 (đi đường khác vòng 1):** form tiếp nhận bấm thẳng "Khám bệnh" (thiếu Tỉnh ⇒ chặn, con trỏ tới ô lỗi — từ đây
  ra 2-04) → khám (sinh hiệu) → chỉ định Siêu âm bụng, gửi → CĐHA trả kết quả bằng mẫu "bình thường" → khám lại thấy "Kết quả 1" → chẩn đoán
  K59.0 và kê Men vi sinh chỉ bằng bàn phím (gõ + Enter; ô tìm tự trống) → **Hoàn thành trước, thu sau** ở bảng Lễ tân: giảm 10% dòng Siêu âm,
  chuyển khoản → phiếu thu đúng (Siêu âm 150.000 − 15.000 = 135.000; tổng 435.000đ). Toast không đè chân hộp phiếu. 0 lỗi console.
- **Đối chiếu báo cáo (hôm nay, sau ca vòng 1 → sau ca vòng 2):** Tổng quan 990.000 → 1.425.000đ (Phòng khám 1.080.000 + Dịch vụ 345.000),
  4 lượt khám, 2 đơn thuốc, 4 chỉ định, 2 khách mới. Doanh thu bán hàng: 5 phiếu, gốc 1.460.000 − giảm 35.000 (20.000 toàn phiếu + 15.000
  dòng) = thuần 1.425.000đ — khớp. Báo cáo CLS: dòng Siêu âm 150.000 / giảm 15.000 / 135.000, "Đã thanh toán" — khớp phần Dịch vụ.
- **Đã rà, không thấy lỗi:** sắp xếp danh sách đều làm trên bản sao (không đổi dữ liệu store); mọi `<button>` có `type` rõ (form mới ở
  1-42 không bị nút lạ gửi nhầm); giao diện tối của hộp sửa / hồ sơ người bệnh; các bảng ở 375px không còn cột chữ bị bóp.
- **Chưa kiểm:** in ra giấy / PDF thật; điện thoại thật.

## Vòng 3 (04/12)

Nguồn: tự rà các phần chưa đi qua ở 2 ca chạy tay (Bệnh án điện tử, các báo cáo phụ, huỷ lượt đã thu + hoàn tiền) và ca chạy tay thứ ba
(khách đặt lịch → Tiếp nhận → Xét nghiệm → thu tiền 2 lần → Bệnh án). `ui/2026-11` vẫn `f9fa69b`.

### P1
- [x] **3-01.** Bệnh án điện tử còn 4 ô ngày gốc của trình duyệt (Ngày tạo, Thời hạn BHYT, Điều trị từ / đến ngày): hiện theo ngôn ngữ máy
  ("12/04/2026" cho ngày 04/12) — dễ đọc / nhập nhầm ngày tháng, lệch với mọi màn khác (BS).
  _Đã sửa:_ dùng ô ngày chung "dd / mm / yyyy" (gõ thẳng được) + ô giờ 24h; dữ liệu lưu giữ nguyên dạng cũ (không cần migration).
  "Từ ngày" / "Đến ngày" mỗi mục một dòng cho đủ chỗ ngày + giờ. +1 E2E (không còn ô ngày gốc; gõ 31122026 ⇒ bản xem trước có 31/12/2026).

### P2
- [x] **3-02.** Bệnh án: ô "Ngày tạo" chia 3 cột với Giờ tạo / Đối tượng nên ở màn dưới 1280px và điện thoại bị cắt mất số cuối của năm
  ("04 / 12 / 202") (UI). _Đã sửa:_ dưới 1280px hàng này chia 2 cột (ngày rộng hơn giờ), Đối tượng xuống dòng; từ 1280px giữ 3 cột.
  Đã quét mọi màn ở 1024px và 375px: không còn ô nào bị cắt chữ. +E2E (1280 / 1024 / 375px ô Ngày tạo hiện đủ).
- [x] **3-03.** Danh sách Xét nghiệm / CĐHA: nút "Trả kết quả", "Xem", nút trạng thái thực hiện ở mỗi dòng và "Xem phiếu thu" / "In phiếu chỉ định"
  ở mỗi phiếu đọc giống hệt nhau — trình đọc màn hình không biết đang ở dòng nào; nút "Xem kết quả" ở màn Khám cũng vậy (a11y).
  _Đã sửa:_ nhãn đọc kèm tên dịch vụ / mã phiếu ("Trả kết quả CRP định lượng", "Trạng thái thực hiện phiếu I…: Chờ thực hiện");
  nút trạng thái báo đang mở / đóng menu. Chữ hiện trên màn giữ nguyên. +E2E.
- [x] **3-04.** Danh mục ICD rút gọn không có mã cúm, trong khi danh mục CLS có "Test nhanh cúm A/B": bác sĩ phải gõ chữ tự do
  "(không mã ICD)", chẩn đoán đó không vào được báo cáo Chẩn đoán ICD (BS). _Đã sửa:_ thêm J10.1 / J11.1 vào danh mục (chỉ thêm dòng dữ liệu,
  không đổi trường / màn). +2 unit test (mã không trùng và đúng thứ tự; gõ "cum" không dấu ra mã cúm).
- [x] **3-05.** Bệnh án điện tử: nhãn ô chỉ là chữ đứng trên, không gắn vào ô — trình đọc màn hình đọc 15 ô không tên (Loại bệnh án,
  Chuyên khoa, Lý do vào viện, Tiền sử…), 5 ô chẩn đoán cùng đọc "Tìm kiếm..." (a11y). _Đã sửa:_ khung nhãn của bệnh án gắn nhãn vào ô
  bằng `useControlLabel` sẵn có; ô chẩn đoán nhận tên riêng ("Chẩn đoán ban đầu", "Chẩn đoán ra viện – bệnh chính"…). Đã quét mọi màn:
  không còn ô nào thiếu tên. +E2E.
- [x] **3-06.** Quét tiếp các hộp thoại / ngăn kéo (Thêm bệnh mới / cũ, Người bệnh, Thu tiền, Thông tin hoá đơn, Huỷ lượt, Hệ thống, Lịch làm việc,
  Thiết lập CLS): còn 3 ô chọn không có tên — "Loại lịch làm việc" (hộp Điều chỉnh lịch cố định), "Trả kết quả" và "Loại in" (ngăn Thêm CLS) (a11y).
  _Đã sửa:_ bọc chữ + ô chọn trong `<label>`; chữ "Loại lịch làm việc:" không còn xuống 2 dòng ở 1024px. +E2E.
- [x] **3-07.** Hộp Thu tiền: ô giảm giá cho gõ quá giá dòng / tổng tiền hoặc quá 100% (vd. 999.999 cho dòng 150.000, 150%) và vẫn hiện
  nguyên số gõ, trong khi số thật được giảm chỉ bằng giá dòng — thu ngân gõ thừa một số 0 khó nhận ra (tiền). _Đã sửa:_ ô dừng ở mức tối đa
  (giá dòng, tổng tiền dịch vụ, hoặc 100%) và luôn hiện đúng số thật được giảm. Cách tính tiền không đổi (vốn đã chặn ở mức tối đa). +E2E.

### Báo cáo vòng 3 (04/12)

- **Kết quả:** 7/7 mục xong (P1: 3-01; P2: 3-02 … 3-07), không mục nào bỏ. Commit `6fe1a76`, `cac698c`, `83b59f2`, `8312e98`, `79e71f0`,
  `e14d293`, `c4ecf5b`; mỗi commit qua `tsc` + Vitest (182) + E2E (33) + thử trên trình duyệt cổng 8445. Một lần E2E "Lễ tân › tiếp nhận người
  bệnh mới … tải lại trang" hỏng khi chạy song song, chạy lại (riêng và cả bộ) đều qua — ghi nhận là chập chờn, không liên quan thay đổi.
- **Huỷ lượt đã thu + hoàn tiền:** Nguyễn Hoàng Nam (trả 150.000đ bằng ví điện tử) → huỷ, hình thức hoàn mặc định đúng "Ví điện tử" →
  Tổng quan 1.425.000 → 1.275.000đ; Doanh thu ngày 04/12 cột Hoàn tiền 150.000, thuần 1.275.000; Hoá đơn ghi "Đã hoàn tiền" — khớp.
- **Chạy tay ca thứ ba (đường chưa đi):** khách đặt lịch (đã trả trước công khám 200.000đ bằng thẻ) → Lễ tân "Tiếp nhận" → khám, sinh hiệu gõ
  dấu phẩy (28,5 kg; BMI tự tính) → chỉ định CRP + Test cúm, gửi → **thu lần hai** chỉ các dòng CLS 270.000đ bằng thẻ (thử gõ giảm 150% và
  999.999đ — từ đây ra 3-07) → Xét nghiệm trả kết quả bằng tệp → kê Amoxicillin cho bé dị ứng Amoxicillin: cảnh báo hiện đúng, bỏ thuốc, kê
  Paracetamol → tìm chẩn đoán "cum" không có mã (ra 3-04) → Hoàn thành → Bệnh án: sửa "Điều trị đến ngày" bằng bàn phím, lưu, bản xem
  trước đúng (ra 3-02, 3-05).
- **Đối chiếu báo cáo (hôm nay, sau ca thứ ba):** Tổng quan 1.545.000đ = Phòng khám 930.000 + Dịch vụ 615.000 (345.000 + 270.000), 4 lượt khám,
  3 đơn thuốc, 6 chỉ định. Doanh thu bán hàng 04/12: 6 phiếu, gốc 1.730.000 − giảm 35.000 − hoàn 150.000 = thuần 1.545.000đ — khớp. Hoá đơn
  có phiếu thẻ 270.000; Báo cáo CLS có phiếu I…0002 270.000 "Đã thanh toán".
- **Đã rà, không thấy lỗi:** ô số tiền / số lượng đều bỏ ký tự lạ trước khi đổi số; cân nặng / chiều cao nhận dấu phẩy; mọi màn và hộp thoại
  chính ở 1024px và 375px không còn ô bị cắt chữ; mọi ô nhập ở các màn / hộp thoại chính đều có tên đọc được (sau 3-05, 3-06).
- **Nhỏ, để lại:** thông báo cảnh báo dị ứng vẫn hiện vài giây sau khi đã xoá thuốc khỏi đơn (tự tắt; dòng thuốc không còn nên không gây nhầm).
- **Chưa kiểm:** in ra giấy / PDF thật; điện thoại thật; trình đọc màn hình thật (mới kiểm tên ô / nút qua cây trợ năng).

## Vòng 4 (04/12)

Nguồn: rà các tab báo cáo chưa đối chiếu ở 3 ca (Dịch vụ chưa thu, Chẩn đoán ICD, Báo cáo khám bệnh, Sổ khám bệnh) và đối chiếu Tổng quan
7 ngày với Doanh thu theo ngày. `ui/2026-11` vẫn `f9fa69b`.

### P2
- [x] **4-01.** Sổ khám bệnh: cột Họ và tên lúc in hoa lúc chữ thường ("NGUYỄN NGỌC BÍCH" cạnh "Nguyễn Ngọc Bích") vì hồ sơ cũ lưu chữ thường,
  hồ sơ mới lưu in hoa; ảnh tham chiếu 151 ghi in hoa (UI). _Đã sửa:_ sổ (bảng và file tải về) ghi tên in hoa; dữ liệu hồ sơ không đổi.
- [x] **4-02.** Hồ sơ người bệnh › Lịch sử khám: 2 ô tick chỉ-để-xem (Toa thuốc, CLS) vẫn nhận Tab — thêm 2 điểm dừng thừa mỗi lượt, và bấm
  Space trên ô thì sự kiện nổi lên dòng, mở nhầm ngăn chi tiết lượt (bàn phím). _Đã sửa:_ ô tick không nhận Tab (vẫn đọc được trong bảng);
  nút ngày khám ở cùng dòng vẫn mở chi tiết. +E2E.

### Báo cáo vòng 4 (04/12) — dừng

- **Kết quả:** 2/2 mục P2 xong (`a320b83`, `e1006d6`), không có P0/P1. Đủ điều kiện dừng (vòng rà không có P0/P1 và dưới 3 mục P2 đáng làm).
  Mỗi commit qua `tsc` + Vitest (182) + E2E (34) + thử trên trình duyệt cổng 8445.
- **Đã rà, không thấy lỗi:** Dịch vụ chưa thu, Chẩn đoán ICD, Báo cáo khám bệnh, Sổ khám bệnh khớp với 3 ca đã chạy; Tổng quan 7 ngày
  (9.225.000đ trước ca 3) bằng tổng cột thuần của Doanh thu theo ngày; bộ lọc Lịch hẹn (lọc "Đã hoàn tiền" ra đúng lượt đã huỷ + hoàn);
  Bảng điều phối ở Lễ tân. Có một chỗ lệch bố cục ảnh tham chiếu → ghi Q-3, không tự sửa.
- **Chạy tay ca thứ tư (đường chưa đi):** lượt **miễn phí** (Tư vấn tiêm chủng 0đ) đã đặt lịch → Tiếp nhận → khám (cân nặng gõ "11,8") →
  chỉ định Test cúm 150.000đ, gửi → Thu tiền: phiếu chỉ có dòng CLS (không hiện dòng công khám 0đ), tiền mặt khách đưa 200.000 → thừa
  50.000 → Xét nghiệm trả kết quả → chẩn đoán gõ "J11.1" + Enter (mã thêm ở 3-04) → Hoàn thành.
- **Đối chiếu báo cáo (hôm nay, sau ca thứ tư):** Tổng quan 1.695.000đ = Phòng khám 930.000 + Dịch vụ 765.000; Doanh thu 04/12: 7 phiếu,
  gốc 1.880.000 − giảm 35.000 − hoàn 150.000 = thuần 1.695.000đ; Báo cáo khám bệnh 4 lượt đã khám: CK 650.000 + CLS 780.000 − giảm 35.000
  = 1.395.000đ (khớp phần đã khám); Chẩn đoán ICD có J11.1 × 1 — khớp.
- **Chưa kiểm:** in ra giấy / PDF thật; điện thoại thật; trình đọc màn hình thật.

## Tổng kết đợt chạy (03–04/12)

- 4 vòng, **57 mục xong, 0 mục bỏ** (vòng 1: 43, vòng 2: 5, vòng 3: 7, vòng 4: 2). 4 ca chạy tay đủ luồng theo 4 đường khác nhau, lần nào
  Tổng quan / Doanh thu / Hoá đơn / Báo cáo CLS / Báo cáo khám bệnh cũng khớp. Vitest 179 → 182, E2E 29 → 34.
- Không đổi `STATE_VERSION`, không thêm thư viện, không thêm màn / trường / trạng thái. Chờ người dùng quyết: Q-1, Q-2, Q-3.
- Gộp vào `ui/2026-11`: người dùng duyệt. Trước khi gộp, commit (hoặc tự xử lý) phần P12 đang sửa dở trong `clinic/`.

## Vòng 5 (04/12) — nghiệp vụ, theo quy định Việt Nam cho phòng khám nhỏ / vừa

Người dùng yêu cầu: đi sâu nghiệp vụ, BA làm kỹ, được nâng cấp; nhớ đây là phòng khám nhỏ và vừa ở Việt Nam, không phải bệnh viện.

**Đã nghiên cứu (nguồn chính):**
- TT 26/2025/TT-BYT (30/6/2025, hiệu lực 01/7/2025) về đơn thuốc ngoại trú — Điều 6: ghi số định danh / CCCD / hộ chiếu (nếu có), nơi cư trú;
  trẻ dưới 72 tháng ghi **số tháng tuổi, cân nặng, họ tên bố/mẹ hoặc người giám hộ / người đưa trẻ đến khám**; tên chung (INN) + hàm lượng;
  liều mỗi lần, số lần / ngày, **đường dùng**, thời điểm dùng, số ngày; số lượng một chữ số thì **viết thêm số 0 phía trước**; mỗi lần kê
  **tối đa 30 ngày** (bệnh mạn tính ở Phụ lục VII tới 90 ngày); sửa đơn thì kê đơn mới thay đơn cũ. Điều 12: mua / lĩnh thuốc trong 05 ngày.
  Điều 13: phòng khám tư phải kê đơn điện tử, liên thông Hệ thống đơn thuốc quốc gia từ 01/01/2026 (→ Q-5).
  [luatvietnam](https://luatvietnam.vn/y-te/thong-tu-26-2025-tt-byt-quy-dinh-ke-don-thuoc-hoa-duoc-sinh-pham-tai-co-so-kham-chua-benh-404246-d1.html),
  [vnras](https://vnras.com/thong-tu-so-26-2025-tt-byt-ngay-30-thang-06-nam-2025-quy-dinh-ve-don-thuoc-va-viec-ke-don-thuoc-hoa-duoc-sinh-pham-trong-dieu-tri-ngoai-tru-tai-co-so-kham-benh-chua-benh/),
  [znews](https://znews.vn/quy-dinh-ve-ke-don-thuoc-ap-dung-tu-17-nguoi-dan-can-biet-post1567976.html),
  [vneconomy](https://vneconomy.vn/bo-y-te-quy-dinh-moi-ve-don-thuoc-va-ke-don-thuoc-trong-dieu-tri-ngoai-tru.htm).
- TT 13/2025/TT-BYT (bệnh án điện tử, hiệu lực 21/7/2025): bệnh viện xong trước 30/9/2025; cơ sở khác theo trang tóm tắt là trước 31/12/2026
  (chưa đối chiếu bản gốc). [luatvietnam](https://luatvietnam.vn/y-te/thong-tu-13-2025-tt-byt-huong-dan-trien-khai-ho-so-benh-an-dien-tu-tu-bo-y-te-402396-d1.html),
  [Cần Thơ](https://pbgdpl.cantho.gov.vn/lo-trinh-trien-khai-ho-so-benh-an-dien-tu).
- TT 32/2023/TT-BYT: mẫu bệnh án ngoại trú ở Phụ lục XXVIII. [caselaw](https://caselaw.vn/van-ban-phap-luat/413094-thong-tu-so-32-2023-tt-byt-ngay-31-12-2023-cua-bo-truong-bo-y-te-huong-dan-luat-kham-benh-chua-benh?luocdo=true).

**Cân nhắc cho phòng khám nhỏ (không làm / làm nhẹ):** không chặn cứng 30 ngày (chỉ nhắc: bệnh mạn tính được 90 ngày, phòng khám nhi hiếm
gặp); không bắt buộc CCCD (TT ghi "nếu có", trẻ nhỏ thường chưa có); không làm ký số, lưu trữ bệnh án 10 năm, chuẩn trao đổi dữ liệu của
TT 13 (cần hạ tầng máy chủ, lộ trình tới cuối 2026); không làm mẫu đơn thuốc gây nghiện / hướng thần (danh mục thuốc không có).

### P1
- [x] **5-01. Bản in đơn thuốc thiếu các mục TT 26/2025 bắt buộc dù app đã có dữ liệu.** Không in số định danh / CCCD; trẻ 24–71 tháng in
  "3 tuổi" thay vì số tháng tuổi; không in đường dùng (thuốc nhỏ mắt, bôi da, khí dung in giống thuốc uống) và số lần / ngày; số lượng "6 Gói"
  thay vì "06 Gói"; dòng "Người giám hộ" chưa đúng chữ TT với trẻ dưới 72 tháng; thiếu dòng mua / lĩnh thuốc trong 05 ngày.
  `examination/PrintDocs.tsx`, `examination/examDraft.ts`, `lib/date.ts`. Lợi: BS, NB (đơn hợp lệ khi mua ở nhà thuốc ngoài).
  _Đã sửa:_ đơn in thêm "Số định danh / CCCD" (khi có); bé dưới 72 tháng ghi "63 tháng" và dòng "Họ tên bố / mẹ / người giám hộ" (thiếu thì
  "—"); dòng cách dùng "Uống, ngày 2 lần — Sáng: 1 Ống, Chiều: 1 Ống × 3 ngày" (đường dùng theo danh mục thuốc); số lượng "06 Ống"; chân đơn
  thêm "lĩnh thuốc trong 05 ngày". Bố cục giữ theo ảnh 029. Phiếu chỉ định không đổi. +6 test (dựng bản in thật bằng `renderToStaticMarkup`).
- [x] **5-02. Kê đơn không nhắc các điều kiện của đơn thuốc trẻ em.** Phòng khám Nhi: gần như mọi bé dưới 72 tháng, đơn bắt buộc có cân nặng
  và họ tên bố / mẹ / người giám hộ, nhưng màn khám không nhắc khi thiếu (cân nặng còn là căn cứ tính liều); số ngày dùng nhập 60, 90 không
  có nhắc nào. `examination/PrescriptionSection.tsx`. Lợi: BS. Chỉ nhắc, không chặn.
  _Đã sửa:_ phần Đơn thuốc có dòng nhắc vàng khi bé dưới 72 tháng đã có thuốc mà thiếu cân nặng / họ tên bố mẹ, người giám hộ (nói rõ
  bổ sung ở đâu); dòng thuốc kê quá 30 ngày hiện "Quá 30 ngày / lần kê" (rê chuột xem lý do, bệnh mạn tính được 90 ngày). Không chặn lưu / in.
  +1 test, E2E màn khám thêm bước nhập 35 ngày và kiểm bản in. Thử tay: Lê Gia Bảo (63 tháng, chưa có người thân) hiện nhắc; nhập 40 ngày hiện nhắc.
- [x] **5-03. Huỷ lượt: ngăn chi tiết cho huỷ lượt Đang khám, bảng (ảnh 019) thì không; huỷ lượt có CLS đã làm mặc định hoàn cả tiền CLS.**
  Huỷ một lượt bác sĩ đang khám làm mất dấu lượt khám (bác sĩ đã ghi), đúng ra bác sĩ Hoàn thành. Lượt đã thu + đã làm xét nghiệm, huỷ thì
  hộp thoại tích sẵn "Hoàn tiền" toàn bộ — mất tiền xét nghiệm đã làm. `reception/VisitDetailDrawer.tsx:49`, `store/storeLogic.ts` (`cancelVisit`),
  `reception/PaymentModals.tsx`. Lợi: TN, QL. (Hoàn theo dòng → Q-4.)
  _Đã sửa:_ một quy tắc chung `canCancelVisit` (chỉ Đã đăng ký / Chờ khám) cho bảng, ngăn chi tiết và store — lượt Đang khám không còn nút
  Huỷ lượt, bác sĩ kết thúc bằng Hoàn thành (được cả khi chưa có chẩn đoán). Hộp Huỷ lượt: lượt đã thu và đã làm CLS thì hiện "Đã làm …
  (số tiền). Tích hoàn tiền là hoàn cả phần này." và mặc định **không** tích hoàn. +2 test. Thử tay: ngăn chi tiết Đinh Khả Hân (Đang khám)
  không còn Huỷ lượt; Hồ Thiên Ân (Đã đăng ký) vẫn còn.
  _Sửa thêm (tự rà sau 5-05):_ Hoàn thành bắt buộc chiều cao + cân nặng, nên bé bỏ về trước khi được đo thì lượt Đang khám bị kẹt (không
  huỷ, không hoàn thành được nếu không nhập số giả). Nới quy tắc: lượt Đang khám **chưa có** chẩn đoán / đơn thuốc / CLS đã làm thì vẫn huỷ
  được ở ngăn chi tiết (menu trên dòng giữ như ảnh 019); đã có một trong ba thứ đó thì không. +test. Thử tay: Đinh Khả Hân (Đang khám, chưa
  chẩn đoán, CLS chờ làm) có lại nút Huỷ lượt.
- [x] **5-04. Tiếp nhận không cảnh báo khi bé đã có lượt đang mở trong ngày.** Bấm Đăng ký / Khám bệnh cho bệnh cũ đang Chờ khám ⇒ lượt thứ
  hai, STT mới, công khám tính hai lần. Đã có hỏi trùng **hồ sơ** nhưng chưa hỏi trùng **lượt**. `reception/ReceptionIntakeView.tsx`. Lợi: LT, TN.
  _Đã sửa:_ bệnh cũ đã có lượt Đã đăng ký / Chờ khám / Đang khám **cùng ngày khám** thì hộp "Bé đã có lượt khám trong ngày" nêu mã, STT,
  giờ, trạng thái lượt đang mở; "Quay lại" (mặc định) hoặc "Vẫn tạo lượt mới" (ca hiếm: khám lần hai trong ngày). Lượt đã khám / đã huỷ, ngày
  khác không hỏi. +2 test, +1 E2E. Thử tay: Hồ Thiên Ân (Đã đăng ký 08:10) → Thêm bệnh cũ → Đăng ký khám → hộp hỏi, Quay lại không tạo lượt.

### P2
- [x] **5-05. Ngày khám ở form Tiếp nhận nhận ngày đã qua; "Khám bệnh" với ngày khác hôm nay tạo lượt Đang khám ở ngày đó** (không hiện ở
  hàng chờ hôm nay, không ai khám). `reception/ReceptionIntakeView.tsx` (`validateAll`). Lợi: LT, BS.
  _Đã sửa:_ ngày đã qua báo "Ngày khám không được trước hôm nay"; bấm Khám bệnh với ngày khác hôm nay báo "Khám ngay chỉ dùng cho hôm nay;
  ngày khác bấm Đăng ký khám" (đặt lịch ngày sau vẫn qua Đăng ký khám như cũ). Lỗi giữ đúng theo nút vừa bấm khi sửa tiếp form. E2E "đặt lịch
  ngày mai" thêm 2 bước này. Thử tay ở 1366px: lỗi hiện dưới ô Ngày khám, xuống 2 dòng, không đè ô khác.
- [x] **5-06. Đơn thuốc chưa có chẩn đoán vẫn in / hoàn thành mà không nhắc** (tự rà sau 5-05). Đơn thuốc bắt buộc ghi chẩn đoán; app in
  "Chẩn đoán: —". Hộp "Hoàn thành khi chưa có chẩn đoán?" không nói tới đơn thuốc. `examination/PrescriptionSection.tsx`, `ExamWorkspace.tsx`. Lợi: BS.
  _Đã sửa:_ dòng nhắc ở phần Đơn thuốc đổi thành "Đơn thuốc còn thiếu: …" gom cả chẩn đoán (mọi tuổi) và hai mục của bé dưới 72 tháng;
  hộp hỏi khi Hoàn thành thêm câu "Đơn thuốc đã kê bắt buộc ghi chẩn đoán". Chỉ nhắc. +1 test. Thử tay: Đinh Khả Hân (chưa chẩn đoán) thêm
  Cetirizin → hiện nhắc; bấm Hoàn thành → hộp hỏi có câu mới; xoá thuốc → Lưu mờ lại (không còn thay đổi).
- [x] **5-07. Hai chỗ chữ thấy khi chạy tay ca vòng 5.** (a) Đơn in thuốc nhỏ mắt có "Ghi chú: Nhỏ mắt" lặp lại đường dùng vừa in ở dòng
  cách dùng (cách dùng mặc định của thuốc không uống là tên đường dùng). (b) Hộp Huỷ lượt: "Đã làm Công thức máu (tổng phân tích tế bào máu)
  (90.000đ)" hai ngoặc liền nhau. _Đã sửa:_ (a) ghi chú trùng đường dùng thì không in, ghi chú có thêm thông tin ("Uống sau ăn") vẫn in;
  (b) "Đã làm: … — 90.000đ.". +2 kiểm tra trong test bản in.

### Báo cáo vòng 5 (04/12)

- **Kết quả:** 7/7 mục xong (P1: 5-01 … 5-04; P2: 5-05 … 5-07), thêm 1 lần sửa nối 5-03. Commit: `727d446`, `8bed160`, `f6b4f01`, `fcd3318`,
  `edb8357`, `330bb7b`, `967e8a8` và commit của 5-07. Mỗi commit qua `tsc` + Vitest (182 → 194) + E2E (34 → 35, thêm bước ở 2 test cũ) + thử
  trên trình duyệt cổng 8445 ở 1366px. Không đổi `STATE_VERSION`, không thêm thư viện, không thêm màn / trường / trạng thái.
- **Chạy tay ca thứ năm (đường mới của vòng này):**
  - Ca A — bé mới **Phạm Gia Hưng** (sinh 10/06/2024, 29 tháng, không khai người thân) → Khám bệnh ngay → cân 12,4 / cao 88 → H10.9 →
    Tobramycin nhỏ mắt + Paracetamol 150mg: phần Đơn thuốc nhắc thiếu họ tên bố / mẹ; bản in ghi "29 tháng", "Họ tên bố / mẹ / người giám hộ: —",
    "Nhỏ mắt, ngày 2 lần — Sáng: 2 Giọt, Chiều: 2 Giọt × 3 ngày … 01 Lọ", "06 Gói", dòng 05 ngày → thu 150.000 tiền mặt → Hoàn thành.
  - Ca B — bé mới **Đỗ Minh Khang** + Công thức máu 90.000, thu trước 240.000 chuyển khoản, Đăng ký khám → Tiếp nhận → phòng Xét nghiệm trả
    kết quả (1 tệp) → người nhà báo bận, huỷ ở Lễ tân: hộp huỷ nêu "Đã làm: Công thức máu … — 90.000đ", ô hoàn tiền để trống sẵn → huỷ không hoàn
    (lượt Đã huỷ, vẫn Đã thanh toán, chỉ định giữ Hoàn thành).
  - Hồ Thiên Ân (Đã đăng ký 08:10) → Thêm bệnh cũ → Đăng ký khám: hộp "Bé đã có lượt khám trong ngày" → Quay lại, không tạo lượt.
- **Đối chiếu báo cáo (hôm nay, sau ca):** Tổng quan 2.085.000đ = Phòng khám 1.230.000 + Dịch vụ 855.000 (tăng đúng 300.000 công khám +
  90.000 xét nghiệm); Doanh thu 04/12: 9 phiếu, gốc 2.270.000 − giảm 35.000 − hoàn 150.000 = thuần 2.085.000đ; Báo cáo khám bệnh 5 lượt
  1.545.000đ (thêm 150.000 của ca A; lượt huỷ không vào); Chẩn đoán ICD có H10.9 × 1; Hoá đơn có 2 phiếu mới (240.000 chuyển khoản, 150.000
  tiền mặt) — khớp. Console 0 lỗi.
- **Ghi chú nghiệp vụ:** chỉ định nhập ở quầy với lượt "Đã đăng ký" chỉ tới phòng Xét nghiệm sau khi bấm Tiếp nhận (bé chưa tới thì lab chưa
  thấy) — đúng luồng, không phải lỗi. Ca B cho thấy rõ nhu cầu Q-4 (giữ tiền xét nghiệm, hoàn công khám).
- **Chưa kiểm:** in ra giấy / PDF thật; đối chiếu nguyên văn TT 13/2025 (mốc 31/12/2026 lấy từ trang tóm tắt).

## Vòng 6 (04/12) — rà nghiệp vụ còn lại

Nguồn: rà các luồng chưa đi qua ở vòng 5 — Lịch làm việc (lịch nghỉ) với lượt hẹn ở quầy, ngày tái khám, hoàn tiền sau khi huỷ,
khoảng tham chiếu xét nghiệm. Không thấy P0 / P1.

### P2
- [x] **6-01. Lịch nghỉ và lượt hẹn không nhìn thấy nhau.** Hẹn ở quầy vào giờ bác sĩ đã khai nghỉ (Lịch làm việc › Lịch nghỉ, ảnh 082–084)
  không có nhắc nào; thêm lịch nghỉ thì hộp dặn "hãy kiểm tra và báo lại người bệnh" nhưng không cho biết lượt nào. Phòng khám nhỏ thường
  một bác sĩ chính, hẹn trùng giờ nghỉ là bé tới không có ai khám. `reception/ReceptionIntakeView.tsx`, `schedule/scheduleModals.tsx`,
  `schedule/SchedulePage.tsx`. Lợi: LT, BS. _Đã sửa:_ hàm chung `store/scheduleRules.ts` (`leaveAt`, `visitsInLeave`); form Tiếp nhận nhắc vàng
  "Giờ khám trùng lịch nghỉ 08:00–09:00 ngày …" (không chặn — khám ngoài giờ vẫn có); hộp Thêm / Điều chỉnh lịch nghỉ liệt kê "Đã có N lượt hẹn
  trong khung này" (giờ · tên · mã, chỉ lượt Đã đăng ký / Chờ khám). +2 test. Thử tay: thêm nghỉ 04/12 08:00–09:00 → hộp liệt kê Hồ Thiên Ân
  08:10 (lượt đã khám / đã huỷ cùng giờ không tính) → lưu → Thêm bệnh mới (giờ 08:09) hiện nhắc → xoá khung nghỉ tạm, dữ liệu như cũ.

### Đã rà, không làm
- **Ngày tái khám** chỉ ghi trên lượt khám / đơn in, không thành lượt hẹn ở Lịch hẹn: làm thì là tính năng mới (không có ảnh tham chiếu) —
  không ghi vào backlog.
- **Hoàn tiền sau khi đã huỷ lượt** (huỷ không hoàn rồi người nhà xin hoàn) chưa có đường: gộp vào Q-4.
- **Khoảng tham chiếu xét nghiệm theo tuổi:** kết quả CLS trong app là tệp + mô tả / kết luận (như ảnh), không có chỉ số để so — không áp dụng.

### Báo cáo vòng 6 (04/12) — dừng

- **Kết quả:** 1 mục P2 (gồm 2 phía của cùng một việc), không có P0 / P1 ⇒ đủ điều kiện dừng. 196 Vitest + 35 E2E, `tsc` sạch, console 0 lỗi.

## Vòng 7 (04/12) — làm theo quyết định của người dùng (Q-1 … Q-4)

Nguồn: mục "Chờ tôi quyết", người dùng chốt 04/12: Q-1 (a), Q-2 (a), Q-3 (a), Q-4 (a); Q-5 để sau (khi làm chỉ mô phỏng).

### P1
- [x] **7-01 (Q-1). Form Tiếp nhận kiểm hồ sơ như ngăn Người bệnh.** Trước đây quầy tạo được bé dưới 16 tuổi không có người thân, CCCD /
  Mã BHYT / email sai định dạng; sau này mở ngăn Người bệnh sửa thì không lưu được. `store/patientRules.ts`, `patients/PatientFormDrawer.tsx`,
  `reception/ReceptionIntakeView.tsx`. Lợi: LT. _Đã sửa:_ hàm chung `patientRuleErrors` (CCCD 12 số, Mã BHYT 2 chữ + 13 số, email,
  người thân: có nhập thì cần họ tên, SĐT 10 số; dưới 16 tuổi bắt buộc) — ngăn Người bệnh và form Tiếp nhận cùng gọi; lỗi hiện dưới đúng ô,
  ô "Họ và tên" người thân có dấu * khi bé dưới 16 tuổi; thứ tự lỗi theo thứ tự ô (thông báo nổi nói đúng ô con trỏ tới). Người lớn không
  bắt người thân (giữ hướng "nhi là chính, không chặn người lớn"). +4 Vitest, +1 E2E; 3 ca E2E cũ tạo bé không người thân → thêm người thân.
- [x] **7-02 (Q-3). Báo cáo "Dịch vụ chưa thu" nhóm theo ảnh 142.** Trước: Ngày › Bác sĩ, tên người bệnh ghép vào từng dòng dịch vụ.
  `reports/reportData.ts`, `reports/ReportsPage.tsx`. Lợi: TN, QL. _Đã sửa:_ hàm `groupUnpaid` nhóm 3 cấp Ngày › Bác sĩ › **Người bệnh
  (mã)**, mỗi cấp có tổng tiền, cấp Ngày và Bác sĩ ghi số người bệnh trong ngoặc như ảnh; số thứ tự dịch vụ đếm lại trong từng người bệnh;
  dòng cuối "Tổng cộng N người bệnh"; tệp tải về theo cùng thứ tự. +1 Vitest. Thử tay: 28/11–04/12 có 6 ngày, 9 người bệnh, tổng 1.580.000
  = cộng 6 dòng ngày.
- [x] **7-03 (Q-2). Hạn mức chung cho ảnh / tệp kết quả CLS.** Trước: mỗi phiếu 5 tệp × 2 MB, không có trần chung ⇒ vài phiếu là đầy
  bộ nhớ trình duyệt (~5 MB cho cả dữ liệu), sau đó mọi thay đổi không lưu được. `lib/files.ts`, `paraclinical/LabResultModal.tsx`,
  `paraclinical/ImagingResultEditor.tsx`. Lợi: CLS, mọi vai. _Đã sửa:_ trần chung 2,5 MB cho mọi ảnh + tệp kết quả (tệp lưu base64 to thêm ~1/3,
  phần còn lại để cho dữ liệu khác); kiểm từ lúc thêm tệp — vượt thì không thêm, báo "tên tệp (dung lượng): vượt bộ nhớ tệp của bản demo — đã
  dùng X / 2.5 MB. Xoá bớt ảnh / tệp kết quả cũ rồi thử lại."; hộp Trả kết quả xét nghiệm, cột ảnh và Thư mục kết quả CĐHA ghi "Bộ nhớ tệp
  (bản demo): X / 2.5 MB" (tính cả bản đang soạn, không tính hai lần tệp đã lưu của chính phiếu đó). Thêm ảnh CĐHA kiểm ngoài `setState`
  ⇒ thông báo "Tối đa 6 ảnh" / vượt bộ nhớ không còn hiện hai lần. Không đổi cách lưu (không chuyển IndexedDB). +2 Vitest. Thử tay: XN thả 2
  PDF 1,5 MB → nhận 1, chặn 1; CĐHA thư mục 1,9 + 1,0 MB → chặn tệp sau; thêm ảnh tới khi chạm trần → ảnh thứ 4 bị chặn, một thông báo; đóng
  không lưu, dữ liệu không đổi.
- [x] **7-04 (Q-4). Hoàn tiền theo từng dòng; hoàn được sau khi đã huỷ.** Trước: huỷ lượt chỉ có "hoàn toàn bộ" / "không hoàn"; huỷ
  không hoàn rồi thì không còn đường hoàn; báo cáo chia tiền hoàn theo tỉ lệ, danh sách Hoá đơn gạch cả phiếu khi có hoàn. `store/billing.ts`,
  `store/storeLogic.ts`, `reception/PaymentModals.tsx`, `reception/VisitDetailDrawer.tsx`, `reports/reportData.ts`, `reports/ReportsPage.tsx`,
  `billing/ReceiptModal.tsx`. Lợi: TN, QL. _Đã sửa:_
  - `refundableLines`: các dòng đã thu chưa hoàn, mỗi dòng kèm **số đã thu thực** (giảm giá trên phiếu trừ vào công khám trước, phần dư
    chia CLS theo tỉ lệ — đúng cách báo cáo Doanh thu chia), dòng CLS đã làm đánh dấu "Đã làm"; tiền tạm thu chưa gắn dịch vụ thành một dòng
    riêng ⇒ tổng các dòng luôn = số đã thu thuần.
  - Phiếu hoàn ghi rõ dòng (`lines`), giá trị thực của dòng = số hoàn. Dòng đã hoàn không còn là "đã thu". Hoàn hết ⇒ "Đã hoàn tiền"; còn giữ
    tiền (vd. xét nghiệm đã làm) ⇒ giữ trạng thái thanh toán. Phiếu hoàn cũ không ghi dòng vẫn hiểu là hoàn cả lượt.
  - Hộp Huỷ lượt: danh sách khoản để tích (mặc định: dòng chưa làm), "Số tiền hoàn", hình thức hoàn; giữ lại tiền thì nhắc "hoàn ở ngăn chi
    tiết lượt". Lượt đã huỷ còn tiền: nút **"Hoàn tiền · số còn giữ"** trong ngăn chi tiết → hộp Hoàn tiền (mặc định chọn mọi khoản).
    Tab Thanh toán ghi tên dòng dưới phiếu hoàn.
  - Báo cáo Doanh thu: phiếu hoàn ghi dòng trừ đúng vào công khám / CLS (không chia tỉ lệ), không tính là giảm giá. Hoá đơn phòng khám và
    Xem phiếu thu: hoàn hết thì gạch + "Đã hoàn tiền", hoàn một phần thì "Hoàn một phần · số" + dòng "Đã hoàn tiền −số"; chỉ chặn phát
    hành HĐĐT khi phiếu đã hoàn hết.
  - Sửa kèm: tiền tạm thu đã trừ vào phiếu sau (`prepaid`) không còn bị phân bổ lần nữa cho dòng khác. Bỏ `performedPaidOrders` (thay bằng
    cờ "Đã làm"). `cancelVisit` nhận `true` / `false` / danh sách dòng (giữ tương thích).
  - +5 Vitest (store), +1 Vitest (báo cáo), +1 E2E. Thử tay: bé mới + CTM, thu 240.000 CK ở quầy → Tiếp nhận → XN trả kết quả → Huỷ lượt
    (mặc định tích công khám 150.000, CTM "Đã làm" không tích) → Hoá đơn "Hoàn một phần · 150.000", phiếu thu "Đã hoàn tiền −150.000",
    Doanh thu 04/12 10 phiếu 2.510.000 − 35.000 − 300.000 = 2.175.000 → ngăn chi tiết "Hoàn tiền · 90.000đ" → hoàn → "Đã hoàn tiền",
    Hoá đơn gạch, Doanh thu về 2.085.000. Console 0 lỗi.
  - Chưa làm: API máy chủ (`server/visits.ts`, chưa nối vào giao diện) vẫn huỷ kiểu hoàn toàn bộ / không hoàn.

### Báo cáo vòng 7 (04/12)

- **Kết quả:** 4 mục theo quyết định của người dùng (Q-1 … Q-4), 4 commit trên `auto/hoan-thien`: `36c3f8c`, `38420f2`, `f5b87df`, `4cc7f6a`.
  Không đổi `STATE_VERSION` (phiếu hoàn thêm `lines` — trường đã có sẵn trên `PaymentRecord`), không thêm thư viện, không thêm màn.
- **Kiểm:** 208 Vitest (+12) + 37 E2E (+2), `tsc` sạch, console 0 lỗi; thử tay từng mục ở cổng 8445 (khung 1366 × 768).
- **Ca thủ công vòng 7 (tiền):** bé mới MAI THỬ HOÀN + Công thức máu, thu đủ 240.000 chuyển khoản lúc tiếp nhận → Tiếp nhận → XN trả kết
  quả → Huỷ lượt hoàn công khám 150.000 → hoàn nốt 90.000 ở ngăn chi tiết. Đối chiếu: Doanh thu 04/12 lúc hoàn một phần 2.510.000 − 35.000
  − 300.000 = 2.175.000; sau khi hoàn hết 2.085.000 (= số chốt vòng 6); Tổng quan hôm nay 2.085.000 = 1.230.000 phòng khám + 855.000 dịch vụ
  (y như vòng 6 ⇒ hoàn theo dòng trừ đúng từng phần về 0); Hoá đơn "Hoàn một phần · 150.000" → "Đã hoàn tiền" (gạch).
- **Dữ liệu demo cổng 8445:** thêm lượt MAI THỬ HOÀN (đã huỷ, đã hoàn hết). Lượt Đỗ Minh Khang (đã huỷ, còn giữ 240.000 từ vòng 5) giờ
  có nút "Hoàn tiền · 240.000đ".
- **Còn lại:** Q-5 (liên thông đơn thuốc quốc gia — để sau, khi làm chỉ mô phỏng). API máy chủ `server/visits.ts` (chưa nối vào giao diện)
  vẫn huỷ kiểu hoàn toàn bộ / không hoàn.

## Q-5 (04/12) — liên thông đơn thuốc quốc gia, mô phỏng

Người dùng bảo "Làm Q-5" (04/12), chốt chỉ mô phỏng. Làm thẳng trên `ui/2026-11` trong `clinic/`.

- **Đã làm:** nút "Liên thông toa thuốc" ở tab Toa thuốc của ngăn chi tiết lượt (ảnh 029, cạnh "Sao chép toa"). Bấm thì cấp mã đơn thuốc
  quốc gia, lưu vào `exam.prescriptionLink` (mã, giờ, người bấm, chữ ký nội dung đơn), nút thành "Đã liên thông" + dòng ghi chú; mã in ở đầu
  đơn thuốc "Mã đơn thuốc quốc gia (mô phỏng)". Sửa đơn sau khi liên thông (thuốc / liều / số ngày / số lượng / cách dùng) ⇒ ghi chú vàng
  "Đơn đã sửa sau khi liên thông", nút "Liên thông lại", đơn in không còn mã cũ. Lưu ở màn Khám không làm mất mã (`draftToVisitPatch`).
- **Chặn (báo lý do, không cấp mã):** lượt đã huỷ; đơn chưa có thuốc; chưa khai Mã liên thông cơ sở (5 ký tự) ở Hệ thống › Cài đặt chung;
  đơn thiếu mục bắt buộc (dùng lại `rxMissing` — chẩn đoán, cân nặng, người thân của bé…).
- **Mã đơn:** 14 ký tự — độ dài lấy từ bảng dữ liệu QĐ 808/QĐ-BYT (`ma_don_thuoc`, 14 ký tự). Cách chia 5 ký tự mã cơ sở + 7 ký tự + "-"
  + loại đơn ("c" = đơn thường) là theo trí nhớ, **chưa tìm được văn bản xác nhận**. Mã cơ sở mặc định của bản demo là `DEMO1` (chỉ áp cho dữ
  liệu mới; dữ liệu đã có trong trình duyệt mà ô trống thì app nhắc khai ở Cài đặt chung).
- **File:** `store/rxLink.ts` (mới), `store/{types,storeLogic,systemDefaults}.ts`, `examination/{examDraft.ts,PrintDocs.tsx}`,
  `visit/VisitInfoDrawer.tsx`; test `store/rxLink.test.ts`, `store/workflow.test.ts`, `examination/PrintDocs.test.ts`, `e2e/workflow.spec.ts`.
- **Kiểm:** `tsc` sạch, 216 Vitest (+8), 38 E2E (+1), cổng 8443 khung 1366 × 768: ô mã cơ sở trống → báo chặn; khai `DEMO1` → liên thông
  lượt 27/11 của VÕ GIA HÂN ra mã `DEMO1qyfhq5o-c`, in trên đơn; đổi số ngày một thuốc → ghi chú vàng, nút "Liên thông lại", đơn
  in bỏ mã cũ, bấm lại ra mã mới; console 0 lỗi.
- **Không làm (đúng quy tắc portfolio):** gọi API thật của Bộ Y tế, mã liên thông của từng bác sĩ, huỷ / sửa đơn trên hệ thống quốc gia.
