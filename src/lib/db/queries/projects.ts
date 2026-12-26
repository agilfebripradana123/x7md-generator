import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/db/prisma'

const activeProjectWhere = {
  deletedAt: null,
} as const

export async function findActiveProjectsByUser(
  userId: string,
  options?: {
    status?: Prisma.ProjectWhereInput['status']
    take?: number
    cursor?: string
  },
) {
  return prisma.project.findMany({
    where: {
      userId,
      ...activeProjectWhere,
      ...(options?.status ? { status: options.status } : {}),
    },
    orderBy: { updatedAt: 'desc' },
    take: options?.take ?? 20,
    ...(options?.cursor ? { skip: 1, cursor: { id: options.cursor } } : {}),
    include: {
      techStackPreset: {
        select: { id: true, name: true },
      },
    },
  })
}

export async function findActiveProjectById(projectId: string) {
  return prisma.project.findFirst({
    where: {
      id: projectId,
      ...activeProjectWhere,
    },
  })
}

export async function findActiveProjectForUser(projectId: string, userId: string) {
  return prisma.project.findFirst({
    where: {
      id: projectId,
      userId,
      ...activeProjectWhere,
    },
  })
}

export async function softDeleteProject(projectId: string, userId: string) {
  return prisma.project.updateMany({
    where: {
      id: projectId,
      userId,
      ...activeProjectWhere,
    },
    data: {
      deletedAt: new Date(),
    },
  })
}
