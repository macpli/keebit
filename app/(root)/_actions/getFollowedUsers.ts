'use server';
import { auth } from "@/auth";
import { pool } from "@/lib/db";

export interface FollowedUser {
  id: string;
  name: string;
  username: string;
  image: string | null;
}

export default async function getFollowedUsers(): Promise<FollowedUser[]> {
  const session = await auth();
  if (!session?.user?.id) {
    return [];
  }

  try {
    const { rows } = await pool.query(
      `SELECT
         u.id::text AS id,
         COALESCE(u.name, 'User') AS name,
         COALESCE(u.username, u.name, 'user') AS username,
         u.image
       FROM followers f
       JOIN users u ON u.id = f.followed_id
       WHERE f.follower_id = $1
       ORDER BY f.created_at DESC`,
      [session.user.id]
    );
    return rows;
  } catch (error) {
    console.error("Error getting followed users:", error);
    return [];
  }
}
