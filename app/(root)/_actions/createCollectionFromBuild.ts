'use server';
import { auth } from "@/auth";
import { pool } from "@/lib/db";
import { revalidatePath } from "next/cache";

export interface GeneratedBuildInput {
  layout?: string;
  soundProfile?: string;
  switchType?: string;
  totalPrice?: string;
  description?: string;
  components: {
    case?: string;
    switches?: string;
    keycaps?: string;
    pcb?: string;
    stabilizers?: string;
  };
}

export default async function createCollectionFromBuild(
  build: GeneratedBuildInput
) {
  const session = await auth();
  if (!session?.user?.id) {
    throw new Error("Please log in to create a collection from a build.");
  }

  if (!build?.components) {
    throw new Error("Invalid build payload.");
  }

  const userId = session.user.id;
  const layout = build.layout || "Custom";
  const sound = build.soundProfile ? ` (${build.soundProfile})` : "";
  const collectionName = `AI ${layout} Build${sound}`.slice(0, 250);
  const collectionDescription =
    build.description ||
    `AI-generated ${layout} keyboard build${build.totalPrice ? ` — est. ${build.totalPrice}` : ""}.`;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const colRes = await client.query(
      `INSERT INTO collections ("userId", name, description, is_public)
       VALUES ($1, $2, $3, false)
       RETURNING id`,
      [userId, collectionName, collectionDescription]
    );
    const collectionId: string = colRes.rows[0].id;

    // Fetch default item_types map
    const defaultTypesRes = await client.query(
      `SELECT id, name FROM item_types WHERE is_default = true`
    );
    const typeIdByName = new Map<string, string>();
    for (const row of defaultTypesRes.rows) {
      typeIdByName.set(String(row.name).toLowerCase(), row.id);
    }

    // Ensure a "Keycaps" custom type exists for the user (since the 5 defaults don't include Keycaps)
    let keycapsTypeId = typeIdByName.get("keycaps");
    if (!keycapsTypeId) {
      const existingKeycaps = await client.query(
        `SELECT id FROM item_types WHERE "userId" = $1 AND LOWER(name) = 'keycaps' LIMIT 1`,
        [userId]
      );
      if (existingKeycaps.rows[0]?.id) {
        keycapsTypeId = existingKeycaps.rows[0].id;
      } else {
        const createdKeycaps = await client.query(
          `INSERT INTO item_types ("userId", name, description, is_default)
           VALUES ($1, 'Keycaps', 'Mechanical keyboard keycap sets', false)
           RETURNING id`,
          [userId]
        );
        keycapsTypeId = createdKeycaps.rows[0].id;
      }
    }

    const fallbackTypeId =
      typeIdByName.get("keyboard") || defaultTypesRes.rows[0]?.id;

    const componentsToInsert = [
      {
        name: build.components.case,
        typeId: typeIdByName.get("keyboard") || fallbackTypeId,
        description: `AI recommended case for ${layout} build`,
        quantity: 1,
        additionalData: { role: "Case", layout },
      },
      {
        name: build.components.switches,
        typeId: typeIdByName.get("switch") || fallbackTypeId,
        description: `AI recommended ${build.switchType || ""} switches`.trim(),
        quantity: 70,
        additionalData: {
          role: "Switches",
          switchType: build.switchType || "Custom",
        },
      },
      {
        name: build.components.pcb,
        typeId: typeIdByName.get("pcb") || fallbackTypeId,
        description: `AI recommended PCB for ${layout} build`,
        quantity: 1,
        additionalData: { role: "PCB", layout },
      },
      {
        name: build.components.stabilizers,
        typeId: typeIdByName.get("stabilizers") || fallbackTypeId,
        description: "AI recommended stabilizers",
        quantity: 1,
        additionalData: { role: "Stabilizers" },
      },
      {
        name: build.components.keycaps,
        typeId: keycapsTypeId || fallbackTypeId,
        description: `AI recommended keycaps${build.soundProfile ? ` for ${build.soundProfile} sound` : ""}`,
        quantity: 1,
        additionalData: {
          role: "Keycaps",
          soundProfile: build.soundProfile || "Balanced",
        },
      },
    ];

    for (const comp of componentsToInsert) {
      if (!comp.name || !comp.typeId) continue;
      await client.query(
        `INSERT INTO items ("collectionId", "typeId", name, description, quantity, additional_data)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          collectionId,
          comp.typeId,
          comp.name.slice(0, 250),
          comp.description,
          comp.quantity,
          JSON.stringify(comp.additionalData),
        ]
      );
    }

    await client.query("COMMIT");
    revalidatePath("/");
    revalidatePath(`/profile/${userId}`);
    return { collectionId };
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Error creating collection from AI build:", error);
    throw error;
  } finally {
    client.release();
  }
}
