import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { assertProjectOwnership, requireSession } from '@/lib/auth/guards'
import {
  getProjectPipelineContext,
  markGenerationFailed,
  saveGeneratedDocumentVersion,
} from '@/lib/db/queries/pipeline'
import { resolveActiveLlmConfig, streamChatCompletion } from '@/lib/llm/client'
import { buildStageMessages } from '@/lib/llm/prompts'

type RouteContext = {
  params: Promise<{ id: string; docId: string }>
}

export async function POST(req: Request, context: RouteContext) {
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

  const ctx = await getProjectPipelineContext(projectId, doc.type)
  if ('error' in ctx) {
    return NextResponse.json(
      { success: false, error: { code: 'PIPELINE_GATE_ERROR', message: ctx.error } },
      { status: ctx.status },
    )
  }

  const llmConfig = await resolveActiveLlmConfig()
  const run = await prisma.generationRun.create({
    data: {
      projectId,
      documentId: doc.id,
      llmConfigId: llmConfig.id,
      stage: doc.type,
      status: 'STREAMING',
      provider: llmConfig.provider,
      model: llmConfig.model,
      startedAt: new Date(),
    },
  })

  const messages = buildStageMessages(doc.type, {
    projectName: ctx.project.name,
    description: ctx.project.description,
    problemStatement: ctx.project.problemStatement,
    targetUsers: ctx.project.targetUsers,
    coreFeatures: ctx.project.coreFeatures,
    constraints: ctx.project.constraints,
    clarifierAnswers: ctx.project.clarifierAnswers,
    techStackPreset: ctx.project.techStackPreset,
    approvedSummaries: ctx.approvedSummaries,
  })

  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`))
      }

      send('start', { runId: run.id, documentId: doc.id, stage: doc.type, model: llmConfig.model })

      try {
        const result = await streamChatCompletion(llmConfig, messages, {
          signal: req.signal,
          onChunk: (chunk) => send('chunk', { text: chunk }),
        })

        const saved = await saveGeneratedDocumentVersion({
          documentId: doc.id,
          userId: session.user.id,
          content: result.content,
          source: 'REGENERATE',
          runId: run.id,
          provider: llmConfig.provider,
          model: llmConfig.model,
          projectId,
          stage: doc.type,
          promptTokens: result.usage.promptTokens,
          completionTokens: result.usage.completionTokens,
          totalTokens: result.usage.totalTokens,
        })

        send('summary_ready', {
          documentId: doc.id,
          versionNumber: saved.version.versionNumber,
        })
        send('done', {
          runId: run.id,
          documentId: doc.id,
          versionNumber: saved.version.versionNumber,
          usage: result.usage,
        })
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Regeneration failed'
        await markGenerationFailed({
          runId: run.id,
          userId: session.user.id,
          projectId,
          stage: doc.type,
          provider: llmConfig.provider,
          model: llmConfig.model,
          errorMessage: message,
        })
        send('error', { runId: run.id, message })
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  })
}
