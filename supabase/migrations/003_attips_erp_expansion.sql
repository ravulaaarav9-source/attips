-- =============================================================================
-- ATTIPS — ERP Expansion Schema (No Payment Gateway — 100% WhatsApp Checkout)
-- =============================================================================

-- 1. Extend existing attips.products with SKU, Brand, HSN, GST, Purchase Price, Expiry, Batch, Specs
ALTER TABLE attips.products ADD COLUMN IF NOT EXISTS sku TEXT;
ALTER TABLE attips.products ADD COLUMN IF NOT EXISTS brand TEXT;
ALTER TABLE attips.products ADD COLUMN IF NOT EXISTS subcategory TEXT;
ALTER TABLE attips.products ADD COLUMN IF NOT EXISTS hsn_code TEXT;
ALTER TABLE attips.products ADD COLUMN IF NOT EXISTS gst_rate NUMERIC(5,2) NOT NULL DEFAULT 0;
ALTER TABLE attips.products ADD COLUMN IF NOT EXISTS purchase_price NUMERIC(10,2) NOT NULL DEFAULT 0;
ALTER TABLE attips.products ADD COLUMN IF NOT EXISTS batch_no TEXT;
ALTER TABLE attips.products ADD COLUMN IF NOT EXISTS expiry_date TEXT;
ALTER TABLE attips.products ADD COLUMN IF NOT EXISTS specifications TEXT;

-- 2. Extend existing attips.customers with block/unblock flag
ALTER TABLE attips.customers ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN NOT NULL DEFAULT FALSE;

-- 3. Extend existing attips.orders with delivery_slot, gst_amount, cancel_reason, order_source
ALTER TABLE attips.orders ADD COLUMN IF NOT EXISTS delivery_slot TEXT;
ALTER TABLE attips.orders ADD COLUMN IF NOT EXISTS gst_amount NUMERIC(10,2) NOT NULL DEFAULT 0;
ALTER TABLE attips.orders ADD COLUMN IF NOT EXISTS cancel_reason TEXT;
ALTER TABLE attips.orders ADD COLUMN IF NOT EXISTS order_source TEXT NOT NULL DEFAULT 'website';

-- 4. Extend existing attips.offers with usage limit & dates
ALTER TABLE attips.offers ADD COLUMN IF NOT EXISTS starts_at TIMESTAMPTZ;
ALTER TABLE attips.offers ADD COLUMN IF NOT EXISTS usage_limit INTEGER NOT NULL DEFAULT 0;
ALTER TABLE attips.offers ADD COLUMN IF NOT EXISTS used_count INTEGER NOT NULL DEFAULT 0;
ALTER TABLE attips.offers ADD COLUMN IF NOT EXISTS category_slug TEXT;

-- 5. Suppliers / Vendors
CREATE TABLE IF NOT EXISTS attips.suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  contact_person TEXT,
  phone TEXT NOT NULL,
  email TEXT,
  gstin TEXT,
  address TEXT,
  notes TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Stock Movements (In / Out / Damaged / Wasted / Purchase)
CREATE TABLE IF NOT EXISTS attips.stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES attips.products(id) ON DELETE CASCADE,
  product_name TEXT NOT NULL,
  supplier_id UUID REFERENCES attips.suppliers(id) ON DELETE SET NULL,
  movement_type TEXT NOT NULL CHECK (movement_type IN ('in', 'out', 'damaged', 'wasted', 'adjustment')),
  quantity_change INTEGER NOT NULL,
  unit_cost NUMERIC(10,2) NOT NULL DEFAULT 0,
  batch_no TEXT,
  expiry_date TEXT,
  notes TEXT,
  created_by UUID REFERENCES attips.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Customer Requests / Support Complaints
CREATE TABLE IF NOT EXISTS attips.complaints (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_number TEXT UNIQUE NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  order_number TEXT,
  category TEXT NOT NULL DEFAULT 'order' CHECK (category IN ('order', 'damaged', 'missing', 'wrong_item', 'delivery', 'other')),
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'escalated')),
  resolution_notes TEXT,
  assigned_to UUID REFERENCES attips.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 8. Employee Assigned Tasks
CREATE TABLE IF NOT EXISTS attips.employee_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('high', 'medium', 'low')),
  due_time TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'paused', 'completed', 'issue')),
  assigned_to UUID REFERENCES attips.users(id) ON DELETE SET NULL,
  created_by UUID REFERENCES attips.users(id) ON DELETE SET NULL,
  remarks TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Employee Attendance & Leave Logs
CREATE TABLE IF NOT EXISTS attips.attendance_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES attips.users(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  action_type TEXT NOT NULL CHECK (action_type IN ('check_in', 'check_out', 'break_start', 'break_end', 'leave_request')),
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'logged' CHECK (status IN ('logged', 'approved', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. Price History Log (for Pricing Management & Undo)
CREATE TABLE IF NOT EXISTS attips.price_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES attips.products(id) ON DELETE CASCADE,
  product_name TEXT NOT NULL,
  old_price NUMERIC(10,2) NOT NULL,
  new_price NUMERIC(10,2) NOT NULL,
  change_reason TEXT,
  changed_by UUID REFERENCES attips.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Security & Activity Audit Logs
CREATE TABLE IF NOT EXISTS attips.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES attips.users(id) ON DELETE SET NULL,
  user_name TEXT NOT NULL,
  user_role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  details TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_attips_stock_mov_prod ON attips.stock_movements(product_id);
CREATE INDEX IF NOT EXISTS idx_attips_complaints_status ON attips.complaints(status);
CREATE INDEX IF NOT EXISTS idx_attips_tasks_user ON attips.employee_tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_attips_attendance_user ON attips.attendance_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_attips_audit_created ON attips.audit_logs(created_at DESC);

-- Enable RLS on all new tables
ALTER TABLE attips.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE attips.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE attips.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE attips.employee_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE attips.attendance_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE attips.price_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE attips.audit_logs ENABLE ROW LEVEL SECURITY;

-- Update contact numbers & ERP store settings
INSERT INTO attips.store_settings (key, value) VALUES
  ('store_name', 'attips'),
  ('whatsapp_number', '917780339449'),
  ('whatsapp_display', '+91 7780339449'),
  ('secondary_phone', '+91 7780339559'),
  ('store_address', 'Ground Floor, Bus Stand Rd, Usha Bala Nagar, Nuzividu, Andhra Pradesh 521201'),
  ('min_order_amount', '0'),
  ('serviceable_areas', 'Usha Bala Nagar, Bus Stand Rd, Nuzividu, Vijayawada, Andhra Pradesh 521201'),
  ('maintenance_mode', 'false'),
  ('terms_text', 'All orders placed on attips are confirmed via WhatsApp with real-time stock verification prior to dispatch.'),
  ('privacy_text', 'attips collects your name, phone number, and delivery address solely to fulfill grocery orders, support requests, and local cab bookings. Contact attipsproducts@gmail.com for account or data deletion.')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

-- Populate SKU, purchase prices (~78% of selling price), brand, and GST defaults for existing catalog items
UPDATE attips.products
SET sku = COALESCE(sku, 'ATP-' || UPPER(SUBSTRING(REPLACE(id::text, '-', ''), 1, 6))),
    brand = COALESCE(brand, 'attips Select'),
    purchase_price = CASE WHEN purchase_price = 0 THEN ROUND((price * 0.78)::numeric, 2) ELSE purchase_price END,
    gst_rate = CASE WHEN gst_rate = 0 THEN 5 ELSE gst_rate END;

-- Seed initial Suppliers, Sample Complaint & Employee Task
INSERT INTO attips.suppliers (id, name, contact_person, phone, email, gstin, address, notes) VALUES
  ('11111111-1111-4111-8111-111111111101', 'Deccan Fresh Farms Co-op', 'Srinivas Rao', '+91 98480 11223', 'farms@deccanfresh.in', '36AAACD1234F1Z5', 'Bowenpally Agri Market, Hyderabad', 'Daily dawn vegetable supply'),
  ('11111111-1111-4111-8111-111111111102', 'Heritage Staples & Oils Pvt Ltd', 'Kavitha Reddy', '+91 98480 44556', 'dispatch@heritagestaples.in', '36AABCH5678K1Z2', 'Begum Bazar, Hyderabad', 'Aged basmati, cold-pressed oils & A2 ghee'),
  ('11111111-1111-4111-8111-111111111103', 'Telangana Cold-Chain Meats', 'Imran Khan', '+91 98480 77889', 'orders@tgcoldchain.in', '36AAACT9012L1Z8', 'Gachibowli Processing Hub, Hyderabad', 'Chilled poultry, mutton & coastal prawns')
ON CONFLICT (id) DO NOTHING;

INSERT INTO attips.employee_tasks (id, title, description, priority, due_time, status, assigned_to) VALUES
  ('22222222-2222-4222-8222-222222222201', 'Morning Fresh Produce Quality Check', 'Inspect tomato, spinach & herb crates in cold room V1 before 9 AM dispatch.', 'high', '09:00 AM', 'pending', '2247badb-7a36-4b23-ac72-3194728f516f'),
  ('22222222-2222-4222-8222-222222222202', 'Verify Pantry & Packaging Aisle P1–P3 Stock', 'Count aged basmati rice and A2 ghee stock and flag low units.', 'medium', '01:00 PM', 'in_progress', '4941b594-5ed9-4ea6-83ea-cf70232dad42')
ON CONFLICT (id) DO NOTHING;

INSERT INTO attips.complaints (id, ticket_number, customer_name, customer_phone, order_number, category, message, status) VALUES
  ('33333333-3333-4333-8333-333333333301', 'TKT-1001', 'Priya Nair', '+919000123456', 'ATP-2026-1003', 'order', 'Please make sure tomatoes packed are firm for salad.', 'open')
ON CONFLICT (ticket_number) DO NOTHING;

-- Ensure new ERP modules also exist in roles_permissions for admin/manager/employee/delivery
INSERT INTO attips.roles_permissions (id, role, module, can_view, can_create, can_edit, can_delete, description) VALUES
  (gen_random_uuid(), 'admin', 'suppliers', TRUE, TRUE, TRUE, TRUE, 'Manage suppliers, purchase orders & stock entries'),
  (gen_random_uuid(), 'admin', 'complaints', TRUE, TRUE, TRUE, TRUE, 'Resolve customer requests & complaints'),
  (gen_random_uuid(), 'admin', 'tasks', TRUE, TRUE, TRUE, TRUE, 'Assign & monitor employee tasks & attendance'),
  (gen_random_uuid(), 'manager', 'suppliers', TRUE, TRUE, TRUE, FALSE, 'Create purchase requests & record stock receipts'),
  (gen_random_uuid(), 'manager', 'complaints', TRUE, TRUE, TRUE, FALSE, 'Handle customer requests & escalate to admin'),
  (gen_random_uuid(), 'manager', 'tasks', TRUE, TRUE, TRUE, FALSE, 'Assign packer tasks & view employee attendance'),
  (gen_random_uuid(), 'employee', 'tasks', TRUE, FALSE, TRUE, FALSE, 'Start/complete assigned tasks & mark attendance'),
  (gen_random_uuid(), 'employee', 'complaints', TRUE, FALSE, TRUE, FALSE, 'Handle assigned customer support requests'),
  (gen_random_uuid(), 'employee', 'suppliers', FALSE, FALSE, FALSE, FALSE, 'Access supplier records'),
  (gen_random_uuid(), 'delivery', 'tasks', FALSE, FALSE, FALSE, FALSE, 'Access employee tasks'),
  (gen_random_uuid(), 'delivery', 'complaints', FALSE, FALSE, FALSE, FALSE, 'Access customer support requests'),
  (gen_random_uuid(), 'delivery', 'suppliers', FALSE, FALSE, FALSE, FALSE, 'Access supplier records')
ON CONFLICT (role, module) DO NOTHING;
