import { Router, Request, Response } from "express";
import { db } from "@workspace/db";
import { alertasTable } from "@workspace/db/schema";
import { sql, eq } from "drizzle-orm";

const router = Router();

router.get("/alertas", async (req: Request, res: Response) => {
  const activa = req.query.activa !== undefined ? Number(req.query.activa) : 1;

  const result = await db.execute(
    sql`SELECT a.id_alerta, a.id_mant, a.tipo_alerta, a.mensaje,
               a.fecha_alerta, a.activa,
               h.numero_habi, e.nombre_emple,
               ms.descripcion_maes AS estado_nombre,
               m.duracion_horas
        FROM alertas_mantenimiento a
        JOIN mantenimientos m ON a.id_mant = m.id_mant
        JOIN habitaciones h ON m.id_habi = h.id_habi
        JOIN empleado e ON m.id_emple = e.id_emple
        JOIN maestra ms ON m.id_estado_maes = ms.id_maes
        WHERE a.activa = ${activa}
        ORDER BY a.fecha_alerta DESC`
  );
  res.json(result.rows);
});

router.delete("/alertas/:id", async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const rows = await db
    .update(alertasTable)
    .set({ activa: 0 })
    .where(eq(alertasTable.id_alerta, id))
    .returning();

  if (!rows.length) {
    res.status(404).json({ error: "Alerta no encontrada" });
    return;
  }
  res.json(rows[0]);
});

export default router;
