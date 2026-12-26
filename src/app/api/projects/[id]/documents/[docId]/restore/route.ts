import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { assertProjectOwnership, requireSession } from '@/lib/auth/guards'
import { restoreDocumentVersionSchema } from '@/lib/validations/pipeline'
import { buildCompressedSummary } from '@/lib/llm/prompts'

type RouteContext = {
  params: Promise<{ id: string; docId: string }>
}

export async function POST(req: Request, context: RouteContext) {
  const { session, response } = await requireSession()
  if (response) return response

  const { id: projectId, docId } = await context.params
  const ownership = await assertProjectOwnership(projectId, session.user.id)
  if (ownership.response) return ownership.response

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json(
      { success: false, error: { code: 'INVALID_JSON', message: 'Invalid JSON body' } },
      { status: 400 },
    )
  }

  const parsed = restoreDocumentVersionSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Nomor versi tidak valid',
          details: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 },
    )
  }

  const doc = await prisma.document.findFirst({
    where: { id: docId, projectId },
  })

  if (!doc) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: 'Document not found' } },
      { status: 404 },
    )
  }

  const targetVersion = await prisma.documentVersion.findUnique({
    where: {
      documentId_versionNumber: {
        documentId: doc.id,
        versionNumber: parsed.data.versionNumber,
      },
    },
  })

  if (!targetVersion) {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'VERSION_NOT_FOUND', message: 'Versi dokumen tidak ditemukan' },
      },
      { status: 404 },
    )
  }

  const result = await prisma.$transaction(async (tx) => {
    const nextVersion = doc.latestVersionNumber + 1
    const restored = await tx.documentVersion.create({
      data: {
        documentId: doc.id,
        versionNumber: nextVersion,
        content: targetVersion.content,
        summary: targetVersion.summary || buildCompressedSummary(targetVersion.content),
        source: 'RESTORE',
        createdById: session.user.id,
      },
    })

    const updatedDoc = await tx.document.update({
      where: { id: doc.id },
      data: {
        latestVersionNumber: nextVersion,
        status: 'DRAFT',
      },
    })

    return { document: updatedDoc, version: restored }
  })

  return NextResponse.json({ success: true, data: result })
}
