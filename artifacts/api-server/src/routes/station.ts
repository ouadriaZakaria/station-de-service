import { Router, type IRouter, type RequestHandler } from "express";
import { desc, eq, sql } from "drizzle-orm";
import { getAuth } from "@clerk/express";
import {
  activityTable,
  db,
  fuelTypesTable,
  reconciliationsTable,
  replenishmentsTable,
  salesTable,
  shiftsTable,
  staffTable,
  tanksTable,
} from "@workspace/db";
import {
  CreateReconciliationBody,
  CreateReplenishmentBody,
  CreateSaleBody,
  CreateShiftBody,
  GetSalesQueryParams,
  UpdateFuelPriceBody,
} from "@workspace/api-zod";

const router: IRouter = Router();
let seeded = false;

const requireAuth: RequestHandler = (req, res, next) => {
  const auth = getAuth(req);
  if (!auth.userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
};

router.use(requireAuth);

const asNumber = (value: string | number | null | undefined) => Number(value ?? 0);
const iso = (value: Date | string | null | undefined) =>
  value ? new Date(value).toISOString() : null;

async function seedIfNeeded() {
  if (seeded) return;
  const existing = await db.select({ id: fuelTypesTable.id }).from(fuelTypesTable).limit(1);
  if (existing.length === 0) {
    await db.insert(fuelTypesTable).values([
      { name: "Essence", price: "45.97", unit: "DZD/L" },
      { name: "Gasoil", price: "29.01", unit: "DZD/L" },
      { name: "GPL", price: "9.00", unit: "DZD/L" },
    ]);
    await db.insert(tanksTable).values([
      { name: "Cuve 01", fuelType: "Gasoil", capacity: "40000", currentLevel: "28600", alertThreshold: "10000" },
      { name: "Cuve 02", fuelType: "Essence", capacity: "30000", currentLevel: "8200", alertThreshold: "9000" },
      { name: "Cuve 03", fuelType: "GPL", capacity: "12000", currentLevel: "7200", alertThreshold: "3000" },
    ]);
    await db.insert(staffTable).values([
      { name: "Yacine Benali", phone: "0550 12 45 78", role: "Pompiste", status: "active" },
      { name: "Nadia Kaci", phone: "0661 88 32 10", role: "Pompiste", status: "active" },
      { name: "Karim Saïdi", phone: "0770 42 10 19", role: "Pompiste", status: "off" },
    ]);
    await db.insert(shiftsTable).values([
      { staffName: "Yacine Benali", pumpName: "Piste A · Pompe 02", status: "open", salesTotal: "18460", litersTotal: "527" },
      { staffName: "Nadia Kaci", pumpName: "Piste B · Pompe 04", status: "open", salesTotal: "12780", litersTotal: "365" },
    ]);
    await db.insert(salesTable).values([
      { pumpName: "Pompe 02", staffName: "Yacine Benali", fuelType: "Gasoil", liters: "42", amount: "1218.42" },
      { pumpName: "Pompe 04", staffName: "Nadia Kaci", fuelType: "Essence", liters: "38", amount: "1746.86" },
      { pumpName: "Pompe 01", staffName: "Yacine Benali", fuelType: "Gasoil", liters: "55", amount: "1595.55" },
      { pumpName: "Pompe 03", staffName: "Nadia Kaci", fuelType: "Essence", liters: "29", amount: "1332.13" },
      { pumpName: "Pompe 02", staffName: "Yacine Benali", fuelType: "Gasoil", liters: "64", amount: "1856.64" },
    ]);
    await db.insert(reconciliationsTable).values([
      { date: "2026-09-07", calculatedTotal: "84250", countedAmount: "84250", difference: "0", status: "balanced" },
      { date: "2026-09-06", calculatedTotal: "78120", countedAmount: "77920", difference: "-200", status: "discrepancy" },
    ]);
    await db.insert(replenishmentsTable).values([
      { tankName: "Cuve 01", quantity: "18000", supplier: "Naftal · Centre" },
    ]);
    await db.insert(activityTable).values([
      { type: "sale", title: "Vente enregistrée", description: "Pompe 02 · 42 L de Gasoil", time: new Date(Date.now() - 1000 * 60 * 8) },
      { type: "shift", title: "Shift ouvert", description: "Yacine Benali · Piste A", time: new Date(Date.now() - 1000 * 60 * 32) },
      { type: "replenishment", title: "Réapprovisionnement", description: "18 000 L · Cuve 01", time: new Date(Date.now() - 1000 * 60 * 65) },
      { type: "cash", title: "Caisse clôturée", description: "Journée du 07 septembre", time: new Date(Date.now() - 1000 * 60 * 120) },
    ]);
  }
  seeded = true;
}

function serializeTank(tank: typeof tanksTable.$inferSelect) {
  const currentLevel = asNumber(tank.currentLevel);
  const capacity = asNumber(tank.capacity);
  const levelPercent = Math.round((currentLevel / capacity) * 100);
  const threshold = asNumber(tank.alertThreshold);
  return {
    id: tank.id,
    name: tank.name,
    fuelType: tank.fuelType,
    capacity,
    currentLevel,
    alertThreshold: threshold,
    levelPercent,
    status: currentLevel <= threshold * 0.75 ? "critical" : currentLevel <= threshold ? "warning" : "healthy",
  };
}

router.get("/dashboard", async (_req, res) => {
  await seedIfNeeded();
  const [sales, tanks, shifts] = await Promise.all([
    db.select().from(salesTable).orderBy(desc(salesTable.soldAt)).limit(50),
    db.select().from(tanksTable),
    db.select().from(shiftsTable).where(eq(shiftsTable.status, "open")),
  ]);
  const todaySales = sales.reduce((sum, sale) => sum + asNumber(sale.amount), 0);
  const todayLiters = sales.reduce((sum, sale) => sum + asNumber(sale.liters), 0);
  const alerts = tanks
    .map(serializeTank)
    .filter((tank) => tank.status !== "healthy")
    .map((tank) => ({
      id: tank.id,
      title: tank.status === "critical" ? "Niveau critique" : "Réapprovisionnement conseillé",
      description: `${tank.name} · ${tank.currentLevel.toLocaleString("fr-FR")} L restants`,
      severity: tank.status,
      createdAt: new Date().toISOString(),
    }));
  const salesTrend = ["06:00", "09:00", "12:00", "15:00", "18:00", "21:00"].map((label, index) => ({
    label,
    amount: Math.round(todaySales * [0.08, 0.16, 0.22, 0.18, 0.24, 0.12][index]),
    liters: Math.round(todayLiters * [0.08, 0.16, 0.22, 0.18, 0.24, 0.12][index]),
  }));
  res.json({
    todaySales,
    todayLiters,
    activeShift: shifts[0]
      ? {
          id: shifts[0].id,
          staffName: shifts[0].staffName,
          pumpName: shifts[0].pumpName,
          startedAt: iso(shifts[0].startedAt),
          endedAt: iso(shifts[0].endedAt),
          status: shifts[0].status,
          salesTotal: asNumber(shifts[0].salesTotal),
          litersTotal: asNumber(shifts[0].litersTotal),
        }
      : null,
    alerts,
    tankSummary: tanks.map(serializeTank),
    salesTrend,
  });
});

router.get("/tanks", async (_req, res) => {
  await seedIfNeeded();
  res.json((await db.select().from(tanksTable)).map(serializeTank));
});

router.post("/tanks/:id/replenishments", async (req, res) => {
  await seedIfNeeded();
  const parsed = CreateReplenishmentBody.safeParse(req.body);
  const id = Number(req.params.id);
  if (!parsed.success || !Number.isInteger(id)) return res.status(400).json({ error: "Données invalides" });
  const tank = (await db.select().from(tanksTable).where(eq(tanksTable.id, id))).at(0);
  if (!tank) return res.status(404).json({ error: "Cuve introuvable" });
  const quantity = parsed.data.quantity;
  await db.update(tanksTable).set({ currentLevel: sql`${tanksTable.currentLevel} + ${quantity}` }).where(eq(tanksTable.id, id));
  const [created] = await db.insert(replenishmentsTable).values({
    tankName: tank.name,
    quantity: String(quantity),
    supplier: parsed.data.supplier,
  }).returning();
  await db.insert(activityTable).values({
    type: "replenishment",
    title: "Réapprovisionnement enregistré",
    description: `${quantity.toLocaleString("fr-FR")} L · ${tank.name}`,
  });
  res.status(201).json({ id: created.id, tankName: created.tankName, quantity: asNumber(created.quantity), supplier: created.supplier, date: iso(created.date) });
  return;
});

router.get("/sales", async (req, res) => {
  await seedIfNeeded();
  const parsed = GetSalesQueryParams.safeParse(req.query);
  const limit = parsed.success ? parsed.data.limit ?? 20 : 20;
  const sales = await db.select().from(salesTable).orderBy(desc(salesTable.soldAt)).limit(limit);
  res.json(sales.map((sale) => ({ id: sale.id, pumpName: sale.pumpName, staffName: sale.staffName, fuelType: sale.fuelType, liters: asNumber(sale.liters), amount: asNumber(sale.amount), soldAt: iso(sale.soldAt) })));
});

router.post("/sales", async (req, res) => {
  await seedIfNeeded();
  const parsed = CreateSaleBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Données invalides" });
  const fuel = (await db.select().from(fuelTypesTable).where(eq(fuelTypesTable.name, parsed.data.fuelType))).at(0);
  if (!fuel) return res.status(400).json({ error: "Type de carburant introuvable" });
  const amount = parsed.data.liters * asNumber(fuel.price);
  const [created] = await db.insert(salesTable).values({ ...parsed.data, liters: String(parsed.data.liters), amount: String(amount) }).returning();
  const tank = (await db.select().from(tanksTable).where(eq(tanksTable.fuelType, parsed.data.fuelType))).at(0);
  if (tank) await db.update(tanksTable).set({ currentLevel: sql`${tanksTable.currentLevel} - ${parsed.data.liters}` }).where(eq(tanksTable.id, tank.id));
  await db.insert(activityTable).values({ type: "sale", title: "Vente enregistrée", description: `${parsed.data.liters} L de ${parsed.data.fuelType} · ${amount.toLocaleString("fr-FR")} DA` });
  res.status(201).json({ id: created.id, pumpName: created.pumpName, staffName: created.staffName, fuelType: created.fuelType, liters: asNumber(created.liters), amount: asNumber(created.amount), soldAt: iso(created.soldAt) });
  return;
});

router.get("/fuel-types", async (_req, res) => {
  await seedIfNeeded();
  const fuels = await db.select().from(fuelTypesTable).orderBy(fuelTypesTable.id);
  res.json(fuels.map((fuel) => ({ id: fuel.id, name: fuel.name, price: asNumber(fuel.price), unit: fuel.unit, updatedAt: iso(fuel.updatedAt) })));
});

router.patch("/fuel-types/:id/price", async (req, res) => {
  await seedIfNeeded();
  const parsed = UpdateFuelPriceBody.safeParse(req.body);
  const id = Number(req.params.id);
  if (!parsed.success || !Number.isInteger(id)) return res.status(400).json({ error: "Données invalides" });
  const [fuel] = await db.update(fuelTypesTable).set({ price: String(parsed.data.price), updatedAt: new Date() }).where(eq(fuelTypesTable.id, id)).returning();
  if (!fuel) return res.status(404).json({ error: "Carburant introuvable" });
  await db.insert(activityTable).values({ type: "price", title: "Tarif mis à jour", description: `${fuel.name} · ${parsed.data.price.toLocaleString("fr-FR")} DA/L` });
  res.json({ id: fuel.id, name: fuel.name, price: asNumber(fuel.price), unit: fuel.unit, updatedAt: iso(fuel.updatedAt) });
  return;
});

router.get("/staff", async (_req, res) => {
  await seedIfNeeded();
  res.json(await db.select().from(staffTable));
});

router.get("/shifts", async (_req, res) => {
  await seedIfNeeded();
  const shifts = await db.select().from(shiftsTable).orderBy(desc(shiftsTable.startedAt));
  res.json(shifts.map((shift) => ({ id: shift.id, staffName: shift.staffName, pumpName: shift.pumpName, startedAt: iso(shift.startedAt), endedAt: iso(shift.endedAt), status: shift.status, salesTotal: asNumber(shift.salesTotal), litersTotal: asNumber(shift.litersTotal) })));
});

router.post("/shifts", async (req, res) => {
  await seedIfNeeded();
  const parsed = CreateShiftBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Données invalides" });
  const [created] = await db.insert(shiftsTable).values(parsed.data).returning();
  await db.insert(activityTable).values({ type: "shift", title: "Shift ouvert", description: `${created.staffName} · ${created.pumpName}` });
  res.status(201).json({ id: created.id, staffName: created.staffName, pumpName: created.pumpName, startedAt: iso(created.startedAt), endedAt: null, status: created.status, salesTotal: asNumber(created.salesTotal), litersTotal: asNumber(created.litersTotal) });
  return;
});

router.post("/shifts/:id/close", async (req, res) => {
  await seedIfNeeded();
  const id = Number(req.params.id);
  const [updated] = await db.update(shiftsTable).set({ status: "closed", endedAt: new Date() }).where(eq(shiftsTable.id, id)).returning();
  if (!updated) return res.status(404).json({ error: "Shift introuvable" });
  res.json({ id: updated.id, staffName: updated.staffName, pumpName: updated.pumpName, startedAt: iso(updated.startedAt), endedAt: iso(updated.endedAt), status: updated.status, salesTotal: asNumber(updated.salesTotal), litersTotal: asNumber(updated.litersTotal) });
  return;
});

router.get("/reconciliations", async (_req, res) => {
  await seedIfNeeded();
  const rows = await db.select().from(reconciliationsTable).orderBy(desc(reconciliationsTable.date));
  res.json(rows.map((row) => ({ id: row.id, date: row.date, calculatedTotal: asNumber(row.calculatedTotal), countedAmount: asNumber(row.countedAmount), difference: asNumber(row.difference), status: row.status })));
});

router.post("/reconciliations", async (req, res) => {
  await seedIfNeeded();
  const parsed = CreateReconciliationBody.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Données invalides" });
  const result = await db.select({ total: sql<string>`coalesce(sum(${salesTable.amount}), 0)` }).from(salesTable);
  const calculatedTotal = asNumber(result[0]?.total);
  const difference = parsed.data.countedAmount - calculatedTotal;
  const [created] = await db.insert(reconciliationsTable).values({ date: parsed.data.date, calculatedTotal: String(calculatedTotal), countedAmount: String(parsed.data.countedAmount), difference: String(difference), status: difference === 0 ? "balanced" : "discrepancy" }).returning();
  await db.insert(activityTable).values({ type: "cash", title: "Caisse clôturée", description: `${parsed.data.date} · écart ${difference.toLocaleString("fr-FR")} DA` });
  res.status(201).json({ id: created.id, date: created.date, calculatedTotal, countedAmount: parsed.data.countedAmount, difference, status: created.status });
  return;
});

router.get("/activity", async (_req, res) => {
  await seedIfNeeded();
  const rows = await db.select().from(activityTable).orderBy(desc(activityTable.time)).limit(10);
  res.json(rows.map((row) => ({ id: row.id, type: row.type, title: row.title, description: row.description, time: iso(row.time) })));
});

export default router;