// app/relatorios/page.tsx
"use client"

export const dynamic = 'force-dynamic'

import { useState, useEffect, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { BarChart, PieChart } from "@/components/charts"
import { usePrints } from "@/hooks/usePrints"
import type { MLBillingData } from "@/types"
import {
  Download,
  DollarSign,
  TrendingUp,
  Printer,
  Clock,
  CheckCircle,
  RefreshCw,
  Calendar,
} from "lucide-react"

export default function RelatoriosPage() {
  const { prints } = usePrints(500)

  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date()
    d.setDate(1) // First day of current month
    return d.toISOString().split('T')[0]
  })
  const [dateTo, setDateTo] = useState(() => new Date().toISOString().split('T')[0])

  const [billing, setBilling] = useState<MLBillingData[]>([])
  const [billingLoading, setBillingLoading] = useState(true)

  // Fetch billing data
  useEffect(() => {
    async function fetchBilling() {
      setBillingLoading(true)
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

  // Filter prints by date range
  const filteredPrints = useMemo(() => {
    const from = new Date(dateFrom).getTime()
    const to = new Date(dateTo).getTime() + 86400000 // Include end date
    return prints.filter(p => {
      const printDate = new Date(p.created_at).getTime()
      return printDate >= from && printDate <= to
    })
  }, [prints, dateFrom, dateTo])

  // Production metrics
  const productionMetrics = useMemo(() => {
    const total = filteredPrints.length
    const success = filteredPrints.filter(p => p.status === 'sucesso').length
    const error = filteredPrints.filter(p => p.status === 'erro').length
    const partial = filteredPrints.filter(p => p.status === 'erro_parcial').length

    const totalTime = filteredPrints.reduce((sum, p) => sum + (p.time_minutes || 0), 0)
    const totalGrams = filteredPrints.reduce((sum, p) => sum + (p.grams || 0), 0)

    return {
      total,
      success,
      error,
      partial,
      successRate: total > 0 ? (success / total * 100).toFixed(1) : 0,
      avgTime: total > 0 ? Math.round(totalTime / total) : 0,
      totalFilament: (totalGrams / 1000).toFixed(2),
    }
  }, [filteredPrints])

  // Prints by printer for chart
  const printsByPrinter = useMemo(() => {
    const grouped: Record<string, number> = {}
    filteredPrints.forEach(p => {
      const printer = p.printer_id || 'Desconhecida'
      grouped[printer] = (grouped[printer] || 0) + 1
    })
    return Object.entries(grouped)
      .map(([name, value]) => ({ name: name.slice(0, 10), value }))
      .sort((a, b) => b.value - a.value)
  }, [filteredPrints])

  // Status distribution for pie chart
  const statusDistribution = useMemo(() => {
    return [
      { name: 'Sucesso', value: productionMetrics.success },
      { name: 'Erro', value: productionMetrics.error },
      { name: 'Parcial', value: productionMetrics.partial },
    ].filter(s => s.value > 0)
  }, [productionMetrics])

  const billing30d = billing.find(b => b.period_type === '30d')
  const billingMonth = billing.find(b => b.period_type === 'month')

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value)
  }

  const handleExportCSV = () => {
    // Financial data
    const financialRows = [
      ['Período', 'Bruto', 'Líquido', 'Taxas ML', 'Frete', 'Pedidos'],
      ['Últimos 30 dias', billing30d?.gross_amount, billing30d?.net_amount, billing30d?.ml_fees, billing30d?.shipping_costs, billing30d?.orders_count],
      ['Mês Atual', billingMonth?.gross_amount, billingMonth?.net_amount, billingMonth?.ml_fees, billingMonth?.shipping_costs, billingMonth?.orders_count],
    ]

    // Production data
    const productionRows = [
      [],
      ['Produção'],
      ['Impressões', productionMetrics.total],
      ['Taxa de Sucesso', `${productionMetrics.successRate}%`],
      ['Tempo Médio (min)', productionMetrics.avgTime],
      ['Filamento Usado (kg)', productionMetrics.totalFilament],
    ]

    const csv = [...financialRows, ...productionRows]
      .map(row => row.join(','))
      .join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `relatorio-${dateFrom}-${dateTo}.csv`
    a.click()
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Relatórios</h1>
          <p className="text-[hsl(var(--muted-foreground))]">
            Análise financeira e de produção
          </p>
        </div>
        <Button onClick={handleExportCSV}>
          <Download className="h-4 w-4 mr-2" />
          Exportar CSV
        </Button>
      </div>

      {/* Date Filter */}
      <Card>
        <CardContent className="py-4">
          <div className="flex items-center gap-4">
            <Calendar className="h-5 w-5 text-[hsl(var(--muted-foreground))]" />
            <div className="flex items-center gap-2">
              <label className="text-sm">De:</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="h-9 px-3 rounded-md border border-[hsl(var(--input))] bg-[hsl(var(--background))] text-sm"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm">Até:</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="h-9 px-3 rounded-md border border-[hsl(var(--input))] bg-[hsl(var(--background))] text-sm"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Financial Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            <CardTitle>Financeiro</CardTitle>
          </div>
          <CardDescription>Faturamento e métricas financeiras</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Financial KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg bg-[hsl(var(--muted))]">
              <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">
                Faturamento Bruto
              </div>
              <div className="text-2xl font-bold">
                {billingLoading ? (
                  <RefreshCw className="h-5 w-5 animate-spin" />
                ) : (
                  formatCurrency(billingMonth?.gross_amount || 0)
                )}
              </div>
              <div className="text-xs text-[hsl(var(--muted-foreground))]">mês atual</div>
            </div>
            <div className="p-4 rounded-lg bg-[hsl(var(--destructive))]/10">
              <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">
                Taxas ML
              </div>
              <div className="text-2xl font-bold text-[hsl(var(--destructive))]">
                {billingLoading ? (
                  <RefreshCw className="h-5 w-5 animate-spin" />
                ) : (
                  formatCurrency(-(billingMonth?.ml_fees || 0))
                )}
              </div>
              <div className="text-xs text-[hsl(var(--muted-foreground))]">mês atual</div>
            </div>
            <div className="p-4 rounded-lg bg-[hsl(var(--warning))]/10">
              <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">
                Frete
              </div>
              <div className="text-2xl font-bold text-[hsl(var(--warning))]">
                {billingLoading ? (
                  <RefreshCw className="h-5 w-5 animate-spin" />
                ) : (
                  formatCurrency(-(billingMonth?.shipping_costs || 0))
                )}
              </div>
              <div className="text-xs text-[hsl(var(--muted-foreground))]">mês atual</div>
            </div>
            <div className="p-4 rounded-lg bg-[hsl(var(--success))]/10">
              <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">
                Líquido
              </div>
              <div className="text-2xl font-bold text-[hsl(var(--success))]">
                {billingLoading ? (
                  <RefreshCw className="h-5 w-5 animate-spin" />
                ) : (
                  formatCurrency(billingMonth?.net_amount || 0)
                )}
              </div>
              <div className="text-xs text-[hsl(var(--muted-foreground))]">mês atual</div>
            </div>
          </div>

          {/* Additional metrics */}
          <div className="flex items-center gap-8 pt-4 border-t">
            <div>
              <span className="text-sm text-[hsl(var(--muted-foreground))]">Ticket Médio: </span>
              <span className="font-semibold">
                {formatCurrency(billingMonth?.orders_count ? billingMonth.gross_amount / billingMonth.orders_count : 0)}
              </span>
            </div>
            <div>
              <span className="text-sm text-[hsl(var(--muted-foreground))]">Total Pedidos: </span>
              <span className="font-semibold">{billingMonth?.orders_count || 0}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Production Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Printer className="h-5 w-5" />
            <CardTitle>Produção</CardTitle>
          </div>
          <CardDescription>Métricas de impressão 3D no período selecionado</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Production KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg bg-[hsl(var(--muted))]">
              <div className="flex items-center gap-2 text-xs text-[hsl(var(--muted-foreground))] mb-1">
                <Printer className="h-3 w-3" />
                Impressões
              </div>
              <div className="text-2xl font-bold">{productionMetrics.total}</div>
            </div>
            <div className="p-4 rounded-lg bg-[hsl(var(--muted))]">
              <div className="flex items-center gap-2 text-xs text-[hsl(var(--muted-foreground))] mb-1">
                <Clock className="h-3 w-3" />
                Tempo Médio
              </div>
              <div className="text-2xl font-bold">{productionMetrics.avgTime} min</div>
            </div>
            <div className="p-4 rounded-lg bg-[hsl(var(--muted))]">
              <div className="flex items-center gap-2 text-xs text-[hsl(var(--muted-foreground))] mb-1">
                <TrendingUp className="h-3 w-3" />
                Filamento
              </div>
              <div className="text-2xl font-bold">{productionMetrics.totalFilament} kg</div>
            </div>
            <div className="p-4 rounded-lg bg-[hsl(var(--success))]/10">
              <div className="flex items-center gap-2 text-xs text-[hsl(var(--muted-foreground))] mb-1">
                <CheckCircle className="h-3 w-3" />
                Taxa Sucesso
              </div>
              <div className="text-2xl font-bold text-[hsl(var(--success))]">
                {productionMetrics.successRate}%
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4">
            <BarChart
              title="Por Impressora"
              description="Quantidade de impressões"
              data={printsByPrinter}
              dataKey="value"
              color="hsl(var(--chart-2))"
              height={200}
            />
            <PieChart
              title="Por Status"
              description="Distribuição de resultados"
              data={statusDistribution}
              height={200}
              innerRadius={40}
              outerRadius={70}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
