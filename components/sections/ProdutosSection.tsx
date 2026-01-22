"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table"
import { Badge } from "@/components/ui/Badge"
import { Plus, Trash2, Printer, Package } from "lucide-react"
import type { Product } from "@/types"

interface ProdutosSectionProps {
  products: Product[]
  loading?: boolean
  onAdd: (product: Omit<Product, "id" | "created_at" | "updated_at">) => Promise<void>
  onUpdate: (id: string, product: Partial<Product>) => Promise<void>
  onDelete: (id: string) => Promise<void>
}

export default function ProdutosSection({
  products,
  loading,
  onAdd,
  onUpdate,
  onDelete,
}: ProdutosSectionProps) {
  const [formData, setFormData] = useState({
    sku: "",
    name: "",
    default_color: "",
    average_cost: "",
    stock: "",
    default_priority: "3",
    print_time_min: "",
    print_time_max: "",
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleAdd = async () => {
    if (!formData.sku || !formData.name) {
      alert("Informe pelo menos o SKU e nome do produto.")
      return
    }

    setIsSubmitting(true)
    try {
      const is_3d = formData.sku.toUpperCase().includes("3D")
      await onAdd({
        sku: formData.sku,
        name: formData.name,
        default_color: formData.default_color || null,
        average_cost: parseFloat(formData.average_cost) || 0,
        stock: parseInt(formData.stock) || 0,
        is_3d,
        default_priority: parseInt(formData.default_priority) || 3,
        print_time_min: formData.print_time_min ? parseInt(formData.print_time_min) : null,
        print_time_max: formData.print_time_max ? parseInt(formData.print_time_max) : null,
      })

      setFormData({
        sku: "",
        name: "",
        default_color: "",
        average_cost: "",
        stock: "",
        default_priority: "3",
        print_time_min: "",
        print_time_max: "",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const produtos3D = products.filter((p) => p.is_3d)
  const outrosProdutos = products.filter((p) => !p.is_3d)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Produtos</CardTitle>
        <CardDescription>Gerencie SKUs, custos médios e estoque</CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Form */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Input
            label="SKU"
            value={formData.sku}
            onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
            placeholder="Ex: 3D-VASO-P"
          />
          <Input
            label="Nome"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="Ex: Vaso Pequeno"
          />
          <Input
            label="Cor Padrão"
            value={formData.default_color}
            onChange={(e) => setFormData({ ...formData, default_color: e.target.value })}
            placeholder="Ex: Branco"
          />
          <Input
            label="Custo Médio (R$)"
            type="number"
            step="0.01"
            value={formData.average_cost}
            onChange={(e) => setFormData({ ...formData, average_cost: e.target.value })}
            placeholder="0.00"
          />
          <Input
            label="Estoque"
            type="number"
            step="1"
            value={formData.stock}
            onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
            placeholder="0"
          />
          <div>
            <label className="text-sm font-medium mb-2 block">
              Prioridade Padrão
            </label>
            <select
              value={formData.default_priority}
              onChange={(e) => setFormData({ ...formData, default_priority: e.target.value })}
              className="w-full h-10 px-3 rounded-md border border-[hsl(var(--input))] bg-[hsl(var(--background))] text-sm"
            >
              <option value="1">P1 - Alta</option>
              <option value="2">P2 - Média</option>
              <option value="3">P3 - Normal</option>
            </select>
          </div>
          <Input
            label="Tempo Mín. (min)"
            type="number"
            value={formData.print_time_min}
            onChange={(e) => setFormData({ ...formData, print_time_min: e.target.value })}
            placeholder="Ex: 30"
          />
          <Input
            label="Tempo Máx. (min)"
            type="number"
            value={formData.print_time_max}
            onChange={(e) => setFormData({ ...formData, print_time_max: e.target.value })}
            placeholder="Ex: 60"
          />
        </div>

        <div className="flex justify-end">
          <Button onClick={handleAdd} isLoading={isSubmitting} disabled={isSubmitting}>
            <Plus className="w-4 h-4 mr-2" />
            Adicionar Produto
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-lg bg-[hsl(var(--muted))]">
            <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">Total de Produtos</div>
            <div className="text-2xl font-bold">{products.length}</div>
            <div className="text-xs text-[hsl(var(--muted-foreground))] mt-1">cadastrados</div>
          </div>
          <div className="p-4 rounded-lg bg-[hsl(var(--info))]/10">
            <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">Produtos 3D</div>
            <div className="text-2xl font-bold text-[hsl(var(--info))]">{produtos3D.length}</div>
            <div className="text-xs text-[hsl(var(--muted-foreground))] mt-1">impressão 3D</div>
          </div>
          <div className="p-4 rounded-lg bg-[hsl(var(--muted))]">
            <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">Outros Produtos</div>
            <div className="text-2xl font-bold">{outrosProdutos.length}</div>
            <div className="text-xs text-[hsl(var(--muted-foreground))] mt-1">não 3D</div>
          </div>
        </div>

        {/* Loading state */}
        {loading && (
          <div className="text-center py-8 text-[hsl(var(--muted-foreground))]">
            Carregando produtos...
          </div>
        )}

        {/* Produtos 3D Table */}
        {!loading && (
          <div>
            <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
              <Printer className="w-4 h-4" />
              Produtos 3D
              <Badge variant="info">{produtos3D.length}</Badge>
            </h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Nome</TableHead>
                  <TableHead>Cor Padrão</TableHead>
                  <TableHead>Custo Médio</TableHead>
                  <TableHead>Estoque</TableHead>
                  <TableHead>Prioridade</TableHead>
                  <TableHead>Tempo (min)</TableHead>
                  <TableHead>Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {produtos3D.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-[hsl(var(--muted-foreground))]">
                      Nenhum produto 3D cadastrado ainda.
                    </TableCell>
                  </TableRow>
                ) : (
                  produtos3D.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono text-[hsl(var(--info))] font-semibold">
                        {p.sku}
                      </TableCell>
                      <TableCell className="font-semibold">{p.name}</TableCell>
                      <TableCell>{p.default_color || "-"}</TableCell>
                      <TableCell>R$ {(p.average_cost || 0).toFixed(2)}</TableCell>
                      <TableCell>
                        <Badge variant={p.stock && p.stock < 5 ? "warning" : "secondary"}>
                          {p.stock || 0} un.
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={p.default_priority === 1 ? "destructive" : p.default_priority === 2 ? "warning" : "secondary"}>
                          P{p.default_priority || 3}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {p.print_time_min || p.print_time_max
                          ? `${p.print_time_min || '?'}-${p.print_time_max || '?'}`
                          : '-'}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="destructive"
                          size="icon"
                          onClick={() => p.id && onDelete(p.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Outros Produtos Table */}
        {!loading && outrosProdutos.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
              <Package className="w-4 h-4" />
              Outros Produtos
              <Badge variant="secondary">{outrosProdutos.length}</Badge>
            </h3>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Nome</TableHead>
                  <TableHead>Cor Padrão</TableHead>
                  <TableHead>Custo Médio</TableHead>
                  <TableHead>Estoque</TableHead>
                  <TableHead>Prioridade</TableHead>
                  <TableHead>Tempo (min)</TableHead>
                  <TableHead>Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {outrosProdutos.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-mono font-semibold">{p.sku}</TableCell>
                    <TableCell>{p.name}</TableCell>
                    <TableCell>{p.default_color || "-"}</TableCell>
                    <TableCell>R$ {(p.average_cost || 0).toFixed(2)}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{p.stock || 0} un.</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={p.default_priority === 1 ? "destructive" : p.default_priority === 2 ? "warning" : "secondary"}>
                        P{p.default_priority || 3}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {p.print_time_min || p.print_time_max
                        ? `${p.print_time_min || '?'}-${p.print_time_max || '?'}`
                        : '-'}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="destructive"
                        size="icon"
                        onClick={() => p.id && onDelete(p.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
