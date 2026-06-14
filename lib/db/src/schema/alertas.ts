import { pgTable, integer, varchar, serial, timestamp, text } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const alertasTable = pgTable("alertas_mantenimiento", {
  id_alerta: serial("id_alerta").primaryKey(),
  id_mant: integer("id_mant").notNull(),
  tipo_alerta: varchar("tipo_alerta", { length: 20 }).notNull().default("warning"),
  mensaje: text("mensaje").notNull(),
  fecha_alerta: timestamp("fecha_alerta", { withTimezone: true }).notNull().defaultNow(),
  activa: integer("activa").notNull().default(1),
});

export const insertAlertaSchema = createInsertSchema(alertasTable).omit({ id_alerta: true, fecha_alerta: true });
export type InsertAlerta = z.infer<typeof insertAlertaSchema>;
export type Alerta = typeof alertasTable.$inferSelect;
