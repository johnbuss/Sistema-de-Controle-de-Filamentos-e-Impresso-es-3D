// hooks/useSettings.ts
"use client"

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Setting } from '@/types'
import type { Json } from '@/lib/supabase/types'

interface SettingsMap {
  ml_connection?: {
    access_token?: string
    refresh_token?: string
    user_id?: string
    email?: string
    connected_at?: string
  }
  theme?: 'light' | 'dark' | 'system'
  defaults?: {
    energy_cost: number
    default_priority: number
    sync_interval: number
  }
}

export function useSettings() {
  const [settings, setSettings] = useState<SettingsMap>({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const supabase = createClient()

  const fetchSettings = useCallback(async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('settings')
        .select('*')

      if (error) throw error

      const settingsMap: SettingsMap = {}
      ;(data as unknown as Setting[] | null)?.forEach((setting) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ;(settingsMap as any)[setting.key] = setting.value
      })
      setSettings(settingsMap)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar configurações')
    } finally {
      setLoading(false)
    }
  }, [supabase])

  useEffect(() => {
    fetchSettings()
  }, [fetchSettings])

  const updateSetting = useCallback(async <K extends keyof SettingsMap>(
    key: K,
    value: SettingsMap[K]
  ) => {
    const { error } = await supabase
      .from('settings')
      .upsert({ key, value: value as unknown as Json })

    if (error) throw error
    setSettings(prev => ({ ...prev, [key]: value }))
  }, [supabase])

  return {
    settings,
    loading,
    error,
    fetch: fetchSettings,
    update: updateSetting,
  }
}
