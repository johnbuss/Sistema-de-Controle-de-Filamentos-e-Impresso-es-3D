// hooks/usePrints.ts
"use client"

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Print } from '@/types'
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js'

export function usePrints(limitCount = 100) {
  const [prints, setPrints] = useState<Print[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const supabase = createClient()

  const fetchPrints = useCallback(async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('prints')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limitCount)

      if (error) throw error
      setPrints(data || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar impressões')
    } finally {
      setLoading(false)
    }
  }, [supabase, limitCount])

  useEffect(() => {
    fetchPrints()
  }, [fetchPrints])

  useEffect(() => {
    const channel = supabase
      .channel('prints-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'prints' },
        (payload: RealtimePostgresChangesPayload<Print>) => {
          if (payload.eventType === 'INSERT') {
            setPrints(prev => [payload.new as Print, ...prev].slice(0, limitCount))
          } else if (payload.eventType === 'UPDATE') {
            setPrints(prev =>
              prev.map(p => p.id === (payload.new as Print).id ? payload.new as Print : p)
            )
          } else if (payload.eventType === 'DELETE') {
            setPrints(prev => prev.filter(p => p.id !== (payload.old as Print).id))
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase, limitCount])

  const createPrint = useCallback(async (print: Omit<Print, 'id' | 'created_at'>) => {
    const { error } = await supabase.from('prints').insert(print)
    if (error) throw error
  }, [supabase])

  const removePrint = useCallback(async (id: string) => {
    const { error } = await supabase.from('prints').delete().eq('id', id)
    if (error) throw error
  }, [supabase])

  return {
    prints,
    loading,
    error,
    fetch: fetchPrints,
    create: createPrint,
    remove: removePrint,
  }
}
