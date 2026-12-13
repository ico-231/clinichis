# Lộ trình hoàn thiện theo ảnh tham chiếu

Mỗi task nhỏ, có ảnh tham chiếu (số trong `docs/reference/screenshots/`) và tiêu chí "xong".
Quy ước: làm xong task nào thì typecheck + thử trên trình duyệt rồi mới đánh dấu `[x]`.
Phạm vi loại trừ: Nhà thuốc (bán lẻ / bán theo toa / hoá đơn thuốc / liên thông nhà thuốc đối tác), Tin tức, Học CME.
Cập nhật 21/11/2026: Cuộc gọi, Tin nhắn, Thông tin phòng khám, Phát triển thương hiệu đã **bỏ khỏi menu** (xem K7).
Quyết định của người dùng (17/11/2026): làm một mạch tới xong hẳn. Các mục **chưa có ảnh giữ trang chờ**: Cuộc gọi, Tin nhắn, Phát triển thương hiệu, Đối soát thanh toán, Báo cáo khám mới, cài đặt Hoá đơn điện tử, tab Phân loại/Combo trong CLS › Thiết lập, và mục **"Kê đơn"** trên Sidebar (mục thêm ngoài ảnh – giữ trang chờ, không làm; **26/11 đã bỏ khỏi menu**, xem P9). Nguyên tắc: **không có trong ảnh thì không làm**; riêng J4–J6, I2 là việc kỹ thuật (dữ liệu mẫu, migration, test, tài liệu) để các màn trong ảnh chạy ổn định.

## Giai đoạn A — Thanh toán & phiếu thu (dùng chung Lễ tân / Khám bệnh)

- [x] A1. Model phiếu thu: dòng thu theo từng dịch vụ (công khám, từng CLS), giảm giá dòng + giảm giá tổng, tiền khách đưa, mã phiếu, người thu, thông tin hoá đơn. Tương thích dữ liệu cũ. *(Xong: tsc qua, dữ liệu cũ vẫn tính đúng đã thu / còn lại.)*
- [x] A2. Modal **Thu tiền** đầy đủ (031, 041): bảng dịch vụ có checkbox theo nhóm Công khám / Cận lâm sàng, giảm giá VNĐ/% từng dòng, tổng, giảm giá dịch vụ, khách cần trả, khách thanh toán, tiền thừa, phương thức; Đóng ESC / Thanh toán F9. *(Xong: thu một phần dịch vụ → dòng đó "Đã thanh toán", dòng còn lại vẫn chờ thu.)*
- [x] A3. Thông tin **hoá đơn điện tử** Cá nhân / Doanh nghiệp (032, 033) + công tắc "Phát hành hoá đơn cho dịch vụ". *(Xong: lưu kèm phiếu thu, kiểm tra trường bắt buộc.)*
- [x] A4. Modal **Phiếu thu / Hoá đơn** sau thanh toán (042, 064): tab Dịch vụ / Thuốc, thông tin thanh toán, Phát hành hoá đơn (mô phỏng), In phiếu bán hàng F8. *(Xong: mở tự động sau khi thanh toán.)*
- [x] A5. Bản in **Phiếu bán hàng** (043). *(Xong: xem trước đúng dòng, giảm giá, tổng.)*
- [x] A6. Trạng thái thanh toán **từng chỉ định CLS** ở màn khám dựa theo dòng đã thu (039, 044). *(Xong: thu CK riêng thì CLS vẫn "Chưa thanh toán".)*

## Giai đoạn B — Lễ tân còn thiếu

- [x] B1. In **phiếu tiếp nhận** F8 (030): STT, mã vạch giả lập, bác sĩ, phòng, người bệnh, người thân. Nút F8 ở form tiếp nhận và trong ngăn chi tiết.
- [x] B2. Dropdown trạng thái trên dòng chỉ hiện bước hợp lệ: Đã đăng ký → "Tiếp nhận" / "Huỷ lịch" (019).
- [x] B3. Tìm kiếm nâng cao theo ảnh (006–008): Phân loại (Đặt trước / Tại phòng khám / Chỉ định), Nguồn (Tại phòng khám / Bên ngoài). Giữ các trường đang có nếu không mâu thuẫn.

## Giai đoạn C — Ngăn chi tiết lượt khám (dùng ở Khám bệnh, Người bệnh)

- [x] C1. Ngăn chi tiết 4 tab **Thông tin lượt khám / Toa thuốc / Cận lâm sàng / Phiếu thu** (028, 029, 109–113).
- [x] C2. Tab Toa thuốc hiển thị bản xem trước đơn thuốc; tab Phiếu thu liệt kê phiếu, bấm mở modal phiếu thu (A4).

## Giai đoạn D — Cận lâm sàng: Chẩn đoán hình ảnh & Xét nghiệm

- [x] D1. Model trạng thái thực hiện (Chờ thực hiện / Đang thực hiện / Hoàn thành / Đã huỷ / NB không đến) + trạng thái trả kết quả + nội dung kết quả.
- [x] D2. Danh sách phiếu chỉ định CĐHA (045–051): bộ lọc ngày nhanh, phòng CLS, trạng thái thực hiện, trạng thái trả KQ, nâng cao, cột hiển thị; dòng mở rộng 3 tab.
- [x] D3. Trả kết quả CĐHA (052–056): Mô tả / Kết luận / Đề nghị, ảnh (tải ảnh lên; chụp webcam nếu trình duyệt cho phép), Lưu kết quả F9, Lưu & in.
- [x] D4. Danh sách Xét nghiệm (057) + trả kết quả bằng tệp PDF/ảnh tối đa 5 tệp (058–062).
- [x] D5. Xem kết quả từ màn khám (065–067): tab Kết quả, nút "Xem kết quả".

## Giai đoạn E — Người bệnh & Bệnh án điện tử

- [x] E1. Danh sách Người bệnh (102, 105) + Thêm người bệnh dạng ngăn phải (106–107).
- [x] E2. Hồ sơ người bệnh (108, 114–117): thông tin trái, tab Lịch sử khám / Ghi chú, Chỉnh sửa, Xoá (xác nhận).
- [x] E3. Danh sách Bệnh án điện tử (089–090, 103–104).
- [x] E4. Chi tiết bệnh án 3 tab Bệnh án / Phiếu điều trị / Tổng kết (091–097), đóng bệnh án, ký số (mô phỏng).
- [x] E5. Bản in Bệnh án ngoại trú (098–101).

## Giai đoạn F — Tổng quan & Báo cáo

- [x] F1. Tổng quan (001) với số liệu thật từ store.
- [x] F2. Báo cáo tổng quan (133–136): thẻ, biểu đồ lượt khám, tỉ lệ mới/cũ, giới tính, độ tuổi, CLS phổ biến, thuốc phổ biến.
- [x] F3. Doanh thu bán hàng (135, 137–140) — bỏ phạm vi Nhà thuốc.
- [x] F4. Chẩn đoán ICD (141), Dịch vụ chưa thu (142).
- [x] F5. Hoá đơn phòng khám (143–148).
- [x] F6. Báo cáo khám bệnh (149–150), Sổ khám bệnh (151–152), Lịch sử tải về + xuất CSV/Excel (153).
- [x] F7. CLS › Báo cáo doanh thu cận lâm sàng (118–122, 154).

## Giai đoạn G — Lịch & thông tin phòng khám

- [x] G1. Lịch làm việc: Lịch cố định (075, 078–081).
- [x] G2. Lịch nghỉ (076, 082–084), Lịch linh hoạt (077, 085–086).
- [x] G3. Lịch hẹn (074).
- [x] G4. Thông tin phòng khám – hồ sơ bác sĩ + xem trước (087–088).

## Giai đoạn H — Hệ thống & Thiết lập CLS

- [x] H1. Thông tin phòng khám, Tài khoản cá nhân, Giao diện (155–158).
- [x] H2. Cài đặt chung (159).
- [x] H3. Cơ cấu tổ chức 6 tab (160–167), Tiền công khám (168–170).
- [x] H4. Nhật ký truy cập bệnh án (171–174), Nhân viên (175–176).
- [x] H5. CLS › Thiết lập: danh mục, thêm/sửa, nhập file, mẫu kết quả (123–132).

## Giai đoạn J — Bổ sung theo yêu cầu

- [x] J1. Nút Thêm bệnh cũ F1 / Thêm bệnh mới F2 trên danh sách Lịch khám (020, 034); nút "+" ở cột trái màn khám (021).
- [x] J2. Giao diện Sáng / Tối / Theo hệ thống hoạt động thật cho toàn app (158).
- [x] J3. Tổng quan khi chưa có dữ liệu: checklist kích hoạt + khung thông báo (001).
- [x] J4. Dữ liệu mẫu đủ cho mọi màn: CLS có kết quả, lịch làm việc, nhân viên, phiếu thu có dòng…
- [x] J5. Migration localStorage khi đổi cấu trúc dữ liệu, không xoá dữ liệu cũ.
- [x] J6. Test tự động (Vitest) cho tính tiền, bộ lọc, mã KB/STT.

## Giai đoạn I — Hoàn thiện

- [x] I1. Kiểm tra toàn bộ luồng Lễ tân → Khám → CLS → Thu tiền → Báo cáo trên trình duyệt (17/11: tiếp nhận F9 → khám, sinh hiệu/BMI → 2 chỉ định CLS gửi F2 → thu tiền có mã phiếu → phòng XN trả kết quả → màn khám "Có kết quả", xem tệp → chẩn đoán ICD → Hoàn thành → Lễ tân/Tổng quan cập nhật; 18 mục menu mở không lỗi console. Sửa kèm: ô chọn có tìm kiếm nhận ↑/↓/Enter; ô chẩn đoán đóng gợi ý khi Tab).
- [x] I2. README, cập nhật INDEX.md và tài liệu bàn giao (17/11).

## Giai đoạn K — Rà soát theo vai (17/11/2026)

- [x] K1. Designer: nhãn trạng thái bị cắt, % biểu đồ tròn bị cắt, dòng Bảng giá vỡ bố cục, nút Lưu & in phiếu đè chữ, tab mục màn khám xuống dòng, menu trái xuống dòng khi đổi độ rộng, tooltip cho địa chỉ / ô lịch bị cắt, tương phản màu (nút xanh lá, avatar, logo, STT, link ở chế độ tối), nút ẩn hiện khi dùng bàn phím.
- [x] K2. Lễ tân: tìm người bệnh không bị giới hạn bởi khoảng ngày; Lễ tân không còn "Hoàn tất khám" thay bác sĩ (thay bằng "Mở màn khám").
- [x] K3. Bác sĩ: điền sẵn dị ứng từ hồ sơ + cảnh báo ở đơn thuốc; hỏi xác nhận khi hoàn thành chưa có chẩn đoán; chỉ định gửi lúc hoàn thành có trạng thái "chờ kết quả".
- [x] K4. Kỹ thuật viên CLS: chỉ định huỷ / NB không đến không còn bị tính tiền (trừ khi đã thu); huỷ lượt khám thì huỷ các chỉ định chưa làm; tiêu đề "Cập nhật kết quả" khi đã có kết quả.
- [x] K5. Thu ngân: lượt 0đ là "Không thanh toán" (không sinh phiếu thu 0đ, nút "Miễn phí"); đơn vị dòng CLS theo danh mục; báo cáo không hiện "▲100%" khi kỳ trước trống.
- [x] K6. Quản trị: phòng ở Cơ cấu tổ chức đồng bộ với danh mục phòng (migration v3→v4); giữ giá công khám đã chốt khi đổi bảng giá; dịch vụ mặc định an toàn; bệnh án lượt cũ mặc định "Đã đóng".
- [x] K7. (21/11) Bỏ khỏi Sidebar theo yêu cầu: Cuộc gọi, Tin nhắn, Thông tin phòng khám, Phát triển thương hiệu (giữ Kê đơn). Route đã lưu cũ tự về Lễ tân; Tổng quan bỏ thẻ "Dịch vụ trực tuyến" và 2 mục kích hoạt tư vấn; "Thiết lập thông tin phòng khám" trỏ sang Hệ thống.
- [x] K8. (22/11) Lịch hẹn bỏ 2 thẻ "Lịch tư vấn", "Cuộc hội thoại" và bộ lọc "Loại hình" (chỉ còn lịch khám); mục Báo cáo trong nhóm Cận lâm sàng đổi tên "Báo cáo CLS" (nhóm Quản lý giữ "Báo cáo"). Bỏ ô gói tài khoản "Standard / Nâng cấp ngay" ở chân Sidebar (và cờ `ui.upgradeCardDismissed`). Nơi thực hiện CĐHA giữ nguyên (đã chọn được đơn vị khác trong hộp chỉ định). Sửa kèm: Tailwind không quét `docs/` nữa (`@source not '../docs'` trong `src/index.css`) — đường dẫn Windows trong HANDOFF bị đọc thành mã thoát CSS làm dev server và `vite build` lỗi "Invalid code point".
- [x] K9. (22/11) Đơn vị CLS bên ngoài đổi sang **tên giả** (mã, tên, địa chỉ): An Bình, Hoa Sen, Tân Phát, Việt An, Minh Tâm; Lab nội bộ đặt tại "Tầng 2 - Phòng khám Nhi Khoa". Migration v4→v5 đổi cả dữ liệu đã lưu (`PROVIDER_RENAMES` trong `src/store/migrations.ts` — nơi duy nhất còn giữ tên cũ để ánh xạ), STATE_VERSION = 5, thêm test.

## Giai đoạn L — Tự review & cải thiện theo vai (22/11/2026)

Người dùng giao "tự review toàn bộ theo vai designer / user / PM, sửa đến khi ổn, không cần hỏi". Làm trên nhánh
`review/2026-11-22`, mỗi nhóm một commit để rollback từng phần (xem HANDOFF mục 3).

- [x] L1. Bố cục: biểu đồ không đẩy rộng ô grid (thẻ donut Tổng quan đè cột phải ở 1280px); kiểm tra tự động 1440/1280/1024/390px.
- [x] L2. Điện thoại (< 768px): menu trái thành ngăn kéo; Hệ thống/Báo cáo dùng tab cuộn ngang; phân trang xuống dòng; ẩn gợi ý phím F; màn khám có ngăn kéo Hàng chờ.
- [x] L3. Điều khiển "giả": menu tài khoản (Hồ sơ cá nhân, Đăng xuất, Khôi phục dữ liệu có xác nhận); bộ lọc Lịch sử tải về, Phòng CLS; sắp xếp cột Lịch hẹn.
- [x] L4. Nghiệp vụ: không xoá người bệnh đã khám/đã có phiếu thu; khoá chỉ định đã thu/đã làm/có kết quả trong hộp chỉ định; lượt huỷ mở màn khám chỉ xem; bác sĩ lưu lượt chưa tiếp nhận => Đang khám; không thu tiền lượt huỷ; tiền thừa chỉ cho tiền mặt; phiếu thu không có dòng công khám 0đ; cảnh báo trùng hồ sơ (họ tên + ngày sinh/SĐT); bệnh án đã ký thì khoá, đã đóng chỉ xem + mở lại.
- [x] L5. Số liệu: hoàn tiền chia đúng theo tỉ lệ công khám/CLS đã thu (trước trừ hết vào công khám).
- [x] L6. Store: `getState` luôn mới nhất trong cùng sự kiện; đơn vị CLS trên phiếu thu theo danh mục; context tách ra `storeContext.ts` (sửa store khi dev không còn trắng trang).
- [x] L7. Truy cập (a11y): focus vào/giữ trong/trả về khi mở/đóng hộp thoại; aria-labelledby; nhãn nút icon; tương phản đạt WCAG AA ở chế độ sáng và tối (đo tự động mọi màn).
- [x] L8. Độ bền: Error Boundary từng màn (không trắng cả app, có Tải lại / Khôi phục dữ liệu mẫu); Tailwind không quét `docs/`.
- [x] L9. Dữ liệu minh hoạ: địa chỉ/SĐT phòng khám không trùng cơ sở thật (migration v5→v6); thống nhất chính tả huỷ/hoá; meta description.

## Giai đoạn M — Nâng cấp chất lượng kỹ thuật (22/11/2026)

Người dùng: "nâng cấp, cải thiện max, all out". Không thêm tính năng ngoài ảnh tham chiếu; tập trung độ tin cậy,
truy cập, hiệu năng, an toàn. Làm trên nhánh `upgrade/2026-11-22`, mỗi nhóm một commit.

- [x] M1. Kiến trúc store: reducer + thao tác nghiệp vụ tách sang `src/store/storeLogic.ts` (thuần, không React/DOM);
  `ClinicStore.tsx` chỉ còn Provider, lưu trữ, đồng bộ danh mục. Bật `noUnusedLocals` / `noUnusedParameters`, dọn mã thừa.
- [x] M2. Test luồng đầu-cuối trên store thật (`src/store/workflow.test.ts`, 23 test): tiếp nhận (mã BN, STT, thu đủ/thiếu,
  lượt 0đ, đặt lịch, bệnh cũ), khám thêm CLS sau khi đã thu, checkout giảm giá dòng + tổng, thu 2 lần liên tiếp,
  CLS huỷ/không đến, huỷ lượt có/không hoàn tiền, chặn xoá hồ sơ, chốt chặn rời trang. Test thư viện ngày/định dạng/CSV.
- [x] M3. Truy cập: nhãn hiển thị của mọi khung trường được gắn với ô nhập (`useControlLabel` — `aria-labelledby`,
  `aria-invalid`, `aria-describedby` khi lỗi); ô tìm kiếm, bảng thuốc, sinh hiệu có nhãn; ô chọn đọc cả giá trị;
  id gradient biểu đồ không trùng; chữ đỏ đạt AA; link "Bỏ qua menu"; viền tiêu điểm bàn phím thống nhất;
  tôn trọng "giảm chuyển động"; tiêu đề tab trình duyệt theo màn. Quét tự động 14 màn + form tiếp nhận + màn khám: 0 lỗi.
- [x] M4. Hiệu năng: lưu localStorage gom nhịp 400 ms (ghi ngay khi đóng tab / chuyển nền); ô tìm kiếm Lễ tân giữ state
  cục bộ khi gõ (118 → 23 ms mỗi phím ở chế độ dev).
- [x] M5. An toàn: CSV xuất báo cáo chống CSV injection (ô bắt đầu bằng = + - @); bộ làm sạch HTML kết quả bỏ hẳn
  script/style/iframe kèm nội dung.

## Giai đoạn N — Chuẩn bị 2.0 (nhánh `ui/2026-11`, 23–24/11/2026)

- [x] N1. Bỏ phím tắt theo yêu cầu: gỡ bắt phím F1–F10, Shift+C, Shift+T, Shift+Enter, Ctrl+Enter và nhãn phím trên nút
  (component `Kbd`, `src/lib/keyboard.ts`); giữ Esc đóng hộp thoại, Tab, mũi tên/Enter trong ô chọn.
- 24/11: người dùng bỏ mọi bản làm đẹp giao diện đã thử; code giao diện trả về đúng 1.0 (chỉ giữ N1). 2.0 sẽ thiết kế lại từ
  đầu, **chưa bắt đầu**. Bản thử cũ lưu ở `docs/2.0/luu-tru/` (mẫu HTML) và `docs/2.0/backup/ui-final-24-11.patch` (code).

## Giai đoạn O — Backend (Supabase + Vercel Functions, từ 24/11/2026)

Kế hoạch và cách chạy: [docs/BACKEND.md](BACKEND.md). App 1.0 vẫn dùng localStorage, chưa nối API.

- [x] O1. Migration `supabase/migrations/0001_init.sql` (patients, visits, catalog, settings, logs; hàm `create_patient`,
  `next_queue_number`; bật RLS), lớp `server/` (kho bộ nhớ + kho Supabase qua REST, không thêm thư viện), API
  `/api/patients` (danh sách/tìm, tạo, xem, sửa, xoá có chặn), 8 test.
- [x] O2. Lượt khám: `server/visits.ts` + `/api/visits` (danh sách lọc/tìm, đăng ký bệnh cũ/mới, cấp STT/mã khám/mã phiếu thu
  qua bộ đếm `counters`, đổi trạng thái theo luồng 1.0, huỷ có hoàn tiền), 9 test. Tổng 80 test.
- [x] O3. Thu tiền: `server/payments.ts` + `/api/visits/:id/payments` (tổng hợp, thu theo dòng có giảm giá dòng/tổng, giá lấy từ máy chủ,
  mã phiếu thu không trùng), hoá đơn điện tử theo phiếu; mã sinh chung ở `server/codes.ts`. 6 test. Tổng 86 test.
- [x] O4. Khám bệnh + CLS: `server/exam.ts` + API lưu khám, chỉ định (khoá như 1.0), gửi chỉ định, gửi đơn, hoàn thành
  (bắt buộc chiều cao/cân nặng, xác nhận khi chưa chẩn đoán), phòng CLS cập nhật/trả kết quả, `/api/orders`. 8 test. Tổng 94 test.
- [x] O5. Danh mục, cài đặt, báo cáo: `server/catalog.ts` (danh mục sửa được + chỉ đọc, mặc định của 1.0, hàm SQL `replace_catalog`),
  `/api/settings/:key`, `server/reports.ts` + `/api/reports/summary`; màn khám chỉ định được dịch vụ lab nội bộ thêm mới. 8 test. Tổng 102 test.
- [x] O6a. Chuẩn bị triển khai: `vercel.json`, `env.example`, `docs/DEPLOY.md`, script nạp dữ liệu mẫu 1.0 lên Supabase
  (`scripts/seed-supabase.script.ts`), khoá API bằng `CLINIC_API_KEY` + giới hạn 120 lần/phút/IP, lớp gọi API `src/api/client.ts`. Tổng 106 test, build ổn.
- [x] O6b. Lên Supabase/Vercel thật (24/11): GitHub `ico-231/clinichis`, Vercel `clinichis-ico18.vercel.app`, Supabase `clinichis`, API gộp 1 hàm, đã nạp dữ liệu mẫu và thử trên bản thật
- [x] O6c. Audit 25/11: ngày phải có thật (31/02 → 422 thay vì 500), đọc quá 1000 dòng Supabase (báo cáo dài không thiếu dữ liệu), chia lô truy vấn người bệnh, danh mục giữ thứ tự (cột `position`, migration 0002), cố định `search_path` hàm SQL, số phiếu thu không nhảy khi dữ liệu sai, trường hồ sơ sai kiểu → 422, lỗi tham chiếu không còn báo nhầm "trùng", giới hạn lượt gọi tính cả lần dò mã
- [x] O6d. Supabase tự nạp lại dữ liệu mẫu mỗi đêm (25/11): Vercel Cron 17:00 UTC → `/api/admin/reset-demo` (cần `CRON_SECRET`), hàm SQL `reset_demo_data` (migration 0003), dữ liệu mẫu tính theo giờ VN dù máy chủ chạy UTC. App 1.0 (localStorage) không đổi
- [x] O6e. Supabase có sẵn dữ liệu 60 ngày tới (25/11): mỗi ngày tới tạo như một ngày làm việc, khác nhau theo ngày (`buildDemoData`); `/api/admin/seed` đổi thành xoá hết rồi nạp lại; `createSeedState` thêm tuỳ chọn (app 1.0 gọi không tham số, không đổi)
- [x] O6f. Vận hành (25/11): `/api/health` + lịch gọi mỗi sáng để Supabase gói miễn phí không tự tạm dừng; CI GitHub (kiểu, test, build); README viết lại (bản thật, kiến trúc, ảnh chụp app)
- [ ] O7. Đăng nhập (để sau).

## Giai đoạn P — Giao diện 6C (25–26/11/2026)

Hướng thiết kế người dùng chọn: **6C** (nền ấm, xanh ngọc `#0F766E`, cam san hô `#C2410C`, Be Vietnam Pro, menu ngang).
Giữ nguyên nghiệp vụ, trường và luồng của 1.0; chỉ thay lớp nhìn.

- [x] P1. `[AG]` Áp dụng 6C cho đủ 14 màn: `TopNav` thay Sidebar dọc, Tổng quan dạng bento, Lễ tân thêm chế độ
  "Bảng điều phối" (4 cột theo trạng thái), làm lại toàn bộ màn danh sách, CLS, báo cáo, hệ thống.
- [x] P2. `[CC]` Hệ màu token: ~2.400 mã màu viết cứng (hex 6C, slate, blue…) đổi sang token ngữ nghĩa trong
  `src/index.css` (`canvas`, `surface`, `subtle`, `line`, `ink`…`ink-5`, `brand`, `accent`, `info`, `warn`, `danger`,
  `*-ink` cho chữ). Giao diện tối viết lại trên cùng token (nền than ấm) nên chạy đúng trên mọi màn, hộp thoại, biểu đồ;
  "tờ giấy" xem trước bản in luôn sáng (`.paper`, `.print-area`). Biểu đồ dùng biến `--chart-*`.
- [x] P3. `[CC]` Menu: nhóm "Đặt khám thông minh" đổi tên thành **"Lịch"**; biểu tượng nhóm khai trong `navigation.ts`;
  dưới 1024px menu thành ngăn kéo (giữ Tab trong ngăn, Esc đóng); bỏ `Sidebar.tsx` không còn dùng.
- [x] P4. `[CC]` Đồng bộ màn danh sách: tiêu đề cột chữ thường, ô tìm cùng kiểu có kính lúp, nút "Tìm", thanh lọc nằm thẳng
  trên nền, phân trang nằm trong khung bảng; bảng Lễ tân ghim cột Trạng thái + Mã KB khi cuộn ngang, nhãn "Đã đăng ký" không
  bị cắt; trạng thái thanh toán dạng chấm màu; tiêu đề trang CLS rõ nghĩa; bỏ chữ kiểu ghi chú nội bộ trên trang chờ.
- [x] P5. `[CC]` Tổng quan giãn kín màn hình (biểu đồ cao theo khung, thông báo cuộn được); thanh tổng tiền dùng chung
  `CostSummary` (Thuốc · CLS · Công khám · Tổng) ở Tiếp nhận và Khám bệnh; hàng Ngày/Giờ/Công khám ở màn khám thẳng hàng.
- [x] P6. `[CC]` Sửa logic: "Lịch sử bệnh" ở màn khám không còn hiện lịch hẹn tương lai / lượt chưa đến; tìm "Thêm bệnh cũ"
  xếp người trùng tên lên trước người chỉ trùng địa chỉ; ô chọn gốc của trình duyệt cùng kiểu với ô chọn tự viết.
- [x] P7. `[CC]` Sửa tiếp (26/11): ô giờ tự viết `TimeInput` luôn 24 giờ (gõ "1330", "13:30", "9" đều được; nút đồng hồ mở mốc 15 phút) thay 9 ô
  giờ của trình duyệt; ô kiểu gạch chân ở Tiếp nhận / Khám bệnh / Kê đơn đổi sang ô có khung như các màn khác; bấm cả dòng ở Bệnh án điện tử
  và lịch sử khám trong hồ sơ người bệnh để mở chi tiết; bảng Lễ tân, Khám bệnh, Lịch hẹn vừa màn 1440px (xem một ngày thì ẩn cột Ngày khám,
  cột Ghi chú co giãn); ghi chú mẫu hợp tuổi / dị ứng của bé (không còn "trẻ dưới 6 tháng" cho bé 7 tuổi). Tổng 128 test.
- [x] P8. `[CC]` (26/11) Bỏ hình minh hoạ / biểu tượng ở mọi trạng thái trống (chỉ còn chữ). Bố cục tự giãn theo màn PC: khung nội dung
  rộng tới 1920px (trước 1440px), lề lớn hơn từ 1536px, màn khám rộng tới 1400px, Tổng quan cao tối đa 980px; đã thử 1280×720, 1366×768,
  1920×1080, 2560×1440 không tràn trang.
- [x] P9. `[CC]` (26/11) Bỏ mục **Kê đơn** khỏi menu (còn 13 mục; route cũ đã lưu tự về Lễ tân) — phòng khám một bác sĩ không đủ việc cho
  một màn riêng. Thay vào đó: nút ⚙ ở góc ô "Chọn đơn mẫu" (màn khám) mở hộp thoại **Quản lý đơn mẫu**: tìm, xem thuốc + lời dặn từng đơn,
  đổi tên (chặn rỗng/trùng), xoá có hỏi lại; không rời phiếu khám. Store thêm `renamePrescriptionTemplate`, `deletePrescriptionTemplate` + test. Tổng 129 test.
- [x] P10. `[CC]` (26/11) Test bấm thử trên trình duyệt (Playwright, `pnpm e2e`): dùng Google Chrome có sẵn (không tải trình duyệt riêng),
  chạy trên bản build ở cổng 4174 (không đụng 8443/8444). 8 test: 13 màn mở không lỗi console, menu ngăn kéo < 1024px, không còn Kê đơn,
  tiếp nhận người bệnh mới + còn sau khi tải lại, chặn trường bắt buộc, khám (sinh hiệu, ICD, kê thuốc, hoàn thành), thu tiền, đổi tên/xoá
  đơn mẫu; + 4 test bàn phím (P11). Tổng 12 test E2E. Đã thêm vào CI (lỗi thì lưu báo cáo + trace 7 ngày).
- [x] P11. `[CC]` (26/11) Sửa theo 2 báo cáo rà soát (audit giao diện impeccable 14/20 + rà soát sản phẩm/chuyên gia 5 góc nhìn):
  - **Bàn phím / trình đọc màn hình:** Mã KB và ô "Chưa thanh toán" trong bảng Lễ tân / Khám bệnh là nút thật; tên trên thẻ Bảng điều phối
    bấm được; dòng mở rộng (Báo cáo, CLS) có nút `RowToggle`; menu thả xuống theo mẫu ARIA (mở thì focus mục đầu, mũi tên/Home/End,
    Esc/chọn trả focus về nút mở, Tab đóng); Tabs có mũi tên trái/phải; Giới tính / Segmented là radio, nút lọc trạng thái có `aria-pressed`;
    ô sinh hiệu đọc "Chiều cao (cm)" thay vì "cm"; checkbox hiện viền focus; vòng focus nút đậm; `aria-required`; nút đóng / xoá ≥ 24px.
  - **Màu:** chữ `ink-5` → `ink-4`, placeholder `ink-4` (≥ 4,5:1); token mới `control` (viền ô tích/radio/công tắc), `danger-hover`
    (sửa nút đỏ ở giao diện tối bị nền hồng nhạt khi rê chuột), `aux` (tím: hoàn tiền + chẩn đoán hình ảnh, thống nhất một màu),
    `viewer`; bỏ hết class màu Tailwind thô và khối đè bảng màu Tailwind trong `.dark`. 5 bản công tắc gom thành `ui/Switch`.
  - **Nghiệp vụ:** không thu trùng khi đã tạm thu một phần rồi phát sinh thêm CLS (`prepaidCredit`, phiếu ghi "Đã tạm thu trước");
    cảnh báo khi kê thuốc / áp đơn mẫu trùng ghi chú dị ứng (`allergyConflict`, có nhóm penicillin), dòng thuốc tô đỏ; lọ nhỏ mũi / tuýp kem
    cấp 1 lọ, liều tính giọt / lần; Bảng điều phối hiện đúng trạng thái thanh toán (thất bại = còn nợ, hiện số còn phải thu);
    bỏ thanh 4 bước trong ngăn chi tiết lượt (thay bằng mốc giờ, đúng luật không vẽ hành trình); kiểm trùng hồ sơ so cả SĐT người thân;
    chặn "Xác nhận thu 0đ"; tuổi trên bản in tính theo ngày khám ("9 tháng" thay vì "Tuổi: 0"); toast cảnh báo hiện 10 giây, rê chuột thì dừng.
  - **Dữ liệu mẫu:** mở lại bản demo sau vài ngày thì tự dời mọi mốc ngày về hôm nay (`demoShift`, khoá `clinic-his:demo-day`);
    không kê thuốc bé đã dị ứng (Amoxicillin ⇒ Azithromycin); lượt đã khám có sinh hiệu hợp tuổi; ho do virus không kê kháng sinh
    (đơn mẫu mới "Ho, sổ mũi do virus"); đơn mẫu viêm họng do liên cầu 10 ngày; dữ liệu lưu hỏng được sao lưu trước khi nạp mẫu.
  - **Câu chữ:** bỏ chữ nội bộ "chưa có ảnh tham chiếu…" trên giao diện; lịch nghỉ không còn hứa "tự huỷ lịch đã đặt"; Xóa→Xoá, SINH HÓA→SINH HOÁ.
  - Tổng 139 test Vitest + 12 test E2E; bộ dò impeccable 0 phát hiện.
  - **Chưa làm (cần người dùng quyết):** ~~gán bác sĩ theo dịch vụ hay rút còn 1 bác sĩ~~ (Q9: chia đều); ~~mã phiếu thu trùng dạng mã khám (đối chiếu ảnh 042)~~ (P12: giữ nguyên);
    danh mục địa giới cũ/mới lẫn lộn; quy tắc huỷ lượt "Đang khám" và hoàn tiền theo dòng CLS; cảnh báo bé đã có lượt mở trong ngày,
    giới hạn ngày khám ở form tiếp nhận; ô Dị ứng ở form tiếp nhận; không ghi đè hồ sơ (tên IN HOA) khi nhận bệnh cũ; khoảng tham chiếu XN theo tuổi.
- [x] P12. `[CC]` (03/12) Rà tài liệu theo code/git và chốt mã phiếu thu:
  - **Tài liệu:** bỏ luật cũ "không push / chưa có remote" (`AGENTS.md`, `CLAUDE.md`, `docs/HANDOFF.md`, `docs/DEPLOY.md`), ghi đã có 12 test E2E,
    `BACKEND.md` ghi API đã chạy thật và bỏ chữ "giao diện 2.0", đầu file này ghi Kê đơn đã bỏ, `BANG_VIEC.md` ghi đúng đầu nhánh `f9fa69b`.
    Bỏ dòng import rỗng còn sót trong `ExamWorkspace.tsx`.
  - **Mã phiếu thu:** đối chiếu ảnh 042 (mã khám `YMD…00000003`, phiếu thu `YMD…00000002`) và 159 ("tiền tố mặc định dùng cho tất cả các loại
    lịch, đơn hàng, hoá đơn"): phần mềm gốc dùng cùng tiền tố, cùng dạng cho cả hai, mỗi loại đếm riêng ⇒ **giữ nguyên**, không đổi dạng mã.
    Hai mã cùng chuỗi không gây lỗi trong app: mọi chỗ hiển thị đều ghi rõ "Mã phiếu" / "Mã khám", không có khoá React hay tra cứu nào dùng chung hai loại mã.
  - **Phát hiện, chờ người dùng quyết:** ảnh 042 có phần số thứ tự **8 chữ số** (độ dài tối thiểu 8 ở ảnh 159), app đang tạo 7 chữ số
    (`RUNTIME.seqDigits = codeMinLength − 1` trong `catalogSync.ts`).

## Giai đoạn Q — Hoàn thiện tự chủ theo vòng (nhánh `auto/hoan-thien`, từ 03/12/2026)

`[CC]` làm trong worktree riêng `clinic-auto/`, tách từ `ui/2026-11` @ `f9fa69b`; chỉ hoàn thiện tính năng sẵn có, không thêm màn / trường /
trạng thái. Chi tiết từng mục, commit và việc chờ người dùng quyết: `docs/PM_BACKLOG.md`.

- [x] Q1. `[CC]` (03–04/12) Vòng 1 — 43 mục:
  - **Tiền / trạng thái / dữ liệu (P0):** khoá Công khám khi đã thu; chỉ định có kết quả không huỷ được; chỉ định nhập ở quầy tới phòng CLS;
    chia doanh thu Công khám / CLS đúng khi có tạm thu; nhiều tab không ghi đè nhau; tab mở qua đêm không dời ngày lượt; chọn khoảng ngày tuỳ chọn.
  - **Luồng (P1):** cảnh báo dị ứng theo hồ sơ; combo không tăng chỉ định đã thu; không sinh phiếu thu 0đ; chỉ định huỷ / NB không đến hiện rõ,
    không tính tiền, chỉ định lại được; Dịch vụ chưa thu trừ tạm thu; đặt lịch ngày tới là lịch đặt trước; hoàn thành khi còn chờ kết quả có
    nhắc; hỏi lại trước khi bỏ thay đổi / ghi đè / xoá hàng loạt; đổi ngày khám cấp lại STT; số lượng thuốc không làm tròn sai; ngày tạo hồ sơ
    theo giờ máy; sửa hồ sơ từ ngăn lượt dùng đúng ngăn Người bệnh; bản in nhiều trang; store tự chặn chuyển trạng thái sai / thu trùng;
    hoàn tiền mặc định theo cách khách trả.
  - **Bàn phím / trình đọc màn hình:** focus trả về nút mở; hộp thoại luôn nhận focus và giữ Tab; Enter lưu ở hộp sửa; chuyển màn đưa focus
    vào nội dung; ô chọn ở Tiếp nhận dùng phím được; ô lỗi đánh dấu, Lưu đưa tới ô lỗi đầu; ô ngày gõ thẳng được; nhãn từng dòng cụ thể;
    `aria-sort`; một `h1` ở màn khám.
  - **Giao diện:** thông báo nổi không che thanh nút cuối màn; tên dài rê chuột xem đủ; chữ mờ đủ tương phản; cột tiền căn phải; trạng thái
    trống khi lọc có nút xoá lọc; tiền một kiểu "150.000đ"; điện thoại: Hồ sơ người bệnh, Bệnh án, kết quả CĐHA xếp dọc, khung `h-dvh`.
  - **Hiệu năng / mã:** màn khám gõ không chậm khi có ảnh; doanh thu tính một lần; bỏ mã chết.
  - Tổng 179 test Vitest + 29 test E2E. Đã chạy tay ca đủ luồng và đối chiếu Tổng quan / Doanh thu / Báo cáo CLS khớp nhau.
- [x] Q2. `[CC]` (04/12) Vòng 2 — 5 mục, phần lớn thấy khi chạy tay ca đủ luồng: thông báo nổi không đè chân hộp Thu tiền / phiếu thu
  (chỉ né thanh nút của lớp phủ trên cùng, đo lại khi hộp mở / đóng); form Tiếp nhận còn lỗi thì đưa con trỏ tới ô lỗi đầu; ô tìm chẩn đoán
  xoá chữ đã dùng khi đóng danh sách; điện thoại: cột Người bệnh ở danh sách CLS không bị bóp; hộp Thêm chỉ định CLS đọc kèm tên dịch vụ.
  Chạy tay ca thứ hai (hoàn thành trước, thu sau; giảm % theo dòng; chuyển khoản) — Tổng quan / Doanh thu / Báo cáo CLS khớp. 180 Vitest + 30 E2E.
- [x] Q3. `[CC]` (04/12) Vòng 3 — 7 mục: Bệnh án dùng ô ngày "dd / mm / yyyy" chung (thay ô ngày của trình duyệt), ô Ngày tạo không bị cắt
  ở màn hẹp / điện thoại, nhãn gắn vào từng ô, ô chẩn đoán có tên riêng; danh sách CLS: nút trả / xem kết quả, trạng thái từng dòng đọc kèm
  tên dịch vụ; danh mục ICD thêm mã cúm J10.1 / J11.1; ô chọn còn thiếu tên ở Lịch làm việc / Thiết lập CLS; ô giảm giá ở Thu tiền dừng ở giá
  dòng / tổng tiền / 100%. Thử huỷ lượt đã thu + hoàn tiền và chạy tay ca thứ ba (khách đặt lịch đã trả trước → xét nghiệm → thu lần hai →
  bệnh án) — Tổng quan / Doanh thu / Hoá đơn / Báo cáo CLS khớp. 182 Vitest + 33 E2E.
- [x] Q4. `[CC]` (04/12) Vòng 4 — 2 mục, rồi dừng (không còn P0/P1): Sổ khám bệnh ghi tên in hoa đồng đều như ảnh 151; Hồ sơ người bệnh:
  ô tick Toa thuốc / CLS chỉ-để-xem không nhận Tab. Chạy tay ca thứ tư (lượt miễn phí + CLS có thu, tiền mặt có tiền thừa, chẩn đoán J11.1) —
  các báo cáo khớp. 182 Vitest + 34 E2E. Tổng đợt: 57 mục, 0 bỏ; chờ người dùng quyết Q-1 … Q-3 (xem `docs/PM_BACKLOG.md`).
- [x] Q5. `[CC]` (04/12) Vòng 5 — nghiệp vụ theo quy định Việt Nam cho phòng khám nhỏ / vừa (người dùng yêu cầu), 7 mục: đơn thuốc in đủ mục
  TT 26/2025/TT-BYT từ dữ liệu sẵn có (số định danh / CCCD, số tháng tuổi và bố / mẹ / người giám hộ cho bé dưới 72 tháng, đường dùng + số lần /
  ngày, "06 Gói", hạn lĩnh thuốc 05 ngày); nhắc khi kê đơn thiếu chẩn đoán / cân nặng / người thân, kê quá 30 ngày (chỉ nhắc); một quy tắc huỷ
  lượt cho bảng / ngăn chi tiết / store, cảnh báo + mặc định không hoàn khi đã làm CLS; hỏi lại khi bé đã có lượt mở trong ngày; ngày khám không
  được trước hôm nay, Khám bệnh chỉ cho hôm nay. Chạy tay ca thứ năm, báo cáo khớp. 194 Vitest + 35 E2E. Chờ quyết thêm Q-4 (hoàn tiền theo
  dòng), Q-5 (liên thông đơn thuốc quốc gia).
- [x] Q6. `[CC]` (04/12) Vòng 6 — 1 mục rồi dừng (không còn P0/P1): lịch nghỉ và lượt hẹn nhìn thấy nhau (form Tiếp nhận nhắc khi giờ khám
  trùng lịch nghỉ; hộp Lịch nghỉ liệt kê lượt đã hẹn trong khung). 196 Vitest + 35 E2E.
- [x] Q7. `[CC]` (04/12) Vòng 7 — làm theo quyết định của người dùng (Q-1 … Q-4 chọn a): form Tiếp nhận kiểm CCCD / Mã BHYT / email /
  người thân như ngăn Người bệnh (bé dưới 16 tuổi bắt buộc người thân); báo cáo Dịch vụ chưa thu nhóm Ngày › Bác sĩ › Người bệnh như ảnh 142;
  hạn mức chung 2,5 MB cho ảnh / tệp kết quả CLS (chặn từ lúc thêm, hiện đã dùng bao nhiêu); hoàn tiền theo từng dòng khi huỷ lượt (mặc định
  dòng chưa làm) và hoàn được sau khi đã huỷ, Doanh thu / Hoá đơn / phiếu thu phân biệt hoàn hết / hoàn một phần. 208 Vitest + 37 E2E.
  Q-5 (liên thông đơn thuốc quốc gia) để sau, khi làm chỉ mô phỏng.
- [x] Q8. `[CC]` (04/12) Q-5 — mô phỏng liên thông Hệ thống đơn thuốc quốc gia (người dùng chốt: chỉ mô phỏng; ảnh 029): nút "Liên thông
  toa thuốc" ở tab Toa thuốc của ngăn chi tiết lượt cấp mã đơn thuốc quốc gia 14 ký tự (mã liên thông cơ sở 5 ký tự ở Hệ thống › Cài đặt
  chung — bản demo mặc định `DEMO1` — + 7 ký tự + "-c"), lưu giờ / người liên thông; chặn khi lượt đã huỷ, đơn chưa có thuốc, chưa khai mã
  cơ sở hoặc đơn thiếu mục bắt buộc; sửa đơn sau khi liên thông thì báo và đổi nút thành "Liên thông lại"; mã in trên đơn thuốc khi còn khớp.
  Không gọi máy chủ thật, không đổi `STATE_VERSION` (thêm trường tuỳ chọn `exam.prescriptionLink`). 216 Vitest + 38 E2E.
- [x] Q9. `[CC]` (04/12) Giao bác sĩ khi tiếp nhận — người dùng chọn (a) chia đều (trước đây form Tiếp nhận luôn gán bác sĩ đầu tiên):
  lượt mới vào bác sĩ hợp công khám (Khám hô hấp nhi / Khám dinh dưỡng / Tư vấn tiêm chủng → bác sĩ chuyên khoa đó; công khám khác →
  bác sĩ Nhi tổng quát) đang có ít lượt chưa khám xong nhất trong ngày khám (bằng nhau → ít lượt trong ngày hơn → thứ tự danh mục; không
  tính lượt huỷ, lượt chỉ làm CLS). Phòng = phòng mặc định của bác sĩ. Thông báo sau khi đăng ký ghi bác sĩ + phòng. Bảng công khám →
  chuyên khoa dùng chung với dữ liệu mẫu (`store/doctorAssign.ts`). Form không thêm ô (ảnh 011 không có ô bác sĩ / phòng). 223 Vitest + 38 E2E.
- [x] Q10. `[CC]` (04/12) README cho portfolio: số test mới (223 Vitest, 38 E2E), thêm mục "Nghiệp vụ" (tiếp nhận, kê đơn theo
  TT 26/2025/TT-BYT, liên thông đơn thuốc mô phỏng, huỷ lượt / hoàn tiền theo dòng, chia đều bác sĩ), bỏ ảnh giao diện tối (chỉ
  hoàn thiện giao diện sáng; tệp `docs/images/le-tan-toi.webp` đã xoá 05/12), sửa văn theo giọng người viết.
- [x] Q11. `[CC]` (04/12) Địa chỉ cũ / mới sau sắp xếp đơn vị hành chính 01/7/2025 (người dùng yêu cầu, mức demo; tham khảo cách
  Giao Hàng Nhanh, Bưu điện, FPT Shop làm): danh mục tỉnh/thành còn 34 (địa chỉ mới 2 cấp: tỉnh > phường/xã). Form Tiếp nhận và ngăn
  Người bệnh có công tắc "Địa chỉ mới" / "Địa chỉ cũ (trước 01/7/2025)"; nhập theo địa chỉ cũ (63 tỉnh > quận/huyện > phường/xã) thì app
  tự đính kèm địa chỉ mới, phường cũ bị chia thì cho chọn (đứng đầu là gợi ý chính), lưu cả hai (`patient.oldAddress`, trường tuỳ chọn,
  không đổi `STATE_VERSION`). Hồ sơ cũ lưu theo tên cũ ("Phường 11, Quận 5", "Tỉnh Bình Dương") vẫn mở được và được gợi ý đổi.
  Hồ sơ / ngăn chi tiết lượt hiện thêm dòng "Địa chỉ cũ"; tìm bệnh cũ tìm được theo địa chỉ cũ. Dữ liệu: bảng nối của bộ
  vietnamadminunits (dựa trên danh mục Tổng cục Thống kê, NQ 202/2025/QH15); bản demo chỉ có phường/xã mới của 5 tỉnh và ~150 phường
  cũ (`store/addressData.ts`). API máy chủ chưa lưu địa chỉ cũ (bảng `patients` không có cột; `server/seed.ts` bỏ trường này).
  231 Vitest + 39 E2E.
- [x] Q12. `[CC]` (04/12) Nhận bệnh cũ không ghi đè hồ sơ (HANDOFF mục 9.4, người dùng bảo làm): trước đây form Tiếp nhận ghi cả form vào
  hồ sơ nên họ tên bị đổi sang IN HOA, địa chỉ / người thân bị ghép lại dù không ai sửa. Nay so với giá trị lúc nạp hồ sơ, chỉ ghi mục đã
  sửa (địa chỉ, người thân ghi theo nhóm cho khớp nhau); thông báo sau khi đăng ký ghi "Đã cập nhật hồ sơ: …" khi có sửa
  (`features/reception/intakePatch.ts`). Không thêm ô / màn, không đổi `STATE_VERSION`. 236 Vitest + 40 E2E.
- [x] Q13. `[CC]` (04/12) Mã 8 chữ số + góp ý chuyên môn nhi (HANDOFF mục 9.2, 9.6, người dùng bảo làm):
  - Mã khám / mã phiếu thu: phần số thứ tự dài đúng "Độ dài tối thiểu" ở Cài đặt chung (mặc định 8, như ảnh 042
    `YMD20261113` + `00000003`); trước đây lấy độ dài − 1 = 7. Dữ liệu mẫu, ví dụ ở Cài đặt chung, API dùng chung một cách tính
    (`seqDigitsFor`). Dữ liệu cũ trong trình duyệt giữ mã 7 chữ số (bộ đếm đọc theo giá trị số nên vẫn tăng đúng); bấm "Khôi phục dữ liệu
    mẫu" để đồng nhất.
  - Kết quả công thức máu mẫu ghi khoảng tham chiếu theo tuổi (và giới với HGB từ 12 tuổi), theo bảng nhi của phòng xét nghiệm OHSU;
    trước đây dùng khoảng người lớn (WBC 4–10, HGB 110–150).
  - Lượt tư vấn tiêm chủng mẫu dùng Z27.8 (tiêm vắc xin phối hợp) thay Z23.8 (một bệnh nhiễm khuẩn đơn độc); thêm Z27.1, Z27.8 vào danh mục
    ICD, tên theo danh mục kèm TT 06/2026/TT-BYT (05/12 đã đối chiếu cả danh mục với trang tra cứu icd10.kcb.vn, xem mục 05/12 cuối file).
  - Kê Domperidon cho bé dưới 12 tuổi hoặc dưới 35 kg: cảnh báo trên dòng thuốc + thông báo; chỉ nhắc, không chặn. (05/12 sửa nguồn:
    ngưỡng theo MHRA Anh, ANSM Pháp 2019; Cục Quản lý Dược có CV 9234/QLD-ĐK ngày 25/5/2015 — xem mục 05/12 cuối file.)
  Không đổi `STATE_VERSION`, không thêm ô / màn. 241 Vitest + 40 E2E.
- [x] Q14. `[CC]` (04–05/12) In thử 5 mẫu A4 ra PDF (phiếu tiếp nhận, đơn thuốc, phiếu thu, bệnh án 2 trang, phiếu chỉ định): không tràn / cắt
  chữ. Sửa 3 lỗi in: cân nặng / nhiệt độ in dấu chấm thập phân (nay dấu phẩy, `formatDecimal`); địa chỉ người nhà trong dữ liệu mẫu ghi tên cũ
  (nay theo địa chỉ mới); phiếu tiếp nhận in còn viền xám. Đồng thời dời `main` ở máy tới `46dd330` (không push, người dùng chọn).
- [x] Q15. `[CC]` (04/12) Dữ liệu mẫu thêm 60 ngày lịch sử trước 7 ngày gần nhất (`HISTORY_DAYS`, chỉ bệnh cũ tái khám, mỗi người khám sau
  ngày tạo hồ sơ): ~647 lượt, ~1,5 MB; 10 ngày gần đây giữ y như cũ (test `store/seed.test.ts`). Báo cáo 30 / 90 ngày có số liệu.
- [x] Q16. `[CC]` (04/12) Đăng nhập chọn vai trò, không mật khẩu (người dùng chốt, ngoài ảnh tham chiếu): 5 vai trò (Quản trị viên, Lễ tân,
  Bác sĩ, Thu ngân, Kỹ thuật viên CLS), mỗi vai trò thấy các màn của mình trên menu; mở màn khác qua nút chuyển màn thì báo "không thuộc vai
  trò" + nút về màn của vai trò. Mặc định Quản trị viên (mở là dùng được); "Đăng xuất" → màn chọn vai trò; "Đổi vai trò" ở menu tài khoản.
  Chỉ giới hạn màn hình, không phải bảo mật. `store/roles.ts` (khoá localStorage `clinic-his:role`, không đổi `STATE_VERSION`), `e2e/roles.spec.ts`.
- [x] Q17. `[CC]` (05/12) Hai chế độ dữ liệu (người dùng chốt "Hai chế độ"): mặc định vẫn dữ liệu riêng trên trình duyệt; menu tài khoản →
  "Dữ liệu dùng chung" → nhập mã truy cập (giá trị `CLINIC_API_KEY` trên Vercel; app không đọc `VITE_CLINIC_API_KEY` để mã không bị đóng gói
  vào giao diện) → tải lại trang với dữ liệu trên Supabase. App tải hết về (`GET /api/sync`, lượt khám theo trang 300), chạy nghiệp vụ như
  cũ, gom thao tác 0,6 giây rồi đẩy bản ghi đã đổi (`POST /api/sync` ghi đè theo id, chỉ mở khi máy chủ có mã; danh mục / cài đặt qua
  `PUT /api/catalog|settings`). Nhãn "Dữ liệu chung · Đã lưu / Đang lưu / Chưa lưu được" cạnh tài khoản; đóng tab khi chưa lưu thì trình
  duyệt hỏi; "Khôi phục dữ liệu mẫu" đổi thành "Tải lại dữ liệu chung"; "Về dữ liệu trên máy này" quay lại, dữ liệu riêng không bị đụng.
  Bản ghi sau thắng (không khoá theo bản ghi). `npm run dev` có API giả lập trong bộ nhớ (mã `demo-local`, plugin trong `vite.config.ts`).
  Migration `0004_old_address.sql` thêm cột `patients.old_address` để lưu địa chỉ cũ (Q11), đã chạy trên Supabase 05/12. Files: `server/{sync,routes/sync}.ts`,
  `src/store/{dataSource,serverSync,syncContext}.ts`, `components/layout/ServerData.tsx`. 257 Vitest + 41 E2E.

## Giai đoạn R — Vòng hoàn thiện sau 05/12 (phiên con `[CC]`, người dùng giao tự quyết, push sau mỗi vòng)

> Mỗi vòng rà theo một góc chưa rà kỹ, sửa lỗi thật trong phạm vi đã chốt (không thêm màn / trường). Dừng khi hai vòng liên tiếp không còn lỗi.

- [x] R1. `[CC]` (05/12) Góc rà: **vai trò (Q16) + Thu ngân**. Lỗi tìm thấy và đã sửa:
  - Lễ tân / Thu ngân vẫn thấy nút dẫn sang màn không thuộc vai trò rồi gặp trang "không thuộc vai trò": nút "Khám bệnh" ở form tiếp nhận,
    "Mở màn khám" ở bảng điều phối và ngăn chi tiết lượt, thông báo "Có kết quả CLS" / mục "Thiết lập thông tin phòng khám" ở Tổng quan.
    Nay ẩn nút / mục không bấm được theo vai trò (`useCanAccess` trong `store/roles.ts`); thông báo của màn khác chỉ đánh dấu đã đọc.
  - Số thập phân trên giao diện còn dấu chấm (bản in đã sửa ở Q14): sinh hiệu ở ngăn chi tiết lượt / thông tin lượt / bệnh án, BMI tự tính,
    "Số lần khám trung bình" ở Báo cáo tổng quan, dung lượng tệp ("2,5 MB"). Nay dấu phẩy (`formatDecimal`). Ô nhập vẫn nhận cả hai dấu.
  - Thêm test: Vitest định dạng số (258), E2E vai trò Lễ tân không có nút sang màn ngoài vai trò (42).
- [x] R2. `[CC]` (05/12) Góc rà: **dữ liệu mẫu / số liệu báo cáo** (người xem portfolio mở hồ sơ, báo cáo là thấy). Lỗi tìm thấy và đã sửa:
  - 41 bé chia nhau ~650 lượt ⇒ một bé khám 41 lần trong 70 ngày, "Số lần khám trung bình 6,89 lần / người bệnh / 30 ngày". Nay phần lịch sử
    60 ngày có thêm 180 bé khách cũ (tên ghép cố định, không trùng), mỗi lượt lịch sử cách mọi lượt khác của bé ≥ 21 ngày ⇒ nhiều nhất 7 lượt /
    70 ngày, trung bình 1,26 lần / người bệnh. 10 ngày gần đây và dữ liệu máy chủ (Supabase) không đổi.
  - Chẩn đoán mẫu bốc ngẫu nhiên, không theo lý do khám ("Tái khám viêm phổi" → Cảm thường J00). Nay chẩn đoán + bệnh sử theo lý do khám
    (viêm phổi J18.9, viêm tai H66.9, khò khè dưới 2 tuổi → viêm tiểu phế quản, từ 2 tuổi → hen…); lý do khám hợp tuổi ("tư vấn ăn dặm" chỉ bé
    4–12 tháng, "6 trong 1" chỉ bé dưới 2 tuổi).
  - Đơn mẫu viết cho trẻ 10–15 kg kê nguyên cho bé 12 tuổi (Paracetamol 150 mg). Nay hàm lượng paracetamol / số gói amoxicillin theo tuổi.
  - Người đã mở bản demo trước đây bấm "Khôi phục dữ liệu mẫu" (menu tài khoản) để thấy dữ liệu mới. Test: Vitest 262, E2E 42 (test liên
    thông đơn thuốc đổi sang bé có toa trong dữ liệu mới).
- [x] R3. `[CC]` (05/12) Góc rà: **bác sĩ — màn khám** (sinh hiệu, kê đơn, sao chép toa cũ). Lỗi tìm thấy và đã sửa:
  - Ô sinh hiệu (màn khám và form tiếp nhận) nhận "95,5." / "36.5.2" (nhiều dấu thập phân) ⇒ BMI không tính được mà không báo; mạch, nhịp thở,
    SpO2 nhận cả dấu thập phân. Nay chỉ một dấu thập phân, tối đa 5 chữ số; mạch / nhịp thở / SpO2 / huyết áp chỉ số nguyên, tối đa 3 chữ số
    (`cleanMeasure` trong `lib/format.ts`).
  - "Sao chép toa" ở lịch sử bệnh không cảnh báo dị ứng / giới hạn tuổi – cân nặng như khi thêm thuốc hay áp đơn mẫu; sao chép lại toa đã có
    báo "Đã sao chép 0 thuốc"; lượt đã huỷ (chỉ xem) vẫn chép được vào đơn. Nay cảnh báo giống hai đường kia, báo "đã có sẵn trong đơn",
    lượt đã huỷ không chép.
  - Test: Vitest 264 (`cleanMeasure`), E2E 42.
- [x] R4. `[CC]` (05/12) Góc rà: **kỹ thuật viên CLS** (danh sách xét nghiệm / CĐHA, trả kết quả, báo cáo CLS, thiết lập CLS). Lỗi tìm thấy và đã sửa:
  - Phiếu xét nghiệm và phiếu CĐHA của cùng một lượt cùng mã (vd. hai dòng `I…07` khác tiền nhau trong Báo cáo CLS). Nay số thứ tự phiếu đánh
    chung trong lượt theo thứ tự chỉ định (`I…07`, `I…07-2`).
  - Hộp "Trả kết quả" xét nghiệm: thêm / xoá tệp rồi bấm Đóng (hoặc Esc) là mất, không hỏi (hộp kết quả CĐHA có hỏi). Nay hỏi "Đóng mà không
    trả kết quả?".
  - Ngăn thêm / sửa dịch vụ CLS đóng mất nội dung đang sửa không hỏi (ngăn hồ sơ người bệnh có hỏi). Nay hỏi "Huỷ các thay đổi?".
  - Nhập danh mục CLS từ tệp: hai dòng cùng tên trong tệp đều được thêm. Nay bỏ dòng trùng tên cả trong tệp.
  - Test: Vitest 265 (mã phiếu không trùng), E2E 42.
- [x] Nhãn nút (người dùng bảo 05/12, `[CC]` phiên chính): "Thêm bệnh mới" / "Thêm bệnh cũ" → **"Thêm mới" / "Thêm cũ"** ở Lễ tân, Khám bệnh, chân hộp "Tìm người bệnh cũ" và nút trong bảng trống; E2E đổi tên nút theo.
- [x] R5. `[CC]` (05/12) Góc rà: **quản trị — Hệ thống** (cơ cấu tổ chức, nhân viên, tài khoản). Lỗi tìm thấy và đã sửa:
  - Xoá được phòng đang là phòng mặc định của bác sĩ / đã có lượt khám ⇒ danh sách Lễ tân, phiếu tiếp nhận mất tên phòng, lượt mới gán vào
    phòng không còn. Nay không cho xoá, báo lý do (phòng mặc định của bác sĩ nào / bao nhiêu lượt khám), gợi ý đổi tên thay vì xoá.
  - Hai nhân viên cùng tên (vd. hai người tên "Hồng") có cùng tên đăng nhập. Nay thêm số theo thứ tự trong danh sách (`pknhi_hong`, `pknhi_hong2`).
  - Ảnh đại diện tài khoản ghi "không quá 10Mb" nhưng thật ra chặn ảnh trên 5MB. Nay ghi đúng 5MB.
  - Test: Vitest 267 (tên đăng nhập), E2E 42.
- [x] R6. `[CC]` (05/12) Góc rà: **dữ liệu dùng chung** (Q17; thử trên cổng 8443 với API giả lập, mã `demo-local`). Lỗi tìm thấy và đã sửa:
  - Lưu lên máy chủ hỏng ("Dữ liệu chung · Chưa lưu được") mà bấm "Tải lại dữ liệu chung" thì các thay đổi chưa lưu mất luôn, không hỏi.
    Nay hỏi lại "Tải lại dữ liệu chung?", chỉ tải lại khi bấm "Tải lại"; không còn gì chưa lưu thì tải lại ngay như cũ.
  - Địa chỉ không có API (trả trang HTML, vd. bản xem thử tĩnh): mã nào cũng "kết nối được" rồi màn chờ báo lỗi kỹ thuật
    ("r.visits is not iterable"). Nay báo ngay trong hộp nhập mã: "Máy chủ này không có API dữ liệu chung."
  - Test: Vitest 268 (trả trang HTML), E2E 43 (mới: `e2e/shared-data.spec.ts` — sai mã, ghi hỏng → hỏi lại trước khi tải lại, lưu lại được, về dữ liệu trên máy).
- [x] R7. `[CC]` (05/12) Góc rà: **lịch làm việc** (cố định / nghỉ / linh hoạt). Lỗi tìm thấy và đã sửa:
  - Sửa một khung giờ rồi đổi sang thứ / ngày / loại lịch khác: app vẫn kiểm trùng giờ theo thứ / ngày cũ ⇒ lưu được hai khung trùng
    giờ (vd. đổi khung Thứ 2 sang Thứ 3 đã có 07:30–11:30). Nay kiểm theo thứ / ngày / loại đang chọn, báo rõ khung bị trùng.
  - Ô lịch tháng không cho thêm lịch vào ngày đã qua, nhưng hộp "Thêm mới" vẫn chọn được ngày đã qua. Nay lịch nghỉ / lịch linh hoạt
    mới chỉ từ hôm nay trở đi (lịch cũ đã qua vẫn sửa / xoá được).
  - Bấm mũi tên tháng ra ngoài 5 năm có sẵn thì ô Năm hiện sai năm. Nay luôn có năm đang xem.
  - Test: Vitest 271 (trùng khung giờ, ngày lịch mới), E2E 43.
- [x] R8. `[CC]` (05/12) Góc rà: **in ấn, bố cục 1280 / 2560, Người bệnh, Bệnh án điện tử, Lịch hẹn**. Không thấy lỗi trong phạm vi
  (13 màn mở ở 1280 px không tràn ngang, không lỗi; luật hồ sơ ở ngăn Người bệnh và form Tiếp nhận như nhau; xoá hồ sơ chỉ khi chưa khám / chưa thu).
- [x] R9. `[CC]` (05/12) Góc rà: **báo cáo — số liệu và tệp tải về**. Lỗi tìm thấy và đã sửa:
  - Sổ khám bệnh, Báo cáo khám bệnh ghi tuổi bé dưới 1 tuổi là "0 tuổi", bé 20 tháng là "1 tuổi"; mọi nơi khác trong app ghi theo tháng.
    Nay bé dưới 24 tháng ghi số tháng ("20 tháng (2025)"), dưới 1 tháng ghi số ngày.
  - 5 tab báo cáo (Chẩn đoán ICD, Dịch vụ chưa thu, Báo cáo khám bệnh, Sổ khám bệnh, Lịch sử tải về) cho chọn "Từ ngày" sau "Đến ngày"
    ⇒ bảng trống mà không báo gì. Nay chặn như Lễ tân / Lịch hẹn.
  - Test: Vitest 271, E2E 44 (mới: tuổi trong Sổ khám bệnh).
- [x] R10. `[CC]` (05/12) Góc rà: **thu tiền, hoàn tiền, hoá đơn** (giảm giá theo dòng / % / toàn phiếu, tiền thừa, phiếu thu, hoàn theo dòng có
  chia giảm giá toàn phiếu). Số liệu đúng. Lỗi nhỏ đã sửa:
  - Phát hành hoá đơn điện tử khi đã xoá cả email lẫn số điện thoại ở hộp thông tin hoá đơn: thông báo ghi "Gửi tới" trống. Nay bỏ dòng đó.
  - Test: Vitest 271, E2E 44.
- [x] R11. `[CC]` (05/12) Góc rà: **Hệ thống — các mục còn lại** (Thông tin phòng khám, Tài khoản, Giao diện, Cài đặt chung, Tiền công khám,
  Truy cập bệnh án). Lỗi tìm thấy và đã sửa:
  - Ba mục có nút Lưu riêng (Thông tin phòng khám, Tài khoản cá nhân, Cài đặt chung): sửa dở rồi bấm sang mục khác thì mất thay đổi, không hỏi.
    Nay hỏi "Bỏ thay đổi chưa lưu?" (Ở lại / Bỏ thay đổi); không sửa gì, hoặc đã lưu, thì sang mục khác ngay như cũ.
  - Test: Vitest 271, E2E 45 (mới: hỏi lại khi rời mục Hệ thống còn thay đổi).
- [x] R12. `[CC]` (05/12) Góc rà: **ô tìm kiếm và khoảng ngày ở mọi màn** (tên có / không dấu, số điện thoại, mã; Từ ngày – Đến ngày).
  Tìm kiếm thống nhất giữa các màn. Lỗi tìm thấy và đã sửa:
  - Bệnh án điện tử: "Điều trị từ ngày" đặt được sau "Điều trị đến ngày" (hoặc cùng ngày mà giờ đến sớm hơn) và vẫn lưu ⇒ bản in sai.
    Nay ô "Từ ngày" không chọn được sau "Đến ngày", và bấm Lưu khi giờ đến trước giờ từ thì báo "Kiểm tra thời gian điều trị", không lưu.
  - Test: Vitest 271, E2E 46 (mới: thời gian điều trị trong bệnh án).
- [x] R13. `[CC]` (05/12) Góc rà: **Tổng quan** (số liệu 7 / 30 ngày, thông báo, danh sách kích hoạt). Lỗi tìm thấy và đã sửa:
  - Khung "Thông báo hôm nay" lấy 8 sự kiện mới nhất bất kể ngày ⇒ hiện cả kết quả CLS mấy ngày trước; ở chế độ dữ liệu chung (máy chủ có
    sẵn lịch các ngày tới) còn kéo kết quả của ngày tương lai lên đầu. Nay chỉ lấy sự kiện trong ngày (tự quyết theo đúng tiêu đề khung).
  - Test: Vitest 271, E2E 47 (mới: thông báo chỉ trong ngày).
- [x] R14. `[CC]` (05/12) Góc rà: **Khám bệnh — hàng chờ, hoàn thành khám, chỉ định, đơn thuốc**. Lỗi tìm thấy và đã sửa:
  - Dòng thuốc để cả 4 liều bằng 0 hoặc sửa tay số lượng về 0 mà đơn không nhắc gì (đơn in "ngày 0 lần", "0 Gói"). Nay khung
    "Đơn thuốc còn thiếu" nhắc "liều dùng — <tên thuốc>", "số lượng — <tên thuốc>" (chỉ nhắc, không chặn — như các mục TT 26/2025 khác).
  - Test: Vitest 272 (nhắc liều / số lượng), E2E 47.
- [x] R15. `[CC]` (05/12) Góc rà: **Người bệnh — hồ sơ chi tiết; chỉ định CLS và combo**. Lỗi tìm thấy và đã sửa:
  - Tích "Lưu thành combo thường dùng" hai lần cùng tên (hoặc để tên mặc định) tạo nhiều combo trùng tên trong mục Combo. Nay tên trùng
    thì thêm số ("Combo thử sốt 2").
  - Combo chỉ gồm chỉ định của một nơi thực hiện; chỉ định ở nơi khác bị bỏ khỏi combo mà không báo. Nay thông báo ghi rõ.
  - Ô tên combo chưa có nhãn cho trình đọc màn hình. Nay có ("Tên combo").
  - Test: Vitest 272, E2E 48 (mới: lưu combo trùng tên).
  - Bài E2E "dữ liệu dùng chung" (4 lần tải lại trang, ~30 giây khi chạy một mình) quá 60 giây khi máy bận ⇒ nới riêng thời gian cho bài này.
- [x] R16. `[CC]` (05/12) Góc rà: **trình đọc màn hình** (quét tự động 13 màn, phiếu khám, form tiếp nhận, 9 mục Hệ thống: ô / nút không có
  tên, số tiêu đề h1, ảnh thiếu alt, id trùng). Không thấy lỗi.
- [x] R17. `[CC]` (05/12) Góc rà: **Lễ tân — đổi trạng thái lượt khám** (menu trạng thái trên dòng, bảng điều phối, ngăn chi tiết).
  - Lượt hẹn ngày mai (hoặc lượt hẹn đã qua ngày) vẫn bấm "Tiếp nhận" / "Vào khám" được, thành Chờ khám của ngày khác — không có
    trong hàng chờ hôm nay. Form Tiếp nhận thì đã chặn ("Khám ngay chỉ dùng cho hôm nay"). Nay ba chỗ trên và menu trạng thái ở Lịch hẹn báo "Chưa tiếp nhận được"
    kèm ngày hẹn và cách làm (huỷ lịch rồi đăng ký lượt mới cho hôm nay); store cũng chặn (`checkInDateBlock`). Huỷ lịch vẫn được.
  - Lượt đã Chờ khám của ngày trước vẫn vào khám được (bác sĩ ghi nốt lượt còn sót).
  - Test: Vitest 273, E2E 48 (bài đặt lịch ngày mai kiểm thêm bước bấm Tiếp nhận).
- [x] R18. `[CC]` (05/12) Góc rà: **Người bệnh — ngăn Thêm / Sửa hồ sơ, danh sách** (ô tuổi, ngày sinh, trùng hồ sơ, xoá, lọc).
  - Ô "Tuổi" chọn đơn vị tháng tính bằng cách chia 30,44 ngày: gõ "1" tháng hiện lại "0" (không gõ tiếp được "12"), gõ "3" hiện "2".
    Nay ngày sinh lùi đúng số tháng theo lịch (`monthsBefore`) và tháng tuổi đọc bằng `ageInMonths` như mọi màn.
  - Test: Vitest 274, E2E 49 (mới: ô Tuổi theo tháng).
- [x] R19. `[CC]` (05/12) Góc rà: **Khám bệnh — ô chẩn đoán ICD-10** (màn khám và các ô chẩn đoán ở Bệnh án điện tử), hẹn tái khám, đơn mẫu.
  - Bấm vào ô chẩn đoán còn trống, danh sách mở ra với dòng đầu tô sẵn: Enter là thêm ngầm một mã ICD không ai chọn
    (cả khi danh sách vừa đóng). Nay ô trống không tô dòng nào; Enter chỉ mở danh sách. Gõ chữ / phím mũi tên / di chuột thì
    dòng được tô và Enter chọn dòng đó như trước.
  - Chẩn đoán tự do gõ lại khác hoa thường hoặc thừa dấu cách ("sốt  cao" / "Sốt cao") bị thêm hai lần. Nay coi là một.
  - Hẹn tái khám, đơn mẫu (đổi tên trùng, xoá): không thấy lỗi.
  - Test: Vitest 274, E2E 49 (bài khám bệnh kiểm thêm Enter ở ô trống và chẩn đoán tự do trùng).
- [x] R20. `[CC]` (05/12) Góc rà: **Bệnh án điện tử** (danh sách, lọc, sửa / lưu / ký / đóng / mở lại, in, tải).
  - Sửa dở bệnh án rồi bấm "Quay lại", đường dẫn "Danh sách bệnh án" hay menu ngang: mất hết thay đổi, không hỏi (màn khám,
    form tiếp nhận, Hệ thống đều hỏi). Nay hỏi "Huỷ các thay đổi?" (Không / Có); đóng tab trình duyệt cũng được nhắc.
  - Mục "Tải bệnh án" ở menu ⋯ của dòng chỉ mở trang chi tiết. Nay tải tệp ngay (cùng tệp với nút Tải ở trang chi tiết).
  - Test: Vitest 274, E2E 51 (mới: hỏi lại khi rời bệnh án sửa dở; tải bệnh án từ menu dòng).
- [x] R21. `[CC]` (05/12) Góc rà: **Lịch hẹn** (thẻ số lượng, lọc, đổi trạng thái, huỷ lịch, thu tiền trước; lịch nghỉ khi đặt lịch).
  - Thẻ "Danh sách lịch hẹn" so số kỳ này (đã lọc trạng thái / thanh toán / từ khoá) với "Kỳ trước" không lọc gì: chọn "Đã khám"
    thì so 3 lịch đã khám với 20 lịch mọi trạng thái. Nay kỳ trước đếm theo cùng bộ lọc.
  - Test: Vitest 274, E2E 52 (mới: "Kỳ trước" theo bộ lọc trạng thái).
- [x] R22. `[CC]` (05/12) Góc rà: **hộp thoại của lượt khám ngày khác hôm nay** (chi tiết lượt, huỷ lịch / huỷ lượt, thu tiền, hoàn tiền).
  - Hộp "Huỷ lượt khám" chỉ ghi giờ khám: huỷ lịch hẹn ngày mai từ Lịch hẹn / Lễ tân xem nhiều ngày không biết đúng lịch nào.
    Nay ghi cả ngày (như ngăn chi tiết lượt).
  - Test: Vitest 274, E2E 52 (bài đặt lịch ngày mai kiểm thêm hộp huỷ lịch có ngày).
- [x] R23. `[CC]` (05/12) Góc rà: **menu tài khoản** (Hồ sơ cá nhân, Đổi vai trò, Đăng xuất, dữ liệu dùng chung, khôi phục dữ liệu mẫu).
  - Đang khám / tiếp nhận / sửa bệnh án dở mà bấm "Đăng xuất", hoặc "Đổi vai trò" sang vai trò không vào được màn đó: màn đóng,
    mất hết thay đổi, không hỏi (chuyển menu thì đã hỏi). Nay hỏi "Huỷ các thay đổi?" trước. Chốt chặn rời màn
    (`setNavigationGuard`) nhận thêm việc sẽ làm khi đồng ý; thêm `runGuarded` cho thao tác rời màn không qua menu.
    Đổi sang vai trò vẫn vào được màn đang mở thì không hỏi (màn không đóng).
  - Hệ thống (Thông tin phòng khám, Tài khoản, Cài đặt chung) chỉ hỏi khi đổi mục bên trong; rời màn bằng menu ngang / đăng xuất
    lúc sửa dở vẫn mất. Nay cũng hỏi "Bỏ thay đổi chưa lưu?" (ghi "Rời màn này…"); đóng tab trình duyệt được nhắc.
  - Test: Vitest 275, E2E 53 (mới: hỏi lại khi đăng xuất / đổi vai trò lúc sửa dở bệnh án).
- [x] R24. `[CC]` (05/12) Góc rà: **các hộp / ngăn nhập liệu còn lại** (Thiết lập CLS: dịch vụ, mẫu kết quả, nhập tệp; Hồ sơ người bệnh).
  - "Cài đặt mẫu" kết quả CLS: đang soạn mẫu mà bấm mẫu khác, "Thêm mới", "Đóng" hay Esc là mất bài soạn, không hỏi. Nay hỏi
    "Huỷ các thay đổi?". Nút xoá mẫu xoá ngay không xác nhận; nay hỏi "Bạn có chắc muốn xoá?" như mọi chỗ xoá khác.
  - Test: Vitest 275, E2E 54 (mới: mẫu kết quả soạn dở / xoá mẫu).
- [x] R25. `[CC]` (05/12) Góc rà: **danh sách Lễ tân** (lọc nhanh / nâng cao, ẩn/hiện cột, sắp xếp, phân trang, bộ lọc khi mở lại).
  - Sắp xếp theo một cột rồi ẩn cột đó: danh sách vẫn xếp theo cột đã ẩn, không còn mũi tên nào giải thích thứ tự. Nay ẩn cột
    đang sắp xếp (hoặc "Mặc định" bỏ cột đó) thì bỏ luôn sắp xếp.
  - Bộ lọc nâng cao có số đếm trên nút; mở lại ứng dụng thì khoảng ngày về hôm nay: không thấy lỗi.
  - Test: Vitest 275, E2E 55 (mới: ẩn cột đang sắp xếp).
- [x] R26. `[CC]` (05/12) Góc rà: **kê đơn ở màn khám** (thêm thuốc trùng, áp đơn mẫu, cảnh báo dị ứng / tuổi / cân nặng, xoá toàn bộ).
  - Áp đơn mẫu mà thuốc đã có sẵn trong đơn: thuốc trùng bị bỏ qua nhưng thông báo vẫn "Đã áp dụng… 0 thuốc được thêm", không nói
    thuốc nào bị bỏ. Nay ghi rõ "Bỏ qua N thuốc đã có trong đơn: …"; không thêm được thuốc nào thì báo "thuốc đã có trong đơn".
  - Test: Vitest 275, E2E 56 (mới: áp cùng đơn mẫu hai lần).
- [x] R27. `[CC]` (05/12) Góc rà: **chỉ định CLS trong màn khám** (thêm / bỏ / gửi lại, khoá bỏ chỉ định đã thu tiền / đã làm / có kết quả,
  tab Kết quả, hoàn thành khi còn chờ kết quả). Thử trên trình duyệt với lượt có kết quả xét nghiệm + X-quang. Không thấy lỗi.
- [x] R28. `[CC]` (05/12) Góc rà: **Hệ thống — tiền công khám, nhật ký truy cập bệnh án** (giá công khám sửa ở Hệ thống áp vào form tiếp nhận
  qua danh mục dùng chung; nhật ký mới nhất trước, lọc theo ngày / hành động / ký số / trạng thái). Không thấy lỗi.
  ⇒ R27, R28 hai vòng liên tiếp không còn lỗi trong phạm vi: kết thúc giai đoạn R.
- **Rà nghiệp vụ (05/12, theo lời dặn mới của người dùng):** phòng khám Nhi tư nhân nhỏ, đối chiếu quy định Việt Nam; chỉ phần lộ ra khi làm sai.
- [x] R29. `[CC]` (05/12) Nghiệp vụ **kê đơn (TT 26/2025/TT-BYT Điều 6) và phiếu thu**. Đối chiếu: đơn in đã có CCCD (nếu có), nơi cư trú, trẻ
  dưới 72 tháng ghi tháng tuổi + cân nặng + người đưa trẻ, tên chung + hàm lượng, số lượng < 10 có số 0, đường dùng / liều / số ngày, tối đa 30 ngày.
  - Kê thuốc rồi mà chưa có chẩn đoán vẫn "Vẫn hoàn thành" được ⇒ đơn đã chốt không có chẩn đoán. Nay có thuốc trong đơn thì phải nhập chẩn đoán
    mới hoàn thành; lượt không kê đơn (chỉ CLS / tư vấn) vẫn được hỏi lại như cũ.
  - Đơn in ghi lặp "Paracetamol 250mg (Paracetamol)". Nay chỉ ghi hoạt chất trong ngoặc khi tên chưa nói lên hoạt chất (khoản 5).
  - Phiếu bán hàng chỉ có "Ngày in" (in lại phiếu cũ thành ngày hôm nay). Nay ghi "Thời gian thu" của phiếu và số tiền bằng chữ.
  - Test: Vitest 278, E2E 57 (mới: kê thuốc chưa có chẩn đoán không hoàn thành được).
- [x] R30. `[CC]` (05/12) Nghiệp vụ **tiếp đón → khám → CLS**. Rà: 5 trạng thái và bước chuyển (STATUS_FLOW), tiếp nhận đúng ngày hẹn,
  huỷ lượt (chưa ghi nội dung lâm sàng), gửi chỉ định khi tiếp nhận / hoàn thành, nhắc chỉ định còn chờ kết quả, khám lại trên lượt đã xong.
  - Phiếu chỉ định in ra vẫn liệt kê dịch vụ đã huỷ / NB không đến (nơi thực hiện có thể làm nhầm). Nay chỉ in dịch vụ còn làm;
    nút "In phiếu chỉ định" tắt khi mọi chỉ định đã huỷ.
  - Chỉ định CLS trước khi có chẩn đoán: phiếu in "Chẩn đoán: —". Nay in thêm lý do khám để nơi thực hiện có bối cảnh.
  - Test: Vitest 280.
- [x] R31. `[CC]` (05/12) Nghiệp vụ **thu tiền, hoàn tiền, báo cáo**. Rà: thu theo dòng (không thu trùng, trừ tạm thu trước), giảm giá dòng /
  tổng, huỷ lượt hoàn theo dòng (giữ tiền CLS đã làm), hoàn sau khi huỷ, mã phiếu thu theo ngày, doanh thu theo ngày thu thực tế
  (gốc − giảm − hoàn), phiếu bị hoàn ở báo cáo Hoá đơn, không xoá hồ sơ đã có chứng từ.
  - Chi tiết báo cáo Doanh thu ghi phiếu hoàn chỉ là "Hoàn tiền", không biết hoàn tiền mặt hay chuyển khoản (thu ngân cần để đối
    soát quỹ cuối ngày). Nay ghi "Hoàn tiền (Tiền mặt)"…
  - Test: E2E "Huỷ lượt — hoàn tiền theo dòng" kiểm thêm dòng hoàn trong báo cáo.
- [x] R32. `[CC]` (05/12) Nghiệp vụ **bệnh án ngoại trú** (mẫu bệnh án ngoại trú, TT 32/2023/TT-BYT — phần dùng ở phòng khám). Rà: lấy sẵn
  dữ liệu khám (lý do, tiền sử dị ứng, sinh hiệu, CLS có kết quả, chẩn đoán, thuốc, lời dặn, tái khám), mã lưu trữ, nhật ký truy cập.
  - Bản in ghi cố định "Sở Y tế TP. HCM": phòng khám đổi tỉnh / thành ở Thông tin phòng khám thì bệnh án ghi sai Sở Y tế. Nay theo tỉnh / thành.
  - Lượt còn đang khám vẫn bật được "Ký số" / "Đóng bệnh án" ⇒ bệnh án khoá vĩnh viễn trong khi chẩn đoán, đơn thuốc còn đổi.
    Nay chỉ đóng / ký số sau khi bác sĩ bấm Hoàn thành khám; vẫn lưu nháp được.
  - Test: Vitest 281, E2E 58.
- [x] R33. `[CC]` (05/12) Rà phiếu kết quả CLS (khớp ảnh 054), hẹn tái khám (không chọn được ngày trước ngày khám, in trên đơn / bệnh án),
  số liệu Tổng quan (cùng nguồn với báo cáo Doanh thu): không thấy lỗi.
- [x] R34. `[CC]` (05/12) Rà dữ liệu hành chính người bệnh: CCCD 12 số, mã thẻ BHYT 15 ký tự, SĐT 10 số, bé dưới 16 tuổi phải có người thân,
  tìm hồ sơ trùng (cùng tên + cùng ngày sinh / SĐT của bé hoặc người thân): không thấy lỗi.
  ⇒ R33, R34 hai vòng liên tiếp không thấy lỗi: kết thúc đợt rà nghiệp vụ.
- [x] R35. `[CC]` (05/12) **Khảo sát phần mềm phòng khám nhỏ đang bán ở Việt Nam** (theo lời dặn: không chỉ nhìn quy định). Đọc trang giới
  thiệu / mô tả công khai của Open24, POS365, Faceworks, Sapo, DHG eClinic, Web Phòng Khám và bài so sánh của Nanosoft (Nano Clinic, Medisoft,
  TCSOFT, VietClinic). Chỉ lấy ý nghiệp vụ, không chép tên / giao diện / câu chữ. App đã có: số thứ tự, đơn mẫu, sao chép đơn cũ, in phiếu
  chỉ định, ngày tái khám trên đơn, lọc doanh thu theo hình thức, dịch vụ chưa thu, hoá đơn điện tử (mô phỏng).
  - Các phần mềm đều cho tra hồ sơ cũ bằng SĐT. App chỉ so SĐT của bé; ở phòng khám nhi bố mẹ thường đọc số của mình ⇒ không ra hồ sơ cũ,
    dễ tạo hồ sơ trùng. Nay mọi ô tìm người bệnh (Thêm bệnh cũ, form Tiếp nhận, Lễ tân, Khám bệnh, CLS, Lịch hẹn, Người bệnh, Bệnh án) so cả
    SĐT người thân; gợi ý ghi "SĐT người thân …" khi khớp bằng số đó.
  - Test: Vitest 283, E2E 59 (mới: tìm bệnh cũ bằng SĐT của bố / mẹ).
- [x] R36. `[CC]` (05/12) So báo cáo với các phần mềm trên thị trường (doanh thu theo thời gian / hình thức, bệnh nhân mới và tái khám, theo bác sĩ,
  dịch vụ chưa thu): đã có đủ trong phạm vi, không thấy lỗi.
- [x] R37. `[CC]` (05/12) So đặt lịch / hồ sơ trùng (tránh trùng giờ bác sĩ, ngày nghỉ, cảnh báo hồ sơ trùng theo tên + ngày sinh / SĐT của bé
  hoặc người thân): không thấy lỗi. ⇒ R36, R37 hai vòng sạch: kết thúc đợt khảo sát.
  Ý ngoài phạm vi (chưa làm, để người dùng chọn): nhắc tái khám qua SMS / Zalo, in giấy hẹn, phiếu chi có số riêng cho hoàn tiền, phiếu tạm ứng,
  gói khám / liệu trình, màn hình gọi số, check-in bằng mã QR, hoa hồng bác sĩ, kho thuốc (đã loại Nhà thuốc).
- [x] 05/12 `[CC]` phiên chính: người dùng xem danh sách ý ngoài phạm vi ở trên và **không làm thêm** (nhắc tái khám qua SMS/Zalo: "Không cần").
- [x] 05/12 `[CC]` phiên chính: `src/api/client.ts` bỏ tự đọc `VITE_CLINIC_API_KEY` (mã truy cập không bao giờ bị đóng gói vào giao diện), test giữ hành vi; tài liệu bỏ hướng dẫn đặt biến này (`c25838c`).
- [x] 05/12 `[CC]` phiên chính: **chữ bị cắt** (người dùng báo ở tab Hồ sơ). Nhãn nổi của ô lọc nhô 7px trên viền, khung `overflow-hidden` chỉ chừa 4px ⇒ thêm `pt-1.5` cho hàng lọc ở Bệnh án điện tử, Người bệnh, CĐHA, Xét nghiệm; hàng lọc Báo cáo `pt-1.5` → `pt-2`. Ô ngày 150 → 160px (Bệnh án, Lịch hẹn, Hệ thống › Truy cập bệnh án). Cột huyết áp ở Khám bệnh 1.7fr → 2fr. Chữ gợi ý ngắn lại: ô chẩn đoán, Số thẻ BHYT và 4 ô phim/ảnh trong bệnh án, ô tìm Hoá đơn phòng khám. Quét tự động mọi màn + mục con ở 1280/1440/1920/2560: không còn chữ bị cắt.
- [x] 05/12 `[CC]` phiên chính: **mỗi tab một bộ dữ liệu demo** (người dùng chốt: để vào portfolio, người xem nào cũng thấy dữ liệu mẫu đầy đủ, không thấy thao tác cũ; vào thẳng app với Quản trị viên, đổi vai trò ở menu tài khoản). Dữ liệu demo + vai trò lưu `sessionStorage` thay `localStorage` (`src/store/demoStorage.ts`): tải lại giữ thao tác, tab mới / mở lại link = mẫu mới; mở app dọn khoá demo cũ trong `localStorage` (giữ `clinic-his:data-source`). Bỏ đồng bộ dữ liệu giữa các tab (`adoptSavedState`) vì mỗi tab giờ là một phiên riêng. E2E mới: tải lại giữ, tab mới là mẫu mới + Quản trị viên, không đụng tab cũ, dọn khoá cũ (đã thử: lưu `localStorage` như cũ thì test đỏ).
- [x] 05/12 `[CC]` phiên chính: **dữ liệu mẫu đầy đủ cho mọi màn** (người dùng: "mục nào cũng phải có dữ liệu, như thật, ngày nào vào cũng có;
  mục nào chưa có thì tạo"). Phần làm giàu ở `src/store/seedRich.ts`, chạy sau khi sinh lượt khám, bộ sinh số riêng theo từng bản ghi ⇒
  mã / trạng thái / người bệnh của 10 ngày gần đây giữ nguyên (E2E dựa vào):
  - Khám: triệu chứng thực thể theo chẩn đoán, lời khai lúc tiếp nhận cho mọi lượt, huyết áp từ 3 tuổi, yếu tố nguy cơ, ghi chú, ghi chú gửi lab;
    đơn thuốc theo chẩn đoán cho bệnh chưa có đơn mẫu (hen, mề đay, viêm da, viêm tai, táo bón, thiếu máu, suy dinh dưỡng, sốt xuất huyết — không
    NSAID, cúm…), giữ luật hàm lượng paracetamol theo tuổi và dị ứng thuốc. Thêm chẩn đoán mẫu cúm A (J10.1), sốt xuất huyết (A97.0; trước 05/12 ghi A90).
  - Lượt đang khám hôm nay đã điền sẵn: một lượt sắp xong (chẩn đoán + đơn), một lượt còn chờ kết quả CLS; lượt chờ khám số lớn nhất là
    "khám lại" (đã có kết quả CLS, chưa chẩn đoán); lượt chờ khám khác đã đo sinh hiệu; lượt chờ khám đầu tiên vẫn trống (E2E khám từ đầu).
  - CLS: danh mục lab nội bộ thêm 15 dịch vụ (Dengue, RSV, Adeno, Strep A, soi phân, điện giải, glucose, men gan, ferritin, vitamin D, nhóm máu,
    siêu âm phổi / hạch cổ, X-quang xoang / bụng), phòng thực hiện thật; chỉ định theo chẩn đoán, kết quả có giá trị bất thường hợp bệnh
    (↑/↓), phiếu kết quả dạng ảnh + bảng chỉ số trong phần mô tả để in; CĐHA có ảnh minh hoạ tự vẽ (`public/demo/cls/*.svg`); ~14% gửi lab vệ tinh;
    lượt chỉ làm CLS do nơi khác chỉ định (Báo cáo CLS › "Nhận từ ngoài" có số liệu). Đã làm CLS trong ngày thì đã thu tiền.
  - Liên thông đơn thuốc, thời điểm gửi đơn, hoá đơn điện tử cho ~20% phiếu thu (cá nhân / công ty), bệnh án đã lưu (ký số / chờ ký / chưa ký),
    nhật ký truy cập bệnh án, lịch sử tải báo cáo, 6 mẫu kết quả CLS, 10 nhân viên (1 bị khoá), cơ cấu tổ chức đủ 5 nhóm, lịch nghỉ (Tết
    Dương lịch, một buổi hội thảo), lịch khám linh hoạt sáng Chủ nhật, 5 combo lab nội bộ, lịch hẹn 2 tuần tới (đặt và trả trước từ hôm nay trở về),
    hồ sơ có số định danh 12 số, nhóm máu, email `@example.com`, ghi chú.
  - Dựng 5 mục trước đây là trang chờ (người dùng bảo "mục nào chưa có thì tạo"): Báo cáo › **Đối soát thanh toán** (theo ngày × hình thức,
    tiền mặt kết ca / không dùng tiền mặt khớp sao kê ngày hôm sau — mô phỏng), **Báo cáo khám mới** (theo nguồn, dịch vụ, danh sách);
    Hệ thống › **Hoá đơn điện tử** (nhà cung cấp, MST, mẫu số, ký hiệu theo TT 78/2021, thuế suất KCT cho khám chữa bệnh, cách phát hành —
    mô phỏng, không lưu mật khẩu); CLS › Thiết lập › **Phân loại** (đếm dịch vụ, khoảng giá, lượt chỉ định 30 ngày), **Combo** (thêm / sửa / xoá).
  - Dung lượng dữ liệu mẫu ~2,7 triệu ký tự (sessionStorage mỗi tab ~5 triệu).
- [x] 05/12 `[CC]` phiên chính: **việc nốt sau dữ liệu mẫu** — hôm nay có 5 lượt CĐHA (lượt đã khám 2 ngày gần nhất chưa có CĐHA thì thêm
  một chỉ định theo chẩn đoán: X-quang ngực cho viêm phế quản / phổi / hen, siêu âm bụng cho tiêu chảy / sốt…); người bệnh mới không dùng
  công khám "Tái khám" (s3 → s1 trong `seed.ts`, hai công khám cùng bác sĩ nên chuỗi số ngẫu nhiên không đổi); thông tin phòng khám mẫu
  (`seedClinicProfile`, logo `public/demo/logo-phong-kham.svg`); chụp lại 3 ảnh README (`docs/images/`), README cập nhật phạm vi (hết trang chờ).
  - Chế độ dữ liệu dùng chung: `server/seed.ts` dùng `createSeedState` nên nạp lại là có đủ dữ liệu giàu; nhưng Supabase **còn dữ liệu nạp
    25/11** vì cron làm mới mỗi đêm (`/api/admin/reset-demo`) cần biến `CRON_SECRET` mà người dùng chưa đặt. Muốn làm mới: người dùng đặt
    `CRON_SECRET` trên Vercel, hoặc tự nạp lại (ALLOW_SEED=yes → deploy lại → `POST /api/admin/seed` → ALLOW_SEED=no).
- [x] 05/12 `[CC]` phiên chính: **ô Dị ứng ở form Tiếp nhận** (người dùng chốt có, dù ảnh 011–012 không có ô này; trước đây là việc chờ quyết
  từ 28/11). Ô nằm dòng cuối khung "Thông tin", dưới địa chỉ; có nội dung thì chữ cam đậm. Nạp hồ sơ cũ (đường tìm nhanh ở ô Họ tên) thì điền
  sẵn và thông báo ghi thêm "Dị ứng: …". Lưu thì ghi vào hồ sơ (`patient.allergies`); nhận bệnh cũ chỉ ghi khi lễ tân sửa ô này (nhóm "dị ứng"
  trong `features/reception/intakePatch.ts`). Bác sĩ thấy ở màn khám như trước (điền dị ứng từ hồ sơ, kê thuốc trùng thì cảnh báo). Không đổi
  `STATE_VERSION`.
- [x] 05/12 `[CC]` phiên chính: **dữ liệu mẫu bớt dị ứng**: hồ sơ có dị ứng từ 52% xuống ~15% (32/221) — lọc theo mã hồ sơ sau khi đã bốc, không
  gọi thêm bộ sinh số ⇒ mã / trạng thái lượt khám không đổi. "Bụi nhà" đổi thành "Ibuprofen" (dị ứng cần ghi là thuốc / thức ăn). Lượt khám có
  ghi chú "Dị ứng X" mà bé không còn dị ứng thì đổi sang ghi chú khác chọn theo mã hồ sơ + ngày (phần lớn để trống).
- [x] 05/12 `[CC]` phiên chính: **danh mục ICD-10 đối chiếu nguồn chính thức** (`src/store/icd10.ts`): so từng mã với trang tra cứu icd10.kcb.vn
  của Cục Quản lý Khám, chữa bệnh (bộ mã kèm Thông tư 06/2026/TT-BYT, ban hành 02/4/2026, hiệu lực 01/7/2026). 53/60 tên sửa đúng từng chữ
  ("không đặc hiệu" → "không xác định", "amydan", "thủy"…). A09 là mã nhóm ⇒ dùng A09.0. A90 không còn trong danh mục ⇒ A97.0 "Bệnh sốt xuất
  huyết Dengue không có dấu hiệu cảnh báo". Thêm `ICD_SEARCH_ALIASES`: ô tìm chẩn đoán vẫn gõ được tên quen (tay chân miệng, tiêu chảy, croup,
  chốc lở, mề đay, biếng ăn…) nhưng không hiển thị, không lưu. Dữ liệu mẫu (`seed.ts`, `seedRich.ts`) đổi theo mã mới; bộ dữ liệu cũ trong tab
  đang mở giữ mã cũ, mở tab mới là có mã mới.
- [x] 05/12 `[CC]` phiên chính: **Domperidon đối chiếu nguồn** (`src/store/drugCatalog.ts`): ngưỡng 12 tuổi / 35 kg giữ nguyên, theo MHRA (Anh) và
  ANSM (Pháp) 2019; EMA 2014 là cảnh báo tim mạch nên ghi cũ "EMA 2014, MHRA 2019" chưa đúng. Ở Việt Nam có CV 9234/QLD-ĐK ngày 25/5/2015 của
  Cục Quản lý Dược, vẫn cho liều trẻ em (hỗn dịch 0,25 mg/kg/lần, tối đa 3 lần / 0,75 mg/kg mỗi ngày, không quá 7 ngày) ⇒ app chỉ nhắc, không
  chặn. Câu nhắc mới: "Không khuyến cáo cho trẻ dưới 12 tuổi hoặc dưới 35 kg (MHRA, ANSM 2019); nếu kê: hỗn dịch tối đa 0,25 mg/kg/lần,
  3 lần/ngày, không quá 7 ngày".
- [x] 05/12 `[CC]` phiên chính: **dọn dẹp** (người dùng bảo "làm hết"): xoá worktree `clinic-auto/` và nhánh `auto/hoan-thien`, xoá nhánh
  `review/2026-11-22`, `upgrade/2026-11-22` (đều đã gộp, xoá bằng `git branch -d`); `.claude/launch.json` gốc bỏ cấu hình `clinic-auto`,
  `evon-wireframe` (còn `clinic-dev`); xoá `docs/images/le-tan-toi.webp`. Nhánh ở máy còn `main` (`46dd330`) và `ui/2026-11`.
- [x] 05/12 `[CC]` phiên chính: **E2E mới**: `e2e/workflow.spec.ts` bài "ô Dị ứng ở form tiếp nhận" (bệnh mới ghi vào hồ sơ; nhận bệnh cũ điền
  sẵn, sửa thì chỉ ghi dị ứng); `e2e/demo-data.spec.ts` thêm 4 bài cho các mục dựng 05/12: Đối soát thanh toán (bảng ngày × hình thức, dòng
  Tổng cộng khớp), Báo cáo khám mới (đổi kỳ / lọc nguồn thì số đổi theo), Hoá đơn điện tử (sửa rồi Lưu, tải lại vẫn giữ), Thiết lập CLS
  Phân loại / Combo (thêm, sửa tên, xoá). Vitest thêm test dị ứng ở `intakePatch.test.ts`, danh mục ICD và câu nhắc Domperidon ở
  `pediatricRules.test.ts`. Số test: 288 Vitest, 67 Playwright.
