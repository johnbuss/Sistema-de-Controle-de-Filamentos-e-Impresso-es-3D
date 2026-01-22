"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table"
import { Badge } from "@/components/ui/Badge"
import { Checkbox } from "@/components/ui/checkbox"
import { useOrders } from "@/hooks/useOrders"
import { RefreshCw, ChevronLeft, ChevronRight, AlertTriangle, Loader2, Inbox, DollarSign, Package, ShoppingCart, Search, X, Plus } from "lucide-react"

export default function VendasSection() {
  const {
    orders,
    loading,
    paging,
    error,
    searchTerm,
    fetch,
    nextPage,
    prevPage,
    goToFirstPage,
    search,
    addToQueue,
  } = useOrders({ limit: 50 })

  const [localSearch, setLocalSearch] = useState(searchTerm)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [addingToQueue, setAddingToQueue] = useState(false)

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(orders.map(o => o.id)))
    } else {
      setSelectedIds(new Set())
    }
  }

  const handleSelectOne = (id: string, checked: boolean) => {
    const newSet = new Set(selectedIds)
    if (checked) {
      newSet.add(id)
    } else {
      newSet.delete(id)
    }
    setSelectedIds(newSet)
  }

  const handleAddToQueue = async () => {
    if (selectedIds.size === 0) return
    setAddingToQueue(true)
    try {
      await addToQueue(Array.from(selectedIds))
      setSelectedIds(new Set())
    } catch (error) {
      console.error('Failed to add to queue:', error)
    } finally {
      setAddingToQueue(false)
    }
  }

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
    search(localSearch)
  }

  const handleClearFilter = () => {
    setLocalSearch("")
    search("")
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      search(localSearch)
    }
  }

  const totalVendas = orders.reduce((sum, o) => sum + (o.ml_data?.price || 0), 0)

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Vendas do Mercado Livre</CardTitle>
          <CardDescription>Pedidos sincronizados do Supabase</CardDescription>
        </div>
        <div className="flex gap-2">
          {selectedIds.size > 0 && (
            <Button onClick={handleAddToQueue} disabled={addingToQueue}>
              {addingToQueue ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Plus className="h-4 w-4 mr-2" />
              )}
              Adicionar à fila ({selectedIds.size})
            </Button>
          )}
          <Button variant="outline" onClick={fetch} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Search */}
        <div className="flex gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[hsl(var(--muted-foreground))]" />
            <input
              type="text"
              placeholder="Buscar por SKU ou título..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full h-10 pl-9 pr-9 rounded-md border border-[hsl(var(--input))] bg-[hsl(var(--background))] text-sm focus:outline-none focus:ring-2 focus:ring-[hsl(var(--ring))]"
            />
            {localSearch && (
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
              <div className="text-xs text-[hsl(var(--muted-foreground))]">Selecionados</div>
              <Package className="w-4 h-4 text-[hsl(var(--info))]" />
            </div>
            <div className="text-2xl font-bold text-[hsl(var(--info))]">{selectedIds.size}</div>
            <div className="text-xs text-[hsl(var(--muted-foreground))] mt-1">para adicionar à fila</div>
          </div>
          <div className="p-4 rounded-lg bg-[hsl(var(--muted))]">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs text-[hsl(var(--muted-foreground))]">Total de Pedidos</div>
              <ShoppingCart className="w-4 h-4 text-[hsl(var(--muted-foreground))]" />
            </div>
            <div className="text-2xl font-bold">{paging?.total || 0}</div>
            <div className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
              {searchTerm ? `filtrado por "${searchTerm}"` : "sincronizados"}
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
                {searchTerm ? `Nenhum pedido encontrado para "${searchTerm}"` : "Nenhum pedido encontrado"}
              </div>
              {searchTerm && (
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
                    <TableHead className="w-12">
                      <Checkbox
                        checked={orders.length > 0 && selectedIds.size === orders.length}
                        onCheckedChange={handleSelectAll}
                      />
                    </TableHead>
                    <TableHead>ID ML</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Produto</TableHead>
                    <TableHead>Qtd</TableHead>
                    <TableHead>Preço</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Fila</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell>
                        <Checkbox
                          checked={selectedIds.has(order.id)}
                          onCheckedChange={(checked) => handleSelectOne(order.id, !!checked)}
                        />
                      </TableCell>
                      <TableCell className="font-mono text-xs text-[hsl(var(--info))]">
                        {order.ml_order_id}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {formatDate(order.ml_data?.date_created || "")}
                      </TableCell>
                      <TableCell className="font-mono font-semibold">
                        {order.sku}
                      </TableCell>
                      <TableCell className="max-w-xs truncate" title={order.title}>
                        {order.title}
                      </TableCell>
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
                        {order.internal_status && order.internal_status !== 'enviado' ? (
                          <Badge variant="info">Na fila</Badge>
                        ) : (
                          <span className="text-xs text-[hsl(var(--muted-foreground))]">-</span>
                        )}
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
