import { NextResponse } from 'next/server'
import JSZip from 'jszip'
import type { DocumentType } from '@prisma/client'
import { prisma } from '@/lib/db/prisma'
import { assertProjectOwnership, requireSession } from '@/lib/auth/guards'

type RouteContext = {
  params: Promise<{ id: string }>
}

const DOC_FILE_PATH: Record<DocumentType, string> = {
  PRD: 'PRD.md',
  ERD: 'ERD.md',
  DESIGN: 'DESIGN.md',
  AGENT: 'AGENT.md',
  PROGRESS: 'docs/PROGRESS.md',
  API_SPEC: 'docs/API_SPEC.md',
  ARCHITECTURE: 'docs/ARCHITECTURE.md',
}

function toSafeSlug(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return slug || 'x7md-project'
}

export async function POST(_req: Request, context: RouteContext) {
  const { session, response } = await requireSession()
  if (response) return response

  const { id: projectId } = await context.params
  const ownership = await assertProjectOwnership(projectId, session.user.id)
  if (ownership.response) return ownership.response

  const project = await prisma.project.findFirst({
    where: { id: projectId, deletedAt: null },
    include: {
      documents: {
        orderBy: { sortOrder: 'asc' },
        include: {
          versions: {
            orderBy: { versionNumber: 'desc' },
            take: 1,
          },
        },
      },
    },
  })

  if (!project) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: 'Project not found' } },
      { status: 404 },
    )
  }

  const slug = toSafeSlug(project.name)
  const zip = new JSZip()
  const rootFolder = zip.folder(slug)

  if (rootFolder) {
    for (const doc of project.documents) {
      const latest = doc.versions[0]
      if (!latest?.content) continue
      rootFolder.file(DOC_FILE_PATH[doc.type], latest.content)
    }

    const initialPrompt = [
      `Baca seluruh dokumentasi proyek "${project.name}" secara berurutan:`,
      '1. PRD.md',
      '2. ERD.md',
      '3. DESIGN.md',
      '4. AGENT.md',
      '5. docs/PROGRESS.md',
      '',
      'Mulai implementasi dari task pertama yang belum selesai di docs/PROGRESS.md, patuhi aturan di AGENT.md, dan verifikasi build/lint/typecheck sebelum menyelesaikan sesi.',
    ].join('\n')

    rootFolder.file('INITIAL_PROMPT.md', initialPrompt)
  }

  const buffer = await zip.generateAsync({ type: 'uint8array' })
  const body = Buffer.from(buffer)

  return new Response(body, {
    status: 200,
    headers: {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${slug}.zip"`,
      'Cache-Control': 'no-store',
    },
  })
}
