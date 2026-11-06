# Persona & User Journey — Hệ Thống Quản Lý Tiêm Chủng Tư Nhân

**Giai đoạn:** Research & Planning · **Vai trò:** UI/UX Designer
**Phạm vi:** 4 persona (3 role: CITIZEN, MEDICAL_STAFF, FACILITY_ADMIN) · Journey map đầy đủ (hành động · touchpoint · suy nghĩ · cảm xúc · điểm đau · cơ hội) · Ánh xạ trực tiếp vào ERD + trigger events.

---

## Luận điểm nền tảng

> Một UX/UI xuất sắc không đến từ việc vẽ đẹp trên Figma, mà đến từ việc **hiểu sâu cấu trúc dữ liệu hệ thống** và **giải quyết đúng nỗi đau thực tế của người dùng**.

Toàn bộ tài liệu này được thiết kế theo mô hình **hai lớp**: mỗi bước trong hành trình người dùng (lớp con người) được neo thẳng vào **entity, status enum và trigger event thật** trong hệ thống (lớp dữ liệu). Đây là cách hiện thực hóa Bài học 2 xuyên suốt.

### Bốn bài học được nhúng như thế nào

| # | Bài học | Cách áp dụng trong tài liệu này |
|---|---|---|
| **L1** | Thực dụng > đẹp trên Figma. Visual hierarchy trị information overload. | Đánh dấu các điểm "quá tải thông tin" (danh sách hẹn trong ngày, lịch sử phác đồ, bảng danh mục admin) và quy định **nhóm / ẩn / nổi bật** cái gì. Kiểm thử với dữ liệu thật: tên vaccine dài, thiếu email, status thô. |
| **L2** | UI ↔ cấu trúc dữ liệu là "tri kỷ". Component state khớp trigger event. | Mỗi stage map vào entity + enum + sự kiện nghiệp vụ. Rút ra bộ component nguyên tử từ domain (xem cuối tài liệu). |
| **L3** | Interoperability & Accessibility > glassmorphism. | Hiển thị chuẩn xác mã ICD-10, truy vết lô. Accessibility cho người già & điều dưỡng thao tác nhanh. Ràng buộc "**không sai sót chết người**" ở chọn lô, xác nhận liều, thu hồi. |
| **L4** | Bối cảnh & bản địa hóa. Đừng áp lý thuyết máy móc. | Đăng nhập bằng **số điện thoại** (không phải email); đơn vị hành chính VN (tỉnh/phường, mã GSO, tính lịch sử `valid_from`/`valid_to`); quyền dữ liệu theo Nghị định 13; **không** ép FHIR; luồng nhập hồi tố từ sổ giấy. |

### Thang cảm xúc dùng trong journey
😰 Rất căng → 😟 Lo/khó chịu → 😐 Trung tính → 🙂 Yên tâm → 😄 Hài lòng

---

# PHẦN A — PERSONA

## Persona 1 — Chị Lan · Phụ huynh trẻ

|  |  |
|---|---|
| **Họ tên** | Nguyễn Thị Lan, 31 tuổi |
| **Nghề / Nơi ở** | Nhân viên văn phòng · TP.HCM |
| **Thiết bị** | iPhone, dùng app vào buổi tối sau giờ làm |
| **Bối cảnh** | Có con 8 tháng, cần theo phác đồ nhiều mũi, khoảng cách không đều |
| **Độ rành công nghệ** | Cao |
| **Role hệ thống** | CITIZEN (đặt lịch cho con qua hồ sơ mình quản lý) |

**Mục tiêu:** Không bỏ lỡ mũi nào, đặt đúng thời điểm đủ điều kiện phác đồ.
**Trích dẫn:** *"Con em mũi tiếp theo là khi nào? Em toàn phải hỏi lại y tá mỗi lần."*

**Điểm đau:**
- Không nhớ mũi kế tiếp và khoảng cách tối thiểu (ví dụ Engerix-B: liều 1→2 cách 30 ngày, liều 2→3 cách 150 ngày — **không đều**).
- Đặt lịch bị từ chối "chưa đủ khoảng cách" nhưng **không hiểu vì sao / khi nào đặt được**.
- Tên vaccine thương mại dài, khó phân biệt (6-in-1, tên hãng).
- Slot đầy, không biết cơ sở nào còn chỗ.

**Bài học trọng tâm:** L1 (lịch sử phác đồ không được gây ngợp) · L2 (dose stepper phản ánh đúng `VACCINE_DOSE_SCHEDULE`) · L4 (đăng nhập & nhắc lịch qua số điện thoại).

---

## Persona 2 — Bác Hùng · Người cao tuổi (có thể con gái đặt hộ)

|  |  |
|---|---|
| **Họ tên** | Trần Văn Hùng, 68 tuổi · (con gái Mai, 40 tuổi, thường đặt hộ) |
| **Nghề / Nơi ở** | Đã nghỉ hưu · vùng ven đô |
| **Thiết bị** | Android màn hình lớn, mắt kém; hoặc con gái thao tác hộ |
| **Bối cảnh** | Cần vaccine cúm mùa / phế cầu (category `ELDERLY`) |
| **Độ rành công nghệ** | Thấp |
| **Role hệ thống** | CITIZEN |

**Mục tiêu:** Quy trình đơn giản, ít bước, không sợ bấm sai.
**Trích dẫn:** *"Chữ nhỏ quá bác không thấy, bác sợ bấm nhầm mất tiền."*

**Điểm đau:**
- Chữ nhỏ, nút nhỏ, nhiều bước gây hoang mang.
- **Nếu bắt buộc email → chặn đứng** (bác chỉ có số điện thoại).
- Sợ hành động phá hủy ẩn (lỡ hủy, lỡ đặt sai).
- Ai là "công dân" khi con gái đặt hộ?

**Bài học trọng tâm:** **L3 (accessibility là sống còn** — chữ lớn, tương phản cao, flow tối giản, không có hành động phá hủy ẩn) · **L4** (phone-first là điều kiện tiên quyết; kênh SMS ngoài app).

---

## Persona 3 — Điều dưỡng Trang · Medical Staff

|  |  |
|---|---|
| **Họ tên** | Lê Thùy Trang, 28 tuổi |
| **Nghề / Nơi làm** | Điều dưỡng tại trung tâm tiêm chủng |
| **Thiết bị** | Máy tính để bàn tại quầy, đôi khi tablet |
| **Bối cảnh** | Ca trực cao điểm 60–100 lượt/ngày, mỗi ca vài phút |
| **Role hệ thống** | MEDICAL_STAFF |

**Mục tiêu:** Xử lý **nhanh + chính xác tuyệt đối** — không sai lô, không sai người.
**Trích dẫn:** *"Cao điểm mỗi bệnh nhân em chỉ có vài phút, nhưng ghi sai lô là chuyện lớn."*

**Điểm đau:**
- Danh sách hẹn hôm nay dài → **quá tải thông tin**.
- Chọn nhầm lô (hết hạn / thu hồi / hết số lượng) = **hậu quả nghiêm trọng**.
- Ghi nhận tiêm phải đồng bộ nhiều thứ cùng lúc (record + trạng thái lịch hẹn + tồn kho).
- Log nhiều triệu chứng phản ứng cho một lần tiêm.
- Lỡ ghi sai → **không được xóa** (bản ghi bất biến) → phải đính chính đúng cách.

**Bài học trọng tâm:** **L1** (phân cấp danh sách hôm nay) · **L2** (ghi nhận tiêm = chuỗi trigger events, UI state phải khớp) · **L3** (guardrail "không sai chết người").

---

## Persona 4 — Anh Minh · Facility Admin

|  |  |
|---|---|
| **Họ tên** | Phạm Quang Minh, 42 tuổi |
| **Nghề / Nơi làm** | Quản lý cơ sở & kho vaccine |
| **Thiết bị** | Desktop |
| **Bối cảnh** | Quản lý danh mục + tồn kho, chịu trách nhiệm pháp lý khi có sự cố lô |
| **Role hệ thống** | FACILITY_ADMIN |

**Mục tiêu:** Danh mục chính xác, tồn kho kiểm soát, thu hồi lô có vấn đề **tức thì**.
**Trích dẫn:** *"Khi có công văn thu hồi lô, em phải chặn nó khỏi mọi quầy tiêm ngay lập tức."*

**Điểm đau:**
- Danh mục phức tạp: vaccine ↔ bệnh (N:N), phác đồ nhiều liều không đều, NSX vs NCC tách biệt → **bảng dày đặc**.
- Thu hồi lô: khẩn cấp, hậu quả pháp lý, cần audit trail (`recalled_by`, `recalled_at`).
- Cấu hình công suất có versioning (optimistic lock) và lịch sử `effective_from`.
- Nhập lô nhiều trường (số lô, ngày SX/hết hạn, số lượng, giá, NCC, NSX).

**Bài học trọng tâm:** **L2** (form & bảng phản ánh đúng entity chuẩn hóa 3NF) · **L3** (interoperability: ICD-10, truy vết 2 chiều NSX/NCC; recall lan tỏa tức thì) · **L1** (bảng admin dày cần phân cấp).

---

# PHẦN B — USER JOURNEY (đầy đủ)

Ký hiệu cột: **Hành động/Suy nghĩ** (lớp con người) · **Cảm xúc** · **Dữ liệu & Trigger** (lớp hệ thống — entity, enum, sự kiện) · **Điểm đau** · **Cơ hội thiết kế** · **Bài học**.

## Journey 1 — Chị Lan đặt mũi tiếp theo cho con

| Stage | Hành động / Suy nghĩ | Cảm xúc | Dữ liệu & Trigger | Điểm đau | Cơ hội thiết kế | Bài học |
|---|---|---|---|---|---|---|
| 1. Nhắc nhở | "Không biết đã đến lúc tiêm mũi 2 chưa?" Mở app. | 😟 | Query `VACCINATION_RECORD` VALID gần nhất → tính `nextDoseNumber`; index `(citizen_id, vaccine_id)` | Tự phải nhớ, dễ trễ mũi | Chủ động đẩy nhắc dựa trên `days_after_previous`; hiển thị "còn X ngày nữa đủ điều kiện" | L2, L4 |
| 2. Đăng nhập | Nhập **số điện thoại** quen thuộc | 😐 | `POST /auth/login` → JWT `{userId, role=CITIZEN}` | — | OTP / sinh trắc học; không bắt nhớ mật khẩu phức tạp | L4 |
| 3. Chọn con & vaccine | "Con đã tiêm mũi 1, giờ tới mũi 2." | 😐 | `GET /citizens/{id}/vaccination-records`; tổng mũi = `VACCINE_DOSE_SCHEDULE.size()` | Bảng record thô → ngợp | **DoseScheduleStepper**: ①✓ ②kế ③④ — nổi bật mũi kế, ẩn chi tiết cũ | **L1**, **L2** |
| 4. Đặt lịch ★ | Chọn cơ sở + ngày; hồi hộp "có được không?" | 😟→😤 | `POST /appointments` guard chain: vaccine active → facility active → `facility_capacity` slot → trùng lịch? → **dose interval** (`days_after_previous`). Lỗi → `BusinessException` **kèm ngày sớm nhất**; slot đầy → 400; trùng → 409; race → 409 | Thông báo lỗi kỹ thuật thô, không rõ khi nào đặt lại được | Dịch lỗi sang tiếng người: *"Mũi này cần cách mũi trước 30 ngày — bạn đặt được từ 15/08."* Đánh dấu ngày chưa đủ điều kiện trên lịch; gợi ý cơ sở còn slot | **L1**, L2, L3, L4 |
| 5. Chờ & nhắc | Yên tâm hơn, cần nhắc trước hẹn | 🙂 | `appointment.status = SCHEDULED` (không ghi history khi tạo — đã có `created_at`) | Quên ngày hẹn | Nhắc trước 1 ngày; nút hủy rõ (`PATCH /cancel`, bắt buộc `reason`) | L2, L4 |
| 6. Đến tiêm | Đến cơ sở, xuất trình | 🙂 | (staff) `SCHEDULED → VACCINATED`, INSERT `APPOINTMENT_STATUS_HISTORY` | — | Trạng thái đổi real-time trên app công dân | L2 |
| 7. Sau tiêm & phản ứng | Con sốt nhẹ → muốn báo | 😟→🙂 | `VACCINATION_REACTION` với `report_source = CITIZEN_SELF_REPORT`, `onset_at`/`resolved_at` | Không biết báo phản ứng ở đâu | Form báo nhanh bằng **ReactionChip**; theo dõi tới khi `resolved_at` | L2, **L3** |
| 8. Vòng lặp mũi kế | Chủ động hơn cho mũi sau | 😄 | Quay lại stage 1 với `nextDoseNumber+1` | — | Lịch phác đồ tổng thể hiển thị tiến độ | L2 |

## Journey 2 — Bác Hùng đặt mũi cúm mùa (accessibility-first)

| Stage | Hành động / Suy nghĩ | Cảm xúc | Dữ liệu & Trigger | Điểm đau | Cơ hội thiết kế | Bài học |
|---|---|---|---|---|---|---|
| 1. Nhận biết | Nghe loa phường / con gái nhắc | 😐 | (ngoài hệ thống) | Không chủ động mở app | Kênh SMS / nhắc ngoài app vẫn quan trọng | **L4** |
| 2. Đăng nhập | Nhập số điện thoại, **không cần email** | 🙂 | `POST /auth/login` | Nếu bắt email → bỏ cuộc | Nút to, OTP; số ĐT là định danh chính | **L4**, L3 |
| 3. Chọn vaccine | Muốn thấy đúng vaccine cho người già | 😐 | `GET /vaccines` lọc `category = ELDERLY` | Danh sách nhiều → rối | **L1**: lọc & nổi bật cái liên quan, ẩn cái không; chữ lớn | **L1**, **L3** |
| 4. Đặt lịch | Chọn ngày, sợ sai | 😟 | `POST /appointments` (guard chain như J1) | Sợ bấm nhầm, lỗi khó hiểu | Bước **xác nhận lớn, đọc to được**: *"Bạn đặt tiêm CÚM ngày 20/08 tại [cơ sở]. Đúng không?"*; không hành động phá hủy ẩn | **L3**, L1 |
| 5. Nhắc & đến tiêm | Nhận nhắc, đến cơ sở | 🙂 | `SCHEDULED → VACCINATED` | Có thể không mở app | Nhắc qua **SMS** | **L4** |
| 6. Sau tiêm | Theo dõi 30' tại cơ sở | 🙂 | `VACCINATION_REACTION` `report_source = STAFF_OBSERVED` | Tự báo khó với người già | Điều dưỡng quan sát & ghi hộ; accessibility cao | **L3**, L2 |

> **Ghi chú thiết kế:** Journey này là nơi **L3 (accessibility)** và **L4** là ngôi sao. Ít bước nhất có thể, mỗi bước to-rõ, mọi hành động phá hủy đều phải có xác nhận tường minh.

## Journey 3 — Điều dưỡng Trang ghi nhận một ca tiêm

| Stage | Hành động / Suy nghĩ | Cảm xúc | Dữ liệu & Trigger | Điểm đau | Cơ hội thiết kế | Bài học |
|---|---|---|---|---|---|---|
| 1. Mở danh sách hôm nay | Đầu ca, mở danh sách hẹn | 😐 | `GET /appointments/today`; index `(facility_id, preferred_date)` | **Figma vẽ 5 người đẹp; thực tế 90 người, tên & SĐT dài → vỡ layout** | **L1**: nhóm theo giờ/trạng thái; nổi bật `SCHEDULED` chưa xử lý, làm mờ `VACCINATED`; virtualized list; đếm slot còn lại | **L1**, L3 |
| 2. Chọn & xác minh bệnh nhân | Gọi tên, đối chiếu | 😐 | Appointment detail; hiển thị vaccine + **mũi số mấy** từ `appointment.dose_schedule_id` (Service tính sẵn) | Xác minh nhầm người | Hiển thị "mũi 2/3" suy từ FK, không nhập tay; xác minh danh tính rõ | **L2**, L3 |
| 3. Chọn lô vaccine ★ | Chọn lô — phải đúng vaccine, còn hạn, chưa thu hồi, còn số | 😟 | `GET /facilities/{id}/batches`; chỉ hiển thị `status=ACTIVE`, `remaining>0`, `expiry_date > today`, `status != RECALLED` | **Nếu UI cho chọn lô RECALLED → thảm họa pháp lý** | **L3 (ngôi sao)**: chặn cứng lô hết hạn/thu hồi; **FEFO** gợi ý lô hết hạn gần nhất; badge màu trạng thái; ẩn/disable lô không hợp lệ kèm lý do | **L3**, L2, L1 |
| 4. Ghi nhận tiêm ★★ | Bấm "Ghi nhận tiêm" | 😐→🙂 | Trong **một `@Transactional`**: INSERT `VACCINATION_RECORD` (bất biến) · `appointment SCHEDULED→VACCINATED` · INSERT `APPOINTMENT_STATUS_HISTORY` · `batch.remaining--` · nếu `==0` → `DEPLETED` | Nếu UI báo "đã tiêm" nhưng tồn kho không giảm → sai lệch niềm tin | **L2 (ngôi sao)**: mọi widget (danh sách hôm nay, tồn kho, hồ sơ công dân) cập nhật đồng bộ với chuỗi trigger; loading/success/**rollback** state khớp transaction; nếu 409 → rollback UI | **L2**, L3 |
| 5. Log phản ứng | Theo dõi 30', ghi triệu chứng | 😐 | `VACCINATION_REACTION` (nhiều dòng), `report_source=STAFF_OBSERVED`, `severity` MILD/MODERATE/SEVERE, `onset_at`, `resolved_at` nullable | Một lần tiêm nhiều triệu chứng | **ReactionChip** chọn nhanh; cảnh báo `SEVERE`; đánh dấu chưa `resolved` để theo dõi tiếp | **L2**, L3 |
| 6. Đính chính khi sai ★ | Phát hiện ghi nhầm vaccine/lô | 😟 | `PATCH /invalidate` (`VALID→INVALID`) + **correction record mới** với `replaces_record_id` trỏ về bản gốc + `correction_reason`; **bản gốc bất biến** | Designer quen "nút Edit/Delete" — domain **không cho phép** | **L2 (ngôi sao)**: KHÔNG có nút Xóa/Sửa; thay bằng "Vô hiệu hóa & đính chính"; bản gốc gạch ngang + link tới bản thay thế; hiển thị **lineage**; bắt buộc `correction_reason` | **L2**, L3 |

## Journey 4 — Anh Minh nhập lô & xử lý thu hồi

| Stage | Hành động / Suy nghĩ | Cảm xúc | Dữ liệu & Trigger | Điểm đau | Cơ hội thiết kế | Bài học |
|---|---|---|---|---|---|---|
| 1. Thiết lập danh mục vaccine | Tạo vaccine → gắn bệnh → định nghĩa phác đồ | 😐 | `POST /vaccines` (chỉ `name`+`category`) → `POST /vaccines/{id}/dose-schedules` → `vaccine_disease` (N:N, ICD-10) | Gộp tất cả vào 1 form khổng lồ → lệch mô hình, dễ sai | **L2**: wizard theo đúng thứ tự phụ thuộc entity; dose schedule dạng stepper thấy khoảng cách không đều; ICD-10 chuẩn cho tương thích báo cáo | **L2**, **L3** |
| 2. Nhập lô mới | Nhập lô vào cơ sở | 😐 | `POST /facilities/{id}/batches` — `vaccine_id`, `supplier_id`, `manufacturer_id`, `batch_number`, mfg/expiry, `quantity`, `price`, `status=ACTIVE` | Nhiều trường → dễ nhầm | **L1**: nhóm trường (định danh lô / nguồn gốc / số lượng-giá / hạn dùng); NSX & NCC là **dropdown FK** không phải free text; cảnh báo nếu `expiry < mfg` | **L2**, **L1** |
| 3. Theo dõi tồn kho | Xem lô nào sắp hết / sắp hết hạn | 😐 | `GET batches`; `remaining`, `status`, `expiry_date` | Không thấy nguy cơ sớm | **L1**: dashboard cảnh báo FEFO; nhóm theo trạng thái; badge `EXPIRED`/`DEPLETED` | **L1**, L3 |
| 4. Thu hồi lô ★★ | Nhận công văn thu hồi → chặn ngay | 😰→🙂 | `PATCH /batches/{id}/recall` → `status=RECALLED`, `recalled_at`, `recalled_by` (audit trail) | Nếu recall không lan tỏa tức thì sang màn chọn lô của staff → **nguy hiểm chết người** | **L3 (ngôi sao)**: xác nhận có ma sát (typed confirm); hiển thị **bao nhiêu record đã dùng lô này** (truy vết qua index `batch_id`); lô **biến mất tức thì** khỏi lựa chọn của điều dưỡng (interoperability kho ↔ tiêm) | **L3**, **L2** |
| 5. Cấu hình công suất | Đặt max slot/ngày theo giai đoạn | 😐 | `POST /facilities/{id}/capacity` — `effective_from`, `max_slots_per_day`, `version` (optimistic lock) | Ghi đè mất lịch sử; conflict khi 2 admin sửa | **L2**: hiển thị **timeline** các mốc `effective_from` (không ghi đè); xử lý optimistic lock conflict → *"cấu hình đã thay đổi, tải lại"* | **L2**, L1 |

---

# PHẦN C — NGUYÊN TẮC RÚT RA & COMPONENT NGUYÊN TỬ

## Component nguyên tử suy ra từ domain (hiện thực hóa L2)

Thay vì thiết kế component theo cảm hứng, ta rút chúng ra trực tiếp từ entity — mỗi component là "hiện thân giao diện" của một entity/enum và tự động khớp trạng thái với trigger event.

| Component | Nguồn dữ liệu (entity/enum) | Trạng thái phản ánh |
|---|---|---|
| **DoseScheduleStepper** | `VACCINE_DOSE_SCHEDULE` | Mũi đã tiêm ✓ · mũi kế · mũi tương lai; khoảng cách không đều |
| **BatchCard** | `VACCINE_BATCH` + `BatchStatus` | `ACTIVE` / `EXPIRED` / `RECALLED` / `DEPLETED`; `remaining`, `expiry_date` |
| **StatusBadge** | `AppointmentStatus`, `VaccinationRecordStatus`… | Màu & nhãn theo enum |
| **ReactionChip** | `VACCINATION_REACTION` + `ReactionLevel` | `symptom` + `severity` + đã `resolved` hay chưa |
| **StatusHistoryTimeline** | `APPOINTMENT_STATUS_HISTORY` | Chuỗi `from → to`, `changed_by`, `changed_at` |
| **RecordLineage** | `replaces_record_id` (self-ref) | Bản gốc → bản đính chính; bản gốc bất biến |
| **AdminUnitPicker** | `ADMINISTRATIVE_UNIT` | Tỉnh → phường; ràng buộc `parent_code`; tính lịch sử `valid_from`/`valid_to` |
| **CapacityTimeline** | `FACILITY_CAPACITY` | Các mốc `effective_from`; versioning |

## Nguyên tắc thiết kế xuyên suốt (checklist khi lên hi-fi)

1. **Kiểm thử với dữ liệu thật, không dùng dummy đẹp** (L1): tên vaccine dài nhất, công dân thiếu email, danh sách 90+ dòng, số lô dài. Layout phải không vỡ.
2. **Mỗi component state phải có trigger event tương ứng** (L2): không có state "trang trí"; loading/success/error/rollback đều map vào transaction thật.
3. **Hành động hậu quả nghiêm trọng phải có ma sát** (L3): thu hồi lô, hủy lịch, vô hiệu hóa bản ghi — xác nhận tường minh, ghi audit, không phá hủy dữ liệu.
4. **Không bao giờ hiển thị lỗi kỹ thuật thô cho công dân** (L1+L3): dịch `BusinessException` sang ngôn ngữ người dùng kèm hành động tiếp theo.
5. **Phone-first, bản địa hóa VN** (L4): số điện thoại là định danh; đơn vị hành chính chuẩn GSO; tôn trọng Nghị định 13 (`/citizens/me`); không ép chuẩn quốc tế nếu hệ thống thực tế không dùng.
6. **Accessibility là yêu cầu, không phải tùy chọn** (L3): chữ đủ lớn, tương phản đạt chuẩn, focus bàn phím rõ, đọc màn hình được — đặc biệt cho persona người cao tuổi và điều dưỡng thao tác nhanh cả ca.
7. **Bất biến của bản ghi y tế phải thể hiện qua UI** (L2): không có nút Xóa/Sửa trên `VACCINATION_RECORD`; chỉ "Vô hiệu hóa & đính chính".

## Ưu tiên đề xuất cho giai đoạn tiếp theo (Wireframe)

Ba màn có rủi ro UX cao nhất, nên làm wireframe trước:
1. **Đặt lịch của công dân** (J1/J4) — nơi guard chain & thông báo lỗi quyết định trải nghiệm.
2. **Ghi nhận tiêm của điều dưỡng** (J3 stage 3–4) — nơi "không sai chết người" và đồng bộ trigger event là sống còn.
3. **Thu hồi lô của admin** (J4 stage 4) — nơi interoperability kho ↔ tiêm phải tức thì.
