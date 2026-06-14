import { Router, Request, Response } from "express";
import { db } from "@workspace/db";
import { sql } from "drizzle-orm";
import PDFDocument from "pdfkit";

const router = Router();

function buildPDFHeader(doc: InstanceType<typeof PDFDocument>, titulo: string) {
  doc.rect(0, 0, doc.page.width, 70).fill("#1e3a5f");
  doc.fillColor("#ffffff").fontSize(22).font("Helvetica-Bold").text("SISTEMA DE MANTENIMIENTO HOTELERO", 40, 18);
  doc.fontSize(12).font("Helvetica").text(titulo, 40, 44);
  doc.fillColor("#000000").moveDown(3);
  const fecha = new Date().toLocaleDateString("es-ES", { year: "numeric", month: "long", day: "numeric" });
  doc.fontSize(10).fillColor("#555555").text(`Generado: ${fecha}`, 40, 78).fillColor("#000000");
  doc.moveDown(1);
}

function tableHeader(doc: InstanceType<typeof PDFDocument>, cols: string[], x: number, y: number, colWidths: number[]) {
  doc.rect(x, y, colWidths.reduce((a, b) => a + b, 0), 20).fill("#1e3a5f");
  doc.fillColor("#ffffff").fontSize(9).font("Helvetica-Bold");
  let cx = x + 5;
  cols.forEach((col, i) => {
    doc.text(col, cx, y + 6, { width: colWidths[i] - 10, ellipsis: true });
    cx += colWidths[i];
  });
  doc.fillColor("#000000").font("Helvetica");
}

function tableRow(doc: InstanceType<typeof PDFDocument>, values: string[], x: number, y: number, colWidths: number[], even: boolean) {
  if (even) doc.rect(x, y, colWidths.reduce((a, b) => a + b, 0), 18).fill("#f0f4f8");
  doc.fillColor("#111111").fontSize(8).font("Helvetica");
  let cx = x + 5;
  values.forEach((val, i) => {
    doc.text(val ?? "", cx, y + 5, { width: colWidths[i] - 10, ellipsis: true });
    cx += colWidths[i];
  });
}

router.get("/reportes/mantenimientos", async (req: Request, res: Response) => {
  const { desde, hasta, id_estado_maes, id_emple, id_habi } = req.query;

  let whereClauses = ["1=1"];
  const params: unknown[] = [];

  if (desde) { params.push(desde); whereClauses.push(`m.fecha_mant >= $${params.length}::date`); }
  if (hasta) { params.push(hasta); whereClauses.push(`m.fecha_mant <= ($${params.length}::date + interval '1 day')`); }
  if (id_estado_maes) { params.push(Number(id_estado_maes)); whereClauses.push(`m.id_estado_maes = $${params.length}`); }
  if (id_emple) { params.push(Number(id_emple)); whereClauses.push(`m.id_emple = $${params.length}`); }
  if (id_habi) { params.push(Number(id_habi)); whereClauses.push(`m.id_habi = $${params.length}`); }

  const whereStr = whereClauses.join(" AND ");
  const result = await db.execute(
    sql.raw(`SELECT m.id_mant, to_char(m.fecha_mant, 'DD/MM/YYYY HH24:MI') AS fecha, m.descripcion_mant,
              h.numero_habi::text, e.nombre_emple, ms.descripcion_maes AS estado
       FROM mantenimientos m
       LEFT JOIN habitaciones h ON m.id_habi = h.id_habi
       LEFT JOIN empleado e ON m.id_emple = e.id_emple
       LEFT JOIN maestra ms ON m.id_estado_maes = ms.id_maes
       WHERE ${whereStr}
       ORDER BY m.fecha_mant DESC`)
  );

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", "attachment; filename=reporte_mantenimientos.pdf");

  const doc = new PDFDocument({ margin: 40, size: "A4", layout: "landscape" });
  doc.pipe(res);

  buildPDFHeader(doc, "REPORTE DE MANTENIMIENTOS");

  const colWidths = [40, 110, 150, 70, 140, 110];
  const cols = ["ID", "Fecha", "Descripcion", "Habitacion", "Empleado", "Estado"];
  const startX = 40;
  let y = doc.y;

  tableHeader(doc, cols, startX, y, colWidths);
  y += 20;

  (result.rows as Record<string, unknown>[]).forEach((row, i) => {
    if (y > 520) {
      doc.addPage();
      y = 40;
      tableHeader(doc, cols, startX, y, colWidths);
      y += 20;
    }
    tableRow(doc, [
      String(row.id_mant ?? ""),
      String(row.fecha ?? ""),
      String(row.descripcion_mant ?? "—"),
      String(row.numero_habi ?? ""),
      String(row.nombre_emple ?? ""),
      String(row.estado ?? ""),
    ], startX, y, colWidths, i % 2 === 0);
    y += 18;
  });

  const rows = result.rows as Record<string, unknown>[];
  const pendientes = rows.filter(r => String(r.estado ?? "").toLowerCase().includes("pendiente")).length;
  const enProceso = rows.filter(r => String(r.estado ?? "").toLowerCase().includes("proceso")).length;
  const completados = rows.filter(r => String(r.estado ?? "").toLowerCase().includes("complet")).length;
  const cancelados = rows.filter(r => String(r.estado ?? "").toLowerCase().includes("cancel")).length;

  const summaryY = y + 16;
  doc.rect(startX, summaryY, 620, 1).fill("#cccccc");
  doc.fontSize(9).font("Helvetica-Bold").fillColor("#333333").text("RESUMEN:", startX, summaryY + 8);
  doc.font("Helvetica").fillColor("#000000");
  doc.text(`Total: ${rows.length}`, startX + 70, summaryY + 8);
  doc.text(`Pendientes: ${pendientes}`, startX + 130, summaryY + 8);
  doc.text(`En Proceso: ${enProceso}`, startX + 230, summaryY + 8);
  doc.text(`Completados: ${completados}`, startX + 330, summaryY + 8);
  doc.text(`Cancelados: ${cancelados}`, startX + 440, summaryY + 8);
  doc.end();
});

router.get("/reportes/historial", async (req: Request, res: Response) => {
  const { desde, hasta, id_mant } = req.query;

  let whereClauses = ["1=1"];
  const params: unknown[] = [];
  if (desde) { params.push(desde); whereClauses.push(`hm.fecha_hima >= $${params.length}::date`); }
  if (hasta) { params.push(hasta); whereClauses.push(`hm.fecha_hima <= ($${params.length}::date + interval '1 day')`); }
  if (id_mant) { params.push(Number(id_mant)); whereClauses.push(`hm.id_mant = $${params.length}`); }

  const whereStr = whereClauses.join(" AND ");
  const result = await db.execute(
    sql.raw(`SELECT hm.id_hima, to_char(hm.fecha_hima, 'DD/MM/YYYY HH24:MI') AS fecha,
              hm.observacion_hima, hm.id_mant::text, e.nombre_emple, ms.descripcion_maes AS estado
       FROM historial_mantenimiento hm
       LEFT JOIN empleado e ON hm.id_emple = e.id_emple
       LEFT JOIN maestra ms ON hm.id_estado_mant = ms.id_maes
       WHERE ${whereStr}
       ORDER BY hm.fecha_hima DESC`)
  );

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", "attachment; filename=reporte_historial.pdf");

  const doc = new PDFDocument({ margin: 40, size: "A4", layout: "landscape" });
  doc.pipe(res);

  buildPDFHeader(doc, "REPORTE DE HISTORIAL DE MANTENIMIENTO");

  const colWidths = [40, 110, 180, 70, 140, 110];
  const cols = ["ID", "Fecha", "Observacion", "Mant. ID", "Empleado", "Estado"];
  const startX = 40;
  let y = doc.y;

  tableHeader(doc, cols, startX, y, colWidths);
  y += 20;

  (result.rows as Record<string, unknown>[]).forEach((row, i) => {
    if (y > 520) {
      doc.addPage();
      y = 40;
      tableHeader(doc, cols, startX, y, colWidths);
      y += 20;
    }
    tableRow(doc, [
      String(row.id_hima ?? ""),
      String(row.fecha ?? ""),
      String(row.observacion_hima ?? "—"),
      String(row.id_mant ?? ""),
      String(row.nombre_emple ?? ""),
      String(row.estado ?? ""),
    ], startX, y, colWidths, i % 2 === 0);
    y += 18;
  });

  const histRows = result.rows as Record<string, unknown>[];
  const hPendientes = histRows.filter(r => String(r.estado ?? "").toLowerCase().includes("pendiente")).length;
  const hEnProceso = histRows.filter(r => String(r.estado ?? "").toLowerCase().includes("proceso")).length;
  const hCompletados = histRows.filter(r => String(r.estado ?? "").toLowerCase().includes("complet")).length;
  const hCancelados = histRows.filter(r => String(r.estado ?? "").toLowerCase().includes("cancel")).length;

  const hSummaryY = y + 16;
  doc.rect(startX, hSummaryY, 620, 1).fill("#cccccc");
  doc.fontSize(9).font("Helvetica-Bold").fillColor("#333333").text("RESUMEN:", startX, hSummaryY + 8);
  doc.font("Helvetica").fillColor("#000000");
  doc.text(`Total: ${histRows.length}`, startX + 70, hSummaryY + 8);
  doc.text(`Pendientes: ${hPendientes}`, startX + 130, hSummaryY + 8);
  doc.text(`En Proceso: ${hEnProceso}`, startX + 230, hSummaryY + 8);
  doc.text(`Completados: ${hCompletados}`, startX + 330, hSummaryY + 8);
  doc.text(`Cancelados: ${hCancelados}`, startX + 440, hSummaryY + 8);
  doc.end();
});

router.get("/reportes/empleados", async (_req: Request, res: Response) => {
  const result = await db.execute(
    sql`SELECT e.nombre_emple, mc2.descripcion_maes AS cargo,
               COUNT(m.id_mant)::text AS total_mantenimientos,
               SUM(CASE WHEN ms.descripcion_maes ILIKE '%complet%' THEN 1 ELSE 0 END)::text AS completados,
               SUM(CASE WHEN ms.descripcion_maes ILIKE '%proces%' OR ms.descripcion_maes ILIKE '%progress%' THEN 1 ELSE 0 END)::text AS en_proceso,
               SUM(CASE WHEN ms.descripcion_maes ILIKE '%pendiente%' THEN 1 ELSE 0 END)::text AS pendientes
        FROM empleado e
        LEFT JOIN maestra mc2 ON e.id_cargo = mc2.id_maes
        LEFT JOIN mantenimientos m ON e.id_emple = m.id_emple
        LEFT JOIN maestra ms ON m.id_estado_maes = ms.id_maes
        GROUP BY e.id_emple, e.nombre_emple, mc2.descripcion_maes
        ORDER BY e.nombre_emple`
  );

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", "attachment; filename=reporte_empleados.pdf");

  const doc = new PDFDocument({ margin: 40, size: "A4", layout: "landscape" });
  doc.pipe(res);

  buildPDFHeader(doc, "REPORTE DE ESTADISTICAS POR EMPLEADO");

  const colWidths = [180, 150, 90, 85, 85, 85];
  const cols = ["Empleado", "Cargo", "Total Mant.", "Completados", "En Proceso", "Pendientes"];
  const startX = 40;
  let y = doc.y;

  tableHeader(doc, cols, startX, y, colWidths);
  y += 20;

  (result.rows as Record<string, unknown>[]).forEach((row, i) => {
    if (y > 520) {
      doc.addPage();
      y = 40;
      tableHeader(doc, cols, startX, y, colWidths);
      y += 20;
    }
    tableRow(doc, [
      String(row.nombre_emple ?? ""),
      String(row.cargo ?? "—"),
      String(row.total_mantenimientos ?? "0"),
      String(row.completados ?? "0"),
      String(row.en_proceso ?? "0"),
      String(row.pendientes ?? "0"),
    ], startX, y, colWidths, i % 2 === 0);
    y += 18;
  });

  doc.moveDown(2).fontSize(10).fillColor("#555555").text(`Total empleados: ${result.rows.length}`, startX, y + 10);
  doc.end();
});

export default router;
