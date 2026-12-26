'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { signIn } from 'next-auth/react'
import { Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Display'
import { Input } from '@/components/ui/FormFields'
import { useToast } from '@/components/ui/Toast'

export default function LoginPage() {
  const router = useRouter()
  const { showToast } = useToast()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await signIn('credentials', {
        email,
        password,
        redirect: false,
      })

      if (res?.error) {
        setError('Email atau password salah.')
        return
      }

      showToast('Berhasil masuk', 'success')
      router.push('/dashboard')
      router.refresh()
    } catch {
      setError('Terjadi kesalahan saat masuk. Coba lagi.')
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
            Masuk ke workspace dokumentasi proyek
          </p>
        </div>

        {error && (
          <div className="border-[var(--color-error)]/30 mb-4 rounded-[var(--radius-md)] border bg-[var(--color-error-subtle)] px-3 py-2 text-sm text-[var(--color-error)]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            id="email"
            label="Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@x7md.local"
          />

          <div className="relative">
            <Input
              id="password"
              label="Password"
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-8 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
              aria-label="Toggle password"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          <Button type="submit" loading={loading} className="w-full">
            Masuk
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-[var(--color-text-secondary)]">
          Belum punya akun?{' '}
          <Link href="/register" className="font-medium text-[var(--color-brand)] hover:underline">
            Daftar
          </Link>
        </p>
      </Card>
    </div>
  )
}
