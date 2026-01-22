"use client"

export const dynamic = 'force-dynamic'

import { useFilaments } from "@/hooks/useFilaments"
import FilamentosSection from "@/components/sections/FilamentosSection"
import type { Filament } from "@/types"

export default function FilamentosPage() {
  const { filaments, loading, create, update, delete: remove } = useFilaments()

  const handleAdd = async (filament: Omit<Filament, "id" | "created_at" | "updated_at">) => {
    await create(filament)
  }

  const handleUpdate = async (id: string, filament: Partial<Filament>) => {
    await update(id, filament)
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir este filamento?")) return
    await remove(id)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Filamentos</h1>
        <p className="text-[hsl(var(--muted-foreground))]">
          Gerencie o estoque de filamentos para impressão 3D
        </p>
      </div>

      {/* Section */}
      <FilamentosSection
        filaments={filaments}
        onAdd={handleAdd}
        onUpdate={handleUpdate}
        onDelete={handleDelete}
      />
    </div>
  )
}
