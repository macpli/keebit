'use server';
import { auth } from "@/auth";
import { pool } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { FollowData } from "@/types/followData";

export default async function addFollow(followData: FollowData) {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("User not authenticated");
  }

  const followerId = String(session.user.id);
  const followedId = String(followData?.followed_id || "");

  if (!followedId || followerId === followedId) {
    throw new Error("Invalid follow target");
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO followers (follower_id, followed_id)
       VALUES ($1, $2)
       ON CONFLICT (follower_id, followed_id) DO NOTHING
       RETURNING *`,
      [followerId, followedId]
    );
    revalidatePath("/");
    revalidatePath(`/profile/${followedId}`);
    return rows[0] ?? null;
  } catch (error) {
    console.error("Error adding follow:", error);
    throw error;
  }
}
