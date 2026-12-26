import { NextResponse } from 'next/server'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/db/prisma'
import { requireAdmin } from '@/lib/auth/guards'
import { updatePresetSchema } from '@/lib/validations/admin'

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

  const parsed = updatePresetSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Data pembaruan preset tidak valid',
          details: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 },
    )
  }

  const existing = await prisma.techStackPreset.findUnique({ where: { id } })
  if (!existing) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: 'Preset tidak ditemukan' } },
      { status: 404 },
    )
  }

  const updated = await prisma.techStackPreset.update({
    where: { id },
    data: {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
      ...(parsed.data.config !== undefined
        ? { config: parsed.data.config as Prisma.InputJsonValue }
        : {}),
      ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
    },
  })

  return NextResponse.json({ success: true, data: updated })
}

export async function DELETE(_req: Request, context: RouteContext) {
  const { response } = await requireAdmin()
  if (response) return response

  const { id } = await context.params
  const preset = await prisma.techStackPreset.findUnique({
    where: { id },
    include: { _count: { select: { projects: true } } },
  })

  if (!preset) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: 'Preset tidak ditemukan' } },
      { status: 404 },
    )
  }

  if (preset._count.projects > 0) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'PRESET_IN_USE',
          message: 'Preset masih digunakan oleh proyek; nonaktifkan saja (isActive: false)',
        },
      },
      { status: 409 },
    )
  }

  await prisma.techStackPreset.delete({ where: { id } })
  return NextResponse.json({ success: true, data: { id, deleted: true } })
}
