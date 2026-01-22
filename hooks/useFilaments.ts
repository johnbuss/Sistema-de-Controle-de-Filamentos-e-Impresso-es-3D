// hooks/useFilaments.ts
"use client"

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Filament } from '@/types'
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js'

export function useFilaments() {
  const [filaments, setFilaments] = useState<Filament[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const supabase = createClient()

  const fetchFilaments = useCallback(async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('filaments')
        .select('*')
        .order('color', { ascending: true })

      if (error) throw error
      setFilaments(data || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar filamentos')
    } finally {
      setLoading(false)
    }
  }, [supabase])

  useEffect(() => {
    fetchFilaments()
  }, [fetchFilaments])

  useEffect(() => {
    const channel = supabase
      .channel('filaments-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'filaments' },
        (payload: RealtimePostgresChangesPayload<Filament>) => {
          if (payload.eventType === 'INSERT') {
            setFilaments(prev => [...prev, payload.new as Filament])
          } else if (payload.eventType === 'UPDATE') {
            setFilaments(prev =>
              prev.map(f => f.id === (payload.new as Filament).id ? payload.new as Filament : f)
            )
          } else if (payload.eventType === 'DELETE') {
            setFilaments(prev => prev.filter(f => f.id !== (payload.old as Filament).id))
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase])

  const createFilament = useCallback(async (filament: Omit<Filament, 'id' | 'created_at' | 'updated_at'>) => {
    const { error } = await supabase.from('filaments').insert(filament)
    if (error) throw error
  }, [supabase])

  const updateFilament = useCallback(async (id: string, updates: Partial<Filament>) => {
    const { error } = await supabase.from('filaments').update(updates).eq('id', id)
    if (error) throw error
  }, [supabase])

  const deleteFilament = useCallback(async (id: string) => {
    const { error } = await supabase.from('filaments').delete().eq('id', id)
    if (error) throw error
  }, [supabase])

  return {
    filaments,
    loading,
    error,
    fetch: fetchFilaments,
    create: createFilament,
    update: updateFilament,
    delete: deleteFilament,
  }
}
