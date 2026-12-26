'use client'

import { useCallback, useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Badge, Card, EmptyState, Skeleton } from '@/components/ui/Display'
import { Input, Textarea } from '@/components/ui/FormFields'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'

interface LlmConfigRow {
  id: string
  name: string
  provider: string
  model: string
  params: Record<string, unknown> | null
  isActive: boolean
  hasStoredApiKey?: boolean
  apiKeyMask?: string | null
  hasEnvApiKey?: boolean
}

export default function AdminLlmConfigsPage() {
  const { showToast } = useToast()
  const [configs, setConfigs] = useState<LlmConfigRow[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<LlmConfigRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<LlmConfigRow | null>(null)
  const [saving, setSaving] = useState(false)

  const [name, setName] = useState('')
  const [provider, setProvider] = useState('OPENAI_COMPATIBLE')
  const [model, setModel] = useState('bansossss')
  const [paramsText, setParamsText] = useState(
    '{\n  "baseUrl": "http://127.0.0.1:20128/v1",\n  "apiKeyEnvName": "NINEROUTER_API_KEY",\n  "temperature": 0.3\n}',
  )
  const [apiKey, setApiKey] = useState('')
  const [showApiKey, setShowApiKey] = useState(false)
  const [clearApiKey, setClearApiKey] = useState(false)
  const [isActive, setIsActive] = useState(false)

  const loadConfigs = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/admin/llm-configs')
      const text = await res.text()
      const json = text ? JSON.parse(text) : null
      if (res.ok && json?.success) {
        setConfigs(json.data)
      } else {
        showToast(json?.error?.message || `Gagal memuat LLM config (${res.status})`, 'error')
      }
    } catch {
      showToast('Gagal terhubung ke server saat memuat LLM config', 'error')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    const t = setTimeout(() => {
      void loadConfigs()
    }, 0)
    return () => clearTimeout(t)
  }, [loadConfigs])

  function openCreate() {
    setEditing(null)
    setName('')
    setProvider('OPENAI_COMPATIBLE')
    setModel('bansossss')
    setParamsText(
      '{\n  "baseUrl": "http://127.0.0.1:20128/v1",\n  "apiKeyEnvName": "NINEROUTER_API_KEY",\n  "temperature": 0.3\n}',
    )
    setApiKey('')
    setShowApiKey(false)
    setClearApiKey(false)
    setIsActive(false)
    setModalOpen(true)
  }

  function openEdit(row: LlmConfigRow) {
    setEditing(row)
    setName(row.name)
    setProvider(row.provider)
    setModel(row.model)
    setParamsText(JSON.stringify(row.params ?? {}, null, 2))
    setApiKey('')
    setShowApiKey(false)
    setClearApiKey(false)
    setIsActive(row.isActive)
    setModalOpen(true)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    let parsedParams: Record<string, unknown> | null = null
    if (paramsText.trim()) {
      try {
        parsedParams = JSON.parse(paramsText)
      } catch {
        showToast('Format JSON params tidak valid', 'error')
        return
      }
    }

    setSaving(true)
    try {
      const url = editing ? `/api/admin/llm-configs/${editing.id}` : '/api/admin/llm-configs'
      const method = editing ? 'PATCH' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          provider,
          model,
          params: parsedParams,
          ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
          ...(editing && clearApiKey ? { clearApiKey: true } : {}),
          isActive,
        }),
      })
      const json = await res.json()
      if (!res.ok) {
        showToast(json.error?.message || 'Gagal menyimpan konfigurasi', 'error')
        return
      }
      showToast(editing ? 'Konfigurasi diperbarui' : 'Konfigurasi ditambahkan', 'success')
      setModalOpen(false)
      await loadConfigs()
    } finally {
      setSaving(false)
    }
  }

  async function handleActivate(id: string) {
    const res = await fetch(`/api/admin/llm-configs/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: true }),
    })
    if (res.ok) {
      showToast('Konfigurasi diaktifkan', 'success')
      await loadConfigs()
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    const res = await fetch(`/api/admin/llm-configs/${deleteTarget.id}`, { method: 'DELETE' })
    const json = await res.json()
    if (!res.ok) {
      showToast(json.error?.message || 'Gagal menghapus konfigurasi', 'error')
      setDeleteTarget(null)
      return
    }
    showToast('Konfigurasi dihapus', 'success')
    setDeleteTarget(null)
    await loadConfigs()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">LLM Configs</h1>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Kelola provider dan model LLM (mendukung 9router lokal & model kustom)
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Tambah Config
        </Button>
      </div>

      {loading ? (
        <Card className="space-y-3 p-5">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </Card>
      ) : configs.length === 0 ? (
        <EmptyState
          title="Belum ada LLM config"
          description="Tambahkan konfigurasi provider/model LLM."
          action={<Button onClick={openCreate}>Tambah Config</Button>}
        />
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-tertiary)] text-xs text-[var(--color-text-secondary)]">
                <th className="px-4 py-3 font-semibold">Nama</th>
                <th className="px-4 py-3 font-semibold">Provider</th>
                <th className="px-4 py-3 font-semibold">Model</th>
                <th className="px-4 py-3 font-semibold">API Key</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {configs.map((row) => (
                <tr
                  key={row.id}
                  className="hover:bg-[var(--color-bg-tertiary)]/50 border-b border-[var(--color-border)] transition-colors last:border-0"
                >
                  <td className="px-4 py-3 font-medium text-[var(--color-text-primary)]">
                    {row.name}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[var(--color-text-secondary)]">
                    {row.provider}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[var(--color-text-primary)]">
                    {row.model}
                  </td>
                  <td className="px-4 py-3">
                    {row.hasStoredApiKey ? (
                      <Badge tone="brand">DB: {row.apiKeyMask || '••••'}</Badge>
                    ) : row.hasEnvApiKey ? (
                      <Badge tone="success">ENV</Badge>
                    ) : (
                      <Badge tone="neutral">Belum diatur</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={row.isActive ? 'success' : 'neutral'}>
                      {row.isActive ? 'Aktif' : 'Nonaktif'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1">
                      {!row.isActive && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleActivate(row.id)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Aktifkan
                        </Button>
                      )}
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
        title={editing ? 'Edit LLM Config' : 'Tambah LLM Config'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input label="Nama" required value={name} onChange={(e) => setName(e.target.value)} />
          <Input
            label="Provider"
            required
            value={provider}
            onChange={(e) => setProvider(e.target.value)}
          />
          <Input
            label="Model"
            required
            value={model}
            onChange={(e) => setModel(e.target.value)}
            hint="Contoh: bansossss, gpt-4o-mini"
          />
          <div className="space-y-1.5">
            <Input
              label="API Key (Opsional, dienkripsi AES-256-GCM)"
              type={showApiKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={
                editing?.hasStoredApiKey
                  ? `Tersimpan: ${editing.apiKeyMask} — kosongkan jika tidak diganti`
                  : 'sk-...'
              }
            />
            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => setShowApiKey((v) => !v)}
                className="text-[var(--color-brand)] hover:underline"
              >
                {showApiKey ? 'Sembunyikan' : 'Lihat'} API key
              </button>
              {editing?.hasStoredApiKey && (
                <label className="flex items-center gap-1.5 text-[var(--color-error)]">
                  <input
                    type="checkbox"
                    checked={clearApiKey}
                    onChange={(e) => setClearApiKey(e.target.checked)}
                  />
                  Hapus API key tersimpan
                </label>
              )}
            </div>
          </div>
          <Textarea
            label="Params (JSON)"
            className="font-mono text-xs"
            value={paramsText}
            onChange={(e) => setParamsText(e.target.value)}
          />
          <label className="flex items-center gap-2 text-sm text-[var(--color-text-primary)]">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            Jadikan aktif (otomatis menonaktifkan config lain)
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
        title="Hapus LLM Config"
      >
        <p className="text-sm text-[var(--color-text-secondary)]">
          Hapus konfigurasi <strong>{deleteTarget?.name}</strong>?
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
