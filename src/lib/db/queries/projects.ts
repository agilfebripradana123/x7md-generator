import type { DocumentType, Prisma } from '@prisma/client'
import { prisma } from '@/lib/db/prisma'
import type {
  CreateProjectInput,
  ListProjectsQuery,
  UpdateProjectInput,
} from '@/lib/validations/project'

const activeProjectWhere = {
  deletedAt: null,
} as const

const MVP_PIPELINE_STAGES: { type: DocumentType; sortOrder: number }[] = [
  { type: 'PRD', sortOrder: 1 },
  { type: 'ERD', sortOrder: 2 },
  { type: 'DESIGN', sortOrder: 3 },
  { type: 'AGENT', sortOrder: 4 },
  { type: 'PROGRESS', sortOrder: 5 },
]

export async function listActiveProjectsByUser(userId: string, query: ListProjectsQuery) {
  const where: Prisma.ProjectWhereInput = {
    userId,
    ...activeProjectWhere,
    ...(query.status ? { status: query.status } : {}),
    ...(query.search
      ? {
          OR: [{ name: { contains: query.search } }, { description: { contains: query.search } }],
        }
      : {}),
  }

  const skip = (query.page - 1) * query.limit

  const [items, total] = await Promise.all([
    prisma.project.findMany({
      where,
      orderBy: { [query.sortBy]: query.sortOrder },
      skip,
      take: query.limit,
      include: {
        techStackPreset: {
          select: { id: true, name: true },
        },
        documents: {
          orderBy: { sortOrder: 'asc' },
          select: {
            id: true,
            type: true,
            status: true,
            latestVersionNumber: true,
            sortOrder: true,
          },
        },
      },
    }),
    prisma.project.count({ where }),
  ])

  return {
    items,
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  }
}

export async function findActiveProjectById(projectId: string) {
  return prisma.project.findFirst({
    where: {
      id: projectId,
      ...activeProjectWhere,
    },
  })
}

export async function findActiveProjectDetailById(projectId: string) {
  return prisma.project.findFirst({
    where: {
      id: projectId,
      ...activeProjectWhere,
    },
    include: {
      techStackPreset: {
        select: { id: true, name: true, description: true, config: true },
      },
      documents: {
        orderBy: { sortOrder: 'asc' },
        select: {
          id: true,
          type: true,
          status: true,
          latestVersionNumber: true,
          sortOrder: true,
          approvedAt: true,
          updatedAt: true,
        },
      },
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

export async function createProjectWithDocuments(userId: string, input: CreateProjectInput) {
  return prisma.$transaction(async (tx) => {
    const project = await tx.project.create({
      data: {
        userId,
        techStackPresetId: input.techStackPresetId ?? null,
        name: input.name,
        description: input.description,
        problemStatement: input.problemStatement ?? null,
        targetUsers: input.targetUsers ?? null,
        coreFeatures: input.coreFeatures ?? null,
        constraints: input.constraints ?? null,
        clarifierAnswers: (input.clarifierAnswers as Prisma.InputJsonValue) ?? undefined,
      },
    })

    await tx.document.createMany({
      data: MVP_PIPELINE_STAGES.map((stage) => ({
        projectId: project.id,
        type: stage.type,
        sortOrder: stage.sortOrder,
        status: 'PENDING',
      })),
    })

    return tx.project.findUniqueOrThrow({
      where: { id: project.id },
      include: {
        techStackPreset: {
          select: { id: true, name: true },
        },
        documents: {
          orderBy: { sortOrder: 'asc' },
          select: {
            id: true,
            type: true,
            status: true,
            latestVersionNumber: true,
            sortOrder: true,
          },
        },
      },
    })
  })
}

export async function updateActiveProject(projectId: string, input: UpdateProjectInput) {
  return prisma.project.update({
    where: { id: projectId },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.techStackPresetId !== undefined
        ? { techStackPresetId: input.techStackPresetId }
        : {}),
      ...(input.problemStatement !== undefined ? { problemStatement: input.problemStatement } : {}),
      ...(input.targetUsers !== undefined ? { targetUsers: input.targetUsers } : {}),
      ...(input.coreFeatures !== undefined ? { coreFeatures: input.coreFeatures } : {}),
      ...(input.constraints !== undefined ? { constraints: input.constraints } : {}),
      ...(input.clarifierAnswers !== undefined
        ? { clarifierAnswers: input.clarifierAnswers as Prisma.InputJsonValue }
        : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
    },
    include: {
      techStackPreset: {
        select: { id: true, name: true },
      },
      documents: {
        orderBy: { sortOrder: 'asc' },
        select: {
          id: true,
          type: true,
          status: true,
          latestVersionNumber: true,
          sortOrder: true,
        },
      },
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
