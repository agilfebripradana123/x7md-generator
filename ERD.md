# ERD: x7md Generator

## Diagram ERD

```mermaid
erDiagram
    USER ||--o{ PROJECT : "memiliki"
    USER ||--o{ LLM_USAGE_LOG : "menghasilkan"
    USER ||--o{ TECH_STACK_PRESET : "membuat"
    TECH_STACK_PRESET ||--o{ PROJECT : "dipakai"
    PROJECT ||--o{ DOCUMENT : "berisi"
    PROJECT ||--o{ GENERATION_RUN : "menjalankan"
    DOCUMENT ||--o{ DOCUMENT_VERSION : "memiliki versi"
    DOCUMENT ||--o{ GENERATION_RUN : "digenerate"
    GENERATION_RUN ||--o{ LLM_USAGE_LOG : "mencatat"
    LLM_CONFIG ||--o{ GENERATION_RUN : "digunakan"

    USER {
        char id PK
        varchar name
        varchar email UK
        varchar password_hash
        enum role
        datetime created_at
        datetime updated_at
    }
    TECH_STACK_PRESET {
        char id PK
        varchar name UK
        text description
        json config
        boolean is_active
        char created_by_id FK
        datetime created_at
        datetime updated_at
    }
    PROJECT {
        char id PK
        char user_id FK
        char tech_stack_preset_id FK
        varchar name
        text description
        text problem_statement
        text target_users
        text core_features
        text constraints
        json clarifier_answers
        enum status
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }
    DOCUMENT {
        char id PK
        char project_id FK
        enum type
        enum status
        int latest_version_number
        int sort_order
        datetime approved_at
        datetime created_at
        datetime updated_at
    }
    DOCUMENT_VERSION {
        char id PK
        char document_id FK
        int version_number
        longtext content
        longtext summary
        enum source
        char created_by_id FK
        datetime created_at
        datetime updated_at
    }
    GENERATION_RUN {
        char id PK
        char project_id FK
        char document_id FK
        char llm_config_id FK
        enum stage
        enum status
        varchar provider
        varchar model
        text error_message
        datetime started_at
        datetime finished_at
        datetime created_at
        datetime updated_at
    }
    LLM_CONFIG {
        char id PK
        varchar name UK
        varchar provider
        varchar model
        json params
        boolean is_active
        datetime created_at
        datetime updated_at
    }
    LLM_USAGE_LOG {
        char id PK
        char user_id FK
        char project_id FK
        char generation_run_id FK
        enum stage
        varchar provider
        varchar model
        int prompt_tokens
        int completion_tokens
        int total_tokens
        enum status
        datetime created_at
        datetime updated_at
    }
```

## Daftar Tabel & Kolom

### `User`

| Nama Kolom      | Tipe Data              | Constraint / Index                                  | Keterangan                    |
| --------------- | ---------------------- | --------------------------------------------------- | ----------------------------- |
| `id`            | `CHAR(36)`             | PK                                                  | UUID                          |
| `name`          | `VARCHAR(120)`         | NOT NULL                                            | Nama tampilan                 |
| `email`         | `VARCHAR(191)`         | NOT NULL, UNIQUE (`uq_user_email`)                  | Login identifier              |
| `password_hash` | `VARCHAR(255)`         | NOT NULL                                            | Hash password (bcrypt/argon2) |
| `role`          | `ENUM('USER','ADMIN')` | NOT NULL, DEFAULT `'USER'`, INDEX (`idx_user_role`) | Otorisasi RBAC                |
| `created_at`    | `DATETIME(3)`          | NOT NULL                                            | —                             |
| `updated_at`    | `DATETIME(3)`          | NOT NULL                                            | —                             |

### `TechStackPreset`

| Nama Kolom      | Tipe Data      | Constraint / Index                                    | Keterangan                                  |
| --------------- | -------------- | ----------------------------------------------------- | ------------------------------------------- |
| `id`            | `CHAR(36)`     | PK                                                    | UUID                                        |
| `name`          | `VARCHAR(120)` | NOT NULL, UNIQUE (`uq_preset_name`)                   | Contoh: `Next.js + Prisma + MySQL`          |
| `description`   | `TEXT`         | NULL                                                  | Ringkasan preset                            |
| `config`        | `JSON`         | NOT NULL                                              | Daftar teknologi, versi, catatan arsitektur |
| `is_active`     | `BOOLEAN`      | NOT NULL, DEFAULT `TRUE`, INDEX (`idx_preset_active`) | Soft-disable preset tanpa hapus riwayat     |
| `created_by_id` | `CHAR(36)`     | NULL, FK → `User.id` `ON DELETE SET NULL`             | Admin pembuat                               |
| `created_at`    | `DATETIME(3)`  | NOT NULL                                              | —                                           |
| `updated_at`    | `DATETIME(3)`  | NOT NULL                                              | —                                           |

### `Project`

| Nama Kolom             | Tipe Data                                                                    | Constraint / Index                                                               | Keterangan                       |
| ---------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | -------------------------------- |
| `id`                   | `CHAR(36)`                                                                   | PK                                                                               | UUID                             |
| `user_id`              | `CHAR(36)`                                                                   | NOT NULL, FK → `User.id` `ON DELETE CASCADE`, INDEX (`idx_project_user_updated`) | Pemilik proyek                   |
| `tech_stack_preset_id` | `CHAR(36)`                                                                   | NULL, FK → `TechStackPreset.id` `ON DELETE SET NULL`                             | Preset yang dipilih              |
| `name`                 | `VARCHAR(160)`                                                               | NOT NULL                                                                         | Nama proyek                      |
| `description`          | `TEXT`                                                                       | NOT NULL                                                                         | Deskripsi & masalah              |
| `problem_statement`    | `TEXT`                                                                       | NULL                                                                             | Detail masalah                   |
| `target_users`         | `TEXT`                                                                       | NULL                                                                             | Target pengguna & role           |
| `core_features`        | `TEXT`                                                                       | NULL                                                                             | Fitur inti                       |
| `constraints`          | `TEXT`                                                                       | NULL                                                                             | Batasan khusus                   |
| `clarifier_answers`    | `JSON`                                                                       | NULL                                                                             | Jawaban clarifier pengunci scope |
| `status`               | `ENUM('DRAFT','CLARIFYING','GENERATING','REVIEWING','COMPLETED','ARCHIVED')` | NOT NULL, DEFAULT `'DRAFT'`, INDEX (`idx_project_status`)                        | Status pipeline                  |
| `created_at`           | `DATETIME(3)`                                                                | NOT NULL                                                                         | —                                |
| `updated_at`           | `DATETIME(3)`                                                                | NOT NULL                                                                         | —                                |
| `deleted_at`           | `DATETIME(3)`                                                                | NULL, INDEX (`idx_project_deleted`)                                              | Soft delete                      |

### `Document`

| Nama Kolom              | Tipe Data                                                                 | Constraint / Index                              | Keterangan             |
| ----------------------- | ------------------------------------------------------------------------- | ----------------------------------------------- | ---------------------- |
| `id`                    | `CHAR(36)`                                                                | PK                                              | UUID                   |
| `project_id`            | `CHAR(36)`                                                                | NOT NULL, FK → `Project.id` `ON DELETE CASCADE` | Pemilik dokumen        |
| `type`                  | `ENUM('PRD','ERD','DESIGN','AGENT','PROGRESS','API_SPEC','ARCHITECTURE')` | NOT NULL                                        | Jenis dokumen          |
| `status`                | `ENUM('PENDING','DRAFT','APPROVED')`                                      | NOT NULL, DEFAULT `'PENDING'`                   | Gate human-in-the-loop |
| `latest_version_number` | `INT`                                                                     | NOT NULL, DEFAULT `0`                           | Pointer versi aktif    |
| `sort_order`            | `INT`                                                                     | NOT NULL, DEFAULT `0`                           | Urutan pipeline        |
| `approved_at`           | `DATETIME(3)`                                                             | NULL                                            | Waktu approve terakhir |
| `created_at`            | `DATETIME(3)`                                                             | NOT NULL                                        | —                      |
| `updated_at`            | `DATETIME(3)`                                                             | NOT NULL                                        | —                      |

Constraint: UNIQUE (`project_id`, `type`) `uq_document_project_type`.

### `DocumentVersion`

| Nama Kolom       | Tipe Data                                        | Constraint / Index                               | Keterangan                                   |
| ---------------- | ------------------------------------------------ | ------------------------------------------------ | -------------------------------------------- |
| `id`             | `CHAR(36)`                                       | PK                                               | UUID                                         |
| `document_id`    | `CHAR(36)`                                       | NOT NULL, FK → `Document.id` `ON DELETE CASCADE` | Dokumen induk                                |
| `version_number` | `INT`                                            | NOT NULL                                         | Mulai dari 1                                 |
| `content`        | `LONGTEXT`                                       | NOT NULL                                         | Isi Markdown                                 |
| `summary`        | `LONGTEXT`                                       | NULL                                             | Ringkasan terkompresi untuk tahap berikutnya |
| `source`         | `ENUM('GENERATE','REGENERATE','EDIT','RESTORE')` | NOT NULL                                         | Asal versi                                   |
| `created_by_id`  | `CHAR(36)`                                       | NULL, FK → `User.id` `ON DELETE SET NULL`        | Null bila dibuat pipeline                    |
| `created_at`     | `DATETIME(3)`                                    | NOT NULL                                         | —                                            |
| `updated_at`     | `DATETIME(3)`                                    | NOT NULL                                         | —                                            |

Constraint: UNIQUE (`document_id`, `version_number`) `uq_version_document_number`.

### `GenerationRun`

| Nama Kolom      | Tipe Data                                                                 | Constraint / Index                               | Keterangan                 |
| --------------- | ------------------------------------------------------------------------- | ------------------------------------------------ | -------------------------- |
| `id`            | `CHAR(36)`                                                                | PK                                               | UUID                       |
| `project_id`    | `CHAR(36)`                                                                | NOT NULL, FK → `Project.id` `ON DELETE CASCADE`  | Proyek terkait             |
| `document_id`   | `CHAR(36)`                                                                | NOT NULL, FK → `Document.id` `ON DELETE CASCADE` | Tahap yang dijalankan      |
| `llm_config_id` | `CHAR(36)`                                                                | NULL, FK → `LlmConfig.id` `ON DELETE SET NULL`   | Konfigurasi model saat run |
| `stage`         | `ENUM('PRD','ERD','DESIGN','AGENT','PROGRESS','API_SPEC','ARCHITECTURE')` | NOT NULL                                         | Snapshot tahap             |
| `status`        | `ENUM('PENDING','STREAMING','COMPLETED','FAILED','CANCELLED')`            | NOT NULL, DEFAULT `'PENDING'`                    | Status eksekusi            |
| `provider`      | `VARCHAR(60)`                                                             | NOT NULL                                         | Snapshot provider          |
| `model`         | `VARCHAR(120)`                                                            | NOT NULL                                         | Snapshot model             |
| `error_message` | `TEXT`                                                                    | NULL                                             | Pesan error untuk retry    |
| `started_at`    | `DATETIME(3)`                                                             | NULL                                             | —                          |
| `finished_at`   | `DATETIME(3)`                                                             | NULL                                             | —                          |
| `created_at`    | `DATETIME(3)`                                                             | NOT NULL                                         | —                          |
| `updated_at`    | `DATETIME(3)`                                                             | NOT NULL                                         | —                          |

### `LlmConfig`

| Nama Kolom   | Tipe Data      | Constraint / Index                                        | Keterangan                    |
| ------------ | -------------- | --------------------------------------------------------- | ----------------------------- |
| `id`         | `CHAR(36)`     | PK                                                        | UUID                          |
| `name`       | `VARCHAR(120)` | NOT NULL, UNIQUE (`uq_llm_config_name`)                   | Label konfigurasi             |
| `provider`   | `VARCHAR(60)`  | NOT NULL                                                  | Contoh: `openai`, `anthropic` |
| `model`      | `VARCHAR(120)` | NOT NULL                                                  | Nama model                    |
| `params`     | `JSON`         | NULL                                                      | Temperature, max tokens, dll. |
| `is_active`  | `BOOLEAN`      | NOT NULL, DEFAULT `TRUE`, INDEX (`idx_llm_config_active`) | Model aktif dipakai pipeline  |
| `created_at` | `DATETIME(3)`  | NOT NULL                                                  | —                             |
| `updated_at` | `DATETIME(3)`  | NOT NULL                                                  | —                             |

API key tidak disimpan di tabel ini; hanya di `.env` server.

### `LlmUsageLog`

| Nama Kolom          | Tipe Data                                                                 | Constraint / Index                                 | Keterangan                        |
| ------------------- | ------------------------------------------------------------------------- | -------------------------------------------------- | --------------------------------- |
| `id`                | `CHAR(36)`                                                                | PK                                                 | UUID                              |
| `user_id`           | `CHAR(36)`                                                                | NOT NULL, FK → `User.id` `ON DELETE CASCADE`       | Pemilik pemakaian                 |
| `project_id`        | `CHAR(36)`                                                                | NULL, FK → `Project.id` `ON DELETE SET NULL`       | Null bila proyek dihapus permanen |
| `generation_run_id` | `CHAR(36)`                                                                | NULL, FK → `GenerationRun.id` `ON DELETE SET NULL` | Run terkait                       |
| `stage`             | `ENUM('PRD','ERD','DESIGN','AGENT','PROGRESS','API_SPEC','ARCHITECTURE')` | NOT NULL                                           | Tahap                             |
| `provider`          | `VARCHAR(60)`                                                             | NOT NULL                                           | —                                 |
| `model`             | `VARCHAR(120)`                                                            | NOT NULL                                           | —                                 |
| `prompt_tokens`     | `INT`                                                                     | NOT NULL, DEFAULT `0`                              | —                                 |
| `completion_tokens` | `INT`                                                                     | NOT NULL, DEFAULT `0`                              | —                                 |
| `total_tokens`      | `INT`                                                                     | NOT NULL, DEFAULT `0`                              | —                                 |
| `status`            | `ENUM('SUCCESS','FAILED')`                                                | NOT NULL, INDEX (`idx_usage_status`)               | —                                 |
| `created_at`        | `DATETIME(3)`                                                             | NOT NULL, INDEX (`idx_usage_created`)              | Dasar laporan Admin               |
| `updated_at`        | `DATETIME(3)`                                                             | NOT NULL                                           | —                                 |

## Strategi Indeks & Relasi

**Foreign key & aturan cascade**

| Relasi                                                | On Delete  | Alasan                                        |
| ----------------------------------------------------- | ---------- | --------------------------------------------- |
| `Project.user_id` → `User.id`                         | `CASCADE`  | Proyek tidak bermakna tanpa pemilik           |
| `Project.tech_stack_preset_id` → `TechStackPreset.id` | `SET NULL` | Preset bisa dihapus, brief tetap valid        |
| `Document.project_id` → `Project.id`                  | `CASCADE`  | Dokumen milik proyek                          |
| `DocumentVersion.document_id` → `Document.id`         | `CASCADE`  | Versi milik dokumen                           |
| `DocumentVersion.created_by_id` → `User.id`           | `SET NULL` | Jejak versi tetap utuh                        |
| `GenerationRun.project_id` / `document_id`            | `CASCADE`  | Log run tidak berguna tanpa konteks           |
| `GenerationRun.llm_config_id` → `LlmConfig.id`        | `SET NULL` | Snapshot provider/model sudah disimpan di run |
| `LlmUsageLog.project_id` → `Project.id`               | `SET NULL` | Statistik pemakaian dipertahankan             |
| `LlmUsageLog.generation_run_id` → `GenerationRun.id`  | `SET NULL` | Idem                                          |
| `LlmUsageLog.user_id` → `User.id`                     | `CASCADE`  | Data pribadi ikut terhapus                    |

**Indeks komposit & performa**

- `idx_project_user_updated` (`user_id`, `updated_at DESC`) — daftar proyek per user.
- `idx_document_project_sort` (`project_id`, `sort_order`) — render urutan pipeline.
- `idx_version_document_number` UNIQUE (`document_id`, `version_number`) — riwayat versi deterministik.
- `idx_run_project_status` (`project_id`, `status`) — cek gate & run aktif.
- `idx_usage_user_created` (`user_id`, `created_at DESC`) dan `idx_usage_created` (`created_at DESC`) — laporan Admin.

**Unique constraint**

- `uq_user_email`, `uq_preset_name`, `uq_llm_config_name`.
- `uq_document_project_type` menjamin satu dokumen per jenis per proyek.
- Satu `LlmConfig` aktif ditegakkan di level aplikasi (transaksi set-nonaktif lalu aktifkan) karena MySQL tidak mendukung partial unique index.

**Soft delete**

- `Project.deleted_at` untuk pemulihan proyek; seluruh query proyek wajib filter `deleted_at IS NULL`.
- `TechStackPreset.is_active` sebagai soft-disable (preset tetap dirujuk proyek lama).
- Versi dokumen tidak pernah dihapus saat regenerate — hanya ditambah (`version_number` monoton).

**Integritas alur**

- `Document.status = 'APPROVED'` pada tahap `N` menjadi syarat mutlak pembuatan `GenerationRun` tahap `N+1`.
- `Document.latest_version_number` diperbarui dalam transaksi yang sama dengan insert `DocumentVersion` untuk mencegah race.
- `DocumentVersion.summary` menyimpan konteks terkompresi; tahap berikutnya membaca `summary` versi terakhir yang `APPROVED`, bukan `content` penuh.

## Contoh Skema Siap Pakai (Prisma)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

enum Role {
  USER
  ADMIN
}

enum ProjectStatus {
  DRAFT
  CLARIFYING
  GENERATING
  REVIEWING
  COMPLETED
  ARCHIVED
}

enum DocumentType {
  PRD
  ERD
  DESIGN
  AGENT
  PROGRESS
  API_SPEC
  ARCHITECTURE
}

enum DocumentStatus {
  PENDING
  DRAFT
  APPROVED
}

enum VersionSource {
  GENERATE
  REGENERATE
  EDIT
  RESTORE
}

enum RunStatus {
  PENDING
  STREAMING
  COMPLETED
  FAILED
  CANCELLED
}

enum UsageStatus {
  SUCCESS
  FAILED
}

model User {
  id               String            @id @default(uuid()) @db.Char(36)
  name             String            @db.VarChar(120)
  email            String            @unique @db.VarChar(191)
  passwordHash     String            @map("password_hash") @db.VarChar(255)
  role             Role              @default(USER)
  createdAt        DateTime          @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt        DateTime          @updatedAt @map("updated_at") @db.DateTime(3)
  projects         Project[]
  presets          TechStackPreset[]
  documentVersions DocumentVersion[]
  usageLogs        LlmUsageLog[]

  @@index([role], map: "idx_user_role")
  @@map("users")
}

model TechStackPreset {
  id          String    @id @default(uuid()) @db.Char(36)
  name        String    @unique @db.VarChar(120)
  description String?   @db.Text
  config      Json
  isActive    Boolean   @default(true) @map("is_active")
  createdById String?   @map("created_by_id") @db.Char(36)
  createdAt   DateTime  @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt   DateTime  @updatedAt @map("updated_at") @db.DateTime(3)

  createdBy User?    @relation(fields: [createdById], references: [id], onDelete: SetNull)
  projects  Project[]

  @@index([isActive], map: "idx_preset_active")
  @@map("tech_stack_presets")
}

model Project {
  id               String        @id @default(uuid()) @db.Char(36)
  userId           String        @map("user_id") @db.Char(36)
  techStackPresetId String?      @map("tech_stack_preset_id") @db.Char(36)
  name             String        @db.VarChar(160)
  description      String        @db.Text
  problemStatement String?       @map("problem_statement") @db.Text
  targetUsers      String?       @map("target_users") @db.Text
  coreFeatures     String?       @map("core_features") @db.Text
  constraints      String?       @db.Text
  clarifierAnswers Json?         @map("clarifier_answers")
  status           ProjectStatus @default(DRAFT)
  createdAt        DateTime      @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt        DateTime      @updatedAt @map("updated_at") @db.DateTime(3)
  deletedAt        DateTime?     @map("deleted_at") @db.DateTime(3)

  user           User             @relation(fields: [userId], references: [id], onDelete: Cascade)
  techStackPreset TechStackPreset? @relation(fields: [techStackPresetId], references: [id], onDelete: SetNull)
  documents      Document[]
  generationRuns GenerationRun[]
  usageLogs      LlmUsageLog[]

  @@index([userId, updatedAt(sort: Desc)], map: "idx_project_user_updated")
  @@index([status], map: "idx_project_status")
  @@index([deletedAt], map: "idx_project_deleted")
  @@map("projects")
}

model Document {
  id                  String         @id @default(uuid()) @db.Char(36)
  projectId           String         @map("project_id") @db.Char(36)
  type                DocumentType
  status              DocumentStatus @default(PENDING)
  latestVersionNumber Int            @default(0) @map("latest_version_number")
  sortOrder           Int            @default(0) @map("sort_order")
  approvedAt          DateTime?      @map("approved_at") @db.DateTime(3)
  createdAt           DateTime       @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt           DateTime       @updatedAt @map("updated_at") @db.DateTime(3)

  project        Project         @relation(fields: [projectId], references: [id], onDelete: Cascade)
  versions       DocumentVersion[]
  generationRuns GenerationRun[]

  @@unique([projectId, type], map: "uq_document_project_type")
  @@index([projectId, sortOrder], map: "idx_document_project_sort")
  @@map("documents")
}

model DocumentVersion {
  id            String        @id @default(uuid()) @db.Char(36)
  documentId    String        @map("document_id") @db.Char(36)
  versionNumber Int           @map("version_number")
  content       String        @db.LongText
  summary       String?       @db.LongText
  source        VersionSource
  createdById   String?       @map("created_by_id") @db.Char(36)
  createdAt     DateTime      @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt     DateTime      @updatedAt @map("updated_at") @db.DateTime(3)

  document  Document @relation(fields: [documentId], references: [id], onDelete: Cascade)
  createdBy User?    @relation(fields: [createdById], references: [id], onDelete: SetNull)

  @@unique([documentId, versionNumber], map: "uq_version_document_number")
  @@map("document_versions")
}

model GenerationRun {
  id           String     @id @default(uuid()) @db.Char(36)
  projectId    String     @map("project_id") @db.Char(36)
  documentId   String     @map("document_id") @db.Char(36)
  llmConfigId  String?    @map("llm_config_id") @db.Char(36)
  stage        DocumentType
  status       RunStatus  @default(PENDING)
  provider     String     @db.VarChar(60)
  model        String     @db.VarChar(120)
  errorMessage String?    @map("error_message") @db.Text
  startedAt    DateTime?  @map("started_at") @db.DateTime(3)
  finishedAt   DateTime?  @map("finished_at") @db.DateTime(3)
  createdAt    DateTime   @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt    DateTime   @updatedAt @map("updated_at") @db.DateTime(3)

  project    Project       @relation(fields: [projectId], references: [id], onDelete: Cascade)
  document   Document      @relation(fields: [documentId], references: [id], onDelete: Cascade)
  llmConfig  LlmConfig?    @relation(fields: [llmConfigId], references: [id], onDelete: SetNull)
  usageLogs  LlmUsageLog[]

  @@index([projectId, status], map: "idx_run_project_status")
  @@map("generation_runs")
}

model LlmConfig {
  id        String   @id @default(uuid()) @db.Char(36)
  name      String   @unique @db.VarChar(120)
  provider  String   @db.VarChar(60)
  model     String   @db.VarChar(120)
  params    Json?
  isActive  Boolean  @default(true) @map("is_active")
  createdAt DateTime @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt DateTime @updatedAt @map("updated_at") @db.DateTime(3)

  generationRuns GenerationRun[]

  @@index([isActive], map: "idx_llm_config_active")
  @@map("llm_configs")
}

model LlmUsageLog {
  id               String      @id @default(uuid()) @db.Char(36)
  userId           String      @map("user_id") @db.Char(36)
  projectId        String?     @map("project_id") @db.Char(36)
  generationRunId  String?     @map("generation_run_id") @db.Char(36)
  stage            DocumentType
  provider         String      @db.VarChar(60)
  model            String      @db.VarChar(120)
  promptTokens     Int         @default(0) @map("prompt_tokens")
  completionTokens Int         @default(0) @map("completion_tokens")
  totalTokens      Int         @default(0) @map("total_tokens")
  status           UsageStatus
  createdAt        DateTime    @default(now()) @map("created_at") @db.DateTime(3)
  updatedAt        DateTime    @updatedAt @map("updated_at") @db.DateTime(3)

  user          User           @relation(fields: [userId], references: [id], onDelete: Cascade)
  project       Project?       @relation(fields: [projectId], references: [id], onDelete: SetNull)
  generationRun GenerationRun? @relation(fields: [generationRunId], references: [id], onDelete: SetNull)

  @@index([userId, createdAt(sort: Desc)], map: "idx_usage_user_created")
  @@index([createdAt(sort: Desc)], map: "idx_usage_created")
  @@index([status], map: "idx_usage_status")
  @@map("llm_usage_logs")
}
```

Catatan implementasi: `LlmConfig` tidak menyimpan API key — kredensial dibaca dari `.env` server. Gate approve/regenerate wajib berjalan dalam transaksi agar `latest_version_number`, `status`, dan `approved_at` konsisten.
