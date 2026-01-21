"use client"

import { useState, useEffect } from "react"
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import {
  Printer,
  Plus,
  Trash2,
  Power,
  PowerOff,
  Settings,
  Activity,
  Clock,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react"

interface PrinterDevice {
  id?: string
  name: string
  model: string
  status: "online" | "offline" | "printing" | "error"
  currentJob?: string
  totalPrints: number
  totalHours: number
  lastMaintenance?: number
  createdAt?: number
}

const STATUS_CONFIG: Record<PrinterDevice["status"], { label: string; variant: "success" | "secondary" | "info" | "destructive"; icon: typeof Power }> = {
  online: { label: "Online", variant: "success", icon: Power },
  offline: { label: "Offline", variant: "secondary", icon: PowerOff },
  printing: { label: "Imprimindo", variant: "info", icon: Activity },
  error: { label: "Erro", variant: "destructive", icon: AlertTriangle },
}

export default function ImpressorasPage() {
  const [printers, setPrinters] = useState<PrinterDevice[]>([])
  const [loading, setLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showForm, setShowForm] = useState(false)

  const [formData, setFormData] = useState({
    name: "",
    model: "",
  })

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "printers"), (snapshot) => {
      const printerList = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as PrinterDevice[]
      setPrinters(printerList)
      setLoading(false)
    })

    return () => unsubscribe()
  }, [])

  const handleAdd = async () => {
    if (!formData.name || !formData.model) {
      alert("Preencha todos os campos")
      return
    }

    setIsSubmitting(true)
    try {
      await addDoc(collection(db, "printers"), {
        name: formData.name,
        model: formData.model,
        status: "offline",
        totalPrints: 0,
        totalHours: 0,
        createdAt: Date.now(),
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
      await deleteDoc(doc(db, "printers", id))
    } catch (error) {
      console.error("Error deleting printer:", error)
    }
  }

  const toggleStatus = async (printer: PrinterDevice) => {
    if (!printer.id) return

    const newStatus = printer.status === "online" ? "offline" : "online"

    try {
      await updateDoc(doc(db, "printers", printer.id), {
        status: newStatus,
      })
    } catch (error) {
      console.error("Error updating printer status:", error)
    }
  }

  const formatDate = (timestamp?: number) => {
    if (!timestamp) return "Nunca"
    return new Date(timestamp).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
    })
  }

  // Calculate stats
  const onlinePrinters = printers.filter((p) => p.status === "online" || p.status === "printing")
  const printingPrinters = printers.filter((p) => p.status === "printing")
  const totalPrints = printers.reduce((sum, p) => sum + (p.totalPrints || 0), 0)
  const totalHours = printers.reduce((sum, p) => sum + (p.totalHours || 0), 0)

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
              <Printer className="h-4 w-4 text-[hsl(var(--muted-foreground))]" />
            </div>
            <div className="text-2xl font-bold">{printers.length}</div>
            <p className="text-xs text-[hsl(var(--muted-foreground))]">cadastradas</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs text-[hsl(var(--muted-foreground))]">Online</div>
              <Power className="h-4 w-4 text-[hsl(var(--success))]" />
            </div>
            <div className="text-2xl font-bold text-[hsl(var(--success))]">{onlinePrinters.length}</div>
            <p className="text-xs text-[hsl(var(--muted-foreground))]">disponíveis</p>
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
              <div className="text-xs text-[hsl(var(--muted-foreground))]">Horas Totais</div>
              <Clock className="h-4 w-4 text-[hsl(var(--warning))]" />
            </div>
            <div className="text-2xl font-bold text-[hsl(var(--warning))]">{totalHours.toFixed(0)}h</div>
            <p className="text-xs text-[hsl(var(--muted-foreground))}">{totalPrints} impressões</p>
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
            <Printer className="h-12 w-12 mx-auto mb-4 text-[hsl(var(--muted-foreground))] opacity-50" />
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
                <div className={`h-1 ${printer.status === "printing" ? "bg-[hsl(var(--info))]" : printer.status === "online" ? "bg-[hsl(var(--success))]" : printer.status === "error" ? "bg-[hsl(var(--destructive))]" : "bg-[hsl(var(--muted))]"}`} />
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
                  {printer.currentJob && printer.status === "printing" && (
                    <div className="mb-4 p-3 rounded-lg bg-[hsl(var(--info))]/10 border border-[hsl(var(--info))]/30">
                      <div className="flex items-center gap-2 text-sm">
                        <Activity className="h-4 w-4 text-[hsl(var(--info))] animate-pulse" />
                        <span className="font-medium">Imprimindo:</span>
                        <span className="text-[hsl(var(--muted-foreground))]">{printer.currentJob}</span>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                      <div className="text-xs text-[hsl(var(--muted-foreground))]">Impressões</div>
                      <div className="text-lg font-semibold">{printer.totalPrints || 0}</div>
                    </div>
                    <div>
                      <div className="text-xs text-[hsl(var(--muted-foreground))]">Horas de Uso</div>
                      <div className="text-lg font-semibold">{(printer.totalHours || 0).toFixed(1)}h</div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-[hsl(var(--muted-foreground))] mb-4">
                    <span>Última manutenção:</span>
                    <span>{formatDate(printer.lastMaintenance)}</span>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant={printer.status === "online" ? "outline" : "default"}
                      size="sm"
                      className="flex-1"
                      onClick={() => toggleStatus(printer)}
                    >
                      {printer.status === "online" ? (
                        <>
                          <PowerOff className="h-4 w-4 mr-1" />
                          Desligar
                        </>
                      ) : (
                        <>
                          <Power className="h-4 w-4 mr-1" />
                          Ligar
                        </>
                      )}
                    </Button>
                    <Button variant="outline" size="icon">
                      <Settings className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="destructive"
                      size="icon"
                      onClick={() => printer.id && handleDelete(printer.id)}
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
