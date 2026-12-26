'use client'

import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Badge, Card, EmptyState, Skeleton } from '@/components/ui/Display'
import { Select } from '@/components/ui/FormFields'
import { useToast } from '@/components/ui/Toast'

interface UsageStats {
  activeProjects: number
  tokens: { today: number; week: number; month: number }
  requests: { today: number; week: number; month: number }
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
  const [logs, setLogs] = useState<UsageLogRow[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  const loadData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '15' })
      if (statusFilter) params.set('status', statusFilter)

      const [statsRes, logsRes] = await Promise.all([
        fetch('/api/admin/usage'),
        fetch(`/api/admin/usage/logs?${params.toString()}`),
      ])

      const [statsJson, logsJson] = await Promise.all([statsRes.json(), logsRes.json()])
      if (statsJson.success) setStats(statsJson.data)
      if (logsJson.success) {
        setLogs(logsJson.data)
        setTotalPages(logsJson.meta?.totalPages ?? 1)
      }
    } catch {
      showToast('Gagal memuat data usage', 'error')
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter, showToast])

  useEffect(() => {
    const t = setTimeout(() => {
      void loadData()
    }, 0)
    return () => clearTimeout(t)
  }, [loadData])

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">Usage & Logs</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Pantau konsumsi token dan riwayat generasi LLM
          </p>
        </div>
        <div className="w-48">
          <Select
            value={statusFilter}
            onChange={(e) => {
              setPage(1)
              setStatusFilter(e.target.value)
            }}
          >
            <option value="">Semua Status</option>
            <option value="SUCCESS">SUCCESS</option>
            <option value="FAILED">FAILED</option>
          </Select>
        </div>
      </div>

      {stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="p-4">
            <p className="text-xs text-[var(--color-text-secondary)]">Proyek Aktif</p>
            <p className="mt-1 text-2xl font-bold text-[var(--color-text-primary)]">
              {stats.activeProjects}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-[var(--color-text-secondary)]">Token Hari Ini</p>
            <p className="mt-1 text-2xl font-bold text-[var(--color-text-primary)]">
              {stats.tokens.today.toLocaleString('id-ID')}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-[var(--color-text-secondary)]">Token 7 Hari</p>
            <p className="mt-1 text-2xl font-bold text-[var(--color-text-primary)]">
              {stats.tokens.week.toLocaleString('id-ID')}
            </p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-[var(--color-text-secondary)]">Request Bulan Ini</p>
            <p className="mt-1 text-2xl font-bold text-[var(--color-text-primary)]">
              {stats.requests.month.toLocaleString('id-ID')}
            </p>
          </Card>
        </div>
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
                  <th className="px-4 py-3 font-semibold">Stage</th>
                  <th className="px-4 py-3 font-semibold">Model</th>
                  <th className="px-4 py-3 font-semibold">Tokens</th>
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
                      <Badge status={log.status}>{log.status}</Badge>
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
