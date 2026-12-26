'use client'

import { useEffect, useId, useState } from 'react'

export function MermaidPreview({ chart }: { chart: string }) {
  const id = useId().replace(/:/g, '')
  const [svg, setSvg] = useState<string>('')
  const [error, setError] = useState<string>('')

  useEffect(() => {
    let cancelled = false

    async function renderChart() {
      if (!chart.trim()) return
      try {
        const mermaid = (await import('mermaid')).default
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: document.documentElement.classList.contains('dark') ? 'dark' : 'default',
        })

        const { svg: rendered } = await mermaid.render(`mmd-${id}`, chart)
        if (!cancelled) {
          setSvg(rendered)
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Gagal merender diagram Mermaid')
          setSvg('')
        }
      }
    }

    renderChart()
    return () => {
      cancelled = true
    }
  }, [chart, id])

  if (error) {
    return (
      <div className="my-3 rounded-[var(--radius-md)] border border-dashed border-[var(--color-error)] bg-[var(--color-error-subtle)] p-3 text-xs">
        <p className="font-semibold text-[var(--color-error)]">Mermaid Preview Error</p>
        <p className="mt-1 text-[var(--color-text-secondary)]">{error}</p>
        <pre className="mt-2 overflow-x-auto rounded bg-[var(--color-code-bg)] p-2 font-mono text-[var(--color-text-primary)]">
          {chart}
        </pre>
      </div>
    )
  }

  if (!svg) {
    return (
      <div className="my-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-mermaid-bg)] p-4 text-xs text-[var(--color-text-muted)]">
        Merender diagram Mermaid...
      </div>
    )
  }

  return (
    <div
      className="my-3 overflow-x-auto rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-mermaid-bg)] p-4"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  )
}
