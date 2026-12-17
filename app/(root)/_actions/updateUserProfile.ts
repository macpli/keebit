'use server';
import { auth } from "@/auth";
import { pool } from "@/lib/db";
import { revalidatePath } from "next/cache";

export interface UpdateProfileInput {
  name: string;
  username: string;
  bio: string;
  location: string;
  website: string;
  switchPreference: string;
  layoutPreference: string;
  keyboardPreferences: string[];
}

export default async function updateUserProfile(input: UpdateProfileInput) {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("User not authenticated");
  }

  const userId = session.user.id;
  const name = (input.name || "").trim();
  const username = (input.username || "").trim();
  const bio = (input.bio || "").trim();
  const location = (input.location || "").trim();
  const website = (input.website || "").trim();
  const switchPreference = (input.switchPreference || "").trim();
  const layoutPreference = (input.layoutPreference || "").trim();
  const keyboardPreferences = (input.keyboardPreferences || [])
    .map((p) => p.trim())
    .filter(Boolean);

  if (!name) {
    throw new Error("Display name is required");
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    await client.query(
      `UPDATE users
       SET name = $1, username = $2
       WHERE id = $3`,
      [name, username || null, userId]
    );

    await client.query(
      `INSERT INTO user_details (
         user_id, bio, location, website, switch_preference, layout_preference, keyboard_preferences
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (user_id) DO UPDATE SET
         bio = EXCLUDED.bio,
         location = EXCLUDED.location,
         website = EXCLUDED.website,
         switch_preference = EXCLUDED.switch_preference,
         layout_preference = EXCLUDED.layout_preference,
         keyboard_preferences = EXCLUDED.keyboard_preferences`,
      [
        userId,
        bio,
        location,
        website,
        switchPreference,
        layoutPreference,
        keyboardPreferences,
      ]
    );

    await client.query("COMMIT");
    revalidatePath(`/profile/${userId}`);
    revalidatePath("/");

    return {
      success: true,
      profile: {
        name,
        username,
        bio,
        location,
        website,
        switchPreference,
        layoutPreference,
        keyboardPreferences,
      },
    };
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Error updating user profile:", error);
    throw error;
  } finally {
    client.release();
  }
}
