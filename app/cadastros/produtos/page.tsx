"use client"

import { useState, useEffect } from "react"
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc } from "firebase/firestore"
import { db } from "@/lib/firebase"
import ProdutosSection from "@/components/sections/ProdutosSection"
import type { Product } from "@/types"

export default function ProdutosPage() {
  const [products, setProducts] = useState<Product[]>([])

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "products"), (snapshot) => {
      const productList = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Product[]
      setProducts(productList)
    })

    return () => unsubscribe()
  }, [])

  const handleAdd = async (product: Omit<Product, "id" | "createdAt" | "is3d">) => {
    // Determine if it's a 3D product based on SKU
    const is3d = product.sku.toUpperCase().includes("3D")

    const docRef = await addDoc(collection(db, "products"), {
      ...product,
      is3d,
      createdAt: Date.now(),
    })
    return docRef.id
  }

  const handleUpdate = async (id: string, product: Partial<Product>) => {
    await updateDoc(doc(db, "products", id), product)
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir este produto?")) return
    await deleteDoc(doc(db, "products", id))
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Produtos</h1>
        <p className="text-[hsl(var(--muted-foreground))]">
          Gerencie SKUs, custos e estoque de produtos
        </p>
      </div>

      {/* Section */}
      <ProdutosSection
        products={products}
        onAdd={handleAdd}
        onUpdate={handleUpdate}
        onDelete={handleDelete}
      />
    </div>
  )
}
