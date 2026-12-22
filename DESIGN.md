# DESIGN: x7md Generator

## Prinsip Visual & Karakter UI

**Sifat:** Teknis, fungsional, minim gangguan visual. UI mendukung alur _pipeline_ linier dengan _human-in-the-loop_ gate. Setiap layar fokus pada satu tugas utama (tulis brief, review dokumen, kelola proyek).

**Karakter:**

- **Presisi** — tipografi monospace untuk kode/token, serif/sans-serif modern untuk baca panjang.
- **Kepercayaan** — warna netral gelap + aksen biru teknologi; tidak menggunakan gradien dekoratif.
- **Kejelasan status** — indikator _state_ (pending/streaming/approved/error) konsisten di seluruh aplikasi.

---

## Design Tokens

### Palet Warna

| Token                  | Light     | Dark      | Penggunaan                        |
| ---------------------- | --------- | --------- | --------------------------------- |
| `color-bg-primary`     | `#ffffff` | `#0f1115` | Background halaman                |
| `color-bg-secondary`   | `#f8fafc` | `#161a22` | Card, sidebar, panel editor       |
| `color-bg-tertiary`    | `#f1f5f9` | `#1e2530` | Hover row, input background       |
| `color-border`         | `#e2e8f0` | `#2d3440` | Border default                    |
| `color-border-strong`  | `#cbd5e1` | `#3d4654` | Border fokus, divider tegas       |
| `color-text-primary`   | `#0f172a` | `#f1f5f9` | Judul, body utama                 |
| `color-text-secondary` | `#475569` | `#94a3b8` | Label, meta, placeholder          |
| `color-text-muted`     | `#94a3b8` | `#5e6b7e` | Disabled, hint                    |
| `color-brand`          | `#2563eb` | `#3b82f6` | Primary action, link, focus ring  |
| `color-brand-hover`    | `#1d4ed8` | `#60a5fa` | Hover primary                     |
| `color-brand-subtle`   | `#dbeafe` | `#1e3a5f` | Badge info, background notifikasi |
| `color-success`        | `#059669` | `#10b981` | Approve, success toast            |
| `color-success-subtle` | `#d1fae5` | `#064e3b` | Badge success                     |
| `color-warning`        | `#d97706` | `#f59e0b` | Regenerate, pending               |
| `color-warning-subtle` | `#fef3c7` | `#78350f` | Badge warning                     |
| `color-error`          | `#dc2626` | `#ef4444` | Gagal, delete, error toast        |
| `color-error-subtle`   | `#fee2e2` | `#7f1d1d` | Badge error                       |
| `color-code-bg`        | `#f8fafc` | `#0d1117` | Inline code, block code           |
| `color-mermaid-bg`     | `#ffffff` | `#161a22` | Background diagram Mermaid        |

**Aturan:** Semua warna memenuhi kontras WCAG AA (4.5:1 untuk teks normal, 3:1 untuk teks besar/UI component).

### Tipografi

| Token           | Nilai                                                    |
| --------------- | -------------------------------------------------------- |
| `font-sans`     | `'Inter', system-ui, -apple-system, sans-serif`          |
| `font-mono`     | `'JetBrains Mono', 'Fira Code', ui-monospace, monospace` |
| `text-xs`       | `0.75rem / 1rem` (12px/16px)                             |
| `text-sm`       | `0.875rem / 1.25rem` (14px/20px)                         |
| `text-base`     | `1rem / 1.5rem` (16px/24px)                              |
| `text-lg`       | `1.125rem / 1.75rem` (18px/28px)                         |
| `text-xl`       | `1.25rem / 1.75rem` (20px/28px)                          |
| `text-2xl`      | `1.5rem / 2rem` (24px/32px)                              |
| `text-3xl`      | `1.875rem / 2.25rem` (30px/36px)                         |
| `font-normal`   | `400`                                                    |
| `font-medium`   | `500`                                                    |
| `font-semibold` | `600`                                                    |
| `font-bold`     | `700`                                                    |

**Penerapan:**

- UI label, button, nav: `text-sm font-medium`
- Body panjang (Markdown preview): `text-base font-normal font-sans`
- Code inline, token, nama file: `text-sm font-mono`
- Judul halaman: `text-2xl font-semibold`
- Judul card/section: `text-lg font-semibold`

### Spacing Scale (berbasis 4px)

| Token      | Nilai            |
| ---------- | ---------------- |
| `space-1`  | `0.25rem` (4px)  |
| `space-2`  | `0.5rem` (8px)   |
| `space-3`  | `0.75rem` (12px) |
| `space-4`  | `1rem` (16px)    |
| `space-5`  | `1.25rem` (20px) |
| `space-6`  | `1.5rem` (24px)  |
| `space-8`  | `2rem` (32px)    |
| `space-10` | `2.5rem` (40px)  |
| `space-12` | `3rem` (48px)    |
| `space-16` | `4rem` (64px)    |

### Border Radius

| Token         | Nilai                                    |
| ------------- | ---------------------------------------- |
| `radius-none` | `0`                                      |
| `radius-sm`   | `0.25rem` (4px) — input, button, badge   |
| `radius-md`   | `0.375rem` (6px) — card, dropdown, modal |
| `radius-lg`   | `0.5rem` (8px) — container utama         |
| `radius-full` | `9999px` — pill, avatar                  |

### Shadow

| Token          | Nilai                                                                |
| -------------- | -------------------------------------------------------------------- |
| `shadow-sm`    | `0 1px 2px 0 rgb(0 0 0 / 0.05)`                                      |
| `shadow-md`    | `0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)`   |
| `shadow-lg`    | `0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)` |
| `shadow-focus` | `0 0 0 3px rgb(37 99 235 / 0.4)` — focus ring brand                  |

### Z-Index

| Layer              | Nilai |
| ------------------ | ----- |
| `z-dropdown`       | `100` |
| `z-sticky`         | `200` |
| `z-modal-backdrop` | `300` |
| `z-modal`          | `400` |
| `z-toast`          | `500` |
| `z-tooltip`        | `600` |

---

## Pola Layout Utama

### Breakpoint (Tailwind default)

| Nama  | Min-width |
| ----- | --------- |
| `sm`  | `640px`   |
| `md`  | `768px`   |
| `lg`  | `1024px`  |
| `xl`  | `1280px`  |
| `2xl` | `1536px`  |

### Struktur Halaman (App Shell)

```
+----------------------------------------------------------+
| Top Bar (h-14) — Logo, Project Switcher, User Menu       |
+----------+-----------------------------------------------+
| Sidebar  | Main Content (max-w-7xl mx-auto px-4 py-6)      |
| (w-64)   |                                                 |
| Collapse |  - Page Header                                  |
| on < lg  |  - Content Grid / Split View                    |
+----------+-----------------------------------------------+
```

- **Top Bar:** `bg-bg-secondary border-b border-border sticky top-0 z-sticky`
- **Sidebar:** `bg-bg-secondary border-r border-border hidden lg:block` — navigasi proyek, pipeline steps, history.
- **Main Container:** `max-w-7xl` (1280px) dengan `px-4 sm:px-6 lg:px-8`.

### Split View Editor (Pipeline Review)

```
Desktop (≥ lg):   [Editor 50%] | [Preview 50%]   (resizable via handle)
Tablet (md-lg):   Tab toggle Editor / Preview
Mobile (< md):    Stacked, Preview di bawah, full width
```

- Editor: `font-mono text-sm` dengan line numbers (opsional).
- Preview: `prose prose-sm dark:prose-invert max-w-none` + custom Mermaid styling.

---

## Daftar Halaman & Komponen Kunci

### 1. Landing / Dashboard Proyek

- **ProjectCard** — grid `sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4`.
- **EmptyState** — ilustrasi SVG minimal, CTA "Buat Proyek Baru".
- **CreateProjectModal** — form nama proyek, pilih preset tech stack.

### 2. Brief & Clarifier (Step 1)

- **SectionedForm** — fieldset per bagian (Deskripsi, Target, Fitur, Batasan).
- **TextareaAutosize** — `min-h-[120px]`, resize vertical.
- **PresetSelect** — combobox dengan deskripsi preset, badge "Direkomendasikan".
- **ClarifierAccordion** — daftar pertanyaan `details/summary`, jawaban tersimpan otomatis (debounce 500ms).
- **ActionBar** — "Simpan Draft" (secondary), "Mulai Generate" (primary, disabled hingga wajib terisi).

### 3. Pipeline View (Step 2–N)

- **PipelineProgress** — horizontal stepper: `PRD → ERD → DESIGN → AGENT → PROGRESS`. Status: `completed` (check), `current` (pulse ring), `pending` (muted).
- **DocumentEditor** — split view (lihat Pola Layout).
- **EditorToolbar** — format Markdown (bold, italic, code, heading, list, mermaid), `Undo/Redo`, `WordCount`.
- **LivePreview** — `react-markdown` + `rehype-mermaid` + `remark-gfm`. Mermaid container `overflow-x-auto`.
- **GateActions** — 3 tombol: **Approve** (primary, brand), **Edit** (secondary), **Regenerate** (outline warning). Disabled state saat streaming.
- **StreamingIndicator** — animated dots di tombol Generate, "Menerima chunk..." di status bar.
- **ErrorBanner** — inline di atas editor, `bg-error-subtle text-error border-error`, tombol "Coba Lagi".

### 4. Project Detail / History

- **VersionTimeline** — daftar versi per dokumen: versi #, sumber (Generate/Edit/Restore), waktu, diff toggle.
- **DiffViewer** — side-by-side atau unified diff (hanya text, tidak binary).
- **RestoreConfirmModal** — peringatan overwrite versi aktif.

### 5. Export & Prompt

- **ExportModal** — checklist file yang akan masuk ZIP, nama file zip, tombol "Unduh ZIP".
- **CopyPromptButton** — menyalin ke clipboard, toast "Prompt disalin".

### 6. Admin Panel

- **PresetTable** — kolom: Nama, Deskripsi, Aktif, Aksi (Edit/Hapus). Inline edit nama/deskripsi.
- **LlmConfigTable** — Provider, Model, Params (JSON editor modal), Aktif.
- **UsageDashboard** — cards total token hari ini / minggu ini / bulan ini, tabel 10 pemakaian teratas.

### 7. Global Components

| Komponen              | Variasi                                    | Catatan                                  |
| --------------------- | ------------------------------------------ | ---------------------------------------- |
| `Button`              | primary, secondary, outline, ghost, danger | `disabled:opacity-50 cursor-not-allowed` |
| `Input` / `Textarea`  | default, error, success                    | label di atas, helper text di bawah      |
| `Select` / `Combobox` | searchable, multi                          | Headless UI / Radix                      |
| `Modal`               | sm, md, lg, xl, full                       | Portal, trap focus, ESC close            |
| `Toast`               | success, warning, error, info              | Top-right, auto-dismiss 4s (error 8s)    |
| `Tooltip`             | default                                    | Delay 200ms show, 100ms hide             |
| `DropdownMenu`        | —                                          | Right-align, scrollable                  |
| `Tabs`                | default, underline                         | Keyboard navigation                      |
| `Badge`               | default, success, warning, error, info     | Pill `px-2 py-0.5 text-xs`               |
| `Skeleton`            | text, card, table                          | Pulse animation `animate-pulse`          |
| `Divider`             | horizontal, vertical                       | `border-border`                          |

---

## Aturan Aksesibilitas & Interaksi

### Kontras & Warna

- Semua teks memenuhi **WCAG AA 4.5:1** (normal) / **3:1** (large ≥ 18px / bold ≥ 14px).
- Status tidak hanya mengandalkan warna — selalu disertai ikon/label: ✓ Approve, ⚠ Regenerate, ✗ Error.

### Fokus & Navigasi Keyboard

- **Focus ring:** `outline-none ring-2 ring-brand ring-offset-2 ring-offset-bg-primary` (dark: `ring-offset-bg-primary`).
- Semua interactive element (`button`, `a`, `input`, `select`, `tab`, `menuitem`) memiliki focus visible.
- **Tab order** mengikuti visual order (kiri→kanan, atas→bawah).
- **Skip link** "Lewati ke konten utama" di top bar (hanya visible saat focus).

### Feedback Interaksi

| Aksi              | Feedback Visual                                                        |
| ----------------- | ---------------------------------------------------------------------- |
| Button click      | `active:scale-[0.98]` (kecuali disabled)                               |
| Button loading    | Spinner 16px, teks "Memproses...", `disabled`                          |
| Form submit error | Shake field (`animate-shake`), border error, toast error               |
| Toast appear      | Slide-in dari kanan `animate-slide-in-right`                           |
| Modal open        | Backdrop fade-in `animate-fade-in`, modal scale-in `animate-scale-in`  |
| SSE streaming     | Chunk append tanpa scroll jump (auto-scroll hanya jika user di bottom) |
| Drag resize split | Handle `cursor-col-resize`, preview width update real-time             |

### Motion & Reduce Motion

- Semua animasi `transition` ≤ 200ms.
- Respect `prefers-reduced-motion`: matikan pulse, spinner, slide, scale animasi; gunakan `transition-none`.

### Screen Reader

- `aria-live="polite"` pada streaming chunk container.
- `aria-live="assertive"` pada toast error.
- `aria-describedby` pada input error → helper text id.
- Heading hierarchy: `h1` (page title) → `h2` (section) → `h3` (subsection).

### Touch Target

- Minimum **44×44px** untuk button, link, control di mobile.
- Spacing antar target ≥ 8px.

### Form Validation

- Validasi client-side on blur + on submit.
- Server error ditampilkan inline di field terkait + toast ringkas.
- Required field: label suffix `*` + `aria-required="true"`.

---

## Tailwind Config Ringkas (Referensi Implementasi)

```js
// tailwind.config.ts
export default {
  darkMode: 'class',
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: 'var(--color-bg-primary)',
          secondary: 'var(--color-bg-secondary)',
          tertiary: 'var(--color-bg-tertiary)',
        },
        border: 'var(--color-border)',
        'border-strong': 'var(--color-border-strong)',
        text: {
          primary: 'var(--color-text-primary)',
          secondary: 'var(--color-text-secondary)',
          muted: 'var(--color-text-muted)',
        },
        brand: {
          DEFAULT: 'var(--color-brand)',
          hover: 'var(--color-brand-hover)',
          subtle: 'var(--color-brand-subtle)',
        },
        success: { DEFAULT: 'var(--color-success)', subtle: 'var(--color-success-subtle)' },
        warning: { DEFAULT: 'var(--color-warning)', subtle: 'var(--color-warning-subtle)' },
        error: { DEFAULT: 'var(--color-error)', subtle: 'var(--color-error-subtle)' },
        code: 'var(--color-code-bg)',
        mermaid: 'var(--color-mermaid-bg)',
      },
      fontFamily: {
        sans: ['var(--font-sans)'],
        mono: ['var(--font-mono)'],
      },
      spacing: {
        // space-1..16 sudah default, tambahkan jika butuh custom
      },
      borderRadius: {
        none: 'var(--radius-none)',
        sm: 'var(--radius-sm)',
        DEFAULT: 'var(--radius-md)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        full: 'var(--radius-full)',
      },
      boxShadow: {
        sm: 'var(--shadow-sm)',
        DEFAULT: 'var(--shadow-md)',
        md: 'var(--shadow-md)',
        lg: 'var(--shadow-lg)',
        focus: 'var(--shadow-focus)',
      },
      zIndex: {
        dropdown: 'var(--z-dropdown)',
        sticky: 'var(--z-sticky)',
        'modal-backdrop': 'var(--z-modal-backdrop)',
        modal: 'var(--z-modal)',
        toast: 'var(--z-toast)',
        tooltip: 'var(--z-tooltip)',
      },
      animation: {
        'fade-in': 'fadeIn 150ms ease-out',
        'scale-in': 'scaleIn 150ms ease-out',
        'slide-in-right': 'slideInRight 200ms ease-out',
        pulse: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        shake: 'shake 300ms ease-out',
      },
      keyframes: {
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        slideInRight: {
          '0%': { opacity: '0', transform: 'translateX(10px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        shake: {
          '0%,100%': { transform: 'translateX(0)' },
          '20%,60%': { transform: 'translateX(-4px)' },
          '40%,80%': { transform: 'translateX(4px)' },
        },
      },
    },
  },
  plugins: [],
}
```

**CSS Variables** (di `globals.css` / `:root` dan `.dark`) mengikat token di atas agar tema light/dark konsisten tanpa utility class ganda.
