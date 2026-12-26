import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { assertProjectOwnership, requireSession } from '@/lib/auth/guards'
import { updateProjectSchema } from '@/lib/validations/project'
import {
  findActiveProjectDetailById,
  softDeleteProject,
  updateActiveProject,
} from '@/lib/db/queries/projects'

type RouteContext = {
  params: Promise<{ id: string }>
}

export async function GET(_req: Request, context: RouteContext) {
  const { session, response } = await requireSession()
  if (response) return response

  const { id } = await context.params
  const ownership = await assertProjectOwnership(id, session.user.id)
  if (ownership.response) return ownership.response

  const project = await findActiveProjectDetailById(id)
  if (!project) {
    return NextResponse.json(
      { success: false, error: { code: 'NOT_FOUND', message: 'Project not found' } },
      { status: 404 },
    )
  }

  return NextResponse.json({ success: true, data: project })
}

export async function PATCH(req: Request, context: RouteContext) {
  const { session, response } = await requireSession()
  if (response) return response

  const { id } = await context.params
  const ownership = await assertProjectOwnership(id, session.user.id)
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

  const parsed = updateProjectSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Data pembaruan tidak valid',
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

  const updated = await updateActiveProject(id, parsed.data)
  return NextResponse.json({ success: true, data: updated })
}

export async function DELETE(_req: Request, context: RouteContext) {
  const { session, response } = await requireSession()
  if (response) return response

  const { id } = await context.params
  const ownership = await assertProjectOwnership(id, session.user.id)
  if (ownership.response) return ownership.response

  await softDeleteProject(id, session.user.id)
  return NextResponse.json({ success: true, data: { id, deleted: true } })
}
