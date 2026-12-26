import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { requireSession } from '@/lib/auth/guards'
import { createProjectSchema, listProjectsQuerySchema } from '@/lib/validations/project'
import { createProjectWithDocuments, listActiveProjectsByUser } from '@/lib/db/queries/projects'

export async function GET(req: Request) {
  const { session, response } = await requireSession()
  if (response) return response

  const { searchParams } = new URL(req.url)
  const parsed = listProjectsQuerySchema.safeParse({
    search: searchParams.get('search') ?? undefined,
    status: searchParams.get('status') ?? undefined,
    sortBy: searchParams.get('sortBy') ?? undefined,
    sortOrder: searchParams.get('sortOrder') ?? undefined,
    page: searchParams.get('page') ?? undefined,
    limit: searchParams.get('limit') ?? undefined,
  })

  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Query parameter tidak valid',
          details: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 },
    )
  }

  const result = await listActiveProjectsByUser(session.user.id, parsed.data)
  return NextResponse.json({
    success: true,
    data: result.items,
    meta: result.meta,
  })
}

export async function POST(req: Request) {
  const { session, response } = await requireSession()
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

  const parsed = createProjectSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Data proyek tidak valid',
          details: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 },
    )
  }

  if (parsed.data.techStackPresetId) {
    const preset = await prisma.techStackPreset.findFirst({
      where: { id: parsed.data.techStackPresetId, isActive: true },
      select: { id: true },
    })
    if (!preset) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: 'PRESET_NOT_FOUND',
            message: 'Tech stack preset tidak ditemukan atau nonaktif',
          },
        },
        { status: 400 },
      )
    }
  }

  const project = await createProjectWithDocuments(session.user.id, parsed.data)
  return NextResponse.json({ success: true, data: project }, { status: 201 })
}
