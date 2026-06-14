import { Router, Request, Response } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";

const router = Router();

router.get("/dashboard/resumen", async (_req: Request, res: Response) => {
  const result = await db.execute(sql`SELECT * FROM vista_dashboard_resumen`);
  res.json(result.rows[0] ?? {
    total_mantenimientos: 0,
    total_habitaciones: 0,
    total_empleados: 0,
    mantenimientos_pendientes: 0,
    mantenimientos_en_proceso: 0,
    mantenimientos_completados: 0,
  });
});

router.get("/dashboard/mantenimientos-por-estado", async (_req: Request, res: Response) => {
  const result = await db.execute(sql`SELECT * FROM vista_mantenimientos_por_estado`);
  res.json(result.rows);
});

router.get("/dashboard/actividad-reciente", async (req: Request, res: Response) => {
  const limite = Number(req.query.limite) || 10;
  const result = await db.execute(
    sql`SELECT m.id_mant, m.fecha_mant, m.descripcion_mant,
               h.numero_habi, e.nombre_emple, ms.descripcion_maes AS estado_nombre
        FROM mantenimientos m
        LEFT JOIN habitaciones h ON m.id_habi = h.id_habi
        LEFT JOIN empleado e ON m.id_emple = e.id_emple
        LEFT JOIN maestra ms ON m.id_estado_maes = ms.id_maes
        ORDER BY m.fecha_mant DESC
        LIMIT ${limite}`
  );
  res.json(result.rows);
});

router.get("/dashboard/empleados-activos", async (_req: Request, res: Response) => {
  const result = await db.execute(sql`SELECT * FROM vista_estadisticas_empleados`);
  res.json(result.rows);
});

router.get("/dashboard/habitaciones-estado", async (_req: Request, res: Response) => {
  const result = await db.execute(sql`SELECT * FROM vista_habitaciones_estado`);
  res.json(result.rows);
});

export default router;
