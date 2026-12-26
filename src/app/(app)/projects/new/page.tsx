import { prisma } from '@/lib/db/prisma'
import { NewProjectForm } from '@/components/project/NewProjectForm'

export const dynamic = 'force-dynamic'

export default async function NewProjectPage() {
  const presets = await prisma.techStackPreset.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
    select: {
      id: true,
      name: true,
      description: true,
      config: true,
    },
  })

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">Buat Proyek Baru</h1>
        <p className="text-sm text-[var(--color-text-secondary)]">
          Isi brief proyek untuk memulai pipeline generasi dokumentasi x7md
        </p>
      </div>
      <NewProjectForm presets={presets} />
    </div>
  )
}
