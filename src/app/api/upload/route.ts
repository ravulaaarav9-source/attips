import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { checkRolePermission, jsonError, requireUser } from "@/lib/api-helpers";
import { getSupabaseAdminClient } from "@/lib/supabase";

const ALLOWED_EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/svg+xml": "svg",
};

export async function POST(req: NextRequest) {
  const auth = await requireUser();
  if (auth.error) return auth.error;
  const canCreateProd = await checkRolePermission(auth.user.role, "products", "create");
  const canEditProd = await checkRolePermission(auth.user.role, "products", "edit");
  const canCreateCat = await checkRolePermission(auth.user.role, "categories", "create");
  if (!canCreateProd && !canEditProd && !canCreateCat) {
    return jsonError("Permission denied to upload media", 403);
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return jsonError("Image file is required", 400);
    }

    const ext = ALLOWED_EXT[file.type];
    if (!ext) {
      return jsonError("Only PNG, JPG, WEBP, or SVG images are allowed", 400);
    }
    if (file.size > 4 * 1024 * 1024) {
      return jsonError("Image must be smaller than 4 MB", 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_").slice(0, 48)}`;
    const filename = safeName.endsWith(`.${ext}`) ? safeName : `${safeName}.${ext}`;

    // Upload to Supabase Storage when SUPABASE_SERVICE_ROLE_KEY is configured
    const supabase = getSupabaseAdminClient();
    if (supabase) {
      const { error } = await supabase.storage
        .from("attips-media")
        .upload(`products/${filename}`, buffer, { contentType: file.type, upsert: true });
      if (!error) {
        const { data } = supabase.storage.from("attips-media").getPublicUrl(`products/${filename}`);
        return NextResponse.json({ url: data.publicUrl });
      }
    }

    try {
      const uploadsDir = path.join(process.cwd(), "public", "uploads");
      fs.mkdirSync(uploadsDir, { recursive: true });
      fs.writeFileSync(path.join(uploadsDir, filename), buffer);
      return NextResponse.json({ url: `/uploads/${filename}` });
    } catch {
      return jsonError(
        "File upload on serverless hosting requires SUPABASE_SERVICE_ROLE_KEY in Netlify environment variables (or paste a hosted image URL).",
        503
      );
    }
  } catch {
    return jsonError("Failed to upload image", 500);
  }
}
