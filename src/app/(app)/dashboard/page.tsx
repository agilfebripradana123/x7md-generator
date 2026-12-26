'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Plus, Search, Trash2, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Badge, Card, EmptyState, Skeleton } from '@/components/ui/Display'
import { Input, Select } from '@/components/ui/FormFields'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'

interface ProjectItem {
  id: string
  name: string
  description: string
  status: string
  updatedAt: string
  techStackPreset: { id: string; name: string } | null
  documents: Array<{ id: string; type: string; status: string }>
}

export default function DashboardPage() {
  const { showToast } = useToast()
  const [projects, setProjects] = useState<ProjectItem[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [deleteTarget, setDeleteTarget] = useState<ProjectItem | null>(null)
  const [deleting, setDeleting] = useState(false)

  const fetchProjects = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ page: String(page), limit: '9' })
      if (search.trim()) params.set('search', search.trim())
      if (statusFilter) params.set('status', statusFilter)

      const res = await fetch(`/api/projects?${params.toString()}`)
      const json = await res.json()
      if (json.success) {
        setProjects(json.data)
        setTotalPages(json.meta?.totalPages ?? 1)
      }
    } catch {
      showToast('Gagal memuat daftar proyek', 'error')
    } finally {
      setLoading(false)
    }
  }, [page, search, statusFilter, showToast])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProjects()
    }, 300)
    return () => clearTimeout(timer)
  }, [fetchProjects])

  async function handleDelete() {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/projects/${deleteTarget.id}`, { method: 'DELETE' })
      if (!res.ok) {
        showToast('Gagal menghapus proyek', 'error')
        return
      }
      showToast(`Proyek "${deleteTarget.name}" dihapus`, 'success')
      setDeleteTarget(null)
      fetchProjects()
    } catch {
      showToast('Terjadi kesalahan saat menghapus', 'error')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">Proyek Saya</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Kelola brief dan pipeline dokumentasi AI-ready Anda
          </p>
        </div>
        <Link href="/projects/new">
          <Button>
            <Plus className="h-4 w-4" />
            Proyek Baru
          </Button>
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[var(--color-text-muted)]" />
          <Input
            value={search}
            onChange={(e) => {
              setPage(1)
              setSearch(e.target.value)
            }}
            placeholder="Cari nama atau deskripsi proyek..."
            className="pl-9"
          />
        </div>
        <Select
          value={statusFilter}
          onChange={(e) => {
            setPage(1)
            setStatusFilter(e.target.value)
          }}
        >
          <option value="">Semua Status</option>
          <option value="DRAFT">Draf</option>
          <option value="CLARIFYING">Klarifikasi</option>
          <option value="GENERATING">Membuat</option>
          <option value="REVIEWING">Ditinjau</option>
          <option value="COMPLETED">Selesai</option>
        </Select>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Card key={idx} className="space-y-3 p-5">
              <Skeleton className="h-5 w-2/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-8 w-full" />
            </Card>
          ))}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          title="Belum ada proyek"
          description="Mulai dengan membuat proyek baru dan isi brief untuk menghasilkan paket dokumentasi x7md."
          action={
            <Link href="/projects/new">
              <Button>
                <Plus className="h-4 w-4" />
                Buat Proyek Baru
              </Button>
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => {
              const approvedCount = project.documents.filter((d) => d.status === 'APPROVED').length
              return (
                <Card
                  key={project.id}
                  className="flex flex-col justify-between p-5 transition-colors hover:border-[var(--color-border-strong)]"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="line-clamp-1 text-base font-semibold text-[var(--color-text-primary)]">
                        {project.name}
                      </h2>
                      <Badge status={project.status}>{project.status}</Badge>
                    </div>
                    <p className="line-clamp-2 text-sm text-[var(--color-text-secondary)]">
                      {project.description}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-muted)]">
                      <span>{project.techStackPreset?.name || 'Custom Stack'}</span>
                      <span>•</span>
                      <span>
                        {approvedCount}/{project.documents.length} disetujui
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[var(--color-border)] pt-3">
                    <Link
                      href={`/projects/${project.id}/workspace`}
                      className="inline-flex items-center gap-1 text-sm font-medium text-[var(--color-brand)] hover:underline"
                    >
                      Buka Workspace
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(project)}
                      className="rounded p-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-error-subtle)] hover:text-[var(--color-error)]"
                      aria-label={`Hapus ${project.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </Card>
              )
            })}
          </div>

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

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Hapus Proyek"
      >
        <p className="text-sm text-[var(--color-text-secondary)]">
          Yakin ingin menghapus proyek{' '}
          <strong className="text-[var(--color-text-primary)]">{deleteTarget?.name}</strong>?
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
            Batal
          </Button>
          <Button variant="danger" loading={deleting} onClick={handleDelete}>
            Hapus
          </Button>
        </div>
      </Modal>
    </div>
  )
}
