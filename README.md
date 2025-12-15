# Nexus (Tauri v2 + React + SQLite)

Desktop app that delivers the Execution Engine (Todo → Start → Done → Lock) and Process Engine (steps, artifacts, compliance, gates) with offline-first SQLite.

## Stack
- Tauri v2 (Rust backend) with `tauri-plugin-sql` (SQLite) and custom commands for evidence/PDF.
- React + TypeScript + Vite, React Router, Zustand.
- SQLite migrations in `src/db/migrations`.

## Run locally
1) Install Rust toolchain and Node 18+.  
2) Install JS deps:
```bash
npm install
```
3) Dev (Tauri window + Vite dev server):
```bash
npm run tauri:dev
```
4) Build desktop bundle:
```bash
npm run tauri:build
```

## Project layout
- `src/` – React app (`core` domain/services, `modules` screens, `db` migrations).
- `src/tauri/` – Tauri backend (Rust) + `tauri.conf.json`.
- `src/db/migrations` – SQL migrations + seed data.

## Seed data
- Default project `Default Project` with process template (IDEA → IMPROVE), soft LOCK gate.
- Users: Demo PM and Demo Dev. Sample work item + today task.

## Key flows
- **Today**: create todo (optionally create Work Item), START (single active per project), DONE (requires summary), LOCK (gate check). Evidence auto-capture placeholder with pause/resume if allowed.
- **Task Report**: time, summary, blockers, evidence list, compliance badge, add link/note/file evidence.
- **Daily Report**: aggregates done/locked tasks; export Markdown/PDF to app data dir.
- **Process Board**: columns per step with compliance badge.
- **Work Item Detail**: step change, artifacts (required per step), execution history, compliance.
- **Settings**: edit gate policy, evidence policy, required artifacts per step.

## Notes
- Evidence screenshots are privacy-safe placeholders generated locally; paths stored under app data `evidence/{projectId}/{date}/{taskInstanceId}`.
- PDF export uses a lightweight Rust generator; content is derived from Markdown summary.
