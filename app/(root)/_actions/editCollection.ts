"use server";
import { auth } from "@/auth";
import { pool } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function editCollection(formData: FormData, collectionId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("User not authenticated");
  }

  try {
    const name = ((formData.get("name") as string) || "").trim();
    const description = ((formData.get("description") as string) || "").trim();
    const imageBase64 = ((formData.get("imageBase64") as string) || "").trim() || null;

    if (!name) {
      throw new Error("Collection name is required");
    }

    const { rows } = await pool.query(
      `UPDATE collections
       SET name = $1, description = $2, image = $3, "updatedAt" = NOW()
       WHERE id = $4 AND "userId" = $5
       RETURNING id, "userId"::text AS "userId", name, description, image, is_public AS "isPublic", "createdAt", "updatedAt"`,
      [name, description, imageBase64, collectionId, session.user.id]
    );

    revalidatePath("/");
    revalidatePath(`/profile/${session.user.id}`);
    revalidatePath(`/collections/${collectionId}`);
    return rows[0];
  } catch (error) {
    console.error("Error editing collection:", error);
    throw error;
  }
}
