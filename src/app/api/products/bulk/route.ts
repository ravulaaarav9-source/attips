import { NextRequest, NextResponse } from "next/server";
import { asNum, dbAll, dbGet, dbRun, dbTransaction, logAudit, uid } from "@/lib/db-adapter";
import { jsonError, requirePermission } from "@/lib/api-helpers";

// Bulk CSV/Excel Product Import
export async function POST(req: NextRequest) {
  const auth = await requirePermission("products", "create");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const rows = Array.isArray(body.rows) ? body.rows : [];
    if (rows.length === 0) return jsonError("No product rows provided", 400);

    const categories = await dbAll<{ id: string; slug: string; name: string }>(
      "SELECT id, slug, name FROM categories"
    );
    const defaultCat = categories[0]?.id;
    if (!defaultCat) return jsonError("Create at least one category first", 400);

    let imported = 0;
    await dbTransaction(async (tx) => {
      for (const r of rows.slice(0, 100)) {
        const name = String(r.name || "").trim();
        const price = Number(r.price);
        if (!name || Number.isNaN(price) || price < 0) continue;

        const catMatch = categories.find(
          (c) =>
            c.slug.toLowerCase() === String(r.category || "").toLowerCase().trim() ||
            c.name.toLowerCase() === String(r.category || "").toLowerCase().trim() ||
            c.id === String(r.category_id || "")
        );
        const categoryId = catMatch?.id || defaultCat;
        const baseSlug = name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/(^-|-$)/g, "");
        const existingSlug = await tx.get("SELECT id FROM products WHERE slug = ?", [baseSlug]);
        const slug = existingSlug ? `${baseSlug}-${Math.random().toString(36).slice(2, 6)}` : baseSlug;
        const id = uid();
        const mrp = r.mrp ? Number(r.mrp) : null;
        const purchasePrice = r.purchase_price ? Number(r.purchase_price) : Number((price * 0.78).toFixed(2));
        const gstRate = r.gst_rate !== undefined ? Number(r.gst_rate) : 5;
        const qty = Math.max(0, Math.floor(Number(r.quantity_available ?? 25)));

        await tx.run(
          `INSERT INTO products (
            id, category_id, name, slug, description, price, mrp, unit, image_url,
            is_featured, is_active, sku, brand, subcategory, hsn_code, gst_rate, purchase_price, batch_no, expiry_date, specifications
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, FALSE, TRUE, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            id,
            categoryId,
            name,
            slug,
            String(r.description || `${name} fresh quality pack`).trim(),
            price,
            mrp,
            String(r.unit || "1 piece").trim(),
            String(r.image_url || "/assets/prod-basmati.svg").trim(),
            String(r.sku || `ATP-${id.slice(0, 6).toUpperCase()}`).trim(),
            String(r.brand || "attips Select").trim(),
            String(r.subcategory || "").trim() || null,
            String(r.hsn_code || "").trim() || null,
            gstRate,
            purchasePrice,
            String(r.batch_no || "").trim() || null,
            String(r.expiry_date || "").trim() || null,
            String(r.specifications || "").trim() || null,
          ]
        );
        await tx.run(
          `INSERT INTO inventory (id, product_id, quantity_available, reorder_level, warehouse_aisle, updated_by)
           VALUES (?, ?, ?, 10, 'A1', ?)`,
          [uid(), id, qty, auth.user.id]
        );
        imported += 1;
      }
    });

    await logAudit(auth.user, "BULK_IMPORT", "products", `Imported ${imported} products`);
    return NextResponse.json({ ok: true, imported }, { status: 201 });
  } catch {
    return jsonError("Bulk import failed", 500);
  }
}

// Bulk & Category-wise Pricing Management + Undo
export async function PATCH(req: NextRequest) {
  const auth = await requirePermission("products", "edit");
  if (auth.error) return auth.error;

  try {
    const body = await req.json();

    if (body.undo_history_id) {
      const hist = await dbGet<{
        id: string;
        product_id: string;
        product_name: string;
        old_price: number | string;
        new_price: number | string;
      }>("SELECT * FROM price_history WHERE id = ?", [String(body.undo_history_id)]);
      if (!hist) return jsonError("Price history entry not found", 404);

      const oldPrice = asNum(hist.old_price);
      await dbRun("UPDATE products SET price = ?, updated_at = ? WHERE id = ?", [
        oldPrice,
        new Date().toISOString(),
        hist.product_id,
      ]);
      await dbRun(
        `INSERT INTO price_history (id, product_id, product_name, old_price, new_price, change_reason, changed_by)
         VALUES (?, ?, ?, ?, ?, 'Reverted price change', ?)`,
        [uid(), hist.product_id, hist.product_name, asNum(hist.new_price), oldPrice, auth.user.id]
      );
      await logAudit(auth.user, "UNDO_PRICE", "pricing", `Reverted ${hist.product_name} to ₹${oldPrice}`);
      return NextResponse.json({ ok: true, reverted_to: oldPrice });
    }

    const categoryId = String(body.category_id || "all");
    const mode = String(body.mode || "percent_inc") as
      | "percent_inc"
      | "percent_dec"
      | "fixed_inc"
      | "fixed_dec"
      | "margin_markup";
    const value = Number(body.value || 0);
    const reason = String(body.reason || `Bulk pricing (${mode} ${value})`).trim();
    const previewOnly = Boolean(body.preview);

    if (Number.isNaN(value) || value < 0) {
      return jsonError("Valid positive pricing value is required", 400);
    }

    const targets =
      categoryId === "all"
        ? await dbAll<{
            id: string;
            name: string;
            price: number | string;
            mrp: number | string | null;
            purchase_price: number | string;
          }>("SELECT id, name, price, mrp, purchase_price FROM products WHERE is_active = TRUE")
        : await dbAll<{
            id: string;
            name: string;
            price: number | string;
            mrp: number | string | null;
            purchase_price: number | string;
          }>(
            "SELECT id, name, price, mrp, purchase_price FROM products WHERE category_id = ? AND is_active = TRUE",
            [categoryId]
          );

    const changes = targets.map((p) => {
      const current = asNum(p.price);
      const purchase = asNum(p.purchase_price);
      const mrp = p.mrp !== null && p.mrp !== undefined ? asNum(p.mrp) : null;
      let next = current;

      if (mode === "percent_inc") next = current * (1 + value / 100);
      else if (mode === "percent_dec") next = current * (1 - value / 100);
      else if (mode === "fixed_inc") next = current + value;
      else if (mode === "fixed_dec") next = current - value;
      else if (mode === "margin_markup" && purchase > 0) next = purchase * (1 + value / 100);

      next = Math.max(1, Math.round(next));
      const mrpClamped = mrp !== null && mrp > 0 && next > mrp;
      if (mrpClamped) next = mrp;
      const belowMargin = purchase > 0 && next < purchase;

      return {
        product_id: p.id,
        product_name: p.name,
        old_price: current,
        new_price: next,
        purchase_price: purchase,
        mrp,
        mrp_clamped: mrpClamped,
        below_margin: belowMargin,
      };
    });

    if (previewOnly) {
      return NextResponse.json({ preview: changes });
    }

    const nowIso = new Date().toISOString();
    await dbTransaction(async (tx) => {
      for (const ch of changes) {
        if (ch.new_price === ch.old_price) continue;
        await tx.run("UPDATE products SET price = ?, updated_at = ? WHERE id = ?", [
          ch.new_price,
          nowIso,
          ch.product_id,
        ]);
        await tx.run(
          `INSERT INTO price_history (id, product_id, product_name, old_price, new_price, change_reason, changed_by)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [uid(), ch.product_id, ch.product_name, ch.old_price, ch.new_price, reason, auth.user.id]
        );
      }
    });

    await logAudit(
      auth.user,
      "BULK_PRICE_UPDATE",
      "pricing",
      `${reason} (${changes.filter((c) => c.new_price !== c.old_price).length} items)`
    );
    return NextResponse.json({ ok: true, updated: changes.filter((c) => c.new_price !== c.old_price).length });
  } catch {
    return jsonError("Bulk pricing update failed", 500);
  }
}
