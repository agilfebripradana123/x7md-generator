'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Display'
import { Input, Select, Textarea } from '@/components/ui/FormFields'
import { useToast } from '@/components/ui/Toast'

export interface PresetOption {
  id: string
  name: string
  description: string | null
  config: unknown
}

export function NewProjectForm({ presets }: { presets: PresetOption[] }) {
  const router = useRouter()
  const { showToast } = useToast()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [techStackPresetId, setTechStackPresetId] = useState(presets[0]?.id ?? '')
  const [problemStatement, setProblemStatement] = useState('')
  const [targetUsers, setTargetUsers] = useState('')
  const [coreFeatures, setCoreFeatures] = useState('')
  const [constraints, setConstraints] = useState('')
  const [loading, setLoading] = useState(false)

  const selectedPreset = presets.find((p) => p.id === techStackPresetId)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description,
          techStackPresetId: techStackPresetId || null,
          problemStatement: problemStatement || null,
          targetUsers: targetUsers || null,
          coreFeatures: coreFeatures || null,
          constraints: constraints || null,
        }),
      })

      const json = await res.json()
      if (!res.ok) {
        showToast(json.error?.message || 'Gagal membuat proyek', 'error')
        return
      }

      showToast('Proyek berhasil dibuat', 'success')
      router.push(`/projects/${json.data.id}/workspace`)
    } catch {
      showToast('Terjadi kesalahan jaringan', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card className="space-y-4 p-6">
        <Input
          id="name"
          label="Nama Proyek"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Contoh: Sistem Manajemen Inventaris Gudang"
        />

        <Textarea
          id="description"
          label="Deskripsi Proyek"
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Jelaskan tujuan utama dan gambaran umum aplikasi..."
        />

        <Select
          id="preset"
          label="Tech Stack Preset"
          value={techStackPresetId}
          onChange={(e) => setTechStackPresetId(e.target.value)}
        >
          <option value="">Custom / Belum ditentukan</option>
          {presets.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {preset.name}
            </option>
          ))}
        </Select>

        {selectedPreset && (
          <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-tertiary)] p-3 text-xs text-[var(--color-text-secondary)]">
            <p className="font-medium text-[var(--color-text-primary)]">
              {selectedPreset.description}
            </p>
            <pre className="mt-1.5 overflow-x-auto font-mono">
              {JSON.stringify(selectedPreset.config, null, 2)}
            </pre>
          </div>
        )}
      </Card>

      <Card className="space-y-4 p-6">
        <h2 className="text-base font-semibold text-[var(--color-text-primary)]">
          Detail Brief (Opsional)
        </h2>
        <Textarea
          id="problemStatement"
          label="Masalah yang Diselesaikan"
          value={problemStatement}
          onChange={(e) => setProblemStatement(e.target.value)}
          placeholder="Masalah utama user saat ini..."
        />
        <Textarea
          id="targetUsers"
          label="Target Pengguna & Role"
          value={targetUsers}
          onChange={(e) => setTargetUsers(e.target.value)}
          placeholder="Admin, Staff Gudang, Manager..."
        />
        <Textarea
          id="coreFeatures"
          label="Fitur Inti"
          value={coreFeatures}
          onChange={(e) => setCoreFeatures(e.target.value)}
          placeholder="1. Manajemen stok&#10;2. Laporan mutasi barang..."
        />
        <Textarea
          id="constraints"
          label="Batasan Teknis / Bisnis"
          value={constraints}
          onChange={(e) => setConstraints(e.target.value)}
          placeholder="Harus berjalan di server lokal, deadline 2 minggu..."
        />
      </Card>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={() => router.push('/dashboard')}>
          Batal
        </Button>
        <Button type="submit" loading={loading}>
          Buat Proyek & Lanjut ke Workspace
        </Button>
      </div>
    </form>
  )
}
