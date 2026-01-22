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
