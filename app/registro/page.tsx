"use client"

import { useState, useEffect, useMemo } from "react"
import { collection, onSnapshot, addDoc, deleteDoc, doc, query, orderBy } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card"
import { Badge } from "@/components/ui/Badge"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table"
import {
  Printer,
  Plus,
  Trash2,
  Clock,
  Scale,
  AlertTriangle,
  CheckCircle2,
  Timer,
  TrendingUp,
} from "lucide-react"
import type { Print, PrintStatus, Printer as PrinterType } from "@/types"

const PRINTERS: { value: PrinterType; label: string }[] = [
  { value: "bambu_a1_1", label: "Bambu A1 #1" },
  { value: "bambu_a1_2", label: "Bambu A1 #2" },
  { value: "bambu_a1_3", label: "Bambu A1 #3" },
  { value: "bambu_x1", label: "Bambu X1" },
]

const STATUS_CONFIG: Record<PrintStatus, { label: string; variant: "success" | "destructive" | "warning" }> = {
  sucesso: { label: "Sucesso", variant: "success" },
  erro: { label: "Erro", variant: "destructive" },
  erroparcial: { label: "Erro Parcial", variant: "warning" },
}

export default function RegistroPage() {
  const [prints, setPrints] = useState<Print[]>([])
  const [loading, setLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [formData, setFormData] = useState({
    nome: "",
    impressora: "bambu_a1_1" as PrinterType,
    cor: "",
    gramas: "",
    tempoMin: "",
    status: "sucesso" as PrintStatus,
    falhas: "0",
  })

  useEffect(() => {
    const q = query(collection(db, "prints"), orderBy("createdAt", "desc"))
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const printList = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Print[]
      setPrints(printList)
      setLoading(false)
    })

    return () => unsubscribe()
  }, [])

  // Calculate stats
  const stats = useMemo(() => {
    const totalPrints = prints.length
    const totalGrams = prints.reduce((sum, p) => sum + (p.gramas || 0), 0)
    const totalMinutes = prints.reduce((sum, p) => sum + (p.tempoMin || 0), 0)
    const successCount = prints.filter((p) => p.status === "sucesso").length
    const failureCount = prints.filter((p) => p.status === "erro" || p.status === "erroparcial").length
    const successRate = totalPrints > 0 ? (successCount / totalPrints) * 100 : 0

    return {
      totalPrints,
      totalGrams,
      totalMinutes,
      successCount,
      failureCount,
      successRate,
    }
  }, [prints])

  const handleSubmit = async () => {
    if (!formData.nome || !formData.gramas || !formData.tempoMin) {
      alert("Preencha todos os campos obrigatórios")
      return
    }

    setIsSubmitting(true)
    try {
      const falhas = parseInt(formData.falhas) || 0
      const status: PrintStatus = falhas === 0 ? "sucesso" : falhas < 3 ? "erroparcial" : "erro"

      await addDoc(collection(db, "prints"), {
        nome: formData.nome,
        impressora: formData.impressora,
        cor: formData.cor,
        gramas: parseFloat(formData.gramas),
        tempoMin: parseFloat(formData.tempoMin),
        status,
        custoEnergia: calculateEnergyCost(parseFloat(formData.tempoMin)),
        createdAt: Date.now(),
      })

      setFormData({
        nome: "",
        impressora: "bambu_a1_1",
        cor: "",
        gramas: "",
        tempoMin: "",
        status: "sucesso",
        falhas: "0",
      })
    } catch (error) {
      console.error("Error adding print:", error)
      alert("Erro ao registrar impressão")
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir este registro?")) return

    try {
      await deleteDoc(doc(db, "prints", id))
    } catch (error) {
      console.error("Error deleting print:", error)
    }
  }

  const calculateEnergyCost = (minutes: number) => {
    // Assuming ~0.15 kWh for Bambu printers and R$0.80/kWh
    const hours = minutes / 60
    const kWh = hours * 0.15
    return kWh * 0.8
  }

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60)
    const mins = Math.round(minutes % 60)
    if (hours === 0) return `${mins}min`
    return `${hours}h ${mins}min`
  }

  const formatDate = (timestamp?: number) => {
    if (!timestamp) return "-"
    return new Date(timestamp).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Registro de Impressões</h1>
        <p className="text-[hsl(var(--muted-foreground))]">
          Acompanhe todas as impressões realizadas
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs text-[hsl(var(--muted-foreground))]">Total de Impressões</div>
              <Printer className="h-4 w-4 text-[hsl(var(--muted-foreground))]" />
            </div>
            <div className="text-2xl font-bold">{stats.totalPrints}</div>
            <p className="text-xs text-[hsl(var(--muted-foreground))]">registradas</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs text-[hsl(var(--muted-foreground))]">Filamento Usado</div>
              <Scale className="h-4 w-4 text-[hsl(var(--info))]" />
            </div>
            <div className="text-2xl font-bold text-[hsl(var(--info))]">
              {(stats.totalGrams / 1000).toFixed(2)} kg
            </div>
            <p className="text-xs text-[hsl(var(--muted-foreground))}">{stats.totalGrams.toFixed(0)}g total</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs text-[hsl(var(--muted-foreground))]">Tempo Total</div>
              <Timer className="h-4 w-4 text-[hsl(var(--warning))]" />
            </div>
            <div className="text-2xl font-bold text-[hsl(var(--warning))]">
              {formatDuration(stats.totalMinutes)}
            </div>
            <p className="text-xs text-[hsl(var(--muted-foreground))]">de impressão</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs text-[hsl(var(--muted-foreground))]">Taxa de Sucesso</div>
              <TrendingUp className="h-4 w-4 text-[hsl(var(--success))]" />
            </div>
            <div className="text-2xl font-bold text-[hsl(var(--success))]">
              {stats.successRate.toFixed(1)}%
            </div>
            <p className="text-xs text-[hsl(var(--muted-foreground))]">
              {stats.failureCount} falha(s)
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Form */}
      <Card>
        <CardHeader>
          <CardTitle>Novo Registro</CardTitle>
          <CardDescription>Registre uma nova impressão</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Input
              label="Nome/SKU *"
              value={formData.nome}
              onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
              placeholder="Ex: 3D-VASO-P"
            />
            <div className="space-y-2">
              <label className="text-sm font-medium">Impressora</label>
              <select
                value={formData.impressora}
                onChange={(e) => setFormData({ ...formData, impressora: e.target.value as PrinterType })}
                className="w-full h-10 px-3 rounded-md border border-[hsl(var(--input))] bg-[hsl(var(--background))]"
              >
                {PRINTERS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <Input
              label="Cor"
              value={formData.cor}
              onChange={(e) => setFormData({ ...formData, cor: e.target.value })}
              placeholder="Ex: Branco"
            />
            <Input
              label="Gramas *"
              type="number"
              step="0.1"
              value={formData.gramas}
              onChange={(e) => setFormData({ ...formData, gramas: e.target.value })}
              placeholder="0.0"
            />
            <Input
              label="Tempo (min) *"
              type="number"
              step="1"
              value={formData.tempoMin}
              onChange={(e) => setFormData({ ...formData, tempoMin: e.target.value })}
              placeholder="0"
            />
            <Input
              label="Número de Falhas"
              type="number"
              step="1"
              min="0"
              value={formData.falhas}
              onChange={(e) => setFormData({ ...formData, falhas: e.target.value })}
              placeholder="0"
            />
            <div className="flex items-end lg:col-span-2">
              <Button onClick={handleSubmit} isLoading={isSubmitting} disabled={isSubmitting} className="w-full sm:w-auto">
                <Plus className="w-4 h-4 mr-2" />
                Registrar Impressão
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardHeader>
          <CardTitle>Histórico de Impressões</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Nome/SKU</TableHead>
                <TableHead>Impressora</TableHead>
                <TableHead>Cor</TableHead>
                <TableHead>Gramas</TableHead>
                <TableHead>Tempo</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Custo</TableHead>
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8">
                    <Clock className="h-6 w-6 animate-spin mx-auto text-[hsl(var(--muted-foreground))]" />
                  </TableCell>
                </TableRow>
              ) : prints.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={9} className="text-center py-8 text-[hsl(var(--muted-foreground))]">
                    <Printer className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    Nenhuma impressão registrada ainda.
                  </TableCell>
                </TableRow>
              ) : (
                prints.map((print) => (
                  <TableRow key={print.id}>
                    <TableCell className="whitespace-nowrap text-sm">
                      {formatDate(print.createdAt)}
                    </TableCell>
                    <TableCell className="font-semibold">{print.nome}</TableCell>
                    <TableCell>
                      {PRINTERS.find((p) => p.value === print.impressora)?.label || print.impressora}
                    </TableCell>
                    <TableCell>{print.cor || "-"}</TableCell>
                    <TableCell>{print.gramas}g</TableCell>
                    <TableCell>{formatDuration(print.tempoMin)}</TableCell>
                    <TableCell>
                      <Badge variant={STATUS_CONFIG[print.status].variant}>
                        {print.status === "sucesso" ? (
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                        ) : (
                          <AlertTriangle className="h-3 w-3 mr-1" />
                        )}
                        {STATUS_CONFIG[print.status].label}
                      </Badge>
                    </TableCell>
                    <TableCell>R$ {(print.custoEnergia || 0).toFixed(2)}</TableCell>
                    <TableCell>
                      <Button
                        variant="destructive"
                        size="icon"
                        onClick={() => print.id && handleDelete(print.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
