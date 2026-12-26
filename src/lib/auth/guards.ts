import { NextResponse } from 'next/server'
import type { Role } from '@prisma/client'
import { auth } from '@/lib/auth/options'
import { findActiveProjectById } from '@/lib/db/queries/projects'

export type AuthenticatedSession = {
  user: {
    id: string
    role: Role
    name?: string | null
    email?: string | null
  }
}

export async function getAuthSession(): Promise<AuthenticatedSession | null> {
  const session = await auth()
  if (!session?.user?.id || !session.user.role) return null
  return session as AuthenticatedSession
}

export async function requireSession() {
  const session = await getAuthSession()
  if (!session) {
    return {
      session: null,
      response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    }
  }
  return { session, response: null }
}

export async function requireAdmin() {
  const { session, response } = await requireSession()
  if (response) return { session: null, response }
  if (session.user.role !== 'ADMIN') {
    return {
      session: null,
      response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
    }
  }
  return { session, response: null }
}

export async function assertProjectOwnership(projectId: string, userId: string) {
  const project = await findActiveProjectById(projectId)
  if (!project) {
    return {
      project: null,
      response: NextResponse.json({ error: 'Project not found' }, { status: 404 }),
    }
  }
  if (project.userId !== userId) {
    return {
      project: null,
      response: NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
    }
  }
  return { project, response: null }
}
