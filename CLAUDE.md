# Vaccination System — Frontend (read this first)

React 19 + Vite + TypeScript + Tailwind 4 + react-router 7 + zustand + axios. Vietnamese UI/docs.
Backend is a separate repo: `D:\vaccination-management-system` (Spring Boot 4, Java 21, SQL Server).

## Where things are
- `docs/README.md` — index of all docs. **`docs/FE_BE_INTEGRATION.md` is the source of truth for FE↔BE status** (conflicts C0–C13, open questions U1–U6, decisions D1–D7, test log).
- `docs/FRONTEND_PROGRESS.md` — per-page progress + **milestone plan M1–M7** (session focus: finish FE; do in order M1→M7).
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

## State at end of session 2026-11-06
- FE: Phases 0–3 pages built; build passes; never viewed in a browser against the BE.
- BE (paused by user): fixed C9 (AuditorAware), C10 (cancel ownership + no-show role), C3 (history path now `/citizens/{id}/vaccination-records`) on branch `fix/auditor-and-appointment-auth` — **UNCOMMITTED** (also untracked: `Dockerfile`, `docker-compose.yml`, `.env.example`, `.dockerignore`). Do not commit BE without asking the user.
- BE still lacks: `/diseases`, `/manufacturers`, `/suppliers`, `POST /facilities`, `/vaccination-records/retrospective` (C4/C13); validation errors return 500/9999 (C11); unknown paths return 500 (C12).
- Git: FE remote `origin` = https://github.com/thnhu/vaccination-management-frontend.git, `main` pushed 2026-11-06 (still ask before each push). Deploy plan: Vercel for FE; BE+SQL host undecided (Azure SQL deferred; local Docker for now).

## Working rules
- Check `docs/FE_BE_INTEGRATION.md` before changing API code; record any new FE↔BE mismatch there.
- Don't work around a BE bug in FE silently — comment at the call site and add a line to the doc.
- Don't commit/push or touch the BE repo without the user's say-so. Never put secrets in the repo (`.env` is gitignored; BE `application.properties` is gitignored).
- Reply to the user in Vietnamese.
