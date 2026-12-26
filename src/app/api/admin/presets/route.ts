import { NextResponse } from 'next/server'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/db/prisma'
import { requireAdmin } from '@/lib/auth/guards'
import { createPresetSchema } from '@/lib/validations/admin'

export async function GET() {
  const { response } = await requireAdmin()
  if (response) return response

  const presets = await prisma.techStackPreset.findMany({
    orderBy: { updatedAt: 'desc' },
    include: {
      _count: { select: { projects: true } },
    },
  })

  return NextResponse.json({ success: true, data: presets })
}

export async function POST(req: Request) {
  const { session, response } = await requireAdmin()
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

  const parsed = createPresetSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Data preset tidak valid',
          details: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 },
    )
  }

  const existing = await prisma.techStackPreset.findUnique({
    where: { name: parsed.data.name },
    select: { id: true },
  })
  if (existing) {
    return NextResponse.json(
      { success: false, error: { code: 'DUPLICATE_NAME', message: 'Nama preset sudah digunakan' } },
      { status: 409 },
    )
  }

  const preset = await prisma.techStackPreset.create({
    data: {
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      config: parsed.data.config as Prisma.InputJsonValue,
      isActive: parsed.data.isActive,
      createdById: session.user.id,
    },
  })

  return NextResponse.json({ success: true, data: preset }, { status: 201 })
}
