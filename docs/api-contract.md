# API Contract — Hệ Thống Quản Lý Tiêm Chủng Tư Nhân (VNVC)

## Thông Tin Chung

| Mục | Giá trị |
|---|---|
| Base URL | `http://localhost:8080` |
| Content-Type | `application/json` |
| Auth Header | `Authorization: Bearer <jwt_token>` |
| Response Wrapper | `{ "success", "message", "data", "timestamp" }` |

**Roles:** `CITIZEN` · `MEDICAL_STAFF` · `FACILITY_ADMIN`

**Cấu trúc Postman Collection gợi ý:**
```
Vaccination System
├── 🔐 Auth
├── 💉 Vaccine
├── 🏥 Facility
├── 📦 Vaccine Batch
├── 📅 Appointment
├── 💊 Vaccination Record
├── 👤 Citizen Profile
└── 🤖 Advisor
```

---

## 🔐 Auth

### [Auth] Register
`POST /auth/register` · **Public**

**Request:**
```json
{
  "phone": "0912345678",
  "password": "password123",
  "fullName": "Nguyễn Văn A",
  "email": "user@example.com"
}
```

**Response 201:**
```json
{
  "success": true,
  "message": "Success",
  "data": null,
  "timestamp": "2026-06-17T10:00:00"
}
```

**Errors:**
- `1001` Phone đã tồn tại → 409
- `1007` Email đã tồn tại → 409
- `1005` Phone không đúng format (10-15 số) → 400
- `1004` Password < 8 ký tự → 400

---

### [Auth] Login
`POST /auth/login` · **Public**

**Request:**
```json
{
  "phone": "0912345678",
  "password": "password123"
}
```

**Response 200:**
```json
{
  "success": true,
  "message": "Success",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "role": "CITIZEN"
  },
  "timestamp": "2026-06-17T10:00:00"
}
```

> `role`: `CITIZEN` | `MEDICAL_STAFF` | `FACILITY_ADMIN`

**Errors:**
- `1002` User không tồn tại → 404
- `1003` Sai phone hoặc password → 401

---

### [Auth] Logout
`POST /auth/logout` · **Public**

**Request:** _(no body)_

**Response 200:**
```json
{
  "success": true,
  "message": "Success",
  "data": null,
  "timestamp": "2026-06-17T10:00:00"
}
```

---

## 💉 Vaccine

### [Vaccine] Get All Vaccines
`GET /vaccines` · **Public**

**Response 200:**
```json
{
  "success": true,
  "message": "Success",
  "data": [
    {
      "id": 1,
      "name": "Comirnaty",
      "category": "ADULT",
      "totalDoses": 2,
      "active": true
    }
  ],
  "timestamp": "2026-06-17T10:00:00"
}
```

> `category`: `CHILD` | `ADULT` | `PREGNANT_WOMEN` | `ELDERLY` | `ALL_AGES`

---

### [Vaccine] Get Vaccine Detail
`GET /vaccines/{id}` · **Public**

**Response 200:**
```json
{
  "success": true,
  "message": "Success",
  "data": {
    "id": 1,
    "name": "Comirnaty",
    "category": "ADULT",
    "active": true,
    "totalDoses": 2,
    "doseSchedules": [
      { "doseNumber": 1, "daysAfterPrevious": null },
      { "doseNumber": 2, "daysAfterPrevious": 21 }
    ],
    "diseases": [
      { "id": 1, "name": "COVID-19" }
    ],
    "createdAt": "2026-01-01T07:00:00",
    "updatedAt": "2026-01-01T07:00:00"
  },
  "timestamp": "2026-06-17T10:00:00"
}
```

**Errors:**
- `2001` Vaccine không tồn tại → 404

---

### [Vaccine] Create Vaccine
`POST /vaccines` · **FACILITY_ADMIN**

**Request:**
```json
{
  "name": "Comirnaty",
  "category": "ADULT"
}
```

**Response 201:** _(VaccineResponse — như Get Vaccine Detail)_

**Errors:**
- `2002` Tên vaccine đã tồn tại → 409
- `1008` Thiếu token → 401
- `1006` Sai role → 403

---

### [Vaccine] Update Vaccine
`PATCH /vaccines/{id}` · **FACILITY_ADMIN**

**Request** _(tất cả optional)_:
```json
{
  "name": "Comirnaty Updated",
  "category": "ADULT"
}
```

**Response 200:** _(VaccineResponse)_

**Errors:**
- `2001` Vaccine không tồn tại → 404
- `2002` Tên vaccine đã tồn tại → 409

---

### [Vaccine] Deactivate Vaccine
`PATCH /vaccines/{id}/deactivate` · **FACILITY_ADMIN**

**Request:** _(no body)_

**Response 200:** _(VaccineResponse với `active: false`)_

**Errors:**
- `2001` Vaccine không tồn tại → 404
- `2004` Vaccine đã inactive rồi → 400

---

### [Vaccine] Add Dose Schedule
`POST /vaccines/{id}/dose-schedules` · **FACILITY_ADMIN**

**Request:**
```json
{
  "doseNumber": 1,
  "daysAfterPrevious": null
}
```

> `daysAfterPrevious`: `null` cho mũi đầu tiên; số ngày cách mũi trước cho các mũi tiếp theo.

**Response 201:** _(VaccineResponse với doseSchedules được cập nhật)_

**Errors:**
- `2001` Vaccine không tồn tại → 404
- `2005` Dose number đã tồn tại → 409

---

### [Vaccine] Assign Disease to Vaccine
`POST /vaccines/{id}/diseases` · **FACILITY_ADMIN**

**Request:**
```json
{
  "diseaseId": 1
}
```

**Response 201:** _(VaccineResponse với diseases được cập nhật)_

**Errors:**
- `2001` Vaccine không tồn tại → 404
- `2006` Disease không tồn tại → 404
- `2007` Disease đã được gán cho vaccine này → 409

---

## 🏥 Facility

### [Facility] Get All Facilities
`GET /facilities` · **Public**

**Response 200:**
```json
{
  "success": true,
  "message": "Success",
  "data": [
    {
      "id": 1,
      "name": "VNVC Hà Nội - Ba Đình",
      "facilityType": "VACCINATION_CENTER",
      "address": "78 Đường Giải Phóng, Phường Ba Đình",
      "provinceCode": "01",
      "provinceName": "Thành phố Hà Nội",
      "wardCode": "01001",
      "wardName": "Phường Ba Đình",
      "phone": "02438693731",
      "active": true,
      "createdAt": "2026-01-01T07:00:00",
      "updatedAt": "2026-01-01T07:00:00"
    }
  ],
  "timestamp": "2026-06-17T10:00:00"
}
```

> `facilityType`: `VACCINATION_CENTER`

---

### [Facility] Get Facility Detail
`GET /facilities/{id}` · **Public**

**Response 200:** _(FacilityResponse — single object, cấu trúc như trên)_

**Errors:**
- `3001` Facility không tồn tại → 404

---

### [Facility] Create Facility
`POST /facilities` · **FACILITY_ADMIN**

**Request:**
```json
{
  "name": "VNVC Hải Phòng - Hồng Bàng",
  "facilityType": "VACCINATION_CENTER",
  "address": "123 Đường Lạch Tray",
  "provinceCode": "31",
  "wardCode": "31001",
  "phone": "0225123456",
  "maxSlotsPerDay": 50,
  "capacityEffectiveFrom": "2026-07-01"
}
```

> Service tạo cả `Facility` và `FacilityCapacity` trong cùng một transaction.

**Response 201:** _(FacilityResponse)_

**Errors:**
- `3000` Province code không tồn tại → 404
- `3004` Ward không thuộc province đã chọn → 400

---

### [Facility] Update Facility
`PATCH /facilities/{id}` · **FACILITY_ADMIN**

**Request** _(tất cả optional)_:
```json
{
  "name": "VNVC Hà Nội - Ba Đình (Cơ sở 2)",
  "facilityType": "VACCINATION_CENTER",
  "address": "456 Đường Giải Phóng",
  "provinceCode": "01",
  "wardCode": "01001",
  "phone": "02438693732"
}
```

**Response 200:** _(FacilityResponse)_

**Errors:**
- `3001` Facility không tồn tại → 404
- `3004` Ward không thuộc province → 400

---

### [Facility] Deactivate Facility
`PATCH /facilities/{id}/deactivate` · **FACILITY_ADMIN**

**Request:** _(no body)_

**Response 200:** _(FacilityResponse với `active: false`)_

**Errors:**
- `3001` Facility không tồn tại → 404
- `3005` Facility đã inactive rồi → 400

---

### [Facility] Add Capacity Config
`POST /facilities/{id}/capacity` · **FACILITY_ADMIN**

**Request:**
```json
{
  "maxSlotsPerDay": 60,
  "effectiveFrom": "2026-07-01"
}
```

**Response 201:**
```json
{
  "success": true,
  "message": "Success",
  "data": {
    "id": 2,
    "facilityId": 1,
    "maxSlotsPerDay": 60,
    "effectiveFrom": "2026-07-01"
  },
  "timestamp": "2026-06-17T10:00:00"
}
```

**Errors:**
- `3001` Facility không tồn tại → 404

---

### [Facility] Get Current Capacity
`GET /facilities/{id}/capacity` · **FACILITY_ADMIN**

**Response 200:**
```json
{
  "success": true,
  "message": "Success",
  "data": {
    "id": 1,
    "facilityId": 1,
    "maxSlotsPerDay": 50,
    "effectiveFrom": "2026-01-01"
  },
  "timestamp": "2026-06-17T10:00:00"
}
```

**Errors:**
- `3001` Facility không tồn tại → 404

---

## 📦 Vaccine Batch

### [Batch] Import Vaccine Batch
`POST /facilities/{id}/batches` · **FACILITY_ADMIN**

**Request:**
```json
{
  "vaccineId": 1,
  "batchNumber": "BATCH-CF-2026-003",
  "quantity": 500,
  "manufacturedDate": "2025-10-01",
  "expiryDate": "2026-09-30",
  "receivedDate": "2026-06-17",
  "manufacturerId": 1,
  "supplierId": 1,
  "price": 350000.00
}
```

> `manufacturerId`, `supplierId`, `price`, `manufacturedDate` là optional.

**Response 201:**
```json
{
  "success": true,
  "message": "Success",
  "data": {
    "id": 7,
    "vaccineId": 1,
    "vaccineName": "Comirnaty",
    "facilityId": 1,
    "facilityName": "VNVC Hà Nội - Ba Đình",
    "batchNumber": "BATCH-CF-2026-003",
    "quantity": 500,
    "remaining": 500,
    "status": "ACTIVE",
    "manufacturedDate": "2025-10-01",
    "expiryDate": "2026-09-30",
    "receivedDate": "2026-06-17",
    "manufacturerName": "Pfizer Inc.",
    "supplierName": "Công ty TNHH Zuellig Pharma Việt Nam",
    "price": 350000.00,
    "importedAt": "2026-06-17T10:00:00",
    "recalledAt": null
  },
  "timestamp": "2026-06-17T10:00:00"
}
```

> `status`: `ACTIVE` | `EXHAUSTED` | `EXPIRED` | `RECALLED`

**Errors:**
- `3001` Facility không tồn tại → 404
- `2001` Vaccine không tồn tại → 404
- `5009` Batch number đã tồn tại trong facility này → 409

---

### [Batch] Get Facility Batches
`GET /facilities/{id}/batches` · **FACILITY_ADMIN hoặc MEDICAL_STAFF**

**Response 200:** _(List\<VaccineBatchResponse\>)_

**Errors:**
- `3001` Facility không tồn tại → 404

---

### [Batch] Recall Batch
`PATCH /batches/{id}/recall` · **FACILITY_ADMIN**

**Request:** _(no body)_

**Response 200:** _(VaccineBatchResponse với `status: RECALLED`, `recalledAt` được điền)_

**Errors:**
- `5002` Batch không tồn tại → 404
- `5008` Batch đã được recall rồi → 400

---

## 📅 Appointment

### [Appointment] Book Appointment
`POST /appointments` · **CITIZEN**

**Request:**
```json
{
  "vaccineId": 1,
  "facilityId": 1,
  "preferredDate": "2026-07-01"
}
```

> `preferredDate` phải là ngày trong tương lai.

**Response 201:**
```json
{
  "success": true,
  "message": "Success",
  "data": {
    "id": 9,
    "citizenId": 8,
    "citizenName": "Nguyễn Văn An",
    "vaccineId": 1,
    "vaccineName": "Comirnaty",
    "facilityId": 1,
    "facilityName": "VNVC Hà Nội - Ba Đình",
    "preferredDate": "2026-07-01",
    "status": "SCHEDULED",
    "createdAt": "2026-06-17T10:00:00"
  },
  "timestamp": "2026-06-17T10:00:00"
}
```

> `status`: `SCHEDULED` | `VACCINATED` | `CANCELLED` | `NO_SHOW`

**Errors:**
- `2001` Vaccine không tồn tại → 404
- `2003` Vaccine đang inactive → 400
- `3001` Facility không tồn tại → 404
- `3002` Facility đang inactive → 400
- `3003` Không có capacity config cho ngày đã chọn → 400
- `4002` Slot đã đầy cho ngày đó → 400
- `4003` Đã có lịch hẹn SCHEDULED cho vaccine này → 409
- `4004` Chưa đủ khoảng cách ngày giữa các liều → 400
- `4007` Đã hoàn thành toàn bộ phác đồ tiêm → 400

---

### [Appointment] My Appointments
`GET /appointments/my` · **CITIZEN**

**Response 200:**
```json
{
  "success": true,
  "message": "Success",
  "data": [
    {
      "id": 2,
      "vaccineName": "Comirnaty",
      "facilityName": "VNVC Hà Nội - Ba Đình",
      "preferredDate": "2026-07-01",
      "status": "SCHEDULED"
    }
  ],
  "timestamp": "2026-06-17T10:00:00"
}
```

---

### [Appointment] Today Appointments
`GET /appointments/today` · **MEDICAL_STAFF**

**Response 200:** _(List\<AppointmentSummary\> — lịch hẹn SCHEDULED hôm nay)_

---

### [Appointment] Get Status History
`GET /appointments/{id}/history` · **CITIZEN hoặc MEDICAL_STAFF**

**Response 200:**
```json
{
  "success": true,
  "message": "Success",
  "data": [
    {
      "id": 1,
      "fromStatus": "SCHEDULED",
      "toStatus": "VACCINATED",
      "reason": null,
      "changedByName": "BS. Nguyễn Thị Lan",
      "changedAt": "2026-05-20T10:30:00"
    }
  ],
  "timestamp": "2026-06-17T10:00:00"
}
```

> Trả về list rỗng `[]` nếu lịch hẹn vẫn còn ở trạng thái SCHEDULED và chưa có chuyển trạng thái nào.

**Errors:**
- `4001` Appointment không tồn tại → 404

---

### [Appointment] Cancel Appointment
`PATCH /appointments/{id}/cancel` · **CITIZEN**

**Request:**
```json
{
  "reason": "Đổi lịch sang ngày khác"
}
```

**Response 200:** _(AppointmentResponse với `status: CANCELLED`)_

**Errors:**
- `4001` Appointment không tồn tại → 404
- `4005` Appointment không ở status SCHEDULED → 400
- `1006` Hủy lịch của người khác → 403

---

### [Appointment] Mark No-Show
`PATCH /appointments/{id}/no-show` · **MEDICAL_STAFF**

**Request:** _(no body)_

**Response 200:** _(AppointmentResponse với `status: NO_SHOW`)_

**Errors:**
- `4001` Appointment không tồn tại → 404
- `4005` Appointment không ở status SCHEDULED → 400

---

## 💊 Vaccination Record

### [Record] Record Vaccination
`POST /vaccination-records` · **MEDICAL_STAFF**

**Request:**
```json
{
  "appointmentId": 1,
  "batchId": 1,
  "reactions": [
    {
      "symptom": "Sốt nhẹ",
      "severity": "MILD",
      "onsetAt": "2026-06-20T14:00:00",
      "resolvedAt": "2026-06-20T18:00:00",
      "reportSource": "STAFF_OBSERVED"
    }
  ]
}
```

> `reactions` là optional (có thể bỏ qua hoặc truyền `[]`).  
> `severity`: `MILD` | `MODERATE` | `SEVERE`  
> `reportSource`: `STAFF_OBSERVED` | `CITIZEN_SELF_REPORT`

**Response 201:**
```json
{
  "success": true,
  "message": "Success",
  "data": {
    "id": 3,
    "citizenId": 8,
    "citizenName": "Nguyễn Văn An",
    "vaccineId": 1,
    "vaccineName": "Comirnaty",
    "facilityId": 1,
    "facilityName": "VNVC Hà Nội - Ba Đình",
    "batchNumber": "BATCH-CF-2026-001",
    "doseNumber": 1,
    "administeredAt": "2026-06-20T10:00:00",
    "status": "VALID",
    "correctionReason": null,
    "replacesRecordId": null,
    "createdAt": "2026-06-20T10:00:00",
    "reactions": [
      {
        "id": 4,
        "symptom": "Sốt nhẹ",
        "severity": "MILD",
        "onsetAt": "2026-06-20T14:00:00",
        "resolvedAt": "2026-06-20T18:00:00",
        "reportSource": "STAFF_OBSERVED",
        "reportedAt": "2026-06-20T10:05:00"
      }
    ]
  },
  "timestamp": "2026-06-20T10:00:00"
}
```

> Trong cùng một transaction: INSERT record → INSERT reactions → giảm `batch.remaining` → UPDATE appointment → `VACCINATED`.

**Errors:**
- `4001` Appointment không tồn tại → 404
- `4005` Appointment không ở status SCHEDULED → 400
- `5005` citizenId/vaccineId/facilityId không khớp appointment → 400
- `5002` Batch không tồn tại → 404
- `5003` Batch không ở trạng thái ACTIVE → 400
- `5004` Batch hết vaccine (remaining = 0) → 400

---

### [Record] Get Citizen Vaccination History
`GET /citizens/{citizenId}/vaccination-records` · **CITIZEN (chỉ của mình) hoặc MEDICAL_STAFF**

**Response 200:**
```json
{
  "success": true,
  "message": "Success",
  "data": [
    {
      "id": 1,
      "citizenId": 8,
      "citizenName": "Nguyễn Văn An",
      "vaccineId": 1,
      "vaccineName": "Comirnaty",
      "facilityId": 1,
      "facilityName": "VNVC Hà Nội - Ba Đình",
      "batchNumber": "BATCH-CF-2026-001",
      "doseNumber": 1,
      "administeredAt": "2026-05-20T10:30:00",
      "status": "VALID",
      "correctionReason": null,
      "replacesRecordId": null,
      "createdAt": "2026-05-20T10:30:00",
      "reactions": []
    }
  ],
  "timestamp": "2026-06-17T10:00:00"
}
```

> Chỉ trả về records có `status = VALID`. INVALID records (đã bị thay thế) bị lọc ra.

**Errors:**
- `1006` CITIZEN truy cập record của người khác → 403
- `6001` CitizenProfile không tồn tại → 404

---

### [Record] Invalidate Record
`PATCH /vaccination-records/{id}/invalidate` · **MEDICAL_STAFF**

**Request:**
```json
{
  "reason": "Ghi nhận sai vaccine, thực tế tiêm Vaxigrip"
}
```

**Response 200:** _(VaccinationRecordResponse với `status: INVALID`)_

> Đồng thời tự động tạo correction record mới (`status: VALID`, `replacesRecordId: <id bản gốc>`, `correctionReason: <reason>`).

**Errors:**
- `5001` Record không tồn tại → 404
- `5007` Record đã INVALID rồi → 400

---

## 👤 Citizen Profile

### [Citizen] Get My Profile
`GET /citizens/me` · **CITIZEN**

**Response 200:**
```json
{
  "success": true,
  "message": "Success",
  "data": {
    "userId": 8,
    "phone": "0903000001",
    "email": "an@gmail.com",
    "fullName": "Nguyễn Văn An",
    "idCardNumber": "001199001001",
    "dateOfBirth": "1990-01-15",
    "gender": "MALE",
    "address": "123 Phố Ba Đình",
    "provinceCode": "01",
    "provinceName": "Thành phố Hà Nội",
    "wardCode": "01001",
    "wardName": "Phường Ba Đình"
  },
  "timestamp": "2026-06-17T10:00:00"
}
```

> `gender`: `MALE` | `FEMALE` | `OTHER`

**Errors:**
- `6001` CitizenProfile không tồn tại → 404

---

### [Citizen] Update My Profile
`PATCH /citizens/me` · **CITIZEN**

**Request** _(tất cả optional)_:
```json
{
  "gender": "FEMALE",
  "address": "456 Đường DEF",
  "provinceCode": "01",
  "wardCode": "01004"
}
```

**Response 200:** _(CitizenProfileResponse — như Get My Profile)_

**Errors:**
- `3004` Ward không thuộc province đã chọn → 400
- `6001` CitizenProfile không tồn tại → 404

---

## 🤖 Advisor

> Module AI Agent tư vấn tiêm chủng. Sử dụng Anthropic Claude với agentic loop (tool use). Có FAQ cache — các câu hỏi phổ biến (lịch tiêm trẻ em, phản ứng sau tiêm...) được trả lời ngay không gọi LLM.

### [Advisor] Chat with Advisor
`POST /advisor/chat` · **CITIZEN**

**Request:**
```json
{
  "message": "Tôi cần tiêm gì tiếp theo?",
  "sessionId": null
}
```

> `sessionId`: `null` hoặc bỏ qua để bắt đầu session mới. Truyền `sessionId` từ response trước để tiếp tục hội thoại (multi-turn).

**Response 200:**
```json
{
  "success": true,
  "message": "Success",
  "data": {
    "response": "Dựa trên lịch sử tiêm của bạn, bạn đã tiêm mũi 1 Comirnaty vào ngày 20/05/2026. Bạn có thể tiêm mũi 2 sớm nhất vào ngày 10/06/2026 (sau 21 ngày). Bạn có muốn tôi tìm cơ sở VNVC có slot trống không?",
    "sessionId": "550e8400-e29b-41d4-a716-446655440000"
  },
  "timestamp": "2026-06-17T10:00:00"
}
```

**Ví dụ multi-turn (lượt 2):**
```json
// Request
{
  "message": "VNVC Hà Nội - Ba Đình còn slot trống không?",
  "sessionId": "550e8400-e29b-41d4-a716-446655440000"
}

// Response 200
{
  "success": true,
  "message": "Success",
  "data": {
    "response": "VNVC Hà Nội - Ba Đình hiện còn 7 slot trống vào ngày 20/06/2026 và 10 slot vào ngày 25/06/2026.",
    "sessionId": "550e8400-e29b-41d4-a716-446655440000"
  },
  "timestamp": "2026-06-17T10:00:05"
}
```

**FAQ Cache — các câu hỏi được trả lời tức thì (không qua LLM):**

| Câu hỏi mẫu | Được cache |
|---|---|
| "Lịch tiêm trẻ 2 tháng tuổi gồm những mũi nào?" | Có |
| "Trẻ sơ sinh cần tiêm những gì?" | Có |
| "Phản ứng sau tiêm là gì?" | Có |
| "Vaccine 5-trong-1 là gì?" | Có |
| "Tiêm chủng là gì?" | Có |
| "Lợi ích của tiêm chủng?" | Có |

**Guardrail — các câu hỏi bị từ chối:**

| Loại câu hỏi | Response |
|---|---|
| Chẩn đoán bệnh / triệu chứng | "Câu hỏi này nằm ngoài phạm vi tư vấn tiêm chủng. Vui lòng tham khảo bác sĩ." |
| Kê đơn / tư vấn thuốc | "Câu hỏi này nằm ngoài phạm vi tư vấn tiêm chủng. Vui lòng tham khảo bác sĩ." |
| Phản ứng nặng (khó thở, sốc phản vệ) | "Vui lòng đến cơ sở y tế ngay lập tức." |
| Ngoài chủ đề tiêm chủng | "Câu hỏi này nằm ngoài phạm vi tư vấn tiêm chủng. Vui lòng tham khảo bác sĩ." |

**Tools nội bộ mà AI có thể gọi** _(transparent với client, không cần gửi gì thêm)_:

| Tool | Mô tả |
|---|---|
| `get_vaccination_history` | Lấy lịch sử tiêm VALID của công dân |
| `get_recommended_schedule` | Tính mũi tiếp theo và ngày sớm nhất có thể tiêm |
| `get_available_slots` | Tìm slot trống tại một cơ sở trong khoảng ngày |

**Errors:**
- `1008` Thiếu token → 401
- `1006` Sai role (không phải CITIZEN) → 403
- Message rỗng (validation) → 400

---

### [Advisor] Get Recommendations
`GET /advisor/recommendations` · **CITIZEN**

> Trả về danh sách vaccine đang tiêm dở dang, mũi tiếp theo và ngày sớm nhất có thể tiêm. Dựa trên lịch sử VaccinationRecord VALID của công dân.

**Response 200:**
```json
{
  "success": true,
  "message": "Success",
  "data": [
    {
      "vaccineId": 1,
      "vaccineName": "Comirnaty",
      "currentDoseNumber": 1,
      "nextDoseNumber": 2,
      "earliestDate": "2026-06-10",
      "status": "INTERVAL_NOT_MET"
    },
    {
      "vaccineId": 4,
      "vaccineName": "Boostrix",
      "currentDoseNumber": 1,
      "nextDoseNumber": null,
      "earliestDate": null,
      "status": "SERIES_COMPLETED"
    }
  ],
  "timestamp": "2026-06-17T10:00:00"
}
```

> **`status`:**
> - `PENDING` — chưa tiêm mũi nào, sẵn sàng bắt đầu
> - `INTERVAL_NOT_MET` — đã tiêm nhưng chưa đủ khoảng cách ngày; `earliestDate` là ngày sớm nhất có thể
> - `SERIES_COMPLETED` — đã hoàn thành toàn bộ phác đồ

**Errors:**
- `1008` Thiếu token → 401
- `1006` Sai role (không phải CITIZEN) → 403

---

### [Advisor] Get Available Slots
`GET /advisor/available-slots` · **Public**

**Query Parameters:**

| Param | Bắt buộc | Mô tả |
|---|---|---|
| `facilityId` | Có | ID cơ sở cần kiểm tra |
| `startDate` | Có | Ngày bắt đầu, format `YYYY-MM-DD` |
| `endDate` | Có | Ngày kết thúc, format `YYYY-MM-DD` |

**Ví dụ URL:**
```
GET /advisor/available-slots?facilityId=1&startDate=2026-06-20&endDate=2026-06-25
```

**Response 200:**
```json
{
  "success": true,
  "message": "Success",
  "data": [
    {
      "facilityId": 1,
      "facilityName": "VNVC Hà Nội - Ba Đình",
      "date": "2026-06-20",
      "maxSlots": 50,
      "bookedSlots": 3,
      "availableSlots": 47
    },
    {
      "facilityId": 1,
      "facilityName": "VNVC Hà Nội - Ba Đình",
      "date": "2026-06-21",
      "maxSlots": 50,
      "bookedSlots": 0,
      "availableSlots": 50
    }
  ],
  "timestamp": "2026-06-17T10:00:00"
}
```

> Ngày nào không có capacity config hiệu lực sẽ không xuất hiện trong danh sách.  
> `bookedSlots` = tổng appointment ở trạng thái `SCHEDULED` của ngày đó.

**Errors:**
- `3001` Facility không tồn tại → 404

---

## Bảng Error Codes Đầy Đủ

| Code | Mô tả | HTTP |
|---|---|---|
| 1000 | Success | 200 |
| 1001 | Phone đã tồn tại | 409 |
| 1002 | User không tồn tại | 404 |
| 1003 | Sai phone hoặc password | 401 |
| 1004 | Password phải ≥ 8 ký tự | 400 |
| 1005 | Phone phải 10-15 chữ số | 400 |
| 1006 | Không có quyền truy cập | 403 |
| 1007 | Email đã tồn tại | 409 |
| 1008 | Chưa xác thực (thiếu token) | 401 |
| 2001 | Vaccine không tồn tại | 404 |
| 2002 | Tên vaccine đã tồn tại | 409 |
| 2003 | Vaccine đang inactive | 400 |
| 2004 | Vaccine đã inactive rồi | 400 |
| 2005 | Dose number đã tồn tại | 409 |
| 2006 | Disease không tồn tại | 404 |
| 2007 | Disease đã được gán cho vaccine này | 409 |
| 3000 | Administrative unit không tồn tại | 404 |
| 3001 | Facility không tồn tại | 404 |
| 3002 | Facility đang inactive | 400 |
| 3003 | Không có capacity config cho ngày đã chọn | 400 |
| 3004 | Ward không thuộc province đã chọn | 400 |
| 3005 | Facility đã inactive rồi | 400 |
| 4001 | Appointment không tồn tại | 404 |
| 4002 | Không còn slot trống cho ngày đó | 400 |
| 4003 | Đã có lịch hẹn SCHEDULED cho vaccine này | 409 |
| 4004 | Chưa đủ khoảng cách ngày giữa các liều | 400 |
| 4005 | Thao tác không hợp lệ với status hiện tại | 400 |
| 4006 | User không có role CITIZEN | 400 |
| 4007 | Đã hoàn thành toàn bộ phác đồ tiêm cho vaccine này | 400 |
| 5001 | Vaccination record không tồn tại | 404 |
| 5002 | Vaccine batch không tồn tại | 404 |
| 5003 | Batch không ở trạng thái ACTIVE | 400 |
| 5004 | Batch hết vaccine (remaining = 0) | 400 |
| 5005 | Record không khớp với appointment | 400 |
| 5006 | Record đã được xác minh | 400 |
| 5007 | Record đã INVALID rồi | 400 |
| 5008 | Batch đã được recall | 400 |
| 5009 | Batch number đã tồn tại trong facility này | 409 |
| 6001 | CitizenProfile không tồn tại | 404 |
| 9999 | Lỗi server không xác định | 500 |

---

## Luồng Test Postman Gợi Ý

```
Setup
  1. [Auth] Register               → tạo tài khoản CITIZEN
  2. [Auth] Login (CITIZEN)        → lưu token vào {{citizen_token}}
  3. [Auth] Login (FACILITY_ADMIN) → lưu token vào {{admin_token}}
  4. [Auth] Login (MEDICAL_STAFF)  → lưu token vào {{staff_token}}

Khởi tạo dữ liệu (dùng {{admin_token}})
  5.  [Vaccine] Create Vaccine
  6.  [Vaccine] Add Dose Schedule   → mũi 1 (daysAfterPrevious: null)
  7.  [Vaccine] Add Dose Schedule   → mũi 2 (daysAfterPrevious: 21)
  8.  [Vaccine] Assign Disease to Vaccine
  9.  [Facility] Create Facility    → kèm capacity + effective date
  10. [Batch] Import Vaccine Batch  → nhập lô vào facility

Luồng tiêm chủng chính
  11. [Appointment] Book Appointment          (dùng {{citizen_token}})
  12. [Appointment] My Appointments           → xác nhận status SCHEDULED
  13. [Record] Record Vaccination             (dùng {{staff_token}})
  14. [Appointment] Get Status History        → xác nhận có SCHEDULED→VACCINATED
  15. [Record] Get Citizen Vaccination History → xác nhận có record VALID

Test Advisor
  16. [Advisor] Get Available Slots           → kiểm tra slot còn trống
  17. [Advisor] Get Recommendations           (dùng {{citizen_token}})
  18. [Advisor] Chat with Advisor             → lượt 1, sessionId: null
  19. [Advisor] Chat with Advisor             → lượt 2, dùng sessionId từ lượt 1

Test edge cases
  20. [Appointment] Book Appointment → lặp lại cùng vaccine → expect 4003
  21. [Appointment] Cancel Appointment        (dùng {{citizen_token}})
  22. [Appointment] Book Appointment          → đặt lại
  23. [Appointment] Mark No-Show             (dùng {{staff_token}})
  24. [Record] Invalidate Record              (dùng {{staff_token}})
  25. [Batch] Recall Batch                    (dùng {{admin_token}})
```

---

## Ghi Chú Quan Trọng

- **Token:** Lưu JWT vào Postman variable (`{{citizen_token}}`, `{{admin_token}}`, `{{staff_token}}`) và dùng ở Authorization tab → Bearer Token.
- **preferredDate:** Phải là ngày tương lai (validation `@FutureOrPresent`).
- **Capacity:** Facility phải có capacity config với `effectiveFrom ≤ preferredDate` mới đặt được lịch.
- **Record Vaccination:** Appointment phải ở status `SCHEDULED` — nhân viên ghi nhận tiêm trực tiếp, không cần bước xác nhận trung gian.
- **Invalidate:** Tự động tạo correction record mới (`replacesRecordId` = id bản bị invalidate).
- **Optimistic Lock:** Nếu 2 request tranh slot cuối cùng cùng lúc → một trong hai nhận HTTP 409.
- **Advisor multi-turn:** Lưu `sessionId` từ response lượt 1 rồi paste vào request lượt 2 để giữ context hội thoại.
