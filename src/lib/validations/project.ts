import { z } from 'zod'

export const projectStatusEnum = z.enum([
  'DRAFT',
  'CLARIFYING',
  'GENERATING',
  'REVIEWING',
  'COMPLETED',
  'ARCHIVED',
])

export const listProjectsQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: projectStatusEnum.optional(),
  sortBy: z.enum(['updatedAt', 'createdAt', 'name']).default('updatedAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
})

export const createProjectSchema = z.object({
  name: z.string().trim().min(2, 'Nama proyek minimal 2 karakter').max(160),
  description: z.string().trim().min(5, 'Deskripsi minimal 5 karakter').max(10000),
  techStackPresetId: z.string().uuid('Preset ID tidak valid').optional().nullable(),
  problemStatement: z.string().trim().max(10000).optional().nullable(),
  targetUsers: z.string().trim().max(10000).optional().nullable(),
  coreFeatures: z.string().trim().max(10000).optional().nullable(),
  constraints: z.string().trim().max(10000).optional().nullable(),
  clarifierAnswers: z.record(z.string(), z.unknown()).optional().nullable(),
})

export const updateProjectSchema = z
  .object({
    name: z.string().trim().min(2).max(160).optional(),
    description: z.string().trim().min(5).max(10000).optional(),
    techStackPresetId: z.string().uuid().optional().nullable(),
    problemStatement: z.string().trim().max(10000).optional().nullable(),
    targetUsers: z.string().trim().max(10000).optional().nullable(),
    coreFeatures: z.string().trim().max(10000).optional().nullable(),
    constraints: z.string().trim().max(10000).optional().nullable(),
    clarifierAnswers: z.record(z.string(), z.unknown()).optional().nullable(),
    status: projectStatusEnum.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Minimal satu field harus diisi untuk pembaruan',
  })

export type ListProjectsQuery = z.infer<typeof listProjectsQuerySchema>
export type CreateProjectInput = z.infer<typeof createProjectSchema>
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>
