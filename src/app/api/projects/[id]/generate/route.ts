import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { assertProjectOwnership, requireSession } from '@/lib/auth/guards'
import { generateDocumentSchema } from '@/lib/validations/pipeline'
import {
  getProjectPipelineContext,
  markGenerationFailed,
  saveGeneratedDocumentVersion,
} from '@/lib/db/queries/pipeline'
import { resolveActiveLlmConfig, streamChatCompletion } from '@/lib/llm/client'
import { buildStageMessages } from '@/lib/llm/prompts'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function POST(req: Request, context: RouteContext) {
  const { session, response } = await requireSession()
  if (response) return response

  const { id: projectId } = await context.params
  const ownership = await assertProjectOwnership(projectId, session.user.id)
  if (ownership.response) return ownership.response

  let body: unknown = {}
  try {
    const text = await req.text()
    if (text) body = JSON.parse(text)
  } catch {
    return NextResponse.json(
      { success: false, error: { code: 'INVALID_JSON', message: 'Invalid JSON body' } },
      { status: 400 },
    )
  }

  const parsed = generateDocumentSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Parameter generate tidak valid',
          details: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 },
    )
  }

  const ctx = await getProjectPipelineContext(projectId, parsed.data.stage)
  if ('error' in ctx) {
    return NextResponse.json(
      { success: false, error: { code: 'PIPELINE_GATE_ERROR', message: ctx.error } },
      { status: ctx.status },
    )
  }

  const llmConfig = await resolveActiveLlmConfig()
  const [run] = await prisma.$transaction([
    prisma.generationRun.create({
      data: {
        projectId,
        documentId: ctx.targetDoc.id,
        llmConfigId: llmConfig.id,
        stage: ctx.targetDoc.type,
        status: 'STREAMING',
        provider: llmConfig.provider,
        model: llmConfig.model,
        startedAt: new Date(),
      },
    }),
    prisma.project.update({
      where: { id: projectId },
      data: { status: 'GENERATING' },
    }),
  ])

  const messages = buildStageMessages(ctx.targetDoc.type, {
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

      send('start', {
        runId: run.id,
        documentId: ctx.targetDoc.id,
        stage: ctx.targetDoc.type,
        model: llmConfig.model,
      })

      try {
        const result = await streamChatCompletion(llmConfig, messages, {
          signal: req.signal,
          onChunk: (chunk) => send('chunk', { text: chunk }),
        })

        const saved = await saveGeneratedDocumentVersion({
          documentId: ctx.targetDoc.id,
          userId: session.user.id,
          content: result.content,
          source: 'GENERATE',
          runId: run.id,
          provider: llmConfig.provider,
          model: llmConfig.model,
          projectId,
          stage: ctx.targetDoc.type,
          promptTokens: result.usage.promptTokens,
          completionTokens: result.usage.completionTokens,
          totalTokens: result.usage.totalTokens,
        })

        send('summary_ready', {
          documentId: ctx.targetDoc.id,
          versionNumber: saved.version.versionNumber,
        })

        send('done', {
          runId: run.id,
          documentId: ctx.targetDoc.id,
          versionNumber: saved.version.versionNumber,
          usage: result.usage,
        })
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Generation failed'
        await markGenerationFailed({
          runId: run.id,
          userId: session.user.id,
          projectId,
          stage: ctx.targetDoc.type,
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
