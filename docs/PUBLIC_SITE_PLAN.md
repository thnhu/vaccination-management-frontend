# Trang công khai (homepage) — kế hoạch

Nhánh `homepage` (tách từ `ui-redesign`, 2026-11-12). Mục tiêu: người dân vào xem có vắc xin gì, thông tin chi tiết, giá, cơ sở nào tiêm được → đặt lịch. Trước đây `/` chuyển thẳng về `/login`.

## Học từ VNVC và Long Châu (research 2026-11-12)

| | VNVC (vnvc.vn) | Long Châu (tiemchunglongchau.com.vn) |
|---|---|---|
| Lối vào | Header hotline + "Tìm trung tâm" + "Đặt mua vắc xin" | 6 lối tắt: Tôi nên tiêm gì, Danh mục, Sổ tiêm, Trung tâm gần tôi, Chat bác sĩ, Kiến thức |
| Danh mục | Tab theo ~25 nhóm bệnh | Lọc độ tuổi / phòng bệnh / nước SX / số liều, sắp xếp giá |
| Thẻ vắc xin | Tên, bệnh | Cờ nước, tên, bệnh, giá/đơn vị, "Đặt hẹn", "Tạm hết hàng" |
| Chi tiết | Nhà SX/nước, phòng bệnh, đối tượng, đường tiêm, phác đồ, chống chỉ định, thận trọng, tương tác, phản ứng, bảo quản | Tương tự + FAQ, người kiểm duyệt, "trung tâm gần bạn" |
| Bảng giá | Phòng bệnh, tên, nước SX, giá lẻ, giá đặt trước, tình trạng | Tìm theo bệnh, lọc nước SX |
| Trung tâm | Lọc tỉnh; tên, địa chỉ, giờ, Google Maps | Tìm kiếm, "gần bạn", lọc tỉnh/phường |

**Học:** tìm theo bệnh và theo đối tượng; giá + tình trạng trên thẻ; chi tiết y khoa đầy đủ; "Đặt lịch" ở mọi nơi; tìm cơ sở theo tỉnh. **Hơn họ:** ô tìm kiếm ngay trang chủ.
**Không làm:** gói vắc xin, trả góp/thanh toán/giữ chỗ, tin tức, đội ngũ bác sĩ, banner khuyến mãi (không có nghiệp vụ). Gói vắc xin: để sau.

## Quyết định (2026-11-12, user "ok go" theo đề xuất)
- Giá: giữ thiết kế giá theo lô của BA; thẻ hiện "giá từ X", chi tiết hiện khoảng giá theo cơ sở (khi có API C21).
- `/citizen/vaccines` sẽ dùng chung component với `/vaccines` (thay cho việc làm lại màn Citizen Vaccines của redesign).
- `/` là trang chủ cho khách và công dân; STAFF/ADMIN đăng nhập vào `/` thì tự chuyển về khu làm việc.
- Đăng nhập/đăng ký giữ `?next=` để quay lại trang đang định đến (chỉ nhận đường dẫn cùng site: `lib/utils/safeNext.ts`).
- Chỉ ghi những điều hệ thống thật sự làm (không ghi "nhắc lịch", không hotline giả).

## Trang
| Route | Nội dung | Trạng thái |
|---|---|---|
| `/` | Hero + tìm kiếm, lối tắt, theo đối tượng, theo bệnh, vắc xin hiện có, cơ sở, 4 bước, FAQ | **xong P1** (`284e7ef`) |
| `/vaccines` | Danh mục: `?q=` (bỏ dấu, theo tên vắc xin hoặc bệnh), `?category=` (gồm cả vắc xin mọi lứa tuổi), `?disease=`; sau P2 thêm nước SX, số mũi, sắp xếp giá. `/citizen/vaccines` dùng cùng `components/domain/VaccineBrowser.tsx` | **xong P1** (`f549be3`) |
| `/vaccines/:id` | Bệnh phòng, đối tượng, số mũi, phác đồ từng mũi (khoảng cách tối thiểu + mốc tính từ mũi 1), lưu ý trước/sau tiêm (chung, không riêng vắc xin), danh sách cơ sở (chưa biết cơ sở nào còn hàng — C21), vắc xin khác cùng bệnh, khối đặt lịch (sticky desktop, nút trên đầu ở mobile). Id không phải số → "không tìm thấy" mà không gọi BE (BE trả 500); 404 → không tìm thấy; vắc xin ngừng cung cấp → cảnh báo, không có nút đặt lịch. Sau P2 thêm nước SX, đường tiêm, chống chỉ định, phản ứng, giá theo cơ sở | **xong P1** (`c8751d0`) |
| `/facilities` | Nhóm theo tỉnh; `?q=` (tên, địa chỉ, phường, bỏ dấu), `?province=` (chỉ tỉnh có cơ sở); mỗi cơ sở: địa chỉ, gọi điện, "Chỉ đường" (Google Maps, tab mới). Thông tin cơ sở dùng chung `components/domain/FacilityInfo.tsx` + `lib/hooks/useFacilities.ts` (trang chủ, chi tiết vắc xin cũng dùng) | **xong P1** (chờ duyệt) |
| `/facilities/:id` | Hoãn tới P3: hiện chưa có gì hơn thẻ ở danh sách. Sau P2: giờ mở cửa, vắc xin đang có + giá, nút đặt lịch tại cơ sở (chọn sẵn `facilityId`) | sau P2 |
| `/prices` | Bảng giá | sau P2 |

## Pha
- **P0** — plan + ghi C20–C22 (`FE_BE_INTEGRATION.md`). ✅
- **P1 — FE với API sẵn có:** `PublicLayout`, trang chủ ✅; `/vaccines`, `/vaccines/:id`, `/facilities` (tiếp theo, mỗi màn dừng chờ duyệt).
- **P2 — BE: ✅ xong (`e18eb25` trên nhánh BE `feature/public-catalog`, chưa push; chi tiết ở `FE_BE_INTEGRATION.md` C20–C23). Bỏ `GET /diseases` và lọc tỉnh phía server.** Kế hoạch ban đầu: cột nội dung vắc xin + `manufacturer_id`, `facility.opening_hours`, `GET /vaccines/{id}/availability`, `GET /facilities/{id}/vaccines`, `GET /vaccines` có giá/bệnh/lọc, `GET /diseases`, `GET /facilities?provinceCode=`, `permitAll` cho các GET mới, test.
- **P3 (một phần, 2026-11-12, theo yêu cầu "trang chi tiết như vnvc.vn/vac-xin-bexsero"):**
  - BE thêm `interactions`, `schedule_notes` (phác đồ theo nhóm tuổi, chỉ để hiển thị — đặt lịch vẫn dùng `vaccine_dose_schedule`).
  - Dữ liệu mẫu: `D:\vaccination-management-system\seed-catalog-demo.sql` (không nằm trong git, giống `seed.sql`): thêm Bexsero + bệnh "Não mô cầu nhóm B" + 2 nhà SX (GSK Ý, GSK Bỉ), nội dung đầy đủ cho 5 vắc xin (tự viết lại theo thông tin chung trên tờ HDSD, **chưa được duyệt y khoa**), lô còn hạn ở cả 3 cơ sở với giá khác nhau, giờ mở cửa. Chạy: `docker compose cp seed-catalog-demo.sql db:/tmp/` rồi `sqlcmd ... -f 65001 -d VaccinationDB -i /tmp/seed-catalog-demo.sql`.
  - FE `/vaccines/:id` theo bố cục VNVC: tiêu đề "Vắc xin X (nước)", ô tóm tắt (phòng bệnh, nguồn gốc, đối tượng, đường tiêm, số mũi, giá tham khảo), mục lục, "Thông tin vắc xin" (mô tả + nguồn gốc, đường tiêm, chống chỉ định, thận trọng, tương tác thuốc, tác dụng không mong muốn, bảo quản — chỉ hiện mục có nội dung), "Đối tượng", "Phác đồ, lịch tiêm" (theo nhóm tuổi + khoảng cách khi đặt lịch), "Nơi tiêm và giá" (từ `/availability`, nút "Đặt lịch tại đây" → `/citizen/book?vaccineId=&facilityId=` chọn sẵn cơ sở). BE cũ không có `/availability` → quay về danh sách cơ sở như P1.
  - Văn bản nhiều dòng: `components/ui/RichText.tsx` (dòng "- " = gạch đầu dòng; chỉ text, không HTML).
  - Thẻ vắc xin: nước SX, đối tượng (tuổi), giá "a – b đ", "Có tại N cơ sở" / "Tạm hết hàng". `useVaccineCatalog` không còn gọi chi tiết từng vắc xin khi BE trả `diseases` trong danh sách.
- **P3 — còn lại:** `/facilities/:id`, form admin nhập nội dung vắc xin và giờ mở cửa. Kế hoạch ban đầu: giá, tình trạng, bộ lọc, chi tiết cơ sở, `/prices`, `facilityId` chọn sẵn khi đặt lịch; admin nhập nội dung vắc xin và giờ mở cửa.
- **P4:** seed nội dung ~10 vắc xin (theo tờ HDSD, ghi "tham khảo"), title/meta, test, review mobile/desktop + a11y.

## Ghi chú kỹ thuật
- Token hết hạn khi đang ở trang công khai: interceptor xóa phiên và tải lại trang một lần thay vì đẩy về `/login` (`client.ts`, `isPublicPath`).
- Nhãn nhóm đối tượng dùng chung: `components/domain/vaccineCategory.ts` (vắc xin `ALL_AGES` thuộc mọi nhóm).
- Diễn đạt phác đồ: `lib/utils/doseSchedule.ts` ("Mũi 2 cách mũi 1: 21 ngày", bội số 30 ngày → tháng).
