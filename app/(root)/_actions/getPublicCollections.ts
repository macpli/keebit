'use server';
import { pool } from "@/lib/db";

export interface PublicCollectionItem {
  id: string;
  name: string;
  itemType: string;
  quantity: number;
}

export interface PublicCollectionFeedItem {
  id: string;
  userId: string;
  name: string;
  description: string;
  image: string | null;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
  authorName: string;
  authorUsername: string;
  authorImage: string | null;
  items: PublicCollectionItem[];
}

export default async function getPublicCollections(): Promise<PublicCollectionFeedItem[]> {
  try {
    const { rows } = await pool.query(
      `
      SELECT
        c.id,
        c."userId"::text AS "userId",
        c.name,
        COALESCE(c.description, '') AS description,
        c.image,
        c.is_public AS "isPublic",
        c."createdAt",
        c."updatedAt",
        COALESCE(u.name, 'Unknown') AS "authorName",
        COALESCE(u.username, u.name, 'user') AS "authorUsername",
        u.image AS "authorImage",
        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', i.id,
                'name', i.name,
                'itemType', it.name,
                'quantity', i.quantity
              )
              ORDER BY i."createdAt" DESC
            )
            FROM items i
            JOIN item_types it ON i."typeId" = it.id
            WHERE i."collectionId" = c.id
          ),
          '[]'::json
        ) AS items
      FROM collections c
      JOIN users u ON c."userId" = u.id
      WHERE c.is_public = true
      ORDER BY c."createdAt" DESC
      `
    );

    return rows;
  } catch (error) {
    console.error("Error getting public collections:", error);
    throw error;
  }
}
