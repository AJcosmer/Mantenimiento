import { pgTable, integer, varchar, serial, timestamp, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const mantenimientosTable = pgTable("mantenimientos", {
  id_mant: serial("id_mant").primaryKey(),
  fecha_mant: timestamp("fecha_mant", { withTimezone: true }).notNull(),
  descripcion_mant: varchar("descripcion_mant", { length: 50 }),
  id_habi: integer("id_habi").notNull(),
  id_emple: integer("id_emple").notNull(),
  id_estado_maes: integer("id_estado_maes").notNull(),
  duracion_horas: real("duracion_horas"),
});

export const insertMantenimientoSchema = createInsertSchema(mantenimientosTable).omit({ id_mant: true });
export type InsertMantenimiento = z.infer<typeof insertMantenimientoSchema>;
export type Mantenimiento = typeof mantenimientosTable.$inferSelect;
