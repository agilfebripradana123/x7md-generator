import { NextResponse } from 'next/server'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/db/prisma'
import { requireAdmin } from '@/lib/auth/guards'
import { updateLlmConfigSchema } from '@/lib/validations/admin'
import { encryptSecret, maskApiKey } from '@/lib/crypto/secret'
import { sanitizeLlmConfig } from '@/app/api/admin/llm-configs/route'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function PATCH(req: Request, context: RouteContext) {
  const { response } = await requireAdmin()
  if (response) return response

  const { id } = await context.params
  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json(
      { success: false, error: { code: 'INVALID_JSON', message: 'Invalid JSON body' } },
      { status: 400 },
    )
  }

  const parsed = updateLlmConfigSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Data pembaruan LLM config tidak valid',
          details: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 },
    )
  }

  const existing = await prisma.llmConfig.findUnique({ where: { id } })
  if (!existing) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: 'LLM config tidak ditemukan' } },
      { status: 404 },
    )
  }

  let nextEncryptedApiKey: string | null | undefined
  let nextApiKeyMask: string | null | undefined

  if (parsed.data.clearApiKey) {
    nextEncryptedApiKey = null
    nextApiKeyMask = null
  } else if (parsed.data.apiKey) {
    try {
      nextEncryptedApiKey = encryptSecret(parsed.data.apiKey)
      nextApiKeyMask = maskApiKey(parsed.data.apiKey)
    } catch (err) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'ENCRYPTION_ERROR',
            message: err instanceof Error ? err.message : 'Gagal mengenkripsi API key',
          },
        },
        { status: 500 },
      )
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (parsed.data.isActive === true) {
      await tx.llmConfig.updateMany({
        where: { id: { not: id } },
        data: { isActive: false },
      })
    }

    return tx.llmConfig.update({
      where: { id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.provider !== undefined ? { provider: parsed.data.provider } : {}),
        ...(parsed.data.model !== undefined ? { model: parsed.data.model } : {}),
        ...(parsed.data.params !== undefined
          ? { params: parsed.data.params as Prisma.InputJsonValue }
          : {}),
        ...(nextEncryptedApiKey !== undefined ? { encryptedApiKey: nextEncryptedApiKey } : {}),
        ...(nextApiKeyMask !== undefined ? { apiKeyMask: nextApiKeyMask } : {}),
        ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
      },
    })
  })

  return NextResponse.json({ success: true, data: sanitizeLlmConfig(updated) })
}

export async function DELETE(_req: Request, context: RouteContext) {
  const { response } = await requireAdmin()
  if (response) return response

  const { id } = await context.params
  const activeRuns = await prisma.generationRun.count({
    where: { llmConfigId: id, status: { in: ['PENDING', 'STREAMING'] } },
  })

  if (activeRuns > 0) {
    return NextResponse.json(
      {
        success: false,
        error: { code: 'CONFIG_IN_USE', message: 'LLM config sedang dipakai generasi aktif' },
      },
      { status: 409 },
    )
  }

  await prisma.llmConfig.delete({ where: { id } })
  return NextResponse.json({ success: true, data: { id, deleted: true } })
}
