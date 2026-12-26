import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { assertProjectOwnership, requireSession } from '@/lib/auth/guards'

type RouteContext = {
  params: Promise<{ id: string; docId: string }>
}

export async function GET(_req: Request, context: RouteContext) {
  const { session, response } = await requireSession()
  if (response) return response

  const { id: projectId, docId } = await context.params
  const ownership = await assertProjectOwnership(projectId, session.user.id)
  if (ownership.response) return ownership.response

  const doc = await prisma.document.findFirst({
    where: { id: docId, projectId },
    select: { id: true, type: true, status: true, latestVersionNumber: true },
  })

  if (!doc) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: 'Document not found' } },
      { status: 404 },
    )
  }

  const versions = await prisma.documentVersion.findMany({
    where: { documentId: doc.id },
    orderBy: { versionNumber: 'desc' },
    select: {
      id: true,
      versionNumber: true,
      source: true,
      createdAt: true,
      createdBy: {
        select: { id: true, name: true },
      },
    },
  })

  return NextResponse.json({ success: true, data: { document: doc, versions } })
}
