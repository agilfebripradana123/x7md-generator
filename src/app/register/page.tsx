'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Display'
import { Input } from '@/components/ui/FormFields'
import { useToast } from '@/components/ui/Toast'

export default function RegisterPage() {
  const router = useRouter()
  const { showToast } = useToast()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      })

      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Gagal mendaftar')
        return
      }

      showToast('Akun berhasil dibuat. Silakan masuk.', 'success')
      router.push('/login')
    } catch {
      setError('Terjadi kesalahan jaringan. Coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-bg-primary)] p-4">
      <Card className="w-full max-w-md p-6">
        <div className="mb-6 text-center">
          <h1 className="font-mono text-2xl font-bold text-[var(--color-brand)]">
            x7md<span className="text-[var(--color-text-primary)]">.gen</span>
          </h1>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Buat akun developer baru
          </p>
        </div>

        {error && (
          <div className="border-[var(--color-error)]/30 mb-4 rounded-[var(--radius-md)] border bg-[var(--color-error-subtle)] px-3 py-2 text-sm text-[var(--color-error)]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            id="name"
            label="Nama Lengkap"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Budi Santoso"
          />
          <Input
            id="email"
            label="Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="budi@example.com"
          />
          <Input
            id="password"
            label="Password"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            hint="Minimal 8 karakter"
          />

          <Button type="submit" loading={loading} className="w-full">
            Daftar
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-[var(--color-text-secondary)]">
          Sudah punya akun?{' '}
          <Link href="/login" className="font-medium text-[var(--color-brand)] hover:underline">
            Masuk
          </Link>
        </p>
      </Card>
    </div>
  )
}
