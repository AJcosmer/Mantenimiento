import { Router, Request, Response } from "express";
import { db } from "@workspace/db";
import { mantenimientosTable, historialMantenimientoTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import {
  ListMantenimientosQueryParams,
  CreateMantenimientoBody,
  UpdateMantenimientoBody,
  UpdateMantenimientoParams,
  GetMantenimientoParams,
  DeleteMantenimientoParams,
  GetMantenimientoHistorialParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/mantenimientos", async (req: Request, res: Response) => {
  const parsed = ListMantenimientosQueryParams.safeParse(req.query);
  const filters = parsed.success ? parsed.data : {};

  let whereClauses = ["1=1"];
  const params: unknown[] = [];

  if (filters.id_habi) {
    params.push(filters.id_habi);
    whereClauses.push(`m.id_habi = $${params.length}`);
  }
  if (filters.id_emple) {
    params.push(filters.id_emple);
    whereClauses.push(`m.id_emple = $${params.length}`);
  }
  if (filters.id_estado_maes) {
    params.push(filters.id_estado_maes);
    whereClauses.push(`m.id_estado_maes = $${params.length}`);
  }

  const whereStr = whereClauses.join(" AND ");
  const result = await db.execute(
    sql.raw(
      `SELECT m.id_mant, m.fecha_mant, m.descripcion_mant, m.id_habi, m.id_emple, m.id_estado_maes,
              h.numero_habi, e.nombre_emple, ms.descripcion_maes AS estado_nombre
       FROM mantenimientos m
       LEFT JOIN habitaciones h ON m.id_habi = h.id_habi
       LEFT JOIN empleado e ON m.id_emple = e.id_emple
       LEFT JOIN maestra ms ON m.id_estado_maes = ms.id_maes
       WHERE ${whereStr}
       ORDER BY m.fecha_mant DESC`
    )
  );
  res.json(result.rows);
});

router.post("/mantenimientos", async (req: Request, res: Response) => {
  const parsed = CreateMantenimientoBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.issues });
    return;
  }
  const [row] = await db.insert(mantenimientosTable).values({
    ...parsed.data,
    fecha_mant: new Date(parsed.data.fecha_mant),
  }).returning();
  res.status(201).json(row);
});

router.get("/mantenimientos/:id", async (req: Request, res: Response) => {
  const parsed = GetMantenimientoParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }

  const result = await db.execute(
    sql`SELECT m.id_mant, m.fecha_mant, m.descripcion_mant, m.id_habi, m.id_emple, m.id_estado_maes,
               h.numero_habi, e.nombre_emple, ms.descripcion_maes AS estado_nombre
        FROM mantenimientos m
        LEFT JOIN habitaciones h ON m.id_habi = h.id_habi
        LEFT JOIN empleado e ON m.id_emple = e.id_emple
        LEFT JOIN maestra ms ON m.id_estado_maes = ms.id_maes
        WHERE m.id_mant = ${parsed.data.id}`
  );
  if (!result.rows[0]) { res.status(404).json({ error: "Not found" }); return; }
  res.json(result.rows[0]);
});

router.put("/mantenimientos/:id", async (req: Request, res: Response) => {
  const paramParsed = UpdateMantenimientoParams.safeParse({ id: Number(req.params.id) });
  if (!paramParsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  const bodyParsed = UpdateMantenimientoBody.safeParse(req.body);
  if (!bodyParsed.success) { res.status(400).json({ error: "Invalid input" }); return; }

  const updateData: Record<string, unknown> = { ...bodyParsed.data };
  if (updateData.fecha_mant) updateData.fecha_mant = new Date(updateData.fecha_mant as string);

  const [row] = await db.update(mantenimientosTable).set(updateData).where(eq(mantenimientosTable.id_mant, paramParsed.data.id)).returning();
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.delete("/mantenimientos/:id", async (req: Request, res: Response) => {
  const parsed = DeleteMantenimientoParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }
  await db.delete(mantenimientosTable).where(eq(mantenimientosTable.id_mant, parsed.data.id));
  res.status(204).send();
});

router.get("/mantenimientos/:id/historial", async (req: Request, res: Response) => {
  const parsed = GetMantenimientoHistorialParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) { res.status(400).json({ error: "Invalid id" }); return; }

  const result = await db.execute(
    sql`SELECT hm.id_hima, hm.fecha_hima, hm.observacion_hima, hm.id_mant, hm.id_emple, hm.id_estado_mant,
               e.nombre_emple, ms.descripcion_maes AS estado_nombre
        FROM historial_mantenimiento hm
        LEFT JOIN empleado e ON hm.id_emple = e.id_emple
        LEFT JOIN maestra ms ON hm.id_estado_mant = ms.id_maes
        WHERE hm.id_mant = ${parsed.data.id}
        ORDER BY hm.fecha_hima DESC`
  );
  res.json(result.rows);
});

export default router;
