import { pgTable, integer, varchar, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const historialMantenimientoTable = pgTable("historial_mantenimiento", {
  id_hima: serial("id_hima").primaryKey(),
  fecha_hima: timestamp("fecha_hima", { withTimezone: true }).notNull(),
  observacion_hima: varchar("observacion_hima", { length: 255 }),
  id_mant: integer("id_mant").notNull(),
  id_emple: integer("id_emple").notNull(),
  id_estado_mant: integer("id_estado_mant").notNull(),
});

export const insertHistorialSchema = createInsertSchema(historialMantenimientoTable).omit({ id_hima: true });
export type InsertHistorial = z.infer<typeof insertHistorialSchema>;
export type HistorialMantenimiento = typeof historialMantenimientoTable.$inferSelect;
