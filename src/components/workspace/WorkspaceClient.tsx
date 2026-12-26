'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  History,
  Lock,
  Play,
  RefreshCw,
  RotateCcw,
  Save,
  Square,
} from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Display'
import { Modal } from '@/components/ui/Modal'
import { useToast } from '@/components/ui/Toast'
import { MarkdownPreview } from '@/components/workspace/MarkdownPreview'

interface DocItem {
  id: string
  type: 'PRD' | 'ERD' | 'DESIGN' | 'AGENT' | 'PROGRESS'
  status: 'PENDING' | 'DRAFT' | 'APPROVED'
  latestVersionNumber: number
  sortOrder: number
}

interface ProjectData {
  id: string
  name: string
  description: string
  status: string
  documents: DocItem[]
}

interface VersionItem {
  id: string
  versionNumber: number
  source: string
  createdAt: string
  createdBy: { id: string; name: string } | null
}

export function WorkspaceClient({ projectId }: { projectId: string }) {
  const { showToast } = useToast()
  const [project, setProject] = useState<ProjectData | null>(null)
  const [activeDocId, setActiveDocId] = useState<string>('')
  const [content, setContent] = useState('')
  const [savedContent, setSavedContent] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [saving, setSaving] = useState(false)
  const [approving, setApproving] = useState(false)
  const [mobileTab, setMobileTab] = useState<'editor' | 'preview'>('editor')
  const [historyOpen, setHistoryOpen] = useState(false)
  const [versions, setVersions] = useState<VersionItem[]>([])
  const [restoreTarget, setRestoreTarget] = useState<number | null>(null)
  const [errorBanner, setErrorBanner] = useState<string>('')
  const [previewContent, setPreviewContent] = useState<string>('')
  const [descExpanded, setDescExpanded] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const editorRef = useRef<HTMLTextAreaElement | null>(null)
  const previewContainerRef = useRef<HTMLDivElement | null>(null)

  const loadProject = useCallback(async () => {
    const res = await fetch(`/api/projects/${projectId}`)
    const json = await res.json()
    if (!json.success) {
      showToast(json.error?.message || 'Gagal memuat proyek', 'error')
      return
    }
    setProject(json.data)
    setActiveDocId((prev) => prev || json.data.documents[0]?.id || '')
  }, [projectId, showToast])

  const loadActiveDocumentContent = useCallback(
    async (doc: DocItem) => {
      if (doc.latestVersionNumber === 0) {
        setContent('')
        setSavedContent('')
        return
      }
      const res = await fetch(
        `/api/projects/${projectId}/documents/${doc.id}/versions/${doc.latestVersionNumber}`,
      )
      const json = await res.json()
      if (json.success) {
        const text = json.data.version?.content ?? ''
        setContent(text)
        setSavedContent(text)
      }
    },
    [projectId],
  )

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadProject()
    }, 0)
    return () => clearTimeout(timer)
  }, [loadProject])

  const activeDoc = project?.documents.find((d) => d.id === activeDocId) ?? null

  useEffect(() => {
    if (!activeDoc) return
    const timer = setTimeout(() => {
      void loadActiveDocumentContent(activeDoc)
    }, 0)
    return () => clearTimeout(timer)
  }, [activeDoc, loadActiveDocumentContent])

  const isDirty = content !== savedContent

  useEffect(() => {
    const delay = streaming ? 150 : 0
    const timer = setTimeout(() => {
      setPreviewContent(content)
      if (streaming) {
        if (editorRef.current) {
          editorRef.current.scrollTop = editorRef.current.scrollHeight
        }
        if (previewContainerRef.current) {
          previewContainerRef.current.scrollTop = previewContainerRef.current.scrollHeight
        }
      }
    }, delay)
    return () => clearTimeout(timer)
  }, [content, streaming])

  const handleSaveManual = useCallback(async () => {
    if (!activeDoc || !isDirty || streaming) return
    setSaving(true)
    try {
      const res = await fetch(`/api/projects/${projectId}/documents/${activeDoc.id}/content`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      })
      const json = await res.json()
      if (!res.ok) {
        showToast(json.error?.message || 'Gagal menyimpan', 'error')
        return
      }
      setSavedContent(content)
      showToast('Perubahan disimpan', 'success')
      await loadProject()
    } catch {
      showToast('Gagal menyimpan perubahan', 'error')
    } finally {
      setSaving(false)
    }
  }, [activeDoc, content, isDirty, loadProject, projectId, showToast, streaming])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        handleSaveManual()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleSaveManual])

  async function runSseStream(url: string, body?: unknown) {
    if (!activeDoc) return
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller

    setStreaming(true)
    setContent('')

    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: body ? JSON.stringify(body) : undefined,
      })

      if (!res.ok || !res.body) {
        const err = await res.json().catch(() => null)
        showToast(err?.error?.message || 'Gagal memulai generasi', 'error')
        return
      }

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let currentEvent = 'message'

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        for (const rawLine of lines) {
          const line = rawLine.trim()
          if (line.startsWith('event:')) {
            currentEvent = line.slice(6).trim()
          } else if (line.startsWith('data:')) {
            const payloadStr = line.slice(5).trim()
            try {
              const payload = JSON.parse(payloadStr) as { text?: string; message?: string }
              if (currentEvent === 'chunk' && payload.text) {
                setContent((prev) => prev + payload.text)
              } else if (currentEvent === 'error') {
                const msg = payload.message || 'Generasi gagal'
                setErrorBanner(msg)
                showToast(msg, 'error')
              } else if (currentEvent === 'done') {
                setErrorBanner('')
                showToast('Generasi selesai', 'success')
              }
            } catch {
              // ignore malformed SSE payload
            }
          }
        }
      }

      await loadProject()
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        showToast('Generasi dihentikan', 'info')
      } else {
        showToast('Koneksi streaming terputus', 'error')
      }
    } finally {
      setStreaming(false)
    }
  }

  async function handleApprove() {
    if (!activeDoc) return
    setApproving(true)
    try {
      const res = await fetch(`/api/projects/${projectId}/documents/${activeDoc.id}/approve`, {
        method: 'POST',
      })
      const json = await res.json()
      if (!res.ok) {
        showToast(json.error?.message || 'Gagal approve dokumen', 'error')
        return
      }
      showToast(`${activeDoc.type} disetujui`, 'success')
      await loadProject()
      if (project) {
        const currentIdx = project.documents.findIndex((d) => d.id === activeDoc.id)
        const nextDoc = currentIdx >= 0 ? project.documents[currentIdx + 1] : null
        if (nextDoc) {
          setActiveDocId(nextDoc.id)
        }
      }
    } finally {
      setApproving(false)
    }
  }

  async function openHistory() {
    if (!activeDoc) return
    setHistoryOpen(true)
    const res = await fetch(`/api/projects/${projectId}/documents/${activeDoc.id}/versions`)
    const json = await res.json()
    if (json.success) {
      setVersions(json.data.versions)
    }
  }

  async function handleRestore(versionNumber: number) {
    if (!activeDoc) return
    const res = await fetch(`/api/projects/${projectId}/documents/${activeDoc.id}/restore`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ versionNumber }),
    })
    if (res.ok) {
      showToast(`Versi v${versionNumber} dipulihkan`, 'success')
      setRestoreTarget(null)
      setHistoryOpen(false)
      await loadProject()
    } else {
      showToast('Gagal memulihkan versi', 'error')
    }
  }

  async function handleCopyPrompt() {
    const res = await fetch(`/api/projects/${projectId}/initial-prompt`)
    const json = await res.json()
    if (json.success) {
      await navigator.clipboard.writeText(json.data.prompt)
      showToast('Initial prompt disalin ke clipboard', 'success')
    }
  }

  async function handleExportZip() {
    const res = await fetch(`/api/projects/${projectId}/export`, { method: 'POST' })
    if (!res.ok) {
      showToast('Gagal export ZIP', 'error')
      return
    }
    const blob = await res.blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${project?.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'x7md'}.zip`
    a.click()
    URL.revokeObjectURL(url)
    showToast('Export ZIP berhasil', 'success')
  }

  if (!project) {
    return (
      <Card className="p-8 text-center text-sm text-[var(--color-text-secondary)]">
        Memuat workspace proyek...
      </Card>
    )
  }

  const activeIdx = project.documents.findIndex((d) => d.id === activeDoc?.id)
  const prevDoc = activeIdx > 0 ? project.documents[activeIdx - 1] : null
  const isLocked = Boolean(prevDoc && prevDoc.status !== 'APPROVED')
  const approvedCount = project.documents.filter((d) => d.status === 'APPROVED').length

  return (
    <div className="space-y-4">
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-[var(--color-text-primary)] sm:text-2xl">
                {project.name}
              </h1>
              <span className="border-[var(--color-brand)]/20 inline-flex items-center rounded-[var(--radius-full)] border bg-[var(--color-brand-subtle)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-brand)]">
                {approvedCount}/{project.documents.length} Disetujui
              </span>
            </div>
            <p
              className={`text-sm leading-relaxed text-[var(--color-text-secondary)] ${
                descExpanded ? '' : 'line-clamp-2'
              }`}
            >
              {project.description}
            </p>
            {project.description.length > 140 && (
              <button
                type="button"
                onClick={() => setDescExpanded((v) => !v)}
                className="text-xs font-medium text-[var(--color-brand)] hover:underline"
              >
                {descExpanded ? 'Sembunyikan' : 'Lihat selengkapnya'}
              </button>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <Button variant="secondary" size="sm" onClick={handleCopyPrompt}>
              <Copy className="h-3.5 w-3.5" />
              Salin Prompt
            </Button>
            <Button size="sm" onClick={handleExportZip}>
              <Download className="h-3.5 w-3.5" />
              Unduh .zip
            </Button>
          </div>
        </div>
      </Card>

      <div className="overflow-x-auto pb-1">
        <div className="flex min-w-max items-center">
          {project.documents.map((doc, idx) => {
            const locked = idx > 0 && project.documents[idx - 1].status !== 'APPROVED'
            const selected = doc.id === activeDoc?.id
            const approved = doc.status === 'APPROVED'
            const isDraft = doc.status === 'DRAFT'

            return (
              <div key={doc.id} className="flex items-center">
                <button
                  type="button"
                  onClick={() => {
                    setErrorBanner('')
                    setActiveDocId(doc.id)
                  }}
                  title={
                    locked
                      ? `Setujui ${project.documents[idx - 1].type} terlebih dahulu`
                      : `Buka ${doc.type}`
                  }
                  className={`group flex items-center gap-2.5 rounded-[var(--radius-lg)] border px-3.5 py-2 text-left transition-all ${
                    selected
                      ? 'ring-[var(--color-brand)]/20 border-[var(--color-brand)] bg-[var(--color-brand-subtle)] shadow-[var(--shadow-sm)] ring-2'
                      : approved
                        ? 'border-[var(--color-success)]/40 bg-[var(--color-bg-secondary)] hover:border-[var(--color-success)]'
                        : 'border-[var(--color-border)] bg-[var(--color-bg-secondary)] hover:bg-[var(--color-bg-tertiary)]'
                  }`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      approved
                        ? 'bg-[var(--color-success)] text-white'
                        : selected
                          ? 'bg-[var(--color-brand)] text-white'
                          : isDraft
                            ? 'bg-[var(--color-warning)] text-white'
                            : 'bg-[var(--color-bg-tertiary)] text-[var(--color-text-muted)]'
                    }`}
                  >
                    {approved ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : locked ? (
                      <Lock className="h-3 w-3" />
                    ) : (
                      idx + 1
                    )}
                  </span>
                  <div className="flex flex-col">
                    <span
                      className={`text-xs font-semibold ${
                        selected ? 'text-[var(--color-brand)]' : 'text-[var(--color-text-primary)]'
                      }`}
                    >
                      {doc.type}
                    </span>
                    <span className="text-[10px] text-[var(--color-text-secondary)]">
                      {approved ? 'Disetujui' : isDraft ? 'Draf' : locked ? 'Terkunci' : 'Menunggu'}
                    </span>
                  </div>
                </button>
                {idx < project.documents.length - 1 && (
                  <div
                    className={`mx-1.5 h-0.5 w-6 rounded-full ${
                      approved ? 'bg-[var(--color-success)]' : 'bg-[var(--color-border)]'
                    }`}
                  />
                )}
              </div>
            )
          })}
        </div>
      </div>

      {isLocked && prevDoc && (
        <div className="border-[var(--color-warning)]/30 flex items-center gap-2.5 rounded-[var(--radius-md)] border bg-[var(--color-warning-subtle)] px-3.5 py-2.5 text-xs text-[var(--color-warning)]">
          <Lock className="h-4 w-4 shrink-0" />
          <span>
            Tahap <strong>{activeDoc?.type}</strong> masih terkunci. Setujui (Approve){' '}
            <strong>{prevDoc.type}</strong> terlebih dahulu untuk membuka tahap ini.
          </span>
        </div>
      )}

      {errorBanner && (
        <div className="border-[var(--color-error)]/30 flex items-center justify-between gap-3 rounded-[var(--radius-md)] border bg-[var(--color-error-subtle)] px-3.5 py-2.5 text-xs text-[var(--color-error)]">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorBanner}</span>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() =>
              runSseStream(`/api/projects/${projectId}/generate`, { stage: activeDoc?.type })
            }
          >
            Coba Lagi
          </Button>
        </div>
      )}

      <Card className="flex flex-wrap items-center justify-between gap-2 p-3">
        <div className="flex flex-wrap items-center gap-2">
          {streaming ? (
            <Button variant="danger" size="sm" onClick={() => abortRef.current?.abort()}>
              <Square className="h-3.5 w-3.5" />
              Hentikan
            </Button>
          ) : (
            <>
              <Button
                size="sm"
                disabled={isLocked}
                onClick={() =>
                  runSseStream(`/api/projects/${projectId}/generate`, { stage: activeDoc?.type })
                }
              >
                <Play className="h-3.5 w-3.5" />
                Buat Dokumen
              </Button>
              {activeDoc && activeDoc.latestVersionNumber > 0 && (
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={isLocked}
                  onClick={() =>
                    runSseStream(`/api/projects/${projectId}/documents/${activeDoc.id}/regenerate`)
                  }
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Buat Ulang
                </Button>
              )}
            </>
          )}

          {isDirty && !streaming && (
            <Button variant="secondary" size="sm" loading={saving} onClick={handleSaveManual}>
              <Save className="h-3.5 w-3.5" />
              Simpan Perubahan
            </Button>
          )}

          <Button
            variant="secondary"
            size="sm"
            disabled={!activeDoc || activeDoc.latestVersionNumber === 0 || streaming}
            onClick={openHistory}
          >
            <History className="h-3.5 w-3.5" />
            Riwayat
          </Button>
        </div>

        <Button
          size="sm"
          loading={approving}
          disabled={!activeDoc || activeDoc.latestVersionNumber === 0 || streaming}
          onClick={handleApprove}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Setujui {activeDoc?.type}
        </Button>
      </Card>

      <div className="flex gap-2 xl:hidden">
        <Button
          variant={mobileTab === 'editor' ? 'primary' : 'secondary'}
          size="sm"
          onClick={() => setMobileTab('editor')}
        >
          Editor
        </Button>
        <Button
          variant={mobileTab === 'preview' ? 'primary' : 'secondary'}
          size="sm"
          onClick={() => setMobileTab('preview')}
        >
          Preview
        </Button>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className={`${mobileTab === 'editor' ? 'block' : 'hidden'} xl:block`}>
          <textarea
            ref={editorRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            readOnly={streaming}
            placeholder="Konten Markdown akan muncul di sini..."
            className="h-[65vh] w-full resize-none rounded-[var(--radius-lg)] bg-transparent p-4 font-mono text-xs leading-relaxed text-[var(--color-text-primary)] focus:outline-none"
          />
        </Card>

        <Card
          className={`h-[65vh] overflow-y-auto ${
            mobileTab === 'preview' ? 'block' : 'hidden'
          } xl:block`}
        >
          <div ref={previewContainerRef} className="h-full overflow-y-auto">
            <MarkdownPreview content={previewContent} isStreaming={streaming} />
          </div>
        </Card>
      </div>

      <Modal open={historyOpen} onClose={() => setHistoryOpen(false)} title="Riwayat Versi">
        <div className="max-h-72 space-y-2 overflow-y-auto">
          {versions.map((v) => (
            <div
              key={v.id}
              className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border)] p-2.5 text-xs"
            >
              <div>
                <p className="font-semibold text-[var(--color-text-primary)]">
                  v{v.versionNumber} • {v.source}
                </p>
                <p className="text-[var(--color-text-muted)]">
                  {new Date(v.createdAt).toLocaleString('id-ID')}
                </p>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setRestoreTarget(v.versionNumber)}
              >
                <RotateCcw className="h-3 w-3" />
                Restore
              </Button>
            </div>
          ))}
        </div>
      </Modal>

      <Modal
        open={restoreTarget !== null}
        onClose={() => setRestoreTarget(null)}
        title="Konfirmasi Restore"
      >
        <p className="text-sm text-[var(--color-text-secondary)]">
          Pulihkan dokumen ke versi <strong>v{restoreTarget}</strong>?
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setRestoreTarget(null)}>
            Batal
          </Button>
          <Button onClick={() => restoreTarget && handleRestore(restoreTarget)}>Pulihkan</Button>
        </div>
      </Modal>
    </div>
  )
}
