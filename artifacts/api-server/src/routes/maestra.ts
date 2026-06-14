import { Router, Request, Response } from "express";
import { db } from "@workspace/db";
import { maestraTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { ListMaestraQueryParams, CreateMaestraBody, UpdateMaestraBody, UpdateMaestraParams, GetMaestraParams, DeleteMaestraParams } from "@workspace/api-zod";

const router = Router();

router.get("/maestra", async (req: Request, res: Response) => {
  const parsed = ListMaestraQueryParams.safeParse(req.query);
  const tipo_maes = parsed.success ? parsed.data.tipo_maes : undefined;

  let query = db.select().from(maestraTable);
  const rows = tipo_maes
    ? await db.select().from(maestraTable).where(eq(maestraTable.tipo_maes, tipo_maes))
    : await db.select().from(maestraTable);

  res.json(rows);
});

router.post("/maestra", async (req: Request, res: Response) => {
  const parsed = CreateMaestraBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }
  const [row] = await db.insert(maestraTable).values(parsed.data).returning();
  res.status(201).json(row);
});

router.get("/maestra/:id", async (req: Request, res: Response) => {
  const parsed = GetMaestraParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const [row] = await db.select().from(maestraTable).where(eq(maestraTable.id_maes, parsed.data.id));
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.put("/maestra/:id", async (req: Request, res: Response) => {
  const paramParsed = UpdateMaestraParams.safeParse({ id: Number(req.params.id) });
  if (!paramParsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const bodyParsed = UpdateMaestraBody.safeParse(req.body);
  if (!bodyParsed.success) { res.status(400).json({ error: "Invalid input", details: bodyParsed.error.issues }); return; }
  const [row] = await db.update(maestraTable).set(bodyParsed.data).where(eq(maestraTable.id_maes, paramParsed.data.id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.delete("/maestra/:id", async (req: Request, res: Response) => {
  const parsed = DeleteMaestraParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(maestraTable).where(eq(maestraTable.id_maes, parsed.data.id));
  res.status(204).send();
});

export default router;
