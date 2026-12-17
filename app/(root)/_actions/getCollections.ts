"use server";
import { pool } from "@/lib/db";
import { auth } from "@/auth";

export default async function getCollections(userId: string) {
  try {
    const session = await auth();
    const isOwner =
      Boolean(session?.user?.id) && String(session?.user?.id) === String(userId);

    const query = isOwner
      ? `SELECT id, "userId"::text AS "userId", name, description, image, is_public AS "isPublic", is_public, "createdAt", "updatedAt"
         FROM collections
         WHERE "userId" = $1
         ORDER BY "createdAt" DESC`
      : `SELECT id, "userId"::text AS "userId", name, description, image, is_public AS "isPublic", is_public, "createdAt", "updatedAt"
         FROM collections
         WHERE "userId" = $1 AND is_public = true
         ORDER BY "createdAt" DESC`;

    const { rows } = await pool.query(query, [userId]);
    return rows;
  } catch (error) {
    console.error("Error getting collections:", error);
    throw error;
  }
}
