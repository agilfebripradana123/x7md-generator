import { z } from 'zod'

export const documentTypeEnum = z.enum([
  'PRD',
  'ERD',
  'DESIGN',
  'AGENT',
  'PROGRESS',
  'API_SPEC',
  'ARCHITECTURE',
])

export const generateDocumentSchema = z.object({
  stage: documentTypeEnum.optional(),
})

export const editDocumentContentSchema = z.object({
  content: z.string().min(1, 'Konten dokumen tidak boleh kosong').max(500000),
})

export const restoreDocumentVersionSchema = z.object({
  versionNumber: z.coerce.number().int().min(1),
})
