import type { DocumentType, VersionSource } from '@prisma/client'
import { prisma } from '@/lib/db/prisma'
import { buildCompressedSummary } from '@/lib/llm/prompts'

export const STAGE_ORDER: DocumentType[] = ['PRD', 'ERD', 'DESIGN', 'AGENT', 'PROGRESS']

export function getNextStage(current: DocumentType): DocumentType | null {
  const idx = STAGE_ORDER.indexOf(current)
  if (idx === -1 || idx + 1 >= STAGE_ORDER.length) return null
  return STAGE_ORDER[idx + 1]
}

export async function getProjectPipelineContext(projectId: string, targetStage?: DocumentType) {
  const project = await prisma.project.findFirst({
    where: { id: projectId, deletedAt: null },
    include: {
      techStackPreset: { select: { name: true, config: true } },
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

  if (!project) return { error: 'Project not found' as const, status: 404 as const }

  const targetDoc = targetStage
    ? project.documents.find((d) => d.type === targetStage)
    : (project.documents.find((d) => d.status !== 'APPROVED') ?? project.documents[0])

  if (!targetDoc) {
    return { error: 'Target document not found' as const, status: 404 as const }
  }

  const stageIdx = STAGE_ORDER.indexOf(targetDoc.type)
  if (stageIdx > 0) {
    const prevType = STAGE_ORDER[stageIdx - 1]
    const prevDoc = project.documents.find((d) => d.type === prevType)
    if (!prevDoc || prevDoc.status !== 'APPROVED') {
      return {
        error:
          `Stage ${prevType} harus berstatus APPROVED sebelum generate ${targetDoc.type}` as const,
        status: 409 as const,
      }
    }
  }

  const approvedSummaries = project.documents
    .filter((d) => d.sortOrder < targetDoc.sortOrder && d.status === 'APPROVED')
    .map((d) => ({
      type: d.type,
      summary: d.versions[0]?.summary || buildCompressedSummary(d.versions[0]?.content || ''),
    }))
    .filter((d) => d.summary.length > 0)

  return { project, targetDoc, approvedSummaries }
}

export async function saveGeneratedDocumentVersion(params: {
  documentId: string
  userId: string
  content: string
  source: VersionSource
  runId: string
  provider: string
  model: string
  projectId: string
  stage: DocumentType
  promptTokens: number
  completionTokens: number
  totalTokens: number
}) {
  const summary = buildCompressedSummary(params.content)

  return prisma.$transaction(async (tx) => {
    const doc = await tx.document.findUniqueOrThrow({
      where: { id: params.documentId },
      select: { latestVersionNumber: true },
    })

    const nextVersion = doc.latestVersionNumber + 1

    const version = await tx.documentVersion.create({
      data: {
        documentId: params.documentId,
        versionNumber: nextVersion,
        content: params.content,
        summary,
        source: params.source,
        createdById: params.userId,
      },
    })

    const updatedDoc = await tx.document.update({
      where: { id: params.documentId },
      data: {
        latestVersionNumber: nextVersion,
        status: 'DRAFT',
      },
    })

    await tx.generationRun.update({
      where: { id: params.runId },
      data: {
        status: 'COMPLETED',
        finishedAt: new Date(),
      },
    })

    await tx.project.update({
      where: { id: params.projectId },
      data: { status: 'REVIEWING' },
    })

    await tx.llmUsageLog.create({
      data: {
        userId: params.userId,
        projectId: params.projectId,
        generationRunId: params.runId,
        stage: params.stage,
        provider: params.provider,
        model: params.model,
        promptTokens: params.promptTokens,
        completionTokens: params.completionTokens,
        totalTokens: params.totalTokens,
        status: 'SUCCESS',
      },
    })

    return { version, document: updatedDoc }
  })
}

export async function markGenerationFailed(params: {
  runId: string
  userId: string
  projectId: string
  stage: DocumentType
  provider: string
  model: string
  errorMessage: string
}) {
  await prisma.$transaction([
    prisma.generationRun.update({
      where: { id: params.runId },
      data: {
        status: 'FAILED',
        errorMessage: params.errorMessage.slice(0, 2000),
        finishedAt: new Date(),
      },
    }),
    prisma.llmUsageLog.create({
      data: {
        userId: params.userId,
        projectId: params.projectId,
        generationRunId: params.runId,
        stage: params.stage,
        provider: params.provider,
        model: params.model,
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
        status: 'FAILED',
      },
    }),
  ])
}
