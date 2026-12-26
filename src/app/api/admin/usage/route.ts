import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { requireAdmin } from '@/lib/auth/guards'

export async function GET() {
  const { response } = await requireAdmin()
  if (response) return response

  const now = new Date()
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const startOfWeek = new Date(startOfDay)
  startOfWeek.setDate(startOfWeek.getDate() - 7)
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

  const [activeProjects, todayAgg, weekAgg, monthAgg, statusCounts, topModels] = await Promise.all([
    prisma.project.count({ where: { deletedAt: null } }),
    prisma.llmUsageLog.aggregate({
      where: { createdAt: { gte: startOfDay } },
      _sum: { totalTokens: true },
      _count: { id: true },
    }),
    prisma.llmUsageLog.aggregate({
      where: { createdAt: { gte: startOfWeek } },
      _sum: { totalTokens: true },
      _count: { id: true },
    }),
    prisma.llmUsageLog.aggregate({
      where: { createdAt: { gte: startOfMonth } },
      _sum: { totalTokens: true },
      _count: { id: true },
    }),
    prisma.llmUsageLog.groupBy({
      by: ['status'],
      _count: { id: true },
    }),
    prisma.llmUsageLog.groupBy({
      by: ['provider', 'model'],
      _sum: { totalTokens: true },
      _count: { id: true },
      orderBy: { _sum: { totalTokens: 'desc' } },
      take: 5,
    }),
  ])

  return NextResponse.json({
    success: true,
    data: {
      activeProjects,
      tokens: {
        today: todayAgg._sum.totalTokens ?? 0,
        week: weekAgg._sum.totalTokens ?? 0,
        month: monthAgg._sum.totalTokens ?? 0,
      },
      requests: {
        today: todayAgg._count.id,
        week: weekAgg._count.id,
        month: monthAgg._count.id,
      },
      statusBreakdown: statusCounts.map((s) => ({
        status: s.status,
        count: s._count.id,
      })),
      topModels: topModels.map((m) => ({
        provider: m.provider,
        model: m.model,
        totalTokens: m._sum.totalTokens ?? 0,
        count: m._count.id,
      })),
    },
  })
}
