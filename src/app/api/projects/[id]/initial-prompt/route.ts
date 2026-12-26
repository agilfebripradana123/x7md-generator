import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { assertProjectOwnership, requireSession } from '@/lib/auth/guards'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function GET(_req: Request, context: RouteContext) {
  const { session, response } = await requireSession()
  if (response) return response

  const { id: projectId } = await context.params
  const ownership = await assertProjectOwnership(projectId, session.user.id)
  if (ownership.response) return ownership.response

  const project = await prisma.project.findFirst({
    where: { id: projectId, deletedAt: null },
    select: {
      id: true,
      name: true,
      techStackPreset: { select: { name: true } },
    },
  })

  if (!project) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: 'Project not found' } },
      { status: 404 },
    )
  }

  const prompt = [
    `Kamu akan mengerjakan proyek "${project.name}"${project.techStackPreset ? ` (${project.techStackPreset.name})` : ''}.`,
    'Baca seluruh dokumentasi proyek secara berurutan:',
    '1. PRD.md',
    '2. ERD.md',
    '3. DESIGN.md',
    '4. AGENT.md',
    '5. docs/PROGRESS.md',
    '',
    'Kerjakan task demi task sesuai urutan di docs/PROGRESS.md, patuhi konvensi di AGENT.md, dan pastikan lint, typecheck, serta build lolos sebelum commit.',
  ].join('\n')

  return NextResponse.json({ success: true, data: { prompt } })
}
