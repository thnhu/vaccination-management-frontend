# Hệ thống Quản lý Tiêm chủng — Frontend

React 19 · Vite · TypeScript · Tailwind 4 · react-router 7 · zustand · axios. Giao diện tiếng Việt.
Backend (Spring Boot 4, Java 21, SQL Server) nằm ở repo riêng `vaccination-management-system`.

## Chạy local

1. Chạy BE bằng Docker (trong repo BE, cần Docker Desktop và file `.env` — xem `.env.example` của BE):

   ```
   docker compose up -d --build   # SQL Server + BE ở :8080, context path /vaccination
   docker compose run --rm seed   # nạp dữ liệu mẫu, chạy một lần sau khi BE đã tạo bảng
   ```

2. Chạy FE:

   ```
   npm install
   npm run dev                    # http://localhost:5173
   ```

   FE gọi `/api/...`; Vite proxy chuyển sang `http://localhost:8080/vaccination` nên không cần CORS.
   Đổi đích proxy bằng `VITE_DEV_PROXY_TARGET` (xem `.env.example`).

### Tài khoản mẫu (mật khẩu `password`)

| Vai trò | Số điện thoại |
|---|---|
| Quản trị cơ sở (FACILITY_ADMIN) | `0901000001` |
| Nhân viên y tế (MEDICAL_STAFF) | `0902000001` |
| Công dân (CITIZEN) | `0903000001` … `0903000005` |

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Kiểm tra kiểu (`tsc -b`) và build |
| `npm run lint` | ESLint |
| `npm test` | Unit test (vitest + React Testing Library) |
| `node scripts/smoke.mjs` | Smoke test API trực tiếp vào BE. **Tạo dữ liệu**, chỉ dùng DB local |

## Tài liệu

Xem `docs/README.md`. Quan trọng nhất:

- `docs/FE_BE_INTEGRATION.md` — nguồn đúng về trạng thái FE↔BE: các điểm lệch (C0–C15), câu hỏi chưa chốt, nhật ký kiểm thử.
- `docs/FRONTEND_PROGRESS.md` — tiến độ từng trang và kế hoạch theo mốc M1–M7.
- `docs/api-contract.md` — hợp đồng API; khi lệch với BE thì BE là sự thật.

## Lưu ý

- Một số endpoint BE chưa có (`/diseases`, `/manufacturers`, `/suppliers`, `POST /facilities`, ghi nhận tiêm hồi cứu). FE đã xử lý để các trang liên quan không vỡ; chi tiết ở `docs/FE_BE_INTEGRATION.md`.
- BE hiện cho ghi nhận tiêm bằng lô đã hết hạn (C15). FE ẩn các lô này khỏi bước chọn lô nhưng cần BE kiểm tra thật.
- Chưa cấu hình deploy (Vercel/host BE đang hoãn). Không đưa secret vào repo; `.env` đã được gitignore.
