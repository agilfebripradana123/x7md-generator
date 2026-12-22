# PRD: x7md Generator

## Ringkasan Proyek & Tujuan

**x7md Generator** adalah aplikasi web untuk menghasilkan paket dokumentasi proyek yang siap digunakan AI coding agent, dengan pendekatan _Spec-Driven Development_. Aplikasi menerima brief proyek, lalu menghasilkan dokumen teknis yang saling terhubung melalui pipeline LLM berurutan.

Masalah yang diselesaikan: spesifikasi proyek sering tersebar, tidak konsisten, atau tidak lengkap. Kondisi ini dapat membuat AI coding agent salah menafsirkan kebutuhan, merancang struktur database yang keliru, atau menghasilkan implementasi yang tidak konsisten antarfile.

Pipeline MVP menghasilkan:

1. `PRD.md`
2. `ERD.md`
3. `DESIGN.md`
4. `AGENT.md`
5. `docs/PROGRESS.md`
6. File pendukung `API_SPEC.md` dan `ARCHITECTURE.md` sesuai kebutuhan proyek

**Tujuan MVP:**

- Menghasilkan paket spesifikasi dari satu brief proyek dan clarifier singkat.
- Menjaga konsistensi antar tahap dengan _context compression_.
- Memberi pengguna kendali untuk meninjau, mengedit, menyetujui, atau membuat ulang dokumen di setiap tahap.
- Menyediakan preview Markdown dan diagram Mermaid.
- Mengekspor dokumen proyek ke `.zip` dan menyalin _initial prompt_ untuk AI coding agent.

**Tech stack:** Next.js (App Router), TypeScript, Tailwind CSS, Prisma ORM, MySQL, SSE, `react-markdown`, Mermaid, dan `jszip`.

## Role & Matriks Hak Akses (RBAC)

| Fitur / Aksi                                             | Developer / Software Engineer | Admin |
| -------------------------------------------------------- | ----------------------------: | ----: |
| Membuat dan mengelola proyek sendiri                     |                            Ya |    Ya |
| Mengisi brief dan clarifier proyek                       |                            Ya |    Ya |
| Memilih preset tech stack                                |                            Ya |    Ya |
| Menjalankan pipeline dan menerima streaming hasil        |                            Ya |    Ya |
| Mengedit, menyetujui, dan membuat ulang dokumen          |                            Ya |    Ya |
| Melihat preview Markdown dan Mermaid                     |                            Ya |    Ya |
| Melihat dan memulihkan versi dokumen pada proyek sendiri |                            Ya |    Ya |
| Mengekspor proyek ke `.zip`                              |                            Ya |    Ya |
| Menyalin initial prompt                                  |                            Ya |    Ya |
| Mengelola preset tech stack                              |                         Tidak |    Ya |
| Mengelola konfigurasi model/provider LLM                 |                         Tidak |    Ya |
| Melihat penggunaan API dan token                         |                         Tidak |    Ya |

Akses ke proyek dibatasi berdasarkan kepemilikan. Admin dapat mengelola konfigurasi sistem dan memantau penggunaan.

## Fitur Utama (MVP)

### 1. Form brief proyek dan clarifier

Pengguna mengisi nama proyek, deskripsi dan masalah, target pengguna dan role, fitur inti, tech stack, serta batasan. Clarifier mengumpulkan informasi tambahan yang diperlukan untuk memperjelas scope sebelum generate dimulai.

**Acceptance Criteria:**

- Sistem menolak penyimpanan atau eksekusi jika field wajib kosong.
- Validasi diterapkan di client dan server.
- Brief, pilihan preset, dan jawaban clarifier tersimpan pada proyek.
- Jawaban clarifier tersedia sebagai konteks untuk generate `PRD.md`.

### 2. Preset tech stack

Pengguna dapat memilih preset, misalnya Next.js + Prisma + MySQL, Laravel + Blade/API, atau Flutter + REST API.

**Acceptance Criteria:**

- Memilih preset mengisi tech stack proyek.
- Tech stack yang tersimpan digunakan sebagai konteks pipeline.
- Admin dapat membuat, mengubah, dan menghapus preset.
- User tidak dapat mengakses aksi pengelolaan preset.

### 3. Pipeline LLM berurutan dengan SSE

Sistem menghasilkan dokumen secara berurutan: `PRD.md` → `ERD.md` → `DESIGN.md` → `AGENT.md` → `docs/PROGRESS.md`. File pendukung `API_SPEC.md` dan `ARCHITECTURE.md` dibuat sesuai kebutuhan proyek. Sistem merangkum konteks tahap sebelumnya sebelum meneruskannya ke tahap berikutnya.

**Acceptance Criteria:**

- Tahap berikutnya tidak dapat dijalankan sebelum dokumen tahap aktif disetujui.
- Teks hasil generate tampil bertahap melalui SSE tanpa reload halaman.
- Kegagalan atau timeout ditampilkan sebagai status yang dapat dipahami pengguna.
- Pengguna dapat mencoba ulang tahap yang gagal tanpa menghapus dokumen tahap sebelumnya.
- API key LLM tidak dikirim ke browser atau dimasukkan ke bundle client.
- Konteks yang diteruskan mencakup brief proyek dan ringkasan dokumen sebelumnya yang relevan.

### 4. Human-in-the-loop

Pada setiap tahap, pengguna dapat menyetujui, mengedit manual, atau membuat ulang dokumen.

**Acceptance Criteria:**

- Aksi **Approve** menetapkan dokumen aktif sebagai versi yang disetujui dan membuka tahap berikutnya.
- Aksi **Edit Manual** memungkinkan pengguna menyimpan perubahan sebelum menyetujui dokumen.
- Aksi **Regenerate** menghasilkan versi baru untuk tahap aktif tanpa mengubah dokumen tahap sebelumnya.
- Perubahan yang disimpan menjadi sumber konteks untuk tahap berikutnya.

### 5. Editor Markdown dan live preview

Pengguna dapat mengedit dokumen Markdown dan melihat preview, termasuk diagram Mermaid.

**Acceptance Criteria:**

- Preview diperbarui setelah isi editor berubah.
- Blok kode Mermaid yang valid dirender sebagai diagram.
- Mermaid yang tidak valid menampilkan pesan kesalahan tanpa merusak halaman.
- Konten Markdown tidak boleh mengeksekusi skrip HTML arbitrer.

### 6. Manajemen proyek dan riwayat versi

Pengguna dapat membuat, membuka, dan menghapus proyek miliknya serta melihat versi dokumen.

**Acceptance Criteria:**

- Proyek dan dokumen tersimpan di MySQL menggunakan Prisma.
- Generate, regenerate, dan edit manual membuat versi dokumen yang dapat dibedakan.
- Setiap versi mencatat nomor versi dan waktu perubahan.
- Pengguna dapat melihat dan memulihkan versi sebelumnya pada proyek miliknya.
- Pengguna tidak dapat membaca atau mengubah proyek milik pengguna lain.

### 7. Ekspor ZIP dan initial prompt

Pengguna dapat mengunduh struktur dokumen proyek dan menyalin prompt untuk memulai pekerjaan AI coding agent.

**Acceptance Criteria:**

- ZIP memuat dokumen proyek sesuai struktur folder, termasuk `docs/PROGRESS.md`.
- Isi ZIP sesuai versi aktif setiap dokumen pada saat ekspor.
- Tombol **Copy Initial Prompt** menyalin prompt ke clipboard.
- UI memberi konfirmasi setelah prompt berhasil disalin.

### 8. Pengelolaan sistem oleh Admin

Admin dapat mengelola preset tech stack, konfigurasi provider/model LLM, dan melihat penggunaan API/token.

**Acceptance Criteria:**

- Endpoint pengelolaan sistem hanya dapat diakses Admin.
- Request dari User ke endpoint Admin ditolak dengan HTTP `403`.
- Penggunaan token dicatat untuk setiap pemanggilan LLM, termasuk proyek, tahap, model, status, dan waktu.
- Dashboard Admin menampilkan data penggunaan yang tersimpan.

## Alur Bisnis Utama (User Flow)

```mermaid
flowchart TD
    A[User membuka aplikasi] --> B[Buat atau pilih proyek]
    B --> C[Isi brief dan pilih preset tech stack]
    C --> D[Jawab clarifier]
    D --> E[Generate PRD.md melalui SSE]
    E --> F[Review editor dan preview]
    F --> G{Pilih aksi}
    G -->|Edit| F
    G -->|Regenerate| E
    G -->|Approve| H{Masih ada tahap berikutnya?}
    H -->|Ya| I[Ringkas konteks proyek dan dokumen sebelumnya]
    I --> J[Generate dokumen tahap berikutnya melalui SSE]
    J --> F
    H -->|Tidak| K[Export dokumen ke ZIP]
    K --> L[Copy Initial Prompt]
```

## Non-Functional Requirements

### Keamanan

- API key LLM disimpan di environment variable server dan hanya digunakan oleh kode sisi server.
- Setiap operasi proyek memeriksa autentikasi dan kepemilikan proyek.
- Operasi Admin memeriksa role pada server; menyembunyikan kontrol UI saja tidak cukup.
- Output Markdown dan diagram dirender dengan mitigasi terhadap konten berbahaya.

### Performa dan ketahanan

- UI menampilkan chunk SSE saat diterima, bukan menunggu seluruh dokumen selesai.
- Kegagalan pemanggilan LLM tidak menghapus dokumen atau versi yang sudah tersimpan.
- _Context compression_ membatasi konteks yang diteruskan ke model tanpa membuang brief, stack, keputusan, dan batasan proyek yang relevan.

### Responsivitas dan aksesibilitas

- Antarmuka mendukung desktop dan tablet.
- Editor dan preview tetap dapat digunakan pada layar sempit melalui tata letak adaptif.
- Status generate, error, dan keberhasilan aksi ditampilkan secara jelas.

### Audit dan pemantauan

- Catat pemanggilan LLM dengan user, proyek, tahap, provider/model, token input/output bila tersedia, status, dan timestamp.
- Catatan penggunaan hanya dapat dilihat Admin.
- Jangan mencatat API key atau secret ke log.

## Out of Scope

- Push atau sinkronisasi otomatis ke GitHub maupun GitLab.
- Kolaborasi real-time multi-user, termasuk concurrent editing.
- Eksekusi kode hasil generate atau sandbox aplikasi.
- Billing, pembayaran, dan manajemen kuota token pengguna.
