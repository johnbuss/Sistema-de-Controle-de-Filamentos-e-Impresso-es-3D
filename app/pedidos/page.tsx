"use client"

export const dynamic = 'force-dynamic'

import VendasSection from "@/components/sections/VendasSection"

export default function PedidosPage() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Pedidos</h1>
        <p className="text-[hsl(var(--muted-foreground))]">
          Gerencie pedidos do Mercado Livre sincronizados automaticamente
        </p>
      </div>

      {/* Orders Table */}
      <VendasSection />
    </div>
  )
}
