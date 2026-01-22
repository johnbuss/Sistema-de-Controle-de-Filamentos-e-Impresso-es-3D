# Supabase Migration Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Migrate 3DSync from Firebase to Supabase, fix billing calculation, add flexible search, print queue workflow, and create settings/reports pages.

**Architecture:** Next.js 16 App Router + Supabase (PostgreSQL + Realtime + Edge Functions). CRUD via Supabase SDK, Edge Functions only for ML API integration.

**Tech Stack:** Next.js 16, TypeScript, Supabase JS SDK, Tailwind CSS 4, Radix UI, Recharts

---

## Phase 1: Supabase Setup

### Task 1.1: Install Supabase Dependencies

**Files:**
- Modify: `package.json`

**Step 1: Install Supabase packages**

Run:
```bash
npm install @supabase/supabase-js @supabase/ssr
```

Expected: Packages added to dependencies

**Step 2: Commit**

```bash
git add package.json package-lock.json
git commit -m "chore: add Supabase dependencies"
```

---

### Task 1.2: Create Supabase Client Configuration

**Files:**
- Create: `lib/supabase/client.ts`
- Create: `lib/supabase/server.ts`
- Create: `lib/supabase/types.ts`

**Step 1: Create client-side Supabase client**

```typescript
// lib/supabase/client.ts
import { createBrowserClient } from '@supabase/ssr'
import type { Database } from './types'

export function createClient() {
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
```

**Step 2: Create server-side Supabase client**

```typescript
// lib/supabase/server.ts
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { Database } from './types'

export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // Server Component - ignore
          }
        },
      },
    }
  )
}
```

**Step 3: Create database types placeholder**

```typescript
// lib/supabase/types.ts
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      products: {
        Row: {
          id: string
          sku: string
          name: string
          default_priority: number
          print_time_min: number | null
          print_time_max: number | null
          default_color: string | null
          average_cost: number
          stock: number
          is_3d: boolean
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['products']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['products']['Insert']>
      }
      orders: {
        Row: {
          id: string
          ml_order_id: number
          sku: string
          title: string
          ml_data: Json
          ml_cached_at: string
          internal_status: 'afazer' | 'emimpressao' | 'pronto' | 'enviado'
          priority: number
          shipping_deadline: string | null
          notes: string | null
          assigned_printer_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['orders']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['orders']['Insert']>
      }
      filaments: {
        Row: {
          id: string
          color: string
          material: string
          brand: string
          price_per_kg: number
          stock_kg: number
          purchased_kg: number
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['filaments']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['filaments']['Insert']>
      }
      printers: {
        Row: {
          id: string
          name: string
          model: string
          status: 'disponivel' | 'imprimindo' | 'manutencao'
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['printers']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['printers']['Insert']>
      }
      prints: {
        Row: {
          id: string
          order_id: string | null
          printer_id: string
          product_sku: string
          color: string
          grams: number
          time_minutes: number
          status: 'sucesso' | 'erro' | 'erro_parcial'
          energy_cost: number
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['prints']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['prints']['Insert']>
      }
      settings: {
        Row: {
          key: string
          value: Json
          updated_at: string
        }
        Insert: { key: string; value: Json }
        Update: { value?: Json }
      }
    }
    Enums: {
      order_status: 'afazer' | 'emimpressao' | 'pronto' | 'enviado'
      print_status: 'sucesso' | 'erro' | 'erro_parcial'
      printer_status: 'disponivel' | 'imprimindo' | 'manutencao'
    }
  }
}

export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row']
export type Enums<T extends keyof Database['public']['Enums']> = Database['public']['Enums'][T]
```

**Step 4: Commit**

```bash
git add lib/supabase/
git commit -m "feat: add Supabase client configuration"
```

---

### Task 1.3: Create Environment Variables Template

**Files:**
- Modify: `.env.example` (create if not exists)

**Step 1: Create .env.example**

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Mercado Livre
ML_CLIENT_ID=your-client-id
ML_CLIENT_SECRET=your-client-secret
ML_REFRESH_TOKEN=your-refresh-token
ML_REDIRECT_URI=http://localhost:3000/api/ml-callback
```

**Step 2: Commit**

```bash
git add .env.example
git commit -m "docs: add environment variables template"
```

---

### Task 1.4: Create Database Migration SQL

**Files:**
- Create: `supabase/migrations/001_initial_schema.sql`

**Step 1: Create migrations directory**

Run: `mkdir -p supabase/migrations`

**Step 2: Create initial schema migration**

```sql
-- supabase/migrations/001_initial_schema.sql

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Enum types
CREATE TYPE order_status AS ENUM ('afazer', 'emimpressao', 'pronto', 'enviado');
CREATE TYPE print_status AS ENUM ('sucesso', 'erro', 'erro_parcial');
CREATE TYPE printer_status AS ENUM ('disponivel', 'imprimindo', 'manutencao');

-- Products table
CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  default_priority INTEGER DEFAULT 3 CHECK (default_priority BETWEEN 1 AND 3),
  print_time_min INTEGER,
  print_time_max INTEGER,
  default_color TEXT,
  average_cost DECIMAL(10,2) DEFAULT 0,
  stock INTEGER DEFAULT 0,
  is_3d BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Orders table
CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ml_order_id BIGINT UNIQUE NOT NULL,
  sku TEXT NOT NULL,
  title TEXT NOT NULL,
  ml_data JSONB NOT NULL DEFAULT '{}',
  ml_cached_at TIMESTAMPTZ DEFAULT NOW(),
  internal_status order_status DEFAULT 'afazer',
  priority INTEGER DEFAULT 3 CHECK (priority BETWEEN 1 AND 3),
  shipping_deadline TIMESTAMPTZ,
  notes TEXT,
  assigned_printer_id UUID REFERENCES printers(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Filaments table
CREATE TABLE filaments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  color TEXT NOT NULL,
  material TEXT NOT NULL,
  brand TEXT NOT NULL,
  price_per_kg DECIMAL(10,2) NOT NULL,
  stock_kg DECIMAL(10,3) DEFAULT 0,
  purchased_kg DECIMAL(10,3) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Printers table
CREATE TABLE printers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  model TEXT NOT NULL,
  status printer_status DEFAULT 'disponivel',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Prints table
CREATE TABLE prints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id),
  printer_id UUID NOT NULL REFERENCES printers(id),
  product_sku TEXT NOT NULL,
  color TEXT NOT NULL,
  grams DECIMAL(10,2) NOT NULL,
  time_minutes INTEGER NOT NULL,
  status print_status NOT NULL,
  energy_cost DECIMAL(10,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Settings table (key-value store)
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for flexible search
CREATE INDEX idx_orders_sku_trgm ON orders USING gin(sku gin_trgm_ops);
CREATE INDEX idx_orders_title_trgm ON orders USING gin(title gin_trgm_ops);
CREATE INDEX idx_orders_ml_order_id ON orders(ml_order_id);
CREATE INDEX idx_orders_internal_status ON orders(internal_status);
CREATE INDEX idx_orders_priority ON orders(priority);
CREATE INDEX idx_orders_shipping_deadline ON orders(shipping_deadline);
CREATE INDEX idx_products_sku ON products(sku);

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at triggers
CREATE TRIGGER products_updated_at BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER orders_updated_at BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER filaments_updated_at BEFORE UPDATE ON filaments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER printers_updated_at BEFORE UPDATE ON printers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER settings_updated_at BEFORE UPDATE ON settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Enable Row Level Security (prepare for future auth)
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE filaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE printers ENABLE ROW LEVEL SECURITY;
ALTER TABLE prints ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- Policies (allow all for now - will restrict with auth later)
CREATE POLICY "Allow all" ON products FOR ALL USING (true);
CREATE POLICY "Allow all" ON orders FOR ALL USING (true);
CREATE POLICY "Allow all" ON filaments FOR ALL USING (true);
CREATE POLICY "Allow all" ON printers FOR ALL USING (true);
CREATE POLICY "Allow all" ON prints FOR ALL USING (true);
CREATE POLICY "Allow all" ON settings FOR ALL USING (true);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE orders;
ALTER PUBLICATION supabase_realtime ADD TABLE products;
ALTER PUBLICATION supabase_realtime ADD TABLE filaments;
ALTER PUBLICATION supabase_realtime ADD TABLE printers;
ALTER PUBLICATION supabase_realtime ADD TABLE prints;
```

**Step 3: Commit**

```bash
git add supabase/
git commit -m "feat: add initial database schema migration"
```

---

## Phase 2: Update Types

### Task 2.1: Update TypeScript Types

**Files:**
- Modify: `types/index.ts`

**Step 1: Update types to match new schema**

Replace the entire file with:

```typescript
// types/index.ts

// ========================
// ENUMS
// ========================

export type OrderStatus = 'afazer' | 'emimpressao' | 'pronto' | 'enviado'
export type PrintStatus = 'sucesso' | 'erro' | 'erro_parcial'
export type PrinterStatus = 'disponivel' | 'imprimindo' | 'manutencao'

// ========================
// DATABASE ENTITIES
// ========================

export interface Product {
  id: string
  sku: string
  name: string
  default_priority: number // 1-3
  print_time_min: number | null
  print_time_max: number | null
  default_color: string | null
  average_cost: number
  stock: number
  is_3d: boolean
  created_at: string
  updated_at: string
}

export interface Order {
  id: string
  ml_order_id: number
  sku: string
  title: string
  ml_data: MLCachedData
  ml_cached_at: string
  internal_status: OrderStatus
  priority: number // 1-3
  shipping_deadline: string | null
  notes: string | null
  assigned_printer_id: string | null
  created_at: string
  updated_at: string
}

export interface Filament {
  id: string
  color: string
  material: string
  brand: string
  price_per_kg: number
  stock_kg: number
  purchased_kg: number
  created_at: string
  updated_at: string
}

export interface Printer {
  id: string
  name: string
  model: string
  status: PrinterStatus
  created_at: string
  updated_at: string
}

export interface Print {
  id: string
  order_id: string | null
  printer_id: string
  product_sku: string
  color: string
  grams: number
  time_minutes: number
  status: PrintStatus
  energy_cost: number
  created_at: string
}

export interface Setting {
  key: string
  value: Record<string, unknown>
  updated_at: string
}

// ========================
// MERCADO LIVRE API TYPES
// ========================

export interface MLCachedData {
  title: string
  seller_sku: string
  quantity: number
  price: number
  color: string
  status: string
  shipping_status: string
  buyer_nickname: string
  date_created: string
  date_shipped?: string
  // Billing data
  total_amount?: number
  paid_amount?: number
  fee_amount?: number
  shipping_cost?: number
}

export interface MLBillingData {
  period_type: '30d' | 'month' | 'year'
  period_start: string
  period_end: string
  gross_amount: number
  net_amount: number
  ml_fees: number
  shipping_costs: number
  orders_count: number
}

// ========================
// API RESPONSE TYPES
// ========================

export interface OrdersResponse {
  orders: Order[]
  paging: {
    total: number
    limit: number
    offset: number
    has_next: boolean
    has_prev: boolean
  }
}

export interface BillingResponse {
  periods: MLBillingData[]
  cached_at: string
}

// ========================
// UI TYPES
// ========================

export interface KPIs {
  total_revenue_30d: number
  total_revenue_month: number
  total_revenue_year: number
  net_revenue_30d: number
  net_revenue_month: number
  net_revenue_year: number
  orders_count: number
  filament_stock_kg: number
  products_3d_count: number
}
```

**Step 2: Commit**

```bash
git add types/index.ts
git commit -m "refactor: update types for Supabase schema"
```

---

## Phase 3: Create Data Hooks

### Task 3.1: Create Orders Hook with Supabase

**Files:**
- Create: `hooks/useOrders.ts`

**Step 1: Create the hook**

```typescript
// hooks/useOrders.ts
"use client"

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Order, OrdersResponse } from '@/types'
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js'

interface UseOrdersOptions {
  limit?: number
  status?: Order['internal_status'] | null
}

export function useOrders(options: UseOrdersOptions = {}) {
  const { limit = 50, status = null } = options

  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [paging, setPaging] = useState<OrdersResponse['paging'] | null>(null)
  const [offset, setOffset] = useState(0)
  const [searchTerm, setSearchTerm] = useState('')

  const supabase = createClient()

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      let query = supabase
        .from('orders')
        .select('*', { count: 'exact' })

      // Apply status filter
      if (status) {
        query = query.eq('internal_status', status)
      }

      // Apply search filter (flexible search with ILIKE)
      if (searchTerm) {
        query = query.or(`sku.ilike.%${searchTerm}%,title.ilike.%${searchTerm}%`)
      }

      // Apply ordering: priority ASC, shipping_deadline ASC, created_at DESC
      query = query
        .order('priority', { ascending: true })
        .order('shipping_deadline', { ascending: true, nullsFirst: false })
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1)

      const { data, error: queryError, count } = await query

      if (queryError) throw queryError

      setOrders(data || [])
      setPaging({
        total: count || 0,
        limit,
        offset,
        has_next: (count || 0) > offset + limit,
        has_prev: offset > 0,
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar pedidos')
    } finally {
      setLoading(false)
    }
  }, [supabase, status, searchTerm, offset, limit])

  // Initial fetch
  useEffect(() => {
    fetchOrders()
  }, [fetchOrders])

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('orders-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'orders' },
        (payload: RealtimePostgresChangesPayload<Order>) => {
          if (payload.eventType === 'INSERT') {
            setOrders(prev => [payload.new as Order, ...prev])
          } else if (payload.eventType === 'UPDATE') {
            setOrders(prev =>
              prev.map(o => o.id === (payload.new as Order).id ? payload.new as Order : o)
            )
          } else if (payload.eventType === 'DELETE') {
            setOrders(prev => prev.filter(o => o.id !== (payload.old as Order).id))
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase])

  const nextPage = useCallback(() => {
    if (paging?.has_next) {
      setOffset(prev => prev + limit)
    }
  }, [paging, limit])

  const prevPage = useCallback(() => {
    if (paging?.has_prev) {
      setOffset(prev => Math.max(0, prev - limit))
    }
  }, [paging, limit])

  const goToFirstPage = useCallback(() => {
    setOffset(0)
  }, [])

  const search = useCallback((term: string) => {
    setSearchTerm(term)
    setOffset(0)
  }, [])

  const updateOrder = useCallback(async (id: string, updates: Partial<Order>) => {
    const { error } = await supabase
      .from('orders')
      .update(updates)
      .eq('id', id)

    if (error) throw error
  }, [supabase])

  const addToQueue = useCallback(async (orderIds: string[]) => {
    // Get products to check default priorities
    const { data: ordersData } = await supabase
      .from('orders')
      .select('id, sku')
      .in('id', orderIds)

    if (!ordersData) return

    const skus = [...new Set(ordersData.map(o => o.sku))]
    const { data: products } = await supabase
      .from('products')
      .select('sku, default_priority')
      .in('sku', skus)

    const priorityMap = new Map(products?.map(p => [p.sku, p.default_priority]) || [])

    // Update each order
    for (const order of ordersData) {
      const priority = priorityMap.get(order.sku) || 3
      await supabase
        .from('orders')
        .update({ internal_status: 'afazer', priority })
        .eq('id', order.id)
    }
  }, [supabase])

  return {
    orders,
    loading,
    error,
    paging,
    searchTerm,
    fetch: fetchOrders,
    nextPage,
    prevPage,
    goToFirstPage,
    search,
    updateOrder,
    addToQueue,
  }
}
```

**Step 2: Commit**

```bash
git add hooks/useOrders.ts
git commit -m "feat: add useOrders hook with Supabase"
```

---

### Task 3.2: Create Filaments Hook

**Files:**
- Create: `hooks/useFilaments.ts`

**Step 1: Create the hook**

```typescript
// hooks/useFilaments.ts
"use client"

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Filament } from '@/types'
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js'

export function useFilaments() {
  const [filaments, setFilaments] = useState<Filament[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const supabase = createClient()

  const fetchFilaments = useCallback(async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('filaments')
        .select('*')
        .order('color', { ascending: true })

      if (error) throw error
      setFilaments(data || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar filamentos')
    } finally {
      setLoading(false)
    }
  }, [supabase])

  useEffect(() => {
    fetchFilaments()
  }, [fetchFilaments])

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('filaments-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'filaments' },
        (payload: RealtimePostgresChangesPayload<Filament>) => {
          if (payload.eventType === 'INSERT') {
            setFilaments(prev => [...prev, payload.new as Filament])
          } else if (payload.eventType === 'UPDATE') {
            setFilaments(prev =>
              prev.map(f => f.id === (payload.new as Filament).id ? payload.new as Filament : f)
            )
          } else if (payload.eventType === 'DELETE') {
            setFilaments(prev => prev.filter(f => f.id !== (payload.old as Filament).id))
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase])

  const createFilament = useCallback(async (filament: Omit<Filament, 'id' | 'created_at' | 'updated_at'>) => {
    const { error } = await supabase.from('filaments').insert(filament)
    if (error) throw error
  }, [supabase])

  const updateFilament = useCallback(async (id: string, updates: Partial<Filament>) => {
    const { error } = await supabase.from('filaments').update(updates).eq('id', id)
    if (error) throw error
  }, [supabase])

  const deleteFilament = useCallback(async (id: string) => {
    const { error } = await supabase.from('filaments').delete().eq('id', id)
    if (error) throw error
  }, [supabase])

  return {
    filaments,
    loading,
    error,
    fetch: fetchFilaments,
    create: createFilament,
    update: updateFilament,
    delete: deleteFilament,
  }
}
```

**Step 2: Commit**

```bash
git add hooks/useFilaments.ts
git commit -m "feat: add useFilaments hook with Supabase"
```

---

### Task 3.3: Create Products Hook

**Files:**
- Create: `hooks/useProducts.ts`

**Step 1: Create the hook**

```typescript
// hooks/useProducts.ts
"use client"

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Product } from '@/types'
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js'

export function useProducts() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const supabase = createClient()

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('name', { ascending: true })

      if (error) throw error
      setProducts(data || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar produtos')
    } finally {
      setLoading(false)
    }
  }, [supabase])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('products-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'products' },
        (payload: RealtimePostgresChangesPayload<Product>) => {
          if (payload.eventType === 'INSERT') {
            setProducts(prev => [...prev, payload.new as Product])
          } else if (payload.eventType === 'UPDATE') {
            setProducts(prev =>
              prev.map(p => p.id === (payload.new as Product).id ? payload.new as Product : p)
            )
          } else if (payload.eventType === 'DELETE') {
            setProducts(prev => prev.filter(p => p.id !== (payload.old as Product).id))
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase])

  const createProduct = useCallback(async (product: Omit<Product, 'id' | 'created_at' | 'updated_at'>) => {
    const { error } = await supabase.from('products').insert(product)
    if (error) throw error
  }, [supabase])

  const updateProduct = useCallback(async (id: string, updates: Partial<Product>) => {
    const { error } = await supabase.from('products').update(updates).eq('id', id)
    if (error) throw error
  }, [supabase])

  const deleteProduct = useCallback(async (id: string) => {
    const { error } = await supabase.from('products').delete().eq('id', id)
    if (error) throw error
  }, [supabase])

  return {
    products,
    loading,
    error,
    fetch: fetchProducts,
    create: createProduct,
    update: updateProduct,
    delete: deleteProduct,
  }
}
```

**Step 2: Commit**

```bash
git add hooks/useProducts.ts
git commit -m "feat: add useProducts hook with Supabase"
```

---

### Task 3.4: Create Prints Hook

**Files:**
- Create: `hooks/usePrints.ts`

**Step 1: Create the hook**

```typescript
// hooks/usePrints.ts
"use client"

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Print } from '@/types'
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js'

export function usePrints(limitCount = 100) {
  const [prints, setPrints] = useState<Print[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const supabase = createClient()

  const fetchPrints = useCallback(async () => {
    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('prints')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(limitCount)

      if (error) throw error
      setPrints(data || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar impressões')
    } finally {
      setLoading(false)
    }
  }, [supabase, limitCount])

  useEffect(() => {
    fetchPrints()
  }, [fetchPrints])

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel('prints-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'prints' },
        (payload: RealtimePostgresChangesPayload<Print>) => {
          if (payload.eventType === 'INSERT') {
            setPrints(prev => [payload.new as Print, ...prev].slice(0, limitCount))
          } else if (payload.eventType === 'UPDATE') {
            setPrints(prev =>
              prev.map(p => p.id === (payload.new as Print).id ? payload.new as Print : p)
            )
          } else if (payload.eventType === 'DELETE') {
            setPrints(prev => prev.filter(p => p.id !== (payload.old as Print).id))
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase, limitCount])

  const createPrint = useCallback(async (print: Omit<Print, 'id' | 'created_at'>) => {
    const { error } = await supabase.from('prints').insert(print)
    if (error) throw error
  }, [supabase])

  return {
    prints,
    loading,
    error,
    fetch: fetchPrints,
    create: createPrint,
  }
}
```

**Step 2: Commit**

```bash
git add hooks/usePrints.ts
git commit -m "feat: add usePrints hook with Supabase"
```

---

### Task 3.5: Create Settings Hook

**Files:**
- Create: `hooks/useSettings.ts`

**Step 1: Create the hook**

```typescript
// hooks/useSettings.ts
"use client"

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Setting } from '@/types'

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
      data?.forEach((setting: Setting) => {
        settingsMap[setting.key as keyof SettingsMap] = setting.value as any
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
      .upsert({ key, value })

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
```

**Step 2: Commit**

```bash
git add hooks/useSettings.ts
git commit -m "feat: add useSettings hook with Supabase"
```

---

## Phase 4: Create API Routes

### Task 4.1: Create ML Billing API Route

**Files:**
- Create: `app/api/ml-billing/route.ts`

**Step 1: Create the billing API route**

```typescript
// app/api/ml-billing/route.ts
import { NextResponse } from 'next/server'
import { getValidAccessToken } from '@/lib/ml-token'

interface BillingPeriod {
  period_type: '30d' | 'month' | 'year'
  gross_amount: number
  net_amount: number
  ml_fees: number
  shipping_costs: number
  orders_count: number
  period_start: string
  period_end: string
}

async function fetchMLBilling(accessToken: string, userId: string, dateFrom: string, dateTo: string) {
  // Fetch orders for the period
  const url = new URL(`https://api.mercadolibre.com/orders/search`)
  url.searchParams.set('seller', userId)
  url.searchParams.set('order.date_created.from', dateFrom)
  url.searchParams.set('order.date_created.to', dateTo)
  url.searchParams.set('limit', '50')
  url.searchParams.set('sort', 'date_desc')

  let totalGross = 0
  let totalFees = 0
  let totalShipping = 0
  let ordersCount = 0
  let offset = 0
  let hasMore = true

  while (hasMore) {
    url.searchParams.set('offset', String(offset))

    const response = await fetch(url.toString(), {
      headers: { Authorization: `Bearer ${accessToken}` },
    })

    if (!response.ok) {
      throw new Error(`ML API error: ${response.status}`)
    }

    const data = await response.json()
    const orders = data.results || []

    for (const order of orders) {
      if (order.status === 'cancelled') continue

      totalGross += order.total_amount || 0
      ordersCount++

      // Fetch billing info for each order
      try {
        const billingRes = await fetch(
          `https://api.mercadolibre.com/orders/${order.id}/billing_info`,
          { headers: { Authorization: `Bearer ${accessToken}` } }
        )

        if (billingRes.ok) {
          const billingData = await billingRes.json()
          totalFees += billingData.billing_info?.total_charges || 0
          totalShipping += billingData.billing_info?.shipping_cost || 0
        }
      } catch {
        // Ignore individual billing errors
      }
    }

    hasMore = orders.length === 50
    offset += 50

    // Limit to prevent infinite loops
    if (offset > 500) break
  }

  return {
    gross_amount: totalGross,
    ml_fees: totalFees,
    shipping_costs: totalShipping,
    net_amount: totalGross - totalFees - totalShipping,
    orders_count: ordersCount,
  }
}

export async function GET() {
  try {
    const accessToken = await getValidAccessToken()

    // Get user ID
    const userRes = await fetch('https://api.mercadolibre.com/users/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    })

    if (!userRes.ok) throw new Error('Failed to get user info')
    const user = await userRes.json()
    const userId = user.id

    const now = new Date()
    const periods: BillingPeriod[] = []

    // Last 30 days
    const thirtyDaysAgo = new Date(now)
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    const billing30d = await fetchMLBilling(
      accessToken,
      userId,
      thirtyDaysAgo.toISOString(),
      now.toISOString()
    )
    periods.push({
      period_type: '30d',
      period_start: thirtyDaysAgo.toISOString(),
      period_end: now.toISOString(),
      ...billing30d,
    })

    // Current month
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1)
    const billingMonth = await fetchMLBilling(
      accessToken,
      userId,
      monthStart.toISOString(),
      now.toISOString()
    )
    periods.push({
      period_type: 'month',
      period_start: monthStart.toISOString(),
      period_end: now.toISOString(),
      ...billingMonth,
    })

    // Current year
    const yearStart = new Date(now.getFullYear(), 0, 1)
    const billingYear = await fetchMLBilling(
      accessToken,
      userId,
      yearStart.toISOString(),
      now.toISOString()
    )
    periods.push({
      period_type: 'year',
      period_start: yearStart.toISOString(),
      period_end: now.toISOString(),
      ...billingYear,
    })

    return NextResponse.json({
      periods,
      cached_at: now.toISOString(),
    })
  } catch (error) {
    console.error('Billing API error:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
```

**Step 2: Commit**

```bash
git add app/api/ml-billing/route.ts
git commit -m "feat: add ML billing API route"
```

---

### Task 4.2: Update ML Sync API for Supabase

**Files:**
- Modify: `app/api/ml-sync/route.ts`

**Step 1: Update the sync route to use Supabase**

Replace the file content with:

```typescript
// app/api/ml-sync/route.ts
import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { getValidAccessToken } from '@/lib/ml-token'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

interface MLOrder {
  id: number
  status: string
  total_amount: number
  paid_amount: number
  date_created: string
  date_closed: string
  shipping: {
    status: string
    date_first_printed?: string
  }
  order_items: Array<{
    item: {
      id: string
      title: string
      seller_sku: string
      variation_attributes?: Array<{ name: string; value_name: string }>
    }
    quantity: number
    unit_price: number
  }>
  buyer: {
    nickname: string
  }
  shipping_cost?: number
}

function extractColor(order: MLOrder): string {
  const item = order.order_items?.[0]
  const colorAttr = item?.item?.variation_attributes?.find(
    (attr) => attr.name.toLowerCase() === 'cor'
  )
  return colorAttr?.value_name || ''
}

function extractShippingDeadline(order: MLOrder): string | null {
  // ML provides shipping deadline in the shipping object
  // This is a simplified version - adjust based on actual ML API response
  if (order.shipping?.date_first_printed) {
    const deadline = new Date(order.shipping.date_first_printed)
    deadline.setDate(deadline.getDate() + 2) // Typically 2 days after first print
    return deadline.toISOString()
  }
  return null
}

export async function GET() {
  try {
    const accessToken = await getValidAccessToken()

    // Get user info
    const userRes = await fetch('https://api.mercadolibre.com/users/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
    if (!userRes.ok) throw new Error('Failed to get user info')
    const user = await userRes.json()

    // Fetch orders from ML (last 30 days)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const ordersUrl = new URL('https://api.mercadolibre.com/orders/search')
    ordersUrl.searchParams.set('seller', user.id)
    ordersUrl.searchParams.set('order.date_created.from', thirtyDaysAgo.toISOString())
    ordersUrl.searchParams.set('sort', 'date_desc')
    ordersUrl.searchParams.set('limit', '50')

    let allOrders: MLOrder[] = []
    let offset = 0
    let hasMore = true

    while (hasMore && offset < 200) {
      ordersUrl.searchParams.set('offset', String(offset))

      const ordersRes = await fetch(ordersUrl.toString(), {
        headers: { Authorization: `Bearer ${accessToken}` },
      })

      if (!ordersRes.ok) throw new Error('Failed to fetch orders')

      const data = await ordersRes.json()
      allOrders = [...allOrders, ...(data.results || [])]
      hasMore = data.results?.length === 50
      offset += 50
    }

    // Upsert orders to Supabase
    let synced = 0
    let skipped = 0

    for (const mlOrder of allOrders) {
      const item = mlOrder.order_items?.[0]
      if (!item) {
        skipped++
        continue
      }

      const orderData = {
        ml_order_id: mlOrder.id,
        sku: item.item.seller_sku || `ML-${mlOrder.id}`,
        title: item.item.title,
        ml_data: {
          title: item.item.title,
          seller_sku: item.item.seller_sku,
          quantity: item.quantity,
          price: item.unit_price,
          color: extractColor(mlOrder),
          status: mlOrder.status,
          shipping_status: mlOrder.shipping?.status || '',
          buyer_nickname: mlOrder.buyer?.nickname || '',
          date_created: mlOrder.date_created,
          date_shipped: mlOrder.date_closed,
          total_amount: mlOrder.total_amount,
          paid_amount: mlOrder.paid_amount,
        },
        ml_cached_at: new Date().toISOString(),
        shipping_deadline: extractShippingDeadline(mlOrder),
      }

      const { error } = await supabase
        .from('orders')
        .upsert(orderData, { onConflict: 'ml_order_id' })

      if (error) {
        console.error('Error upserting order:', error)
        skipped++
      } else {
        synced++
      }
    }

    return NextResponse.json({
      success: true,
      total_found: allOrders.length,
      total_synced: synced,
      total_skipped: skipped,
      message: `Synced ${synced} orders from Mercado Livre`,
    })
  } catch (error) {
    console.error('ML Sync error:', error)
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
```

**Step 2: Commit**

```bash
git add app/api/ml-sync/route.ts
git commit -m "refactor: update ML sync to use Supabase"
```

---

## Phase 5: Update Pages

### Task 5.1: Update Dashboard Page

**Files:**
- Modify: `app/page.tsx`

**Step 1: Update dashboard to use new hooks and billing**

Replace the file content (key changes - use new hooks, add billing cards):

```typescript
// app/page.tsx
"use client"

import { useState, useEffect, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card"
import { Badge } from "@/components/ui/Badge"
import { KPICard } from "@/components/ui/KPICard"
import { AreaChart, BarChart, PieChart } from "@/components/charts"
import { useFilaments } from "@/hooks/useFilaments"
import { useProducts } from "@/hooks/useProducts"
import { usePrints } from "@/hooks/usePrints"
import { useOrders } from "@/hooks/useOrders"
import type { MLBillingData } from "@/types"
import {
  Package,
  Printer,
  TrendingUp,
  Box,
  DollarSign,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Activity,
  RefreshCw,
} from "lucide-react"

export default function DashboardPage() {
  const { filaments } = useFilaments()
  const { products } = useProducts()
  const { prints } = usePrints()
  const { orders, paging } = useOrders({ limit: 100 })

  const [billing, setBilling] = useState<MLBillingData[]>([])
  const [billingLoading, setBillingLoading] = useState(true)

  // Fetch billing data
  useEffect(() => {
    async function fetchBilling() {
      try {
        const res = await fetch('/api/ml-billing')
        if (res.ok) {
          const data = await res.json()
          setBilling(data.periods || [])
        }
      } catch (error) {
        console.error('Failed to fetch billing:', error)
      } finally {
        setBillingLoading(false)
      }
    }
    fetchBilling()
  }, [])

  // Get billing by period
  const billing30d = billing.find(b => b.period_type === '30d')
  const billingMonth = billing.find(b => b.period_type === 'month')
  const billingYear = billing.find(b => b.period_type === 'year')

  // Calculate KPIs
  const totalFilamentKg = filaments.reduce((sum, f) => sum + (f.purchased_kg || 0), 0)
  const stockKg = filaments.reduce((sum, f) => sum + (f.stock_kg || 0), 0)
  const usedKg = totalFilamentKg - stockKg
  const products3D = products.filter((p) => p.is_3d)

  // Status distribution for pie chart
  const statusDistribution = useMemo(() => {
    const statusMap: Record<string, number> = {}
    orders.forEach((o) => {
      const status = o.ml_data?.status || "unknown"
      statusMap[status] = (statusMap[status] || 0) + 1
    })
    return Object.entries(statusMap)
      .map(([name, value]) => ({
        name: name.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase()),
        value,
      }))
      .slice(0, 5)
  }, [orders])

  // Filament stock by color for bar chart
  const filamentByColor = useMemo(() => {
    return filaments
      .filter((f) => f.stock_kg && f.stock_kg > 0)
      .sort((a, b) => (b.stock_kg || 0) - (a.stock_kg || 0))
      .slice(0, 8)
      .map((f) => ({
        name: f.color?.substring(0, 10) || "N/A",
        value: f.stock_kg || 0,
      }))
  }, [filaments])

  // Low stock alerts
  const lowStockFilaments = filaments.filter((f) => f.stock_kg && f.stock_kg < 0.5)
  const lowStockProducts = products.filter((p) => p.stock && p.stock < 5)

  // Mock trend data
  const salesTrend = [
    { name: "Seg", vendas: 45 },
    { name: "Ter", vendas: 52 },
    { name: "Qua", vendas: 38 },
    { name: "Qui", vendas: 65 },
    { name: "Sex", vendas: 78 },
    { name: "Sáb", vendas: 92 },
    { name: "Dom", vendas: 85 },
  ]

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-[hsl(var(--muted-foreground))]">
          Visão geral do seu negócio de impressão 3D
        </p>
      </div>

      {/* Alerts */}
      {(lowStockFilaments.length > 0 || lowStockProducts.length > 0) && (
        <Card className="border-[hsl(var(--warning))]/30 bg-[hsl(var(--warning))]/5">
          <CardContent className="py-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-[hsl(var(--warning))] flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-medium text-[hsl(var(--warning))]">Alertas de Estoque</p>
                {lowStockFilaments.length > 0 && (
                  <p className="text-sm text-[hsl(var(--muted-foreground))]">
                    {lowStockFilaments.length} filamento(s) com estoque baixo (&lt;0.5kg)
                  </p>
                )}
                {lowStockProducts.length > 0 && (
                  <p className="text-sm text-[hsl(var(--muted-foreground))]">
                    {lowStockProducts.length} produto(s) com estoque baixo (&lt;5 un.)
                  </p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Billing Cards */}
      <div>
        <h2 className="text-lg font-semibold mb-4">Faturamento</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* 30 Days */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-[hsl(var(--muted-foreground))]">
                Últimos 30 dias
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {billingLoading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <div className="text-2xl font-bold">
                    {formatCurrency(billing30d?.gross_amount || 0)}
                  </div>
                  <div className="text-sm text-[hsl(var(--success))]">
                    Líquido: {formatCurrency(billing30d?.net_amount || 0)}
                  </div>
                  <div className="text-xs text-[hsl(var(--muted-foreground))] space-y-1">
                    <div>Taxas ML: {formatCurrency(-(billing30d?.ml_fees || 0))}</div>
                    <div>Frete: {formatCurrency(-(billing30d?.shipping_costs || 0))}</div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Month */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-[hsl(var(--muted-foreground))]">
                Mês Atual
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {billingLoading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <div className="text-2xl font-bold">
                    {formatCurrency(billingMonth?.gross_amount || 0)}
                  </div>
                  <div className="text-sm text-[hsl(var(--success))]">
                    Líquido: {formatCurrency(billingMonth?.net_amount || 0)}
                  </div>
                  <div className="text-xs text-[hsl(var(--muted-foreground))] space-y-1">
                    <div>Taxas ML: {formatCurrency(-(billingMonth?.ml_fees || 0))}</div>
                    <div>Frete: {formatCurrency(-(billingMonth?.shipping_costs || 0))}</div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {/* Year */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-[hsl(var(--muted-foreground))]">
                Ano {new Date().getFullYear()}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {billingLoading ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <div className="text-2xl font-bold">
                    {formatCurrency(billingYear?.gross_amount || 0)}
                  </div>
                  <div className="text-sm text-[hsl(var(--success))]">
                    Líquido: {formatCurrency(billingYear?.net_amount || 0)}
                  </div>
                  <div className="text-xs text-[hsl(var(--muted-foreground))] space-y-1">
                    <div>Taxas ML: {formatCurrency(-(billingYear?.ml_fees || 0))}</div>
                    <div>Frete: {formatCurrency(-(billingYear?.shipping_costs || 0))}</div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Main KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          title="Pedidos ML"
          value={paging?.total || orders.length}
          icon={<Package className="h-4 w-4" />}
          description={`${orders.filter(o => o.is_3d !== false).length} pedidos 3D`}
        />
        <KPICard
          title="Estoque Filamento"
          value={`${stockKg.toFixed(2)} kg`}
          icon={<Box className="h-4 w-4" />}
          variant={stockKg < 2 ? "warning" : "info"}
          description={`${usedKg.toFixed(2)} kg usado`}
        />
        <KPICard
          title="Produtos 3D"
          value={products3D.length}
          icon={<Printer className="h-4 w-4" />}
          description={`${products.length} total cadastrados`}
        />
        <KPICard
          title="Impressões"
          value={prints.length}
          icon={<Activity className="h-4 w-4" />}
          description="registradas"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <AreaChart
          title="Vendas da Semana"
          description="Quantidade de vendas por dia"
          data={salesTrend}
          dataKey="vendas"
          color="hsl(var(--chart-1))"
          height={250}
        />
        <BarChart
          title="Estoque por Cor"
          description="Filamentos disponíveis (kg)"
          data={filamentByColor}
          dataKey="value"
          color="hsl(var(--chart-2))"
          height={250}
          valueFormatter={(v) => `${v.toFixed(2)}kg`}
        />
      </div>

      {/* Secondary Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <PieChart
          title="Status dos Pedidos"
          description="Distribuição atual"
          data={statusDistribution}
          height={280}
          innerRadius={50}
          outerRadius={80}
        />

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Resumo Operacional</CardTitle>
            <CardDescription>Métricas de produção e vendas</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-[hsl(var(--muted-foreground))]">
                  <Activity className="h-4 w-4" />
                  Impressões
                </div>
                <p className="text-2xl font-bold">{prints.length}</p>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">registradas</p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-[hsl(var(--muted-foreground))]">
                  <CheckCircle2 className="h-4 w-4 text-[hsl(var(--success))]" />
                  Concluídos
                </div>
                <p className="text-2xl font-bold text-[hsl(var(--success))]">
                  {orders.filter((o) => o.ml_data?.status === "delivered").length}
                </p>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">entregues</p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-[hsl(var(--muted-foreground))]">
                  <Clock className="h-4 w-4 text-[hsl(var(--warning))]" />
                  Pendentes
                </div>
                <p className="text-2xl font-bold text-[hsl(var(--warning))]">
                  {orders.filter((o) =>
                    o.ml_data?.status === "pending" ||
                    o.ml_data?.status === "handling" ||
                    o.ml_data?.status === "ready_to_ship"
                  ).length}
                </p>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">aguardando</p>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-[hsl(var(--muted-foreground))]">
                  <TrendingUp className="h-4 w-4 text-[hsl(var(--info))]" />
                  Ticket Médio
                </div>
                <p className="text-2xl font-bold text-[hsl(var(--info))]">
                  {formatCurrency(billing30d?.orders_count ? (billing30d.gross_amount / billing30d.orders_count) : 0)}
                </p>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">por pedido</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Status Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Status do Sistema</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm">Supabase</span>
              <Badge variant="success">Conectado</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Mercado Livre</span>
              <Badge variant="success">Sincronizado</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Última Sync</span>
              <Badge variant="secondary">Automática</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm">Filamentos</span>
              <Badge variant={lowStockFilaments.length > 0 ? "warning" : "success"}>
                {lowStockFilaments.length > 0 ? `${lowStockFilaments.length} alerta(s)` : "OK"}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ações Rápidas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-3">
              <a
                href="/pedidos"
                className="p-4 rounded-lg border border-[hsl(var(--border))] hover:bg-[hsl(var(--muted))] transition-colors text-center"
              >
                <Package className="h-6 w-6 mx-auto mb-2 text-[hsl(var(--info))]" />
                <span className="text-sm font-medium">Ver Pedidos</span>
              </a>
              <a
                href="/producao"
                className="p-4 rounded-lg border border-[hsl(var(--border))] hover:bg-[hsl(var(--muted))] transition-colors text-center"
              >
                <Printer className="h-6 w-6 mx-auto mb-2 text-[hsl(var(--success))]" />
                <span className="text-sm font-medium">Produção</span>
              </a>
              <a
                href="/cadastros/filamentos"
                className="p-4 rounded-lg border border-[hsl(var(--border))] hover:bg-[hsl(var(--muted))] transition-colors text-center"
              >
                <Box className="h-6 w-6 mx-auto mb-2 text-[hsl(var(--warning))]" />
                <span className="text-sm font-medium">Filamentos</span>
              </a>
              <a
                href="/relatorios"
                className="p-4 rounded-lg border border-[hsl(var(--border))] hover:bg-[hsl(var(--muted))] transition-colors text-center"
              >
                <TrendingUp className="h-6 w-6 mx-auto mb-2 text-[hsl(var(--chart-1))]" />
                <span className="text-sm font-medium">Relatórios</span>
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
```

**Step 2: Commit**

```bash
git add app/page.tsx
git commit -m "refactor: update dashboard with Supabase hooks and billing"
```

---

### Task 5.2: Create Settings Page

**Files:**
- Create: `app/configuracoes/page.tsx`

**Step 1: Create the settings page**

```typescript
// app/configuracoes/page.tsx
"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Badge } from "@/components/ui/Badge"
import { useSettings } from "@/hooks/useSettings"
import {
  Settings,
  Link2,
  Palette,
  Sliders,
  RefreshCw,
  Check,
  AlertCircle,
} from "lucide-react"

export default function ConfiguracoesPage() {
  const { settings, loading, update } = useSettings()
  const [saving, setSaving] = useState(false)
  const [syncing, setSyncing] = useState(false)

  // Local state for form
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>(
    settings.theme || 'system'
  )
  const [energyCost, setEnergyCost] = useState(
    settings.defaults?.energy_cost?.toString() || '0.85'
  )
  const [defaultPriority, setDefaultPriority] = useState(
    settings.defaults?.default_priority?.toString() || '3'
  )
  const [syncInterval, setSyncInterval] = useState(
    settings.defaults?.sync_interval?.toString() || '5'
  )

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
            <Button variant="outline" onClick={() => window.location.href = '/api/ml-callback'}>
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
```

**Step 2: Commit**

```bash
git add app/configuracoes/page.tsx
git commit -m "feat: add settings page"
```

---

### Task 5.3: Create Reports Page

**Files:**
- Create: `app/relatorios/page.tsx`

**Step 1: Create the reports page**

```typescript
// app/relatorios/page.tsx
"use client"

import { useState, useEffect, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Badge } from "@/components/ui/Badge"
import { BarChart, PieChart } from "@/components/charts"
import { usePrints } from "@/hooks/usePrints"
import type { MLBillingData } from "@/types"
import {
  Download,
  DollarSign,
  TrendingUp,
  Printer,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  RefreshCw,
  Calendar,
} from "lucide-react"

export default function RelatoriosPage() {
  const { prints } = usePrints(500)

  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date()
    d.setDate(1) // First day of current month
    return d.toISOString().split('T')[0]
  })
  const [dateTo, setDateTo] = useState(() => new Date().toISOString().split('T')[0])

  const [billing, setBilling] = useState<MLBillingData[]>([])
  const [billingLoading, setBillingLoading] = useState(true)

  // Fetch billing data
  useEffect(() => {
    async function fetchBilling() {
      setBillingLoading(true)
      try {
        const res = await fetch('/api/ml-billing')
        if (res.ok) {
          const data = await res.json()
          setBilling(data.periods || [])
        }
      } catch (error) {
        console.error('Failed to fetch billing:', error)
      } finally {
        setBillingLoading(false)
      }
    }
    fetchBilling()
  }, [])

  // Filter prints by date range
  const filteredPrints = useMemo(() => {
    const from = new Date(dateFrom).getTime()
    const to = new Date(dateTo).getTime() + 86400000 // Include end date
    return prints.filter(p => {
      const printDate = new Date(p.created_at).getTime()
      return printDate >= from && printDate <= to
    })
  }, [prints, dateFrom, dateTo])

  // Production metrics
  const productionMetrics = useMemo(() => {
    const total = filteredPrints.length
    const success = filteredPrints.filter(p => p.status === 'sucesso').length
    const error = filteredPrints.filter(p => p.status === 'erro').length
    const partial = filteredPrints.filter(p => p.status === 'erro_parcial').length

    const totalTime = filteredPrints.reduce((sum, p) => sum + (p.time_minutes || 0), 0)
    const totalGrams = filteredPrints.reduce((sum, p) => sum + (p.grams || 0), 0)

    return {
      total,
      success,
      error,
      partial,
      successRate: total > 0 ? (success / total * 100).toFixed(1) : 0,
      avgTime: total > 0 ? Math.round(totalTime / total) : 0,
      totalFilament: (totalGrams / 1000).toFixed(2),
    }
  }, [filteredPrints])

  // Prints by printer for chart
  const printsByPrinter = useMemo(() => {
    const grouped: Record<string, number> = {}
    filteredPrints.forEach(p => {
      const printer = p.printer_id || 'Desconhecida'
      grouped[printer] = (grouped[printer] || 0) + 1
    })
    return Object.entries(grouped)
      .map(([name, value]) => ({ name: name.slice(0, 10), value }))
      .sort((a, b) => b.value - a.value)
  }, [filteredPrints])

  // Status distribution for pie chart
  const statusDistribution = useMemo(() => {
    return [
      { name: 'Sucesso', value: productionMetrics.success },
      { name: 'Erro', value: productionMetrics.error },
      { name: 'Parcial', value: productionMetrics.partial },
    ].filter(s => s.value > 0)
  }, [productionMetrics])

  const billing30d = billing.find(b => b.period_type === '30d')
  const billingMonth = billing.find(b => b.period_type === 'month')

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value)
  }

  const handleExportCSV = () => {
    // Financial data
    const financialRows = [
      ['Período', 'Bruto', 'Líquido', 'Taxas ML', 'Frete', 'Pedidos'],
      ['Últimos 30 dias', billing30d?.gross_amount, billing30d?.net_amount, billing30d?.ml_fees, billing30d?.shipping_costs, billing30d?.orders_count],
      ['Mês Atual', billingMonth?.gross_amount, billingMonth?.net_amount, billingMonth?.ml_fees, billingMonth?.shipping_costs, billingMonth?.orders_count],
    ]

    // Production data
    const productionRows = [
      [],
      ['Produção'],
      ['Impressões', productionMetrics.total],
      ['Taxa de Sucesso', `${productionMetrics.successRate}%`],
      ['Tempo Médio (min)', productionMetrics.avgTime],
      ['Filamento Usado (kg)', productionMetrics.totalFilament],
    ]

    const csv = [...financialRows, ...productionRows]
      .map(row => row.join(','))
      .join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `relatorio-${dateFrom}-${dateTo}.csv`
    a.click()
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Relatórios</h1>
          <p className="text-[hsl(var(--muted-foreground))]">
            Análise financeira e de produção
          </p>
        </div>
        <Button onClick={handleExportCSV}>
          <Download className="h-4 w-4 mr-2" />
          Exportar CSV
        </Button>
      </div>

      {/* Date Filter */}
      <Card>
        <CardContent className="py-4">
          <div className="flex items-center gap-4">
            <Calendar className="h-5 w-5 text-[hsl(var(--muted-foreground))]" />
            <div className="flex items-center gap-2">
              <label className="text-sm">De:</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="h-9 px-3 rounded-md border border-[hsl(var(--input))] bg-[hsl(var(--background))] text-sm"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm">Até:</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="h-9 px-3 rounded-md border border-[hsl(var(--input))] bg-[hsl(var(--background))] text-sm"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Financial Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            <CardTitle>Financeiro</CardTitle>
          </div>
          <CardDescription>Faturamento e métricas financeiras</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Financial KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg bg-[hsl(var(--muted))]">
              <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">
                Faturamento Bruto
              </div>
              <div className="text-2xl font-bold">
                {billingLoading ? (
                  <RefreshCw className="h-5 w-5 animate-spin" />
                ) : (
                  formatCurrency(billingMonth?.gross_amount || 0)
                )}
              </div>
              <div className="text-xs text-[hsl(var(--muted-foreground))]">mês atual</div>
            </div>
            <div className="p-4 rounded-lg bg-[hsl(var(--destructive))]/10">
              <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">
                Taxas ML
              </div>
              <div className="text-2xl font-bold text-[hsl(var(--destructive))]">
                {billingLoading ? (
                  <RefreshCw className="h-5 w-5 animate-spin" />
                ) : (
                  formatCurrency(-(billingMonth?.ml_fees || 0))
                )}
              </div>
              <div className="text-xs text-[hsl(var(--muted-foreground))]">mês atual</div>
            </div>
            <div className="p-4 rounded-lg bg-[hsl(var(--warning))]/10">
              <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">
                Frete
              </div>
              <div className="text-2xl font-bold text-[hsl(var(--warning))]">
                {billingLoading ? (
                  <RefreshCw className="h-5 w-5 animate-spin" />
                ) : (
                  formatCurrency(-(billingMonth?.shipping_costs || 0))
                )}
              </div>
              <div className="text-xs text-[hsl(var(--muted-foreground))]">mês atual</div>
            </div>
            <div className="p-4 rounded-lg bg-[hsl(var(--success))]/10">
              <div className="text-xs text-[hsl(var(--muted-foreground))] mb-1">
                Líquido
              </div>
              <div className="text-2xl font-bold text-[hsl(var(--success))]">
                {billingLoading ? (
                  <RefreshCw className="h-5 w-5 animate-spin" />
                ) : (
                  formatCurrency(billingMonth?.net_amount || 0)
                )}
              </div>
              <div className="text-xs text-[hsl(var(--muted-foreground))]">mês atual</div>
            </div>
          </div>

          {/* Additional metrics */}
          <div className="flex items-center gap-8 pt-4 border-t">
            <div>
              <span className="text-sm text-[hsl(var(--muted-foreground))]">Ticket Médio: </span>
              <span className="font-semibold">
                {formatCurrency(billingMonth?.orders_count ? billingMonth.gross_amount / billingMonth.orders_count : 0)}
              </span>
            </div>
            <div>
              <span className="text-sm text-[hsl(var(--muted-foreground))]">Total Pedidos: </span>
              <span className="font-semibold">{billingMonth?.orders_count || 0}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Production Section */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Printer className="h-5 w-5" />
            <CardTitle>Produção</CardTitle>
          </div>
          <CardDescription>Métricas de impressão 3D no período selecionado</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Production KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg bg-[hsl(var(--muted))]">
              <div className="flex items-center gap-2 text-xs text-[hsl(var(--muted-foreground))] mb-1">
                <Printer className="h-3 w-3" />
                Impressões
              </div>
              <div className="text-2xl font-bold">{productionMetrics.total}</div>
            </div>
            <div className="p-4 rounded-lg bg-[hsl(var(--muted))]">
              <div className="flex items-center gap-2 text-xs text-[hsl(var(--muted-foreground))] mb-1">
                <Clock className="h-3 w-3" />
                Tempo Médio
              </div>
              <div className="text-2xl font-bold">{productionMetrics.avgTime} min</div>
            </div>
            <div className="p-4 rounded-lg bg-[hsl(var(--muted))]">
              <div className="flex items-center gap-2 text-xs text-[hsl(var(--muted-foreground))] mb-1">
                <TrendingUp className="h-3 w-3" />
                Filamento
              </div>
              <div className="text-2xl font-bold">{productionMetrics.totalFilament} kg</div>
            </div>
            <div className="p-4 rounded-lg bg-[hsl(var(--success))]/10">
              <div className="flex items-center gap-2 text-xs text-[hsl(var(--muted-foreground))] mb-1">
                <CheckCircle className="h-3 w-3" />
                Taxa Sucesso
              </div>
              <div className="text-2xl font-bold text-[hsl(var(--success))]">
                {productionMetrics.successRate}%
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4">
            <BarChart
              title="Por Impressora"
              description="Quantidade de impressões"
              data={printsByPrinter}
              dataKey="value"
              color="hsl(var(--chart-2))"
              height={200}
            />
            <PieChart
              title="Por Status"
              description="Distribuição de resultados"
              data={statusDistribution}
              height={200}
              innerRadius={40}
              outerRadius={70}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
```

**Step 2: Commit**

```bash
git add app/relatorios/page.tsx
git commit -m "feat: add reports page with financial and production metrics"
```

---

## Phase 6: Update Remaining Pages

### Task 6.1: Update Orders Page (Pedidos)

**Files:**
- Modify: `components/sections/VendasSection.tsx`

**Step 1: Update VendasSection to use Supabase and add queue functionality**

Replace the file with updated version that:
- Uses `useOrders` hook
- Adds checkbox selection
- Adds "Adicionar à fila" button
- Uses flexible search (ILIKE)

```typescript
// components/sections/VendasSection.tsx
"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card"
import { Button } from "@/components/ui/Button"
import { Checkbox } from "@/components/ui/checkbox"
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table"
import { Badge } from "@/components/ui/Badge"
import { useOrders } from "@/hooks/useOrders"
import {
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Loader2,
  Inbox,
  DollarSign,
  Package,
  ShoppingCart,
  Search,
  X,
  Plus,
} from "lucide-react"

export default function VendasSection() {
  const {
    orders,
    loading,
    paging,
    error,
    searchTerm,
    fetch,
    nextPage,
    prevPage,
    goToFirstPage,
    search,
    addToQueue,
  } = useOrders({ limit: 50 })

  const [localSearch, setLocalSearch] = useState(searchTerm)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [addingToQueue, setAddingToQueue] = useState(false)

  const getStatusVariant = (status: string): "success" | "warning" | "destructive" | "info" | "secondary" => {
    if (status === "paid" || status === "delivered") return "success"
    if (status === "payment_in_process" || status === "pending" || status === "handling") return "warning"
    if (status === "cancelled" || status === "invalid" || status === "not_delivered") return "destructive"
    if (status === "confirmed" || status === "ready_to_ship") return "info"
    return "secondary"
  }

  const formatStatus = (status: string) => {
    return status.replace(/_/g, " ").replace(/\b\w/g, (l) => l.toUpperCase())
  }

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString)
      return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" })
    } catch {
      return dateString
    }
  }

  const handleSearch = () => {
    search(localSearch)
  }

  const handleClearFilter = () => {
    setLocalSearch("")
    search("")
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch()
    }
  }

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedIds(new Set(orders.map(o => o.id)))
    } else {
      setSelectedIds(new Set())
    }
  }

  const handleSelectOne = (id: string, checked: boolean) => {
    const newSet = new Set(selectedIds)
    if (checked) {
      newSet.add(id)
    } else {
      newSet.delete(id)
    }
    setSelectedIds(newSet)
  }

  const handleAddToQueue = async () => {
    if (selectedIds.size === 0) return

    setAddingToQueue(true)
    try {
      await addToQueue(Array.from(selectedIds))
      setSelectedIds(new Set())
    } catch (error) {
      console.error('Failed to add to queue:', error)
    } finally {
      setAddingToQueue(false)
    }
  }

  const totalVendas = orders.reduce((sum, o) => sum + (o.ml_data?.price || 0), 0)
  const allSelected = orders.length > 0 && selectedIds.size === orders.length

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Vendas do Mercado Livre</CardTitle>
          <CardDescription>Pedidos sincronizados da API do ML</CardDescription>
        </div>
        <div className="flex gap-2">
          {selectedIds.size > 0 && (
            <Button onClick={handleAddToQueue} disabled={addingToQueue}>
              {addingToQueue ? (
                <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Plus className="h-4 w-4 mr-2" />
              )}
              Adicionar à fila ({selectedIds.size})
            </Button>
          )}
          <Button variant="outline" onClick={fetch} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Search */}
        <div className="flex gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[hsl(var(--muted-foreground))]" />
            <input
              type="text"
              placeholder="Buscar por SKU ou título..."
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              onKeyDown={handleKeyDown}
              className="w-full h-10 pl-9 pr-9 rounded-md border border-[hsl(var(--input))] bg-[hsl(var(--background))] text-sm focus:outline-none focus:ring-2 focus:ring-[hsl(var(--ring))]"
            />
            {localSearch && (
              <button
                onClick={handleClearFilter}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <Button onClick={handleSearch} disabled={loading}>
            <Search className="w-4 h-4 mr-2" />
            Buscar
          </Button>
        </div>

        {/* Error */}
        {error && (
          <div className="p-4 bg-[hsl(var(--destructive))]/10 border border-[hsl(var(--destructive))]/30 rounded-lg flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-[hsl(var(--destructive))] flex-shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold text-[hsl(var(--destructive))] mb-1">Erro</div>
              <div className="text-xs text-[hsl(var(--muted-foreground))]">{error}</div>
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-lg bg-[hsl(var(--muted))]">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs text-[hsl(var(--muted-foreground))]">Total de Vendas</div>
              <DollarSign className="w-4 h-4 text-[hsl(var(--success))]" />
            </div>
            <div className="text-2xl font-bold">R$ {totalVendas.toFixed(2)}</div>
            <div className="text-xs text-[hsl(var(--muted-foreground))] mt-1">valor na página</div>
          </div>
          <div className="p-4 rounded-lg bg-[hsl(var(--info))]/10">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs text-[hsl(var(--muted-foreground))]">Selecionados</div>
              <Package className="w-4 h-4 text-[hsl(var(--info))]" />
            </div>
            <div className="text-2xl font-bold text-[hsl(var(--info))]">{selectedIds.size}</div>
            <div className="text-xs text-[hsl(var(--muted-foreground))] mt-1">para adicionar à fila</div>
          </div>
          <div className="p-4 rounded-lg bg-[hsl(var(--muted))]">
            <div className="flex items-center justify-between mb-2">
              <div className="text-xs text-[hsl(var(--muted-foreground))]">Total de Pedidos</div>
              <ShoppingCart className="w-4 h-4 text-[hsl(var(--muted-foreground))]" />
            </div>
            <div className="text-2xl font-bold">{paging?.total || 0}</div>
            <div className="text-xs text-[hsl(var(--muted-foreground))] mt-1">
              {searchTerm ? `filtrado por "${searchTerm}"` : "sincronizados"}
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="rounded-lg border border-[hsl(var(--border))] overflow-hidden">
          {loading && orders.length === 0 ? (
            <div className="p-12 text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto text-[hsl(var(--muted-foreground))]" />
              <div className="mt-4 text-sm text-[hsl(var(--muted-foreground))]">Carregando pedidos...</div>
            </div>
          ) : orders.length === 0 ? (
            <div className="p-12 text-center">
              <Inbox className="mx-auto h-12 w-12 text-[hsl(var(--muted-foreground))]" />
              <div className="mt-4 text-sm text-[hsl(var(--muted-foreground))]">
                {searchTerm ? `Nenhum pedido encontrado para "${searchTerm}"` : "Nenhum pedido encontrado"}
              </div>
              {searchTerm && (
                <Button variant="outline" className="mt-4" onClick={handleClearFilter}>
                  Limpar filtro
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox
                        checked={allSelected}
                        onCheckedChange={handleSelectAll}
                      />
                    </TableHead>
                    <TableHead>ID ML</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Produto</TableHead>
                    <TableHead>Qtd</TableHead>
                    <TableHead>Preço</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Fila</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell>
                        <Checkbox
                          checked={selectedIds.has(order.id)}
                          onCheckedChange={(checked) => handleSelectOne(order.id, !!checked)}
                        />
                      </TableCell>
                      <TableCell className="font-mono text-xs text-[hsl(var(--info))]">
                        {order.ml_order_id}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {formatDate(order.ml_data?.date_created || "")}
                      </TableCell>
                      <TableCell className="font-mono font-semibold">
                        {order.sku}
                      </TableCell>
                      <TableCell className="max-w-xs truncate" title={order.title}>
                        {order.title}
                      </TableCell>
                      <TableCell className="text-center">{order.ml_data?.quantity}</TableCell>
                      <TableCell className="font-semibold">
                        R$ {(order.ml_data?.price || 0).toFixed(2)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={getStatusVariant(order.ml_data?.status || "")}>
                          {formatStatus(order.ml_data?.status || "")}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {order.internal_status && order.internal_status !== 'enviado' ? (
                          <Badge variant="info">Na fila</Badge>
                        ) : (
                          <span className="text-xs text-[hsl(var(--muted-foreground))]">-</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {/* Pagination */}
          {paging && paging.total > 0 && (
            <div className="px-4 py-3 border-t border-[hsl(var(--border))] flex items-center justify-between bg-[hsl(var(--muted))]">
              <div className="text-sm text-[hsl(var(--muted-foreground))]">
                Mostrando {orders.length} de {paging.total} pedidos
              </div>
              <div className="flex gap-2">
                {paging.has_prev && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={goToFirstPage}
                    disabled={loading}
                  >
                    Início
                  </Button>
                )}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={prevPage}
                  disabled={!paging.has_prev || loading}
                >
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  Anterior
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={nextPage}
                  disabled={!paging.has_next || loading}
                >
                  Próxima
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
```

**Step 2: Commit**

```bash
git add components/sections/VendasSection.tsx
git commit -m "refactor: update VendasSection with Supabase and queue functionality"
```

---

### Task 6.2: Update Production Page (Producao)

**Files:**
- Modify: `app/producao/page.tsx`

**Step 1: Update to use Supabase and new sorting**

The key changes:
- Use `useOrders` hook
- Sort by: priority → shipping_deadline → print_time_min
- Show shipping deadline and print time on cards

(Due to length, this would follow the same pattern - update imports, use new hook, update sorting logic)

**Step 2: Commit**

```bash
git add app/producao/page.tsx
git commit -m "refactor: update production page with Supabase and smart sorting"
```

---

### Task 6.3: Update Products Page (Cadastros/Produtos)

**Files:**
- Modify: `app/cadastros/produtos/page.tsx`

**Step 1: Add new fields for default_priority and print_time range**

Update the product form to include:
- `default_priority` select (P1, P2, P3)
- `print_time_min` number input
- `print_time_max` number input

**Step 2: Commit**

```bash
git add app/cadastros/produtos/page.tsx
git commit -m "feat: add priority and print time fields to products page"
```

---

## Phase 7: Cleanup

### Task 7.1: Remove Firebase Dependencies

**Files:**
- Modify: `package.json`
- Delete: `lib/firebase.ts`
- Delete: `lib/firebase-admin.ts`
- Delete: `lib/firestore-service.ts`
- Delete: `hooks/useMLOrders.ts` (replaced by useOrders)

**Step 1: Remove Firebase packages**

Run:
```bash
npm uninstall firebase firebase-admin
```

**Step 2: Delete Firebase files**

```bash
rm lib/firebase.ts lib/firebase-admin.ts lib/firestore-service.ts hooks/useMLOrders.ts
```

**Step 3: Commit**

```bash
git add -A
git commit -m "chore: remove Firebase dependencies and files"
```

---

### Task 7.2: Update Environment Variables Documentation

**Files:**
- Modify: `README.md` or create if not exists

**Step 1: Document required environment variables**

Add section about Supabase setup and required environment variables.

**Step 2: Commit**

```bash
git add README.md
git commit -m "docs: update environment variables documentation"
```

---

## Phase 8: Testing

### Task 8.1: Verify Build

**Step 1: Run build**

```bash
npm run build
```

Expected: Build succeeds with no errors

**Step 2: Run lint**

```bash
npm run lint
```

Expected: No linting errors

---

### Task 8.2: Manual Testing Checklist

- [ ] Dashboard loads and shows billing cards
- [ ] Orders page shows orders from Supabase
- [ ] Search works with partial SKU/title matches
- [ ] "Adicionar à fila" button works
- [ ] Production Kanban shows orders sorted correctly
- [ ] Settings page saves preferences
- [ ] Reports page shows financial and production data
- [ ] Real-time updates work (create/update/delete)

---

## Summary

This plan covers:

1. **Supabase Setup** (Tasks 1.1-1.4)
   - Dependencies, client config, types, migrations

2. **Types Update** (Task 2.1)
   - New TypeScript types matching Supabase schema

3. **Data Hooks** (Tasks 3.1-3.5)
   - useOrders, useFilaments, useProducts, usePrints, useSettings

4. **API Routes** (Tasks 4.1-4.2)
   - ML Billing API, ML Sync update for Supabase

5. **Pages** (Tasks 5.1-5.3, 6.1-6.3)
   - Dashboard, Settings, Reports (new)
   - Pedidos, Producao, Produtos (updated)

6. **Cleanup** (Tasks 7.1-7.2)
   - Remove Firebase, update docs

7. **Testing** (Tasks 8.1-8.2)
   - Build verification, manual testing
