# x7md Generator

Generator dokumentasi proyek AI-ready dengan pendekatan Spec-Driven Development.

## Quick Start

Panduan lengkap setup, database, verifikasi, dan troubleshooting: [docs/CARA_MENJALANKAN.md](docs/CARA_MENJALANKAN.md).

1. **Clone dan install dependencies**

   ```bash
   npm install
   ```

2. **Setup environment**

   ```bash
   cp .env.example .env
   # Edit .env dengan kredensial database dan LLM API key
   ```

3. **Setup database**

   ```bash
   npm run db:generate
   npm run db:push
   npm run db:seed
   ```

4. **Run development server**

   ```bash
   npm run dev
   ```

   Buka [http://localhost:3000](http://localhost:3000)

## Available Scripts

- `npm run dev` — development server dengan hot reload
- `npm run build` — production build
- `npm run start` — jalankan production build
- `npm run lint` — ESLint check
- `npm run format` — format kode dengan Prettier
- `npm run format:check` — cek format tanpa write
- `npm run db:generate` — generate Prisma client
- `npm run db:push` — push schema ke DB (dev)
- `npm run db:migrate` — buat dan jalankan migrasi
- `npm run db:seed` — seed data awal (admin + presets)

## Tech Stack

- **Framework:** Next.js 16 (App Router) + TypeScript
- **Database:** MySQL + Prisma ORM
- **UI:** Tailwind CSS + CSS Variables (light/dark)
- **Auth:** NextAuth.js
- **LLM:** OpenAI/Anthropic (configurable)
- **Markdown:** react-markdown + Mermaid
- **Export:** jszip

## Folder Structure

```
src/
├── app/
│   ├── (auth)/          # Login, register
│   ├── (dashboard)/     # User dashboard, projects, pipeline
│   ├── (admin)/         # Admin panel
│   └── api/             # API routes, SSE
├── components/
│   ├── ui/              # Reusable UI primitives
│   ├── editor/          # Markdown editor + preview
│   ├── pipeline/        # Pipeline stepper, gate actions
│   ├── project/         # Project cards, forms
│   └── admin/           # Admin tables, charts
├── lib/
│   ├── auth/            # NextAuth config, guards
│   ├── db/              # Prisma client, queries
│   ├── llm/             # LLM provider wrappers, context compression
│   ├── utils/           # Helpers, formatters
│   └── validations/     # Zod schemas
├── hooks/               # Custom React hooks
├── types/               # Shared TypeScript types
└── styles/              # Global CSS, design tokens
prisma/
├── schema.prisma        # Database schema
└── seed.ts              # Initial data
```

## Environment Variables

| Variable              | Deskripsi                        | Required |
| --------------------- | -------------------------------- | -------- |
| `DATABASE_URL`        | MySQL connection string          | ✓        |
| `NEXTAUTH_URL`        | Base URL aplikasi                | ✓        |
| `NEXTAUTH_SECRET`     | Secret untuk JWT (32+ chars)     | ✓        |
| `LLM_PROVIDER`        | `openai` atau `anthropic`        | ✓        |
| `LLM_MODEL`           | Nama model (e.g., `gpt-4o-mini`) | ✓        |
| `LLM_API_KEY`         | API key provider LLM             | ✓        |
| `SEED_ADMIN_EMAIL`    | Email admin saat seed            | ✓        |
| `SEED_ADMIN_PASSWORD` | Password admin saat seed         | ✓        |

## Deploy Notes

### Production Checklist

- [ ] Generate `NEXTAUTH_SECRET` dengan `openssl rand -base64 32`
- [ ] Set `NODE_ENV=production`
- [ ] `DATABASE_URL` mengarah ke production MySQL (SSL enabled)
- [ ] `LLM_API_KEY` valid dan tidak di-commit
- [ ] Run `npm run db:migrate` di production (bukan `db:push`)
- [ ] Verifikasi SSE tidak di-buffer oleh proxy/CDN
- [ ] HTTPS enforced, `NEXTAUTH_URL` sesuai domain production

### Docker (Optional)

```bash
docker build -t x7md-generator .
docker run -p 3000:3000 --env-file .env x7md-generator
```

## Contributing

1. Format kode: `npm run format`
2. Lint: `npm run lint`
3. Commit message: conventional commits (`feat:`, `fix:`, `refactor:`)

## License

ISC
