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
  internal_status: OrderStatus | null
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
