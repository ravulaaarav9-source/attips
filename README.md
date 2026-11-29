# ATTIPS — Everything at Your Fingertips

A full-stack luxury e-commerce & local services platform built with **Next.js (App Router, TypeScript)**, **Tailwind CSS**, **SQLite (`node:sqlite`) / Supabase PostgreSQL**, and **WhatsApp Business** integration.

## Running Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

On first startup, ATTIPS automatically creates and seeds `data/attips.db` with:
- **4 Categories:** General Store, Vegetables, Groceries, Meat
- **24 Sample Products** with custom editorial SVG artwork (`public/assets/`)
- **Offers, Promotional Banners, Testimonials, Cab Bookings & Sample Orders**
- **Official WhatsApp Business Number:** `+91 89773 55455` (`https://wa.me/918977355455`)

See `DEMO_CREDENTIALS.md` for Admin, Manager, Employee, Delivery, and Customer sign-in accounts.

## Connecting Cloud Supabase (PostgreSQL + Storage)

1. Create a project on [supabase.com](https://supabase.com).
2. Run `supabase/migrations/001_attips_schema.sql` in the Supabase **SQL Editor**.
3. Copy `.env.example` to `.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ATTIPS_SESSION_SECRET`
4. Restart the server (`npm run dev` or `npm run build && npm start`).
