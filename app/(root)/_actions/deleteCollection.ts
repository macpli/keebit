"use server";
import { auth } from "@/auth";
import { pool } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function deleteCollection(collectionId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("User not authenticated");
  }

  try {
    const { rows } = await pool.query(
      `DELETE FROM collections WHERE id = $1 AND "userId" = $2 RETURNING *`,
      [collectionId, session.user.id]
    );

    revalidatePath("/");
    revalidatePath(`/profile/${session.user.id}`);
    return rows[0];
  } catch (error) {
    console.error("Error deleting collection:", error);
    throw error;
  }
}
