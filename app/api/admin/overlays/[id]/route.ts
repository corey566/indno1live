import { NextRequest, NextResponse } from "next/server";
import pool from "@/lib/db";
import { getSessionUser } from "@/lib/auth";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { id } = await params;
    const overlayId = parseInt(id, 10);
    if (isNaN(overlayId)) return NextResponse.json({ error: "Invalid ID" }, { status: 400 });

    const body = await req.json();
    const { image_url, position, width, height, opacity, ad_duration, is_active, display_order } = body;

    if (image_url) {
      try { new URL(image_url); } catch {
        return NextResponse.json({ error: "Invalid image URL" }, { status: 400 });
      }
    }

    const result = await pool.query(
      `UPDATE overlays SET
        image_url = COALESCE($1, image_url),
        position = COALESCE($2, position),
        width = COALESCE($3, width),
        height = COALESCE($4, height),
        opacity = COALESCE($5, opacity),
        ad_duration = COALESCE($6, ad_duration),
        is_active = COALESCE($7, is_active),
        display_order = COALESCE($8, display_order)
       WHERE id = $9 RETURNING *`,
      [
        image_url?.trim() || null,
        position || null,
        width ? Math.min(Math.max(parseInt(width), 20), 800) : null,
        height ? Math.min(Math.max(parseInt(height), 10), 600) : null,
        opacity !== undefined ? Math.min(Math.max(parseFloat(opacity), 0), 1) : null,
        ad_duration ? Math.min(Math.max(parseInt(ad_duration), 1), 300) : null,
        is_active !== undefined ? !!is_active : null,
        display_order !== undefined ? parseInt(display_order) : null,
        overlayId,
      ]
    );

    if (!result.rows[0]) return NextResponse.json({ error: "Overlay not found" }, { status: 404 });
    return NextResponse.json({ overlay: result.rows[0] });
  } catch {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const { id } = await params;
    const overlayId = parseInt(id, 10);
    if (isNaN(overlayId)) return NextResponse.json({ error: "Invalid ID" }, { status: 400 });

    await pool.query("DELETE FROM overlays WHERE id = $1", [overlayId]);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}
