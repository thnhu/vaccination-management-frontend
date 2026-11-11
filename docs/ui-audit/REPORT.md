# Báo cáo audit UI — Pha 1 (2026-11-11)

Phạm vi: chỉ khảo sát, **chưa sửa code**. Ảnh chụp trong thư mục này: `<role>-<route>-<mobile|desktop>.png` (390px và 1440px, fullPage). Dữ liệu từ BE Docker local (seed + dữ liệu smoke test).

## 1. Hiện trạng

- Stack: React 19 + Vite + Tailwind 4 (`@theme` trong `src/index.css`, chỉ có thang `primary-*` xanh teal), react-router 7. **Không có thư viện UI** (không shadcn); component trình bày tự viết trong `src/components/{ui,domain,layout}`.
- Font: không khai báo font nào → dùng font hệ thống mặc định. `html` đặt 112.5% (18px). Có focus-visible 3px, min-height 44px cho `pointer: coarse`, reduced-motion (làm ở M5).
- 3 vai trò, 17 route + 3 bước ghi nhận tiêm (`src/flows/record-vaccination`). Có sẵn mockup tham chiếu ở `designs/` (17 ảnh).
- Nhận xét chung: giao diện **không tệ về cấu trúc** (card sạch, trạng thái có chấm + chữ, mobile không tràn ngang: scrollWidth = clientWidth ở mọi màn). Vấn đề chính là **chưa có design system** (màu/cỡ chữ rải rác), chữ nhỏ, nhiều chữ kỹ thuật lộ ra người dùng, và vài lỗi bố cục cụ thể.

## 2. Luồng chính (theo vai trò)

| Vai trò | Luồng | Route |
|---|---|---|
| Công dân | Đăng nhập → xem vắc xin → đặt lịch → lịch hẹn → sổ tiêm → tư vấn AI → hồ sơ | `/login`, `/citizen/*` |
| Nhân viên | Hàng đợi hôm nay → xác minh bệnh nhân → chọn lô → ghi nhận tiêm; đính chính | `/staff/queue`, `/staff/record` (3 bước), `/staff/correction` |
| Quản trị | Tổng quan/FEFO → tồn kho → nhập lô → công suất → danh mục vaccine | `/admin/*` |

Ưu tiên theo người dùng cuối (phụ huynh/người lớn tuổi, điện thoại): **công dân trước**, rồi nhân viên (an toàn tiêm), cuối cùng quản trị.

## 3. Số liệu đo tự động (DOM, mobile 390px)

| Màn | Phần tử chữ < 16px | Vùng bấm < 44px |
|---|---|---|
| login | 8 | 2 |
| citizen home | 22 | 2 |
| citizen vaccines | 21 | 7 |
| citizen appointments | 22 | 6 |
| citizen history | **31** | 1 |
| citizen profile | **31** | 1 |
| admin inventory | **50** | 5 |
| admin overview | 37 | 1 |

Toàn code: `text-xs` (12px × 1.125 ≈ 13.5px) xuất hiện **82 lần ở 20 file**; `text-gray-500` 112 lần (xám trung bình, cần kiểm tương phản trên nền `gray-50`/màu trạng thái). Không có ảnh thiếu `alt`; mỗi trang có đúng 1 `<h1>`.

> Số liệu là heuristic (đếm phần tử lá, vùng bấm đo ở viewport desktop-emulated không có `pointer: coarse` nên rule 44px của CSS chưa áp). Dùng để so sánh trước/sau ở Pha 4, không phải kết luận tuyệt đối.

## 4. Vấn đề theo mức độ

### Cao

1. **Chữ quá nhỏ cho người lớn tuổi** — `text-xs` dùng cho thông tin quan trọng: ngày/lô/cơ sở trong thẻ lịch hẹn, nhãn thẻ sổ tiêm, hạn dùng. Mục tiêu DESIGN.md: nội dung ≥ 16px.
2. **Thông tin quan trọng không nổi bật** — Sổ tiêm (`citizen/history`): dòng đầu thẻ là `RECORD #1 · BẢN GHI` chữ mono nhỏ, còn tên vắc xin/ngày tiêm nhỏ hơn, ngày nằm lệch phải. Bản ghi vô hiệu bị gạch ngang cả tên vắc xin và ngày → khó đọc, người dùng dễ hiểu nhầm là mất dữ liệu.
3. **Rò rỉ thuật ngữ kỹ thuật / tiếng Anh ra UI người dùng** — `RECORD #`, `recalled_by:`, `effective_from`, `optimistic lock`, `ACTIVE/INACTIVE`, `ADULT`, `ALL_AGES` (admin vaccines), "NCC", "FEFO", "VALID" trong mô tả. Với phụ huynh/nhân viên là khó hiểu.
4. **Trạng thái lịch hẹn: chip dễ nhầm và thiếu icon** — chip chỉ là chấm màu + chữ; chấm là tín hiệu màu thuần. Chữ "Đã đặt lịch" bị xuống 2 dòng trong chip ở home mobile. Cần icon hình dạng khác nhau (✓, ⏰, ✕…) theo quy tắc "không dùng màu làm tín hiệu duy nhất".
5. **Hạn dùng lô hiển thị đỏ ở lô vẫn "Đang hoạt động"** (admin inventory: 31/08/2026, 30/09/2026 màu đỏ trong thẻ xanh) — màu mâu thuẫn, ngữ nghĩa không rõ (sắp hết hạn? đã hết hạn?). Không có chữ giải thích.
6. **Lỗi API 500 khi vào `/admin/vaccines` và `/admin/batch-intake`** (console, trang vẫn render). Đã ghi ở `FE_BE_INTEGRATION.md` (C4/C12/C13 — thiếu endpoint nhà sản xuất/NCC). UI nên hiện thông báo thân thiện; hiện `batch-intake` chỉ hiện ghi chú "chưa được hệ thống hỗ trợ" (chấp nhận được) nhưng vẫn có yêu cầu lỗi mỗi lần vào. *Không sửa ở pha UI (là logic/BE).*

### Trung bình

7. **Điều hướng mobile** — nút "Menu" mở một khối full-width đẩy nội dung xuống, không phải drawer; không có thanh điều hướng dưới cho 3–4 việc hay dùng của công dân (Trang chủ, Đặt lịch, Lịch hẹn, Sổ tiêm). Menu công dân có 7 mục.
8. **Trang chủ công dân** — nhãn "SỔ TIÊM CHỦNG" lặp lại tiêu đề app; lời chào "Xin chào!" không có tên; khu "Phác đồ đang dở" dùng cả xanh dương + chữ xanh nhạt trên nền xanh nhạt (tương phản thấp), nút "Đặt lịch" trong đó nhỏ.
9. **Bảng hàng đợi nhân viên (`staff/queue`)** — mobile: bảng 4 cột bị cắt ("TRẠNG THÁI" sát mép), trạng thái rỗng căn lệch và cũng sát mép; không có dạng thẻ cho mobile.
10. **Form** — nhãn nhỏ (`text-sm`, `text-xs` ở nhập lô/công suất); `input[type=date]` hiển thị `mm/dd/yyyy` kiểu Mỹ (locale trình duyệt) và bị cắt trên mobile (`mm/d▢`), 3 ô ngày chen một hàng ở Nhập lô mobile; nút bị `disabled` mờ xanh nhạt không nói vì sao chưa bấm được; mã tỉnh/phường nhập tay dạng mã (hồ sơ) thay vì chọn.
11. **Hồ sơ cá nhân** — thông tin cố định (tên, SĐT…) và trường sửa lẫn trong cùng trang, không phân vùng; "Giới tính" là `select` gốc; không thấy phản hồi sau lưu (chỉ kiểm bằng code ở Pha 3).
12. **Tư vấn AI** — ô chat cao cố định, trống nhiều; placeholder bị cắt; lời cảnh báo y khoa nằm dưới, chữ nhỏ → nên đặt nổi bật hơn (trường hợp phản ứng nặng).
13. **Màu trạng thái rải rác** — ~15 tổ hợp `red/green/amber-*` viết tay ở 20+ file, không token ngữ nghĩa (success/warning/danger/info) → khó giữ nhất quán, khó kiểm tương phản.
14. **Cỡ chữ không có thang** — `text-xs/sm/base/lg/2xl` trộn tuỳ ý; tiêu đề trang `text-2xl` ở desktop nhưng gần như bằng mobile; khoảng cách giữa các khối không đều (ví dụ home: khoảng trống lớn trước thẻ Tư vấn AI).
15. **Sidebar desktop** — mục không có icon, hàng nav chỉ ~43px; logo là chữ "+" trong ô vuông (giống dấu thêm, không phải biểu tượng y tế); không thấy tên người dùng đang đăng nhập.

### Thấp

16. Không khai báo font → hiển thị phụ thuộc máy (dấu tiếng Việt có thể lệch giữa Windows/Android/iOS). Nên chọn font có subset Vietnamese.
17. `vite.svg` làm favicon, không có `theme-color`, không có meta mô tả.
18. Trang `/unauthorized` chỉ là một dòng chữ xám, không có nút quay lại/đăng nhập lại.
19. Admin vaccines chỉ là danh sách chữ, nhãn `ACTIVE` chữ nhỏ xanh không có nền/icon; admin inventory dùng nút "Thu hồi lô" viền hồng dưới thẻ (tách khỏi thẻ, chữ nhỏ, hành động nguy hiểm nhưng nhìn như nút phụ).
20. Đã có mockup trong `designs/` nhưng UI hiện tại chưa hoàn toàn khớp (cần đối chiếu ở Pha 2/3).

## 5. Theo hạng mục yêu cầu

- **Bố cục**: ổn, không tràn ngang; lệch ở 9, 10, 8.
- **Nhất quán**: yếu ở màu/cỡ chữ (13, 14).
- **Typography**: chưa có font + thang chữ, chữ nhỏ (1, 14, 16).
- **Màu/tương phản**: chưa đo bằng công cụ; nghi ngờ `gray-500` trên `gray-50`, chữ `blue-500/600` trên nền xanh nhạt, `amber-700` trên `amber-50` (8, 13). Sẽ đo trong Pha 2/4.
- **Khoảng cách**: không có thang; thẻ/section không đều (14).
- **Form**: 10, 11.
- **Trạng thái**: loading/rỗng/lỗi có component chung (`LoadingState`, `EmptyState`, `ErrorBanner`) nhưng đơn giản (chỉ chữ); rỗng ở queue lệch (9). `aria-live`/`role=alert` chỉ 13 chỗ.
- **Responsive**: không tràn, nhưng bảng queue (9) và date input (10) chưa thích ứng.
- **Accessibility**: có nền tảng tốt (focus ring, reduced-motion, 1 h1/trang, label gắn input). Còn: 1, 4 (màu làm tín hiệu), 7.

## 6. Hạn chế của lần audit này

- **Chưa chụp được**: `/citizen/book` (chuyển hướng về `/citizen/vaccines` vì cần chọn vắc xin trước), và 3 bước `/staff/record` (chuyển về `/staff/queue` vì hôm nay không có lịch hẹn chờ). Cần tạo dữ liệu (lịch hẹn hôm nay, chọn vắc xin) hoặc đi qua luồng bằng Playwright ở Pha 3 — đây đều là luồng chính nên sẽ chụp trước khi làm lại.
- Chưa chụp trạng thái loading/lỗi/thành công (chỉ thấy trạng thái dữ liệu bình thường + rỗng của queue).
- Chưa chạy `web-design-guidelines`, `ui-reviewer`, `a11y-auditor` (dành cho Pha 3; skill `web-design-guidelines` đã chép về `~/.claude/skills`, cần khởi động lại phiên/`/skills` để chắc nó được nạp; hai subagent chưa tạo trong `.claude/agents/`).
- Số liệu §3 là heuristic.

## 7. Thứ tự ưu tiên đề xuất cho Pha 3

1. Nền tảng chung (làm ở Pha 2): token màu ngữ nghĩa, font, thang chữ/spacing, `StatusBadge` có icon, `AppShell` (điều hướng mobile).
2. `/login`, `/register`
3. Citizen: Home → Vaccines → **Book** → Appointments → **History** (sổ tiêm) → Profile → Advisor
4. Staff: Queue → luồng Record (3 bước) → Correction
5. Admin: Overview → Inventory → Batch intake → Capacity → Vaccine catalog

## 8. Câu hỏi cần bạn quyết trước Pha 2

- **Có cài shadcn/ui không?** Project hiện không có thư viện UI. Kế hoạch ưu tiên shadcn, nhưng nó kéo theo Radix + `class-variance-authority` + `clsx` + `tailwind-merge` (thư viện vừa). Phương án nhẹ: giữ component tự viết, chỉ làm token + component trình bày. Mình nghiêng về **không cài shadcn** (ít rủi ro đổi logic, ít phụ thuộc); bạn quyết.
- Font: chọn font Google (ví dụ Be Vietnam Pro hoặc Nunito Sans, tải từ Google Fonts hay tự host?).
- Có muốn thanh điều hướng dưới (bottom nav) cho công dân trên mobile không?
