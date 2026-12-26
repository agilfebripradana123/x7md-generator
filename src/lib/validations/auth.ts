import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().trim().email('Email tidak valid').max(191),
  password: z.string().min(6, 'Password minimal 6 karakter').max(128),
})

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter').max(120),
  email: z.string().trim().email('Email tidak valid').max(191),
  password: z.string().min(8, 'Password minimal 8 karakter').max(128),
})

export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>
