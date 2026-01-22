"use client"

export const dynamic = 'force-dynamic'

import { useState, useEffect, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card"
import { Badge } from "@/components/ui/Badge"
import { KPICard } from "@/components/ui/KPICard"
import { AreaChart, BarChart, PieChart } from "@/components/charts"
import type { MLBillingData } from "@/types"
import {
  Package,
  Printer,
  TrendingUp,
  Box,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Activity,
  RefreshCw,
} from "lucide-react"
import { useFilaments } from "@/hooks/useFilaments"
import { useProducts } from "@/hooks/useProducts"
import { usePrints } from "@/hooks/usePrints"
import { useOrders } from "@/hooks/useOrders"

export default function DashboardPage() {
  const { filaments } = useFilaments()
  const { products } = useProducts()
  const { prints } = usePrints()
  const { orders, paging } = useOrders({ limit: 100 })

  const [billing, setBilling] = useState<MLBillingData[]>([])
  const [billingLoading, setBillingLoading] = useState(true)

  useEffect(() => {
    async function fetchBilling() {
      try {
        const res = await fetch('/api/ml-billing')
        if (res.ok) {
          const data = await res.json()
          setBilling(data.periods || [])
        }
      } catch (error) {
        console.error('Failed to fetch billing:', error)
      } finally {
        setBillingLoading(false)
      }
    }
    fetchBilling()
  }, [])

  const billing30d = billing.find(b => b.period_type === '30d')
  const billingMonth = billing.find(b => b.period_type === 'month')
  const billingYear = billing.find(b => b.period_type === 'year')

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value)
  }

  // Calculate KPIs
  const totalFilamentKg = filaments.reduce((sum, f) => sum + (f.purchased_kg || 0), 0)
  const stockKg = filaments.reduce((sum, f) => sum + (f.stock_kg || 0), 0)
  const usedKg = totalFilamentKg - stockKg
  const products3D = products.filter((p) => p.is_3d)

  // Calculate 3D orders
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
      .filter((f) => f.stock_kg && f.stock_kg > 0)
      .sort((a, b) => (b.stock_kg || 0) - (a.stock_kg || 0))
      .slice(0, 8)
      .map((f) => ({
        name: f.color?.substring(0, 10) || "N/A",
        value: f.stock_kg || 0,
      }))
  }, [filaments])

  // Low stock alerts
  const lowStockFilaments = filaments.filter((f) => f.stock_kg && f.stock_kg < 0.5)
  const lowStockProducts = products.filter((p) => p.stock && p.stock < 5)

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

      {/* Billing Cards */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Faturamento</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 30 Days */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-[hsl(var(--muted-foreground))]">
                Últimos 30 dias
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {billingLoading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <div className="text-2xl font-bold">
                    {formatCurrency(billing30d?.gross_amount || 0)}
                  </div>
                  <div className="text-sm text-[hsl(var(--success))]">
                    Líquido: {formatCurrency(billing30d?.net_amount || 0)}
                  </div>
                  <div className="text-xs text-[hsl(var(--muted-foreground))] space-y-1">
                    <div>Taxas ML: {formatCurrency(-(billing30d?.ml_fees || 0))}</div>
                    <div>Frete: {formatCurrency(-(billing30d?.shipping_costs || 0))}</div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Month */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-[hsl(var(--muted-foreground))]">
                Mês Atual
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {billingLoading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <div className="text-2xl font-bold">
                    {formatCurrency(billingMonth?.gross_amount || 0)}
                  </div>
                  <div className="text-sm text-[hsl(var(--success))]">
                    Líquido: {formatCurrency(billingMonth?.net_amount || 0)}
                  </div>
                  <div className="text-xs text-[hsl(var(--muted-foreground))] space-y-1">
                    <div>Taxas ML: {formatCurrency(-(billingMonth?.ml_fees || 0))}</div>
                    <div>Frete: {formatCurrency(-(billingMonth?.shipping_costs || 0))}</div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Year */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-[hsl(var(--muted-foreground))]">
                Ano {new Date().getFullYear()}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {billingLoading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <div className="text-2xl font-bold">
                    {formatCurrency(billingYear?.gross_amount || 0)}
                  </div>
                  <div className="text-sm text-[hsl(var(--success))]">
                    Líquido: {formatCurrency(billingYear?.net_amount || 0)}
                  </div>
                  <div className="text-xs text-[hsl(var(--muted-foreground))] space-y-1">
                    <div>Taxas ML: {formatCurrency(-(billingYear?.ml_fees || 0))}</div>
                    <div>Frete: {formatCurrency(-(billingYear?.shipping_costs || 0))}</div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Main KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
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
        <KPICard
          title="Impressões"
          value={prints.length}
          icon={<Activity className="h-4 w-4" />}
          description="registradas"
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
                  {formatCurrency(billing30d?.orders_count ? (billing30d.gross_amount / billing30d.orders_count) : 0)}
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
              <span className="text-sm">Supabase</span>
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
