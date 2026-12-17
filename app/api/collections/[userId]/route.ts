import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { auth } from "@/auth";

export async function GET(
  _req: NextRequest,
  {
    params,
  }: {
    params: Promise<{ userId: string }>;
  }
) {
  const userId = (await params).userId;

  try {
    const session = await auth();
    const isOwner =
      Boolean(session?.user?.id) && String(session?.user?.id) === String(userId);

    const query = isOwner
      ? `SELECT id, name, description, "userId"::text AS "userId", is_public AS "isPublic", "createdAt", "updatedAt", image
         FROM collections
         WHERE "userId" = $1
         ORDER BY "createdAt" DESC`
      : `SELECT id, name, description, "userId"::text AS "userId", is_public AS "isPublic", "createdAt", "updatedAt", image
         FROM collections
         WHERE "userId" = $1 AND is_public = true
         ORDER BY "createdAt" DESC`;

    const { rows: collections } = await pool.query(query, [userId]);
    return NextResponse.json({ collection: collections });
  } catch (error) {
    console.error("Database query failed", error);
    return NextResponse.json(
      { error: "Failed to fetch collections" },
      { status: 500 }
    );
  }
}
