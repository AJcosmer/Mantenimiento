import { Router, Request, Response } from "express";
import { db } from "@workspace/db";
import { historialMantenimientoTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import {
  ListHistorialQueryParams,
  CreateHistorialBody,
  UpdateHistorialBody,
  UpdateHistorialParams,
  GetHistorialParams,
  DeleteHistorialParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/historial", async (req: Request, res: Response) => {
  const parsed = ListHistorialQueryParams.safeParse(req.query);
  const filters = parsed.success ? parsed.data : {};

  let whereClauses = ["1=1"];
  const sqlParams: number[] = [];

  if (filters.id_mant) {
    sqlParams.push(filters.id_mant);
    whereClauses.push(`hm.id_mant = $${sqlParams.length}`);
  }
  if (filters.id_emple) {
    sqlParams.push(filters.id_emple);
    whereClauses.push(`hm.id_emple = $${sqlParams.length}`);
  }

  const whereStr = whereClauses.join(" AND ");
  const result = await db.execute(
    sql.raw(
      `SELECT hm.id_hima, hm.fecha_hima, hm.observacion_hima, hm.id_mant, hm.id_emple, hm.id_estado_mant,
              e.nombre_emple, ms.descripcion_maes AS estado_nombre
       FROM historial_mantenimiento hm
       LEFT JOIN empleado e ON hm.id_emple = e.id_emple
       LEFT JOIN maestra ms ON hm.id_estado_mant = ms.id_maes
       WHERE ${whereStr}
       ORDER BY hm.fecha_hima DESC`
    )
  );
  res.json(result.rows);
});

router.post("/historial", async (req: Request, res: Response) => {
  const parsed = CreateHistorialBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }
  const [row] = await db.insert(historialMantenimientoTable).values({
    ...parsed.data,
    fecha_hima: new Date(parsed.data.fecha_hima),
  }).returning();
  res.status(201).json(row);
});

router.get("/historial/:id", async (req: Request, res: Response) => {
  const parsed = GetHistorialParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }

  const result = await db.execute(
    sql`SELECT hm.id_hima, hm.fecha_hima, hm.observacion_hima, hm.id_mant, hm.id_emple, hm.id_estado_mant,
               e.nombre_emple, ms.descripcion_maes AS estado_nombre
        FROM historial_mantenimiento hm
        LEFT JOIN empleado e ON hm.id_emple = e.id_emple
        LEFT JOIN maestra ms ON hm.id_estado_mant = ms.id_maes
        WHERE hm.id_hima = ${parsed.data.id}`
  );
  if (!result.rows[0]) { res.status(404).json({ error: "Not found" }); return; }
  res.json(result.rows[0]);
});

router.put("/historial/:id", async (req: Request, res: Response) => {
  const paramParsed = UpdateHistorialParams.safeParse({ id: Number(req.params.id) });
  if (!paramParsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const bodyParsed = UpdateHistorialBody.safeParse(req.body);
  if (!bodyParsed.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const updateData: Record<string, unknown> = { ...bodyParsed.data };
  if (updateData.fecha_hima) updateData.fecha_hima = new Date(updateData.fecha_hima as string);

  const [row] = await db.update(historialMantenimientoTable).set(updateData).where(eq(historialMantenimientoTable.id_hima, paramParsed.data.id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.delete("/historial/:id", async (req: Request, res: Response) => {
  const parsed = DeleteHistorialParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(historialMantenimientoTable).where(eq(historialMantenimientoTable.id_hima, parsed.data.id));
  res.status(204).send();
});

export default router;
