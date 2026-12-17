"use server";
import { auth } from "@/auth";
import { pool } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function publishCollection(
  collectionId: string,
  isPublic?: boolean
) {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("User not authenticated");
  }

  try {
    const { rows } =
      typeof isPublic === "boolean"
        ? await pool.query(
            `UPDATE collections
             SET is_public = $1, "updatedAt" = NOW()
             WHERE id = $2 AND "userId" = $3
             RETURNING id, is_public AS "isPublic"`,
            [isPublic, collectionId, session.user.id]
          )
        : await pool.query(
            `UPDATE collections
             SET is_public = NOT is_public, "updatedAt" = NOW()
             WHERE id = $1 AND "userId" = $2
             RETURNING id, is_public AS "isPublic"`,
            [collectionId, session.user.id]
          );

    revalidatePath("/");
    revalidatePath(`/profile/${session.user.id}`);
    revalidatePath(`/collections/${collectionId}`);
    return rows[0];
  } catch (error) {
    console.error("Error updating collection visibility:", error);
    throw error;
  }
}
