"use server";
import { auth } from "@/auth";
import { pool } from "@/lib/db";

export async function getCollectionsCount(userId: string) {
  const session = await auth();
  const isOwner =
    Boolean(session?.user?.id) && String(session?.user?.id) === String(userId);

  try {
    const query = isOwner
      ? `SELECT COUNT(*)::int AS count FROM collections WHERE "userId" = $1`
      : `SELECT COUNT(*)::int AS count FROM collections WHERE "userId" = $1 AND is_public = true`;

    const { rows } = await pool.query(query, [userId]);
    return rows[0] ?? { count: 0 };
  } catch (error) {
    console.error("Error getting collections count:", error);
    throw error;
  }
}
