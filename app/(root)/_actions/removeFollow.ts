'use server';
import { auth } from "@/auth";
import { pool } from "@/lib/db";
import { revalidatePath } from "next/cache";

export default async function removeFollow(followedId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("User not authenticated");
  }

  const followerId = String(session.user.id);
  if (!followedId) {
    throw new Error("Invalid unfollow target");
  }

  try {
    await pool.query(
      `DELETE FROM followers WHERE follower_id = $1 AND followed_id = $2`,
      [followerId, followedId]
    );
    revalidatePath("/");
    revalidatePath(`/profile/${followedId}`);
    return { success: true };
  } catch (error) {
    console.error("Error removing follow:", error);
    throw error;
  }
}
