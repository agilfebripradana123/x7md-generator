'use client'

import type { InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'

interface FieldWrapperProps {
  label?: string
  error?: string
  hint?: string
  id?: string
  required?: boolean
}

const baseInputClass =
  'w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-primary)] px-3 py-2 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-brand)] focus:outline-none focus:ring-2 focus:ring-[var(--color-brand)]/30 disabled:cursor-not-allowed disabled:opacity-60'

export function Input({
  label,
  error,
  hint,
  id,
  required,
  className = '',
  ...props
}: InputHTMLAttributes<HTMLInputElement> & FieldWrapperProps) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-[var(--color-text-primary)]">
          {label}
          {required && <span className="ml-1 text-[var(--color-error)]">*</span>}
        </label>
      )}
      <input
        id={id}
        required={required}
        className={`${baseInputClass} ${error ? 'border-[var(--color-error)]' : ''} ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-[var(--color-error)]">{error}</p>}
      {!error && hint && <p className="text-xs text-[var(--color-text-secondary)]">{hint}</p>}
    </div>
  )
}

export function Textarea({
  label,
  error,
  hint,
  id,
  required,
  className = '',
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & FieldWrapperProps) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-[var(--color-text-primary)]">
          {label}
          {required && <span className="ml-1 text-[var(--color-error)]">*</span>}
        </label>
      )}
      <textarea
        id={id}
        required={required}
        className={`${baseInputClass} min-h-[96px] ${error ? 'border-[var(--color-error)]' : ''} ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-[var(--color-error)]">{error}</p>}
      {!error && hint && <p className="text-xs text-[var(--color-text-secondary)]">{hint}</p>}
    </div>
  )
}

export function Select({
  label,
  error,
  hint,
  id,
  required,
  className = '',
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & FieldWrapperProps) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-[var(--color-text-primary)]">
          {label}
          {required && <span className="ml-1 text-[var(--color-error)]">*</span>}
        </label>
      )}
      <select
        id={id}
        required={required}
        className={`${baseInputClass} ${error ? 'border-[var(--color-error)]' : ''} ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <p className="text-xs text-[var(--color-error)]">{error}</p>}
      {!error && hint && <p className="text-xs text-[var(--color-text-secondary)]">{hint}</p>}
    </div>
  )
}
