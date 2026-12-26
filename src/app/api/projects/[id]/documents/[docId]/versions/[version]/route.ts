import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { assertProjectOwnership, requireSession } from '@/lib/auth/guards'

type RouteContext = {
  params: Promise<{ id: string; docId: string; version: string }>
}

export async function GET(_req: Request, context: RouteContext) {
  const { session, response } = await requireSession()
  if (response) return response

  const { id: projectId, docId, version } = await context.params
  const ownership = await assertProjectOwnership(projectId, session.user.id)
  if (ownership.response) return ownership.response

  const versionNumber = Number(version)
  if (!Number.isInteger(versionNumber) || versionNumber < 1) {
    return NextResponse.json(
      { success: false, error: { code: 'INVALID_VERSION', message: 'Nomor versi tidak valid' } },
      { status: 400 },
    )
  }

  const doc = await prisma.document.findFirst({
    where: { id: docId, projectId },
    select: { id: true, latestVersionNumber: true },
  })

  if (!doc) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: 'Document not found' } },
      { status: 404 },
    )
  }

  const [selected, current] = await Promise.all([
    prisma.documentVersion.findUnique({
      where: { documentId_versionNumber: { documentId: doc.id, versionNumber } },
      include: { createdBy: { select: { id: true, name: true } } },
    }),
    doc.latestVersionNumber > 0
      ? prisma.documentVersion.findUnique({
          where: {
            documentId_versionNumber: {
              documentId: doc.id,
              versionNumber: doc.latestVersionNumber,
            },
          },
          select: { versionNumber: true, content: true },
        })
      : null,
  ])

  if (!selected) {
    return NextResponse.json(
      { success: false, error: { code: 'VERSION_NOT_FOUND', message: 'Versi tidak ditemukan' } },
      { status: 404 },
    )
  }

  return NextResponse.json({
    success: true,
    data: {
      version: selected,
      currentVersion: current,
    },
  })
}
