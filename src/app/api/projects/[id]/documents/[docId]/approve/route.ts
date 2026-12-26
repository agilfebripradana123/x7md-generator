import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { assertProjectOwnership, requireSession } from '@/lib/auth/guards'
import { getNextStage } from '@/lib/db/queries/pipeline'

type RouteContext = {
  params: Promise<{ id: string; docId: string }>
}

export async function POST(_req: Request, context: RouteContext) {
  const { session, response } = await requireSession()
  if (response) return response

  const { id: projectId, docId } = await context.params
  const ownership = await assertProjectOwnership(projectId, session.user.id)
  if (ownership.response) return ownership.response

  const doc = await prisma.document.findFirst({
    where: { id: docId, projectId },
  })

  if (!doc) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: 'Document not found' } },
      { status: 404 },
    )
  }

  if (doc.latestVersionNumber === 0) {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'EMPTY_DOCUMENT', message: 'Dokumen belum memiliki versi untuk di-approve' },
      },
      { status: 409 },
    )
  }

  const nextStage = getNextStage(doc.type)

  const approved = await prisma.$transaction(async (tx) => {
    const updated = await tx.document.update({
      where: { id: doc.id },
      data: {
        status: 'APPROVED',
        approvedAt: new Date(),
      },
    })

    if (nextStage) {
      const existingNext = await tx.document.findUnique({
        where: { projectId_type: { projectId, type: nextStage } },
      })
      if (!existingNext) {
        await tx.document.create({
          data: {
            projectId,
            type: nextStage,
            status: 'PENDING',
            sortOrder: doc.sortOrder + 1,
          },
        })
      }
    }

    const allDocs = await tx.document.findMany({
      where: { projectId },
      select: { status: true },
    })
    const allApproved = allDocs.length >= 5 && allDocs.every((d) => d.status === 'APPROVED')

    await tx.project.update({
      where: { id: projectId },
      data: { status: allApproved ? 'COMPLETED' : 'REVIEWING' },
    })

    return updated
  })

  return NextResponse.json({ success: true, data: approved })
}
