'use client'

import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { MermaidPreview } from '@/components/workspace/MermaidPreview'

export function MarkdownPreview({
  content,
  isStreaming = false,
}: {
  content: string
  isStreaming?: boolean
}) {
  if (!content.trim()) {
    return (
      <div className="flex h-full items-center justify-center p-8 text-sm text-[var(--color-text-muted)]">
        Belum ada konten dokumen. Klik Generate untuk memulai.
      </div>
    )
  }

  return (
    <div className="prose prose-sm dark:prose-invert max-w-none break-words p-4 text-[var(--color-text-primary)]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="mb-3 mt-4 border-b border-[var(--color-border)] pb-2 text-xl font-bold text-[var(--color-text-primary)]">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="mb-2 mt-4 text-lg font-semibold text-[var(--color-text-primary)]">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mb-1.5 mt-3 text-base font-semibold text-[var(--color-text-primary)]">
              {children}
            </h3>
          ),
          p: ({ children }) => (
            <p className="my-2 text-sm leading-relaxed text-[var(--color-text-primary)]">
              {children}
            </p>
          ),
          ul: ({ children }) => (
            <ul className="my-2 list-disc space-y-1 pl-5 text-sm">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="my-2 list-decimal space-y-1 pl-5 text-sm">{children}</ol>
          ),
          blockquote: ({ children }) => (
            <blockquote className="my-3 border-l-4 border-[var(--color-brand)] bg-[var(--color-bg-tertiary)] px-3 py-2 text-sm text-[var(--color-text-secondary)]">
              {children}
            </blockquote>
          ),
          table: ({ children }) => (
            <div className="my-3 overflow-x-auto rounded-[var(--radius-md)] border border-[var(--color-border)]">
              <table className="w-full border-collapse text-left text-xs">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th className="border-b border-[var(--color-border)] bg-[var(--color-bg-tertiary)] px-3 py-2 font-semibold">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border-b border-[var(--color-border)] px-3 py-2">{children}</td>
          ),
          code: ({ className, children }) => {
            const match = /language-(\w+)/.exec(className || '')
            const lang = match?.[1]
            const raw = String(children).replace(/\n$/, '')

            if (lang === 'mermaid') {
              if (isStreaming) {
                return (
                  <div className="my-3 rounded-[var(--radius-md)] border border-dashed border-[var(--color-border-strong)] bg-[var(--color-mermaid-bg)] p-4 text-xs text-[var(--color-text-muted)]">
                    Menunggu diagram Mermaid selesai di-generate...
                  </div>
                )
              }
              return <MermaidPreview chart={raw} />
            }

            if (!className) {
              return (
                <code className="rounded bg-[var(--color-code-bg)] px-1.5 py-0.5 font-mono text-xs text-[var(--color-brand)]">
                  {children}
                </code>
              )
            }

            return (
              <pre className="my-3 overflow-x-auto rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-code-bg)] p-3 font-mono text-xs text-[var(--color-text-primary)]">
                <code>{raw}</code>
              </pre>
            )
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  )
}
