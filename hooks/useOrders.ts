// hooks/useOrders.ts
"use client"

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Order, OrdersResponse } from '@/types'
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js'

interface UseOrdersOptions {
  limit?: number
  status?: Order['internal_status'] | null
  inQueueOnly?: boolean // Filter to only orders in production queue (afazer, emimpressao, pronto, enviado)
}

const QUEUE_STATUSES: Order['internal_status'][] = ['afazer', 'emimpressao', 'pronto', 'enviado']

export function useOrders(options: UseOrdersOptions = {}) {
  const { limit = 50, status = null, inQueueOnly = false } = options

  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [paging, setPaging] = useState<OrdersResponse['paging'] | null>(null)
  const [offset, setOffset] = useState(0)
  const [searchTerm, setSearchTerm] = useState('')

  const supabase = createClient()

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      let query = supabase
        .from('orders')
        .select('*', { count: 'exact' })

      if (status) {
        query = query.eq('internal_status', status)
      } else if (inQueueOnly) {
        query = query.in('internal_status', QUEUE_STATUSES)
      }

      if (searchTerm) {
        query = query.or(`sku.ilike.%${searchTerm}%,title.ilike.%${searchTerm}%`)
      }

      query = query
        .order('priority', { ascending: true })
        .order('shipping_deadline', { ascending: true, nullsFirst: false })
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1)

      const { data, error: queryError, count } = await query

      if (queryError) throw queryError

      setOrders((data || []) as unknown as Order[])
      setPaging({
        total: count || 0,
        limit,
        offset,
        has_next: (count || 0) > offset + limit,
        has_prev: offset > 0,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar pedidos')
    } finally {
      setLoading(false)
    }
  }, [supabase, status, inQueueOnly, searchTerm, offset, limit])

  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

  useEffect(() => {
    const channel = supabase
      .channel('orders-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        (payload: RealtimePostgresChangesPayload<Order>) => {
          if (payload.eventType === 'INSERT') {
            setOrders(prev => [payload.new as Order, ...prev])
          } else if (payload.eventType === 'UPDATE') {
            setOrders(prev =>
              prev.map(o => o.id === (payload.new as Order).id ? payload.new as Order : o)
            )
          } else if (payload.eventType === 'DELETE') {
            setOrders(prev => prev.filter(o => o.id !== (payload.old as Order).id))
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase])

  const nextPage = useCallback(() => {
    if (paging?.has_next) {
      setOffset(prev => prev + limit)
    }
  }, [paging, limit])

  const prevPage = useCallback(() => {
    if (paging?.has_prev) {
      setOffset(prev => Math.max(0, prev - limit))
    }
  }, [paging, limit])

  const goToFirstPage = useCallback(() => {
    setOffset(0)
  }, [])

  const search = useCallback((term: string) => {
    setSearchTerm(term)
    setOffset(0)
  }, [])

  const updateOrder = useCallback(async (id: string, updates: Partial<Order>) => {
    const { error } = await supabase
      .from('orders')
      // @ts-ignore - Supabase type inference issue with partial updates
      .update(updates)
      .eq('id', id)

    if (error) throw error
  }, [supabase])

  const addToQueue = useCallback(async (orderIds: string[]) => {
    const { data: ordersData } = await supabase
      .from('orders')
      .select('id, sku')
      .in('id', orderIds) as { data: { id: string; sku: string }[] | null }

    if (!ordersData) return

    const skus = [...new Set(ordersData.map(o => o.sku))]
    const { data: products } = await supabase
      .from('products')
      .select('sku, default_priority')
      .in('sku', skus) as { data: { sku: string; default_priority: number }[] | null }

    const priorityMap = new Map(products?.map(p => [p.sku, p.default_priority]) || [])

    for (const order of ordersData) {
      const priority = priorityMap.get(order.sku) || 3
      await supabase
        .from('orders')
        // @ts-ignore - Supabase type inference issue with partial updates
        .update({ internal_status: 'afazer' as const, priority })
        .eq('id', order.id)
    }
  }, [supabase])

  return {
    orders,
    loading,
    error,
    paging,
    searchTerm,
    fetch: fetchOrders,
    nextPage,
    prevPage,
    goToFirstPage,
    search,
    updateOrder,
    addToQueue,
  }
}
