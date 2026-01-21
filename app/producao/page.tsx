"use client"

import { useState, useEffect, useMemo } from "react"
import { collection, onSnapshot, doc, updateDoc, query, orderBy } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import {
  LayoutGrid,
  List,
  Calendar,
  Package,
  Printer,
  Check,
  Truck,
  Clock,
  AlertTriangle,
  ChevronRight,
  RefreshCw,
} from "lucide-react"
import type { FirebaseOrder, OrderStatus } from "@/types"

const STATUS_CONFIG: Record<OrderStatus, {
  label: string
  icon: React.ElementType
  color: string
  bgColor: string
}> = {
  afazer: {
    label: "A Fazer",
    icon: Clock,
    color: "text-[hsl(var(--warning))]",
    bgColor: "bg-[hsl(var(--warning))]/10 border-[hsl(var(--warning))]/30",
  },
  emimpressao: {
    label: "Em Impressão",
    icon: Printer,
    color: "text-[hsl(var(--info))]",
    bgColor: "bg-[hsl(var(--info))]/10 border-[hsl(var(--info))]/30",
  },
  pronto: {
    label: "Pronto",
    icon: Check,
    color: "text-[hsl(var(--success))]",
    bgColor: "bg-[hsl(var(--success))]/10 border-[hsl(var(--success))]/30",
  },
  enviado: {
    label: "Enviado",
    icon: Truck,
    color: "text-[hsl(var(--muted-foreground))]",
    bgColor: "bg-[hsl(var(--muted))] border-[hsl(var(--border))]",
  },
  cancelado: {
    label: "Cancelado",
    icon: AlertTriangle,
    color: "text-[hsl(var(--destructive))]",
    bgColor: "bg-[hsl(var(--destructive))]/10 border-[hsl(var(--destructive))]/30",
  },
  devolvido: {
    label: "Devolvido",
    icon: Package,
    color: "text-[hsl(var(--destructive))]",
    bgColor: "bg-[hsl(var(--destructive))]/10 border-[hsl(var(--destructive))]/30",
  },
}

const KANBAN_COLUMNS: OrderStatus[] = ["afazer", "emimpressao", "pronto", "enviado"]

export default function ProducaoPage() {
  const [orders, setOrders] = useState<FirebaseOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState<string | null>(null)

  useEffect(() => {
    const q = query(collection(db, "orders"), orderBy("syncedAt", "desc"))
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const orderList = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as FirebaseOrder[]
      setOrders(orderList)
      setLoading(false)
    })

    return () => unsubscribe()
  }, [])

  // Filter orders that are in production flow
  const productionOrders = useMemo(() => {
    return orders.filter((o) =>
      o.internalStatus && KANBAN_COLUMNS.includes(o.internalStatus)
    )
  }, [orders])

  // Group orders by status for Kanban
  const ordersByStatus = useMemo(() => {
    const grouped: Record<OrderStatus, FirebaseOrder[]> = {
      afazer: [],
      emimpressao: [],
      pronto: [],
      enviado: [],
      cancelado: [],
      devolvido: [],
    }

    productionOrders.forEach((order) => {
      const status = order.internalStatus || "afazer"
      grouped[status].push(order)
    })

    // Sort each group by priority
    Object.keys(grouped).forEach((status) => {
      grouped[status as OrderStatus].sort((a, b) =>
        (a.priority || 3) - (b.priority || 3)
      )
    })

    return grouped
  }, [productionOrders])

  // List view: sorted by priority
  const sortedByPriority = useMemo(() => {
    return [...productionOrders]
      .filter((o) => o.internalStatus !== "enviado")
      .sort((a, b) => {
        // First by priority
        const priorityDiff = (a.priority || 3) - (b.priority || 3)
        if (priorityDiff !== 0) return priorityDiff
        // Then by sync date
        return (b.syncedAt || 0) - (a.syncedAt || 0)
      })
  }, [productionOrders])

  const moveToNextStatus = async (order: FirebaseOrder) => {
    if (!order.id || !order.internalStatus) return

    const currentIndex = KANBAN_COLUMNS.indexOf(order.internalStatus)
    if (currentIndex >= KANBAN_COLUMNS.length - 1) return

    const nextStatus = KANBAN_COLUMNS[currentIndex + 1]

    setUpdating(order.id)
    try {
      await updateDoc(doc(db, "orders", order.id), {
        internalStatus: nextStatus,
        updatedAt: Date.now(),
      })
    } catch (error) {
      console.error("Error updating order status:", error)
    } finally {
      setUpdating(null)
    }
  }

  const updatePriority = async (order: FirebaseOrder, priority: number) => {
    if (!order.id) return

    setUpdating(order.id)
    try {
      await updateDoc(doc(db, "orders", order.id), {
        priority,
        updatedAt: Date.now(),
      })
    } catch (error) {
      console.error("Error updating order priority:", error)
    } finally {
      setUpdating(null)
    }
  }

  const formatDate = (timestamp?: number) => {
    if (!timestamp) return "-"
    return new Date(timestamp).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
    })
  }

  const OrderCard = ({ order }: { order: FirebaseOrder }) => {
    const config = STATUS_CONFIG[order.internalStatus || "afazer"]
    const Icon = config.icon
    const isUpdating = updating === order.id

    return (
      <div
        className={`p-3 rounded-lg border ${config.bgColor} transition-all hover:shadow-md`}
      >
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="font-mono text-xs text-[hsl(var(--muted-foreground))]">
            {order.id?.slice(-8)}
          </div>
          <Badge
            variant={order.priority === 1 ? "destructive" : order.priority === 2 ? "warning" : "secondary"}
            className="text-[10px]"
          >
            P{order.priority || 3}
          </Badge>
        </div>

        <div className="font-semibold text-sm mb-1 truncate" title={order.sku}>
          {order.sku}
        </div>

        {order.ml_cached_data && (
          <div className="text-xs text-[hsl(var(--muted-foreground))] truncate mb-2">
            {order.ml_cached_data.title?.slice(0, 40)}...
          </div>
        )}

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1 text-xs text-[hsl(var(--muted-foreground))]">
            <Icon className={`h-3 w-3 ${config.color}`} />
            {formatDate(order.syncedAt)}
          </div>

          {order.internalStatus !== "enviado" && (
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => moveToNextStatus(order)}
              disabled={isUpdating}
            >
              {isUpdating ? (
                <RefreshCw className="h-3 w-3 animate-spin" />
              ) : (
                <ChevronRight className="h-3 w-3" />
              )}
            </Button>
          )}
        </div>
      </div>
    )
  }

  const KanbanColumn = ({ status }: { status: OrderStatus }) => {
    const config = STATUS_CONFIG[status]
    const Icon = config.icon
    const columnOrders = ordersByStatus[status]

    return (
      <div className="flex flex-col min-w-[280px] max-w-[320px]">
        <div className={`p-3 rounded-t-lg border-b-0 ${config.bgColor}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Icon className={`h-4 w-4 ${config.color}`} />
              <span className="font-semibold text-sm">{config.label}</span>
            </div>
            <Badge variant="secondary">{columnOrders.length}</Badge>
          </div>
        </div>
        <div className={`flex-1 p-2 space-y-2 rounded-b-lg border ${config.bgColor} min-h-[400px] max-h-[calc(100vh-300px)] overflow-y-auto`}>
          {columnOrders.length === 0 ? (
            <div className="text-center py-8 text-sm text-[hsl(var(--muted-foreground))]">
              Nenhum pedido
            </div>
          ) : (
            columnOrders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))
          )}
        </div>
      </div>
    )
  }

  const ListView = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <List className="h-5 w-5" />
          Lista de Prioridade
        </CardTitle>
      </CardHeader>
      <CardContent>
        {sortedByPriority.length === 0 ? (
          <div className="text-center py-12 text-[hsl(var(--muted-foreground))]">
            <Package className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Nenhum pedido na fila de produção</p>
          </div>
        ) : (
          <div className="space-y-2">
            {sortedByPriority.map((order, index) => {
              const config = STATUS_CONFIG[order.internalStatus || "afazer"]
              const Icon = config.icon
              const isUpdating = updating === order.id

              return (
                <div
                  key={order.id}
                  className={`flex items-center gap-4 p-3 rounded-lg border ${config.bgColor} transition-all hover:shadow-md`}
                >
                  <div className="font-mono text-lg font-bold text-[hsl(var(--muted-foreground))] w-8">
                    #{index + 1}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold">{order.sku}</span>
                      <Badge variant={order.priority === 1 ? "destructive" : order.priority === 2 ? "warning" : "secondary"}>
                        P{order.priority || 3}
                      </Badge>
                    </div>
                    <div className="text-xs text-[hsl(var(--muted-foreground))] truncate">
                      {order.ml_cached_data?.title}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className={`flex items-center gap-1 px-2 py-1 rounded ${config.bgColor}`}>
                      <Icon className={`h-4 w-4 ${config.color}`} />
                      <span className="text-sm">{config.label}</span>
                    </div>

                    <div className="flex gap-1">
                      {[1, 2, 3].map((p) => (
                        <Button
                          key={p}
                          variant={order.priority === p ? "default" : "outline"}
                          size="icon"
                          className="h-7 w-7 text-xs"
                          onClick={() => updatePriority(order, p)}
                          disabled={isUpdating}
                        >
                          {p}
                        </Button>
                      ))}
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => moveToNextStatus(order)}
                      disabled={isUpdating || order.internalStatus === "enviado"}
                    >
                      {isUpdating ? (
                        <RefreshCw className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          Avançar
                          <ChevronRight className="h-4 w-4 ml-1" />
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>
    </Card>
  )

  const CalendarView = () => {
    // Group orders by date for timeline view
    const ordersByDate = useMemo(() => {
      const grouped: Record<string, FirebaseOrder[]> = {}

      productionOrders.forEach((order) => {
        const date = order.syncedAt
          ? new Date(order.syncedAt).toISOString().split("T")[0]
          : "sem-data"

        if (!grouped[date]) {
          grouped[date] = []
        }
        grouped[date].push(order)
      })

      return Object.entries(grouped)
        .sort(([a], [b]) => b.localeCompare(a))
        .slice(0, 14) // Last 14 days
    }, [productionOrders])

    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Timeline de Pedidos
          </CardTitle>
        </CardHeader>
        <CardContent>
          {ordersByDate.length === 0 ? (
            <div className="text-center py-12 text-[hsl(var(--muted-foreground))]">
              <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Nenhum pedido para exibir</p>
            </div>
          ) : (
            <div className="space-y-6">
              {ordersByDate.map(([date, dateOrders]) => (
                <div key={date}>
                  <div className="flex items-center gap-3 mb-3">
                    <div className="h-3 w-3 rounded-full bg-[hsl(var(--primary))]" />
                    <h3 className="font-semibold">
                      {date === "sem-data"
                        ? "Sem data"
                        : new Date(date + "T12:00:00").toLocaleDateString("pt-BR", {
                            weekday: "long",
                            day: "2-digit",
                            month: "long",
                          })}
                    </h3>
                    <Badge variant="secondary">{dateOrders.length} pedidos</Badge>
                  </div>

                  <div className="ml-6 border-l-2 border-[hsl(var(--border))] pl-4 space-y-2">
                    {dateOrders.map((order) => {
                      const config = STATUS_CONFIG[order.internalStatus || "afazer"]
                      const Icon = config.icon

                      return (
                        <div
                          key={order.id}
                          className={`p-3 rounded-lg border ${config.bgColor}`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Icon className={`h-4 w-4 ${config.color}`} />
                              <span className="font-semibold">{order.sku}</span>
                              <Badge variant="secondary" className="text-[10px]">
                                P{order.priority || 3}
                              </Badge>
                            </div>
                            <span className="text-xs text-[hsl(var(--muted-foreground))]">
                              {config.label}
                            </span>
                          </div>
                          {order.ml_cached_data && (
                            <div className="text-xs text-[hsl(var(--muted-foreground))] mt-1 truncate">
                              {order.ml_cached_data.title}
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <RefreshCw className="h-8 w-8 animate-spin text-[hsl(var(--muted-foreground))]" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Produção</h1>
          <p className="text-[hsl(var(--muted-foreground))]">
            Gerencie a fila de impressão 3D
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-[hsl(var(--muted-foreground))]">
          <Package className="h-4 w-4" />
          {productionOrders.length} pedidos na fila
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="kanban">
        <TabsList>
          <TabsTrigger value="kanban">
            <LayoutGrid className="h-4 w-4 mr-2" />
            Kanban
          </TabsTrigger>
          <TabsTrigger value="lista">
            <List className="h-4 w-4 mr-2" />
            Lista
          </TabsTrigger>
          <TabsTrigger value="calendario">
            <Calendar className="h-4 w-4 mr-2" />
            Calendário
          </TabsTrigger>
        </TabsList>

        <TabsContent value="kanban" className="mt-6">
          <div className="flex gap-4 overflow-x-auto pb-4">
            {KANBAN_COLUMNS.map((status) => (
              <KanbanColumn key={status} status={status} />
            ))}
          </div>
        </TabsContent>

        <TabsContent value="lista" className="mt-6">
          <ListView />
        </TabsContent>

        <TabsContent value="calendario" className="mt-6">
          <CalendarView />
        </TabsContent>
      </Tabs>
    </div>
  )
}
