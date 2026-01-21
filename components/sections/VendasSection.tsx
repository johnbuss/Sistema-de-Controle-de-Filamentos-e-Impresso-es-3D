"use client"

import { useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table"
import { Badge } from "@/components/ui/Badge"
import { useMLOrders } from "@/hooks/useMLOrders"
import { RefreshCw, ChevronLeft, ChevronRight, AlertTriangle, Loader2, Inbox, DollarSign, Package, ShoppingCart, Search, X } from "lucide-react"

export default function VendasSection() {
  const {
    orders,
    loading,
    paging,
    error,
    cacheWarning,
    skuFilter,
    setSkuFilter,
    fetch,
    nextPage,
    prevPage,
    goToFirstPage,
  } = useMLOrders({ limit: 50 })

  // Fetch on mount
  useEffect(() => {
    fetch()
  }, [])

  const getStatusVariant = (status: string): "success" | "warning" | "destructive" | "info" | "secondary" => {
    if (status === "paid" || status === "delivered") return "success"
    if (status === "payment_in_process" || status === "pending" || status === "handling") return "warning"
    if (status === "cancelled" || status === "invalid" || status === "not_delivered") return "destructive"
    if (status === "confirmed" || status === "ready_to_ship") return "info"
    return "secondary"
  }

  const formatStatus = (status: string) => {
    return status.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())
  }

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString)
      return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" })
    } catch {
      return dateString
    }
  }

  const handleSearch = () => {
    fetch()
  }

  const handleClearFilter = () => {
    setSkuFilter("")
    // Fetch will be triggered by the button click
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      fetch()
    }
  }

  const totalVendas = orders.reduce((sum, o) => sum + (o.ml_data?.price || 0), 0)
  const vendas3D = orders.filter((o) => o.sku?.toUpperCase().includes("3D"))

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Vendas do Mercado Livre</CardTitle>
          <CardDescription>Pedidos sincronizados da API do ML</CardDescription>
        </div>
        <Button variant="outline" onClick={fetch} isLoading={loading} disabled={loading}>
          <RefreshCw className="w-4 h-4 mr-2" />
          Atualizar
        </Button>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Search */}
        <div className="flex gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[hsl(var(--muted-foreground))]" />
            <input
              type="text"
              placeholder="Buscar por SKU..."
              value={skuFilter}
              onChange={(e) => setSkuFilter(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full h-10 pl-9 pr-9 rounded-md border border-[hsl(var(--input))] bg-[hsl(var(--background))] text-sm focus:outline-none focus:ring-2 focus:ring-[hsl(var(--ring))]"
            />
            {skuFilter && (
              <button
                onClick={handleClearFilter}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <Button onClick={handleSearch} disabled={loading}>
            <Search className="w-4 h-4 mr-2" />
            Buscar
          </Button>
        </div>

        {/* Error */}
        {error && (
          <div className="p-4 bg-[hsl(var(--destructive))]/10 border border-[hsl(var(--destructive))]/30 rounded-lg flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[hsl(var(--destructive))] flex-shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-[hsl(var(--destructive))] mb-1">Erro</div>
              <div className="text-xs text-[hsl(var(--muted-foreground))]">{error}</div>
            </div>
          </div>
        )}

        {/* Cache Warning */}
        {cacheWarning && (
          <div className="p-4 bg-[hsl(var(--warning))]/10 border border-[hsl(var(--warning))]/30 rounded-lg flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[hsl(var(--warning))] flex-shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-[hsl(var(--warning))] mb-1">Aviso de Cache</div>
              <div className="text-xs text-[hsl(var(--muted-foreground))]">{cacheWarning}</div>
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-lg bg-[hsl(var(--muted))]">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs text-[hsl(var(--muted-foreground))]">Total de Vendas</div>
              <DollarSign className="w-4 h-4 text-[hsl(var(--success))]" />
            </div>
            <div className="text-2xl font-bold">R$ {totalVendas.toFixed(2)}</div>
            <div className="text-xs text-[hsl(var(--muted-foreground))] mt-1">valor na página</div>
          </div>
          <div className="p-4 rounded-lg bg-[hsl(var(--info))]/10">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs text-[hsl(var(--muted-foreground))]">Vendas 3D</div>
              <Package className="w-4 h-4 text-[hsl(var(--info))]" />
            </div>
            <div className="text-2xl font-bold text-[hsl(var(--info))]">{vendas3D.length}</div>
            <div className="text-xs text-[hsl(var(--muted-foreground))] mt-1">nesta página</div>
          </div>
          <div className="p-4 rounded-lg bg-[hsl(var(--muted))]">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs text-[hsl(var(--muted-foreground))]">Total de Pedidos</div>
              <ShoppingCart className="w-4 h-4 text-[hsl(var(--muted-foreground))]" />
            </div>
            <div className="text-2xl font-bold">{paging?.total || 0}</div>
            <div className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
              {skuFilter ? `filtrado por "${skuFilter}"` : "sincronizados"}
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="rounded-lg border border-[hsl(var(--border))] overflow-hidden">
          {loading && orders.length === 0 ? (
            <div className="p-12 text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-[hsl(var(--muted-foreground))]" />
              <div className="mt-4 text-sm text-[hsl(var(--muted-foreground))]">Carregando pedidos...</div>
            </div>
          ) : orders.length === 0 ? (
            <div className="p-12 text-center">
              <Inbox className="mx-auto h-12 w-12 text-[hsl(var(--muted-foreground))]" />
              <div className="mt-4 text-sm text-[hsl(var(--muted-foreground))]">
                {skuFilter ? `Nenhum pedido encontrado para "${skuFilter}"` : "Nenhum pedido encontrado"}
              </div>
              {skuFilter && (
                <Button variant="outline" className="mt-4" onClick={handleClearFilter}>
                  Limpar filtro
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID ML</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Produto</TableHead>
                    <TableHead>Cor</TableHead>
                    <TableHead>Comprador</TableHead>
                    <TableHead>Qtd</TableHead>
                    <TableHead>Preço</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Envio</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-mono text-xs text-[hsl(var(--info))]">
                        {order.id}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {formatDate(order.ml_data?.date_created || "")}
                      </TableCell>
                      <TableCell className="font-mono font-semibold">
                        {order.sku}
                      </TableCell>
                      <TableCell className="max-w-xs truncate" title={order.ml_data?.title}>
                        {order.ml_data?.title}
                      </TableCell>
                      <TableCell>{order.ml_data?.color || "-"}</TableCell>
                      <TableCell>{order.ml_data?.buyer_nickname}</TableCell>
                      <TableCell className="text-center">{order.ml_data?.quantity}</TableCell>
                      <TableCell className="font-semibold">
                        R$ {(order.ml_data?.price || 0).toFixed(2)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={getStatusVariant(order.ml_data?.status || "")}>
                          {formatStatus(order.ml_data?.status || "")}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getStatusVariant(order.ml_data?.shipping_status || "")}>
                          {formatStatus(order.ml_data?.shipping_status || "")}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {/* Pagination */}
          {paging && paging.total > 0 && (
            <div className="px-4 py-3 border-t border-[hsl(var(--border))] flex items-center justify-between bg-[hsl(var(--muted))]">
              <div className="text-sm text-[hsl(var(--muted-foreground))]">
                Mostrando {orders.length} de {paging.total} pedidos
              </div>
              <div className="flex gap-2">
                {paging.has_prev && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={goToFirstPage}
                    disabled={loading}
                  >
                    Início
                  </Button>
                )}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={prevPage}
                  disabled={!paging.has_prev || loading}
                >
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  Anterior
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={nextPage}
                  disabled={!paging.has_next || loading}
                >
                  Próxima
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
