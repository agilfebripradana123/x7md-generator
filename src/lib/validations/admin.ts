import { z } from 'zod'

export const createPresetSchema = z.object({
  name: z.string().trim().min(2, 'Nama preset minimal 2 karakter').max(120),
  description: z.string().trim().max(2000).optional().nullable(),
  config: z.record(z.string(), z.unknown()),
  isActive: z.boolean().default(true),
})

export const updatePresetSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    description: z.string().trim().max(2000).optional().nullable(),
    config: z.record(z.string(), z.unknown()).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Minimal satu field harus diisi',
  })

export const createLlmConfigSchema = z.object({
  name: z.string().trim().min(2, 'Nama config minimal 2 karakter').max(120),
  provider: z.string().trim().min(2).max(60),
  model: z.string().trim().min(1).max(120),
  params: z.record(z.string(), z.unknown()).optional().nullable(),
  apiKey: z.string().trim().max(512).optional().nullable(),
  isActive: z.boolean().default(false),
})

export const updateLlmConfigSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    provider: z.string().trim().min(2).max(60).optional(),
    model: z.string().trim().min(1).max(120).optional(),
    params: z.record(z.string(), z.unknown()).optional().nullable(),
    apiKey: z.string().trim().max(512).optional().nullable(),
    clearApiKey: z.boolean().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Minimal satu field harus diisi',
  })

export const usageLogsQuerySchema = z.object({
  status: z.enum(['SUCCESS', 'FAILED']).optional(),
  stage: z
    .enum(['PRD', 'ERD', 'DESIGN', 'AGENT', 'PROGRESS', 'API_SPEC', 'ARCHITECTURE'])
    .optional(),
  projectId: z.string().uuid().optional(),
  userId: z.string().uuid().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})
