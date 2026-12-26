import type { ReactNode } from 'react'

type BadgeTone = 'neutral' | 'brand' | 'success' | 'warning' | 'error'

const toneClasses: Record<BadgeTone, string> = {
  neutral:
    'bg-[var(--color-bg-tertiary)] text-[var(--color-text-secondary)] border-[var(--color-border)]',
  brand: 'bg-[var(--color-brand-subtle)] text-[var(--color-brand)] border-[var(--color-brand)]/20',
  success:
    'bg-[var(--color-success-subtle)] text-[var(--color-success)] border-[var(--color-success)]/20',
  warning:
    'bg-[var(--color-warning-subtle)] text-[var(--color-warning)] border-[var(--color-warning)]/20',
  error: 'bg-[var(--color-error-subtle)] text-[var(--color-error)] border-[var(--color-error)]/20',
}

const STATUS_TONE: Record<string, BadgeTone> = {
  APPROVED: 'success',
  COMPLETED: 'success',
  SUCCESS: 'success',
  GENERATING: 'brand',
  STREAMING: 'brand',
  CLARIFYING: 'brand',
  REVIEWING: 'warning',
  DRAFT: 'warning',
  PENDING: 'neutral',
  ARCHIVED: 'neutral',
  FAILED: 'error',
  CANCELLED: 'error',
}

const STATUS_LABELS: Record<string, string> = {
  APPROVED: 'Disetujui',
  COMPLETED: 'Selesai',
  SUCCESS: 'Berhasil',
  GENERATING: 'Membuat',
  STREAMING: 'Membuat',
  CLARIFYING: 'Klarifikasi',
  REVIEWING: 'Ditinjau',
  DRAFT: 'Draf',
  PENDING: 'Menunggu',
  ARCHIVED: 'Diarsipkan',
  FAILED: 'Gagal',
  CANCELLED: 'Dibatalkan',
}

export function getStatusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status
}

export function Badge({
  children,
  tone,
  status,
  className = '',
}: {
  children?: ReactNode
  tone?: BadgeTone
  status?: string
  className?: string
}) {
  const resolvedTone = tone ?? (status ? (STATUS_TONE[status] ?? 'neutral') : 'neutral')
  const label = children ?? (status ? getStatusLabel(status) : '')
  return (
    <span
      className={`inline-flex items-center rounded-[var(--radius-full)] border px-2.5 py-0.5 text-xs font-medium ${toneClasses[resolvedTone]} ${className}`}
    >
      {label}
    </span>
  )
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-bg-secondary)] shadow-[var(--shadow-sm)] ${className}`}
    >
      {children}
    </div>
  )
}

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-tertiary)] ${className}`}
      aria-hidden="true"
    />
  )
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <Card className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <h3 className="text-base font-semibold text-[var(--color-text-primary)]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[var(--color-text-secondary)]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </Card>
  )
}
