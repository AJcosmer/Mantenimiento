import { pgTable, integer, varchar, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const maestraTable = pgTable("maestra", {
  id_maes: serial("id_maes").primaryKey(),
  tipo_maes: varchar("tipo_maes", { length: 50 }).notNull(),
  descripcion_maes: varchar("descripcion_maes", { length: 255 }).notNull(),
  id_depen_maes: integer("id_depen_maes"),
});

export const insertMaestraSchema = createInsertSchema(maestraTable).omit({ id_maes: true });
export type InsertMaestra = z.infer<typeof insertMaestraSchema>;
export type Maestra = typeof maestraTable.$inferSelect;
