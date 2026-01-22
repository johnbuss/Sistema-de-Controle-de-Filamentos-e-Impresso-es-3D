"use client"

export const dynamic = 'force-dynamic'

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import type { Printer } from "@/types"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import {
  Printer as PrinterIcon,
  Plus,
  Trash2,
  Power,
  PowerOff,
  Settings,
  Activity,
} from "lucide-react"

const STATUS_CONFIG: Record<Printer["status"], { label: string; variant: "success" | "secondary" | "info" | "warning"; icon: typeof Power }> = {
  disponivel: { label: "Disponível", variant: "success", icon: Power },
  imprimindo: { label: "Imprimindo", variant: "info", icon: Activity },
  manutencao: { label: "Manutenção", variant: "warning", icon: Settings },
}

export default function ImpressorasPage() {
  const supabase = createClient()
  const [printers, setPrinters] = useState<Printer[]>([])
  const [loading, setLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showForm, setShowForm] = useState(false)

  const [formData, setFormData] = useState({
    name: "",
    model: "",
  })

  useEffect(() => {
    // Initial fetch
    const fetchPrinters = async () => {
      const { data } = await supabase
        .from('printers')
        .select('*')
        .order('created_at', { ascending: false })
      if (data) setPrinters(data)
      setLoading(false)
    }
    fetchPrinters()

    // Real-time subscription
    const channel = supabase
      .channel('printers_changes')
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'printers' },
        () => fetchPrinters()
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase])

  const handleAdd = async () => {
    if (!formData.name || !formData.model) {
      alert("Preencha todos os campos")
      return
    }

    setIsSubmitting(true)
    try {
      await supabase.from('printers').insert({
        name: formData.name,
        model: formData.model,
        status: 'disponivel' as const,
      })
      setFormData({ name: "", model: "" })
      setShowForm(false)
    } catch (error) {
      console.error("Error adding printer:", error)
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir esta impressora?")) return
    try {
      await supabase.from('printers').delete().eq('id', id)
    } catch (error) {
      console.error("Error deleting printer:", error)
    }
  }

  const toggleStatus = async (printer: Printer) => {
    const newStatus: Printer['status'] = printer.status === "disponivel" ? "manutencao" : "disponivel"
    try {
      await supabase.from('printers').update({ status: newStatus }).eq('id', printer.id)
    } catch (error) {
      console.error("Error updating printer status:", error)
    }
  }

  const formatDate = (dateString?: string) => {
    if (!dateString) return "Nunca"
    return new Date(dateString).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
    })
  }

  // Calculate stats
  const availablePrinters = printers.filter((p) => p.status === "disponivel")
  const printingPrinters = printers.filter((p) => p.status === "imprimindo")

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Impressoras</h1>
          <p className="text-[hsl(var(--muted-foreground))]">
            Gerencie suas impressoras 3D
          </p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          <Plus className="w-4 h-4 mr-2" />
          Nova Impressora
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs text-[hsl(var(--muted-foreground))]">Total de Impressoras</div>
              <PrinterIcon className="h-4 w-4 text-[hsl(var(--muted-foreground))]" />
            </div>
            <div className="text-2xl font-bold">{printers.length}</div>
            <p className="text-xs text-[hsl(var(--muted-foreground))]">cadastradas</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs text-[hsl(var(--muted-foreground))]">Disponíveis</div>
              <Power className="h-4 w-4 text-[hsl(var(--success))]" />
            </div>
            <div className="text-2xl font-bold text-[hsl(var(--success))]">{availablePrinters.length}</div>
            <p className="text-xs text-[hsl(var(--muted-foreground))]">prontas para uso</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs text-[hsl(var(--muted-foreground))]">Imprimindo</div>
              <Activity className="h-4 w-4 text-[hsl(var(--info))]" />
            </div>
            <div className="text-2xl font-bold text-[hsl(var(--info))]">{printingPrinters.length}</div>
            <p className="text-xs text-[hsl(var(--muted-foreground))]">em atividade</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs text-[hsl(var(--muted-foreground))]">Em Manutenção</div>
              <Settings className="h-4 w-4 text-[hsl(var(--warning))]" />
            </div>
            <div className="text-2xl font-bold text-[hsl(var(--warning))]">{printers.filter(p => p.status === "manutencao").length}</div>
            <p className="text-xs text-[hsl(var(--muted-foreground))]">indisponíveis</p>
          </CardContent>
        </Card>
      </div>

      {/* Add Form */}
      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>Nova Impressora</CardTitle>
            <CardDescription>Cadastre uma nova impressora 3D</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Input
                label="Nome"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ex: Bambu A1 #1"
              />
              <Input
                label="Modelo"
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                placeholder="Ex: Bambu Lab A1"
              />
              <div className="flex items-end gap-2">
                <Button onClick={handleAdd} isLoading={isSubmitting} disabled={isSubmitting}>
                  <Plus className="w-4 h-4 mr-2" />
                  Adicionar
                </Button>
                <Button variant="outline" onClick={() => setShowForm(false)}>
                  Cancelar
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Printers Grid */}
      {loading ? (
        <div className="flex items-center justify-center h-48">
          <Activity className="h-8 w-8 animate-spin text-[hsl(var(--muted-foreground))]" />
        </div>
      ) : printers.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <PrinterIcon className="h-12 w-12 mx-auto mb-4 text-[hsl(var(--muted-foreground))] opacity-50" />
            <p className="text-[hsl(var(--muted-foreground))]">Nenhuma impressora cadastrada</p>
            <Button className="mt-4" onClick={() => setShowForm(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Adicionar Primeira Impressora
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {printers.map((printer) => {
            const config = STATUS_CONFIG[printer.status]
            const Icon = config.icon

            return (
              <Card key={printer.id} className="overflow-hidden">
                <div className={`h-1 ${printer.status === "imprimindo" ? "bg-[hsl(var(--info))]" : printer.status === "disponivel" ? "bg-[hsl(var(--success))]" : "bg-[hsl(var(--warning))]"}`} />
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{printer.name}</CardTitle>
                      <CardDescription>{printer.model}</CardDescription>
                    </div>
                    <Badge variant={config.variant}>
                      <Icon className="h-3 w-3 mr-1" />
                      {config.label}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between text-xs text-[hsl(var(--muted-foreground))] mb-4">
                    <span>Cadastrada em:</span>
                    <span>{formatDate(printer.created_at)}</span>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant={printer.status === "disponivel" ? "outline" : "default"}
                      size="sm"
                      className="flex-1"
                      onClick={() => toggleStatus(printer)}
                      disabled={printer.status === "imprimindo"}
                    >
                      {printer.status === "disponivel" ? (
                        <>
                          <PowerOff className="h-4 w-4 mr-1" />
                          Manutenção
                        </>
                      ) : printer.status === "manutencao" ? (
                        <>
                          <Power className="h-4 w-4 mr-1" />
                          Disponível
                        </>
                      ) : (
                        <>
                          <Activity className="h-4 w-4 mr-1" />
                          Imprimindo...
                        </>
                      )}
                    </Button>
                    <Button variant="outline" size="icon">
                      <Settings className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="destructive"
                      size="icon"
                      onClick={() => handleDelete(printer.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
