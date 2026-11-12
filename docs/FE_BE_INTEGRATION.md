# Kế hoạch kết nối Frontend ↔ Backend

**Ngày lập:** 2026-11-06
**BE:** `D:\vaccination-management-system` (Spring Boot, đã chạy và test độc lập thành công)
**FE:** `D:\vaccination-system-frontend` (React + Vite, chưa từng chạy với BE thật)

Tài liệu này ghi: trạng thái hiện tại, các điểm xung đột FE↔BE, các điều chưa chốt, và kế hoạch chia nhỏ. Cập nhật file này khi xong từng bước.

Legend: `[ ]` chưa làm · `[~]` đang làm · `[x]` xong

---

> **Trạng thái cuối session 2026-11-06:** các bước 3–7 của FE đã xong (trừ deploy). Việc còn lại và các quyết định đang chờ nằm ở `FRONTEND_PROGRESS.md` mục "VIỆC CÒN LẠI". Lệch mới phát hiện: C14, C15.

---

## 1. Quyết định đã chốt

| # | Quyết định | Ngày |
|---|---|---|
| D1 | BE đã được test độc lập (qua `test-requests.http`), chạy thành công. Bước kiểm tra BE coi như xong. | 2026-11-06 |
| D2 | **Chưa sửa BE.** Mọi việc trước mắt làm ở phía FE. Các lệch được ghi ở mục 3–4 để quyết định sau. | 2026-11-06 |
| D3 | Gom toàn bộ tài liệu markdown của dự án FE vào thư mục `docs/`. | 2026-11-06 |
| D4 | Deploy FE bằng **Vercel** (nhanh nhất, rewrite `/api` sang BE nên không cần CORS ở BE). Firebase Hosting đã cân nhắc: không proxy được sang BE ngoài nên bắt buộc BE thêm CORS. | 2026-11-06 |
| D5 | BE là sự thật khi lệch contract: `BatchStatus` dùng `DEPLETED` (không phải `EXHAUSTED`). FE đã sửa theo. | 2026-11-06 |

| D6 | Chạy local bằng Docker trước (`docker-compose.yml` ở gốc BE: SQL Server + BE). Public URL (Azure SQL hoặc khác) để sau; chuyển đổi chỉ cần đổi biến môi trường và chạy lại seed. | 2026-11-06 |
| D7 | Envelope response của BE là `{code, message, result}`, không phải `{success, data, timestamp}` như `api-contract.md`. FE đã sửa theo BE. | 2026-11-06 |

### Chạy local bằng Docker
```
cd D:accination-management-system
copy .env.example .env        # điền DB_SA_PASSWORD, JWT_SECRET, ANTHROPIC_API_KEY
docker compose up -d --build  # SQL Server + BE (cổng 8080, context /vaccination)
docker compose run --rm seed  # nạp seed.sql (sau khi BE đã tạo bảng)
cd D:accination-system-frontend && npm run dev   # FE ở :5173, proxy /api -> BE
```
Tài khoản seed (mật khẩu `password`): ADMIN `0901000001`, STAFF `0902000001`, CITIZEN `0903000001`.

### Trạng thái deploy
- [x] Git khởi tạo, commit đầu tiên (local)
- [x] Bước 3 xong: `client.ts` dùng `/api`, proxy dev trong `vite.config.ts`, `.env.example`, `vercel.json`
- [x] `npm run build` pass (đã cài `@types/node`, sửa `DEPLETED`)
- [x] Docker local chạy được; login thật qua proxy Vite thành công (ADMIN/STAFF/CITIZEN)
- [x] Smoke test script chạy (kết quả ở mục 6)
- [x] Repo GitHub: https://github.com/thnhu/vaccination-management-frontend.git — đã push `main` (2026-11-06)
- [ ] **Chọn nơi host BE + SQL Server** — chưa quyết, đang chặn deploy thật
- [ ] Thay `REPLACE-WITH-BE-HOST` trong `vercel.json` bằng host BE thật
- [ ] Import repo vào Vercel, deploy

---

## 2. Cách BE được cấu hình (từ code BE, đã đọc)

| Mục | Giá trị | Nguồn |
|---|---|---|
| Context path | `/vaccination` | `application.properties` |
| Port | 8080 (mặc định Spring) | không khai báo |
| JWT | HS, hết hạn 24h (`jwt.expiration=86400000`) | `application.properties` |
| CORS | **Không có** (không có `@CrossOrigin` hay cấu hình CORS) | tìm trong `src/main` |
| Lỗi 401 | `{"code":1008,"message":"Unauthorized"}` — **không có** `success`, `data`, `timestamp` | `SecurityConfig` |
| Lỗi 403 | `{"code":1006,"message":"Access denied"}` — cùng dạng như trên | `SecurityConfig` |
| Controller có | Appointment, Auth, Citizen, Facility, VaccinationRecord, VaccineBatch, Vaccine, Advisor | `controller/` |
| Controller **không có** | Disease, Manufacturer, Supplier | `controller/` |

> Lưu ý bảo mật: `application.properties` chứa `jwt.secret`, mật khẩu DB và `anthropic.api-key`. Kiểm tra không commit giá trị thật.

---

## 3. Xung đột FE ↔ BE

Mức độ: 🔴 chặn chạy · 🟠 sai chức năng · 🟡 nhỏ

### C1 🔴 Context path
- **BE:** mọi API nằm dưới `/vaccination` (vd `/vaccination/auth/login`).
- **FE:** `client.ts` hard-code `http://localhost:8080` → mọi request 404.
- **Hướng xử lý (FE, bước 3):** `baseURL` lấy từ `VITE_API_URL`, mặc định `http://localhost:8080/vaccination`.

### C2 🔴 CORS
- **BE:** không có CORS. Trang ở `:5173` gọi `:8080` sẽ bị trình duyệt chặn.
- **Hướng xử lý (FE, bước 3):** proxy trong `vite.config.ts`, FE gọi đường dẫn tương đối `/api` → proxy sang `http://localhost:8080/vaccination`. Không cần sửa BE.
- **Ghi chú:** proxy chỉ giải quyết lúc dev. Khi deploy (Railway/Render) cần CORS ở BE hoặc reverse proxy. Xem U3.

### C0 🔴 (ĐÃ SỬA) Envelope response
- BE trả `{code, message, result}`; FE đọc `res.data.data` nên mọi API sẽ trả `undefined`. Đã sửa `client.ts` và `types/api.ts`. `api-contract.md` vẫn ghi dạng cũ, cần cập nhật (bước 6.3).

### C9 ✅ (ĐÃ SỬA, chưa commit BE) BE: ghi nhận tiêm luôn lỗi 500 (`created_by` NULL)
- `POST /vaccination-records` → 500. Log: `Cannot insert the value NULL into column 'created_by'`.
- Nguyên nhân (đọc code BE): `JpaConfig` có `@EnableJpaAuditing` nhưng **không có bean `AuditorAware`**, nên `@CreatedBy` (ở `VaccinationRecord`, `VaccinationReaction`) không bao giờ được điền. Unit test mock tầng service nên không bắt được.
- Hệ quả: luồng chính của nghiệp vụ (staff ghi nhận tiêm), invalidate/đính chính, lịch sử tiêm đều không dùng được. **Chặn smoke test các bước sau đó.**
- **Đã sửa:** thêm bean `AuditorAware<Long>` trong `JpaConfig` (lấy user id từ `SecurityContext`) + `JpaConfigTest`. Smoke test: ghi nhận tiêm, giảm `remaining`, invalidate/đính chính đều pass.

### C10 ✅ (ĐÃ SỬA, chưa commit BE) BE: lỗ hổng phân quyền
- `PATCH /appointments/{id}/cancel`: một CITIZEN hủy được lịch của CITIZEN khác (trả 200, contract yêu cầu 403/mã 1006).
- `PATCH /appointments/{id}/no-show`: CITIZEN gọi được (trả 200), vì `SecurityConfig` không có rule cho path này.
- **Đã sửa:** `cancelAppointment` kiểm tra chủ sở hữu (403/1006), `SecurityConfig` thêm rule `no-show` chỉ MEDICAL_STAFF, thêm unit test. Smoke test xác nhận cả hai trả 403.

### C11 🟠 BE: lỗi validation DTO trả 500
- Ví dụ `preferredDate` quá khứ → HTTP 500, code 9999. `GlobalExceptionHandler.handleValidation` chỉ map khi `defaultMessage` trùng tên `ErrorCode`; message mặc định của `@FutureOrPresent` thì không → rơi về `UNCATEGORIZED`.
- FE phải validate phía client (ngày, trường bắt buộc) vì không thể dựa vào mã lỗi này.

### C12 🟠 BE: đường dẫn không tồn tại trả 500 thay vì 404
- `NoResourceFoundException` và `HttpRequestMethodNotSupportedException` rơi vào handler `Exception` → 500/9999.
- FE không phân biệt được "chưa có endpoint" với "BE lỗi". Với C4, FE đang xử lý theo hướng: mọi lỗi khi tải diseases/manufacturers/suppliers đều hiện "chưa hỗ trợ".

### C13 🟠 BE: không có `POST /facilities`
- FE `createFacility` gọi `POST /facilities` → BE: "Request method 'POST' is not supported". Contract có endpoint này, BE chưa làm.

### C14 🟠 JWT/login không chứa id người dùng (phát hiện ở M4)
- JWT payload chỉ có `sub` (= số điện thoại), `role`, `iat`, `exp`; response login chỉ có `token` + `role`. FE cũ đọc `payload.userId ?? payload.sub` nên dùng nhầm SĐT làm id công dân → 403 ở lịch sử tiêm.
- **FE đã xử lý:** sau login CITIZEN gọi `GET /citizens/me` lấy `userId`, lưu `localStorage.userId`. Nếu BE thêm `userId` vào JWT/login response thì bỏ lời gọi phụ này.

### C15 🟠 BE: lô quá hạn vẫn ACTIVE (phát hiện ở M4)
- Seed có lô hạn 31/08 và 30/09/2026 vẫn `ACTIVE` với ngày hiện tại 06/11/2026; không có job chuyển `EXPIRED`, và **đã xác nhận (2026-11-06): `POST /vaccination-records` với lô hết hạn 31/08/2026 vẫn trả 201** — BE không chặn lô quá hạn khi ghi nhận tiêm (lỗi an toàn nghiêm trọng: có thể tiêm vaccine hết hạn). FE chỉ che được ở giao diện, không thay thế được kiểm tra ở BE.
- **FE:** `BatchSelectStep` lọc lô quá hạn. **BE cần** chặn lô quá hạn trong `recordVaccination` (mã lỗi mới, vd 5003/5010) và/hoặc job chuyển `EXPIRED`. Chưa sửa vì BE đang tạm dừng (D2).

### C16 🟡 BE: `AppointmentSummary` thiếu tên bệnh nhân và giờ hẹn (phát hiện khi làm lại UI Staff Queue)
- `GET /appointments/today` chỉ trả `id, vaccineName, facilityName, preferredDate, status`. Nhân viên y tế không đối chiếu được người thật, chỉ có "Lịch hẹn số N". FE hiển thị đúng những gì có; **BE cần** thêm `citizenName` (và giờ hẹn nếu có khung giờ) vào summary của staff.

- **Cập nhật 2026-11-12 (sau khi research):** thông lệ y tế là hỏi lại **họ tên + ngày sinh** của người đến tiêm (bài Báo Nhân Dân/Lào Cai về siết chặt quy trình tiêm chủng; chuẩn "2 định danh" của Joint Commission: họ tên + ngày sinh và/hoặc mã số/SĐT; WHO để quốc gia tự quy định). Chưa đọc được toàn văn Thông tư 13/2026/TT-BYT (trang bị 403), nên danh sách trường dưới đây là đề xuất, chưa phải trích dẫn luật.
- **BE cần trả thêm ở `GET /appointments/today`:** `citizenId, citizenName, citizenDateOfBirth, citizenGender, citizenPhone` (đủ để đối chiếu và liên hệ khi có sự cố; không trả CCCD đầy đủ, nếu cần chỉ 4 số cuối). FE đã sẵn sàng: `AppointmentSummary` có các trường tùy chọn này, bước 1 và panel tóm tắt tự hiện khi có; sau khi ghi nhận, màn thành công hiện thông tin truy vết từ `VaccinationRecordResponse` (họ tên, mã công dân, vắc xin, mũi, lô, cơ sở, thời điểm).

- **BE đã sửa (2026-11-12, nhánh `fix/auditor-and-appointment-auth`, CHƯA commit, đã `mvnw compile` OK, đã chạy thử OK 2026-11-12: /today trả đủ trường):** `AppointmentSummary` thêm `citizenId, citizenName, citizenPhone, citizenDateOfBirth, citizenGender` (`@JsonInclude(NON_NULL)`, chỉ điền ở `GET /appointments/today`; `/appointments/my` không đổi). `AppointmentServiceImp.getTodayAppointments` nạp hồ sơ công dân bằng 1 truy vấn (`CitizenProfileRepository.findByUser_IdIn`). Cần rebuild BE rồi kiểm tra bằng `node scripts/smoke.mjs` hoặc mở bước 1 ghi nhận tiêm.

### C17 🟡 BE: không có API hồ sơ cho STAFF/ADMIN (phát hiện khi làm tab "Tài khoản")
- Chỉ có `GET/PATCH /citizens/me` (công dân). STAFF/ADMIN không có họ tên, email, cơ sở công tác qua API; JWT chỉ có `sub` (số điện thoại), `role`, `iat`, `exp`.
- **FE:** trang `/staff/account` và `/admin/account` (`routes/internal/MyAccount.tsx`) chỉ hiển thị số điện thoại, vai trò, thời hạn phiên đọc từ JWT, kèm ghi chú "chưa lưu họ tên...". Không có đổi mật khẩu vì BE chưa có endpoint.
- **BE cần (đề xuất):** `GET /users/me` trả `id, fullName, phone, email, role, facilityId/facilityName` (+ `PATCH` đổi mật khẩu).

- **Đã sửa (2026-11-12, BE chưa commit, cần rebuild rồi kiểm tra):** thêm `GET /users/me` (mọi vai, cần token) → `userId, fullName, phone, email, role, active, createdAt` + với MEDICAL_STAFF: `staffCode, specialization, facilityId, facilityName, facilityAddress, facilityPhone, facilityProvince`. FE `routes/internal/MyAccount.tsx` dùng API này (Thông tin nhân viên / Nơi công tác / Quyền và phiên đăng nhập). Quyết định (2026-11-12): trang chỉ xem, nhân viên không tự sửa thông tin (do quản trị hệ thống quản lý); đổi mật khẩu để sau (chưa có API).

### C19 🟡 BE: FACILITY_ADMIN không gắn với cơ sở nào
- Chỉ `medical_staff_profile` có `facility_id`. Admin không có bảng/cột liên kết cơ sở (seed ghi "Admin VNVC Hà Nội" chỉ ở tên). Mọi API admin đang thao tác trên tất cả cơ sở; một admin của cơ sở A vẫn thấy/sửa được cơ sở B.
- **FE:** trang Tài khoản ghi "quản lý tất cả cơ sở đang hoạt động". **BE cần quyết:** thêm `facility_admin_profile (user_id, facility_id)` và lọc theo cơ sở, hoặc chấp nhận admin toàn hệ thống.

### C18 🟠 BE: đăng ký tài khoản không tạo hồ sơ công dân (phát hiện khi kiểm tra C16)
- `POST /auth/register` chỉ nhận `phone, password, fullName, email` và chỉ tạo `users`; **không tạo `citizen_profile`** (ngày sinh, giới tính, CCCD, tỉnh chỉ có ở seed). `PATCH /citizens/me` cũng không tạo mới và không nhận ngày sinh/CCCD.
- **Hệ quả:** công dân tự đăng ký sẽ không có ngày sinh/giới tính, nên staff không đối chiếu được ở bước xác minh (`citizenDateOfBirth/citizenGender` rỗng, FE tự ẩn dòng), và trang "Hồ sơ cá nhân" của họ có thể lỗi 404.
- **BE cần:** form đăng ký thu thêm ngày sinh (bắt buộc), giới tính, CCCD (nếu cần) và tạo `citizen_profile` cùng lúc; hoặc có API tạo/hoàn thiện hồ sơ lần đầu. FE cần thêm các ô tương ứng vào `RegisterPage` khi BE xong.
- **Đã sửa (2026-11-12, BE chưa commit, cần rebuild BE rồi kiểm tra):** `POST /auth/register` nay bắt buộc thêm `dateOfBirth` (quá khứ), `gender` (MALE/FEMALE/OTHER), `idCardNumber` (12 số, unique), `provinceCode`, và tạo `citizen_profile` cùng `users` trong 1 transaction. Mã lỗi mới: 1009 ngày sinh, 1010 giới tính, 1011 CCCD sai định dạng, 1012 CCCD đã dùng, 1013 tỉnh không hợp lệ. Thêm public `GET /administrative-units/provinces` → `[{code,name}]` cho form đăng ký (trước đó không có API tỉnh/thành). FE: `RegisterPage` thêm họ tên, ngày sinh, giới tính, CCCD, tỉnh/thành; `scripts/smoke.mjs` cập nhật payload đăng ký. Tài khoản đăng ký TRƯỚC thay đổi này vẫn không có hồ sơ (chỉ có ở seed hoặc chèn tay).
- Dữ liệu mẫu 6 công dân `0911000001..06` đã được chèn `citizen_profile` thủ công trong DB local để thử giao diện.

### C20 🟡 BE: trang công khai thiếu dữ liệu vắc xin (phát hiện khi làm homepage, 2026-11-12)
- `GET /vaccines` trả `VaccineSummary` (không có bệnh phòng, phác đồ). Trang chủ phải gọi thêm `GET /vaccines/{id}` cho từng vắc xin đang hoạt động (`routes/public/HomePage.tsx`, `useCatalog`) — chấp nhận được khi danh mục nhỏ.
- Bảng `vaccine` không có nội dung cho người dân: mô tả, độ tuổi (`min/max_age_months`), đường tiêm, chống chỉ định, thận trọng, phản ứng sau tiêm, bảo quản, ảnh; `manufacturer_id` chưa nối nên không có nước sản xuất.
- **BE cần (đề xuất, chờ chủ dự án duyệt — `docs/PUBLIC_SITE_PLAN.md` P2):** thêm các cột trên; `GET /vaccines` trả kèm `diseases`, `minPrice`, `maxPrice`, `availableFacilityCount`, nhận `diseaseId`, `age`.

### C21 🟡 BE: công dân không xem được giá và nơi còn vắc xin
- Giá nằm ở `vaccine_batch.price` (theo cơ sở, đúng thiết kế BA), nhưng `GET /facilities/{id}/batches` chỉ cho STAFF/ADMIN. Không có API "vắc xin X còn ở cơ sở nào" hay "cơ sở Y có vắc xin gì".
- **FE hiện tại:** trang công khai không hiện giá/tình trạng (không đặt chữ giả).
- **BE cần (đề xuất):** `GET /vaccines/{id}/availability` và `GET /facilities/{id}/vaccines` (public) — chỉ tính lô `ACTIVE`, `remaining > 0`, **`expiry_date >= hôm nay`** (đồng thời chặn rò lô hết hạn, xem C15); trả khoảng giá + còn/không, **không** lộ số lô và số liều tồn.

### C22 🟡 BE: cơ sở thiếu giờ mở cửa, `GET /facilities` chưa lọc theo tỉnh; chưa có `GET /diseases` (C4)
- Đề xuất: cột `facility.opening_hours`, `GET /facilities?provinceCode=`, `GET /diseases` public.

**C20–C22 — ĐÃ SỬA ở BE (2026-11-12, nhánh `feature/public-catalog` tách từ `fix/auditor-and-appointment-auth`, commit `e18eb25`, CHƯA push; đã rebuild Docker và thử thật):**
- `vaccine` thêm cột (nullable, `ddl-auto=update` tự tạo): `manufacturer_id`, `description`, `min_age_months`, `max_age_months`, `route`, `contraindications`, `precautions`, `side_effects`, `storage`. `PATCH /vaccines/{id}` nhận các trường này + `manufacturerId` (chuỗi rỗng = xóa; min > max → 400/2008; nhà SX không có → 404/2009; tuổi âm → 500 do C11).
- `facility.opening_hours`; `PATCH /facilities/{id}` nhận `openingHours`. `FacilityResponse` có `openingHours`.
- `GET /vaccines` (`VaccineSummary`) trả thêm `diseases[{id,name}]`, `manufacturerName`, `countryOfOrigin`, `minAgeMonths`, `maxAgeMonths`, `minPrice`, `maxPrice`, `availableFacilityCount` (1 truy vấn gộp, không N+1) → FE bỏ được vòng gọi `GET /vaccines/{id}` từng vắc xin. `GET /vaccines/{id}` trả thêm các trường nội dung + `manufacturerId/Name`, `countryOfOrigin`.
- Mới, public: `GET /vaccines/{id}/availability` → `[{facilityId, facilityName, address, provinceCode, provinceName, phone, openingHours, minPrice, maxPrice}]`; `GET /facilities/{id}/vaccines` → `[{vaccineId, vaccineName, category, totalDoses, minPrice, maxPrice}]`. Không có số lô/số liều tồn. 404 khi id không có; vắc xin/cơ sở ngừng hoạt động → `[]`.
- "Còn hàng" = lô `ACTIVE`, `remaining > 0`, `expiry_date >= hôm nay`, cơ sở đang hoạt động (và vắc xin đang hoạt động). Đã kiểm với DB local: cơ sở 2, 3 chỉ có lô `ACTIVE` đã quá hạn → không hiện (C15 vẫn còn ở luồng ghi nhận tiêm, nhưng không lộ ra trang công khai).
- **Bỏ khỏi phạm vi:** `GET /diseases` (bệnh đã đi kèm `GET /vaccines`; thêm GET riêng sẽ làm FE admin tưởng C4 đã xong và bật UI gọi `POST /diseases` chưa có), `GET /facilities?provinceCode=` (FE lọc phía client).
- Test BE: thêm `PublicCatalogServiceTest` (7), 5 test mới trong `VaccineServiceTest`, 4 test controller. Toàn bộ suite: 277 test, 10 lỗi **có sẵn từ trước** ở `AuthControllerTest`/`AuthServiceTest`/`AppointmentServiceTest` (test chưa cập nhật theo C16/C18: đăng ký bắt buộc ngày sinh/CCCD, thiếu mock `citizenProfileRepository`) — đã xác nhận cùng lỗi trên commit gốc `d5d2dbb`.
- Nội dung thử (4 vắc xin, giờ mở cửa 3 cơ sở) đã nhập vào DB local qua chính các `PATCH` trên bằng tài khoản admin — chỉ để thử, **chưa phải nội dung y khoa đã duyệt**; `seed.sql` (không nằm trong git) chưa có các cột mới.

### C23 🔴 ✅ (ĐÃ SỬA ở BE, `e18eb25`) Lô vắc xin bị lộ công khai
- `SecurityConfig`: rule `GET /facilities/**` → `permitAll` đứng **trước** rule `GET /facilities/*/batches` → STAFF/ADMIN, nên Spring khớp rule đầu và ai cũng đọc được số lô, hạn dùng, tồn kho, giá nhập (đã thử: không token → 200).
- Sửa: đặt rule lô lên trước, kèm comment. Kiểm lại: không token → 401, STAFF → 200.

### C3 ✅ (ĐÃ SỬA ở BE, chưa commit) Path lịch sử tiêm của công dân 🟠 Path lịch sử tiêm của công dân
- **Contract / FE (`records.ts`):** `GET /citizens/{id}/vaccination-records`
- **BE thực tế:** `GET /vaccination-records/citizens/{id}/vaccination-records` (controller có `@RequestMapping("/vaccination-records")`). `test-requests.http` của BE cũng dùng path này.
- **Vì sao BE test "không thấy vấn đề":** BE test theo path của chính nó, nên không thấy lệch với contract.
- **Hệ quả:** FE gọi path theo contract sẽ 404.
- **Rủi ro kèm theo:** `SecurityConfig` có `/vaccination-records/**` → `hasRole("MEDICAL_STAFF")`, đứng trước rule `hasAnyRole("CITIZEN","MEDICAL_STAFF")` cho `/citizens/*/vaccination-records`. Rule cho CITIZEN trên path thực tế của BE có thể bị che. **Cần xác minh bằng test:** gọi path trên bằng token CITIZEN, xem 200 hay 403 (xem V1).
- **Đã sửa (U1 chốt: BE theo contract):** `VaccinationRecordController` bỏ prefix cấp class, endpoint nay ở `/citizens/{id}/vaccination-records`; `test-requests.http` và test controller đã đổi path. FE (`records.ts`) giữ nguyên vì vốn đã đúng contract. Smoke test: CITIZEN xem của mình 200, xem của người khác 403/1006, STAFF xem 200.

### C4 🟠 Endpoint FE gọi nhưng BE chưa có
| FE gọi | Dùng ở | Tình trạng BE |
|---|---|---|
| `/diseases` (GET/POST/PATCH/deactivate) | VaccineCatalog | Không có controller |
| `/manufacturers` (GET/POST/PATCH) | BatchIntake | **Đã có `GET /manufacturers`** (2026-11-12, FACILITY_ADMIN, chỉ NSX đang hoạt động: `{id,name,countryOfOrigin}`; chưa commit BE). POST/PATCH vẫn chưa có |
| `/suppliers` (GET/POST/PATCH) | BatchIntake | Không có controller |
| `POST /vaccination-records/retrospective` | (đã có hàm API) | Không có; TechLead doc đã dời sang sprint sau |

- **Hướng xử lý tạm (FE):** các màn dùng dữ liệu này phải xử lý lỗi 404 mà không vỡ trang (hiện thông báo "chưa hỗ trợ", ẩn phần tùy chọn). Bỏ hoặc ẩn đường gọi `retrospective`. Quyết định phía BE ở U2.

### C5 🟠 Interceptor 401 của FE
- Hiện tại mọi 401 → xóa token + chuyển về `/login`. Đăng nhập sai mật khẩu cũng trả 401 (mã 1003) → trang reload, mất thông báo lỗi.
- **Hướng xử lý (FE, bước 4):** bỏ qua redirect cho request tới `/auth/login` và `/auth/register`.

### C6 🟡 Định dạng lỗi 401/403 khác contract
- Lỗi từ Spring Security chỉ có `{code, message}`, không có `success`. Lỗi từ `GlobalExceptionHandler` có thể theo `ApiResponse`.
- **Hướng xử lý (FE):** `errorMessages`/hàm đọc lỗi phải chịu được cả hai dạng (đọc `code` ở cả `error.response.data.code`).

### C7 🟡 Tên field / enum chưa đối chiếu
Cần so response thật với `src/lib/types`:
- `doseNumber` trong response record (schema dùng `dose_schedule_id`)
- `BatchStatus`: `EXHAUSTED` (contract) vs `DEPLETED` (TechLead doc). Đã gây 1 lỗi build có sẵn ở `BatchCard.tsx`.
- `receivedDate` trong request nhập lô
- `AppointmentSummary` thiếu `facilityId` (FE đang dò theo `facilityName`)

### C8 🟡 Rule security của BE lệch thiết kế (không chặn FE)
- Còn rule `PATCH /appointments/*/confirm` (endpoint đã bỏ khỏi thiết kế).
- `PATCH /appointments/*/no-show` không có rule riêng → chỉ cần đã đăng nhập là gọi được, kể cả CITIZEN. Chỉ ảnh hưởng bảo mật, không ảnh hưởng FE.
- `POST /auth/logout` public.

---

## 4. Điều chưa chốt

| # | Câu hỏi | Ảnh hưởng | Ai quyết |
|---|---|---|---|
| U1 ✅ | (Đã chốt: BE theo contract) Path lịch sử tiêm: FE theo BE (`/vaccination-records/citizens/...`) hay BE đổi theo contract? Và CITIZEN có xem được không (xem C3)? | Trang lịch sử tiêm, dữ liệu cho Advisor | Chủ dự án |
| U2 | Diseases / Manufacturers / Suppliers: BE sẽ thêm controller, hay FE bỏ các phần này? Retrospective có làm ở sprint này không? | VaccineCatalog, BatchIntake | Chủ dự án |
| U3 | CORS khi deploy: cấu hình ở BE, hay dùng reverse proxy? | Deploy | Chủ dự án |
| U4 | Contract nào là nguồn đúng khi lệch: `api-contract.md` hay BE thực tế? Đề xuất: BE thực tế là sự thật, cập nhật contract theo sau khi kiểm chứng. | Mọi lệch ở C7 | Chủ dự án |
| U5 | Chưa có endpoint tra cứu đơn vị hành chính, tìm công dân, liệt kê lịch sử capacity (đã ghi ở `FRONTEND_PROGRESS.md`). Có bổ sung vào BE sau không? | AdminUnitPicker, RecordCorrection, CapacityConfig | Chủ dự án |
| U6 | Dữ liệu test: tài khoản 3 role trong `seed.sql` là gì (phone/password)? FE cần để smoke test. | Bước 5 | Đọc từ `seed.sql` |

---

## 5. Kế hoạch chia nhỏ

### Bước 3 — Cấu hình kết nối ở FE
Mục tiêu: FE gọi được BE thật, không bị chặn CORS, không 404 vì context path.
- [x] 3.1 Tạo `.env.example` (`VITE_API_URL=/api`) và thêm `.env` vào `.gitignore` nếu chưa có
- [x] 3.2 `vite.config.ts`: thêm `server.proxy` — `/api` → `http://localhost:8080`, rewrite `/api` thành `/vaccination`
- [x] 3.3 `client.ts`: `baseURL = import.meta.env.VITE_API_URL ?? '/api'`
- [x] 3.4 Khai báo kiểu `import.meta.env` trong `vite-env.d.ts`
- [x] 3.5 Kiểm tra: `npm run dev`, gọi `POST /auth/login` từ trình duyệt, token về được
- **Xong khi:** đăng nhập thật thành công từ giao diện, DevTools không báo CORS.

### Bước 4 — Hành vi chung của client
- [x] 4.1 Interceptor 401 bỏ qua `/auth/login`, `/auth/register` (C5)
- [x] 4.2 Hàm đọc lỗi chịu được cả dạng `{code,message}` và `ApiResponse` (C6)
- [x] 4.3 Các màn gọi endpoint chưa có ở BE (C4) xử lý 404 gọn, không vỡ trang
- [x] 4.4 `records.ts`: đổi path lịch sử tiêm theo BE (C3), ghi chú tại chỗ gọi
- **Xong khi:** đăng nhập sai hiện thông báo tiếng Việt; trang admin mở được dù thiếu disease/manufacturer/supplier.

### Bước 5 — Smoke test theo luồng (cần trả lời U6 trước)
Mỗi bước tạo dữ liệu cho bước sau; ghi kết quả vào mục 6.

| # | Luồng | Role | Điểm cần để ý |
|---|---|---|---|
| 5.1 | Đăng nhập, đăng xuất, đăng ký | cả 3 | token, redirect theo role |
| 5.2 | Tạo vaccine → dose schedule → gán bệnh | ADMIN | C4 (disease) |
| 5.3 | Tạo facility + capacity | ADMIN | |
| 5.4 | Nhập lô | ADMIN | C4 (manufacturer, supplier), `receivedDate` |
| 5.5 | Đặt lịch | CITIZEN | các mã lỗi 4002–4007 |
| 5.6 | Danh sách hôm nay → ghi nhận tiêm | STAFF | `AppointmentSummary` thiếu `facilityId`, giảm `remaining` |
| 5.7 | Xem lịch sử tiêm | CITIZEN | C3 |
| 5.8 | Hủy lịch, no-show, đính chính, thu hồi lô | nhiều role | xác nhận có ma sát |
| 5.9 | Advisor chat, recommendations, slots | CITIZEN | C7 tên field, cần API key thật |
| 5.10 | Race condition slot cuối | 2 CITIZEN | 409 |

### Bước 6 — Đối chiếu type và contract
- [x] 6.1 So response thật với `src/lib/types` (C7), sửa type
- [x] 6.2 Sửa lỗi build có sẵn (`BatchCard.tsx` enum, `vite.config.ts` thiếu `@types/node`)
- [x] 6.3 Cập nhật `api-contract.md` theo BE thực tế (nếu chốt U4)

### Bước 7 — Polish (Phase 4 cũ) — xong ở M5/M6, chi tiết và việc còn lại: `FRONTEND_PROGRESS.md` mục "VIỆC CÒN LẠI"
- [x] Accessibility cho persona người cao tuổi
- [x] Rà soát các hành động rủi ro cao
- [x] Tùy chọn: vitest + React Testing Library

### Việc BE (chỉ khi chủ dự án chốt, không làm trước)
- [x] **B0** `AuditorAware<Long>` (C9) — nhánh BE `fix/auditor-and-appointment-auth`, chưa commit
- [x] **B0b** Chặn cancel lịch người khác, rule `no-show` (C10) — cùng nhánh, chưa commit
- [ ] **B0c** Mapping validation/404 trong `GlobalExceptionHandler` (C11, C12)
- [ ] **B0d** `POST /facilities` (C13)
- [x] B1 Path/rule lịch sử tiêm (U1) — đã sửa ở BE (C3), chưa commit
- [ ] B2 Controller diseases/manufacturers/suppliers (U2)
- [ ] B3 CORS cho deploy (U3)
- [ ] B4 Dọn `SecurityConfig` (C8)
- [ ] B5 Endpoint bổ sung (U5)

---

## 6. Nhật ký kết quả kiểm thử

_(Điền khi chạy bước 5. Mỗi dòng: ngày · luồng · kết quả · lệch phát hiện.)_

| Ngày | Luồng | Kết quả | Ghi chú |
|---|---|---|---|
| 2026-11-06 | Chạy lại sau khi sửa C9/C10 | 46/55 pass | Record vaccination, invalidate, ownership cancel, no-show role đều pass. Còn fail: C3 (path lịch sử CITIZEN), C4/C13 (endpoint thiếu), C11 (validation 500); riêng "appointments: book" là do seed đã có lịch SCHEDULED cho vaccine 1 (script tự chuyển sang vaccine khác). |
| 2026-11-06 | Chạy lại sau khi sửa C3 | 46/54 pass | Lịch sử tiêm cho CITIZEN/STAFF đúng. Còn fail: diseases/manufacturers/suppliers/retrospective/POST facilities (C4, C13), validation 500 (C11), và "book" do dữ liệu seed (không phải bug). |
| 2026-11-06 | Smoke script `scripts/smoke.mjs` (53 bước, gọi trực tiếp BE) | 40–41/53 pass | Xem C9–C13. Auth, vaccines CRUD, dose-schedule, facility read/capacity, batches (import/list/recall/409), citizen profile, appointments (book/cancel/history/my/today), advisor (slots/recommendations/FAQ chat) **khớp type FE**. Fail: diseases/manufacturers/suppliers (không có), POST /facilities, validation quá khứ (500), ownership cancel, no-show role, record vaccination (C9), history path CITIZEN (FE path 500, BE path 403), retrospective (không có). |
| 2026-11-06 | Browser walkthrough M4 (Playwright + Chrome, 3 role, BE Docker) | Luồng chính chạy | Phát hiện C14 (JWT không có id), C15 (lô quá hạn vẫn ACTIVE); ghi nhận tiêm qua UI → VACCINATED + trừ tồn kho đúng. Chi tiết ở bảng M4 trong `FRONTEND_PROGRESS.md`. |
| 2026-11-06 | Smoke `scripts/smoke.mjs` sau M1–M5 (BE Docker, seed lại) | 48/55 pass | 7 fail đều đã biết: `/diseases`, `/manufacturers`, `/suppliers`, `POST /facilities`, `retrospective` (C4, C13), ngày quá khứ 500/9999 (C11), và `book` do seed đã có lịch SCHEDULED (script tự chuyển vaccine). Kiểm tay thêm: ghi nhận tiêm bằng lô hết hạn → 201 (C15 xác nhận). |

---

## 7. Rủi ro xếp chồng cần tránh

1. **Không sửa FE để "vòng" qua lỗi BE mà không ghi lại.** Mọi workaround phải có comment tại chỗ gọi và một dòng ở mục 3, nếu không BE sửa sau sẽ làm FE hỏng lại.
2. **Kiểm thử luồng nghiệp vụ (bước 5) chỉ có ý nghĩa khi bước 3–4 xong.** Nếu không, mọi lỗi sẽ giống nhau (404/CORS) và che lỗi thật.
3. **Không dựa vào `api-contract.md` như sự thật tuyệt đối.** Contract chưa được đối chiếu với BE (xem U4).
4. **Đổi một thứ, test một thứ.** Sau mỗi mục 3.x/4.x chạy lại đăng nhập trước khi sang mục tiếp.
