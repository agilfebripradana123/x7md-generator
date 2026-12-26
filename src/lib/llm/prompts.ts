import type { DocumentType } from '@prisma/client'
import type { ChatMessage } from '@/lib/llm/client'

export interface PipelineContextInput {
  projectName: string
  description: string
  problemStatement?: string | null
  targetUsers?: string | null
  coreFeatures?: string | null
  constraints?: string | null
  clarifierAnswers?: unknown
  techStackPreset?: { name: string; config: unknown } | null
  approvedSummaries: Array<{ type: DocumentType; summary: string }>
}

const STAGE_INSTRUCTIONS: Record<DocumentType, string> = {
  PRD: 'Buat dokumen PRD.md lengkap: Ringkasan Proyek, Tujuan, Role & RBAC, Fitur Utama + Acceptance Criteria, Non-Functional Requirements, dan Out of Scope.',
  ERD: 'Buat dokumen ERD.md lengkap: Diagram Mermaid erDiagram, daftar entitas/tabel, kolom, tipe data, primary/foreign key, relasi, dan indeks.',
  DESIGN:
    'Buat dokumen DESIGN.md lengkap: Prinsip Visual, Design Tokens (warna light/dark, tipografi, spacing), Komponen UI inti, dan Wireframe/Layout.',
  AGENT:
    'Buat dokumen AGENT.md lengkap: Panduan arsitektur untuk AI coding agent, struktur folder, konvensi kode, aturan validasi, dan protokol penyelesaian tugas.',
  PROGRESS:
    'Buat dokumen docs/PROGRESS.md lengkap: Checklist task bertahap (Fase 0-4) dengan ID [T0.1] dst., dependensi antar fase (Mermaid), dan Definition of Done.',
  API_SPEC:
    'Buat dokumen API_SPEC.md lengkap: Daftar endpoint REST/SSE, method, auth, request/response schema, dan error codes.',
  ARCHITECTURE:
    'Buat dokumen ARCHITECTURE.md lengkap: Diagram arsitektur sistem, alur data, security boundary, dan strategi deployment.',
}

export function buildCompressedSummary(content: string, maxChars = 1200): string {
  const cleaned = content.replace(/\r\n/g, '\n').trim()
  if (cleaned.length <= maxChars) return cleaned
  return `${cleaned.slice(0, maxChars)}\n\n[...ringkasan dipotong untuk efisiensi konteks]`
}

export function buildStageMessages(stage: DocumentType, ctx: PipelineContextInput): ChatMessage[] {
  const presetText = ctx.techStackPreset
    ? `${ctx.techStackPreset.name}: ${JSON.stringify(ctx.techStackPreset.config)}`
    : 'Belum dipilih'

  const clarifierText = ctx.clarifierAnswers ? JSON.stringify(ctx.clarifierAnswers) : 'Tidak ada'

  const upstreamText =
    ctx.approvedSummaries.length > 0
      ? ctx.approvedSummaries
          .map((item) => `### Ringkasan ${item.type}\n${item.summary}`)
          .join('\n\n')
      : 'Belum ada dokumen sebelumnya.'

  const systemPrompt = [
    'Kamu adalah Principal Software Architect yang menulis spesifikasi teknis Markdown siap pakai untuk AI coding agent (Spec-Driven Development).',
    'Gunakan bahasa Indonesia yang jelas, presisi, dan terstruktur.',
    'Jangan sertakan basa-basi pembuka atau penutup di luar isi dokumen Markdown.',
  ].join(' ')

  const userPrompt = [
    `## Target Dokumen: ${stage}`,
    STAGE_INSTRUCTIONS[stage],
    '',
    '## Brief Proyek',
    `- Nama: ${ctx.projectName}`,
    `- Deskripsi: ${ctx.description}`,
    ctx.problemStatement ? `- Masalah: ${ctx.problemStatement}` : '',
    ctx.targetUsers ? `- Target Pengguna: ${ctx.targetUsers}` : '',
    ctx.coreFeatures ? `- Fitur Inti: ${ctx.coreFeatures}` : '',
    ctx.constraints ? `- Batasan: ${ctx.constraints}` : '',
    `- Tech Stack Preset: ${presetText}`,
    `- Jawaban Clarifier: ${clarifierText}`,
    '',
    '## Konteks Dokumen Sebelumnya (Approved)',
    upstreamText,
  ]
    .filter(Boolean)
    .join('\n')

  return [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ]
}
