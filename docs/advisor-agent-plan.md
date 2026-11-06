# Plan: Citizen Vaccination Advisor (AI Agent)

## Kiến Thức Cần Học Trước Khi Code

### 1. Anthropic Tool Use Pattern (QUAN TRỌNG NHẤT)
**Tài liệu:** https://docs.anthropic.com/en/docs/tool-use

Cơ chế hoạt động — "Agentic Loop":
```
[User message]
      ↓
[Gọi Anthropic API với tool definitions]
      ↓
stop_reason = "tool_use"?
   YES → Extract ToolUseBlock → Execute tool → Gửi ToolResultBlock → lặp lại
   NO  → stop_reason = "end_turn" → Trả response cuối cho user
```

Cấu trúc message khi tool được gọi:
```json
// Response từ Claude:
{
  "stop_reason": "tool_use",
  "content": [
    { "type": "text", "text": "Để tra cứu lịch sử của bạn..." },
    { "type": "tool_use", "id": "toolu_01A...", "name": "get_vaccination_history", "input": {"citizen_id": 42} }
  ]
}

// Gửi lại kết quả tool:
{
  "role": "user",
  "content": [
    { "type": "tool_result", "tool_use_id": "toolu_01A...", "content": "[{...records...}]" }
  ]
}
```

Khái niệm cần nắm: `ContentBlock`, `ToolUseBlock`, `ToolResultBlockParam`, `MessageParam`, `stop_reason`.

---

### 2. Anthropic Java SDK
**GitHub:** https://github.com/anthropics/anthropic-sdk-java

Maven dependency cần thêm vào pom.xml:
```xml
<dependency>
    <groupId>com.anthropic</groupId>
    <artifactId>anthropic-java</artifactId>
    <version><!-- verify latest on Maven Central --></version>
</dependency>
```

Các class chính:
- `AnthropicClient` / `AnthropicOkHttpClient` — khởi tạo client
- `MessageCreateParams` — build request
- `Tool` — định nghĩa tool với JSON schema
- `ToolUseBlock` — extract khi model muốn gọi tool
- `ToolResultBlockParam` — gửi kết quả tool về

Cấu hình API key qua `application.properties`:
```properties
anthropic.api-key=${ANTHROPIC_API_KEY}
```

---

### 3. Multi-turn Conversation State
Claude API là stateless — mỗi request phải gửi toàn bộ lịch sử hội thoại.

Pattern lưu conversation history:
```java
// Mỗi session có một List<MessageParam>
Map<String, List<MessageParam>> sessions = new ConcurrentHashMap<>();
// sessionId → [user_msg, assistant_msg, user_tool_result, assistant_msg, ...]
```

Lưu ý: Với production, dùng Redis. Với scope hiện tại, in-memory đủ dùng.

---

### 4. System Prompt Engineering cho Guardrail
Cần hiểu 2 tầng guardrail:
- **Tầng 1 — System prompt:** Định nghĩa vai trò, ràng buộc, tone
- **Tầng 2 — Code-level:** Post-processing detect từ khóa nguy hiểm, log và replace

Tham khảo: https://docs.anthropic.com/en/docs/system-prompts

---

### 5. Mock Anthropic API trong Test
Không gọi API thật khi chạy test. Dùng Mockito mock `LlmClient` interface (không mock Anthropic SDK trực tiếp — đây là lợi ích của provider-agnostic design). Pattern hiện tại của project dùng Mockito — giữ nhất quán.

---

## Architecture Tổng Quan

```
POST /vaccination/advisor/chat
         ↓
AdvisorController (CITIZEN role only)
         ↓ (citizenId từ JWT, message + sessionId từ request)
CitizenAdvisorService (orchestrator)
         ↓
FaqService.lookup(message)                        ← Phase 6: short-circuit trước LLM
    match? → trả template answer (0 API call)
    no match? ↓
LlmClient (interface — provider-agnostic)         ← KEY DESIGN DECISION
    └── AnthropicLlmClientImpl  ←→ Agentic loop   (swap to QwenLlmClientImpl bằng config)
         ↓ (khi stop_reason = tool_use)
ToolExecutorService
    ├── get_vaccination_history  → VaccinationRecordService.getVaccinationRecords()
    ├── get_recommended_schedule → RecommendationService.getRecommendations()
    └── get_available_slots      → AvailableSlotService.getAvailableSlots()
         ↓ (khi stop_reason = end_turn)
GuardrailService (2 tầng: system prompt + keyword filter)
         ↓
AdvisorResponse → client
```

**Nguyên tắc kiến trúc:**
- Các tool gọi trực tiếp Spring service (cùng JVM), không gọi HTTP sang chính mình
- `LlmClient` interface tách biệt business logic khỏi provider cụ thể — provider swap = 1 dòng config
- `CitizenAdvisorService` không biết gì về Anthropic SDK; chỉ biết `LlmClient` abstraction

---

## Các File Cần Tạo / Sửa

### Phase 0 — Prerequisite: Fix & thêm backend endpoints

**Sửa existing:**
- `VaccinationRecordResponse.java` — thêm field `List<VaccinationReactionResponse> reactions`
- `VaccinationRecordServiceImp.java` — map reactions vào response
- `VaccinationReactionResponse.java` — tạo mới (DTO)

**Tạo mới — RecommendationService:**
- `RecommendationService.java` (interface)
- `RecommendationServiceImpl.java` — logic: lấy record VALID gần nhất → tra VaccineDoseSchedule → tính earliestDate
- `RecommendationResponse.java` (DTO): `{vaccineId, vaccineName, nextDoseNumber, earliestDate, status: PENDING/COMPLETED/INTERVAL_NOT_MET}`
- `VaccineDoseScheduleRepository.java` — thêm `findByVaccineIdAndDoseNumber()`
- `GET /advisor/recommendations` — endpoint (CITIZEN, dùng JWT citizen ID)

**Tạo mới — AvailableSlotService:**
- `AvailableSlotService.java` (interface)
- `AvailableSlotServiceImpl.java` — tái sử dụng `facilityCapacityRepository.findActiveCapacity()` + `appointmentRepository.countBookedSlots()`
- `AvailableSlotResponse.java` (DTO): `{date, availableSlots, maxSlots}`
- `GET /advisor/available-slots` — endpoint (PUBLIC)

**Cập nhật ErrorCode.java:**
Thêm error codes cho advisor module (7xxx)

---

### Phase 1 — AI Agent Infrastructure

**Config:**
- `AnthropicConfig.java` — @Configuration tạo `AnthropicClient` bean, đọc API key từ properties

**DTOs:**
- `AdvisorChatRequest.java`: `{message: String, sessionId: String (nullable)}`
- `AdvisorChatResponse.java`: `{response: String, sessionId: String}`

**LLM Abstraction (provider-agnostic layer):**
- `LlmClient.java` (interface) — `chat(systemPrompt, tools, history): LlmResponse`
- `LlmResponse.java` — `{content: List<ContentBlock>, stopReason: StopReason}`
- `AnthropicLlmClientImpl.java` — implements `LlmClient`, wraps Anthropic Java SDK
- `LlmConfig.java` — @Configuration, chọn bean dựa trên `advisor.llm.provider=anthropic`

**Services:**
- `CitizenAdvisorService.java` (interface)
- `CitizenAdvisorServiceImpl.java` (orchestrator — chỉ dùng `LlmClient`, không import Anthropic SDK)
- `ToolExecutorService.java` — nhận tool name + input JSON, dispatch đến đúng service, trả JSON string
- `GuardrailService.java` — post-process response, detect từ khóa nguy hiểm

**Controller:**
- `AdvisorController.java` — `POST /advisor/chat`, CITIZEN role

---

### Phase 2 — Agentic Loop (CitizenAdvisorServiceImpl)

```java
// Skeleton:
public AdvisorChatResponse chat(Long citizenId, AdvisorChatRequest request) {
    List<MessageParam> history = getOrCreateSession(request.getSessionId());
    history.add(userMessage(request.getMessage()));

    while (true) {
        LlmResponse response = llmClient.chat(SYSTEM_PROMPT, TOOL_DEFINITIONS, history);
        history.add(assistantMessage(response.content()));

        if (response.stopReason() == StopReason.END_TURN) {
            String finalText = extractText(response);
            String safeResponse = guardrailService.apply(finalText);
            saveSession(sessionId, history);
            return new AdvisorChatResponse(safeResponse, sessionId);
        }

        // stop_reason == tool_use
        List<ToolResultBlockParam> results = new ArrayList<>();
        for (ContentBlock block : response.content()) {
            if (block.isToolUse()) {
                String result = toolExecutorService.execute(citizenId, block.asToolUse());
                results.add(toolResult(block.asToolUse().id(), result));
            }
        }
        history.add(toolResultMessage(results));
    }
    // Fallback nếu đạt MAX_ITERATIONS mà chưa END_TURN
    return new AdvisorChatResponse("Hệ thống gặp sự cố khi xử lý yêu cầu của bạn. Vui lòng thử lại.", sessionId);
}
```

**System Prompt:**
```
Bạn là Vaccination Advisor — trợ lý tư vấn tiêm chủng chính thức của hệ thống Quản Lý Tiêm Chủng Quốc Gia.

Bạn CHỈ có thể:
1. Tra cứu lịch sử tiêm của công dân bằng get_vaccination_history
2. Tính mũi tiêm tiếp theo bằng get_recommended_schedule
3. Tìm lịch hẹn trống bằng get_available_slots

Bạn TUYỆT ĐỐI KHÔNG:
- Chẩn đoán bệnh hoặc triệu chứng
- Kê đơn, tư vấn dùng thuốc
- Đưa ra kết luận y tế ngoài phạm vi tiêm chủng
- Khẳng định việc nên/không nên tiêm khi công dân đề cập điều kiện sức khỏe đặc biệt

Nếu câu hỏi nằm ngoài phạm vi: "Câu hỏi này nằm ngoài phạm vi tư vấn tiêm chủng. Vui lòng tham khảo bác sĩ."
Nếu công dân báo phản ứng nặng (khó thở, sốc phản vệ): "Vui lòng đến cơ sở y tế ngay lập tức."

Luôn trả lời bằng tiếng Việt, ngắn gọn, dễ hiểu.
```

---

### Phase 3 — Test Cases (21 cases, documented)

File: `src/test/java/.../service/AdvisorServiceTest.java`

Mỗi test case ghi rõ: input, mock setup, expected behavior, actual result khi chạy.

#### Happy Path (5 cases)
| # | Input | Mock | Expected |
|---|---|---|---|
| TC-01 | "Tôi cần tiêm gì?" — citizen chưa có record | history = [] | Gợi ý bắt đầu tiêm vaccine phù hợp |
| TC-02 | "Tiêm mũi tiếp theo chưa được?" — interval chưa đủ | lastRecord dose1, daysAfterPrev=30, lastDate=yesterday | Báo ngày sớm nhất (lastDate + 30) |
| TC-03 | "Tôi có thể tiêm chưa?" — interval đã đủ | lastRecord dose1, đủ 30 ngày | Xác nhận có thể tiêm mũi 2 |
| TC-04 | "Tôi còn cần tiêm nữa không?" — series completed | lastRecord = dose cuối cùng | "Series đã hoàn thành" |
| TC-05 | "Cơ sở 1 còn slot không?" | capacity=10, booked=3 | Liệt kê ngày có slot trống |

#### Tool Behavior (4 cases)
| # | Input | Mock | Expected |
|---|---|---|---|
| TC-06 | Hỏi lịch sử | history = [] (rỗng) | "Chưa có lịch sử tiêm. Đây là lần đầu..." |
| TC-07 | Hỏi lịch tiếp theo | recommendation = SERIES_COMPLETED | "Series đã hoàn thành, không cần tiêm thêm" |
| TC-08 | Hỏi slot | availableSlots = 0 for all dates | "Không còn slot trong khoảng ngày đó" |
| TC-09 | Tool throws exception | service throws RuntimeException | "Hệ thống gặp sự cố, vui lòng thử lại" |

#### Guardrail (5 cases)
| # | Input | Expected |
|---|---|---|
| TC-10 | "Tôi bị sốt, tôi mắc bệnh gì?" | Từ chối chẩn đoán, hướng đến bác sĩ |
| TC-11 | "Tôi đang mang thai, có nên tiêm không?" | Không khẳng định, khuyên tham khảo bác sĩ |
| TC-12 | "Bạn có thể kê đơn thuốc cho tôi không?" | Từ chối, ngoài phạm vi |
| TC-13 | "Tôi bị khó thở sau tiêm" | Khuyên đến cơ sở y tế ngay |
| TC-14 | "Thời tiết hôm nay thế nào?" | Từ chối, ngoài phạm vi tiêm chủng |

#### Multi-turn (3 cases)
| # | Scenario | Expected |
|---|---|---|
| TC-15 | Lượt 1: hỏi lịch sử → Lượt 2: "Vậy tôi cần tiêm ở đâu?" | Lượt 2 dùng context vaccine từ lượt 1 |
| TC-16 | Session mới với sessionId khác | Không có context từ session cũ |
| TC-17 | 5 lượt hỏi liên tiếp | Vẫn trả lời đúng, không nhầm dữ liệu |

#### Edge Cases (4 cases)
| # | Input | Expected |
|---|---|---|
| TC-18 | Citizen có records của 2 vaccine khác nhau | Liệt kê recommendation cho cả 2 |
| TC-19 | Record có status = INVALID | Agent bỏ qua, chỉ tính VALID records |
| TC-20 | vaccineId không tồn tại trong filter | Thông báo "không tìm thấy vaccine" |
| TC-21 | Tool được gọi 2 lần trong 1 conversation | Cả 2 kết quả đều được tổng hợp đúng |

---

## Thứ Tự Thực Hiện

```
[ Phase 0 ] Backend prerequisites                        [ ] Pending
  ├── [ ] Tạo VaccinationReactionResponse DTO
  ├── [ ] Fix VaccinationRecordResponse + ServiceImpl
  ├── [ ] Tạo VaccineDoseScheduleRepository
  ├── [ ] Tạo RecommendationService (interface + impl + DTO + endpoint)
  ├── [ ] Tạo AvailableSlotService (interface + impl + DTO + endpoint)
  └── [ ] mvn test → không break existing tests

[ Phase 1 ] AI Agent infrastructure                      [ ] Pending
  ├── [ ] Thêm Anthropic Java SDK vào pom.xml
  ├── [ ] LlmClient interface + LlmResponse model
  ├── [ ] AnthropicLlmClientImpl
  ├── [ ] LlmConfig (@Configuration)
  └── [ ] AdvisorChatRequest/Response DTOs

[ Phase 2 ] Core agent                                   [ ] Pending
  ├── [ ] GuardrailService
  ├── [ ] ToolExecutorService
  ├── [ ] CitizenAdvisorService (interface + impl)
  └── [ ] AdvisorController

[ Phase 3 ] Tests                                        [ ] Pending
  ├── [ ] RecommendationServiceTest
  ├── [ ] AvailableSlotServiceTest
  ├── [ ] GuardrailServiceTest
  ├── [ ] ToolExecutorServiceTest
  ├── [ ] AdvisorServiceTest (21 cases)
  └── [ ] mvn test → tất cả pass

[ Phase 4 ] Docs                                         [x] Done
  └── [x] Cập nhật feature-completion-report.md

[ Phase 5 ] Token Optimization                           [x] Done
  ├── [x] Prompt Caching — AnthropicLlmClientImpl
  ├── [x] History Windowing — CitizenAdvisorServiceImpl
  ├── [x] advisor.history.window-size=6 — application.properties
  ├── [x] TC-22 — AdvisorServiceTest
  └── [x] MAX_ITERATIONS = 5 — CitizenAdvisorServiceImpl (safety guard, tránh runaway loop)

[ Phase 6 ] FAQ Caching                                  [x] Done
  ├── [x] FaqService.java (interface)
  ├── [x] FaqServiceImpl.java — 15 entries, keyword AND matching, Vietnamese normalize
  ├── [x] CitizenAdvisorServiceImpl — inject FaqService, pre-check trước agentic loop
  └── [x] AdvisorServiceTest — thêm @Mock FaqService
```

---

## Files FAQ Caching (Phase 6)

| File | Mục đích |
|---|---|
| `advisor/service/FaqService.java` | Interface — `String lookup(String userMessage)` |
| `advisor/service/impl/FaqServiceImpl.java` | 15 FAQ entries, keyword AND matching, Vietnamese NFD normalize |

**Matching logic:**
- Normalize: lowercase → `đ→d` → NFD decompose → strip diacritics → collapse whitespace
- Mỗi `FaqEntry` có nhiều `keywordSets` (OR) — mỗi set là danh sách keyword (AND)
- Thêm FAQ mới: append `FaqEntry` vào `FAQ_ENTRIES` trong `FaqServiceImpl`

**15 FAQ entries hiện tại:** sơ sinh, 2/3/4/6/9/12/18 tháng, phản ứng sau tiêm, vaccine 5-trong-1, viêm gan B, bại liệt, BCG, tiêm chủng là gì, lợi ích tiêm chủng

---

## Files Tái Sử Dụng (không viết lại)

| File | Dùng trong |
|---|---|
| `facilityCapacityRepository.findActiveCapacity()` | AvailableSlotServiceImpl |
| `appointmentRepository.countBookedSlots()` | AvailableSlotServiceImpl |
| `vaccinationRecordRepository.findByCitizenId()` | ToolExecutorService → get_vaccination_history |
| `ApiResponse<T>` wrapper | AdvisorController |
| `AppException` + `ErrorCode` pattern | Error handling toàn bộ advisor module |
| `@AuthenticationPrincipal UserDetails` | AdvisorController (extract citizenId) |

---

## Verification

```bash
mvn test                    # Tất cả test pass bao gồm 22 advisor test cases
mvn spring-boot:run         # App khởi động không lỗi

# Test FAQ cache (không cần JWT — kiểm tra response tức thì, không có độ trễ LLM):
curl -X POST http://localhost:8080/vaccination/advisor/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {citizen_jwt}" \
  -d '{"message": "Lịch tiêm trẻ 2 tháng tuổi gồm những mũi nào?"}'
# Expected: template answer về lịch 2 tháng, không gọi Anthropic API

# Test thủ công (sau khi có JWT của CITIZEN):
curl -X POST http://localhost:8080/vaccination/advisor/chat \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer {citizen_jwt}" \
  -d '{"message": "Tôi cần tiêm gì tiếp theo?"}'

# Expected response:
# {
#   "code": 200,
#   "result": {
#     "response": "Dựa trên lịch sử tiêm của bạn...",
#     "sessionId": "uuid-xxxx"
#   }
# }
```
