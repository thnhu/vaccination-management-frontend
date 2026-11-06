# Đặc Tả Thiết Kế Dữ Liệu — Hệ Thống Quản Lý Tiêm Chủng Tư Nhân

**Phiên bản:** 4.1  
**Cập nhật:** Tháng 6/2026

Tài liệu này mô tả thiết kế dữ liệu chính thức của hệ thống quản lý tiêm chủng tư nhân (mô hình chuỗi như VNVC) sau khi hoàn thành đợt refactor toàn bộ schema. Các entity được trình bày theo thứ tự từ ít phụ thuộc đến nhiều phụ thuộc, phản ánh đúng thứ tự tạo bảng khi migration.

---

## 1. `AdministrativeUnit`

Entity quản lý đơn vị hành chính (tỉnh/thành, phường/xã). Được thiết kế để phản ánh đúng tính lịch sử của dữ liệu địa chính — một đơn vị hành chính thay đổi trạng thái theo các đợt cải cách có hiệu lực từ ngày cụ thể, không bị deactivate tùy ý.

| Tên trường | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `BIGINT` | PK, AUTO_INCREMENT | |
| `code` | `VARCHAR(20)` | UNIQUE, NOT NULL | Mã đơn vị hành chính |
| `name` | `NVARCHAR(100)` | NOT NULL | Tên đầy đủ |
| `type` | `ENUM` | NOT NULL | `AdministrativeUnitType`: `PROVINCE` \| `WARD` |
| `parent_code` | `VARCHAR(20)` | FK → `self(code)` | `NULL` nếu là cấp tỉnh |
| `valid_from` | `DATE` | NOT NULL | Ngày đơn vị có hiệu lực |
| `valid_to` | `DATE` | NULL | `NULL` = đang còn hiệu lực |

> **Lưu ý:** Đơn vị còn hiệu lực khi `valid_to IS NULL`. Không sử dụng trường `active` boolean.

---

## 2. `Disease`

Entity danh mục bệnh. `scientific_name` được chuyển về đây từ `Vaccine` vì về bản chất là thuộc tính của hoạt chất phòng bệnh, không phải thuộc tính của sản phẩm vaccine thương mại. `icd10_code` là trường bắt buộc để tích hợp với các hệ thống y tế và báo cáo quốc tế.

| Tên trường | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `BIGINT` | PK, AUTO_INCREMENT | |
| `icd10_code` | `VARCHAR(10)` | UNIQUE, NOT NULL | Mã ICD-10 |
| `name` | `NVARCHAR(200)` | NOT NULL | Tên bệnh |
| `scientific_name` | `NVARCHAR(200)` | NULL | Tên khoa học (chuyển từ `Vaccine`) |
| `description` | `NVARCHAR(500)` | NULL | Mô tả |
| `active` | `BIT` | DEFAULT 1 | Trạng thái danh mục |

---

## 3. `Manufacturer`

Entity mới được tách ra để chuẩn hóa 3NF. Trước đây `Vaccine` lưu `manufacturer` và `countryOfOrigin` dạng chuỗi tự do, khiến `countryOfOrigin` phụ thuộc vào nhà sản xuất thay vì vào vaccine — vi phạm 3NF và tiềm ẩn update anomaly khi hãng dược chuyển địa điểm sản xuất.

| Tên trường | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `BIGINT` | PK, AUTO_INCREMENT | |
| `name` | `NVARCHAR(100)` | UNIQUE, NOT NULL | Tên nhà sản xuất |
| `country_of_origin` | `NVARCHAR(100)` | NOT NULL | Quốc gia sản xuất |
| `contact_info` | `NVARCHAR(300)` | NULL | Thông tin liên hệ |
| `active` | `BIT` | DEFAULT 1 | |

---

## 4. `Supplier`

Entity mới được tách ra để chuẩn hóa thông tin nguồn cung cấp lô vaccine. Trước đây `VaccineBatch` lưu `suppliedBy` dạng chuỗi tự do, khiến việc truy vết toàn bộ lô từ một nguồn cung cụ thể phải dùng `LIKE` — không đáng tin cậy.

| Tên trường | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `BIGINT` | PK, AUTO_INCREMENT | |
| `name` | `NVARCHAR(100)` | UNIQUE, NOT NULL | Tên nhà cung cấp |
| `country` | `NVARCHAR(100)` | NULL | Quốc gia |
| `contact_info` | `NVARCHAR(300)` | NULL | Thông tin liên hệ |
| `active` | `BIT` | DEFAULT 1 | |

---

## 5. `Vaccine`

Entity mô tả loại vaccine. Sau refactor, các trường vi phạm chuẩn hóa đã được loại bỏ hoặc chuyển về entity phù hợp: `scientific_name` chuyển sang `Disease`, `manufacturer` và `countryOfOrigin` được thay bằng FK vào `Manufacturer`, `price` chuyển sang `VaccineBatch`, và cặp `requiredDoses`/`daysBetweenDoses` được thay bằng bảng `vaccine_dose_schedule` để mô tả đúng phác đồ có khoảng cách không đều giữa các liều.

| Tên trường | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `BIGINT` | PK, AUTO_INCREMENT | |
| `name` | `NVARCHAR(200)` | NOT NULL, UNIQUE | Tên thương mại |
| `category` | `ENUM` | NOT NULL | `VaccineCategory`: `CHILD` \| `ADULT` \| `PREGNANT_WOMEN` \| `ELDERLY` \| `ALL_AGES` |
| `manufacturer_id` | `BIGINT` | FK → `manufacturer(id)`, NULL | Chưa implement — sẽ thêm khi hoàn thiện Manufacturer module |
| `active` | `BIT` | DEFAULT 1 | |

### 5.1 Bảng liên kết `vaccine_disease`

Quan hệ nhiều-nhiều giữa `Vaccine` và `Disease`. Được thiết kế như một entity đầy đủ để cho phép bổ sung metadata (ví dụ: mức độ hiệu quả bảo vệ) trong tương lai.

| Tên trường | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `vaccine_id` | `BIGINT` | FK → `vaccine(id)` | PK composite |
| `disease_id` | `BIGINT` | FK → `disease(id)` | PK composite |
| `efficacy_rate` | `DECIMAL(5,2)` | NULL | Tỷ lệ hiệu quả bảo vệ (%) |

### 5.2 Bảng `vaccine_dose_schedule`

Thay thế cặp `requiredDoses`/`daysBetweenDoses`. Mỗi hàng mô tả một liều trong phác đồ và số ngày cần chờ sau liều trước — cho phép biểu diễn đúng các phác đồ có khoảng cách không đều như Engerix-B (30 ngày giữa liều 1–2, 150 ngày giữa liều 2–3).

| Tên trường | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `vaccine_id` | `BIGINT` | FK → `vaccine(id)` | PK composite |
| `dose_number` | `INT` | NOT NULL | Số thứ tự liều (1, 2, 3…) |
| `days_after_previous` | `INT` | NULL | `NULL` nếu là liều đầu tiên |

> **Lưu ý:** `UNIQUE(vaccine_id, dose_number)`. Số lượng hàng cho một `vaccine_id` chính là tổng số liều yêu cầu trong phác đồ.

---

## 6. `Facility`

Entity thông tin định danh cơ sở tiêm chủng. Sau refactor, bảng này chỉ chứa thông tin master gần như bất biến. Thông tin vận hành (`maxSlotsPerDay`) được tách sang `facility_capacity` để tránh coupling không cần thiết — trước đây `@Version` cho Optimistic Locking đặt trên bảng master khiến mọi transaction đặt lịch phải lock bản ghi chứa địa chỉ.

| Tên trường | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `BIGINT` | PK, AUTO_INCREMENT | |
| `name` | `NVARCHAR(200)` | NOT NULL | Tên cơ sở |
| `facility_type` | `ENUM` | NOT NULL | `FacilityType`: `VACCINATION_CENTER` |
| `address` | `NVARCHAR(300)` | NOT NULL | Địa chỉ chi tiết |
| `province_code` | `VARCHAR(20)` | FK → `administrative_unit(code)` | |
| `ward_code` | `VARCHAR(20)` | FK → `administrative_unit(code)` | |
| `phone` | `VARCHAR(20)` | NULL | |
| `active` | `BIT` | DEFAULT 1 | |

> **Lưu ý:** Tầng Service đảm bảo `ward.parent_code = province_code` khi tạo hoặc cập nhật `Facility`.

### 6.1 Bảng `facility_capacity`

Lưu lịch sử cấu hình năng lực theo từng giai đoạn. `@Version` cho Optimistic Locking được đặt tại đây.

| Tên trường | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `BIGINT` | PK, AUTO_INCREMENT | |
| `facility_id` | `BIGINT` | FK → `facility(id)` | |
| `max_slots_per_day` | `INT` | NOT NULL | |
| `effective_from` | `DATE` | NOT NULL | |
| `version` | `BIGINT` | NOT NULL | Optimistic Locking |

---

## 7. `CitizenProfile`

Entity hồ sơ công dân. `province` được chuyển từ `VARCHAR` tự do sang FK chuẩn hóa vào `AdministrativeUnit`, đảm bảo tính nhất quán với `Facility` và cho phép query địa lý liên kết hai entity. Toàn hệ thống thống nhất dùng `user_id` làm tham chiếu đến công dân — `id` của `citizen_profile` là surrogate key nội bộ, không được dùng làm FK ở các bảng khác.

> **Lưu ý:** `full_name` và `phone` của công dân được lưu trong bảng `users` (không lặp lại ở đây). `citizen_profile` chỉ chứa thông tin định danh và địa chỉ riêng của công dân.

| Tên trường | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `BIGINT` | PK, AUTO_INCREMENT | Surrogate key nội bộ, không dùng làm FK |
| `user_id` | `BIGINT` | UNIQUE, FK → `users(id)` | Tham chiếu chính trong toàn hệ thống |
| `date_of_birth` | `DATE` | NOT NULL | |
| `gender` | `ENUM` | NOT NULL | `MALE` \| `FEMALE` \| `OTHER` |
| `id_card_number` | `VARCHAR(20)` | UNIQUE | |
| `address` | `NVARCHAR(300)` | NULL | Địa chỉ chi tiết dạng free text |
| `province_code` | `VARCHAR(20)` | FK → `administrative_unit(code)` | |
| `ward_code` | `VARCHAR(20)` | FK → `administrative_unit(code)` | |

---

## 8. `VaccineBatch`

Entity lô vaccine. `price` được chuyển về đây từ `Vaccine` vì giá là thuộc tính của lô nhập kho — cùng một vaccine có thể miễn phí tại trạm y tế công và có phí tại bệnh viện tư, giá thay đổi theo từng đợt nhập hàng. `suppliedBy` được chuẩn hóa thành FK vào `Supplier`. `recalled_at` và `recalled_by` được bổ sung để đảm bảo audit trail cho hành động thu hồi có hậu quả pháp lý nghiêm trọng.

| Tên trường | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `BIGINT` | PK, AUTO_INCREMENT | |
| `vaccine_id` | `BIGINT` | FK → `vaccine(id)` | |
| `supplier_id` | `BIGINT` | FK → `supplier(id)` | Thay thế `suppliedBy VARCHAR` |
| `batch_number` | `VARCHAR(50)` | NOT NULL | Số lô |
| `manufacture_date` | `DATE` | NOT NULL | |
| `expiry_date` | `DATE` | NOT NULL | |
| `quantity` | `INT` | NOT NULL | Số liều nhập kho ban đầu |
| `remaining` | `INT` | NOT NULL | Cached value — xem ghi chú |
| `price` | `DECIMAL(15,2)` | NOT NULL | Chuyển từ `Vaccine` |
| `status` | `ENUM` | NOT NULL | `ACTIVE` \| `EXHAUSTED` \| `EXPIRED` \| `RECALLED` |
| `recalled_at` | `DATETIME2` | NULL | |
| `recalled_by` | `BIGINT` | FK → `users(id)`, NULL | |
| `facility_id` | `BIGINT` | FK → `facility(id)` | |

> **Lưu ý:** `remaining` là cached value. Job reconciliation định kỳ so sánh với `COUNT` từ `vaccination_records` để phát hiện inconsistency sớm.

---

## 9. `Appointment`

Entity lịch hẹn tiêm chủng. Lịch sử chuyển trạng thái cùng thông tin người thực hiện được chuyển sang bảng `appointment_status_history`, thay vì dồn vào trường `cancelReason` đơn lẻ vốn không phân biệt được giữa CANCELLED và NO_SHOW.

| Tên trường | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `BIGINT` | PK, AUTO_INCREMENT | |
| `citizen_id` | `BIGINT` | FK → `users(id)` | Tầng Service đảm bảo role = `CITIZEN` |
| `facility_id` | `BIGINT` | FK → `facility(id)` | |
| `vaccine_id` | `BIGINT` | FK → `vaccine(id)` | |
| `dose_schedule_id` | `BIGINT` | FK → `vaccine_dose_schedule(id)` | Bước phác đồ mà lịch hẹn này đặt cho — Service tự tính, client không nhập |
| `preferred_date` | `DATE` | NOT NULL | |
| `status` | `ENUM` | NOT NULL | `AppointmentStatus`: `SCHEDULED` \| `VACCINATED` \| `CANCELLED` \| `NO_SHOW` |

### 9.1 Bảng `appointment_status_history`

Lưu toàn bộ lịch sử chuyển trạng thái của lịch hẹn, thay thế trường `cancelReason` đơn lẻ trong thiết kế cũ.

| Tên trường | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `BIGINT` | PK, AUTO_INCREMENT | |
| `appointment_id` | `BIGINT` | FK → `appointment(id)` | |
| `from_status` | `ENUM` | NOT NULL | Trạng thái trước khi thay đổi |
| `to_status` | `ENUM` | NOT NULL | |
| `reason` | `NVARCHAR(500)` | NULL | Bắt buộc khi `CANCELLED` |
| `changed_by` | `BIGINT` | FK → `users(id)` | |
| `changed_at` | `DATETIME2` | NOT NULL | |

---

## 10. `VaccinationRecord`

Entity bản ghi tiêm chủng. Chiều quan hệ của `replaces_record_id` được đảo lại so với thiết kế cũ: bản ghi đính chính mới trỏ về bản ghi gốc mà nó thay thế, đảm bảo tính bất biến của các bản ghi cũ. Thông tin phản ứng sau tiêm được tách sang bảng `vaccination_reaction` để xử lý đúng trường hợp một lần tiêm phát sinh nhiều triệu chứng với thời điểm xuất hiện và kết thúc riêng. Audit trail cho hành động xác minh được hoàn thiện bằng `verified_by` và `verified_at`.

| Tên trường | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `BIGINT` | PK, AUTO_INCREMENT | |
| `appointment_id` | `BIGINT` | FK → `appointment(id)`, NULL | `NULL` nếu tiêm ngoài hệ thống |
| `citizen_id` | `BIGINT` | FK → `users(id)` | |
| `vaccine_id` | `BIGINT` | FK → `vaccine(id)` | |
| `batch_id` | `BIGINT` | FK → `vaccine_batch(id)` | |
| `facility_id` | `BIGINT` | FK → `facility(id)` | |
| `dose_schedule_id` | `BIGINT` | FK → `vaccine_dose_schedule(id)` | Thay thế `dose_number INT` — trỏ thẳng vào bước phác đồ đã thực hiện |
| `administered_at` | `DATETIME2` | NOT NULL | |
| `replaces_record_id` | `BIGINT` | FK → `vaccination_record(id)`, NULL | Bản ghi gốc bị đính chính (chiều đảo ngược so với thiết kế cũ) |

> **Lưu ý:** Khi `appointment_id NOT NULL`, tầng Service đảm bảo `citizen_id`, `vaccine_id`, `facility_id` trong record khớp với appointment tương ứng.

### 10.1 Bảng `vaccination_reaction`

Lưu các phản ứng sau tiêm, thay thế cặp `reaction_level`/`reaction_note` trên `VaccinationRecord`. Mỗi bản ghi tiêm có thể có nhiều phản ứng, mỗi phản ứng có thời điểm xuất hiện và kết thúc riêng.

| Tên trường | Kiểu dữ liệu | Ràng buộc | Ghi chú |
|---|---|---|---|
| `id` | `BIGINT` | PK, AUTO_INCREMENT | |
| `record_id` | `BIGINT` | FK → `vaccination_record(id)` | |
| `symptom` | `NVARCHAR(100)` | NOT NULL | |
| `severity` | `ENUM` | NOT NULL | `MILD` \| `MODERATE` \| `SEVERE` |
| `onset_at` | `DATETIME2` | NOT NULL | |
| `resolved_at` | `DATETIME2` | NULL | `NULL` = chưa hết triệu chứng |

---

## Phụ lục — Tổng Quan Quan Hệ

| Entity nguồn | Entity đích | Ghi chú |
|---|---|---|
| `Vaccine` | `Manufacturer` | N:1 — `manufacturer_id` |
| `Vaccine` | `Disease` | N:N — `vaccine_disease` |
| `Vaccine` | `vaccine_dose_schedule` | 1:N |
| `Facility` | `AdministrativeUnit` | N:1 — `province_code`, `ward_code` |
| `CitizenProfile` | `AdministrativeUnit` | N:1 — `province_code`, `ward_code` |
| `VaccineBatch` | `Vaccine` | N:1 — `vaccine_id` |
| `VaccineBatch` | `Supplier` | N:1 — `supplier_id` |
| `VaccineBatch` | `Facility` | N:1 — `facility_id` |
| `Appointment` | `CitizenProfile` (qua `users`) | N:1 — `citizen_id` |
| `Appointment` | `Facility` | N:1 — `facility_id` |
| `Appointment` | `Vaccine` | N:1 — `vaccine_id` |
| `Appointment` | `vaccine_dose_schedule` | N:1 — `dose_schedule_id` |
| `Appointment` | `appointment_status_history` | 1:N |
| `VaccinationRecord` | `Appointment` | N:1 — `appointment_id` (nullable) |
| `VaccinationRecord` | `VaccineBatch` | N:1 — `batch_id` |
| `VaccinationRecord` | `vaccine_dose_schedule` | N:1 — `dose_schedule_id` |
| `VaccinationRecord` | `VaccinationRecord` | Self-ref — `replaces_record_id` |
| `VaccinationRecord` | `vaccination_reaction` | 1:N |
