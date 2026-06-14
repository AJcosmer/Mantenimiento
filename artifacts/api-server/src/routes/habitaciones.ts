import { Router, Request, Response } from "express";
import { db, pool } from "@workspace/db";
import { habitacionesTable, maestraTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateHabitacionBody,
  UpdateHabitacionBody,
  UpdateHabitacionParams,
  GetHabitacionParams,
  DeleteHabitacionParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/habitaciones", async (_req: Request, res: Response) => {
  const rows = await db
    .select({
      id_habi: habitacionesTable.id_habi,
      numero_habi: habitacionesTable.numero_habi,
      id_tiha: habitacionesTable.id_tiha,
      tipo_nombre: maestraTable.descripcion_maes,
    })
    .from(habitacionesTable)
    .leftJoin(maestraTable, eq(habitacionesTable.id_tiha, maestraTable.id_maes))
    .orderBy(habitacionesTable.numero_habi);
  res.json(rows);
});

router.post("/habitaciones", async (req: Request, res: Response) => {
  const parsed = CreateHabitacionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }
  const [row] = await db.insert(habitacionesTable).values(parsed.data).returning();
  res.status(201).json(row);
});

router.get("/habitaciones/:id", async (req: Request, res: Response) => {
  const parsed = GetHabitacionParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const [row] = await db
    .select({
      id_habi: habitacionesTable.id_habi,
      numero_habi: habitacionesTable.numero_habi,
      id_tiha: habitacionesTable.id_tiha,
      tipo_nombre: maestraTable.descripcion_maes,
    })
    .from(habitacionesTable)
    .leftJoin(maestraTable, eq(habitacionesTable.id_tiha, maestraTable.id_maes))
    .where(eq(habitacionesTable.id_habi, parsed.data.id));
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.put("/habitaciones/:id", async (req: Request, res: Response) => {
  const paramParsed = UpdateHabitacionParams.safeParse({ id: Number(req.params.id) });
  if (!paramParsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const bodyParsed = UpdateHabitacionBody.safeParse(req.body);
  if (!bodyParsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
  const [row] = await db.update(habitacionesTable).set(bodyParsed.data).where(eq(habitacionesTable.id_habi, paramParsed.data.id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.delete("/habitaciones/:id", async (req: Request, res: Response) => {
  const parsed = DeleteHabitacionParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(habitacionesTable).where(eq(habitacionesTable.id_habi, parsed.data.id));
  res.status(204).send();
});

export default router;
