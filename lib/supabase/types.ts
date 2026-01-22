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
        Insert: {
          id?: string
          sku: string
          name: string
          default_priority?: number
          print_time_min?: number | null
          print_time_max?: number | null
          default_color?: string | null
          average_cost?: number
          stock?: number
          is_3d?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          sku?: string
          name?: string
          default_priority?: number
          print_time_min?: number | null
          print_time_max?: number | null
          default_color?: string | null
          average_cost?: number
          stock?: number
          is_3d?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          id: string
          ml_order_id: number
          sku: string
          title: string
          ml_data: Json
          ml_cached_at: string
          internal_status: 'afazer' | 'emimpressao' | 'pronto' | 'enviado' | null
          priority: number
          shipping_deadline: string | null
          notes: string | null
          assigned_printer_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          ml_order_id: number
          sku: string
          title: string
          ml_data: Json
          ml_cached_at?: string
          internal_status?: 'afazer' | 'emimpressao' | 'pronto' | 'enviado'
          priority?: number
          shipping_deadline?: string | null
          notes?: string | null
          assigned_printer_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          ml_order_id?: number
          sku?: string
          title?: string
          ml_data?: Json
          ml_cached_at?: string
          internal_status?: 'afazer' | 'emimpressao' | 'pronto' | 'enviado'
          priority?: number
          shipping_deadline?: string | null
          notes?: string | null
          assigned_printer_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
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
        Insert: {
          id?: string
          color: string
          material?: string
          brand?: string
          price_per_kg?: number
          stock_kg?: number
          purchased_kg?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          color?: string
          material?: string
          brand?: string
          price_per_kg?: number
          stock_kg?: number
          purchased_kg?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: []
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
        Insert: {
          id?: string
          name: string
          model: string
          status?: 'disponivel' | 'imprimindo' | 'manutencao'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          model?: string
          status?: 'disponivel' | 'imprimindo' | 'manutencao'
          created_at?: string
          updated_at?: string
        }
        Relationships: []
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
        Insert: {
          id?: string
          order_id?: string | null
          printer_id: string
          product_sku: string
          color: string
          grams?: number
          time_minutes?: number
          status?: 'sucesso' | 'erro' | 'erro_parcial'
          energy_cost?: number
          created_at?: string
        }
        Update: {
          id?: string
          order_id?: string | null
          printer_id?: string
          product_sku?: string
          color?: string
          grams?: number
          time_minutes?: number
          status?: 'sucesso' | 'erro' | 'erro_parcial'
          energy_cost?: number
          created_at?: string
        }
        Relationships: []
      }
      settings: {
        Row: {
          key: string
          value: Json
          updated_at: string
        }
        Insert: {
          key: string
          value: Json
          updated_at?: string
        }
        Update: {
          key?: string
          value?: Json
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      order_status: 'afazer' | 'emimpressao' | 'pronto' | 'enviado'
      print_status: 'sucesso' | 'erro' | 'erro_parcial'
      printer_status: 'disponivel' | 'imprimindo' | 'manutencao'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row']
export type TablesInsert<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Insert']
export type TablesUpdate<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Update']
export type Enums<T extends keyof Database['public']['Enums']> = Database['public']['Enums'][T]
