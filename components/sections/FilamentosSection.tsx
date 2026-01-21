"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table"
import { Badge } from "@/components/ui/Badge"
import { Plus, Trash2 } from "lucide-react"
import type { Filament } from "@/types"

interface FilamentosSectionProps {
  filaments: Filament[]
  onAdd: (filament: Omit<Filament, "id" | "createdAt">) => Promise<string>
  onUpdate: (id: string, filament: Partial<Filament>) => Promise<void>
  onDelete: (id: string) => Promise<void>
}

export default function FilamentosSection({
  filaments,
  onAdd,
  onUpdate,
  onDelete,
}: FilamentosSectionProps) {
  const [formData, setFormData] = useState({
    cor: "",
    material: "",
    marca: "",
    precoKg: "",
    qtdComprada: "",
    estoqueKg: "",
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleAdd = async () => {
    if (!formData.cor) {
      alert("Informe pelo menos a cor do filamento.")
      return
    }

    setIsSubmitting(true)
    try {
      await onAdd({
        cor: formData.cor,
        material: formData.material,
        marca: formData.marca,
        precoKg: parseFloat(formData.precoKg) || 0,
        qtdComprada: parseFloat(formData.qtdComprada) || 0,
        estoqueKg: parseFloat(formData.estoqueKg) || 0,
      })

      setFormData({
        cor: "",
        material: "",
        marca: "",
        precoKg: "",
        qtdComprada: "",
        estoqueKg: "",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const totalComprado = filaments.reduce((sum, f) => sum + (f.qtdComprada || 0), 0)
  const totalEstoque = filaments.reduce((sum, f) => sum + (f.estoqueKg || 0), 0)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Filamentos</CardTitle>
        <CardDescription>Gerencie o estoque de filamentos, cores e custos</CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Form */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Input
            label="Cor"
            value={formData.cor}
            onChange={(e) => setFormData({ ...formData, cor: e.target.value })}
            placeholder="Ex: OFF WHITE"
          />
          <Input
            label="Material"
            value={formData.material}
            onChange={(e) => setFormData({ ...formData, material: e.target.value })}
            placeholder="PLA, PETG, ABS..."
          />
          <Input
            label="Marca"
            value={formData.marca}
            onChange={(e) => setFormData({ ...formData, marca: e.target.value })}
            placeholder="FullJoy, 3DFila..."
          />
          <Input
            label="Preço por kg (R$)"
            type="number"
            step="0.01"
            value={formData.precoKg}
            onChange={(e) => setFormData({ ...formData, precoKg: e.target.value })}
            placeholder="0.00"
          />
          <Input
            label="Quantidade comprada (kg)"
            type="number"
            step="0.01"
            value={formData.qtdComprada}
            onChange={(e) => setFormData({ ...formData, qtdComprada: e.target.value })}
            placeholder="0.000"
          />
          <Input
            label="Estoque atual (kg)"
            type="number"
            step="0.01"
            value={formData.estoqueKg}
            onChange={(e) => setFormData({ ...formData, estoqueKg: e.target.value })}
            placeholder="0.000"
          />
        </div>

        <div className="flex justify-end">
          <Button onClick={handleAdd} isLoading={isSubmitting} disabled={isSubmitting}>
            <Plus className="w-4 h-4 mr-2" />
            Adicionar Filamento
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-lg bg-[hsl(var(--muted))]">
            <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">Total Cadastrado</div>
            <div className="text-2xl font-bold">{filaments.length}</div>
            <div className="text-xs text-[hsl(var(--muted-foreground))] mt-1">filamentos</div>
          </div>
          <div className="p-4 rounded-lg bg-[hsl(var(--muted))]">
            <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">Total Comprado</div>
            <div className="text-2xl font-bold">{totalComprado.toFixed(3)}</div>
            <div className="text-xs text-[hsl(var(--muted-foreground))] mt-1">kg de filamento</div>
          </div>
          <div className="p-4 rounded-lg bg-[hsl(var(--muted))]">
            <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">Estoque Atual</div>
            <div className="text-2xl font-bold">{totalEstoque.toFixed(3)}</div>
            <div className="text-xs text-[hsl(var(--muted-foreground))] mt-1">kg disponível</div>
          </div>
        </div>

        {/* Table */}
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Cor</TableHead>
              <TableHead>Material</TableHead>
              <TableHead>Marca</TableHead>
              <TableHead>Preço/kg</TableHead>
              <TableHead>Comprado</TableHead>
              <TableHead>Estoque</TableHead>
              <TableHead>Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filaments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-[hsl(var(--muted-foreground))]">
                  Nenhum filamento cadastrado ainda.
                </TableCell>
              </TableRow>
            ) : (
              filaments.map((f) => (
                <TableRow key={f.id}>
                  <TableCell className="font-semibold">{f.cor}</TableCell>
                  <TableCell>{f.material || "-"}</TableCell>
                  <TableCell>{f.marca || "-"}</TableCell>
                  <TableCell>R$ {(f.precoKg || 0).toFixed(2)}</TableCell>
                  <TableCell>{(f.qtdComprada || 0).toFixed(3)} kg</TableCell>
                  <TableCell>
                    <Badge variant={f.estoqueKg && f.estoqueKg < 0.5 ? "warning" : "secondary"}>
                      {(f.estoqueKg || 0).toFixed(3)} kg
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="destructive"
                      size="icon"
                      onClick={() => f.id && onDelete(f.id)}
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
  )
}
