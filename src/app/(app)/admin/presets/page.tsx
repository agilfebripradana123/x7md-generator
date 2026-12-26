'use client'

import { useCallback, useEffect, useState } from 'react'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Badge, Card, EmptyState, Skeleton } from '@/components/ui/Display'
import { Input, Textarea } from '@/components/ui/FormFields'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'

interface PresetRow {
  id: string
  name: string
  description: string | null
  config: Record<string, unknown>
  isActive: boolean
  _count?: { projects: number }
}

export default function AdminPresetsPage() {
  const { showToast } = useToast()
  const [presets, setPresets] = useState<PresetRow[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<PresetRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<PresetRow | null>(null)
  const [saving, setSaving] = useState(false)

  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [configText, setConfigText] = useState(
    '{\n  "frontend": "Next.js",\n  "database": "MySQL"\n}',
  )
  const [isActive, setIsActive] = useState(true)

  const loadPresets = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/presets')
      const json = await res.json()
      if (json.success) {
        setPresets(json.data)
      } else {
        showToast(json.error?.message || 'Gagal memuat preset', 'error')
      }
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    const t = setTimeout(() => {
      void loadPresets()
    }, 0)
    return () => clearTimeout(t)
  }, [loadPresets])

  function openCreate() {
    setEditing(null)
    setName('')
    setDescription('')
    setConfigText(
      '{\n  "frontend": "Next.js",\n  "backend": "Next.js API",\n  "database": "MySQL + Prisma"\n}',
    )
    setIsActive(true)
    setModalOpen(true)
  }

  function openEdit(row: PresetRow) {
    setEditing(row)
    setName(row.name)
    setDescription(row.description ?? '')
    setConfigText(JSON.stringify(row.config, null, 2))
    setIsActive(row.isActive)
    setModalOpen(true)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    let parsedConfig: Record<string, unknown>
    try {
      parsedConfig = JSON.parse(configText)
    } catch {
      showToast('Format JSON config tidak valid', 'error')
      return
    }

    setSaving(true)
    try {
      const url = editing ? `/api/admin/presets/${editing.id}` : '/api/admin/presets'
      const method = editing ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description: description || null,
          config: parsedConfig,
          isActive,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        showToast(json.error?.message || 'Gagal menyimpan preset', 'error')
        return
      }
      showToast(editing ? 'Preset diperbarui' : 'Preset ditambahkan', 'success')
      setModalOpen(false)
      await loadPresets()
    } finally {
      setSaving(false)
    }
  }

  async function handleToggleActive(row: PresetRow) {
    const res = await fetch(`/api/admin/presets/${row.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !row.isActive }),
    })
    if (res.ok) {
      showToast(`Preset ${!row.isActive ? 'diaktifkan' : 'dinonaktifkan'}`, 'success')
      await loadPresets()
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    const res = await fetch(`/api/admin/presets/${deleteTarget.id}`, { method: 'DELETE' })
    const json = await res.json()
    if (!res.ok) {
      showToast(json.error?.message || 'Gagal menghapus preset', 'error')
      setDeleteTarget(null)
      return
    }
    showToast('Preset dihapus', 'success')
    setDeleteTarget(null)
    await loadPresets()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">
            Tech Stack Presets
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Kelola template stack default untuk proyek baru
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Tambah Preset
        </Button>
      </div>

      {loading ? (
        <Card className="space-y-3 p-5">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </Card>
      ) : presets.length === 0 ? (
        <EmptyState
          title="Belum ada preset"
          description="Tambahkan preset tech stack pertama untuk memudahkan user."
          action={<Button onClick={openCreate}>Tambah Preset</Button>}
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-tertiary)] text-xs text-[var(--color-text-secondary)]">
                <th className="px-4 py-3 font-semibold">Nama</th>
                <th className="px-4 py-3 font-semibold">Deskripsi</th>
                <th className="px-4 py-3 font-semibold">Dipakai</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {presets.map((row) => (
                <tr
                  key={row.id}
                  className="hover:bg-[var(--color-bg-tertiary)]/50 border-b border-[var(--color-border)] transition-colors last:border-0"
                >
                  <td className="px-4 py-3 font-medium text-[var(--color-text-primary)]">
                    {row.name}
                  </td>
                  <td className="max-w-xs truncate px-4 py-3 text-[var(--color-text-secondary)]">
                    {row.description || '-'}
                  </td>
                  <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                    {row._count?.projects ?? 0} proyek
                  </td>
                  <td className="px-4 py-3">
                    <button type="button" onClick={() => handleToggleActive(row)}>
                      <Badge tone={row.isActive ? 'success' : 'neutral'}>
                        {row.isActive ? 'Aktif' : 'Nonaktif'}
                      </Badge>
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(row)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(row)}>
                        <Trash2 className="h-3.5 w-3.5 text-[var(--color-error)]" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Preset' : 'Tambah Preset'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Nama Preset"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            label="Deskripsi"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <Textarea
            label="Konfigurasi Stack (JSON)"
            required
            className="font-mono text-xs"
            value={configText}
            onChange={(e) => setConfigText(e.target.value)}
          />
          <label className="flex items-center gap-2 text-sm text-[var(--color-text-primary)]">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            Aktif
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={saving}>
              Simpan
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Hapus Preset"
      >
        <p className="text-sm text-[var(--color-text-secondary)]">
          Hapus preset <strong>{deleteTarget?.name}</strong>?
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
            Batal
          </Button>
          <Button variant="danger" onClick={handleDelete}>
            Hapus
          </Button>
        </div>
      </Modal>
    </div>
  )
}
