import { NextResponse } from 'next/server'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/db/prisma'
import { requireAdmin } from '@/lib/auth/guards'
import { createLlmConfigSchema } from '@/lib/validations/admin'

function sanitizeLlmConfig(config: {
  id: string
  name: string
  provider: string
  model: string
  params: unknown
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}) {
  const rawParams = (config.params as Record<string, unknown> | null) ?? {}
  const apiKeyEnvName =
    typeof rawParams.apiKeyEnvName === 'string' && rawParams.apiKeyEnvName
      ? rawParams.apiKeyEnvName
      : 'NINEROUTER_API_KEY'

  return {
    ...config,
    apiKeyConfigured: Boolean(process.env[apiKeyEnvName]),
  }
}

export async function GET() {
  const { response } = await requireAdmin()
  if (response) return response

  const configs = await prisma.llmConfig.findMany({
    orderBy: [{ isActive: 'desc' }, { updatedAt: 'desc' }],
  })

  return NextResponse.json({
    success: true,
    data: configs.map(sanitizeLlmConfig),
  })
}

export async function POST(req: Request) {
  const { response } = await requireAdmin()
  if (response) return response

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json(
      { success: false, error: { code: 'INVALID_JSON', message: 'Invalid JSON body' } },
      { status: 400 },
    )
  }

  const parsed = createLlmConfigSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Data LLM config tidak valid',
          details: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 },
    )
  }

  const created = await prisma.$transaction(async (tx) => {
    if (parsed.data.isActive) {
      await tx.llmConfig.updateMany({ data: { isActive: false } })
    }
    return tx.llmConfig.create({
      data: {
        name: parsed.data.name,
        provider: parsed.data.provider,
        model: parsed.data.model,
        params: (parsed.data.params as Prisma.InputJsonValue) ?? undefined,
        isActive: parsed.data.isActive,
      },
    })
  })

  return NextResponse.json({ success: true, data: sanitizeLlmConfig(created) }, { status: 201 })
}
