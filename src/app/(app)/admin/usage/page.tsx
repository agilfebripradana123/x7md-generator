'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Activity, Cpu, Download, FolderKanban, Zap } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Badge, Card, EmptyState, Skeleton } from '@/components/ui/Display'
import { Select } from '@/components/ui/FormFields'
import { useToast } from '@/components/ui/Toast'

interface UsageStats {
  activeProjects: number
  tokens: { today: number; week: number; month: number }
  requests: { today: number; week: number; month: number }
  statusBreakdown?: Array<{ status: string; count: number }>
  topModels?: Array<{ provider: string; model: string; totalTokens: number; count: number }>
}

interface LlmConfigSummary {
  id: string
  name: string
  provider: string
  model: string
  isActive: boolean
}

interface UsageLogRow {
  id: string
  stage: string
  provider: string
  model: string
  totalTokens: number
  status: string
  createdAt: string
  user: { name: string; email: string } | null
  project: { name: string } | null
}

export default function AdminUsagePage() {
  const { showToast } = useToast()
  const [stats, setStats] = useState<UsageStats | null>(null)
  const [activeModel, setActiveModel] = useState<LlmConfigSummary | null>(null)
  const [logs, setLogs] = useState<UsageLogRow[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [stageFilter, setStageFilter] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' })
      if (statusFilter) params.set('status', statusFilter)
      if (stageFilter) params.set('stage', stageFilter)

      const [statsRes, logsRes, configsRes] = await Promise.all([
        fetch('/api/admin/usage'),
        fetch(`/api/admin/usage/logs?${params.toString()}`),
        fetch('/api/admin/llm-configs'),
      ])

      const [statsJson, logsJson, configsJson] = await Promise.all([
        statsRes.json(),
        logsRes.json(),
        configsRes.json(),
      ])

      if (statsJson.success) setStats(statsJson.data)
      if (logsJson.success) {
        setLogs(logsJson.data)
        setTotalPages(logsJson.meta?.totalPages ?? 1)
      }
      if (configsJson.success) {
        const active = (configsJson.data as LlmConfigSummary[]).find((c) => c.isActive) ?? null
        setActiveModel(active)
      }
    } catch {
      showToast('Gagal memuat data penggunaan', 'error')
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter, stageFilter, showToast])

  useEffect(() => {
    const t = setTimeout(() => {
      void loadData()
    }, 0)
    return () => clearTimeout(t)
  }, [loadData])

  function handleExportCsv() {
    if (logs.length === 0) return
    const header = 'Waktu,Proyek,Stage,Provider,Model,Tokens,Status\n'
    const rows = logs
      .map(
        (l) =>
          `"${new Date(l.createdAt).toLocaleString('id-ID')}","${l.project?.name || '-'}","${l.stage}","${l.provider}","${l.model}",${l.totalTokens},"${l.status}"`,
      )
      .join('\n')
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `usage-logs-page-${page}.csv`
    a.click()
    URL.revokeObjectURL(url)
    showToast('CSV berhasil diunduh', 'success')
  }

  const successCount = stats?.statusBreakdown?.find((s) => s.status === 'SUCCESS')?.count ?? 0
  const failedCount = stats?.statusBreakdown?.find((s) => s.status === 'FAILED')?.count ?? 0
  const totalStatus = successCount + failedCount
  const successPct = totalStatus > 0 ? Math.round((successCount / totalStatus) * 100) : 0
  const maxModelTokens = Math.max(1, ...(stats?.topModels?.map((m) => m.totalTokens) ?? [1]))

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">Penggunaan & Log</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Pantau konsumsi token, rasio keberhasilan, dan model LLM aktif
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={stageFilter}
            onChange={(e) => {
              setPage(1)
              setStageFilter(e.target.value)
            }}
          >
            <option value="">Semua Tahap</option>
            <option value="PRD">PRD</option>
            <option value="ERD">ERD</option>
            <option value="DESIGN">DESIGN</option>
            <option value="AGENT">AGENT</option>
            <option value="PROGRESS">PROGRESS</option>
          </Select>
          <Select
            value={statusFilter}
            onChange={(e) => {
              setPage(1)
              setStatusFilter(e.target.value)
            }}
          >
            <option value="">Semua Status</option>
            <option value="SUCCESS">Berhasil</option>
            <option value="FAILED">Gagal</option>
          </Select>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleExportCsv}
            disabled={logs.length === 0}
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </Button>
        </div>
      </div>

      {activeModel && (
        <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-brand-subtle)] text-[var(--color-brand)]">
              <Cpu className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs text-[var(--color-text-secondary)]">Model LLM Aktif</p>
              <p className="font-mono text-sm font-semibold text-[var(--color-text-primary)]">
                {activeModel.provider} / {activeModel.model}
              </p>
            </div>
          </div>
          <Link href="/admin/llm-configs">
            <Button variant="secondary" size="sm">
              Kelola Model
            </Button>
          </Link>
        </Card>
      )}

      {stats && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4">
              <div className="flex items-center justify-between text-xs text-[var(--color-text-secondary)]">
                <span>Proyek Aktif</span>
                <FolderKanban className="h-4 w-4 text-[var(--color-brand)]" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[var(--color-text-primary)]">
                {stats.activeProjects}
              </p>
            </Card>
            <Card className="p-4">
              <div className="flex items-center justify-between text-xs text-[var(--color-text-secondary)]">
                <span>Token Hari Ini</span>
                <Zap className="h-4 w-4 text-[var(--color-warning)]" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[var(--color-text-primary)]">
                {stats.tokens.today.toLocaleString('id-ID')}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--color-text-muted)]">
                {stats.requests.today} request
              </p>
            </Card>
            <Card className="p-4">
              <div className="flex items-center justify-between text-xs text-[var(--color-text-secondary)]">
                <span>Token 7 Hari</span>
                <Activity className="h-4 w-4 text-[var(--color-brand)]" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[var(--color-text-primary)]">
                {stats.tokens.week.toLocaleString('id-ID')}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--color-text-muted)]">
                {stats.requests.week} request
              </p>
            </Card>
            <Card className="p-4">
              <div className="flex items-center justify-between text-xs text-[var(--color-text-secondary)]">
                <span>Request Bulan Ini</span>
                <Badge tone={successPct >= 80 ? 'success' : 'warning'}>{successPct}% sukses</Badge>
              </div>
              <p className="mt-2 text-2xl font-bold text-[var(--color-text-primary)]">
                {stats.requests.month.toLocaleString('id-ID')}
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--color-text-muted)]">
                {successCount} berhasil • {failedCount} gagal
              </p>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="space-y-3 p-4">
              <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">
                Distribusi Token per Model
              </h2>
              {stats.topModels && stats.topModels.length > 0 ? (
                <div className="space-y-3">
                  {stats.topModels.map((m) => {
                    const widthPct = Math.max(4, Math.round((m.totalTokens / maxModelTokens) * 100))
                    return (
                      <div key={`${m.provider}-${m.model}`} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-medium text-[var(--color-text-primary)]">
                            {m.provider} / {m.model}
                          </span>
                          <span className="text-[var(--color-text-secondary)]">
                            {m.totalTokens.toLocaleString('id-ID')} token ({m.count}x)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-bg-tertiary)]">
                          <div
                            className="h-full rounded-full bg-[var(--color-brand)]"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="text-xs text-[var(--color-text-muted)]">Belum ada data model.</p>
              )}
            </Card>

            <Card className="space-y-3 p-4">
              <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">
                Rasio Keberhasilan Generasi
              </h2>
              <div className="space-y-2">
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--color-bg-tertiary)]">
                  {totalStatus > 0 && (
                    <>
                      <div
                        className="h-full bg-[var(--color-success)]"
                        style={{ width: `${successPct}%` }}
                      />
                      <div
                        className="h-full bg-[var(--color-error)]"
                        style={{ width: `${100 - successPct}%` }}
                      />
                    </>
                  )}
                </div>
                <div className="flex justify-between text-xs text-[var(--color-text-secondary)]">
                  <span>
                    Berhasil: {successCount} ({successPct}%)
                  </span>
                  <span>
                    Gagal: {failedCount} ({totalStatus > 0 ? 100 - successPct : 0}%)
                  </span>
                </div>
              </div>
            </Card>
          </div>
        </>
      )}

      {loading ? (
        <Card className="space-y-3 p-5">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </Card>
      ) : logs.length === 0 ? (
        <EmptyState
          title="Belum ada log penggunaan"
          description="Log pemanggilan LLM akan muncul di sini setelah ada generasi dokumen."
        />
      ) : (
        <>
          <Card className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-tertiary)] text-xs text-[var(--color-text-secondary)]">
                  <th className="px-4 py-3 font-semibold">Waktu</th>
                  <th className="px-4 py-3 font-semibold">Proyek</th>
                  <th className="px-4 py-3 font-semibold">Tahap</th>
                  <th className="px-4 py-3 font-semibold">Model</th>
                  <th className="px-4 py-3 font-semibold">Token</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id} className="border-b border-[var(--color-border)] last:border-0">
                    <td className="px-4 py-3 text-xs text-[var(--color-text-secondary)]">
                      {new Date(log.createdAt).toLocaleString('id-ID')}
                    </td>
                    <td className="px-4 py-3 text-[var(--color-text-primary)]">
                      {log.project?.name || '-'}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">{log.stage}</td>
                    <td className="px-4 py-3 font-mono text-xs">{log.model}</td>
                    <td className="px-4 py-3 text-xs">{log.totalTokens.toLocaleString('id-ID')}</td>
                    <td className="px-4 py-3">
                      <Badge status={log.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                Sebelumnya
              </Button>
              <span className="text-sm text-[var(--color-text-secondary)]">
                Halaman {page} dari {totalPages}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Berikutnya
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
