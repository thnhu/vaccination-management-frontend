# Frontend Completion Progress Tracker

Tracks remaining frontend work identified in the 2026-07-28 audit (see conversation / `advisor-agent-plan.md`, `api-contract.md`, `vx_persona_journey.md` etc. for source requirements). Check items off as they're completed. Update this file whenever a task starts or finishes.

Legend: `[ ]` not started · `[~]` in progress · `[x]` done

## TRANG CÔNG KHAI (branch `homepage`, kế hoạch `PUBLIC_SITE_PLAN.md`, bắt đầu 2026-11-12)

- [x] P0 — research VNVC/Long Châu, plan, ghi C20–C22
- [x] P1 — FE với API sẵn có: `PublicLayout` + trang chủ `/` (`284e7ef`) · `/vaccines` + `/citizen/vaccines` dùng chung `VaccineBrowser` (`f549be3`) · `/vaccines/:id` (`c8751d0`) · `/facilities` (`1f842b6`)
- [x] P2 — BE (`e18eb25` + `06959ae`, nhánh BE `feature/public-catalog`, **đã push**; kèm sửa C23 lộ lô)
- [~] P3 — FE nối dữ liệu mới: [x] chi tiết vắc xin kiểu VNVC + giá/nơi tiêm + "Đặt lịch tại đây" chọn sẵn cơ sở, thẻ có giá/nước SX/tuổi (`c6f5a91`) · [x] `/facilities/:id` (chưa commit) · [x] form admin: nội dung vắc xin + NSX từ `GET /manufacturers` (`15b9b46`), giờ mở cửa ở `CapacityConfig` (chưa commit)
- [~] P4 — [x] title/meta description/favicon + quét axe 11 URL × 2 viewport sạch (sửa `label-content-name-mismatch` ở nút "Đặt lịch tại đây"; chưa commit) · [ ] nội dung y khoa cần người chuyên môn duyệt · [ ] `seed.sql` thêm cột mới (BE, hỏi user) · [ ] kiểm tra bằng trình đọc màn hình thật

### ▶ SESSION SAU BẮT ĐẦU TỪ ĐÂY (ghi 2026-11-12)
Trạng thái: FE `homepage` = `c6f5a91` (đã push). BE `feature/public-catalog` = `06959ae` (đã push), tách từ `fix/auditor-and-appointment-auth` = `d5d2dbb` (đã push). Chưa merge/PR. Docker BE local đang chạy code `feature/public-catalog`; DB local đã nạp `seed-catalog-demo.sql` (Bexsero id 20007 + nội dung 5 vắc xin + lô còn hạn ở 3 cơ sở).

Việc tiếp theo, theo thứ tự (mỗi màn: làm → chụp 390/1440 + axe → lint/test/build → báo user → chờ "ok commit push"):
1. **`/facilities/:id`** — trang chi tiết cơ sở: địa chỉ, giờ mở cửa, SĐT, chỉ đường, danh sách vắc xin đang có + giá (`GET /facilities/{id}/vaccines`, chưa có hàm FE — thêm vào `lib/api/facilities.ts`), mỗi vắc xin có "Đặt lịch tại đây" (`/citizen/book?vaccineId=&facilityId=`). Cho thẻ ở `/facilities` link sang trang này. Id không phải số → "không tìm thấy" không gọi BE; BE cũ không có endpoint → ẩn khối vắc xin.
2. **Form admin** (`routes/admin/VaccineCatalog.tsx`, desktop theo `DESIGN.md` §10): nhập nhà SX (`manufacturerId` — chưa có `GET /manufacturers` ở BE, C4: cần quyết thêm GET hay nhập tay), mô tả, tuổi min/max (tháng), đường tiêm, chống chỉ định, thận trọng, tương tác, tác dụng phụ, bảo quản, phác đồ theo nhóm tuổi (`PATCH /vaccines/{id}`, chuỗi rỗng = xóa; lỗi 2008/2009). Giờ mở cửa cơ sở (`PATCH /facilities/{id}` `openingHours`) — xem nên đặt ở `CapacityConfig` hay trang tài khoản admin.
3. **P4:** nội dung y khoa trong `seed-catalog-demo.sql` là mẫu tự viết, **cần người chuyên môn duyệt** trước khi dùng thật; `seed.sql` chưa có cột mới; title/meta; rà a11y toàn bộ trang công khai.
4. **BE (hỏi user trước):** 10 test cũ lỗi từ trước ở `AuthControllerTest`/`AuthServiceTest`/`AppointmentServiceTest` (chưa cập nhật theo C16/C18); tuổi âm ở `PATCH /vaccines` trả 500 (C11); mở PR/merge `fix/auditor-and-appointment-auth` → `feature/public-catalog` → `main`.
5. Sau đó quay lại UI redesign (branch `ui-redesign`): màn Citizen Vaccines đã được thay bằng `VaccineBrowser`; màn kế tiếp là **Book**.

Ghi chú công cụ: commit bằng `git commit -F <file>` (PowerShell 5.1 làm hỏng dấu `"` trong message nhiều dòng); script có tiếng Việt viết bằng Node, không bằng `.ps1` (PS 5.1 đọc UTF-8 không BOM thành ANSI). Script chụp/axe: `shot.cjs` dùng `playwright-core` + `@axe-core/playwright` ở scratchpad session cũ `…\fcd859f6-…\scratchpad\node_modules` và chrome của `ms-playwright/chromium-1228`.

## UI REDESIGN (branch `ui-redesign`, kế hoạch `UI_REDESIGN.md`, cập nhật 2026-11-11)

Chỉ sửa giao diện, theo `DESIGN.md`. Chưa merge vào `main`, chưa push.

- [x] Pha 1 — audit (`docs/ui-audit/REPORT.md`, ảnh trước ở `docs/ui-audit/`)
- [x] Pha 2 — `DESIGN.md` + theme (Be Vietnam Pro, token màu ngữ nghĩa, accent xanh dương)
- Pha 3 — từng màn (mỗi màn: chụp mobile 390 + desktop 1440 → `ui-reviewer` + `a11y-auditor` → sửa → lint/build/test → commit):
  - [x] `/login`, `/register` (`20bcffe`, `d08df89`, `53faf84`): lỗi theo từng ô + chuyển focus, kiểm tra SĐT/mật khẩu phía client ở login, `<title>` riêng, `<main>`, nút 48px
  - [x] Citizen Home (`6bfdfe3`): `StatusBadge`/`Badge` icon + chữ + màu, thẻ dose-row, loading skeleton, rỗng, lỗi có "Thử lại", dùng `Link` thay `button`
  - [x] Citizen Vaccines (thay bằng `VaccineBrowser`), Book (`0bc4d6a`): 2 cột + tóm tắt dính ở ≥1280px, thẻ cơ sở có địa chỉ/giờ mở cửa, màn thành công dạng dose row
  - [x] Appointments: chia nhóm "Sắp tới" / "Đã tiêm và đã hủy", nút Đặt lịch tiêm, cảnh báo lịch quá ngày hẹn (chỉ hiển thị)
  - [x] History → "Sổ tiêm": tóm tắt, mũi hợp lệ trước, bản ghi vô hiệu gập lại; sửa `aria-label` trên `<time>`
  - [x] Profile: 2 thẻ cạnh nhau ở desktop, tỉnh/thành là danh sách chọn (đổi tỉnh xóa mã phường); phường/xã vẫn nhập mã (BE chưa có endpoint liệt kê phường theo tỉnh)
  - [ ] Còn lại theo thứ tự: Advisor → Staff (Queue, Record 3 bước, Correction) → Admin (Overview, Inventory, Batch intake, Capacity, Vaccine catalog)
  - [ ] Pha 4 — rà soát toàn app, cập nhật REPORT.md (trước/sau). Ảnh sau: `docs/ui-audit/after/`
- Đã quyết: dùng `lucide-react` làm bộ icon (không cài shadcn/ui).
- Thay đổi dùng chung cần để ý khi làm màn tiếp: `StatusBadge` (đổi `EXPIRED` sang màu nguy hiểm, `NO_SHOW` sang trung tính), `LoadingState` (skeleton, prop `rows`), `ErrorBanner` (có icon), `FieldError` (mới), quy tắc `:focus-visible` toàn cục nằm trong `@layer base` (`src/index.css`).
- Thay đổi hành vi nhỏ ngoài giao diện (đã báo user): login kiểm tra SĐT/mật khẩu trước khi gọi API; Home hiện lỗi + "Thử lại" thay vì nuốt lỗi.
- Chưa quyết: tự đánh dấu "Quá hạn" cho lịch hẹn đã qua ngày nhưng còn `SCHEDULED` (logic); lời chào kèm tên (cần gọi API hồ sơ); nút "Đặt lịch tiêm" ở Home đang trỏ `/citizen/vaccines`.
- Ghi chú công cụ: Playwright không nằm trong project; script chụp nằm ở scratchpad (cài `playwright-core` + `@axe-core/playwright` ngoài repo, dùng `chrome.exe` của `~/AppData/Local/ms-playwright/chromium-1228`). Chụp citizen cần BE chạy + seed (`0903000001`/`password`).

## VIỆC CÒN LẠI (cập nhật cuối session 2026-11-06)

Trạng thái: FE xong M1–M6 và README/lint/contract của M7; 11 commit đã push (`main` = `f543090`+). Chỉ còn các việc dưới đây.

### Cần quyết định của chủ dự án (chặn)
- **Sửa BE (repo đang tạm dừng, không tự làm):** ưu tiên **C15** (BE cho ghi nhận tiêm bằng lô hết hạn — lỗi an toàn), sau đó C11/C12 (validation và đường dẫn lạ trả 500), C4/C13 (thiếu `/diseases`, `/manufacturers`, `/suppliers`, `POST /facilities`, retrospective). Thêm: C14 (JWT/login không có id người dùng — FE đang gọi thêm `/citizens/me`).
- **Commit BE:** nhánh `fix/auditor-and-appointment-auth` (C9, C10, C3) vẫn **chưa commit**; kèm `Dockerfile`, `docker-compose.yml`, `.env.example`, `.dockerignore` chưa track.
- **Host BE + SQL Server** (Azure SQL hoãn) và CORS/reverse proxy (U3) — chặn toàn bộ M7 deploy.

### Việc FE còn lại (không bị chặn)
- Test cho trang/flow (form đặt lịch, luồng ghi nhận tiêm); gắn CI chạy `lint` + `test` + `build`.
- Kiểm tra bằng trình đọc màn hình và bằng bàn phím từng hộp thoại; đo tương phản bằng công cụ; giảm `text-xs` (~84 chỗ).
- Walkthrough còn chưa phủ: xác nhận thật của thu hồi lô/đính chính/hủy lịch (mới mở hộp thoại), race condition slot cuối (5.10), refresh giữa bước 2/3 luồng ghi nhận tiêm, advisor gọi LLM thật.
- Một số trang còn dùng text "Chưa có…" tự viết thay vì `EmptyState` (Home, AdvisorChat, timeline).
- Dọn dữ liệu thử trong DB Docker local (lô `BATCH-M4-001`, `SMOKE…`, bản ghi tiêm thử — gồm một bản ghi dùng lô hết hạn): chạy lại seed hoặc `docker compose down -v`.

### Khi BE đổi — gỡ workaround ở FE
- C4: xóa cờ `catalogMissing` (`BatchIntake`) và `diseasesMissing` (`VaccineCatalog`); bật lại UI retrospective/tạo facility (hàm API đã có, comment `BE gap`).
- C14: bỏ lời gọi `/citizens/me` ở `LoginPage` nếu BE trả `userId`.
- C15: giữ bộ lọc lô quá hạn ở `BatchSelectStep` làm lớp phòng thêm.
- C11/C12: `isEndpointMissing` đang coi mọi 500 là "thiếu endpoint" — thu hẹp lại khi BE trả đúng 404.

### Deploy (hoãn)
Thay `REPLACE-WITH-BE-HOST` trong `vercel.json`, import repo vào Vercel, đặt `VITE_API_URL` nếu cần, kiểm tra SPA rewrite.

## Phase 0 — Shared foundations
- [x] `src/lib/api/diseases.ts` — list/create/update
- [x] `src/lib/api/manufacturers.ts` — list/create/update
- [x] `src/lib/api/suppliers.ts` — list/create/update
- [x] `records.ts`: add `recordRetrospective()` → `POST /vaccination-records/retrospective`
- [x] `src/components/domain/AdminUnitPicker.tsx` — plain province/ward code entry (not a cascading fetch — no lookup endpoint exists in `api-contract.md`; swap for a real cascading select if one is added)
- [x] `src/components/domain/CapacityTimeline.tsx` — capacity effective-date history (renders whatever entries it's given; backend has no list-all-history endpoint, so `CapacityConfig` only has the current entry + entries added this session)
- [x] `errorMessages.ts` — already covered the full error-code table, no change needed

## Phase 1 — Staff vaccination recording (highest priority)
- [x] `routes/staff/TodayQueue.tsx`
- [x] `flows/record-vaccination/VerifyPatientStep.tsx` — note: `/appointments/today` returns `AppointmentSummary`, not the fuller `AppointmentResponse`, so citizen name isn't available; staff must verify identity in person
- [x] `flows/record-vaccination/BatchSelectStep.tsx` — facility resolved by matching `facilityName` (no `facilityId` on `AppointmentSummary`)
- [x] `flows/record-vaccination/RecordVaccinationStep.tsx`
- [x] `routes/staff/RecordCorrection.tsx` — citizen lookup is by raw numeric ID (no citizen search-by-name/phone endpoint exists)

## Phase 2 — Remaining citizen pages
- [x] `routes/citizen/MyAppointments.tsx`
- [x] `routes/citizen/VaccinationHistory.tsx`
- [x] `routes/citizen/MyProfile.tsx`
- [x] `routes/citizen/AdvisorChat.tsx`

## Phase 3 — Facility Admin
- [x] `routes/admin/VaccineCatalog.tsx`
- [x] `routes/admin/BatchIntake.tsx`
- [x] `routes/admin/InventoryDashboard.tsx` — recall requires typing the batch number to confirm
- [x] `routes/admin/CapacityConfig.tsx`
- [x] `routes/admin/Overview.tsx` — stat tiles + FEFO/recall warnings, no charting lib added

## Phase 3.5 — Integration with real BE (2026-11-06) — xong ở M1–M4
- [x] `client.ts`: baseURL `/api` (Vite proxy in dev, Vercel rewrite in prod); reads `res.data.result` (BE envelope is `{code,message,result}`, NOT `data`)
- [x] `BatchStatus` = `ACTIVE | DEPLETED | EXPIRED | RECALLED` (BE uses DEPLETED)
- [x] `npm run build` passes clean; `scripts/smoke.mjs` runs 46/54 against local Docker BE
- [x] **Interceptor 401 must skip `/auth/login` and `/auth/register`** (wrong password currently reloads the page) — C5
- [x] **Client-side validation** for dates / required fields: BE returns 500/9999 for DTO validation errors (C11)
- [x] **Graceful degrade** for endpoints the BE lacks (C4/C13): `/diseases`, `/manufacturers`, `/suppliers`, `POST /facilities`, `POST /vaccination-records/retrospective` → VaccineCatalog/BatchIntake/facility-create must not break; BE returns 500 (not 404) for unknown paths so detect by failure, not status
- [x] **Browser walkthrough of every page against the live local BE** — never done; only API-level checks exist
- [x] Remove/hide `recordRetrospective` usage until BE implements it

## Kế hoạch hoàn thiện FE theo mốc (lập 2026-11-06)

Mục tiêu session: đưa FE từ "build pass" đến "dùng được trọn vẹn trên trình duyệt với BE local, sẵn sàng deploy Vercel". Không sửa BE (D2); mọi workaround ghi comment tại chỗ gọi + 1 dòng trong `FE_BE_INTEGRATION.md`. Mỗi mốc kết thúc bằng `npx tsc --noEmit` + `npm run build` + commit riêng (hỏi user trước khi commit/push).

### M1 — Nền tảng client chịu lỗi (chặn mọi mốc sau)
- [x] `client.ts`: interceptor 401 bỏ qua `/auth/login`, `/auth/register` (C5); chỉ redirect khi đang có token
- [x] `errorMessages.ts`: `apiErrorMessage(err)` + `getApiErrorCode(err)` đọc được `{code,message}` (Spring Security) lẫn `ApiResponse`; fallback tiếng Việt cho 500/9999 và mất mạng (C6, C11)
- [x] Helper `isEndpointMissing(err)` (BE trả 500 thay vì 404 cho path lạ — C12): coi lỗi 5xx khi tải danh mục là "chưa hỗ trợ"
- [x] Component dùng chung (`src/components/ui/`) `ErrorBanner` / `EmptyState` / `LoadingState` để các trang đồng nhất
- **Xong khi:** đăng nhập sai hiện lỗi tiếng Việt, không reload trang.
- **Trạng thái M1 (2026-11-06):** code xong, `tsc` + `build` pass; 12 trang đã chuyển sang `apiErrorMessage`. **Chưa kiểm chứng trên trình duyệt** (BE Docker đang tắt) — kiểm ở M4. Còn lại: dùng `EmptyState`/`LoadingState` ở các trang (làm dần ở M4/M5). Sửa kèm: `CapacityConfig` so 409 với HTTP status (trước đây so với mã body nên không bao giờ chạy); `BookAppointment` không còn coi lỗi mất mạng là race condition.
- **Phát hiện cho M7:** `npm run lint` lỗi vì thiếu `eslint.config.js` (ESLint 9 flat config).

### M2 — Validate client-side (C11)
- [x] `src/lib/utils/validators.ts`: ngày không ở quá khứ, ngày hết hạn > ngày sản xuất, SĐT VN, trường bắt buộc, số dương
- [x] Áp vào: Register, BookAppointment, BatchIntake, VaccineCatalog (vaccine/dose schedule), CapacityConfig, RecordVaccinationStep, RecordCorrection
- **Xong khi:** không còn form nào có thể gửi payload mà BE sẽ trả 500/9999 do validation.
- **Trạng thái M2 (2026-11-06):** code xong, `tsc` + `build` pass, chưa thử trên trình duyệt. Đã áp: Register (tên/SĐT 10–15 số/mật khẩu ≥8/email), Login (trim SĐT), BookAppointment (ngày không quá khứ, tính theo giờ local), BatchIntake (số lượng nguyên dương, NSX không tương lai, hạn dùng chưa qua và sau NSX, giá ≥ 0), CapacityConfig (slot nguyên dương), VaccineCatalog (số mũi nguyên dương, số ngày ≥ 0), RecordCorrection (mã công dân nguyên dương). MyProfile, RecordVaccinationStep không có input rủi ro. Sửa kèm: `toISOString()` cho ngày mặc định/`min` là ngày UTC (lùi 1 ngày vào buổi sáng giờ VN) → thay bằng `todayLocal()`. Không dùng được ở M2: tên vaccine dài tối đa và ràng buộc khác của BE vì chưa rõ — bổ sung nếu M4 gặp 500/9999.

### M3 — Degrade khi BE thiếu endpoint (C4, C13)
- [x] VaccineCatalog: không có `/diseases` → ẩn phần gán bệnh, vẫn tạo/sửa vaccine được
- [x] BatchIntake: không có `/manufacturers`, `/suppliers` → nhập ID tay hoặc ẩn trường tùy chọn, kèm thông báo
- [x] Facility: ẩn nút "Tạo cơ sở" (không có `POST /facilities`)
- [x] Ẩn mọi UI dùng `recordRetrospective` (giữ hàm API, không gọi)
- [x] Mỗi chỗ có comment `// BE gap C4/C13` để gỡ khi BE bổ sung
- **Xong khi:** mở mọi trang admin với BE hiện tại không thấy lỗi vỡ trang.
- **Trạng thái M3 (2026-11-06):** code xong, `tsc` + `build` pass, chưa thử trên trình duyệt. Phát hiện: cả hai trang dùng `Promise.all` nên thiếu `/diseases` hoặc `/manufacturers`/`/suppliers` làm hỏng cả trang (BatchIntake không nhập được lô). Đã tách tải danh mục tùy chọn ra riêng, dùng `isEndpointMissing`, hiện ghi chú thay cho picker. `createFacility`/`recordRetrospective` không có UI nào gọi nên chỉ thêm comment `BE gap`. Gỡ workaround: xóa `catalogMissing` (BatchIntake) và `diseasesMissing` (VaccineCatalog) khi BE có endpoint. Lưu ý: `isEndpointMissing` coi mọi 500 là 'thiếu endpoint' nên lỗi BE thật ở các endpoint này cũng bị ẩn — chấp nhận tạm vì C12.

### M4 — Walkthrough trình duyệt theo role (phát hiện lỗi thật)
Chạy Docker BE + `npm run dev`; đi từng luồng, ghi lỗi vào bảng dưới và sửa ngay.
- [x] Auth: login/logout/register, redirect theo role, route guard sai role
- [x] CITIZEN: Home, VaccineList, BookAppointment, MyAppointments (hủy), VaccinationHistory, MyProfile, AdvisorChat
- [x] STAFF: TodayQueue → 3 bước ghi nhận tiêm (state qua `recordFlowStorage`, refresh giữa chừng), RecordCorrection
- [x] ADMIN: Overview, VaccineCatalog, BatchIntake, InventoryDashboard (thu hồi), CapacityConfig
- [x] Đối chiếu field thực tế với `src/lib/types` (C7: `doseNumber`, `receivedDate`, `facilityId` ở AppointmentSummary)
- **Trạng thái M4 (2026-11-06):** walkthrough bằng Playwright + Chrome (script ở thư mục tạm, không nằm trong repo) với BE Docker thật. Đã đi hết: login/guard 3 role; citizen đặt lịch (cả nhánh 4003 đã có lịch), xem lịch hẹn, lịch sử, hồ sơ, advisor FAQ; staff hàng đợi → 3 bước ghi nhận tiêm → trừ tồn kho, đính chính (tìm bản ghi); admin nhập lô (+validate), tồn kho, thu hồi (hộp xác nhận gõ số lô), công suất (lịch sử effective_from), danh mục vaccine. Mobile 390px không tràn ngang. **Chưa kiểm:** xác nhận thật thu hồi/đính chính/hủy lịch (mới mở hộp thoại), race condition slot cuối (5.10), refresh giữa chừng bước 2/3 của luồng ghi nhận, advisor gọi LLM thật.
- **Xong khi:** mỗi role đi hết luồng chính không lỗi console; danh sách lỗi tìm được đã sửa hoặc ghi vào `FE_BE_INTEGRATION.md`.

| Ngày | Role/Trang | Lỗi | Trạng thái |
|---|---|---|---|
| 2026-11-06 | CITIZEN / history, book | `userId` lấy từ JWT `sub` = **số điện thoại**, không phải id công dân → `GET /citizens/0903…/vaccination-records` 403; BookAppointment cũng hỏng theo (C14) | Đã sửa: lấy `userId` từ `GET /citizens/me` lúc login, lưu `localStorage.userId` |
| 2026-11-06 | CITIZEN+STAFF / lịch sử, đính chính | Mọi bản ghi VALID đều bị gắn nhãn "bản đính chính" | Đã sửa trong `RecordLineage` |
| 2026-11-06 | STAFF / BatchSelectStep | Lô quá hạn vẫn `ACTIVE` ở BE nên vẫn được chọn để tiêm (C15) | Đã sửa phía FE: lọc `expiryDate >= hôm nay`; BE vẫn cần job/kiểm tra hết hạn |
| 2026-11-06 | CITIZEN / BookAppointment | Màn thành công ghi "Đang chờ xác nhận" trong khi không còn bước xác nhận | Đổi thành "Đã đặt lịch" |
| 2026-11-06 | ADMIN / VaccineCatalog, BatchIntake | 500 từ `/diseases`, `/manufacturers`, `/suppliers` ở console (dự kiến, C4) | Giao diện degrade đúng; còn lỗi đỏ trong console |
| 2026-11-06 | cả 3 role | Phân quyền route đúng (sai role → `/unauthorized`); đăng nhập sai hiện lỗi, không reload | OK |

### M5 — Chất lượng UX & accessibility (persona người cao tuổi, xem `vx_persona_journey.md`)
- [x] Cỡ chữ gốc 18px (`html` 112.5%), `text-gray-400` → `gray-500` (đạt AA), vùng bấm ≥ 44px trên thiết bị cảm ứng
- [x] Focus ring 3px toàn cục, `role="alert"` cho lỗi, mọi ô nhập đều có nhãn (`htmlFor`/`aria-label`; kiểm bằng script duyệt DOM: 0 ô thiếu nhãn, 0 id trùng ở 9 trang). **Chưa thử** điều hướng bàn phím từng hộp thoại và trình đọc màn hình
- [x] Trạng thái chung: lỗi → `ErrorBanner` (13 trang), loading → `LoadingState` (thay toàn bộ skeleton, 0 `animate-pulse` còn lại), danh sách rỗng chính → `EmptyState`; nút gửi đều `disabled` khi đang gửi
- [x] Responsive: sidebar thành thanh Menu trên màn < md (kiểm bằng ảnh chụp 390px cho citizen và admin)
- [x] Rà soát hành động rủi ro cao: hủy lịch (lý do bắt buộc), vô hiệu hóa bản ghi (lý do bắt buộc), thu hồi lô (gõ số lô). Không có hành động hủy/xóa nào khác

- **Trạng thái M5 (2026-11-06):** `tsc` + `build` pass, walkthrough 3 role chạy lại không lỗi mới. Đính chính nhận định ở M4: màn mobile **không** ổn dù không tràn ngang — sidebar 224px cố định chiếm gần nửa màn 390px; đã sửa bằng thanh Menu. Sửa kèm: nhãn trạng thái (`StatusBadge`) sang tiếng Việt thay cho enum in hoa (Đã đặt lịch/Đã tiêm/Hợp lệ…); bỏ chữ kỹ thuật (`created_by`, `correction_reason`, "VALID → INVALID") khỏi trang lịch sử của công dân; header trang cho phép xuống dòng. **Cập nhật cuối M5:** đã làm nốt `htmlFor` và trạng thái chung (commit sau). Placeholder 'Citizen ID (user_id)' đổi thành 'mã công dân'. **Chưa làm:** kiểm tra bằng trình đọc màn hình; đo tương phản bằng công cụ (chỉ nâng gray-400→500 theo ước lượng); `text-xs` vẫn dùng ~84 chỗ (nhãn phụ).

### M6 — Tự động hóa kiểm thử (tùy chọn, sau M4)
- [x] vitest + React Testing Library (`npm test`): `validators`, `errorMessages`, `client` (bóc envelope, Bearer, interceptor 401 gồm ngoại lệ login/register), `ProtectedRoute`, `authStore` — 5 file, 35 test
- [~] Giữ `scripts/smoke.mjs` làm kiểm tra API (việc lặp lại, không có điểm kết thúc); ghi lại kết quả sau mỗi lần BE đổi (đã chạy lại 2026-11-06 sau M1–M5: 48/55, 7 fail đều là lỗi BE đã biết)

- **Trạng thái M6 (2026-11-06):** `npm test` pass 35/35, `tsc` + `build` pass (file test nằm trong `src/`, import tường minh từ `vitest` nên không cần types toàn cục). Đã kiểm tra test có bắt được lỗi: bỏ ngoại lệ `/auth/*` khỏi interceptor → 2 test fail; đổi `todayLocal()` sang UTC → fail dưới `TZ=UTC` (setup ghim `TZ=Asia/Ho_Chi_Minh` để CI chạy giống máy dev). **Chưa có:** test cho trang/flow (form đặt lịch, luồng ghi nhận tiêm), chưa gắn CI; walkthrough trình duyệt vẫn là thủ công (script Playwright nằm ngoài repo).

### M7 — Sẵn sàng deploy  _(HOÃN theo yêu cầu 2026-11-06: chưa cần deploy; mục lint/contract vẫn làm được độc lập khi cần)_
- [x] `npm run lint` sạch (đã thêm `eslint.config.js` flat config; 69 file, 0 lỗi, đã thử file có lỗi để chắc lint chạy thật); `npm run build` sạch; kiểm tra bundle không chứa secret
- [ ] `vercel.json`: thay `REPLACE-WITH-BE-HOST` khi user chọn host BE (đang chặn — U3/host chưa quyết)
- [ ] Import repo vào Vercel, đặt `VITE_API_URL` nếu cần, kiểm tra SPA rewrite (refresh ở route con)
- [x] Cập nhật `api-contract.md`: envelope `{code,message,result}`, base URL có `/vaccination`, ghi chú trỏ về `FE_BE_INTEGRATION.md` (đã thêm `README.md` hướng dẫn chạy ở gốc repo)

### Thứ tự & phụ thuộc
M1 → (M2, M3 song song) → M4 → M5 → M6 → M7. M1 làm trước vì M2–M4 đều dùng lớp xử lý lỗi. M7 phụ thuộc quyết định host BE của user.

### Phụ thuộc BE (không chặn FE, gỡ workaround khi có)
C4/C13 endpoint thiếu · C11/C12 mã lỗi validation/404 · U5 endpoint tra cứu citizen / đơn vị hành chính / lịch sử capacity.

## Phase 4 — Polish (đã gộp vào M5/M6 ở trên)
- [x] Accessibility pass (large text/contrast, keyboard focus) for elderly persona — xong ở M5 (còn kiểm tra trình đọc màn hình/bàn phím từng hộp thoại, xem danh sách bên dưới)
- [x] Confirm all high-consequence actions (cancel/invalidate/recall) have friction/confirmation — done for recall (typed confirmation) and cancel/invalidate (mandatory reason); revisit once real usage surfaces more high-risk actions
- [x] Optional: add vitest + React Testing Library — xong ở M6

## Verification done so far
- `npx tsc --noEmit` — passes clean
- `npm run build` — passes clean (fixed 2026-11-06: installed `@types/node`, `DEPLETED` enum)
- `npm run dev` — starts cleanly, serves at `localhost:5173`
- **Not yet done:** browser walkthrough of the screens. A live BE now exists (Docker, see `FE_BE_INTEGRATION.md`), so this is unblocked.

## Notes / decisions log
- 2026-07-28: Audit completed, plan drafted. No new form/validation/i18n/charting libraries added — stayed consistent with the existing raw-`useState` form pattern.
- 2026-07-28: Phases 0–3 implemented in one pass. Several genuine gaps in `api-contract.md` surfaced during implementation (no administrative-unit lookup endpoint, no citizen search endpoint, `AppointmentSummary` missing FK ids, no capacity-history list endpoint) — worked around pragmatically rather than inventing endpoints; each workaround is commented at its call site and listed above.

### UI REDESIGN — Pha 3b: admin/staff desktop-first (2026-11-12)
- Quyết định: admin/staff chỉ dùng desktop (`DESIGN.md` §10). Các commit redesign admin/staff trước đó (overview → catalog) là mobile-first, **cần làm lại**.
- Code xong, chờ user xem trên trình duyệt: [x] FormSection + AppShell (admin/staff max-w-7xl) · [x] Nhập lô · [x] Công suất · [x] Danh mục vắc xin · [x] Tồn kho (BatchTable) · [x] Tổng quan · [x] Hàng đợi · [x] Ghi nhận tiêm (FlowLayout + panel tóm tắt) · [x] Đính chính. Chưa chụp ảnh 1440/1280 bằng Playwright; luồng ghi tiêm chưa thử với dữ liệu thật. `BatchCard` không còn nơi dùng.
