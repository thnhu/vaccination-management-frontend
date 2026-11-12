# UI_REDESIGN.md — Kế hoạch cải thiện UI/UX (app tiêm chủng)

> Claude Code: hãy đọc toàn bộ file này, rồi thực hiện **lần lượt từng pha**.
> **Dừng lại sau mỗi pha**, tóm tắt ngắn kết quả và chờ người dùng duyệt trước khi sang pha tiếp theo.

## Bối cảnh

- Project: ứng dụng về tiêm chủng (y tế). Frontend đã có nhưng theme xấu, UI/UX chưa hợp lý.
- Mục tiêu: giao diện **rõ ràng, đáng tin cậy, dễ dùng, dễ đọc**, hỗ trợ tiếng Việt.
- Công dân (phụ huynh, người lớn tuổi) thường dùng điện thoại → mobile-first. **Admin/Staff bắt buộc dùng desktop** → desktop-first, xem `DESIGN.md` §10.

## Ràng buộc bắt buộc

1. **Chỉ sửa giao diện** (JSX/template, CSS, theme, component trình bày). **Không** đổi logic nghiệp vụ, API, schema, dữ liệu, xác thực.
2. Không sao chép code của template trả phí. Chỉ dùng thư viện miễn phí có license cho phép (ưu tiên shadcn/ui) và code tự viết.
3. Làm trên branch riêng: `git checkout -b ui-redesign`. **Commit sau mỗi màn hình** với message rõ ràng.
4. Không xóa file khi chưa hỏi. Không cài thêm thư viện lớn khi chưa nói rõ lý do.
5. Nếu thiếu thông tin (framework, luồng chính, màn hình quan trọng), hãy hỏi người dùng thay vì đoán.

## Công cụ / skill nên dùng (nếu đã cài)

- `frontend-design`: định hướng thẩm mỹ, typography, tránh giao diện "AI chung chung".
- `ui-ux-pro-max`: tạo design system (màu, font, style, guideline UX).
- `web-design-guidelines`: audit UI theo quy tắc accessibility/UX.
- Playwright (MCP hoặc skill): chụp màn hình để tự kiểm tra bằng mắt.
- shadcn/ui (kèm MCP nếu có): thư viện component miễn phí làm nền.
- Subagent `ui-reviewer` và `a11y-auditor` (xem phần cuối): review độc lập.

Nếu thiếu công cụ nào, hãy nói cho người dùng biết lệnh cài thay vì bỏ qua.

---

## Pha 1 — Audit (CHƯA sửa code)

1. Đọc cấu trúc project, xác định framework, thư viện UI, cách đang làm theme/CSS.
2. Liệt kê toàn bộ màn hình/route và các luồng chính (ví dụ: đăng nhập, đặt lịch tiêm, xem sổ tiêm, nhắc lịch, hồ sơ).
3. Chạy app, dùng Playwright chụp từng màn hình ở **mobile 390px** và **desktop 1440px**. Lưu vào `docs/ui-audit/`.
4. Viết `docs/ui-audit/REPORT.md`:
   - Danh sách vấn đề theo mức độ (Cao / Trung bình / Thấp)
   - Vấn đề về: bố cục, nhất quán, typography, màu, khoảng cách, form, trạng thái (loading/rỗng/lỗi), responsive, accessibility
   - Đề xuất thứ tự ưu tiên sửa các màn hình (luồng chính trước)
5. **Dừng, chờ duyệt.**

## Pha 2 — Design system

1. Dùng `ui-ux-pro-max` (và `frontend-design`) để tạo file `DESIGN.md` ở thư mục gốc gồm:
   - Bảng màu (primary, neutral, nền, viền) + màu trạng thái
   - Font (hỗ trợ đầy đủ dấu tiếng Việt), thang cỡ chữ, line-height
   - Spacing, bo góc, đổ bóng, kích thước nút và ô nhập
   - Quy tắc component: button, input, card, bảng, badge trạng thái, thông báo lỗi
2. Nguyên tắc riêng cho y tế (bắt buộc tuân thủ):
   - Tông xanh dương/xanh lá dịu, nền sáng, nhiều khoảng trắng, không lòe loẹt
   - Chữ nội dung tối thiểu **16px**; vùng bấm tối thiểu **44×44px**
   - Tương phản chữ/nền đạt tối thiểu **WCAG AA**
   - **Không dùng màu làm tín hiệu duy nhất**: trạng thái (đã tiêm / sắp đến hạn / quá hạn) phải có icon + chữ
   - Form ngắn gọn, nhãn rõ ràng, thông báo lỗi dễ hiểu và nói cách khắc phục
   - Hạn chế animation; không dùng hiệu ứng gây xao nhãng
   - Thông tin quan trọng (tên vắc xin, ngày tiêm, ngày hẹn) luôn nổi bật và dễ quét
3. Áp dụng theme vào cấu hình chung (Tailwind config / CSS variables / theme provider).
4. Thêm vào `CLAUDE.md` dòng: *"Mọi thay đổi UI phải tuân theo `DESIGN.md`. Chỉ sửa giao diện, không đổi logic."*
5. **Dừng, chờ duyệt** `DESIGN.md` và theme.

## Pha 3 — Làm lại từng màn hình

Lặp lại cho từng màn hình theo thứ tự ưu tiên trong `REPORT.md`:

1. Làm lại giao diện màn hình theo `DESIGN.md`, giữ nguyên logic và dữ liệu.
2. Xử lý đủ các trạng thái: loading, rỗng, lỗi, thành công.
3. Chụp lại bằng Playwright ở mobile 390px và desktop 1440px, tự đối chiếu với `DESIGN.md`, sửa lỗi lệch/xấu rồi chụp lại.
4. Chạy audit `web-design-guidelines` cho màn hình đó và sửa lỗi tìm thấy.
5. Gọi subagent `ui-reviewer` và `a11y-auditor` review, sửa theo góp ý.
6. Chạy test/lint/build của project để chắc chắn không hỏng gì.
7. Commit: `ui: redesign <tên màn hình>`.
8. Tóm tắt thay đổi trong 3-5 dòng và **chờ người dùng xác nhận** trước khi sang màn hình kế tiếp.

## Pha 4 — Rà soát toàn app

1. Kiểm tra tính nhất quán giữa các màn hình (font, màu, khoảng cách, component).
2. Chạy lại audit toàn app, cập nhật `docs/ui-audit/REPORT.md` (trước/sau).
3. Kiểm tra bằng bàn phím (Tab, focus rõ ràng), nhãn form, `alt` của hình ảnh, thứ tự đọc.
4. Kiểm tra build production và hiệu năng cơ bản (ảnh, font tải chậm).
5. Tóm tắt kết quả và liệt kê việc còn lại.

---

## Subagent gợi ý (tạo trong `.claude/agents/`)

### `.claude/agents/ui-reviewer.md`

```markdown
---
name: ui-reviewer
description: Review giao diện sau khi sửa. Chỉ đọc và chụp ảnh, không sửa code.
tools: Read, Grep, Glob, Bash
---
Bạn là chuyên gia UI/UX cho ứng dụng y tế. Đọc DESIGN.md, chụp màn hình bằng Playwright
(mobile 390px và desktop 1440px), rồi nhận xét: bố cục, thẩm mỹ, nhất quán, độ rõ ràng
của thông tin quan trọng, tuân thủ DESIGN.md. Trả về danh sách vấn đề theo mức độ, kèm gợi ý
sửa cụ thể. Không sửa code.
```

### `.claude/agents/a11y-auditor.md`

```markdown
---
name: a11y-auditor
description: Kiểm tra accessibility của màn hình vừa sửa. Chỉ đọc, không sửa code.
tools: Read, Grep, Glob, Bash
---
Bạn là chuyên gia accessibility. Kiểm tra: tương phản màu (WCAG AA), cỡ chữ tối thiểu 16px,
vùng bấm tối thiểu 44x44px, nhãn form, điều hướng bàn phím và focus, không dùng màu làm
tín hiệu duy nhất, alt ảnh, cấu trúc heading. Trả về danh sách lỗi theo mức độ và cách sửa.
Không sửa code.
```

---

## Cách bắt đầu

Mở Claude Code trong thư mục project và gõ:

> Đọc `UI_REDESIGN.md` và bắt đầu từ Pha 1. Dừng sau mỗi pha để mình duyệt.

## Pha 3b — Làm lại Admin/Staff theo desktop-first (2026-11-12)

Lý do: các màn admin/staff đã làm ở Pha 3 theo mobile-first (một cột, thẻ rời, 448px) — không hợp vì họ chỉ dùng desktop. Tiêu chí mới: `DESIGN.md` §10. Chỉ đổi giao diện, không đổi logic. Chụp 1440 + 1280, kiểm tra 1024 không vỡ (admin/staff **không** cần chụp 390). Sau mỗi màn: lint + test + build, dừng chờ user xác nhận.

0. Nền tảng dùng chung: `PageContainer` (wide/form), `PageHeader`, `FormCard` + `FormSection`, `Field` (tách khỏi BatchIntake), `StickyActionBar`; `AppShell` đổi breakpoint sidebar admin/staff sang `lg`, bỏ `max-w-5xl` cứng (kiểm tra lại công dân 390/1440).
1. Nhập lô (một thẻ, 4 nhóm h2, lưới 2 cột) → 2. Công suất (form trái + lịch sử bảng phải) → 3. Danh mục vắc xin (bảng) → 4. Tồn kho (bảng) → 5. Tổng quan → 6. Hàng đợi hôm nay → 7. Ghi nhận tiêm (panel tóm tắt, **giữ nguyên** bộ lọc lô quá hạn C15 và guard) → 8. Đính chính (giữ nhóm nội tuyến, chỉ đổi bề rộng).
