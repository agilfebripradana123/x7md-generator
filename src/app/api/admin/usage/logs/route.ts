import { NextResponse } from 'next/server'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/db/prisma'
import { requireAdmin } from '@/lib/auth/guards'
import { usageLogsQuerySchema } from '@/lib/validations/admin'

export async function GET(req: Request) {
  const { response } = await requireAdmin()
  if (response) return response

  const { searchParams } = new URL(req.url)
  const parsed = usageLogsQuerySchema.safeParse({
    status: searchParams.get('status') ?? undefined,
    stage: searchParams.get('stage') ?? undefined,
    projectId: searchParams.get('projectId') ?? undefined,
    userId: searchParams.get('userId') ?? undefined,
    from: searchParams.get('from') ?? undefined,
    to: searchParams.get('to') ?? undefined,
    page: searchParams.get('page') ?? undefined,
    limit: searchParams.get('limit') ?? undefined,
  })

  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Query parameter logs tidak valid',
          details: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 },
    )
  }

  const { status, stage, projectId, userId, from, to, page, limit } = parsed.data
  const where: Prisma.LlmUsageLogWhereInput = {
    ...(status ? { status } : {}),
    ...(stage ? { stage } : {}),
    ...(projectId ? { projectId } : {}),
    ...(userId ? { userId } : {}),
    ...(from || to
      ? {
          createdAt: {
            ...(from ? { gte: new Date(from) } : {}),
            ...(to ? { lte: new Date(to) } : {}),
          },
        }
      : {}),
  }

  const skip = (page - 1) * limit
  const [items, total] = await Promise.all([
    prisma.llmUsageLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        user: { select: { id: true, name: true, email: true } },
        project: { select: { id: true, name: true } },
      },
    }),
    prisma.llmUsageLog.count({ where }),
  ])

  return NextResponse.json({
    success: true,
    data: items,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  })
}
