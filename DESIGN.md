# DESIGN.md — Hệ thống thiết kế "Sổ Tiêm Chủng"

> Mọi thay đổi UI phải tuân theo file này. Chỉ sửa giao diện, không đổi logic.
> Token nằm ở `src/index.css` (`@theme`). Không dùng mã màu hex/px rời trong component; dùng token.

## 1. Ý tưởng chủ đạo

> Cập nhật sau góp ý: màu nhấn đổi từ xanh ngọc sang **xanh dương** (chuẩn thị giác y tế); xanh lá chỉ còn dùng cho trạng thái "thành công/đã tiêm". Form đăng nhập/đăng ký và mọi form độc lập **không kéo giãn toàn màn hình**: tối đa 448px, canh giữa trên desktop.

**Cuốn sổ tiêm chủng.** Người Việt quen với sổ tiêm chủng giấy: bìa xanh, từng dòng ghi *ngày – tên vắc xin – mũi số – số lô – cơ sở*. App là phiên bản số của cuốn sổ đó: bình tĩnh, đáng tin, đọc lướt được.

- Nền trắng pha xanh dương rất nhạt, mực gần đen xanh navy, **một màu nhấn duy nhất: xanh dương y tế**. Không gradient, không đổ bóng trang trí.
- **Một thứ đáng nhớ:** dòng ghi tiêm (*dose row*) — ngày to bên trái, tên vắc xin đậm, mũi/lô/cơ sở bên dưới, trạng thái bên phải kèm icon. Mọi danh sách (lịch hẹn, sổ tiêm, hàng đợi, lô) dùng cùng nhịp đọc này. Phần còn lại giữ yên tĩnh.
- Tránh "AI slop": không thẻ bo tròn đồng loạt kèm bóng xám, không nhãn IN HOA tracking rộng phía trên mọi tiêu đề, không chữ monospace cho dữ liệu thường, không mũi tên `→` gắn mọi nút, không accent một chữ trong tiêu đề.

## 2. Màu

Tỷ lệ tương phản đo bằng công thức WCAG (script ở Pha 2, kết quả bên dưới).

### Trung tính (đã đổi cả thang `gray-*` của Tailwind sang tông xanh dương-xám)

| Token | Hex | Dùng cho |
|---|---|---|
| `--color-canvas` (`gray-50`) | `#F6F9FC` | nền trang |
| `--color-surface` | `#FFFFFF` | thẻ, ô nhập, thanh điều hướng |
| `gray-100` | `#EDF1F6` | nền vùng phụ, hover |
| `gray-200` | `#DAE1EA` | viền trang trí (thẻ, đường kẻ) |
| `--color-border-strong` (`gray-400`) | `#7385A0` | **viền ô nhập, checkbox** (3.76:1 trên trắng, đạt 3:1 cho thành phần UI) |
| `gray-500` | `#4B5B70` | chữ phụ (6.9:1 trên trắng, 6.6:1 trên canvas) |
| `gray-900` / `--color-ink` | `#121B2B` | chữ chính (16.3:1) |

### Màu nhấn

| Token | Hex | Ghi chú |
|---|---|---|
| `primary-600` | `#1559B7` | nút chính, liên kết, mục đang chọn. Chữ trắng trên nền này 6.68:1 |
| `primary-700` | `#0F4691` | hover/active (9.1:1 với chữ trắng) |
| `primary-50` | `#E8F1FC` | nền mục đang chọn, nền nhấn nhẹ (chữ `primary-600` trên nền này 5.86:1) |

### Màu trạng thái — luôn **icon + chữ + màu**, không bao giờ chỉ màu

| Ý nghĩa | Chữ | Nền | Viền | Icon | Tương phản chữ/nền | Dùng cho |
|---|---|---|---|---|---|---|
| Thành công / đã xong | `#16694A` | `#E5F4EC` | `#A9D9C0` | dấu tích trong vòng tròn | 5.86 | Đã tiêm, Hợp lệ, Hoạt động |
| Sắp đến / cần chú ý | `#7A4300` | `#FFF1D6` | `#EBC98A` | đồng hồ | 7.15 | Sắp đến hạn, lô sắp hết hạn |
| Lỗi / quá hạn / nguy hiểm | `#B3261E` | `#FDE8E6` | `#F0B3AE` | tam giác chấm than | 5.56 | Quá hạn, Vô hiệu, Đã thu hồi, lỗi |
| Thông tin / đã đặt | `#1559B7` | `#E8F1FC` | `#A6C8F0` | lịch | 5.86 | Đã đặt lịch, thông tin |
| Trung tính / đã hủy | `#3F4F63` | `#EAEFF5` | `#C9D3DF` | dấu gạch | 7.24 | Đã hủy, Không hoạt động |

Token: `text-success`, `bg-success-soft`, `border-success-line` (tương tự `warning`, `danger`, `info`, `neutral`). Các thang `green-*`, `amber-*`, `red-*`, `blue-*` cũ của Tailwind được ánh xạ về cùng giá trị để code cũ không lệch tông trong lúc làm lại từng màn.

## 3. Chữ

- **Font: Be Vietnam Pro** (OFL), một họ duy nhất, tự host qua `@fontsource/be-vietnam-pro` (subset `latin` + `vietnamese`, độ đậm 400/500/600/700). Thiết kế riêng cho tiếng Việt nên dấu không bị chồng/lệch. Không dùng monospace; số lô, mã dùng `tabular-nums`.
- Cỡ nền: `html` = 16px. Đối tượng chính là người dùng phổ thông (không ưu tiên người cao tuổi), nên thang chữ vừa phải: **nội dung 16px, chữ phụ ≥ 14px**:

| Token | Cỡ | Line-height | Dùng cho |
|---|---|---|---|
| `text-xs` | 13px | 1.45 | **chỉ** ghi chú pháp lý/không quan trọng; không dùng cho ngày, tên, lô, trạng thái |
| `text-sm` | 14px | 1.5 | nhãn form, chip, badge, chữ phụ |
| `text-base` | 16px | 1.6 | chữ nội dung mặc định, ô nhập |
| `text-lg` | 17px | 1.5 | tên vắc xin trong dose row, tiêu đề thẻ |
| `text-xl` | 20px | 1.4 | tiêu đề khối |
| `text-2xl` | 24px | 1.3 | tiêu đề trang (mobile) |
| `text-3xl` | 28px | 1.25 | tiêu đề trang (desktop), số lớn |

- Độ đậm: nội dung 400; nhãn/nhấn 500–600; tiêu đề 600–700. Tiêu đề viết hoa chữ đầu (sentence case); **không** IN HOA tracking rộng.
- Độ dài dòng ≤ 70 ký tự trong đoạn văn.
- Ngày luôn `dd/mm/yyyy` (hoặc "T2, 09/11/2026" khi cần thứ); không dùng `mm/dd/yyyy`.

## 4. Khoảng cách, bo góc, đổ bóng

- Thang khoảng cách 4px: `1=4, 2=8, 3=12, 4=16, 6=24, 8=32, 12=48`. Lề trang mobile 16px, desktop 32px. Giữa các khối cùng cấp 24px; giữa nhóm 32–48px.
- Bo góc có thứ bậc (không một giá trị cho mọi thứ): ô nhập/nút **10px** (`rounded-lg`), thẻ/khối **14px** (`rounded-xl`), chip trạng thái **tròn đầy**, bảng/danh sách liền khối 14px ngoài + đường kẻ trong.
- Đổ bóng: **không** dùng bóng cho thẻ thường (phân tách bằng viền `gray-200` + nền trắng trên canvas). Chỉ drawer/menu/modal có một bóng nhẹ `0 8px 24px rgb(18 27 43 / 0.12)`.
- Chuyển động: chỉ `120–200ms` cho hover/focus/mở-đóng; không animation vào trang, không parallax; tắt hết khi `prefers-reduced-motion`.

## 5. Kích thước thành phần

| Thành phần | Quy tắc |
|---|---|
| Vùng bấm | tối thiểu **44×44px** (mọi màn hình, không chỉ cảm ứng) |
| Nút | cao **48px**, padding ngang 20px, chữ 16–18px đậm 600, bo 10px. Nút chính chiếm đủ ngang trên mobile |
| Ô nhập | cao **44px** (tối thiểu), viền `border-strong`, nền trắng, chữ 16px, khoảng cách giữa các trường 24px (thoáng, ô không to); nhãn luôn hiện phía trên (không thay nhãn bằng placeholder) |
| Focus | vòng 3px `primary-600` + offset 2px, mọi phần tử tương tác, không bao giờ `outline: none` |
| Icon | bộ SVG nét 1.75px (Lucide, ISC) kích thước 20/24px; icon trang trí `aria-hidden`, icon mang nghĩa luôn đi kèm chữ |

## 6. Quy tắc component

- **Dose row (dòng ghi tiêm)** — hàng/thẻ: cột trái là ngày (`dd/mm`, năm nhỏ bên dưới), giữa là tên vắc xin (`text-lg` 600), dưới là "Mũi 1 · Lô … · Cơ sở" (14–16px, `gray-500`), phải là badge trạng thái. Trên mobile xếp dọc: ngày + badge trên cùng một dòng, tên vắc xin dòng kế.
- **Badge trạng thái** — chip tròn, icon 16px + chữ 14px/500, nền và viền theo bảng màu §2. Không xuống dòng (`whitespace-nowrap`); nếu hẹp thì badge xuống dưới thay vì co chữ. Bộ trạng thái chuẩn: *Đã tiêm, Đã đặt lịch, Sắp đến hạn, Quá hạn, Đã hủy, Hợp lệ, Vô hiệu, Đã thu hồi, Đang hoạt động*.
- **Thẻ** — nền trắng, viền `gray-200`, bo 14px, padding 16 (mobile) / 24 (desktop), không bóng. Tiêu đề thẻ ≤ 1 dòng; hành động chính của thẻ ở dưới, đủ 44px.
- **Danh sách vs bảng** — dữ liệu ≤ 5 cột trên desktop dùng bảng; **trên mobile luôn chuyển thành thẻ/dose row**, không cuộn ngang.
- **Bề rộng** — card đăng nhập/đăng ký tối đa **384px** (`max-w-sm`) đặt ở nửa phải, nửa trái là hình minh họa **ghim cố định** (sticky) khi cuộn; nội dung form khác tối đa **448px**; trang nội dung chính tối đa 1120px; không bao giờ để ô nhập hay nút rộng theo cả màn hình desktop.
- **Form** — một cột, nhãn trên ô, gợi ý (helper) dưới nhãn, lỗi **ngay dưới ô** với icon + chữ màu `danger` nói rõ cách sửa ("Số điện thoại gồm 10 chữ số, bắt đầu bằng 0"). Kiểm tra khi rời ô; khi gửi lỗi, đưa focus vào ô lỗi đầu tiên. Nút bị khóa phải có dòng giải thích lý do. Ô ngày dùng `type=date` nhưng hiển thị hướng dẫn định dạng `dd/mm/yyyy`; ô chọn dùng `select` gốc với chữ 16px.
- **Thông báo** — `ErrorBanner`/`Notice` có icon + tiêu đề ngắn + cách xử lý + (nếu có) nút "Thử lại"; `role="alert"` cho lỗi, `role="status"` cho thành công. Không chỉ toast tự tắt cho thông tin quan trọng.
- **Trạng thái trang** — *loading*: khung xương (skeleton) cùng hình dạng nội dung + chữ "Đang tải…" cho trình đọc màn hình; *rỗng*: câu giải thích + một hành động tiếp theo ("Chưa có lịch hẹn. Đặt lịch tiêm"); *lỗi*: như thông báo, có "Thử lại".
- **Hành động nguy hiểm** (hủy lịch, thu hồi lô, vô hiệu bản ghi) — nút viền `danger`, chữ ≥ 16px, luôn có bước xác nhận nêu hậu quả; không đặt sát nút chính.
- **Thông tin cốt lõi** (tên vắc xin, ngày tiêm, ngày hẹn, số lô) — `text-lg`/600 trở lên, không gạch ngang. Bản ghi vô hiệu: giữ chữ đọc được, dùng badge "Vô hiệu" + nền nhạt + dòng giải thích lý do; **không** `line-through` lên tên/ngày.
- **Thuật ngữ** — nói tiếng Việt thường ngày. Cấm lộ mã kỹ thuật: `RECORD #`, `ACTIVE`, `ALL_AGES`, `effective_from`, `recalled_by`. "FEFO" → "Lô hết hạn trước, dùng trước"; "NCC" → "Nhà cung cấp"; "VALID" → "còn hiệu lực".

## 7. Điều hướng

- **Công dân, mobile (< 768px):** thanh điều hướng dưới cố định, 4 mục + "Thêm": *Trang chủ, Đặt lịch, Lịch hẹn, Sổ tiêm*, mục thứ 5 "Thêm" mở bảng trượt từ dưới (Tư vấn AI, Hồ sơ, Đăng xuất). "Đặt lịch" dẫn tới danh sách vắc xin nên không cần mục riêng; mục đang chọn có thanh chỉ báo 4px phía trên. Mỗi mục cao ≥ 56px, icon 24px + nhãn 14–16px luôn hiện, mục đang chọn có nền `primary-50` + chữ đậm (không chỉ đổi màu). Nội dung chừa `padding-bottom` + safe-area.
- **Nhân viên/Quản trị, màn hẹp (< 1024px, ngoài phạm vi chính thức — xem §10):** thanh trên với nút Menu mở ngăn kéo (drawer) từ trái, có lớp phủ, đóng bằng Esc/chạm ngoài, trả focus về nút Menu.
- **Desktop (công dân ≥ 768px; nhân viên/quản trị ≥ 1024px):** thanh bên trái 256px, mục cao ≥ 44px, icon + chữ, hiện vai trò (tên người dùng **hoãn**: token đăng nhập không chứa tên, xem C14; cần gọi thêm API hồ sơ).
- Tiêu đề trang là `h1` duy nhất; có "skip link" tới nội dung chính.

## 8. Khả năng truy cập (bắt buộc)

- Tương phản chữ ≥ 4.5:1 (chữ lớn ≥ 3:1), thành phần UI ≥ 3:1 — đã kiểm cho toàn bộ cặp ở §2.
- Chữ nội dung 16px, chữ phụ ≥ 14px; vùng bấm ≥ 44×44px, khoảng cách giữa hai vùng bấm ≥ 8px.
- Không dùng màu làm tín hiệu duy nhất (§2 bảng trạng thái).
- Điều hướng bàn phím đầy đủ, thứ tự Tab theo thứ tự đọc, focus luôn nhìn thấy.
- `lang="vi"`, mọi input có `label`, ảnh có `alt` (ảnh trang trí `alt=""`), phản hồi động dùng `aria-live`.
- Hỗ trợ phóng to 200% không vỡ bố cục; không khóa zoom.

## 9. Việc kỹ thuật kèm theo (Pha 2)

- Cài `@fontsource/be-vietnam-pro` (≈ 1.7 MB trong node_modules, chỉ nạp subset `latin`+`vietnamese`, 4 độ đậm; font-display `swap`).
- Đề xuất cài `lucide-react` (ISC, tree-shake từng icon) cho icon trạng thái/điều hướng — **chờ bạn duyệt** (Pha 3 mới dùng). Phương án thay: tự viết ~15 icon SVG inline.
- Không cài shadcn/Radix (đã quyết). Drawer, dialog xác nhận, bottom nav tự viết, theo mẫu WAI-ARIA.
- Tham khảo (chỉ lấy nguyên tắc, không sao chép code): NHS Design System, GOV.UK Design System, Radix Colors.

## 10. Nhân viên và Quản trị — desktop-first (quyết định 2026-11-12)

**Bối cảnh:** vai ADMIN/STAFF bắt buộc dùng máy tính; chỉ công dân dùng điện thoại. Mục này **ghi đè** các quy tắc mobile-first/một cột/448px ở §1, §6 (Form, Bề rộng, Danh sách vs bảng) và §7 (drawer/bottom nav) **cho admin/staff**. Công dân, đăng nhập, đăng ký giữ nguyên các mục trên.

**Giữ nguyên:** màu và bảng trạng thái (§2), font + cỡ chữ (nội dung 16px, chữ phụ ≥ 14px, `tabular-nums` cho số), vùng bấm/ô nhập ≥ 44px, nút cao 48px, focus ring, nhãn luôn hiện phía trên ô, lỗi ngay dưới ô, thuật ngữ tiếng Việt, xác nhận hành động nguy hiểm, §8 khả năng truy cập.

**Bỏ/nới cho admin/staff:**
- Không giới hạn 448px và không ép một cột. Không dùng nút "chiếm đủ ngang"; nút rộng theo nội dung, căn phải trong thanh hành động.
- Bảng là mặc định (không đổi thành thẻ khi hẹp); tối đa ~8 cột.

**Quy tắc mới:**
- **Màn hình:** thiết kế cho ≥ 1280px; chạy tốt từ 1024px. Dưới 1024px không tối ưu (chấp nhận cuộn ngang), vẫn dùng drawer cũ của shell. Sidebar cố định 256px từ `lg` (1024px).
- **Bề rộng nội dung:** trang bảng/dashboard tối đa 1280px; trang form tối đa 960px; lề trang 32px.
- **Một luồng = một thẻ.** Form nhiều nhóm (ví dụ nhập lô) là **một** thẻ duy nhất; mỗi nhóm là tiêu đề `h2` (`text-lg`/600, đường kẻ dưới), **không** là thẻ rời, **không** đánh số. Dùng `fieldset` + `legend` cho ngữ nghĩa nhưng không viền/nền riêng (legend phải nằm trong thẻ, không vắt lên viền).
- **Lưới form 2 cột từ `lg`** (cách ngang 24px, dọc 20px); trường dài chiếm 2 cột; ngày tháng 3 cột. DOM theo thứ tự đọc để Tab đúng, không đổi thứ tự bằng CSS `order`.
- **Thanh hành động** ở cuối thẻ form (có thể dính đáy viewport): nút chính + nút phụ + dòng giải thích vì sao nút bị khóa.
- **Panel tóm tắt** (cột phải 320px, sticky) cho luồng nhiều bước cần xem lại (ghi nhận tiêm); dưới 1280px xuống dưới nội dung.
- **Bảng:** header dính, hàng ≥ 48px, số căn phải, trạng thái là badge, hành động ở cột cuối, `caption` ẩn + `scope`; vùng cuộn ngang có `tabindex="0"` + `aria-label`.
- **Mật độ:** giữa các khối 24px, padding thẻ 24px, giữa các trường 20px (chữ không nhỏ đi).

- **Cỡ chữ admin/staff (2026-11-12):** toàn bộ giao diện admin/staff thu về 87,5% (`html` 14px, đặt trong `AppShell`), nên chữ nội dung ≈ 14px, chữ phụ ≈ 12,25px, vùng bấm 44px → ≈ 38px. Đây là ngoại lệ có chủ ý do người dùng dùng chuột trên máy tính; công dân giữ nguyên 16px. Nếu cần chữ lớn hơn, dùng zoom của trình duyệt.
