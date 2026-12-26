# PROGRESS: x7md Generator

## Status Proyek

| Fase       | Deskripsi                   | Status             | Progres |
| ---------- | --------------------------- | ------------------ | ------- |
| **Fase 0** | Setup & Konfigurasi Dasar   | ✅ Selesai         | 100%    |
| **Fase 1** | Database & Seeder           | ✅ Selesai         | 100%    |
| **Fase 2** | Backend / API & Auth        | 🔄 Sedang Berjalan | 35%     |
| **Fase 3** | Frontend & UI               | ⬜ Belum Dimulai   | 0%      |
| **Fase 4** | Testing, Audit & Deployment | ⬜ Belum Dimulai   | 0%      |

> **Catatan:** `AGENT.md` belum tersedia. Buat terlebih dahulu agar Fase 2/3 memiliki panduan arsitektur LLM chain & context compression.

---

## Fase 0: Setup & Konfigurasi Dasar

- [x] **[T0.1]** Inisialisasi monorepo Next.js (App Router) + TypeScript strict mode
- [x] **[T0.2]** Konfigurasi `package.json` scripts: `dev`, `build`, `start`, `lint`, `format`, `db:generate`, `db:push`, `db:migrate`, `db:seed`, `test`, `test:e2e`
- [x] **[T0.3]** Setup ESLint (Next.js core-web-vitals, TypeScript), Prettier, Husky pre-commit (lint-staged)
- [x] **[T0.4]** Tailwind CSS + `tailwind.config.ts` mengikuti token di `DESIGN.md` (CSS variables untuk light/dark)
- [x] **[T0.5]** Struktur folder:
  ```
  src/
    app/
      (auth)/, (dashboard)/, (admin)/, api/
    components/
      ui/, editor/, pipeline/, project/, admin/
    lib/
      auth/, db/, llm/, utils/, validations/
    hooks/
    types/
    styles/
  prisma/
  public/
  ```
- [x] **[T0.6]** Environment files: `.env.example`, `.env.local` (DATABASE_URL, NEXTAUTH_SECRET, LLM_PROVIDER, LLM_MODEL, LLM_API_KEY)
- [x] **[T0.7]** Setup Prisma Client singleton di `lib/db/prisma.ts`
- [x] **[T0.8]** Setup path aliases (`@/`, `@/components`, `@/lib`, `@/hooks`) di `tsconfig.json`
- [x] **[T0.9]** Gitignore lengkap (node_modules, .next, .env*, *.log, coverage, .turbo, dist)
- [x] **[T0.10]** README.md dengan quick start, env setup, db commands, deploy notes

---

## Fase 1: Database & Seeder

- [x] **[T1.1]** Implementasikan `prisma/schema.prisma` persis sesuai `ERD.md` (9 model, enum, index, relasi, cascade)
- [x] **[T1.2]** `npx prisma generate` → verifikasi client terbuat tanpa error
- [x] **[T1.3]** `npx prisma migrate dev --name init_schema` → migrasi baseline
- [x] **[T1.4]** Buat `prisma/seed.ts`:
  - [x] Admin user default (email/password dari env)
  - [x] 3 preset tech stack: Next.js+Prisma+MySQL, Laravel+Blade/API, Flutter+REST API
  - [x] 1 `LlmConfig` aktif (provider/model dari env)
- [x] **[T1.5]** `npx prisma db seed` → verifikasi data masuk
- [x] **[T1.6]** Script `db:reset` (migrate reset + seed) untuk CI/local
- [x] **[T1.7]** Verifikasi soft delete query helper di `lib/db/queries/projects.ts` (`where: { deletedAt: null }`)

---

## Fase 2: Backend / API & Auth

### 2.1 Auth & RBAC

- [x] **[T2.1]** NextAuth.js (Credentials provider) + JWT strategy
- [x] **[T2.2]** `lib/auth/options.ts`: callbacks `jwt` (include role, id), `session` (attach user)
- [x] **[T2.3]** Middleware `middleware.ts`:
  - Protect `/dashboard/*` (auth required)
  - Protect `/admin/*` (role === ADMIN)
  - Redirect unauthenticated → `/login`
- [x] **[T2.4]** API `/api/auth/[...nextauth]` + halaman Login/Register (Server Actions)
- [x] **[T2.5]** Helper `getServerSession` wrapper dengan tipe `Session & { user: { id, role } }`
- [x] **[T2.6]** Ownership guard: `lib/auth/guards.ts` → `assertProjectOwnership(projectId, userId)`

### 2.2 Project CRUD

- [x] **[T2.7]** `POST /api/projects` — create project (brief + preset + clarifier) → `201`
- [x] **[T2.8]** `GET /api/projects` — list user projects (paginated, cursor, filter status)
- [x] **[T2.9]** `GET /api/projects/[id]` — detail project + documents + versions summary
- [x] **[T2.10]** `PATCH /api/projects/[id]` — update brief/clarifier/status
- [x] **[T2.11]** `DELETE /api/projects/[id]` — soft delete (set `deletedAt`)

### 2.3 Tech Stack Preset (Admin)

- [ ] **[T2.12]** `GET /api/admin/presets` — list all (include inactive)
- [ ] **[T2.13]** `POST /api/admin/presets` — create preset
- [ ] **[T2.14]** `PATCH /api/admin/presets/[id]` — update
- [ ] **[T2.15]** `DELETE /api/admin/presets/[id]` — delete (hard, only if no project refs)

### 2.4 LLM Config (Admin)

- [ ] **[T2.16]** `GET /api/admin/llm-configs` — list
- [ ] **[T2.17]** `POST /api/admin/llm-configs` — create (validate provider/model)
- [ ] **[T2.18]** `PATCH /api/admin/llm-configs/[id]` — update, toggle `isActive` (transaction: set all inactive, set one active)
- [ ] **[T2.19]** `DELETE /api/admin/llm-configs/[id]` — delete (only if no active run)

### 2.5 Pipeline Generation (Core)

- [ ] **[T2.20]** `POST /api/projects/[id]/generate` — start generation for next pending document
  - Validate gate: previous doc `status === 'APPROVED'`
  - Create `GenerationRun` (status `STREAMING`)
  - Build context: brief + preset + clarifier + approved summaries (context compression)
  - Return SSE stream via `ReadableStream`
- [ ] **[T2.21]** SSE handler di `app/api/projects/[id]/generate/stream/route.ts`:
  - Chunk markup stream dari LLM provider
  - On complete: create `DocumentVersion` (source `GENERATE`), update `Document.latestVersionNumber`, `status = 'DRAFT'`
  - Log `LlmUsageLog` (tokens, status)
- [ ] **[T2.22]** `POST /api/projects/[id]/documents/[docId]/approve` — approve current version
  - Transaction: set `Document.status = 'APPROVED'`, `approvedAt = now()`, create next document if not exist (`status = 'PENDING'`)
- [ ] **[T2.23]** `POST /api/projects/[id]/documents/[docId]/regenerate` — new version
  - Create new `DocumentVersion` (source `REGENERATE`), increment version, keep `status = 'DRAFT'`
- [ ] **[T2.24]** `PATCH /api/projects/[id]/documents/[docId]/content` — manual edit save
  - Create `DocumentVersion` (source `EDIT`, `createdById = userId`)
- [ ] **[T2.25]** `POST /api/projects/[id]/documents/[docId]/restore` — restore version
  - Create `DocumentVersion` (source `RESTORE`) from selected version content

### 2.6 Version History

- [ ] **[T2.26]** `GET /api/projects/[id]/documents/[docId]/versions` — list versions (number, source, createdAt, createdBy)
- [ ] **[T2.27]** `GET /api/projects/[id]/documents/[docId]/versions/[version]` — get version content + diff vs current

### 2.7 Export & Prompt

- [ ] **[T2.28]** `POST /api/projects/[id]/export` — build ZIP in memory (jszip), return `application/zip`
  - Include all approved/current document versions per type
  - Folder structure: root + `docs/`
- [ ] **[T2.29]** `GET /api/projects/[id]/initial-prompt` — return composed prompt string

### 2.8 Admin Usage Dashboard

- [ ] **[T2.30]** `GET /api/admin/usage` — aggregated stats (today/week/month tokens, top projects, top models)
- [ ] **[T2.31]** `GET /api/admin/usage/logs` — paginated `LlmUsageLog` with filters (user, project, stage, status, date range)

---

## Fase 3: Frontend & UI

### 3.1 Auth & Layout

- [ ] **[T3.1]** Login page (`/login`) — form credentials, error toast, redirect to `/dashboard`
- [ ] **[T3.2]** Register page (`/register`) — create first user as ADMIN, subsequent as USER
- [ ] **[T3.3]** App Shell (TopBar, Sidebar, Main) — responsive per `DESIGN.md`
- [ ] **[T3.4]** Project Switcher di TopBar (dropdown daftar proyek user, create new)

### 3.2 Dashboard Project List

- [ ] **[T3.5]** Grid `ProjectCard` — nama, status badge, updatedAt, action menu (Open, Delete)
- [ ] **[T3.6]** Empty state dengan CTA "Buat Proyek Baru" → modal create
- [ ] **[T3.7]** Create Project Modal — stepper: Nama → Preset → Brief → Clarifier → Submit

### 3.3 Brief & Clarifier Page (`/projects/[id]/brief`)

- [ ] **[T3.8]** SectionedForm dengan autosave (debounce 500ms) ke `/api/projects/[id]`
- [ ] **[T3.9]** Clarifier accordion — pertanyaan dinamis (bisa di-hardcode MVP), jawaban ke JSON
- [ ] **[T3.10]** Validasi client (zod) + server error mapping ke field
- [ ] **[T3.11]** Tombol "Mulai Generate" disabled sampai required valid → navigate ke `/projects/[id]/pipeline`

### 3.4 Pipeline View (`/projects/[id]/pipeline`)

- [ ] **[T3.12]** PipelineProgress horizontal stepper (PRD→ERD→DESIGN→AGENT→PROGRESS)
- [ ] **[T3.13]** DocumentEditor split view (Editor/Preview) — responsive tabs di mobile
- [ ] **[T3.14]** Editor toolbar (markdown shortcuts, mermaid insert snippet)
- [ ] **[T3.15]** LivePreview dengan `react-markdown` + `rehype-mermaid` + `remark-gfm`
- [ ] **[T3.16]** Streaming SSE hook (`useSSEGeneration`) — append chunk ke editor state, auto-scroll
- [ ] **[T3.17]** GateActions: Approve / Edit / Regenerate — loading state, disabled saat streaming
- [ ] **[T3.18]** ErrorBanner inline + retry button
- [ ] **[T3.19]** VersionHistory drawer/sidebar — list versions, diff preview, restore confirm modal

### 3.5 Project Detail / History

- [ ] **[T3.20]** Tabbed view: Overview / Documents / Runs / Usage
- [ ] **[T3.21]** Documents table per type — status, version, approvedAt, actions
- [ ] **[T3.22]** GenerationRuns table — stage, status, provider/model, duration, error

### 3.6 Export & Prompt

- [ ] **[T3.23]** ExportModal — checklist doc types, filename input, download ZIP
- [ ] **[T3.24]** CopyPromptButton — toast "Prompt disalin" + clipboard API fallback

### 3.7 Admin Panel

- [ ] **[T3.25]** `/admin/presets` — table CRUD inline, toggle active
- [ ] **[T3.26]** `/admin/llm-configs` — table CRUD, JSON params editor modal, toggle active (mutex)
- [ ] **[T3.27]** `/admin/usage` — stat cards + paginated logs table, filter bar, export CSV

### 3.8 Global UX Polish

- [ ] **[T3.28]** Toast system (success/warning/error/info) — top-right, auto-dismiss
- [ ] **[T3.29]** Loading skeletons untuk list/table (ProjectCard, DocumentEditor, Admin tables)
- [ ] **[T3.30]** Focus-visible ring, skip link, aria-live pada streaming & toast
- [ ] **[T3.31]** Dark mode toggle (persist di localStorage, sync class ke `html`)

---

## Fase 4: Testing, Audit & Deployment

### 4.1 Unit & Integration Tests

- [ ] **[T4.1]** Setup Vitest + React Testing Library + MSW handlers
- [ ] **[T4.2]** Test auth guards (ownership, role) — `lib/auth/guards.test.ts`
- [ ] **[T4.3]** Test project CRUD API — happy path + validation + 403/404
- [ ] **[T4.4]** Test pipeline gate logic — approve unlocks next, regenerate increments version
- [ ] **[T4.5]** Test context compression helper — brief + summaries → prompt size limit
- [ ] **[T4.6]** Test ZIP export — structure, content matches approved versions
- [ ] **[T4.7]** Test LLM usage log aggregation queries

### 4.2 E2E Tests (Playwright)

- [ ] **[T4.8]** Setup Playwright config (baseURL, projects: chromium, firefox, webkit)
- [ ] **[T4.9]** Flow: register → create project → fill brief → generate PRD → approve → generate ERD → approve → export ZIP
- [ ] **[T4.10]** Flow: regenerate ERD → verify version history → restore v1
- [ ] **[T4.11]** Flow: admin login → create preset → create LLM config → view usage dashboard
- [ ] **[T4.12]** Accessibility audit (axe-core) pada halaman utama

### 4.3 Code Quality & Security

- [ ] **[T4.13]** `npm run lint` zero error, `npm run format` clean
- [ ] **[T4.14]** `npx prisma validate` schema valid
- [ ] **[T4.15]** Dependency audit: `npm audit --audit-level=high` → fix/accept risk
- [ ] **[T4.16]** Secrets scan (truffleHog/git-secrets) — no API key di repo
- [ ] **[T4.17]** Rate limit middleware pada `/api/projects/[id]/generate` (per user/IP)

### 4.4 Build & Deploy Verification

- [ ] **[T4.18]** `npm run build` — success, no TypeScript error, no unoptimized images
- [ ] **[T4.19]** Dockerfile multi-stage (builder → runner) — verify image size < 500MB
- [ ] **[T4.20]** Docker Compose local stack (app, mysql) — `docker compose up -d` → app healthy
- [ ] **[T4.21]** Production env checklist:
  - [ ] `NEXTAUTH_SECRET` generated (32+ chars)
  - [ ] `DATABASE_URL` production MySQL (SSL)
  - [ ] `LLM_API_KEY` set, tidak di-commit
  - [ ] `NODE_ENV=production`
  - [ ] `NEXT_TELEMETRY_DISABLED=1`
- [ ] **[T4.22]** Deploy target (Vercel / Railway / VPS) — verify:
  - [ ] HTTPS enforced
  - [ ] Prisma migrate deploy runs on release
  - [ ] Health endpoint `/api/health` returns 200
  - [ ] SSE works through proxy (no buffering)
  - [ ] Static assets cached (Cache-Control)

### 4.5 Post-Deploy Smoke Test

- [ ] **[T4.23]** Login → create project → run full pipeline → export ZIP → verify ZIP extracts valid markdown
- [ ] **[T4.24]** Admin panel accessible, usage logs populated
- [ ] **[T4.25]** Error monitoring (Sentry/Logtail) connected, test error captured

---

## Dependensi Antar Fase

```mermaid
flowchart TD
    T0[Fase 0: Setup] --> T1[Fase 1: DB]
    T1 --> T2[Fase 2: Backend]
    T2 --> T3[Fase 3: Frontend]
    T1 -.-> T3
    T2 --> T4[Fase 4: Test/Deploy]
    T3 --> T4
```

> **Catatan:** Frontend (Fase 3) bisa dikerjakan paralel dengan Backend (Fase 2) setelah kontrak API (`lib/validations/` + OpenAPI/TypeScript types) disepakati. Gunakan MSW untuk mock backend saat develop UI.

---

## Definition of Done (Per Task)

- [ ] Kode ditulis, diformat (`npm run format`), lulus lint (`npm run lint`)
- [ ] Unit test coverage ≥ 80% pada logika bisnis (guards, pipeline, compression, export)
- [ ] E2E test lolos untuk alur yang disentuh
- [ ] Dokumentasi inline (JSDoc) pada fungsi publik `lib/**/*.ts`
- [ ] Tidak ada `any` TypeScript (kecuali boundary `json()` parsing)
- [ ] Commit message conventional (`feat:`, `fix:`, `refactor:`, `test:`, `chore:`)

---

## Milestone Target

| Milestone             | Tanggal Target | Kriteria                                                     |
| --------------------- | -------------- | ------------------------------------------------------------ |
| M1: Repo Ready        | Hari 1         | Fase 0 selesai, `npm run dev` jalan                          |
| M2: DB Ready          | Hari 2         | Fase 1 selesai, seed OK                                      |
| M3: API Core          | Hari 5         | Fase 2 selesai, pipeline generate + approve jalan            |
| M4: UI Complete       | Hari 9         | Fase 3 selesai, semua halaman responsif, aksesibel           |
| M5: Release Candidate | Hari 12        | Fase 4 selesai, build production OK, deploy staging verified |
| M6: Production        | Hari 14        | Smoke test production lolos, monitoring aktif                |

---

## Protokol Penyelesaian Tugas (Wajib Setiap Akhir Sesi)

- Setiap akhir sesi yang sudah lolos verifikasi `npm run lint`, `npx tsc --noEmit`, `npm run db:generate`, dan `npm run build`, WAJIB melakukan `git status` (pastikan `.env` tidak ikut), `git commit` dengan pesan konvensional, dan `git push origin main`.
