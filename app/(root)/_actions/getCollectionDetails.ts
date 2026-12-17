'use server';
import { pool } from "@/lib/db";
import { auth } from "@/auth";

export default async function getCollectionDetails(userId: string, collectionId: string) {
  const session = await auth();

  if (!session || !session.user || !session.user.id) {
    throw new Error("User not authenticated");
  }

  try {
    const { rows } = await pool.query(
      `SELECT
        collections.id AS collection_id,
        collections.name AS collection_name,
        collections.description AS collection_description,
        collections.image AS collection_image,
        collections.is_public AS is_public,
        collections."createdAt" AS collection_created_at,
        users.name AS user_name,
        COALESCE(users.username, users.name) AS username,
        COALESCE(users.username, users.name) AS user_username,
        users.id AS user_id,
        users.image AS user_image,
        user_details.bio,
        user_details.location,
        user_details.website,
        user_details.join_date,
        user_details.keyboard_preferences,
        user_details.switch_preference,
        user_details.layout_preference
      FROM collections
      JOIN users ON collections."userId" = users.id
      LEFT JOIN user_details ON users.id = user_details.user_id
      WHERE collections."userId" = $1 AND collections.id = $2`,
      [userId, collectionId]
    );

    return rows[0] ?? null;
  } catch (error) {
    console.error("Error getting collection details:", error);
    throw error;
  }
}
