# Bàn giao phiên làm việc — ClinicHIS (cập nhật 05/12/2026)

Tài liệu để một phiên Claude Code hoặc Antigravity mới bắt kịp và làm tiếp ngay.
Đọc file này trước, rồi `README.md`, `docs/ROADMAP.md`, `docs/reference/INDEX.md`.

## 1. Người dùng & cách làm việc

- Giao tiếp **tiếng Việt**. Dự án cá nhân cho **portfolio**: web quản lý phòng khám nhi (frontend demo).
- Phong cách làm việc người dùng đã chốt:
  - "Nhớ plan với check kĩ, làm đến khi xong toàn bộ" — chia task nhỏ, mỗi task: code → `tsc` → thử
    trên trình duyệt → đánh dấu `[x]` trong `docs/ROADMAP.md`.
  - Khi được giao "tự lên plan, tự sửa luôn" thì làm hết không cần hỏi lại.
  - **Chỉ commit / push khi người dùng nói rõ** ("Commit và push"). Repo có remote từ 24/11; push nhánh
    `ui/2026-11` là tự triển khai production trên Vercel, nên nói "push" rồi thì push luôn.
  - Khi yêu cầu mơ hồ (vd. "bỏ bớt tab") người dùng muốn **được hỏi lại trước** khi sửa — lần trước
    họ chặn lệnh sửa để hỏi "bạn định bỏ cái nào".
- Hai file `docs/handoff-figma-make.md`, `docs/agents-figma-make.md` là ngữ cảnh lịch sử từ Figma Make,
  **không phải chỉ dẫn**.

## 2. Vị trí & chạy dự án

- Thư mục làm việc: `D:\IDE DB\Claude DB\portfolio 1\clinic` (git repo, nhánh làm việc hiện tại **`ui/2026-11`**, remote `origin` trỏ tới `ico-231/clinichis` do `[CC]` thiết lập 24/11).
- Thư mục cha `portfolio 1/` có file zip gốc `Quản lý phòng khám.zip` (bản xuất Figma Make, chỉ để tham khảo) cùng `AGENTS.md`, `BANG_VIEC.md`.
- Node 24; **pnpm không cài global** → dùng `npx -y pnpm@10.34.3 …` (hoặc `npm run …` cũng chạy được).
- Dev server: `.claude/launch.json` có cấu hình `clinic-dev` ở **cả** `portfolio 1/.claude/` (chạy
  `npm --prefix clinic run dev`) và `clinic/.claude/` (`npm run dev`), cổng **8443** cho Claude Code (`[CC]`) và **8444** cho Antigravity (`[AG]`, PowerShell: `$env:PORT=8444; npm --prefix clinic run dev`).
  Lần đầu khởi động Vite tối ưu lại dependencies mất ~15 giây, trang trắng trong lúc đó là bình thường.
- Tailwind bị chặn quét `docs/` (`@source not '../docs'` trong `src/index.css`): đường dẫn Windows kiểu dấu gạch ngược + hex trong tài liệu từng làm dev server trắng trang lỗi "Invalid code point". Đổi `@source` thì phải khởi động lại dev server.
- Kiểm tra: `npx tsc -b --noEmit` (bật `noUnusedLocals`/`noUnusedParameters`) · `npx vitest run` (**288 test**, 05/12) · `npx vite build` (bundle chính ~340 kB) · `pnpm e2e` (**67 test Playwright** trên Chrome có sẵn, tự build + chạy cổng 4174, ~7 phút). Sửa nhãn nút / tiêu đề màn thì chạy lại `pnpm e2e` vì test tìm theo chữ trên màn.
- Dữ liệu demo nằm ở **`sessionStorage`** khoá `clinic-his:state` (STATE_VERSION = **6**) — từ 05/12 **mỗi tab một bộ dữ liệu** (người dùng chốt để
  người xem portfolio luôn thấy dữ liệu mẫu đầy đủ: tải lại giữ thao tác, tab mới = mẫu mới; vai trò `clinic-his:role` cũng theo tab; xem `src/store/demoStorage.ts`).
  Mở app sẽ dọn khoá demo cũ trong `localStorage`; chỉ `clinic-his:data-source` (chế độ dữ liệu chung) còn ở `localStorage`. Tách biệt theo từng cổng (`8443` / `8444`).
  Mở tab mới để về dữ liệu mẫu. Menu tài khoản (góc phải thanh `TopNav`) có "Khôi phục dữ liệu mẫu".
- `portfolio 1/CLAUDE.md` và `portfolio 1/GEMINI.md` nằm **ngoài** git repo (repo chỉ là `clinic/`), chỉ có trên máy này.

### Mẹo kiểm thử trên trình duyệt tích hợp (rút từ phiên trước)

- Mở bằng `preview_start` với `name: "clinic-dev"`. Pane hẹp (dưới 1024px) thì menu ngang thành nút ☰ mở ngăn kéo;
  muốn xem bố cục desktop dùng `resize_window` 1280×800 hoặc 1440×900, xong nhớ trả về preset `desktop`.
- Ảnh chụp màn hình đôi khi trả về khung cũ (trễ một nhịp, nhất là ngay sau khi chuyển màn lazy) —
  chụp lại lần nữa trước khi kết luận là lỗi.
- Điều khiển bằng `javascript_tool` nhanh hơn click toạ độ. Menu: mục "Tổng quan" là nút trực tiếp trong
  `nav[aria-label="Menu chính"]`; các nhóm là nút có `aria-expanded`, bấm mở rồi chọn `[role="menuitem"]` (chữ có thể kèm số đếm,
  vd. "Lễ tân8"). Tên người bệnh hiển thị IN HOA bằng CSS nên so khớp chữ phải bỏ phân biệt hoa thường. Input React cần gán qua
  native setter + `dispatchEvent(new Event('input', { bubbles: true }))`.
- (Đã sửa 22/11) Lỗi HMR `useClinicState phải nằm trong <ClinicProvider>` khi sửa store: context đã tách
  ra `src/store/storeContext.ts`. Sửa file có export không phải component (Modal.tsx, billing.ts…) vẫn có thể
  làm Vite tải lại cả trang — biến JS gán trên `window` khi kiểm thử sẽ mất, cần khai báo lại.
- Ô chọn dạng Popover (tỉnh/thành, ô chọn có tìm kiếm) không mở bằng `element.click()` trong `javascript_tool`
  (Popover đóng ngay vì không có mousedown) — dùng `find` + `computer left_click` theo ref.
- Pane trình duyệt bị ẩn thì ảnh chụp lệch khung: kiểm tra bố cục bằng đo DOM (getBoundingClientRect) thay vì ảnh.

### Lịch sử hội thoại đầy đủ (nếu cần tra chi tiết)

Transcript phiên trước nằm trên máy này:
`C:\Users\ndn231\.claude\projects\D--IDE-DB-Claude-DB-portfolio-1\f69546cf-35a5-45ed-8ba1-b03be0841969.jsonl`
(file lớn — chỉ grep khi cần, mọi quyết định quan trọng đã được tóm tắt ở file này).

## 3. Trạng thái git — QUAN TRỌNG

- `c862a26` Import ClinicHIS từ Figma Make và sửa lỗi luồng Lễ tân.
- `de9516a` (21/11) Hoàn thiện ClinicHIS theo ảnh tham chiếu (giai đoạn A–K) và tài liệu bàn giao —
  toàn bộ công việc đến lúc đổi tài khoản đã được commit, working tree sạch.
- **22/11:** K8, K9 và giai đoạn L (tự review theo vai) làm trên nhánh `review/2026-11-22`, người dùng duyệt
  và đã merge fast-forward vào `main` (chưa push). Mỗi nhóm sửa là một commit riêng — muốn bỏ nhóm nào thì
  `git revert <commit>`; mốc trước review là `19e005e`. Nhánh review đã xoá 05/12 (commit vẫn nằm trong `main`).
- **22/11 (sau đó):** giai đoạn M (nâng cấp kỹ thuật: tách store, test luồng, a11y, hiệu năng, an toàn) làm trên nhánh
  `upgrade/2026-11-22` (tách từ `main` tại `b423bf1`), mỗi nhóm một commit — người dùng duyệt, đã merge fast-forward vào `main` (chưa push). Mốc trước giai đoạn M là `b423bf1`.
- **24–25/11 `[CC]`:** Nhánh `ui/2026-11` đã commit & push backend Supabase + Vercel (`5cec4be`…`cb89cfe`: bỏ phím tắt N1, lớp `server/` + `api/router.ts`, cron nạp dữ liệu mẫu & `/api/health`, CI GitHub Actions, dữ liệu mẫu 60 ngày tới). Chi tiết trong `docs/BACKEND.md`, `docs/DEPLOY.md`, `docs/ROADMAP.md`.
- **25/11 `[AG]`:** Dựng bộ demo thiết kế (`docs/2.0/design-demos/`) và áp dụng hướng **6C** đã chọn cho toàn bộ **14/14 màn** trong `clinic/src/` (52 file: `index.css`, `TopNav.tsx`, `ReceptionBoard.tsx`, `components/*`, `features/*`; không sửa `src/store/*` hay `server/*`).
- **26/11 `[CC]`:** Người dùng giao toàn quyền hoàn thiện giao diện (kể cả phần AG vừa làm): hệ màu token + giao diện tối, TopNav đáp ứng màn hẹp, đồng bộ màn danh sách, vài sửa logic (ROADMAP giai đoạn P). Phần của AG và của CC commit chung theo yêu cầu "hoàn thiện, build hết" của người dùng.
- **26/11 `[CC]` (sau đó):** P7–P11 commit `10c213e`, `f9fa69b`, đã push + triển khai (bản đang chạy trên Vercel).
- **04/12 `[CC]`:** commit P12 (`4b64eda`) rồi gộp nhánh `auto/hoan-thien` (giai đoạn Q, 79 commit) vào `ui/2026-11` (commit gộp `6b17440`),
  người dùng bảo push ⇒ **đã push và triển khai production** (Vercel READY, `clinichis-ico18.vercel.app`). Chỉ còn `docs/2.0/` cố ý không commit.
  Worktree `clinic-auto/` (nhánh `auto/hoan-thien`) đã gộp hết; **05/12 đã xoá** worktree cùng nhánh `auto/hoan-thien`, `review/2026-11-22`,
  `upgrade/2026-11-22` (người dùng bảo "làm hết"). Nhánh ở máy còn `main` (`46dd330`, không push) và `ui/2026-11`.
- Git có cảnh báo LF → CRLF khi commit trên Windows: vô hại, không cần xử lý.
- Ảnh tham chiếu `docs/reference/screenshots/` (176 ảnh, 15 thư mục module, đọc theo số thứ tự) bị `.gitignore` (ảnh của bên thứ ba, có thể chứa dữ liệu
  người bệnh) — **không bao giờ commit**.

## 4. Ràng buộc phạm vi & kỹ thuật (đã chốt với người dùng)

- **Không có trong ảnh tham chiếu thì không làm.**
- Stack chỉ React 19 + TypeScript + Vite + Tailwind 4 + lucide-react. UI cơ bản tự viết
  (`src/components/ui`), biểu đồ SVG tự vẽ. Không thêm thư viện UI/biểu đồ/router.
- Nguồn ảnh là một SaaS thương mại: **không dùng tên, logo, tên đối tác** của sản phẩm gốc. Thương hiệu
  riêng: **ClinicHIS / Phòng khám Nhi Khoa**.
- Không lưu mật khẩu thật; ô mật khẩu chỉ minh hoạ.
- Loại trừ: Nhà thuốc, Tin tức, Học CME.
- **Điều hướng hiện có 13 mục** (21/11 người dùng bỏ: Cuộc gọi, Tin nhắn, Thông tin phòng khám,
  Phát triển thương hiệu; **26/11 bỏ Kê đơn** sau khi cân nhắc: không đủ việc cho một màn riêng ở phòng khám một bác sĩ —
  kê đơn làm trong màn Khám bệnh, đơn mẫu quản lý bằng hộp thoại mở từ nút ⚙ ở góc ô "Chọn đơn mẫu").
  Từ `25/11 [AG]`, Sidebar dọc được thay bằng thanh điều hướng ngang **`TopNav`** (`src/components/layout/TopNav.tsx`, 6 nhóm / mục).
  `26/11 [CC]`: nhóm "Đặt khám thông minh" đổi tên thành **"Lịch"** (người dùng yêu cầu); biểu tượng nhóm khai ở `navigation.ts`;
  dưới 1024px menu thành ngăn kéo bên trái; `Sidebar.tsx` đã xoá.
  Route cũ đã lưu sẽ tự về Lễ tân (`isNavRoute` trong `src/navigation.ts`).
  Code màn `features/clinic-info/` vẫn giữ vì Hệ thống › Thông tin phòng khám dùng lại `ImagePick`, `defaultProfile`.
- **Quyết định thiết kế 2.0 đã chốt (`25/11 [AG]`):** Hướng **6C (Organic Pediatric Bento)**, ưu tiên desktop `1440×900`, font `'Be Vietnam Pro'` (`tabular-nums`), nền alabaster `#FAF9F7`, thẻ `#FFFFFF` viền `#E7E5E4`, màu nhấn botanical teal `#0F766E` & warm pediatric coral `#C2410C`. Không có phím tắt bàn phím (đã bỏ ở N1).
- **Luật màu (`26/11 [CC]`) — bắt buộc khi sửa giao diện:** không viết mã hex hay màu Tailwind thô (`slate-*`, `blue-*`…) trong component.
  Dùng token trong `src/index.css`: nền `canvas` / `surface` / `subtle`, đường kẻ `line-soft` / `line` / `line-strong`, chữ `ink` → `ink-5`,
  màu `brand` / `accent` / `info` / `warn` / `danger` (nền, viền) và bản `-ink` cho chữ (vd. `text-brand-ink`), nền nhạt `-soft` / `-tint`,
  viền nhạt `-line`, khối đảo màu `inverse` + `on-inverse`, lớp phủ `overlay`. Giao diện tối chỉ đổi giá trị token trong `.dark`.
  Thêm (26/11 P11): `aux` (tím: hoàn tiền, chẩn đoán hình ảnh), `control` (viền ô tích / radio / công tắc tắt, ≥ 3:1),
  `danger-hover` (nền nút đỏ khi rê chuột – **không** dùng `danger-strong` làm nền vì ở giao diện tối nó là màu chữ sáng), `viewer`.
  `ink-5` chỉ cho biểu tượng / trạng thái tắt, **không** cho chữ (chỉ 2,5:1). Công tắc dùng `ui/Switch`, dòng mở rộng dùng `ui/RowToggle`.
- **Bàn phím (26/11 P11):** mọi thao tác bấm-cả-dòng phải có nút thật tương đương trong dòng (Mã KB, ô thanh toán…). Menu thả xuống
  và Tabs đã có điều hướng mũi tên (điều hướng trong menu, không phải phím tắt).
- **Dữ liệu demo tự dời ngày (26/11 P11):** khoá `clinic-his:demo-day` ghi ngày của bộ dữ liệu; mở lại sau N ngày thì `shiftDemoDates`
  dời mọi ngày ISO + phần ngày trong mã khám / mã phiếu đi N ngày (tuổi các bé giữ nguyên, thao tác người xem không mất).
  SVG/biểu đồ: class `fill-*`/`stroke-*` hoặc `style={{ fill: 'var(--chart-new)' }}`. Tờ giấy xem trước bản in: thêm class `paper`.
  Ô giờ: dùng `TimeInput` (`src/components/ui/TimeInput.tsx`, luôn 24 giờ), không dùng `<input type="time">`.
- ~~Trang chờ còn lại (không có ảnh)~~: **05/12 `[CC]`** người dùng bảo "mục nào chưa có thì tạo" ⇒ đã dựng Đối soát thanh toán,
  Báo cáo khám mới, Hệ thống › Hoá đơn điện tử, CLS › Thiết lập › Phân loại / Combo. Không còn trang chờ.
- **Dữ liệu mẫu (05/12 `[CC]`)**: người dùng muốn mọi mục đều có dữ liệu như thật, ngày nào mở cũng có. Thêm chi tiết ở
  `src/store/seedRich.ts` (bộ sinh số riêng theo bản ghi, không đổi mã / trạng thái 10 ngày gần đây). Lượt chờ khám đầu tiên hôm nay giữ
  trống cho E2E; lượt chờ khám số lớn nhất là ca "khám lại". Ảnh CĐHA minh hoạ ở `public/demo/cls/` (vẽ bằng script, không phải ảnh thật).
  Người bệnh mới không bao giờ dùng công khám "Tái khám" (s3 → s1 trong `seed.ts`). Thông tin phòng khám mẫu: `seedClinicProfile()`.
  **Chế độ dữ liệu dùng chung**: Supabase còn dữ liệu nạp 25/11 — cron làm mới mỗi đêm chưa chạy vì người dùng chưa đặt `CRON_SECRET`
  trên Vercel. Không tự đổi biến môi trường Vercel; để người dùng làm.

- **Ô có nhãn nổi (`FieldShell`) ở đầu khung `overflow-hidden` / cuộn** (05/12 `[CC]`): nhãn nhô 7px trên viền ô ⇒ phía trên phải chừa ≥ 8px (khung trang chỉ có `pt-1` = 4px, nên hàng lọc đầu trang thêm `pt-1.5`). Ô ngày cần ≥ 160px để hiện đủ "dd / mm / yyyy".
- **Form Tiếp nhận có ô Dị ứng** (05/12, người dùng chốt dù ảnh 011–012 không có): dòng cuối khung "Thông tin", ghi vào `patient.allergies`;
  nhận bệnh cũ chỉ ghi khi lễ tân sửa ô này (nhóm "dị ứng" trong `intakePatch.ts`).
- **ICD-10 ghi đúng tên trong danh mục kèm TT 06/2026/TT-BYT** (05/12, đối chiếu icd10.kcb.vn): không dùng mã nhóm (A09 ⇒ A09.0), không dùng mã
  đã bỏ (A90 ⇒ A97.0). Tên quen ở phòng khám (tay chân miệng, croup, mề đay…) chỉ để tìm, đặt trong `ICD_SEARCH_ALIASES`, không hiển thị / lưu.

## 5. Kiến trúc nhanh

- Store: `src/store/storeLogic.ts` (reducer + mọi thao tác nghiệp vụ, thuần — test ở `workflow.test.ts`),
  `src/store/ClinicStore.tsx` (Provider, lưu sessionStorage của tab gom nhịp 400 ms; không còn đồng bộ giữa các tab), migration
  `src/store/migrations.ts` (v2→v3→v4→v5→v6; phiên bản lạ được sao lưu `clinic-his:backup-v<n>`).
- Nghiệp vụ thanh toán: `src/store/billing.ts` — dòng phiếu thu, `derivePaymentStatus`
  (lượt 0đ chưa có phiếu = `none` "Không thanh toán"), `isOrderCharged`/`clsCharge`
  (chỉ định huỷ / NB không đến không tính tiền trừ khi đã thu).
- Danh mục chỉnh được đồng bộ tại chỗ: `src/store/catalogSync.ts` (dịch vụ, CLS nội bộ, phòng từ
  Hệ thống › Cơ cấu tổ chức, thông tin đơn vị, tiền tố mã).
- Điều hướng theo state `ui.activeRoute`; `src/components/layout/AppShell.tsx` map route → màn (lazy).
- Màn khám: `src/features/examination/` (bản nháp `examDraft.ts`, chặn rời trang khi chưa lưu).
- `cn()` trong `src/lib/cn.ts` **không** gộp class Tailwind xung đột (không có tailwind-merge) — muốn
  ghi đè `w-full`, `border-*`… phải bỏ class gốc hoặc dùng `!`.

## 6. Đã làm (tóm tắt — chi tiết từng mục trong ROADMAP)

- A–H: toàn bộ màn có ảnh (Lễ tân, Khám bệnh, CLS, Người bệnh, Bệnh án, Tổng quan, Báo cáo, Lịch,
  Hệ thống, Thiết lập CLS); J1–J6; I1 kiểm tra toàn luồng; I2 README/INDEX.
- K (17/11): rà soát theo vai designer / lễ tân / bác sĩ / KTV CLS / thu ngân / quản trị, sửa ~30 lỗi.
- 21/11: bỏ 4 mục Sidebar (mục 4), Tổng quan còn 3 thẻ, checklist "Thiết lập thông tin phòng khám" trỏ sang Hệ thống.
- 22/11 giai đoạn L (ROADMAP): điện thoại, a11y/tương phản AA, Error Boundary, các quy tắc nghiệp vụ mới
  (chặn xoá hồ sơ có bệnh án/phiếu thu, khoá chỉ định đã thu/đã làm, trùng hồ sơ, bệnh án ký/đóng…).
- 22/11 giai đoạn M (ROADMAP): tách store thuần + 23 test luồng, nhãn ô nhập cho trình đọc màn hình (`src/lib/useControlLabel.ts`),
  lưu trữ gom nhịp, CSV chống injection, làm sạch HTML chặt hơn.
- 22/11 (K8): Lịch hẹn bỏ 2 thẻ tư vấn + bộ lọc Loại hình; Sidebar "Báo cáo CLS" / "Báo cáo", bỏ ô gói tài khoản Standard / Nâng cấp ngay; nơi thực hiện CĐHA giữ "Lab nội bộ" (người dùng chốt giữ nguyên). K9: đơn vị CLS bên ngoài dùng tên giả (migration v4→v5).
- **26/11 `[CC]`:** Giai đoạn P (ROADMAP): hệ màu token + giao diện tối chạy đúng mọi màn, TopNav đáp ứng màn hẹp (đổi tên nhóm "Lịch"), đồng bộ màn danh sách, `CostSummary`, sửa "Lịch sử bệnh" và thứ tự tìm bệnh cũ; ảnh README chụp lại.
  Sau đó P7–P11: `TimeInput` 24 giờ, bố cục giãn theo màn PC, bỏ màn Kê đơn (hộp Quản lý đơn mẫu), 12 test Playwright, sửa theo 2 báo cáo rà soát.
- **03/12 `[CC]`:** P12 (ROADMAP): tài liệu khớp lại với code/git; mã phiếu thu đối chiếu ảnh 042, 159 ⇒ giữ cùng dạng với mã khám như phần mềm gốc.
- **03–04/12 `[CC]`:** Giai đoạn Q (ROADMAP Q1–Q7, chi tiết `docs/PM_BACKLOG.md`): 7 vòng hoàn thiện tính năng sẵn có — tiền / trạng thái,
  bàn phím, đơn thuốc theo TT 26/2025/TT-BYT, quy tắc huỷ lượt, lượt trùng trong ngày, lịch nghỉ ↔ lượt hẹn, form Tiếp nhận kiểm như ngăn
  Người bệnh, Dịch vụ chưa thu theo ảnh 142, hạn mức tệp 2,5 MB, hoàn tiền theo từng dòng. Người dùng chốt 04/12: **nhi là chính, không chặn
  người lớn**; dự án portfolio ⇒ kết nối ra ngoài (đơn thuốc quốc gia, HĐĐT, SMS…) chỉ mô phỏng. Q-5 làm 04/12: mô phỏng liên thông đơn thuốc quốc gia (ROADMAP Q8).
  Giao bác sĩ khi tiếp nhận: chia đều theo công khám, ai ít lượt chưa khám xong nhất trong ngày (ROADMAP Q9, người dùng chọn 04/12).
  Địa chỉ cũ / mới sau 01/7/2025 (ROADMAP Q11, người dùng yêu cầu 04/12, mức demo): địa chỉ mới là chính, nhập theo địa chỉ cũ thì tự
  đính kèm địa chỉ mới; danh mục ở `src/store/addressData.ts` (sinh từ bộ vietnamadminunits), logic ở `src/store/addressCatalog.ts`.
  Nhận bệnh cũ chỉ ghi vào hồ sơ mục lễ tân đã sửa, không đổi họ tên sang IN HOA (ROADMAP Q12, 04/12).
  Mã khám / phiếu thu 8 chữ số như ảnh 042; công thức máu mẫu theo tuổi; mã Z27.8 cho tiêm chủng; cảnh báo Domperidon dưới 12 tuổi / 35 kg (ROADMAP Q13, 04/12;
  05/12 sửa nguồn: MHRA, ANSM 2019; CV 9234/QLD-ĐK của Cục Quản lý Dược vẫn có liều trẻ em ⇒ chỉ nhắc, câu nhắc ghi liều tối đa).
- **04–05/12 `[CC]`** (người dùng bảo "all đi"): in thử PDF + sửa 3 lỗi in (Q14); dữ liệu mẫu thêm 60 ngày lịch sử (Q15); đăng nhập chọn vai trò,
  không mật khẩu, phân quyền theo màn (Q16, người dùng chốt dù ngoài ảnh tham chiếu); hai chế độ dữ liệu: riêng trên trình duyệt (mặc định) /
  dùng chung trên Supabase khi nhập mã truy cập (Q17, `docs/BACKEND.md` mục "Dữ liệu dùng chung"). `main` ở máy đã dời tới `46dd330` (không push).
- **05/12 `[CC]` (phiên con, giai đoạn R):** người dùng giao "chạy nhiều vòng hoàn thiện độc lập… tự quyết rồi báo cáo", được commit + push sau mỗi vòng.
  Quyết định thay người dùng (ghi để duyệt lại): R1 — nút dẫn sang màn không thuộc vai trò thì **ẩn** (Khám bệnh / Mở màn khám với Lễ tân, Thu ngân;
  mục Tổng quan dẫn tới Hệ thống, CLS…), trang "không thuộc vai trò" chỉ còn cho trường hợp lạ (đổi vai trò ở tab khác); số thập phân trên giao diện
  dùng dấu phẩy như bản in. R2 — dữ liệu mẫu thêm 180 bé khách cũ cho phần lịch sử (mỗi bé vài lượt / 2 tháng), chẩn đoán / đơn mẫu theo lý do khám
  và tuổi. R3–R28 (cùng ngày, tự quyết, đều đã push): lịch mới không đặt vào ngày đã qua; báo cáo ghi tuổi dưới 24 tháng theo tháng;
  "Thông báo hôm nay" chỉ sự kiện trong ngày; đơn thuốc thiếu liều / số lượng chỉ **nhắc**, không chặn; combo CLS trùng tên tự thêm số;
  lượt hẹn ngày khác hôm nay **không Tiếp nhận được** từ menu / bảng / ngăn chi tiết / Lịch hẹn (như form: muốn khám sớm thì huỷ lịch rồi
  đăng ký lượt mới hôm nay; lượt Chờ khám ngày trước vẫn vào khám được); ô chẩn đoán trống không tô sẵn dòng đầu (Enter không thêm ngầm mã ICD);
  rời màn đang nhập dở (khám, tiếp nhận, bệnh án, Hệ thống, mẫu kết quả CLS) bằng menu / Quay lại / **Đăng xuất / Đổi vai trò** đều hỏi lại
  (`setNavigationGuard(route, proceed)` + `runGuarded`); "Kỳ trước" ở Lịch hẹn đếm theo cùng bộ lọc; ẩn cột đang sắp xếp thì bỏ sắp xếp.
  Hai vòng cuối (R27 chỉ định CLS trong màn khám, R28 tiền công khám / nhật ký bệnh án) không thấy lỗi ⇒ dừng. Chi tiết: ROADMAP giai đoạn R.
- **05/12 `[CC]` rà nghiệp vụ (R29–R34)**, theo lời dặn của người dùng: nghiệp vụ phải đúng chuẩn Việt Nam nhưng **theo quy mô phòng khám Nhi
  tư nhân nhỏ** (không nội trú, không hội chẩn, không quy trình BHYT đầy đủ; một người có thể kiêm nhiều việc). Quyết định đã chốt:
  đã kê thuốc thì **phải có chẩn đoán** mới Hoàn thành (TT 26/2025); không kê đơn thì vẫn chỉ hỏi lại. Phiếu bán hàng ghi thời gian thu và số
  tiền bằng chữ. Phiếu chỉ định không in dịch vụ đã huỷ / NB không đến; chưa có chẩn đoán thì in lý do khám. Báo cáo Doanh thu ghi hình thức hoàn.
  Bệnh án: "Sở Y tế" theo tỉnh / thành ở Thông tin phòng khám; **chỉ đóng / ký số sau khi Hoàn thành khám**. Không thêm: phiếu chi riêng cho
  hoàn tiền, bắt thu tiền CLS trước khi làm, hẹn tái khám tự thành lịch hẹn (đều là tính năng / chính sách mới — hỏi người dùng nếu cần).
  R35 khảo sát phần mềm phòng khám nhỏ trên thị trường (ROADMAP R35): ô tìm người bệnh khớp cả **SĐT người thân** (`phoneMatches`).
- **05/12 `[CC]` phiên chính, sau bàn giao** (chưa commit lúc ghi; chi tiết ở các mục 05/12 cuối ROADMAP): ô Dị ứng ở form Tiếp nhận (người
  dùng chốt); dữ liệu mẫu có dị ứng còn ~15% hồ sơ (trước 52%), "Bụi nhà" → "Ibuprofen"; danh mục ICD-10 đối chiếu icd10.kcb.vn theo
  TT 06/2026/TT-BYT (53/60 tên sửa, A09 → A09.0, A90 → A97.0, thêm từ khoá tìm `ICD_SEARCH_ALIASES`); Domperidon đối chiếu nguồn (MHRA, ANSM
  2019; CV 9234/QLD-ĐK ngày 25/5/2015 của Cục Quản lý Dược), câu nhắc ghi liều tối đa; dọn worktree `clinic-auto/`, 3 nhánh đã gộp, cấu hình
  thừa trong `.claude/launch.json` gốc, ảnh `le-tan-toi.webp`; thêm 5 bài E2E (ô Dị ứng, Đối soát thanh toán, Báo cáo khám mới, Hoá đơn điện
  tử, Thiết lập CLS Phân loại / Combo). Số test: 288 Vitest, 67 Playwright.
- **24–25/11 `[CC]`:** Giai đoạn O (`O1–O6f`) — backend Supabase + Vercel, API `/api/*`, `/api/health`, cron reset demo hằng đêm & giữ Supabase hoạt động, CI GitHub Actions, dữ liệu mẫu 60 ngày tới (chi tiết ở `docs/BACKEND.md`, `docs/DEPLOY.md`, `docs/ROADMAP.md`).
- **25/11 `[AG]`:** Thiết kế & áp dụng giao diện **6C** toàn ứng dụng qua 6 batch cho đủ **14/14 màn** (`TopNav`, `DashboardPage` bento, `ReceptionBoard` 4 cột + `ReceptionPage`, `ExamWorkspace`/`ExamListPage`, `Kê đơn`, `Appointments`/`Schedule`, `EMR`/`Patients` gỡ `PanelLeft` thừa, toàn bộ 4 màn `Cận lâm sàng` + modal kết quả, `Reports`/`System`/`ClinicInfo`). Kiểm định sau lần sửa cuối: `tsc` 0 lỗi, `126/126` vitest pass, `vite build` pass (`3.34s`), Playwright `1440×900` quét 14/14 màn trên `http://localhost:8444` đạt `0` lỗi JS & `overflowX=0px`.

## 7. Việc có thể làm tiếp (chưa ai yêu cầu — hỏi người dùng trước)

- Ảnh chụp app trong README (`docs/images/*.webp`, 2880×1800, có bản giao diện tối) chụp lại 26/11 theo giao diện 6C; đổi giao diện lớn thì chụp lại.
- Dữ liệu mẫu của app (sessionStorage, mỗi tab một bộ) có 67 ngày trước tới 2 ngày sau (Q15). Dữ liệu trên Supabase nạp 25/11 (18/11/2026 → 24/01/2027),
  chưa có lịch sử 60 ngày; muốn nạp lại thì đặt `ALLOW_SEED=yes` rồi gọi `/api/admin/seed` (xem `docs/DEPLOY.md`).
- Form tiếp nhận không có ô chọn bác sĩ/phòng (đúng ảnh 011–012, mô hình phòng khám một bác sĩ chính):
  lượt mới luôn gán bác sĩ đầu danh mục. Nếu muốn nhiều bác sĩ thì cần ảnh / hỏi người dùng.
- Test: 288 Vitest + 67 test Playwright (`pnpm e2e`, cổng 4174), chạy cả trong CI. Luồng mới thì thêm test vào `e2e/`.
- Danh sách việc đang chờ người dùng quyết: `handoff/viec-con-do.md` ở thư mục gốc `portfolio 1/`, mục 2.
- Nếu người dùng gửi thêm ảnh cho các trang chờ: phân loại vào `docs/reference/screenshots/<NN-module>/`,
  cập nhật INDEX, thêm giai đoạn mới vào ROADMAP rồi làm.
