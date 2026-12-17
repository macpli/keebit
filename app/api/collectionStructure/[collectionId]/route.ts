import { NextRequest, NextResponse } from "next/server";
import { pool } from "@/lib/db";
import { auth } from "@/auth";

export async function GET(
  _req: NextRequest,
  {
    params,
  }: {
    params: Promise<{ collectionId: string }>;
  }
) {
  const collectionId = (await params).collectionId;

  if (!collectionId) {
    return NextResponse.json(
      { error: "Collection ID is required" },
      { status: 400 }
    );
  }

  try {
    const session = await auth();

    const { rows } = await pool.query(
      `
      SELECT json_build_object(
        'collectionId', c."id",
        'userId', c."userId"::text,
        'isPublic', c."is_public",
        'name', c."name",
        'description', c."description",
        'containers', COALESCE((
          SELECT json_agg(
            json_build_object(
              'containerId', co."id",
              'name', co."name",
              'items', COALESCE((
                SELECT json_agg(
                  json_build_object(
                    'itemId', i."id",
                    'itemName', i."name",
                    'description', i."description",
                    'quantity', i."quantity",
                    'attributes', i."attributes",
                    'itemType', it."name",
                    'image', i."image",
                    'additionalData', i."additional_data"
                  )
                )
                FROM "items" i
                JOIN "item_types" it ON i."typeId" = it."id"
                WHERE i."containerId" = co."id"
              ), '[]'::json)
            )
          )
          FROM "containers" co
          WHERE co."collectionId" = c."id"
        ), '[]'::json),
        'itemsWithoutContainers', COALESCE((
          SELECT json_agg(
            json_build_object(
              'itemId', i."id",
              'itemName', i."name",
              'description', i."description",
              'quantity', i."quantity",
              'attributes', i."attributes",
              'itemType', it."name",
              'image', i."image",
              'additionalData', i."additional_data"
            )
          )
          FROM "items" i
          JOIN "item_types" it ON i."typeId" = it."id"
          WHERE i."containerId" IS NULL AND i."collectionId" = c."id"
        ), '[]'::json)
      ) AS "collectionData"
      FROM "collections" c
      WHERE c."id" = $1;`,
      [collectionId]
    );

    const collection = rows[0]?.collectionData;

    if (!collection) {
      return NextResponse.json(
        { error: "Collection not found" },
        { status: 404 }
      );
    }

    const isOwner =
      Boolean(session?.user?.id) &&
      String(session?.user?.id) === String(collection.userId);

    if (!collection.isPublic && !isOwner) {
      return NextResponse.json(
        { error: "Forbidden: this collection is private" },
        { status: 403 }
      );
    }

    return NextResponse.json({ collection });
  } catch (error) {
    console.error("Database query failed", error);
    return NextResponse.json(
      { error: "Failed to fetch collection data" },
      { status: 500 }
    );
  }
}
