"use client"

import { useState, useEffect, useMemo } from "react"
import { collection, onSnapshot, query, orderBy, limit } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card"
import { Badge } from "@/components/ui/Badge"
import { KPICard } from "@/components/ui/KPICard"
import { AreaChart, BarChart, PieChart } from "@/components/charts"
import type { Filament, Product, Print } from "@/types"
import {
  Package,
  Printer,
  TrendingUp,
  Box,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Activity,
} from "lucide-react"
import { useMLOrders } from "@/hooks/useMLOrders"

export default function DashboardPage() {
  const [filaments, setFilaments] = useState<Filament[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [prints, setPrints] = useState<Print[]>([])

  const { orders, paging, fetch: fetchOrders } = useMLOrders({ limit: 50 })

  useEffect(() => {
    // Fetch ML orders on mount
    fetchOrders()

    const unsubFilaments = onSnapshot(collection(db, "filaments"), (snapshot) => {
      setFilaments(
        snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Filament))
      )
    })

    const unsubProducts = onSnapshot(collection(db, "products"), (snapshot) => {
      setProducts(
        snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Product))
      )
    })

    const unsubPrints = onSnapshot(
      query(collection(db, "prints"), orderBy("createdAt", "desc"), limit(100)),
      (snapshot) => {
        setPrints(
          snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() } as Print))
        )
      }
    )

    return () => {
      unsubFilaments()
      unsubProducts()
      unsubPrints()
    }
  }, [])

  // Calculate KPIs
  const totalFilamentKg = filaments.reduce((sum, f) => sum + (f.qtdComprada || 0), 0)
  const stockKg = filaments.reduce((sum, f) => sum + (f.estoqueKg || 0), 0)
  const usedKg = totalFilamentKg - stockKg
  const products3D = products.filter((p) => p.is3d)

  // Calculate revenue from orders
  const totalRevenue = orders.reduce((sum, o) => sum + (o.ml_data?.price || 0) * (o.ml_data?.quantity || 1), 0)
  const orders3D = orders.filter((o) => o.sku?.toUpperCase().includes("3D"))

  // Status distribution for pie chart
  const statusDistribution = useMemo(() => {
    const statusMap: Record<string, number> = {}
    orders.forEach((o) => {
      const status = o.ml_data?.status || "unknown"
      statusMap[status] = (statusMap[status] || 0) + 1
    })
    return Object.entries(statusMap)
      .map(([name, value]) => ({
        name: name.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
        value,
      }))
      .slice(0, 5)
  }, [orders])

  // Filament stock by color for bar chart
  const filamentByColor = useMemo(() => {
    return filaments
      .filter((f) => f.estoqueKg && f.estoqueKg > 0)
      .sort((a, b) => (b.estoqueKg || 0) - (a.estoqueKg || 0))
      .slice(0, 8)
      .map((f) => ({
        name: f.cor?.substring(0, 10) || "N/A",
        value: f.estoqueKg || 0,
      }))
  }, [filaments])

  // Low stock alerts
  const lowStockFilaments = filaments.filter((f) => f.estoqueKg && f.estoqueKg < 0.5)
  const lowStockProducts = products.filter((p) => p.estoque && p.estoque < 5)

  // Mock trend data (in production, this would come from historical data)
  const salesTrend = [
    { name: "Seg", vendas: 45 },
    { name: "Ter", vendas: 52 },
    { name: "Qua", vendas: 38 },
    { name: "Qui", vendas: 65 },
    { name: "Sex", vendas: 78 },
    { name: "Sáb", vendas: 92 },
    { name: "Dom", vendas: 85 },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-[hsl(var(--muted-foreground))]">
          Visão geral do seu negócio de impressão 3D
        </p>
      </div>

      {/* Alerts */}
      {(lowStockFilaments.length > 0 || lowStockProducts.length > 0) && (
        <Card className="border-[hsl(var(--warning))]/30 bg-[hsl(var(--warning))]/5">
          <CardContent className="py-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-[hsl(var(--warning))] flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-medium text-[hsl(var(--warning))]">Alertas de Estoque</p>
                {lowStockFilaments.length > 0 && (
                  <p className="text-sm text-[hsl(var(--muted-foreground))]">
                    {lowStockFilaments.length} filamento(s) com estoque baixo (&lt;0.5kg)
                  </p>
                )}
                {lowStockProducts.length > 0 && (
                  <p className="text-sm text-[hsl(var(--muted-foreground))]">
                    {lowStockProducts.length} produto(s) com estoque baixo (&lt;5 un.)
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Receita Total"
          value={`R$ ${totalRevenue.toFixed(2)}`}
          icon={<DollarSign className="h-4 w-4" />}
          variant="success"
          trend={{ value: 12.5, label: "vs mês passado" }}
        />
        <KPICard
          title="Pedidos ML"
          value={paging?.total || orders.length}
          icon={<Package className="h-4 w-4" />}
          description={`${orders3D.length} pedidos 3D`}
        />
        <KPICard
          title="Estoque Filamento"
          value={`${stockKg.toFixed(2)} kg`}
          icon={<Box className="h-4 w-4" />}
          variant={stockKg < 2 ? "warning" : "info"}
          description={`${usedKg.toFixed(2)} kg usado`}
        />
        <KPICard
          title="Produtos 3D"
          value={products3D.length}
          icon={<Printer className="h-4 w-4" />}
          description={`${products.length} total cadastrados`}
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AreaChart
          title="Vendas da Semana"
          description="Quantidade de vendas por dia"
          data={salesTrend}
          dataKey="vendas"
          color="hsl(var(--chart-1))"
          height={250}
        />
        <BarChart
          title="Estoque por Cor"
          description="Filamentos disponíveis (kg)"
          data={filamentByColor}
          dataKey="value"
          color="hsl(var(--chart-2))"
          height={250}
          valueFormatter={(v) => `${v.toFixed(2)}kg`}
        />
      </div>

      {/* Secondary Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Status Distribution */}
        <PieChart
          title="Status dos Pedidos"
          description="Distribuição atual"
          data={statusDistribution}
          height={280}
          innerRadius={50}
          outerRadius={80}
        />

        {/* Quick Stats */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Resumo Operacional</CardTitle>
            <CardDescription>Métricas de produção e vendas</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-[hsl(var(--muted-foreground))]">
                  <Activity className="h-4 w-4" />
                  Impressões
                </div>
                <p className="text-2xl font-bold">{prints.length}</p>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">registradas</p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-[hsl(var(--muted-foreground))]">
                  <CheckCircle2 className="h-4 w-4 text-[hsl(var(--success))]" />
                  Concluídos
                </div>
                <p className="text-2xl font-bold text-[hsl(var(--success))]">
                  {orders.filter((o) => o.ml_data?.status === "delivered").length}
                </p>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">entregues</p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-[hsl(var(--muted-foreground))]">
                  <Clock className="h-4 w-4 text-[hsl(var(--warning))]" />
                  Pendentes
                </div>
                <p className="text-2xl font-bold text-[hsl(var(--warning))]">
                  {orders.filter((o) =>
                    o.ml_data?.status === "pending" ||
                    o.ml_data?.status === "handling" ||
                    o.ml_data?.status === "ready_to_ship"
                  ).length}
                </p>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">aguardando</p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-[hsl(var(--muted-foreground))]">
                  <TrendingUp className="h-4 w-4 text-[hsl(var(--info))]" />
                  Ticket Médio
                </div>
                <p className="text-2xl font-bold text-[hsl(var(--info))]">
                  R$ {orders.length > 0 ? (totalRevenue / orders.length).toFixed(2) : "0.00"}
                </p>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">por pedido</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Status do Sistema</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm">Firebase</span>
              <Badge variant="success">Conectado</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Mercado Livre</span>
              <Badge variant="success">Sincronizado</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Última Sync</span>
              <Badge variant="secondary">Automática</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Filamentos</span>
              <Badge variant={lowStockFilaments.length > 0 ? "warning" : "success"}>
                {lowStockFilaments.length > 0 ? `${lowStockFilaments.length} alerta(s)` : "OK"}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ações Rápidas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              <a
                href="/pedidos"
                className="p-4 rounded-lg border border-[hsl(var(--border))] hover:bg-[hsl(var(--muted))] transition-colors text-center"
              >
                <Package className="h-6 w-6 mx-auto mb-2 text-[hsl(var(--info))]" />
                <span className="text-sm font-medium">Ver Pedidos</span>
              </a>
              <a
                href="/producao"
                className="p-4 rounded-lg border border-[hsl(var(--border))] hover:bg-[hsl(var(--muted))] transition-colors text-center"
              >
                <Printer className="h-6 w-6 mx-auto mb-2 text-[hsl(var(--success))]" />
                <span className="text-sm font-medium">Produção</span>
              </a>
              <a
                href="/cadastros/filamentos"
                className="p-4 rounded-lg border border-[hsl(var(--border))] hover:bg-[hsl(var(--muted))] transition-colors text-center"
              >
                <Box className="h-6 w-6 mx-auto mb-2 text-[hsl(var(--warning))]" />
                <span className="text-sm font-medium">Filamentos</span>
              </a>
              <a
                href="/relatorios"
                className="p-4 rounded-lg border border-[hsl(var(--border))] hover:bg-[hsl(var(--muted))] transition-colors text-center"
              >
                <TrendingUp className="h-6 w-6 mx-auto mb-2 text-[hsl(var(--chart-1))]" />
                <span className="text-sm font-medium">Relatórios</span>
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
