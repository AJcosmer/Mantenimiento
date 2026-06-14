import { pgTable, integer, varchar, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const empleadosTable = pgTable("empleado", {
  id_emple: serial("id_emple").primaryKey(),
  nombre_emple: varchar("nombre_emple", { length: 50 }).notNull(),
  telefono_emple: varchar("telefono_emple", { length: 10 }),
  id_cand: integer("id_cand").notNull(),
  id_cargo: integer("id_cargo").notNull(),
});

export const insertEmpleadoSchema = createInsertSchema(empleadosTable).omit({ id_emple: true });
export type InsertEmpleado = z.infer<typeof insertEmpleadoSchema>;
export type Empleado = typeof empleadosTable.$inferSelect;
