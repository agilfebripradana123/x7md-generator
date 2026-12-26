# Cara Menjalankan Proyek x7md Generator

Panduan praktis menjalankan aplikasi x7md Generator dari setup awal sampai development/production.

---

## 1. Prasyarat Sistem

| Komponen    | Versi Minimum | Verifikasi        |
| ----------- | ------------- | ----------------- |
| **Node.js** | v18.17.0+     | `node -v`         |
| **npm**     | v9.0.0+       | `npm -v`          |
| **MySQL**   | v8.0+         | `mysql --version` |
| **Git**     | v2.0+         | `git --version`   |

**Catatan penting:**

- **Hindari nama folder dengan huruf kapital** saat clone/inisialisasi proyek. npm tidak menerima package name dengan huruf besar. Gunakan `x7md-generator` (lowercase + hyphen).
- Pastikan MySQL server berjalan di port default `3306` atau sesuaikan `DATABASE_URL` di `.env`.

---

## 2. Instalasi Awal & Penyiapan Environment

### Clone & Install Dependencies

```bash
# Clone repository
git clone <repository-url> x7md-generator
cd x7md-generator

# Install dependencies
npm install
```

### Setup Environment Variables

**Bash/Linux/macOS:**

```bash
cp .env.example .env
```

**PowerShell/Windows:**

```powershell
Copy-Item .env.example .env
```

**Edit `.env`** dengan editor favorit dan isi variabel berikut:

| Variabel              | Deskripsi                                       | Contoh                                                | Required |
| --------------------- | ----------------------------------------------- | ----------------------------------------------------- | -------- |
| `DATABASE_URL`        | MySQL connection string                         | `mysql://root:password@localhost:3306/x7md_generator` | ✓        |
| `NEXTAUTH_URL`        | Base URL aplikasi                               | `http://localhost:3000`                               | ✓        |
| `NEXTAUTH_SECRET`     | Secret JWT (32+ chars)                          | Generate: `openssl rand -base64 32`                   | ✓        |
| `LLM_PROVIDER`        | Provider LLM                                    | `openai` atau `anthropic`                             | ✓        |
| `LLM_MODEL`           | Nama model                                      | `gpt-4o-mini` / `claude-3-5-sonnet`                   | ✓        |
| `LLM_BASE_URL`        | Endpoint OpenAI-compatible (mis. 9router lokal) | `http://127.0.0.1:20128/v1`                           | Opsional |
| `LLM_API_KEY`         | API key provider LLM                            | `sk-...` / `sk-ant-...`                               | ✓        |
| `SEED_ADMIN_NAME`     | Nama admin saat seed                            | `Admin`                                               | ✓        |
| `SEED_ADMIN_EMAIL`    | Email admin saat seed                           | `admin@x7md.local`                                    | ✓        |
| `SEED_ADMIN_PASSWORD` | Password admin saat seed                        | `changeme123`                                         | ✓        |

**⚠️ Keamanan:**

- Jangan commit file `.env` ke repository.
- Di production, generate `NEXTAUTH_SECRET` unik: `openssl rand -base64 32`.
- `LLM_API_KEY` hanya disimpan di environment server, tidak masuk database.

---

## 3. Database & Prisma

### Generate Prisma Client

```bash
npm run db:generate
```

Verifikasi: Prisma Client terbuat di `node_modules/@prisma/client`.

### Migrasi Database (Development)

```bash
# Pastikan MySQL berjalan dan DATABASE_URL valid
npm run db:migrate
# Input nama migrasi saat diminta, misal: init_x7md_schema
```

### Migrasi Database (Production)

```bash
npx prisma migrate deploy
```

### Seed Data Awal

```bash
npm run db:seed
```

Seed bersifat **idempotent** (aman dijalankan berulang kali). Data yang di-seed:

- 1 akun Admin (dari env `SEED_ADMIN_*`)
- 3 preset tech stack (Next.js+Prisma+MySQL, Laravel+Blade/API, Flutter+REST API)
- 1 konfigurasi LLM aktif (dari env `LLM_PROVIDER` & `LLM_MODEL`)

### Prisma Studio (Opsional)

```bash
npx prisma studio
```

Buka [http://localhost:5555](http://localhost:5555) untuk melihat data database via GUI.

### Reset Database (Dev Only)

```bash
npx prisma migrate reset
# Otomatis menjalankan seed setelah reset
```

---

## 4. Menjalankan Aplikasi

### Mode Development

```bash
npm run dev
```

Aplikasi berjalan di [http://localhost:3000](http://localhost:3000) dengan hot reload aktif.

### Mode Production (Lokal)

```bash
# Build production bundle
npm run build

# Jalankan production server
npm run start
```

Aplikasi berjalan di [http://localhost:3000](http://localhost:3000) tanpa hot reload.

---

## 5. Verifikasi Kualitas Kode

### Lint Check

```bash
npm run lint
```

### Type Check

```bash
npx tsc --noEmit
```

### Format Check

```bash
npm run format:check
```

### Format Write

```bash
npm run format
```

### Full Verification Pipeline

```bash
npm run lint && npx tsc --noEmit && npm run db:generate && npm run build
```

---

## 6. Troubleshooting

### ❌ Error: `Error: P1001: Can't reach database server`

**Penyebab:** MySQL tidak berjalan atau `DATABASE_URL` salah.

**Solusi:**

```bash
# Windows (XAMPP)
# Buka XAMPP Control Panel, start MySQL

# Linux/macOS (MySQL service)
sudo systemctl start mysql

# Verifikasi koneksi
mysql -u root -p
```

Pastikan `DATABASE_URL` di `.env` cocok dengan kredensial MySQL lokal.

---

### ❌ Error: `Error: listen EADDRINUSE: address already in use :::3000`

**Penyebab:** Port 3000 sudah terpakai aplikasi lain.

**Solusi:**

```bash
# Ganti port sementara
PORT=3001 npm run dev

# Atau matikan aplikasi lain di port 3000
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Linux/macOS
lsof -ti:3000 | xargs kill
```

---

### ❌ Error: `PrismaClient is unable to run in this browser environment`

**Penyebab:** Prisma Client belum di-generate atau import salah di client component.

**Solusi:**

```bash
npm run db:generate
```

Pastikan `prisma.ts` hanya di-import di Server Component atau API Route, **tidak** di Client Component.

---

### ❌ Error: `LLM_API_KEY is not defined`

**Penyebab:** Environment variable `LLM_API_KEY` belum diisi di `.env`.

**Solusi:**

1. Edit `.env`, tambahkan API key valid dari OpenAI/Anthropic.
2. Restart dev server (`Ctrl+C` lalu `npm run dev` lagi).

---

### ❌ Error: `npx prisma migrate dev` gagal dengan conflict

**Penyebab:** Schema Prisma tidak sinkron dengan database.

**Solusi (Dev Only):**

```bash
npx prisma migrate reset
# PERINGATAN: Menghapus semua data, lalu migrasi ulang + seed
```

---

## 7. Perintah Referensi

| Perintah                   | Fungsi                                 |
| -------------------------- | -------------------------------------- |
| `npm run dev`              | Development server                     |
| `npm run build`            | Production build                       |
| `npm run start`            | Jalankan production build              |
| `npm run lint`             | ESLint check                           |
| `npm run format`           | Format kode (Prettier)                 |
| `npm run db:generate`      | Generate Prisma Client                 |
| `npm run db:push`          | Push schema ke DB (dev, tanpa migrasi) |
| `npm run db:migrate`       | Buat & jalankan migrasi (dev)          |
| `npm run db:seed`          | Seed data awal                         |
| `npx prisma studio`        | GUI database                           |
| `npx prisma migrate reset` | Reset DB + seed (dev only)             |
| `npx tsc --noEmit`         | Type check tanpa emit                  |

---

## 8. Struktur Environment Files

```
.env.example    # Template env (commit ke repo)
.env            # Environment lokal (tidak commit)
.env.local      # Alias untuk .env (Next.js convention)
.env.production # Environment production (tidak commit)
```

Next.js otomatis membaca `.env.local` jika `.env` tidak ada.

---

## 9. Next Steps

Setelah aplikasi berjalan:

1. Login dengan kredensial admin dari `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.
2. Buat proyek baru via dashboard.
3. Isi brief proyek dan jalankan pipeline generate.
4. Review dokumentasi lengkap di `README.md` dan `docs/PROGRESS.md`.

---

**Butuh bantuan?** Buka issue di repository atau hubungi maintainer proyek.
