import { Router, Request, Response } from "express";
import { db } from "@workspace/db";
import { empleadosTable, maestraTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import {
  CreateEmpleadoBody,
  UpdateEmpleadoBody,
  UpdateEmpleadoParams,
  GetEmpleadoParams,
  DeleteEmpleadoParams,
} from "@workspace/api-zod";

const router = Router();

const cand = db.$with("cand").as(db.select().from(maestraTable));
const cargo = db.$with("cargo_t").as(db.select().from(maestraTable));

router.get("/empleados", async (_req: Request, res: Response) => {
  const candAlias = maestraTable;
  const rows = await db.execute(
    sql`SELECT e.id_emple, e.nombre_emple, e.telefono_emple, e.id_cand, e.id_cargo,
               mc.descripcion_maes AS candidato_nombre,
               mc2.descripcion_maes AS cargo_nombre
        FROM empleado e
        LEFT JOIN maestra mc ON e.id_cand = mc.id_maes
        LEFT JOIN maestra mc2 ON e.id_cargo = mc2.id_maes
        ORDER BY e.nombre_emple`
  );
  res.json(rows.rows);
});

router.post("/empleados", async (req: Request, res: Response) => {
  const parsed = CreateEmpleadoBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }
  const [row] = await db.insert(empleadosTable).values(parsed.data).returning();
  res.status(201).json(row);
});

router.get("/empleados/:id", async (req: Request, res: Response) => {
  const parsed = GetEmpleadoParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const result = await db.execute(
    sql`SELECT e.id_emple, e.nombre_emple, e.telefono_emple, e.id_cand, e.id_cargo,
               mc.descripcion_maes AS candidato_nombre,
               mc2.descripcion_maes AS cargo_nombre
        FROM empleado e
        LEFT JOIN maestra mc ON e.id_cand = mc.id_maes
        LEFT JOIN maestra mc2 ON e.id_cargo = mc2.id_maes
        WHERE e.id_emple = ${parsed.data.id}`
  );
  if (!result.rows[0]) { res.status(404).json({ error: "Not found" }); return; }
  res.json(result.rows[0]);
});

router.put("/empleados/:id", async (req: Request, res: Response) => {
  const paramParsed = UpdateEmpleadoParams.safeParse({ id: Number(req.params.id) });
  if (!paramParsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const bodyParsed = UpdateEmpleadoBody.safeParse(req.body);
  if (!bodyParsed.success) { res.status(400).json({ error: "Invalid input" }); return; }
  const [row] = await db.update(empleadosTable).set(bodyParsed.data).where(eq(empleadosTable.id_emple, paramParsed.data.id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.delete("/empleados/:id", async (req: Request, res: Response) => {
  const parsed = DeleteEmpleadoParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(empleadosTable).where(eq(empleadosTable.id_emple, parsed.data.id));
  res.status(204).send();
});

export default router;
