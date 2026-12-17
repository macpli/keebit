"use server";
import { auth } from "@/auth";
import { pool } from "@/lib/db";

export async function getFollowers(userId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { followers: 0, follows: 0 };
  }

  try {
    const { rows } = await pool.query(
      `
      SELECT
        (SELECT COUNT(id)::int FROM followers WHERE followed_id = $1) AS followers,
        (SELECT COUNT(id)::int FROM followers WHERE follower_id = $1) AS follows
      `,
      [userId]
    );

    return rows[0] ?? { followers: 0, follows: 0 };
  } catch (error) {
    console.error("Error getting followers:", error);
    return { followers: 0, follows: 0 };
  }
}
