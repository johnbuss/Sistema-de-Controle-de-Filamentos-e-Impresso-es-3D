// app/configuracoes/page.tsx
"use client"

export const dynamic = 'force-dynamic'

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Badge } from "@/components/ui/Badge"
import { useSettings } from "@/hooks/useSettings"
import {
  Link2,
  Palette,
  Sliders,
  RefreshCw,
  Check,
  History,
  AlertTriangle,
} from "lucide-react"

export default function ConfiguracoesPage() {
  const { settings, loading, update } = useSettings()
  const [saving, setSaving] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [syncingHistory, setSyncingHistory] = useState(false)
  const [historyResult, setHistoryResult] = useState<{ success: boolean; message: string } | null>(null)

  // Local state for form
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('system')
  const [energyCost, setEnergyCost] = useState('0.85')
  const [defaultPriority, setDefaultPriority] = useState('3')
  const [syncInterval, setSyncInterval] = useState('5')

  // Initialize form values from settings
  useEffect(() => {
    if (settings.theme) setTheme(settings.theme)
    if (settings.defaults?.energy_cost) setEnergyCost(settings.defaults.energy_cost.toString())
    if (settings.defaults?.default_priority) setDefaultPriority(settings.defaults.default_priority.toString())
    if (settings.defaults?.sync_interval) setSyncInterval(settings.defaults.sync_interval.toString())
  }, [settings])

  const handleSaveGeneral = async () => {
    setSaving(true)
    try {
      await update('defaults', {
        energy_cost: parseFloat(energyCost),
        default_priority: parseInt(defaultPriority),
        sync_interval: parseInt(syncInterval),
      })
      await update('theme', theme)
    } catch (error) {
      console.error('Failed to save settings:', error)
    } finally {
      setSaving(false)
    }
  }

  const handleSync = async () => {
    setSyncing(true)
    try {
      const res = await fetch('/api/ml-sync')
      if (!res.ok) throw new Error('Sync failed')
    } catch (error) {
      console.error('Failed to sync:', error)
    } finally {
      setSyncing(false)
    }
  }

  const mlConnection = settings.ml_connection

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Configurações</h1>
        <p className="text-[hsl(var(--muted-foreground))]">
          Gerencie as configurações do sistema
        </p>
      </div>

      {/* Mercado Livre Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Link2 className="h-5 w-5" />
            <CardTitle>Mercado Livre</CardTitle>
          </div>
          <CardDescription>Conexão e sincronização com o Mercado Livre</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm">Status</span>
            <Badge variant={mlConnection?.access_token ? "success" : "destructive"}>
              {mlConnection?.access_token ? "Conectado" : "Desconectado"}
            </Badge>
          </div>

          {mlConnection?.email && (
            <div className="flex items-center justify-between">
              <span className="text-sm">Conta</span>
              <span className="text-sm text-[hsl(var(--muted-foreground))]">
                {mlConnection.email}
              </span>
            </div>
          )}

          {mlConnection?.connected_at && (
            <div className="flex items-center justify-between">
              <span className="text-sm">Última sincronização</span>
              <span className="text-sm text-[hsl(var(--muted-foreground))]">
                {new Date(mlConnection.connected_at).toLocaleString('pt-BR')}
              </span>
            </div>
          )}

          <div className="flex gap-2 pt-4">
            <Button variant="outline" onClick={async () => {
              try {
                const res = await fetch('/api/ml-auth')
                const data = await res.json()
                if (data.auth_url) {
                  window.location.href = data.auth_url
                } else {
                  alert(data.error || 'Erro ao obter URL de autorização')
                }
              } catch (error) {
                console.error('Erro:', error)
                alert('Erro ao conectar com Mercado Livre')
              }
            }}>
              Reconectar conta
            </Button>
            <Button onClick={handleSync} disabled={syncing}>
              {syncing ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4 mr-2" />
              )}
              Sincronizar agora
            </Button>
          </div>

          {/* Full History Sync */}
          <div className="border-t border-[hsl(var(--border))] pt-4 mt-4">
            <div className="flex items-start gap-2 mb-3">
              <AlertTriangle className="h-4 w-4 text-[hsl(var(--warning))] mt-0.5" />
              <div className="text-sm text-[hsl(var(--muted-foreground))]">
                <strong>Sincronização completa:</strong> Importa TODOS os pedidos do histórico do Mercado Livre.
                Use apenas uma vez. Pode demorar vários minutos.
              </div>
            </div>
            <Button
              variant="outline"
              onClick={async () => {
                if (!confirm('Isso vai sincronizar TODOS os pedidos do histórico. Pode demorar vários minutos. Continuar?')) return
                setSyncingHistory(true)
                setHistoryResult(null)
                try {
                  const res = await fetch('/api/ml-sync-history', { method: 'POST' })
                  const data = await res.json()
                  if (data.success) {
                    setHistoryResult({
                      success: true,
                      message: `Sincronizados ${data.total_synced} pedidos de ${data.total_found} encontrados.`
                    })
                  } else {
                    setHistoryResult({ success: false, message: data.error || 'Erro desconhecido' })
                  }
                } catch (error) {
                  setHistoryResult({ success: false, message: 'Erro ao conectar com o servidor' })
                } finally {
                  setSyncingHistory(false)
                }
              }}
              disabled={syncingHistory}
            >
              {syncingHistory ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <History className="h-4 w-4 mr-2" />
              )}
              {syncingHistory ? 'Sincronizando histórico...' : 'Sincronizar histórico completo'}
            </Button>
            {historyResult && (
              <div className={`mt-2 text-sm ${historyResult.success ? 'text-[hsl(var(--success))]' : 'text-[hsl(var(--destructive))]'}`}>
                {historyResult.message}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Appearance Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Palette className="h-5 w-5" />
            <CardTitle>Aparência</CardTitle>
          </div>
          <CardDescription>Personalize a aparência do sistema</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Tema</label>
              <div className="flex gap-2">
                {(['light', 'dark', 'system'] as const).map((t) => (
                  <Button
                    key={t}
                    variant={theme === t ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setTheme(t)}
                  >
                    {t === 'light' ? 'Claro' : t === 'dark' ? 'Escuro' : 'Sistema'}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* General Settings Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Sliders className="h-5 w-5" />
            <CardTitle>Geral</CardTitle>
          </div>
          <CardDescription>Configurações gerais do sistema</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">
                Custo energia (R$/kWh)
              </label>
              <input
                type="number"
                step="0.01"
                value={energyCost}
                onChange={(e) => setEnergyCost(e.target.value)}
                className="w-full h-10 px-3 rounded-md border border-[hsl(var(--input))] bg-[hsl(var(--background))] text-sm"
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">
                Prioridade padrão
              </label>
              <select
                value={defaultPriority}
                onChange={(e) => setDefaultPriority(e.target.value)}
                className="w-full h-10 px-3 rounded-md border border-[hsl(var(--input))] bg-[hsl(var(--background))] text-sm"
              >
                <option value="1">P1 - Alta</option>
                <option value="2">P2 - Média</option>
                <option value="3">P3 - Normal</option>
              </select>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">
                Intervalo de sync (min)
              </label>
              <select
                value={syncInterval}
                onChange={(e) => setSyncInterval(e.target.value)}
                className="w-full h-10 px-3 rounded-md border border-[hsl(var(--input))] bg-[hsl(var(--background))] text-sm"
              >
                <option value="5">5 minutos</option>
                <option value="10">10 minutos</option>
                <option value="15">15 minutos</option>
                <option value="30">30 minutos</option>
              </select>
            </div>
          </div>

          <div className="pt-4">
            <Button onClick={handleSaveGeneral} disabled={saving}>
              {saving ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Check className="h-4 w-4 mr-2" />
              )}
              Salvar alterações
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
