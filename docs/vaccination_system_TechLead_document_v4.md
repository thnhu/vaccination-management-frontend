# Tài Liệu Kỹ Thuật (Tech Lead Document)
## Hệ Thống Quản Lý Tiêm Chủng Tư Nhân

**Phiên bản:** 4.1
**Ngày:** 17/06/2026
**Trạng thái:** Draft

---

## 1. Tech Stack

| Layer | Công nghệ | Lý do chọn |
|---|---|---|
| Language | Java 21 | LTS mới nhất, Virtual Threads, Records, Pattern Matching |
| Framework | Spring Boot 4.0.6 | Industry standard cho Java backend |
| Security | Spring Security + JWT | Stateless auth, phù hợp REST API |
| ORM | Spring Data JPA + Hibernate | Giảm boilerplate SQL, dễ maintain |
| Database | SQL Server | Kinh nghiệm có sẵn, phổ biến tại doanh nghiệp VN |
| API Testing | Postman / REST Client | Không dùng Swagger UI trong dự án này |
| Build tool | Maven | Phổ biến hơn Gradle trong môi trường enterprise VN |
| Version control | Git + GitHub | Conventional Commits + Branch strategy |
| Deploy | Railway hoặc Render | Free tier, dễ setup, có public URL để demo |

---

## 2. Cấu Trúc Package

```
com.yourname.vaccination/
│
├── controller/
│
├── service/
│
├── repository/
│
├── model/
│   ├── entity/
│   │   ├── User.java
│   │   ├── CitizenProfile.java
│   │   ├── MedicalStaffProfile.java
│   │   ├── AdministrativeUnit.java
│   │   ├── Vaccine.java
│   │   ├── VaccineDoseSchedule.java
│   │   ├── Disease.java
│   │   ├── VaccineDisease.java
│   │   ├── Manufacturer.java
│   │   ├── Supplier.java
│   │   ├── Facility.java
│   │   ├── FacilityCapacity.java
│   │   ├── VaccineBatch.java
│   │   ├── Appointment.java
│   │   ├── AppointmentStatusHistory.java
│   │   ├── VaccinationRecord.java
│   │   └── VaccinationReaction.java
│   ├── enums/
│   │   ├── UserRole.java              -- CITIZEN | MEDICAL_STAFF | FACILITY_ADMIN
│   │   ├── VaccineCategory.java       -- CHILD | ADULT | PREGNANT_WOMEN | ELDERLY | ALL_AGES
│   │   ├── Gender.java                -- MALE | FEMALE | OTHER
│   │   ├── FacilityType.java          -- VACCINATION_CENTER
│   │   ├── BatchStatus.java           -- ACTIVE | DEPLETED | RECALLED | EXPIRED
│   │   ├── AppointmentStatus.java     -- SCHEDULED | VACCINATED | CANCELLED | NO_SHOW
│   │   ├── VaccinationRecordStatus.java  -- VALID | INVALID
│   │   ├── DataSource.java            -- SYSTEM | PAPER_BOOK | LAB_RESULT | SELF_REPORT
│   │   └── ReactionLevel.java         -- MILD | MODERATE | SEVERE
│   └── dto/
│       ├── user/
│       │   ├── CreateUserRequest.java
│       │   ├── UpdateUserRequest.java
│       │   └── UserResponse.java
│       ├── vaccine/
│       │   ├── CreateVaccineRequest.java
│       │   ├── UpdateVaccineRequest.java
│       │   ├── VaccineResponse.java
│       │   └── VaccineSummary.java
│       ├── vaccinedoseschedule/
│       │   ├── CreateVaccineDoseScheduleRequest.java
│       │   └── VaccineDoseScheduleResponse.java
│       ├── disease/
│       │   ├── CreateDiseaseRequest.java
│       │   ├── UpdateDiseaseRequest.java
│       │   └── DiseaseResponse.java
│       ├── manufacturer/
│       │   ├── CreateManufacturerRequest.java
│       │   ├── UpdateManufacturerRequest.java
│       │   └── ManufacturerResponse.java
│       ├── supplier/
│       │   ├── CreateSupplierRequest.java
│       │   ├── UpdateSupplierRequest.java
│       │   └── SupplierResponse.java
│       ├── facility/
│       │   ├── CreateFacilityRequest.java
│       │   ├── UpdateFacilityRequest.java
│       │   ├── FacilityResponse.java
│       │   └── FacilitySummary.java
│       ├── facilitycapacity/
│       │   ├── CreateFacilityCapacityRequest.java
│       │   └── FacilityCapacityResponse.java
│       ├── vaccinebatch/
│       │   ├── CreateVaccineBatchRequest.java
│       │   ├── RecallVaccineBatchRequest.java
│       │   ├── VaccineBatchResponse.java
│       │   └── VaccineBatchSummary.java
│       ├── appointment/
│       │   ├── CreateAppointmentRequest.java
│       │   ├── CancelAppointmentRequest.java
│       │   ├── AppointmentResponse.java
│       │   ├── AppointmentSummary.java
│       │   └── AppointmentStatusHistoryResponse.java
│       └── vaccinationrecord/
│           ├── RecordVaccinationRequest.java
│           ├── RetrospectiveRecordRequest.java    -- Nhập liệu hồi tố
│           ├── InvalidateRecordRequest.java       -- Vô hiệu hóa bản ghi sai
│           ├── VaccinationRecordResponse.java
│           └── VaccinationReactionResponse.java
│
├── exception/
│   ├── ResourceNotFoundException.java            -- → 404
│   ├── BusinessException.java                    -- → 400
│   ├── DuplicateResourceException.java           -- → 409
│   └── GlobalExceptionHandler.java
│
├── security/
│
├── common/
│   ├── ApiResponse.java
│   └── AppConstants.java
│
└── VaccinationApplication.java
```

**Nguyên tắc bất biến:** Controller không import từ `entity/`. Repository không import từ `dto/`. Chỉ Service đứng giữa và biết cả hai.

---

## 3. Thiết Kế Database

Thiết kế schema đầy đủ được định nghĩa trong `erd.md`. Phần này mô tả các quyết định thiết kế, ràng buộc quan trọng và logic nghiệp vụ cần lưu ý khi implement — không lặp lại định nghĩa cột.

### 3.1 Nhóm User và Profile

Ba bảng `users`, `citizen_profile`, `medical_staff_profile` tách biệt authentication data khỏi domain data theo Single Responsibility Principle. `users` chứa thông tin đăng nhập và nhận dạng cơ bản (phone, password, role, full_name), trong khi các bảng profile chứa thông tin nghiệp vụ riêng của từng role.

`citizen_profile` không lặp lại `full_name` hay `phone` — hai trường này đã có ở `users`. Profile chỉ chứa: định danh công dân (`id_card_number`, `date_of_birth`, `gender`), địa chỉ free-text (`address`), và tham chiếu hành chính (`province_code`, `ward_code`). Tầng Service đảm bảo `ward.parent_code = province_code` khi tạo hoặc cập nhật hồ sơ. FACILITY_ADMIN không có bảng profile riêng vì role này không gắn với một cơ sở cụ thể.

Toàn hệ thống thống nhất dùng `user_id` làm khóa ngoại tham chiếu đến công dân — `id` của `citizen_profile` là surrogate key nội bộ, không được dùng làm FK ở các bảng khác.

### 3.2 Administrative Unit

Bảng cấu trúc cây đệ quy: mỗi hàng tham chiếu về `parent_code` của chính bảng đó, biểu diễn phân cấp tỉnh/huyện/xã theo chuẩn mã GSO. Cả `citizen_profile` lẫn `facility` đều tham chiếu đến bảng này ở hai cấp, đảm bảo tính nhất quán địa chính toàn hệ thống.

### 3.3 Vaccine, Phác đồ và Bệnh

Bảng `vaccine` sau refactor chỉ lưu thông tin thương mại của sản phẩm: `name`, `category` (enum VaccineCategory: CHILD | ADULT | PREGNANT_WOMEN | ELDERLY | ALL_AGES) và `active`. Các trường vi phạm chuẩn hóa đã được tách ra: cặp `required_doses`/`days_between_doses` được thay bằng bảng `vaccine_dose_schedule`. Trường `manufacturer_id` (FK → `manufacturer`) được thiết kế sẵn trong schema nhưng chưa implement ở tầng entity — sẽ bổ sung khi hoàn thiện Manufacturer module.

`vaccine_dose_schedule` mô tả phác đồ dưới dạng từng hàng cho từng liều: `dose_number` xác định thứ tự liều trong phác đồ, `days_after_previous` xác định khoảng cách tối thiểu so với liều trước (NULL cho liều đầu tiên). Unique constraint trên `(vaccine_id, dose_number)`.

`dose_number` chỉ tồn tại duy nhất trong bảng này — đây là nguồn sự thật duy nhất cho khái niệm "số thứ tự mũi trong phác đồ". `APPOINTMENT` và `VACCINATION_RECORD` không lưu `dose_number` dưới dạng integer rời rạc mà dùng `dose_schedule_id` (FK → `vaccine_dose_schedule`) để trỏ thẳng vào đúng bước phác đồ tương ứng — loại bỏ hoàn toàn sự mơ hồ về ngữ cảnh của cùng một tên field và đảm bảo referential integrity ở tầng DB. Tổng số mũi bắt buộc của một vaccine không được lưu thành cột riêng — được suy diễn tại runtime bằng `vaccine.getDoseSchedules().size()`.

`disease` lưu danh mục bệnh với mã ICD-10 bắt buộc. Quan hệ nhiều-nhiều giữa vaccine và bệnh được mô hình hóa qua bảng liên kết `vaccine_disease` với composite PK `(vaccine_id, disease_id)`.

### 3.4 Manufacturer và Supplier

Hai entity độc lập phản ánh hai vai trò khác nhau trong chuỗi cung ứng: `manufacturer` là đơn vị sản xuất ra vaccine, `supplier` là đơn vị phân phối lô hàng đến cơ sở. Một lô vaccine liên kết với cả hai qua `manufacturer_id` và `supplier_id` trong bảng `vaccine_batch`, cho phép truy vết theo từng chiều độc lập khi điều tra chất lượng. Cả hai bảng đều có trường `active` để deactivate mà không mất dữ liệu lịch sử.

### 3.5 Facility và FacilityCapacity

`facility` chỉ chứa thông tin định danh gần như bất biến. Trường `max_slots_per_day` và `version` được tách sang bảng `facility_capacity` — quyết định này giải quyết vấn đề Optimistic Locking của phiên bản cũ, khi `@Version` đặt trên bảng master khiến mọi transaction đặt lịch phải lock bản ghi chứa địa chỉ.

`facility_capacity` lưu lịch sử cấu hình công suất theo giai đoạn. `@Version` cho Optimistic Locking đặt tại đây. Khi cần kiểm tra công suất ngày `D`, Service tra cứu bản ghi có `effective_from` lớn nhất không vượt quá `D`.

`facility` tham chiếu `administrative_unit` ở hai cấp tương tự `citizen_profile`. Tầng Service đảm bảo tính nhất quán ward-province khi tạo hoặc cập nhật cơ sở.

### 3.6 Vaccine Batch

`supplier_id` là FK vào bảng `supplier`, thay thế trường `supplied_by` dạng chuỗi tự do trong phiên bản trước. `manufacturer_id` là FK vào bảng `manufacturer`. `price` được lưu tại đây vì giá là thuộc tính của lô nhập kho — cùng một vaccine có thể có giá khác nhau tùy đợt nhập. `recalled_at` và `recalled_by` bổ sung audit trail cho hành động thu hồi. Unique constraint trên `(batch_number, facility_id)`.

`remaining` là cached value. Tầng Service giảm `remaining` trong cùng transaction với việc tạo `vaccination_record` để đảm bảo Atomicity. Khi `remaining` giảm về 0, Service đổi status thành `DEPLETED` trong cùng transaction đó.

### 3.7 Appointment và AppointmentStatusHistory

`appointment` lưu thông tin cốt lõi của lịch hẹn. Trường `cancel_reason` tĩnh của phiên bản trước được thay bằng bảng `appointment_status_history`. Các trường audit như `confirmed_by`, `confirmed_at`, `created_by`, `updated_by` được loại bỏ vì thông tin đó đã được ghi đầy đủ trong `appointment_status_history` qua `changed_by` và `changed_at` — tránh dư thừa dữ liệu.

`appointment` lưu thêm `dose_schedule_id` (FK → `vaccine_dose_schedule`) — bước phác đồ mà lịch hẹn này đặt cho. Giá trị này được Service tính khi tạo lịch hẹn dựa trên lịch sử tiêm của công dân và ghi vào DB — không do client nhập. Khi ghi nhận tiêm, `VaccinationRecord` lấy `dose_schedule_id` trực tiếp từ `Appointment`, không cần tính lại.

Vòng đời của lịch hẹn chỉ có 4 trạng thái: công dân đặt lịch → `SCHEDULED`; staff ghi nhận tiêm → `VACCINATED`; công dân hoặc staff hủy → `CANCELLED`; bệnh nhân không đến → `NO_SHOW`. Không có bước xác nhận trung gian — staff ghi nhận tiêm trực tiếp từ `SCHEDULED`. `NO_SHOW` và `EXPIRED` được đồng nhất thành `NO_SHOW` vì quá ngày hẹn mà không đến là một dạng vắng mặt.

Mỗi khi trạng thái lịch hẹn **thực sự thay đổi** (ví dụ: SCHEDULED → VACCINATED, SCHEDULED → CANCELLED), một hàng được INSERT vào `appointment_status_history` với `from_status` (NOT NULL — trạng thái trước), `to_status`, `reason` (bắt buộc khi CANCELLED), `changed_by` và `changed_at`. Sự kiện tạo lịch hẹn ban đầu (status = SCHEDULED) **không** ghi vào bảng này — thông tin đó đã có trong `appointment.created_at`. Bảng này chỉ ghi lại các hành động chủ động thay đổi trạng thái.

### 3.8 Vaccination Record và VaccinationReaction

`vaccination_record` là bảng **content-immutable** — các trường phản ánh sự kiện lâm sàng (`citizen_id`, `vaccine_id`, `batch_id`, `dose_schedule_id`, `facility_id`, `administered_at`, `created_by`, `created_at`) không bao giờ thay đổi sau INSERT. `dose_schedule_id` (FK → `vaccine_dose_schedule`) thay thế integer `dose_number` rời rạc — trỏ thẳng vào bước phác đồ đã được thực hiện, vừa rõ nghĩa vừa được DB enforce toàn vẹn tham chiếu. Hai controlled mutation được phép theo thiết kế:

- `status`: chuyển từ `VALID` sang `INVALID` một chiều, chỉ qua endpoint `/invalidate`.

Không có UPDATE nào khác. Không có DELETE. Chiều quan hệ tự tham chiếu được đảo lại so với phiên bản cũ: bản ghi đính chính mới trỏ về bản gốc qua `replaces_record_id`. Trường `correction_reason` trên bản đính chính lưu lý do đính chính — field này null trên mọi bản ghi thông thường, chỉ có giá trị trên correction record.

Cặp `reaction_level`/`reaction_note` được tách thành bảng `vaccination_reaction`. Một bản ghi tiêm có thể có nhiều phản ứng, mỗi phản ứng có `onset_at` và `resolved_at` riêng biệt. `resolved_at = NULL` nghĩa là triệu chứng chưa hết tại thời điểm ghi nhận.

Bảng `vaccination_reaction` bổ sung audit trail tương tự `vaccination_record`: `reported_by` (FK → users.id, immutable) ghi nhận người tạo bản ghi phản ứng; `report_source` (enum: `STAFF_OBSERVED` / `CITIZEN_SELF_REPORT`, immutable) phân loại nguồn — nhân viên y tế quan sát tại cơ sở trong thời gian theo dõi sau tiêm, hoặc công dân tự báo cáo triệu chứng sau khi rời cơ sở; `reported_at` (immutable, tự điền bởi `@CreatedDate`) ghi thời điểm tạo bản ghi. Hai nguồn này có ý nghĩa lâm sàng và pháp lý khác nhau nên bắt buộc phải phân biệt.

---

## 4. Index Strategy

**Nguyên tắc:** Chỉ tạo index khi có query rõ ràng cần tối ưu. Mỗi index làm chậm INSERT/UPDATE/DELETE vì database phải cập nhật cấu trúc index song song.

`vaccination_record` là bảng lớn nhất và được query nhiều nhất, cần ba index: theo `citizen_id` cho tra cứu lịch sử cá nhân, theo `batch_id` cho truy vết lô thu hồi, và index composite `(citizen_id, vaccine_id)` cho kiểm tra phác đồ tìm mũi gần nhất.

`appointment` cần index theo `citizen_id` cho endpoint lịch hẹn cá nhân, và index composite `(facility_id, preferred_date)` cho truy vấn danh sách lịch trong ngày của nhân viên y tế.

`facility_capacity` cần index theo `(facility_id, effective_from)` cho truy vấn tra cứu cấu hình công suất hiệu lực tại một ngày cụ thể.

`appointment_status_history` cần index theo `appointment_id` cho truy vấn lịch sử trạng thái của một lịch hẹn.

`vaccination_reaction` cần index theo `record_id` cho truy vấn phản ứng của một bản ghi tiêm.

---

## 5. Thiết Kế Tầng Service

### 5.1 Guard Clause Pattern — không if-else lồng nhau

Mỗi Service method xử lý theo thứ tự cố định: validate input (đã làm ở tầng DTO annotation), validate resource tồn tại và hợp lệ (`orElseThrow`), validate business rule (guard clause), rồi mới thực thi happy path. Mỗi điều kiện là một guard clause riêng biệt — fail fast, không lồng nhau.

Ví dụ thứ tự guard clause cho `createAppointment`: kiểm tra vaccine tồn tại → vaccine active → facility tồn tại → facility active → tra `facility_capacity` hiệu lực → đếm slot → kiểm tra lịch hẹn trùng → tra `vaccine_dose_schedule` → kiểm tra khoảng cách liều.

Ví dụ thứ tự guard clause cho `recordVaccination`: kiểm tra appointment tồn tại và SCHEDULED → batch tồn tại → batch ACTIVE → batch có `remaining > 0` → tạo record → giảm `remaining` → nếu `remaining == 0` đổi batch thành DEPLETED → cập nhật appointment thành VACCINATED → INSERT `appointment_status_history` — tất cả trong một `@Transactional`.

### 5.2 Kiểm tra công suất và phác đồ

Để kiểm tra slot, Service tra `facility_capacity` lấy bản ghi có `effective_from` lớn nhất không vượt quá `preferred_date`, lấy `max_slots_per_day`. Sau đó đếm `appointment` có `(facility_id, preferred_date, status = SCHEDULED)`. Nếu count ≥ max_slots_per_day thì từ chối.

Để kiểm tra phác đồ, Service lấy bản ghi VALID gần nhất của công dân cho vaccine đó, tính `nextDoseNumber = lastRecord.getDoseSchedule().getDoseNumber() + 1` (hoặc 1 nếu chưa có bản ghi nào). Sau đó tra `VaccineDoseScheduleRepository.findByVaccineIdAndDoseNumber(...)` — nếu không tìm thấy entry, ném `VACCINATION_SERIES_COMPLETED` (công dân đã hoàn thành toàn bộ phác đồ). Nếu tìm thấy, kiểm tra `days_after_previous` — nếu không đủ khoảng cách, trả về `BusinessException` kèm ngày sớm nhất có thể đặt. `dose_schedule_id` tìm được được gán vào `Appointment` ngay khi tạo.

### 5.3 Ghi nhận kết quả tiêm — Atomicity bắt buộc

Toàn bộ luồng `recordVaccination` phải nằm trong một `@Transactional`: tạo `vaccination_record`, INSERT các `vaccination_reaction` nếu có, giảm `batch.remaining`, đổi batch thành DEPLETED nếu cần, cập nhật `appointment.status` thành COMPLETED, INSERT `appointment_status_history`. Nếu bất kỳ bước nào fail thì rollback toàn bộ.

### 5.4 Invalidate và Correction Record

Quy trình đính chính gồm hai bước trong một `@Transactional`:

1. **UPDATE bản gốc**: chỉ đặt `status = INVALID` — đây là mutation duy nhất được phép trên bản gốc, một chiều, không thể đảo ngược.
2. **INSERT correction record**: tạo bản ghi mới với `replaces_record_id` trỏ về bản gốc và `correction_reason` ghi lý do đính chính. `created_by` do Spring `@CreatedBy` tự capture từ JWT — đây chính là người thực hiện invalidation, không cần lưu riêng.

Nếu bất kỳ bước nào fail thì rollback toàn bộ.

### 5.5 Phân tầng trách nhiệm

| Tầng | Trách nhiệm | Không được làm |
|---|---|---|
| Controller | Nhận DTO, gọi Service, trả ResponseEntity | Chứa business logic, gọi Repository trực tiếp |
| Service | Validation nghiệp vụ, orchestrate, convert DTO ↔ Entity | Viết query SQL phức tạp, biết về HTTP status |
| Repository | Thực thi query, trả Entity | Biết về DTO, chứa business logic |

---

## 6. Concurrency — Optimistic Locking

### 6.1 Vấn đề: Race Condition

Hai công dân đặt cùng slot cuối cùng đồng thời. Cả hai đọc `booked_slots = 49` trên `max_slots = 50`. Cả hai pass guard clause. Cả hai lưu appointment. Kết quả: slot bị cấp hai lần. Đây là lỗi về **timing**, không phải lỗi logic — code đúng vẫn gặp nếu không xử lý concurrency.

### 6.2 Giải pháp: @Version trên FacilityCapacity

`@Version` được đặt trên entity `FacilityCapacity` thay vì trên `Facility`. Quyết định này tránh việc mọi transaction đặt lịch phải lock bản ghi master chứa tên cơ sở và địa chỉ — vốn là thông tin gần như bất biến và không liên quan đến slot.

**Cơ chế hoạt động:** Transaction A và B cùng đọc `FacilityCapacity.version = 5`. A ghi trước, version tăng lên 6. B ghi sau với điều kiện `version = 5` — không còn dòng nào khớp, JPA throw `OptimisticLockException`. B bị rollback, client B nhận 409 Conflict.

### 6.3 Bắt exception tập trung

`OptimisticLockException` được bắt tập trung tại `GlobalExceptionHandler` và trả về 409 Conflict với thông báo rõ ràng yêu cầu thử lại. Không để exception này nổi lên thành 500.

### 6.4 Tại sao Optimistic thay vì Pessimistic?

Pessimistic Locking khóa dòng dữ liệu khi đọc (`SELECT FOR UPDATE`), đảm bảo tuyệt đối nhưng tạo hàng chờ. Với chuỗi tiêm chủng tư nhân, mỗi trung tâm VACCINATION_CENTER có nhiều slot trong ngày và lượng đặt lịch đồng thời tại cùng một slot là thấp — môi trường **low contention**. Optimistic Locking phù hợp hơn vì không làm chậm trường hợp bình thường, chỉ xử lý thêm khi xung đột thực sự xảy ra.

---

## 7. Xử Lý Lỗi Tập Trung

### 7.1 Exception hierarchy

```
RuntimeException
├── ResourceNotFoundException   → HTTP 404
├── BusinessException           → HTTP 400
├── DuplicateResourceException  → HTTP 409
└── UnauthorizedException       → HTTP 403
```

### 7.2 GlobalExceptionHandler

`@RestControllerAdvice` bắt tất cả exception và map về HTTP status + `ApiResponse` tương ứng: `ResourceNotFoundException` → 404, `BusinessException` → 400, `DuplicateResourceException` → 409, `OptimisticLockException` → 409 với thông báo thử lại, `MethodArgumentNotValidException` → 400 kèm danh sách field lỗi, `Exception` uncaught → 500 với thông báo generic (không expose stack trace).

### 7.3 ApiResponse Wrapper

Mọi response đều bọc trong `ApiResponse<T>` chứa bốn trường: `success` (boolean), `message` (string), `data` (generic T — null khi lỗi), `timestamp` (LocalDateTime). Hai factory method tĩnh: `ApiResponse.success(data)` và `ApiResponse.error(message)`.

---

## 8. API Contract

**Base URL:** `/vaccination`
**Auth:** `Authorization: Bearer <JWT>`
**Content-Type:** `application/json`

### Vaccine

| Method | Endpoint | Auth | Role | Status |
|---|---|---|---|---|
| POST | `/vaccines` | Required | FACILITY_ADMIN | 201 |
| GET | `/vaccines` | Public | — | 200 |
| GET | `/vaccines/{id}` | Public | — | 200 |
| PATCH | `/vaccines/{id}` | Required | FACILITY_ADMIN | 200 |
| PATCH | `/vaccines/{id}/deactivate` | Required | FACILITY_ADMIN | 200 |

### Disease

| Method | Endpoint | Auth | Role | Status |
|---|---|---|---|---|
| POST | `/diseases` | Required | FACILITY_ADMIN | 201 |
| GET | `/diseases` | Public | — | 200 |
| GET | `/diseases/{id}` | Public | — | 200 |
| PATCH | `/diseases/{id}` | Required | FACILITY_ADMIN | 200 |
| PATCH | `/diseases/{id}/deactivate` | Required | FACILITY_ADMIN | 200 |

### Manufacturer

| Method | Endpoint | Auth | Role | Status |
|---|---|---|---|---|
| POST | `/manufacturers` | Required | FACILITY_ADMIN | 201 |
| GET | `/manufacturers` | Required | MEDICAL_STAFF / FACILITY_ADMIN | 200 |
| GET | `/manufacturers/{id}` | Required | MEDICAL_STAFF / FACILITY_ADMIN | 200 |
| PATCH | `/manufacturers/{id}` | Required | FACILITY_ADMIN | 200 |

### Supplier

| Method | Endpoint | Auth | Role | Status |
|---|---|---|---|---|
| POST | `/suppliers` | Required | FACILITY_ADMIN | 201 |
| GET | `/suppliers` | Required | MEDICAL_STAFF / FACILITY_ADMIN | 200 |
| GET | `/suppliers/{id}` | Required | MEDICAL_STAFF / FACILITY_ADMIN | 200 |
| PATCH | `/suppliers/{id}` | Required | FACILITY_ADMIN | 200 |

### Facility

| Method | Endpoint | Auth | Role | Status |
|---|---|---|---|---|
| POST | `/facilities` | Required | FACILITY_ADMIN | 201 |
| GET | `/facilities` | Public | — | 200 |
| GET | `/facilities/{id}` | Public | — | 200 |
| PATCH | `/facilities/{id}` | Required | FACILITY_ADMIN | 200 |
| PATCH | `/facilities/{id}/deactivate` | Required | FACILITY_ADMIN | 200 |
| POST | `/facilities/{id}/capacity` | Required | FACILITY_ADMIN | 201 |
| GET | `/facilities/{id}/capacity` | Required | FACILITY_ADMIN | 200 |

### Vaccine Batch

| Method | Endpoint | Auth | Role | Status | Ghi chú |
|---|---|---|---|---|---|
| POST | `/facilities/{id}/batches` | Required | FACILITY_ADMIN | 201 | Nhập lô mới vào cơ sở |
| GET | `/facilities/{id}/batches` | Required | MEDICAL_STAFF / FACILITY_ADMIN | 200 | Xem danh sách lô tại cơ sở |
| PATCH | `/batches/{id}/recall` | Required | FACILITY_ADMIN | 200 | Thu hồi lô có vấn đề |

### Appointment

| Method | Endpoint | Auth | Role | Status | Ghi chú |
|---|---|---|---|---|---|
| POST | `/appointments` | Required | CITIZEN | 201 | |
| GET | `/appointments/my` | Required | CITIZEN | 200 | |
| GET | `/appointments/today` | Required | MEDICAL_STAFF | 200 | |
| PATCH | `/appointments/{id}/cancel` | Required | CITIZEN | 200 | Bắt buộc có reason |
| PATCH | `/appointments/{id}/no-show` | Required | MEDICAL_STAFF | 200 | |
| GET | `/appointments/{id}/history` | Required | MEDICAL_STAFF / FACILITY_ADMIN | 200 | Lịch sử trạng thái |

### Vaccination Record

| Method | Endpoint | Auth | Role | Status | Ghi chú |
|---|---|---|---|---|---|
| POST | `/vaccination-records` | Required | MEDICAL_STAFF | 201 | Ghi nhận kết quả tiêm trực tiếp |
| POST | `/vaccination-records/retrospective` | Required | MEDICAL_STAFF | 201 | Nhập liệu hồi tố |
| PATCH | `/vaccination-records/{id}/invalidate` | Required | MEDICAL_STAFF | 200 | Vô hiệu hóa bản ghi sai |
| GET | `/citizens/{id}/vaccination-records` | Required | CITIZEN (own) / MEDICAL_STAFF | 200 | Lịch sử tiêm |

### Citizen (Nghị định 13)

| Method | Endpoint | Auth | Role | Status | Ghi chú |
|---|---|---|---|---|---|
| GET | `/citizens/me` | Required | CITIZEN | 200 | Xem toàn bộ dữ liệu cá nhân đang lưu |
| PATCH | `/citizens/me` | Required | CITIZEN | 200 | Cập nhật thông tin cá nhân |

### Auth

| Method | Endpoint | Auth | Status |
|---|---|---|---|
| POST | `/auth/register` | Public | 201 |
| POST | `/auth/login` | Public | 200 |

---

## 9. Spring Security + JWT

### 9.1 Luồng xác thực

Bước 1: Client gửi `POST /vaccination/auth/login`. Bước 2: Server xác thực, tạo JWT chứa `userId` và `role`, ký bằng secret key, set expiration. Bước 3: Client lưu token, gửi kèm `Authorization: Bearer <token>` trong mọi request. Bước 4: `JwtFilter` giải mã token, inject vào `SecurityContext`. Bước 5: `SecurityConfig` kiểm tra role, từ chối nếu không hợp lệ.

### 9.2 Cấu hình phân quyền

Các endpoint public (không cần auth): `GET /vaccines/**`, `GET /facilities/**` (không bao gồm `/capacity`), `GET /diseases/**`, `POST /auth/**`.

Các endpoint chỉ FACILITY_ADMIN: mọi request ghi (POST/PATCH) vào `/vaccines/**`, `/diseases/**`, `/manufacturers/**`, `/suppliers/**`, `/facilities/**`, `/batches/**`.

Các endpoint chỉ MEDICAL_STAFF: `GET /manufacturers/**`, `GET /suppliers/**`, `GET /appointments/today`, `PATCH /appointments/*/no-show`, `POST /vaccination-records/**`, `PATCH /vaccination-records/*/invalidate`, `GET /appointments/*/history`.

Các endpoint chỉ CITIZEN: `POST /appointments`, `GET /appointments/my`, `PATCH /appointments/*/cancel`, `GET /citizens/me`, `PATCH /citizens/me`.

`GET /citizens/{id}/vaccination-records` cần logic kiểm tra trong Service layer — CITIZEN chỉ được xem record của chính mình (`id == authenticated user id`), MEDICAL_STAFF được xem record của công dân tại cơ sở mình. Logic này không thể biểu diễn đủ bằng `hasRole` đơn thuần nên được xử lý trong Service.

---

## 10. DTO — Quy Tắc và Cấu Trúc

### 10.1 Đặt tên nhất quán

| Mục đích | Convention | Ví dụ |
|---|---|---|
| Tạo mới | `CreateXxxRequest` | `CreateVaccineRequest` |
| Cập nhật | `UpdateXxxRequest` | `UpdateFacilityRequest` |
| Hành động đặc thù | `XxxActionRequest` | `InvalidateRecordRequest` |
| Trả về đầy đủ | `XxxResponse` | `AppointmentResponse` |
| Trả về rút gọn (danh sách) | `XxxSummary` | `VaccineSummary` |

### 10.2 Nguyên tắc

Request DTO đặt validation annotation (`@NotBlank`, `@NotNull`, `@Min`, `@Future`, `@FutureOrPresent`). Response DTO không bao giờ expose `password`, `created_by`, foreign key thô, thông tin nhạy cảm. `XxxSummary` cho danh sách tránh over-fetching.

`RetrospectiveRecordRequest` cần trường `dataSource` để Service phân nhánh xử lý đúng cho từng tình huống (`PAPER_BOOK`, `LAB_RESULT`, `SELF_REPORT`). `RecordVaccinationRequest` không cần trường phản ứng trực tiếp — phản ứng được gửi dưới dạng list `VaccinationReactionRequest` lồng bên trong request.

### 10.3 Ví dụ: CreateVaccineRequest

`CreateVaccineRequest` sau refactor chứa: `name` (NotBlank, Size max 200), `category` (NotNull, enum VaccineCategory). Không còn các trường `scientificName`, `manufacturer`, `requiredDoses`, `daysBetweenDoses` — những thông tin này được gửi qua endpoint riêng hoặc entity riêng. Phác đồ liều được tạo qua endpoint `POST /vaccines/{id}/dose-schedules` sau khi vaccine đã được tạo.

---

## 11. Quy Trình Chuyển Đổi Từ Nghiệp Vụ Sang Code

### 11.1 Bước 1 — Viết văn xuôi trước khi mở IDE

Trước khi viết bất kỳ dòng code nào, viết ra đoạn văn ngắn mô tả chính xác method sắp làm. Không phải pseudo-code, không phải comment — mà là văn xuôi tự nhiên như đang giải thích cho người khác nghe.

Ví dụ với `createAppointment`: *"Nhận request từ công dân. Kiểm tra vaccine tồn tại và active. Kiểm tra facility tồn tại và active. Tra facility_capacity lấy cấu hình hiệu lực tại ngày đặt. Kiểm tra còn slot trong ngày. Kiểm tra chưa có lịch hẹn scheduled cho cùng vaccine. Xác định dose_number tiếp theo từ lịch sử vaccination_record. Tra vaccine_dose_schedule lấy days_after_previous. Kiểm tra đủ khoảng cách từ mũi trước. Nếu tất cả pass, tạo appointment SCHEDULED, INSERT appointment_status_history, trả về response."*

Bài tập này buộc liệt kê đầy đủ điều kiện trước khi code — và thường ngay trong lúc viết văn xuôi sẽ tự phát hiện tình huống chưa nghĩ đến.

### 11.2 Bước 2 — Bảng "What Can Go Wrong"

Với mỗi use case, tự hỏi ba câu hỏi có hệ thống trước khi code.

**Câu hỏi 1 — Input có thể sai theo những cách nào?**
Tầng validation đầu vào — field null, giá trị âm, chuỗi rỗng, ngày trong quá khứ. Xử lý bằng annotation trong Request DTO.

**Câu hỏi 2 — Resource được tham chiếu có thể không tồn tại hoặc không hợp lệ không?**
Tầng validation tồn tại — vaccine không tồn tại, facility inactive, batch đã hết. Xử lý bằng `orElseThrow` và guard clause.

**Câu hỏi 3 — Nghiệp vụ có quy tắc nào bị vi phạm không?**
Tầng business rule — đặt lịch trùng, chưa đủ khoảng cách liều, slot đầy, race condition. Tầng phức tạp nhất, đòi hỏi hiểu sâu domain.

Ví dụ đầy đủ cho `createAppointment`:

| Tầng | Tình huống | Xử lý | HTTP Status |
|---|---|---|---|
| Input | `preferredDate` là ngày trong quá khứ | `@FutureOrPresent` trong DTO | 400 |
| Input | `vaccineId` null | `@NotNull` trong DTO | 400 |
| Input | `facilityId` null | `@NotNull` trong DTO | 400 |
| Resource | Vaccine không tồn tại | `orElseThrow ResourceNotFoundException` | 404 |
| Resource | Vaccine đang inactive | Guard clause + `BusinessException` | 400 |
| Resource | Facility không tồn tại | `orElseThrow ResourceNotFoundException` | 404 |
| Resource | Facility đang inactive | Guard clause + `BusinessException` | 400 |
| Resource | Không tìm thấy FacilityCapacity hiệu lực | Guard clause + `BusinessException` | 400 |
| Business | Slot đã đầy | Đếm slot theo FacilityCapacity + `BusinessException` | 400 |
| Business | Đã có lịch hẹn pending cùng vaccine | Query kiểm tra + `DuplicateResourceException` | 409 |
| Business | Chưa đủ ngày giữa các liều | Tra VaccineDoseSchedule + `BusinessException` với ngày sớm nhất | 400 |
| Concurrency | Hai người cùng lấy slot cuối | `@Version` trên FacilityCapacity + `OptimisticLockException` | 409 |

### 11.3 Bước 3 — Happy Path trước, Edge Case sau

Viết luồng thành công hoàn chỉnh từ đầu đến cuối trước — Controller nhận request, Service xử lý, Repository lưu, Service trả response. Khi happy path chạy được, mới quay lại bổ sung từng guard clause một theo bảng ở bước 2. Test ngay sau mỗi guard clause thêm vào — đừng thêm cùng lúc rồi mới test.

### 11.4 Bước 4 — Nguyên tắc Single Level of Abstraction

Public method chỉ chứa các bước ở mức cao — validate, build, save, return. Chi tiết implementation như "set từng field một" nằm trong private helper method. Ví dụ: `createAppointment` gọi `validateAppointmentRequest(request, citizenId)` rồi `buildAppointment(...)` rồi `save(...)` rồi `toResponse(...)` — không có một dòng field assignment nào ở public method.

### 11.5 Bước 5 — Test từng tình huống lỗi chủ động

Sau khi code xong, không chỉ test happy path. Dùng Postman hoặc REST Client để chủ động tạo ra từng tình huống lỗi và xác nhận hệ thống phản hồi đúng:

```
✓ POST vaccine với name đã tồn tại → 409
✓ POST appointment với vaccineId không tồn tại → 404
✓ POST appointment với ngày hôm qua → 400
✓ POST appointment khi slot đã đầy → 400
✓ POST appointment khi chưa đủ ngày giữa các liều → 400 với thông báo ngày sớm nhất
✓ POST vaccination-record khi batch đã DEPLETED → 400
✓ GET vaccination-records của người khác với role CITIZEN → 403
✓ POST appointment khi FacilityCapacity chưa được cấu hình → 400
✓ PATCH vaccination-records/{id}/invalidate khi record đã INVALID → 400
✓ Race condition: hai request đồng thời vào slot cuối → một 201, một 409
```

Mỗi tình huống trong bảng "What Can Go Wrong" phải có ít nhất một test case thủ công tương ứng.

---

## 12. GitHub Workflow

### 12.1 Branch Strategy

```
main          → Code ổn định, có thể demo bất cứ lúc nào
  └── develop → Nhánh tích hợp
        ├── feature/administrative-unit
        ├── feature/disease-crud
        ├── feature/manufacturer-supplier-crud
        ├── feature/vaccine-crud
        ├── feature/facility-crud
        ├── feature/facility-capacity
        ├── feature/vaccine-batch
        ├── feature/jwt-auth
        ├── feature/appointment-booking
        ├── feature/appointment-status-history
        ├── feature/vaccination-record
        ├── feature/vaccination-reaction
        └── fix/appointment-slot-count
```

### 12.2 Conventional Commits

Format: `type(scope): mô tả ngắn gọn ở thì hiện tại`

```
feat(disease): add CRUD endpoints for disease management (FACILITY_ADMIN only)
feat(manufacturer): add manufacturer and supplier management
feat(vaccine): add CRUD endpoints with dose schedule and disease mapping
feat(facility): add facility management with capacity configuration
feat(facility): move @Version from Facility to FacilityCapacity
feat(batch): add vaccine batch management with manufacturer and supplier FK
feat(appointment): implement slot check against FacilityCapacity
feat(appointment): implement dose interval check against VaccineDoseSchedule
feat(appointment): add AppointmentStatusHistory on every status transition
feat(appointment): handle race condition with optimistic locking on FacilityCapacity
feat(record): add vaccination record with batch traceability
feat(record): add VaccinationReaction as separate entity
feat(record): implement invalidate and correction record with replaces_record_id and correction_reason
feat(auth): implement JWT authentication and role-based authorization
fix(appointment): resolve NPE when facility has no active capacity config
refactor(service): extract guard clauses into validateAppointmentRequest
docs(readme): add API contract and setup instructions
```

### 12.3 Pull Request Template

```markdown
## What
Implement appointment booking with slot check against FacilityCapacity
and dose interval validation against VaccineDoseSchedule.

## Why
Sprint 3 core deliverable — central business logic of the system.

## Tested
- POST /vaccination/appointments khi slot đầy → 400 ✓
- POST /vaccination/appointments vi phạm khoảng cách liều → 400 + ngày sớm nhất ✓
- POST /vaccination/appointments trùng lịch hẹn pending → 409 ✓
- POST /vaccination/appointments khi FacilityCapacity chưa cấu hình → 400 ✓
- Race condition: hai request đồng thời vào slot cuối → một 201, một 409 ✓
- MEDICAL_STAFF POST /vaccination/vaccines → 403 ✓
- CITIZEN GET /vaccination/appointments/my → 200, chỉ thấy lịch của mình ✓
- AppointmentStatusHistory có hàng mới sau mỗi thay đổi trạng thái ✓
```

---

## 13. Lộ Trình Sprint — Góc Nhìn Kỹ Thuật

| Sprint | Nội dung | Output kiểm chứng |
|---|---|---|
| 0 | Setup project (Java 21, Spring Boot 4.0.6), schema DB đầy đủ (17 bảng), seed data, GitHub | `GET /vaccination/health` → 200, schema có data mẫu |
| 1 | AdministrativeUnit, Disease, Manufacturer, Supplier, Vaccine + VaccineDoseSchedule + VaccineDisease, Facility + FacilityCapacity, VaccineBatch, GlobalExceptionHandler, Optimistic Locking trên FacilityCapacity | Mọi error case trả đúng status, `@Version` trên FacilityCapacity hoạt động |
| 2 | Spring Security + JWT + phân quyền 3 role: CITIZEN / MEDICAL_STAFF / FACILITY_ADMIN | 401 khi thiếu token, 403 khi sai role |
| 3 | Appointment — slot check từ FacilityCapacity, dose interval check từ VaccineDoseSchedule, race condition, AppointmentStatusHistory cho mọi chuyển trạng thái | Không đặt được slot đầy, không vi phạm phác đồ, 409 khi race condition, history có đủ hàng |
| 4 | VaccinationRecord — ghi nhận + truy vết lô + VaccinationReaction + invalidate + `/citizens/{id}/vaccination-records` | Không DELETE record, đính chính đúng, CITIZEN chỉ xem không sửa, reaction ghi đủ |
| 5 | Polish, validation đầy đủ, README, Deploy | Public URL hoạt động, README đầy đủ |

---

## 14. Các Quyết Định Kỹ Thuật Quan Trọng

**Tại sao tách `users`, `citizen_profile`, `medical_staff_profile`?** Single Responsibility — tách authentication data khỏi domain data. Tránh sparse table. Cho phép ẩn danh hóa dữ liệu cá nhân mà không ảnh hưởng lịch sử. FACILITY_ADMIN không có profile riêng vì không gắn với cơ sở cụ thể.

**Tại sao phone là định danh đăng nhập chính?** Người dùng Việt Nam ưu tiên số điện thoại hơn email. Phone bắt buộc, email tùy chọn — phù hợp với thực tế sử dụng.

**Tại sao tách `vaccine_dose_schedule` thay vì lưu `required_doses`/`days_between_doses` trực tiếp trong `vaccine`?** Phác đồ thực tế có khoảng cách giữa các liều không đều nhau (ví dụ Engerix-B: liều 1→2 là 30 ngày, liều 2→3 là 150 ngày). Cặp trường tĩnh không biểu diễn được cấu trúc này. Bảng `vaccine_dose_schedule` cho phép mô tả bất kỳ phác đồ nào mà không cần thay đổi schema.

**Tại sao có entity `disease` riêng và quan hệ nhiều-nhiều với `vaccine`?** Một vaccine có thể phòng ngừa nhiều bệnh và một bệnh có thể được phòng ngừa bởi nhiều vaccine — đây là quan hệ thực tế của dữ liệu. Lưu tên bệnh dạng chuỗi trong `vaccine` không mô hình hóa được quan hệ này và khiến tra cứu theo bệnh phải dùng LIKE.

**Tại sao tách `manufacturer` và `supplier` thành entity riêng thay vì lưu chuỗi?** Chuỗi tự do không cho phép tra cứu đáng tin cậy — truy vết toàn bộ lô từ một nhà sản xuất phải dùng LIKE, dễ bỏ sót do typo. Tách entity đảm bảo toàn vẹn tham chiếu, cho phép JOIN chính xác và quản lý danh mục nhà sản xuất/nhà cung cấp độc lập. `manufacturer` và `supplier` là hai vai trò khác nhau trong chuỗi cung ứng nên được tách bảng riêng.

**Tại sao tách `facility_capacity` khỏi `facility`?** Hai lý do: (1) Công suất thay đổi theo thời gian — bảng lịch sử với `effective_from` cho phép thay đổi mà không mất dữ liệu cũ. (2) `@Version` cho Optimistic Locking đặt trên `facility` khiến mọi transaction đặt lịch phải lock bản ghi master chứa địa chỉ cơ sở — thông tin gần như bất biến và không liên quan. Đặt `@Version` trên `facility_capacity` lock đúng resource cần lock.

**Tại sao MEDICAL_STAFF không có quyền CRUD vaccine?** Phân chia trách nhiệm rõ ràng: FACILITY_ADMIN quản lý danh mục hệ thống, MEDICAL_STAFF thực hiện nghiệp vụ lâm sàng. Nguyên tắc Least Privilege — chỉ cấp quyền cần thiết cho công việc.

**Tại sao CITIZEN chỉ được xem bản ghi tiêm, không được chỉnh sửa?** Bản ghi tiêm chủng là chứng từ pháp lý — chỉ MEDICAL_STAFF có thẩm quyền ghi nhận. Công dân có quyền xem để kiểm tra, nhưng không thể tự ý thay đổi hồ sơ y tế của mình.

**Tại sao `vaccination_record` là content-immutable thay vì fully immutable?** Chứng từ pháp lý y tế — tương tự bút toán kế toán không xóa. Các trường sự kiện lâm sàng (ai tiêm, tiêm gì, khi nào, ở đâu) không bao giờ thay đổi. Hai trường trạng thái hành chính (`status`, `verified_by`/`verified_at`) là controlled mutation: đây là bảng query nhiều nhất trong hệ thống, cho phép `WHERE status = 'VALID'` thay vì `NOT EXISTS` subquery tốn kém. Mutation chỉ một chiều, chỉ qua endpoint chuyên biệt.

**Tại sao chiều của `replaces_record_id` được đảo lại và tại sao `correction_reason` nằm trên correction record?** Phiên bản cũ dùng `corrected_by_record_id` trên bản gốc — vi phạm tính bất biến vì bản gốc phải UPDATE để thêm FK. Phiên bản mới đặt `replaces_record_id` trên bản đính chính trỏ về bản gốc — bản gốc không bị chạm đến. Cùng lý do, `correction_reason` (lý do đính chính) thuộc về sự kiện đính chính, không phải thuộc tính của bản gốc — đặt trên correction record là đúng chỗ về mặt semantic.

**Tại sao bỏ `administered_by`?** Trong SYSTEM-only flow (sprint hiện tại), người thực hiện tiêm luôn là người tạo bản ghi — `created_by` (Spring `@CreatedBy`) đã đủ. Khi implement RETROSPECTIVE flow ở sprint sau, sẽ cân nhắc thêm lại với thiết kế phù hợp hơn (có thể kết hợp FK và free text).

**Tại sao bỏ `data_source`?** RETROSPECTIVE flow (PAPER_BOOK, LAB_RESULT, SELF_REPORT) dời sang sprint sau. Sprint hiện tại chỉ có SYSTEM flow — field không có giá trị phân biệt và thêm phức tạp khi chưa cần thiết.

**Tại sao bỏ `invalidated_by` và `invalidated_reason`, thay bằng `correction_reason` trên correction record?** `invalidated_by` redundant hoàn toàn — `created_by` của correction record (Spring `@CreatedBy`) đã là người thực hiện invalidation. `invalidated_reason` là lý do của sự kiện đính chính, không phải thuộc tính của bản gốc — đặt trên bản gốc là sai chỗ semantic. Chuyển sang `correction_reason` trên correction record giảm mutation bản gốc từ 3 fields xuống còn 1 (`status`).

**Tại sao tách `vaccination_reaction` thay vì lưu `reaction_level`/`reaction_note` trong `vaccination_record`?** Một lần tiêm có thể phát sinh nhiều triệu chứng với mức độ và thời điểm xuất hiện/kết thúc khác nhau. Cặp trường tĩnh trên record không biểu diễn được cấu trúc này. Bảng riêng cho phép lưu đúng từng triệu chứng với `onset_at` và `resolved_at` chính xác.

**Tại sao `appointment_status_history` thay thế `cancel_reason` tĩnh?** Trường tĩnh chỉ lưu được lý do của một lần thay đổi và không phân biệt được giữa CANCELLED và NO_SHOW. Bảng lịch sử cung cấp audit trail đầy đủ cho mọi chuyển trạng thái, kèm người thực hiện và thời điểm — thông tin có giá trị pháp lý khi tranh chấp.

**Tại sao Optimistic thay vì Pessimistic Locking?** Low contention environment — hàng triệu người đặt lịch tại hàng nghìn cơ sở. Optimistic không tạo hàng chờ, phù hợp hơn cho throughput cao.

**Tại sao không dùng Swagger UI?** Dự án này dùng Postman / REST Client để test thay thế. Swagger loại bỏ một dependency và giảm configuration overhead.

**Tại sao `APPOINTMENT` và `VACCINATION_RECORD` dùng `dose_schedule_id` FK thay vì integer `dose_number`?** Ba vấn đề của integer rời rạc: (1) cùng tên `dose_number` xuất hiện ở nhiều bảng với ngữ cảnh khác nhau — phác đồ, lịch hẹn, bản ghi — gây mơ hồ khi đọc code; (2) không có referential integrity ở tầng DB — có thể ghi nhận "mũi 5" cho vaccine chỉ có 3 mũi mà DB không chặn; (3) JOIN phải dùng hai điều kiện `(vaccine_id, dose_number)` thay vì một FK. FK trực tiếp giải quyết cả ba: `dose_number` chỉ sống ở `vaccine_dose_schedule` là source of truth duy nhất, DB tự enforce không thể tham chiếu đến bước phác đồ không tồn tại, và JOIN đơn giản hơn.

**Tại sao `totalDoses` không lưu thành cột trong `VACCINE`?** Phác đồ vaccine là kiến thức y tế có thể cập nhật — lưu `total_doses` trong `VACCINE` tạo dư thừa với `vaccine_dose_schedule` và mang rủi ro inconsistency thực sự khi admin thêm/xóa bước phác đồ. `vaccine.getDoseSchedules().size()` luôn trả về giá trị đúng vì `VACCINE_DOSE_SCHEDULE` là nguồn sự thật duy nhất.

**Tại sao Java 21 và Spring Boot 4.0.6?** Java 21 là LTS mới nhất, mang Virtual Threads (Project Loom) và các tính năng ngôn ngữ như Records, Pattern Matching. Spring Boot 4.x yêu cầu Java 17 tối thiểu và Java 21 được recommend — stack hiện đại nhất trong hệ sinh thái Java enterprise.
