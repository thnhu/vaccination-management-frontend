# Frontend Completion Progress Tracker

Tracks remaining frontend work identified in the 2026-07-28 audit (see conversation / `advisor-agent-plan.md`, `api-contract.md`, `vx_persona_journey.md` etc. for source requirements). Check items off as they're completed. Update this file whenever a task starts or finishes.

Legend: `[ ]` not started · `[~]` in progress · `[x]` done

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

## Phase 3.5 — Integration with real BE (2026-11-06)
- [x] `client.ts`: baseURL `/api` (Vite proxy in dev, Vercel rewrite in prod); reads `res.data.result` (BE envelope is `{code,message,result}`, NOT `data`)
- [x] `BatchStatus` = `ACTIVE | DEPLETED | EXPIRED | RECALLED` (BE uses DEPLETED)
- [x] `npm run build` passes clean; `scripts/smoke.mjs` runs 46/54 against local Docker BE
- [ ] **Interceptor 401 must skip `/auth/login` and `/auth/register`** (wrong password currently reloads the page) — C5
- [ ] **Client-side validation** for dates / required fields: BE returns 500/9999 for DTO validation errors (C11)
- [ ] **Graceful degrade** for endpoints the BE lacks (C4/C13): `/diseases`, `/manufacturers`, `/suppliers`, `POST /facilities`, `POST /vaccination-records/retrospective` → VaccineCatalog/BatchIntake/facility-create must not break; BE returns 500 (not 404) for unknown paths so detect by failure, not status
- [ ] **Browser walkthrough of every page against the live local BE** — never done; only API-level checks exist
- [ ] Remove/hide `recordRetrospective` usage until BE implements it

## Phase 4 — Polish (not started)
- [ ] Accessibility pass (large text/contrast, keyboard focus) for elderly persona
- [ ] Confirm all high-consequence actions (cancel/invalidate/recall) have friction/confirmation — done for recall (typed confirmation) and cancel/invalidate (mandatory reason); revisit once real usage surfaces more high-risk actions
- [ ] Optional: add vitest + React Testing Library

## Verification done so far
- `npx tsc --noEmit` — passes clean
- `npm run build` — passes clean (fixed 2026-11-06: installed `@types/node`, `DEPLETED` enum)
- `npm run dev` — starts cleanly, serves at `localhost:5173`
- **Not yet done:** browser walkthrough of the screens. A live BE now exists (Docker, see `FE_BE_INTEGRATION.md`), so this is unblocked.

## Notes / decisions log
- 2026-07-28: Audit completed, plan drafted. No new form/validation/i18n/charting libraries added — stayed consistent with the existing raw-`useState` form pattern.
- 2026-07-28: Phases 0–3 implemented in one pass. Several genuine gaps in `api-contract.md` surfaced during implementation (no administrative-unit lookup endpoint, no citizen search endpoint, `AppointmentSummary` missing FK ids, no capacity-history list endpoint) — worked around pragmatically rather than inventing endpoints; each workaround is commented at its call site and listed above.
