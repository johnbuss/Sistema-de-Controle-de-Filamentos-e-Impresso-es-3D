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
  onAdd: (product: Omit<Product, "id" | "createdAt" | "is3d">) => Promise<string>
  onUpdate: (id: string, product: Partial<Product>) => Promise<void>
  onDelete: (id: string) => Promise<void>
}

export default function ProdutosSection({
  products,
  onAdd,
  onUpdate,
  onDelete,
}: ProdutosSectionProps) {
  const [formData, setFormData] = useState({
    sku: "",
    nome: "",
    corPadrao: "",
    custoMedio: "",
    estoque: "",
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleAdd = async () => {
    if (!formData.sku || !formData.nome) {
      alert("Informe pelo menos o SKU e nome do produto.")
      return
    }

    setIsSubmitting(true)
    try {
      await onAdd({
        sku: formData.sku,
        nome: formData.nome,
        corPadrao: formData.corPadrao,
        custoMedio: parseFloat(formData.custoMedio) || 0,
        estoque: parseFloat(formData.estoque) || 0,
      })

      setFormData({
        sku: "",
        nome: "",
        corPadrao: "",
        custoMedio: "",
        estoque: "",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const produtos3D = products.filter((p) => p.is3d)
  const outrosProdutos = products.filter((p) => !p.is3d)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Produtos</CardTitle>
        <CardDescription>Gerencie SKUs, custos médios e estoque</CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Form */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <Input
            label="SKU"
            value={formData.sku}
            onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
            placeholder="Ex: 3D-VASO-P"
          />
          <Input
            label="Nome"
            value={formData.nome}
            onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
            placeholder="Ex: Vaso Pequeno"
          />
          <Input
            label="Cor Padrão"
            value={formData.corPadrao}
            onChange={(e) => setFormData({ ...formData, corPadrao: e.target.value })}
            placeholder="Ex: Branco"
          />
          <Input
            label="Custo Médio (R$)"
            type="number"
            step="0.01"
            value={formData.custoMedio}
            onChange={(e) => setFormData({ ...formData, custoMedio: e.target.value })}
            placeholder="0.00"
          />
          <Input
            label="Estoque"
            type="number"
            step="1"
            value={formData.estoque}
            onChange={(e) => setFormData({ ...formData, estoque: e.target.value })}
            placeholder="0"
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

        {/* Produtos 3D Table */}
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
                <TableHead>Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {produtos3D.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-[hsl(var(--muted-foreground))]">
                    Nenhum produto 3D cadastrado ainda.
                  </TableCell>
                </TableRow>
              ) : (
                produtos3D.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-mono text-[hsl(var(--info))] font-semibold">
                      {p.sku}
                    </TableCell>
                    <TableCell className="font-semibold">{p.nome}</TableCell>
                    <TableCell>{p.corPadrao || "-"}</TableCell>
                    <TableCell>R$ {(p.custoMedio || 0).toFixed(2)}</TableCell>
                    <TableCell>
                      <Badge variant={p.estoque && p.estoque < 5 ? "warning" : "secondary"}>
                        {p.estoque || 0} un.
                      </Badge>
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

        {/* Outros Produtos Table */}
        {outrosProdutos.length > 0 && (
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
                  <TableHead>Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {outrosProdutos.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-mono font-semibold">{p.sku}</TableCell>
                    <TableCell>{p.nome}</TableCell>
                    <TableCell>{p.corPadrao || "-"}</TableCell>
                    <TableCell>R$ {(p.custoMedio || 0).toFixed(2)}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">{p.estoque || 0} un.</Badge>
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
