# ClinicHIS — Quản lý phòng khám Nhi Khoa

[![CI](https://github.com/ico-231/clinichis/actions/workflows/ci.yml/badge.svg?branch=ui/2026-11)](https://github.com/ico-231/clinichis/actions/workflows/ci.yml)

Phần mềm quản lý phòng khám ngoại trú, dựng cho portfolio. Có đủ một ngày làm việc của phòng khám:
tiếp nhận, khám, chỉ định cận lâm sàng, kê đơn, thu tiền, bệnh án điện tử và báo cáo. Giao diện tiếng Việt,
thương hiệu riêng ClinicHIS / Phòng khám Nhi Khoa. Nghiệp vụ dựng cho phòng khám nhỏ và vừa ở Việt Nam, đơn thuốc in
theo Thông tư 26/2025/TT-BYT (xem [Nghiệp vụ](#nghiệp-vụ)).

**Bản chạy thật:** <https://clinichis-ico18.vercel.app>. Mở là dùng được ngay, không cần đăng nhập.

> Đây là bản demo, đừng nhập dữ liệu y tế hay thông tin cá nhân thật. Ô mật khẩu chỉ để minh hoạ, không lưu lại.
> Thanh toán, hoá đơn điện tử, gửi đơn thuốc và liên thông Hệ thống đơn thuốc quốc gia đều là mô phỏng.

![Lễ tân: danh sách lượt khám trong ngày](docs/images/le-tan.webp)

| Tổng quan | Màn khám |
| --- | --- |
| ![Tổng quan: doanh thu, lượt khám, tỉ lệ khách mới/cũ](docs/images/tong-quan.webp) | ![Màn khám: hàng chờ, lịch sử bệnh, sinh hiệu, hỏi bệnh](docs/images/man-kham.webp) |

## Có gì trong dự án

- Ứng dụng web (bản 1.0): 13 mục trên menu, khoảng 24 màn. Chạy hoàn toàn trên trình duyệt; **mỗi tab một bộ dữ liệu demo**
  (`sessionStorage`: tải lại trang vẫn giữ thao tác, mở tab mới là dữ liệu mẫu mới, người xem này không đụng được dữ liệu người xem khác).
  Mỗi tab mới tự tạo dữ liệu mẫu theo đúng ngày hôm đó (67 ngày trước tới 2 tuần sau, ~220 hồ sơ, chẩn đoán và đơn theo lý do khám, tuổi;
  lượt đang khám đã điền sẵn, xét nghiệm / X-quang / siêu âm có kết quả hợp bệnh kèm ảnh minh hoạ, hoá đơn, bệnh án, nhân viên, combo…).
  Có chế độ **dữ liệu dùng chung**: nhập mã truy cập ở menu tài khoản thì app đọc / ghi dữ liệu trên Supabase qua API.
- Đăng nhập bản demo bằng cách chọn vai trò (Quản trị viên, Lễ tân, Bác sĩ, Thu ngân, Kỹ thuật viên CLS), không mật khẩu;
  mỗi vai trò thấy các màn của mình. Chỉ giới hạn màn hình, không phải bảo mật.
- API (backend): 18 đường dẫn REST cho người bệnh, lượt khám, khám bệnh, cận lâm sàng, thu tiền, danh mục,
  cài đặt và báo cáo. Chạy trên Vercel Functions, dữ liệu nằm ở Supabase (Postgres). Mọi quy tắc nghiệp vụ được
  kiểm ở máy chủ: không nhảy cóc trạng thái, không xoá hồ sơ đã khám, số thứ tự và số phiếu không trùng khi
  nhiều quầy thao tác cùng lúc. App 1.0 gọi API ở chế độ dữ liệu dùng chung (`/api/sync`).
- Dữ liệu demo trên máy chủ: có sẵn từ 7 ngày trước tới 60 ngày sau. Ngày nào cũng như một ngày đang làm việc
  (18 lượt khám, đủ các trạng thái).

## Kiến trúc

```mermaid
flowchart LR
  B["Trình duyệt<br/>React 19 · app 1.0<br/>sessionStorage (mỗi tab)"]
  subgraph Vercel["Vercel (Singapore)"]
    S["Web tĩnh (Vite build)"]
    R["api/router.ts<br/>một hàm cho mọi /api/*"]
    C["Lịch chạy mỗi ngày<br/>/api/health"]
  end
  DB[("Supabase Postgres<br/>bảng + hàm SQL, RLS bật")]
  B -->|tải trang| S
  B -. "dữ liệu dùng chung (nhập mã)" .-> R
  R -->|REST, khoá service| DB
  C --> R
```

- Frontend: React 19, TypeScript, Vite, Tailwind CSS 4, lucide-react. Không dùng thư viện UI, biểu đồ hay router:
  thành phần giao diện tự viết trong `src/components/ui`, biểu đồ là SVG tự vẽ. State nằm trong một store React Context
  + `useReducer` (`src/store/`). Màn Lễ tân tải sẵn, các màn khác tải khi cần (`React.lazy`).
- Giao diện: nền ấm, xanh ngọc làm màu chính, cam san hô làm điểm nhấn, font Be Vietnam Pro. Mọi màu đi qua token
  trong `src/index.css` (`bg-surface`, `text-ink-3`, `bg-brand`…), component không viết mã màu. Có chế độ tối, nhưng
  phần hoàn thiện tập trung vào giao diện sáng trên máy tính. Menu ngang trên cùng, màn hẹp hơn 1024px chuyển thành ngăn kéo.
- Backend: handler chuẩn Web `Request`/`Response` trong `server/routes/`. Gói Hobby của Vercel giới hạn 12 hàm nên
  mọi đường dẫn đi qua một hàm duy nhất (`api/router.ts`). Nghiệp vụ dùng chung với frontend (`src/store/`) nên
  hai bên không lệch nhau. Gọi Supabase bằng `fetch` tới PostgREST, không cần thư viện. Việc cần chạy trọn trong một
  giao dịch (cấp mã bệnh nhân, tăng bộ đếm, thay danh mục) viết thành hàm SQL.
- Bảo vệ API: khoá dùng chung `x-clinic-key` cho bản demo (không thay được đăng nhập), giới hạn lượt gọi theo IP,
  kiểm dữ liệu vào và trả lỗi rõ ràng (400/401/404/409/422/429). Ngày tháng tính theo giờ Việt Nam dù máy chủ chạy UTC.
- Chi tiết: [docs/BACKEND.md](docs/BACKEND.md) (danh sách API), [docs/DEPLOY.md](docs/DEPLOY.md) (triển khai, biến môi trường).

## Chạy trên máy

Cần Node 20.19+ (đã thử với Node 22 và 24). Dự án dùng pnpm; máy chưa cài pnpm thì gọi qua `npx`:

```bash
npx -y pnpm@10.34.3 install
npx -y pnpm@10.34.3 dev
```

| Lệnh | Việc |
| --- | --- |
| `pnpm dev` | Chạy app ở chế độ phát triển |
| `pnpm build` | Build production vào `dist/` |
| `pnpm test` | Chạy toàn bộ test (Vitest) |
| `pnpm e2e` | Bấm thử trên trình duyệt (Playwright, dùng Google Chrome đã cài trên máy; tự build và chạy ở cổng 4174) |
| `pnpm exec tsc -b --noEmit` | Kiểm tra kiểu cho cả frontend lẫn máy chủ |

App chạy được ngay, không cần backend. Muốn chạy cả API thì xem [docs/DEPLOY.md](docs/DEPLOY.md) và [env.example](env.example).
Đặt `CLINIC_DATA=memory` để API dùng dữ liệu trong bộ nhớ, khỏi cần Supabase.

Muốn đặt lại dữ liệu mẫu của app thì mở tab mới (hoặc menu tài khoản → "Khôi phục dữ liệu mẫu").

## Tính năng theo màn hình

| Màn | Nội dung chính |
| --- | --- |
| **Tổng quan** | Thẻ doanh thu, biểu đồ lượt khám theo ngày, tỉ lệ người bệnh mới/cũ, thông báo, checklist kích hoạt |
| **Lễ tân** | Danh sách lượt khám theo ngày; lọc theo trạng thái, thanh toán và lọc nâng cao; tiếp nhận bệnh cũ (tìm nhanh) và bệnh mới, tự giao bác sĩ và phòng; chỉ định CLS; thu tiền; in phiếu tiếp nhận; đổi trạng thái ngay trên dòng |
| **Khám bệnh** | Hàng chờ và lịch sử bệnh; sinh hiệu, BMI; hỏi bệnh; chỉ định CLS và xem kết quả; chẩn đoán ICD-10; kê đơn (đơn mẫu có hộp quản lý đổi tên/xoá, tự tính số lượng); hẹn tái khám; ghi chú; thu tiền; in đơn thuốc, phiếu chỉ định |
| **Cận lâm sàng** | Chẩn đoán hình ảnh (soạn mô tả và kết luận, chụp webcam, tải ảnh, mẫu kết quả); Xét nghiệm (tải tệp PDF hoặc ảnh); báo cáo doanh thu CLS (nội bộ, nhận từ ngoài, gửi ra ngoài); thiết lập danh mục dịch vụ, phân loại, combo và mẫu kết quả |
| **Người bệnh** | Danh sách; thêm, sửa, xoá; hồ sơ kèm lịch sử khám và ghi chú; ngăn chi tiết lượt khám 4 tab (thông tin lượt, toa thuốc có nút liên thông, cận lâm sàng, phiếu thu) |
| **Bệnh án điện tử** | Danh sách; bệnh án, phiếu điều trị, tổng kết; ký; bản in bệnh án ngoại trú; nhật ký truy cập |
| **Lịch hẹn, Lịch làm việc** | Lịch cố định, nghỉ và linh hoạt, xem theo tuần hoặc tháng |
| **Báo cáo** | Tổng quan, doanh thu bán hàng, chẩn đoán ICD, dịch vụ chưa thu, đối soát thanh toán, hoá đơn, khám mới, khám bệnh, sổ khám bệnh, lịch sử tải về; xuất CSV |
| **Hệ thống** | Thông tin phòng khám, tài khoản, giao diện sáng/tối/theo hệ thống, hoá đơn điện tử (mô phỏng), cài đặt chung (tiền tố mã, lab mặc định, mã liên thông đơn thuốc), cơ cấu tổ chức, tiền công khám, nhân viên, nhật ký bệnh án |

Mọi thao tác đều làm bằng nút, không cần nhớ phím tắt.

## Nghiệp vụ

Phần nối ra ngoài phòng khám (Bộ Y tế, hoá đơn điện tử, tin nhắn) chỉ mô phỏng. Tiền, trạng thái lượt khám và số liệu
báo cáo trong app thì tính thật.

### Tiếp nhận

- Form tiếp nhận kiểm CCCD, mã BHYT và email giống ngăn Người bệnh. Bé dưới 16 tuổi phải có người thân.
- Bé đã có lượt chưa khám trong ngày thì app hỏi lại trước khi tạo lượt thứ hai.
- Ngày khám không được trước hôm nay. Giờ khám rơi vào lịch nghỉ thì app nhắc.
- Đặt lịch cho ngày sau ngay tại quầy thì lượt đó là lịch đặt trước và hiện trong Lịch hẹn.
- Lượt mới tự vào bác sĩ hợp công khám: khám hô hấp, dinh dưỡng, tư vấn tiêm chủng có bác sĩ riêng, công khám khác chia
  cho các bác sĩ Nhi tổng quát. Trong nhóm đó, ai đang có ít lượt chưa khám xong nhất trong ngày thì nhận.
- Chỉ định cận lâm sàng nhập ở quầy tới ngay phòng xét nghiệm, chẩn đoán hình ảnh.
- Địa chỉ theo đơn vị hành chính sau 01/7/2025 (34 tỉnh/thành, bỏ cấp huyện). Người nhà chỉ nhớ địa chỉ cũ thì gạt sang
  "Địa chỉ cũ": app tự gắn phường/xã mới, phường cũ bị chia thì cho chọn, hồ sơ lưu cả hai. Bản demo chỉ có danh mục
  phường/xã của vài tỉnh.
- Form có ô Dị ứng (thuốc, thức ăn). Nạp hồ sơ cũ thì ô tự điền và thông báo nhắc luôn dị ứng. Lưu thì ghi vào hồ sơ,
  bác sĩ thấy ở màn khám.

### Khám và kê đơn

- Lượt khám có 5 trạng thái: Đã đăng ký khám, Chờ khám, Đang khám, Đã khám, Đã huỷ. Store chặn chuyển trạng thái sai
  và thu tiền trùng. Màn Khám bệnh chỉ khám lượt của hôm nay.
- Đơn thuốc in đủ mục theo Thông tư 26/2025/TT-BYT: số định danh hoặc CCCD; số tháng tuổi và họ tên bố, mẹ hoặc người
  giám hộ cho bé dưới 72 tháng; đường dùng và số lần dùng trong ngày; số lượng viết "06 Gói"; hạn lĩnh thuốc 05 ngày.
- Kê đơn thiếu chẩn đoán, bé dưới 72 tháng thiếu cân nặng hay thiếu người thân, hoặc kê quá 30 ngày thì app nhắc.
  Thuốc trùng với dị ứng ghi trong hồ sơ thì app cảnh báo. Kê Domperidon cho bé dưới 12 tuổi / dưới 35 kg thì app nhắc
  liều tối đa (khuyến cáo châu Âu 2019 không dùng cho nhóm này, nhưng công văn của Cục Quản lý Dược vẫn có liều trẻ em).
- Chẩn đoán theo danh mục ICD-10 kèm Thông tư 06/2026/TT-BYT, tên ghi đúng từng chữ. Ô tìm vẫn gõ được tên quen như
  "tay chân miệng", "mề đay".
- Liên thông Hệ thống đơn thuốc quốc gia (mô phỏng) cấp mã đơn 14 ký tự và in mã lên đơn. Sửa đơn sau khi đã liên
  thông thì app báo và đổi nút thành "Liên thông lại".

### Thu tiền và huỷ lượt

- Đã thu công khám thì khoá ô Công khám. Tổng tiền 0đ thì không sinh phiếu thu.
- Lượt đang khám mà đã có chẩn đoán, đơn thuốc hoặc chỉ định CLS thì không huỷ được. Chỉ định đã có kết quả cũng không huỷ được.
- Huỷ lượt thì hoàn tiền theo từng dòng, mặc định chọn các dòng chưa làm. Lượt đã huỷ mà còn giữ tiền thì vẫn hoàn thêm được sau.
- Doanh thu, Hoá đơn và phiếu thu phân biệt hoàn hết với hoàn một phần. Doanh thu tách công khám và CLS, kể cả khi có tạm thu.
- Ảnh và tệp kết quả CLS dùng chung hạn mức 2,5 MB, vượt thì chặn ngay lúc thêm.

## Chất lượng

- Kiểm thử: 288 test Vitest (app và API). Có luồng nghiệp vụ đầu-cuối chạy trên store thật (tiếp nhận →
  khám → chỉ định CLS → thu tiền → huỷ, hoàn tiền), và test cho từng API: kiểm dữ liệu, chuyển trạng thái, thu tiền,
  phân trang Supabase, giờ VN, đồng bộ dữ liệu chung. Thêm 67 test Playwright bấm thử trên Chrome thật ([e2e/](e2e)): mở đủ 13 màn không lỗi,
  tiếp nhận (kiểm CCCD, mã BHYT, người thân, lượt trùng trong ngày, địa chỉ cũ, ô dị ứng), khám → chẩn đoán ICD → kê thuốc → hoàn thành, thu tiền
  và giảm giá, huỷ lượt rồi hoàn tiền sau, chỉ định xét nghiệm từ quầy, liên thông đơn thuốc, đơn mẫu, in bệnh án, dùng
  menu và hộp thoại bằng bàn phím, đổi vai trò (mỗi vai trò chỉ thấy nút dẫn tới màn của mình), dữ liệu dùng chung (sai mã, ghi hỏng, lưu lại), dữ liệu mẫu đủ ở mọi mục,
  đối soát thanh toán, báo cáo khám mới, hoá đơn điện tử, phân loại / combo CLS.
- Tự kiểm tra trên GitHub: mỗi lần push, CI chạy kiểm tra kiểu, test, build và test trình duyệt ([.github/workflows/ci.yml](.github/workflows/ci.yml)).
- An toàn dữ liệu: không xoá được hồ sơ đã có bệnh án hoặc phiếu thu; chỉ định đã thu tiền hay đã làm thì không xoá được;
  bệnh án đã ký bị khoá; cảnh báo trùng hồ sơ khi tạo người bệnh mới; lỗi ở một màn không làm trắng cả ứng dụng.
- Truy cập: hộp thoại giữ focus bàn phím và trả focus khi đóng; ô nhập có nhãn cho trình đọc màn hình; lỗi nhập liệu
  được đọc lên; có link "Bỏ qua menu"; tôn trọng chế độ giảm chuyển động; tương phản màu chữ đạt WCAG AA trên giao diện sáng.
- Nhiều cỡ màn hình: tối ưu cho máy tính từ 1280px, dùng tốt từ 1024px; điện thoại vẫn dùng được (menu và hàng chờ
  khám thành ngăn kéo, bảng cuộn ngang và ghim cột Trạng thái, Mã KB).
- Bảo mật: CSV xuất ra chống chèn công thức Excel; nội dung định dạng (kết quả CĐHA) được làm sạch trước khi hiển thị;
  khoá Supabase chỉ nằm ở máy chủ; bảng dữ liệu bật RLS và hàm SQL không mở cho khách.

## Phạm vi

- Có ảnh tham chiếu thì làm theo ảnh. Năm mục không có ảnh (Đối soát thanh toán, Báo cáo khám mới, Hoá đơn điện tử,
  Phân loại và Combo CLS) được dựng thêm ngày 05/12/2026 theo kiểu các màn cùng nhóm; không còn trang chờ.
- Loại trừ theo yêu cầu: Nhà thuốc, Tin tức, Học CME, Tư vấn trực tuyến, hồ sơ bác sĩ công khai, Phát triển thương hiệu.
- Ảnh tham chiếu (`docs/reference/screenshots/`) không được commit vì là ảnh của bên thứ ba. Ảnh trong README do dự án tự chụp.

## Tài liệu

- [docs/ROADMAP.md](docs/ROADMAP.md): lộ trình theo giai đoạn và trạng thái từng hạng mục
- [docs/PM_BACKLOG.md](docs/PM_BACKLOG.md): các vòng hoàn thiện nghiệp vụ, việc đã làm và việc còn chờ quyết
- [docs/BACKEND.md](docs/BACKEND.md): thiết kế backend, danh sách API
- [docs/DEPLOY.md](docs/DEPLOY.md): đưa lên Supabase + Vercel, dữ liệu demo, lịch chạy
- [docs/reference/INDEX.md](docs/reference/INDEX.md): danh mục ảnh tham chiếu theo module
