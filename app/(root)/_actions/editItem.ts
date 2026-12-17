"use server";

import { auth } from "@/auth";
import { pool } from "@/lib/db";
import getItemTypeId from "./getItemTypeId";

import { Item } from "@/types/item";

export async function editItem(item: Item, itemId: string, isDefault: boolean) {
  const session = await auth();

  if (!session || !session.user || !session.user.id) {
    console.error("User not authenticated");
    return;
  }

  const itemTypeId = await getItemTypeId(item.itemType, isDefault);
  if (!itemTypeId?.id) {
    throw new Error(`Item type "${item.itemType}" not found`);
  }

  try {
    const { rows } = await pool.query(
      `UPDATE items SET name = $1, "typeId" = $2, description = $3, quantity = $4, image = $5 WHERE id = $6 RETURNING *`,
      [
        item.itemName,
        itemTypeId.id,
        item.description,
        item.quantity,
        item.image,
        itemId,
      ]
    );

    return rows[0];
  } catch (error) {
    console.error("Error adding collection:", error);
    throw error;
  }
}
