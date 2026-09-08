import {
  date,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const fuelTypesTable = pgTable("fuel_types", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  unit: text("unit").notNull().default("DZD/L"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const tanksTable = pgTable("tanks", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  fuelType: text("fuel_type").notNull(),
  capacity: numeric("capacity", { precision: 10, scale: 2 }).notNull(),
  currentLevel: numeric("current_level", { precision: 10, scale: 2 }).notNull(),
  alertThreshold: numeric("alert_threshold", { precision: 10, scale: 2 }).notNull(),
});

export const staffTable = pgTable("staff", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  role: text("role").notNull().default("Pompiste"),
  status: text("status").notNull().default("active"),
});

export const shiftsTable = pgTable("shifts", {
  id: serial("id").primaryKey(),
  staffName: text("staff_name").notNull(),
  pumpName: text("pump_name").notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  status: text("status").notNull().default("open"),
  salesTotal: numeric("sales_total", { precision: 12, scale: 2 }).notNull().default("0"),
  litersTotal: numeric("liters_total", { precision: 12, scale: 2 }).notNull().default("0"),
});

export const salesTable = pgTable("sales", {
  id: serial("id").primaryKey(),
  pumpName: text("pump_name").notNull(),
  staffName: text("staff_name").notNull(),
  fuelType: text("fuel_type").notNull(),
  liters: numeric("liters", { precision: 12, scale: 2 }).notNull(),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  soldAt: timestamp("sold_at", { withTimezone: true }).notNull().defaultNow(),
});

export const replenishmentsTable = pgTable("replenishments", {
  id: serial("id").primaryKey(),
  tankName: text("tank_name").notNull(),
  quantity: numeric("quantity", { precision: 12, scale: 2 }).notNull(),
  supplier: text("supplier").notNull(),
  date: timestamp("date", { withTimezone: true }).notNull().defaultNow(),
});

export const reconciliationsTable = pgTable("reconciliations", {
  id: serial("id").primaryKey(),
  date: date("date", { mode: "string" }).notNull(),
  calculatedTotal: numeric("calculated_total", { precision: 12, scale: 2 }).notNull(),
  countedAmount: numeric("counted_amount", { precision: 12, scale: 2 }).notNull(),
  difference: numeric("difference", { precision: 12, scale: 2 }).notNull(),
  status: text("status").notNull(),
});

export const activityTable = pgTable("activity", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  time: timestamp("time", { withTimezone: true }).notNull().defaultNow(),
});

export const insertFuelTypeSchema = createInsertSchema(fuelTypesTable).omit({ id: true, updatedAt: true });
export const insertTankSchema = createInsertSchema(tanksTable).omit({ id: true });
export const insertStaffSchema = createInsertSchema(staffTable).omit({ id: true });
export const insertShiftSchema = createInsertSchema(shiftsTable).omit({ id: true, startedAt: true, endedAt: true });
export const insertSaleSchema = createInsertSchema(salesTable).omit({ id: true, soldAt: true });
export const insertReplenishmentSchema = createInsertSchema(replenishmentsTable).omit({ id: true, date: true });
export const insertReconciliationSchema = createInsertSchema(reconciliationsTable).omit({ id: true });
export const insertActivitySchema = createInsertSchema(activityTable).omit({ id: true, time: true });

export type FuelType = typeof fuelTypesTable.$inferSelect;
export type Tank = typeof tanksTable.$inferSelect;
export type Staff = typeof staffTable.$inferSelect;
export type Shift = typeof shiftsTable.$inferSelect;
export type Sale = typeof salesTable.$inferSelect;
export type Replenishment = typeof replenishmentsTable.$inferSelect;
export type Reconciliation = typeof reconciliationsTable.$inferSelect;
export type Activity = typeof activityTable.$inferSelect;
export type StationNumber = z.ZodNumber;