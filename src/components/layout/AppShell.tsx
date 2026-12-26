'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut, useSession } from 'next-auth/react'
import {
  FolderKanban,
  PlusCircle,
  Cpu,
  Layers,
  Activity,
  LogOut,
  Moon,
  Sun,
  Menu,
  X,
} from 'lucide-react'
import { useTheme } from '@/components/providers/AppProviders'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { Badge } from '@/components/ui/Display'
import { Button } from '@/components/ui/Button'

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const { data: session } = useSession()
  const { toggleTheme } = useTheme()
  const [mobileOpen, setMobileOpen] = useState(false)

  const isAdmin = session?.user?.role === 'ADMIN'

  const navItems = [
    { href: '/dashboard', label: 'Proyek Saya', icon: FolderKanban },
    { href: '/projects/new', label: 'Proyek Baru', icon: PlusCircle },
  ]

  const adminItems = [
    { href: '/admin/presets', label: 'Tech Stack Presets', icon: Layers },
    { href: '/admin/llm-configs', label: 'LLM Configs', icon: Cpu },
    { href: '/admin/usage', label: 'Usage & Logs', icon: Activity },
  ]

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <Link
            href="/dashboard"
            className="font-mono text-base font-bold text-[var(--color-brand)]"
          >
            x7md<span className="text-[var(--color-text-primary)]">.gen</span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded p-1 text-[var(--color-text-secondary)] lg:hidden"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = pathname === item.href
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[var(--color-brand-subtle)] text-[var(--color-brand)]'
                    : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-tertiary)] hover:text-[var(--color-text-primary)]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            )
          })}
        </nav>

        {isAdmin && (
          <div className="space-y-1.5 border-t border-[var(--color-border)] pt-4">
            <p className="px-3 text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
              Admin
            </p>
            {adminItems.map((item) => {
              const Icon = item.icon
              const active = pathname.startsWith(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[var(--color-brand-subtle)] text-[var(--color-brand)]'
                      : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-tertiary)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              )
            })}
          </div>
        )}
      </div>

      <div className="border-t border-[var(--color-border)] pt-3">
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start text-[var(--color-error)]"
          onClick={() => signOut({ callbackUrl: '/login' })}
        >
          <LogOut className="h-4 w-4" />
          Keluar
        </Button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[var(--color-bg-primary)]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] border-r border-[var(--color-border)] bg-[var(--color-bg-secondary)] lg:block">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="h-full w-[248px] border-r border-[var(--color-border)] bg-[var(--color-bg-secondary)]"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="lg:pl-[248px]">
        <header className="bg-[var(--color-bg-primary)]/95 sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[var(--color-border)] px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-[var(--radius-md)] p-1.5 text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-tertiary)] lg:hidden"
              aria-label="Buka menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-medium text-[var(--color-text-secondary)]">
              Spec-Driven Documentation Pipeline
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-2 text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-tertiary)]"
              aria-label="Toggle tema"
            >
              <Sun className="hidden h-4 w-4 dark:block" />
              <Moon className="block h-4 w-4 dark:hidden" />
            </button>
            {session?.user && (
              <div className="flex items-center gap-2">
                <span className="hidden text-sm font-medium text-[var(--color-text-primary)] sm:inline">
                  {session.user.name || session.user.email}
                </span>
                <Badge tone={isAdmin ? 'brand' : 'neutral'}>{session.user.role}</Badge>
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto max-w-6xl p-4 sm:p-6">
          <Breadcrumb />
          {children}
        </main>
      </div>
    </div>
  )
}
