# Vaccination System — Frontend (read this first)

React 19 + Vite + TypeScript + Tailwind 4 + react-router 7 + zustand + axios. Vietnamese UI/docs.
Backend is a separate repo: `D:\vaccination-management-system` (Spring Boot 4, Java 21, SQL Server).

## Where things are
- `docs/README.md` — index of all docs. **`docs/FE_BE_INTEGRATION.md` is the source of truth for FE↔BE status** (conflicts C0–C23, open questions U1–U6, decisions D1–D7, test log).
- `docs/FRONTEND_PROGRESS.md` — per-page progress + **milestone plan M1–M7 + "VIỆC CÒN LẠI"** (what is left and what is blocked).
- `docs/api-contract.md` — **partly wrong**: BE envelope is `{code,message,result}` (not `success/data/timestamp`); BE is the truth where they differ.
- `scripts/smoke.mjs` — API smoke test (`node scripts/smoke.mjs`), creates data; local DB only.
- `src/lib/api/client.ts` — axios; `baseURL` = `/api` (Vite proxy → `localhost:8080/vaccination`; Vercel rewrite in `vercel.json`, host placeholder `REPLACE-WITH-BE-HOST`).

## Run locally
```
cd D:\vaccination-management-system
docker compose up -d --build        # SQL Server + BE on :8080 (context /vaccination). Needs Docker Desktop + .env (see .env.example)
docker compose run --rm seed        # once, after BE has created tables
cd D:\vaccination-system-frontend && npm run dev   # :5173
```
Seed accounts (password `password`): ADMIN 0901000001 · STAFF 0902000001 · CITIZEN 0903000001.

## ▶ Current work (session 2026-11-12): public site — branch `homepage`
- Public pages without sign-in: `/` home, `/vaccines` catalogue, `/vaccines/:id` VNVC-style detail with price per facility, `/facilities`. Plan + research: `docs/PUBLIC_SITE_PLAN.md`.
- BE support on branch `feature/public-catalog` (pushed; on top of `fix/auditor-and-appointment-auth`): vaccine content fields, `GET /vaccines/{id}/availability`, `GET /facilities/{id}/vaccines`, fix C23 (batches were public). See `docs/FE_BE_INTEGRATION.md` C20–C23.
- Demo data: `D:\vaccination-management-system\seed-catalog-demo.sql` (local only, not in git — user's choice; medical text is unreviewed sample).
- **Next steps: `docs/FRONTEND_PROGRESS.md` → "SESSION SAU BẮT ĐẦU TỪ ĐÂY"** (`/facilities/:id`, admin content form, P4, BE test debt).

## State at end of session 2026-11-06 (second pass)
- FE: milestones M1–M6 done (error handling, client validation, graceful degrade, browser walkthrough fixes, accessibility/mobile, vitest). `npm run lint`, `npm test` (35), `npm run build` all pass. Walkthrough of 3 roles done with Playwright against the live local BE (scripts lived outside the repo). Deploy (M7) deliberately **deferred** by the user.
- Git: `main` pushed to https://github.com/thnhu/vaccination-management-frontend.git (still ask before each push).
- **Remaining work + pending decisions: `docs/FRONTEND_PROGRESS.md` → "VIỆC CÒN LẠI"** (start there).
- BE: fixes C9, C10, C3, C16, C17, C18 are **committed and pushed** on `fix/auditor-and-appointment-auth` (`d5d2dbb`). Do not commit/modify BE without asking.
- BE gaps still open: C4/C13 missing endpoints, C11 validation→500, C12 unknown path→500, **C14** JWT has no user id (FE calls `/citizens/me` after login), **C15** BE allows recording a vaccination with an EXPIRED batch (confirmed, safety issue — top BE priority).
- Local Docker BE may still be running with test data in its DB (see doc for cleanup).

## Working rules
- Check `docs/FE_BE_INTEGRATION.md` before changing API code; record any new FE↔BE mismatch there.
- Don't work around a BE bug in FE silently — comment at the call site and add a line to the doc.
- Don't commit/push or touch the BE repo without the user's say-so. Never put secrets in the repo (`.env` is gitignored; BE `application.properties` is gitignored).
- Reply to the user in Vietnamese.

## UI
- Mọi thay đổi UI phải tuân theo `DESIGN.md`. Chỉ sửa giao diện, không đổi logic. Kế hoạch: `docs/UI_REDESIGN.md`, audit: `docs/ui-audit/REPORT.md`. Branch `ui-redesign`.
- **Admin/Staff chỉ dùng desktop (≥1024px) → theo `DESIGN.md` §10; công dân mobile-first. Đang làm lại admin/staff (Pha 3b, `docs/UI_REDESIGN.md`).**
- Tiến độ redesign: login, register, Citizen Home xong (xem `docs/FRONTEND_PROGRESS.md` → "UI REDESIGN"); Citizen Vaccines đã được thay bằng `VaccineBrowser` (nhánh `homepage`); màn kế tiếp: Book. Icon: `lucide-react`. Dừng và chờ user xác nhận sau mỗi màn.
