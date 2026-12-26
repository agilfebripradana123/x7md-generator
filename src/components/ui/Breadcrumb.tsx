'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronRight, Home } from 'lucide-react'

const SEGMENT_LABELS: Record<string, string> = {
  dashboard: 'Proyek Saya',
  projects: 'Proyek',
  new: 'Proyek Baru',
  workspace: 'Workspace',
  admin: 'Admin',
  presets: 'Tech Stack Presets',
  'llm-configs': 'LLM Configs',
  usage: 'Penggunaan & Log',
}

export function Breadcrumb({ currentLabel }: { currentLabel?: string }) {
  const pathname = usePathname()
  const segments = pathname.split('/').filter(Boolean)

  if (segments.length === 0) return null

  const items = segments.map((seg, idx) => {
    const href = `/${segments.slice(0, idx + 1).join('/')}`
    const isLast = idx === segments.length - 1
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(seg)
    const label =
      isLast && currentLabel
        ? currentLabel
        : isUuid
          ? 'Detail Proyek'
          : (SEGMENT_LABELS[seg] ?? seg)

    return { href, label, isLast }
  })

  return (
    <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1 rounded px-1.5 py-1 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-bg-tertiary)] hover:text-[var(--color-text-primary)]"
      >
        <Home className="h-3.5 w-3.5" />
        <span className="sr-only">Beranda</span>
      </Link>
      {items.map((item) => (
        <div key={item.href} className="flex items-center gap-1.5">
          <ChevronRight className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
          {item.isLast ? (
            <span className="rounded px-1.5 py-1 font-medium text-[var(--color-text-primary)]">
              {item.label}
            </span>
          ) : (
            <Link
              href={item.href === '/projects' || item.href === '/admin' ? '/dashboard' : item.href}
              className="rounded px-1.5 py-1 text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-tertiary)] hover:text-[var(--color-text-primary)]"
            >
              {item.label}
            </Link>
          )}
        </div>
      ))}
    </nav>
  )
}
