import { pgTable, integer, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const habitacionesTable = pgTable("habitaciones", {
  id_habi: serial("id_habi").primaryKey(),
  numero_habi: integer("numero_habi").notNull(),
  id_tiha: integer("id_tiha").notNull(),
});

export const insertHabitacionSchema = createInsertSchema(habitacionesTable).omit({ id_habi: true });
export type InsertHabitacion = z.infer<typeof insertHabitacionSchema>;
export type Habitacion = typeof habitacionesTable.$inferSelect;
