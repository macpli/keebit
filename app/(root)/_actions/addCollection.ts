"use server";
import { auth } from "@/auth";
import { pool } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function addCollection(formData: FormData) {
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
      `INSERT INTO collections ("userId", name, description, image)
       VALUES ($1, $2, $3, $4)
       RETURNING id, "userId"::text AS "userId", name, description, image, is_public AS "isPublic", "createdAt", "updatedAt"`,
      [session.user.id, name, description, imageBase64]
    );

    revalidatePath("/");
    revalidatePath(`/profile/${session.user.id}`);
    return rows[0];
  } catch (error) {
    console.error("Error adding collection:", error);
    throw error;
  }
}
