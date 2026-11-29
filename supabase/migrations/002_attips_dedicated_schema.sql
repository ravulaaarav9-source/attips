-- =============================================================================
-- ATTIPS — Dedicated PostgreSQL Schema (`attips`) for Supabase
-- =============================================================================

CREATE SCHEMA IF NOT EXISTS attips;
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Users
CREATE TABLE IF NOT EXISTS attips.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  full_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'manager', 'employee', 'delivery', 'customer')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Customers
CREATE TABLE IF NOT EXISTS attips.customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES attips.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  default_address TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  total_orders INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Staff
CREATE TABLE IF NOT EXISTS attips.staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES attips.users(id) ON DELETE CASCADE,
  employee_code TEXT UNIQUE NOT NULL,
  department TEXT NOT NULL,
  role_type TEXT NOT NULL CHECK (role_type IN ('admin', 'manager', 'employee', 'delivery')),
  shift TEXT DEFAULT 'Day Shift',
  vehicle_info TEXT,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Roles and Permissions
CREATE TABLE IF NOT EXISTS attips.roles_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role TEXT NOT NULL,
  module TEXT NOT NULL,
  can_view BOOLEAN NOT NULL DEFAULT FALSE,
  can_create BOOLEAN NOT NULL DEFAULT FALSE,
  can_edit BOOLEAN NOT NULL DEFAULT FALSE,
  can_delete BOOLEAN NOT NULL DEFAULT FALSE,
  description TEXT,
  UNIQUE(role, module)
);

-- 5. Categories
CREATE TABLE IF NOT EXISTS attips.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  image_url TEXT NOT NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Products
CREATE TABLE IF NOT EXISTS attips.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES attips.categories(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT NOT NULL,
  price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  mrp NUMERIC(10,2),
  unit TEXT NOT NULL,
  image_url TEXT NOT NULL,
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Inventory
CREATE TABLE IF NOT EXISTS attips.inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID UNIQUE NOT NULL REFERENCES attips.products(id) ON DELETE CASCADE,
  quantity_available INTEGER NOT NULL DEFAULT 0 CHECK (quantity_available >= 0),
  reorder_level INTEGER NOT NULL DEFAULT 10,
  warehouse_aisle TEXT DEFAULT 'A1',
  updated_by UUID REFERENCES attips.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Orders
CREATE TABLE IF NOT EXISTS attips.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT UNIQUE NOT NULL,
  customer_id UUID REFERENCES attips.customers(id) ON DELETE SET NULL,
  user_id UUID REFERENCES attips.users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  delivery_address TEXT NOT NULL,
  delivery_lat DOUBLE PRECISION,
  delivery_lng DOUBLE PRECISION,
  delivery_instructions TEXT,
  subtotal NUMERIC(10,2) NOT NULL,
  delivery_charge NUMERIC(10,2) NOT NULL DEFAULT 0,
  discount_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(10,2) NOT NULL,
  promo_code TEXT,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('upi', 'razorpay', 'cod')),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed', 'refunded')),
  order_status TEXT NOT NULL DEFAULT 'pending' CHECK (order_status IN ('pending', 'approved', 'preparing', 'ready_for_pickup', 'out_for_delivery', 'delivered', 'cancelled')),
  assigned_employee_id UUID REFERENCES attips.users(id) ON DELETE SET NULL,
  assigned_delivery_id UUID REFERENCES attips.users(id) ON DELETE SET NULL,
  approved_by UUID REFERENCES attips.users(id) ON DELETE SET NULL,
  whatsapp_notified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Order Items
CREATE TABLE IF NOT EXISTS attips.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES attips.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES attips.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  unit TEXT NOT NULL,
  unit_price NUMERIC(10,2) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total NUMERIC(10,2) NOT NULL
);

-- 10. Payments
CREATE TABLE IF NOT EXISTS attips.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES attips.orders(id) ON DELETE CASCADE,
  gateway TEXT NOT NULL,
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  razorpay_signature TEXT,
  upi_vpa TEXT,
  amount NUMERIC(10,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  status TEXT NOT NULL DEFAULT 'created',
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Delivery Assignments
CREATE TABLE IF NOT EXISTS attips.delivery_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID UNIQUE NOT NULL REFERENCES attips.orders(id) ON DELETE CASCADE,
  delivery_staff_id UUID NOT NULL REFERENCES attips.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'assigned' CHECK (status IN ('assigned', 'accepted', 'picked_up', 'out_for_delivery', 'delivered', 'failed')),
  pickup_notes TEXT,
  accepted_at TIMESTAMPTZ,
  picked_up_at TIMESTAMPTZ,
  out_for_delivery_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  proof_notes TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Cab Bookings
CREATE TABLE IF NOT EXISTS attips.cab_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_code TEXT UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  pickup_location TEXT NOT NULL,
  destination TEXT NOT NULL,
  ride_type TEXT NOT NULL DEFAULT 'Cab Booking',
  estimated_fare NUMERIC(10,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested', 'confirmed', 'driver_assigned', 'in_progress', 'completed', 'cancelled')),
  driver_name TEXT,
  driver_phone TEXT,
  whatsapp_sent BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Store Settings
CREATE TABLE IF NOT EXISTS attips.store_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_by UUID REFERENCES attips.users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Offers
CREATE TABLE IF NOT EXISTS attips.offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percent', 'flat')),
  discount_value NUMERIC(10,2) NOT NULL,
  min_order_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  banner_badge TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Homepage Banners
CREATE TABLE IF NOT EXISTS attips.banners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  subtitle TEXT,
  badge TEXT,
  cta_text TEXT NOT NULL DEFAULT 'Shop Now',
  cta_link TEXT NOT NULL DEFAULT '/products',
  image_url TEXT,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 16. Testimonials (Customer Reviews)
CREATE TABLE IF NOT EXISTS attips.testimonials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name TEXT NOT NULL,
  neighborhood TEXT NOT NULL,
  rating INTEGER NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  quote TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 17. WhatsApp Dispatch Logs
CREATE TABLE IF NOT EXISTS attips.whatsapp_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient TEXT NOT NULL,
  context TEXT NOT NULL,
  message TEXT NOT NULL,
  mode TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_attips_products_cat ON attips.products(category_id);
CREATE INDEX IF NOT EXISTS idx_attips_orders_status ON attips.orders(order_status);
CREATE INDEX IF NOT EXISTS idx_attips_orders_delivery ON attips.orders(assigned_delivery_id);
CREATE INDEX IF NOT EXISTS idx_attips_orders_created ON attips.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_attips_order_items_order ON attips.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_attips_customers_phone ON attips.customers(phone);

-- Enable Row Level Security across all ATTIPS tables
ALTER TABLE attips.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE attips.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE attips.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE attips.roles_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE attips.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE attips.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE attips.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE attips.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE attips.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE attips.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE attips.delivery_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE attips.cab_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE attips.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE attips.offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE attips.banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE attips.testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE attips.whatsapp_logs ENABLE ROW LEVEL SECURITY;

-- Storage bucket for uploaded product & category media
INSERT INTO storage.buckets (id, name, public)
VALUES ('attips-media', 'attips-media', TRUE)
ON CONFLICT (id) DO NOTHING;
