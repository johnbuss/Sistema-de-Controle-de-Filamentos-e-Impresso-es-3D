"use client"

import { useState, useEffect } from "react"
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc } from "firebase/firestore"
import { db } from "@/lib/firebase"
import FilamentosSection from "@/components/sections/FilamentosSection"
import type { Filament } from "@/types"

export default function FilamentosPage() {
  const [filaments, setFilaments] = useState<Filament[]>([])

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, "filaments"), (snapshot) => {
      const filamentList = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Filament[]
      setFilaments(filamentList)
    })

    return () => unsubscribe()
  }, [])

  const handleAdd = async (filament: Omit<Filament, "id" | "createdAt">) => {
    const docRef = await addDoc(collection(db, "filaments"), {
      ...filament,
      createdAt: Date.now(),
    })
    return docRef.id
  }

  const handleUpdate = async (id: string, filament: Partial<Filament>) => {
    await updateDoc(doc(db, "filaments", id), filament)
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Tem certeza que deseja excluir este filamento?")) return
    await deleteDoc(doc(db, "filaments", id))
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Filamentos</h1>
        <p className="text-[hsl(var(--muted-foreground))]">
          Gerencie o estoque de filamentos para impressão 3D
        </p>
      </div>

      {/* Section */}
      <FilamentosSection
        filaments={filaments}
        onAdd={handleAdd}
        onUpdate={handleUpdate}
        onDelete={handleDelete}
      />
    </div>
  )
}
