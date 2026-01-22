"use client"

export const dynamic = 'force-dynamic'

import { useProducts } from "@/hooks/useProducts"
import ProdutosSection from "@/components/sections/ProdutosSection"
import type { Product } from "@/types"

export default function ProdutosPage() {
  const { products, loading, create, update, delete: remove } = useProducts()

  const handleAdd = async (product: Omit<Product, "id" | "created_at" | "updated_at">) => {
    await create(product)
  }

  const handleUpdate = async (id: string, product: Partial<Product>) => {
    await update(id, product)
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir este produto?")) return
    await remove(id)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Produtos</h1>
        <p className="text-[hsl(var(--muted-foreground))]">
          Gerencie SKUs, custos e estoque de produtos
        </p>
      </div>

      {/* Section */}
      <ProdutosSection
        products={products}
        loading={loading}
        onAdd={handleAdd}
        onUpdate={handleUpdate}
        onDelete={handleDelete}
      />
    </div>
  )
}
