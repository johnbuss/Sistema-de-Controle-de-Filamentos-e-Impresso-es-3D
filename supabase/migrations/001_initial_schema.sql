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

-- Printers table (must come before orders due to FK)
CREATE TABLE printers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  model TEXT NOT NULL,
  status printer_status DEFAULT 'disponivel',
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
