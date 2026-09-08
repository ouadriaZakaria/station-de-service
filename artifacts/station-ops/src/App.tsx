import { useMemo, useState, type FormEvent } from "react";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Link, Route, Switch } from "wouter";
import { ClerkProvider, SignIn, SignUp, useAuth } from "@clerk/react";
import { publishableKeyFromHost } from "@clerk/react/internal";
import { shadcn } from "@clerk/themes";
import { Activity, ArrowRight, Banknote, BarChart3, CheckCircle2, ChevronRight, Clock3, Droplets, Fuel, Gauge, Plus, ReceiptText, Settings2, ShieldAlert, SlidersHorizontal, TrendingUp, UsersRound, WalletCards } from "lucide-react";
import {
  getGetActivityQueryKey, getGetDashboardQueryKey, getGetFuelTypesQueryKey, getGetReconciliationsQueryKey, getGetSalesQueryKey, getGetShiftsQueryKey, getGetTanksQueryKey,
  useCloseShift, useCreateReconciliation, useCreateReplenishment, useCreateSale, useCreateShift, useGetActivity, useGetDashboard, useGetFuelTypes, useGetReconciliations, useGetSales, useGetShifts, useGetStaff, useGetTanks, useUpdateFuelPrice
} from "@workspace/api-client-react";
import { ErrorBoundary } from "@/components/error-boundary";
import { ActivityIcon, BusyButton, EmptyState, ErrorState, LoadingState, MiniTrend, Money, SectionHeading, StatCard, StatusPill } from "@/components/ops-ui";
import { PageHeader, StationShell } from "@/components/station-shell";
import NotFound from "@/pages/not-found";
import "./index.css";

const queryClient = new QueryClient();
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
const clerkPubKey = publishableKeyFromHost(window.location.hostname, import.meta.env.VITE_CLERK_PUBLISHABLE_KEY);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const salesParams = { limit: 100 };
const money = (value: number) => new Intl.NumberFormat("fr-DZ", { maximumFractionDigits: 0 }).format(value);
const dateTime = (value: string) => new Intl.DateTimeFormat("fr-DZ", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(value));
const dateOnly = (value: string) => new Intl.DateTimeFormat("fr-DZ", { day: "2-digit", month: "long", year: "numeric" }).format(new Date(value));
const todayLabel = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" }).format(new Date());

function DashboardPage() {
  const dashboard = useGetDashboard();
  const activity = useGetActivity();
  if (dashboard.isLoading) return <DashboardFrame><DashboardSkeleton /></DashboardFrame>;
  if (dashboard.isError || !dashboard.data) return <DashboardFrame><ErrorState onRetry={() => dashboard.refetch()} /></DashboardFrame>;
  const data = dashboard.data;
  const trend = data.salesTrend ?? [];
  const maxAmount = Math.max(...trend.map((point) => point.amount), 1);
  return <DashboardFrame>
    <PageHeader eyebrow={`${todayLabel} · service en cours`} title="Vue d’ensemble" description="Les chiffres qui comptent pour garder la station en mouvement." action={<Link href="/sales" className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground shadow-sm hover:-translate-y-0.5" data-testid="link-new-sale"><Plus size={15} /> Enregistrer une vente</Link>} />
    <div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Ventes du jour" value={`${money(data.todaySales)} DA`} detail="vs. journée précédente" icon={Banknote} tone="navy" trend="up" />
      <StatCard label="Volume distribué" value={`${money(data.todayLiters)} L`} detail="débit régulier depuis 06:00" icon={Droplets} tone="teal" trend="up" />
      <StatCard label="Alertes à traiter" value={String(data.alerts?.length ?? 0).padStart(2, "0")} detail={data.alerts?.length ? "requièrent votre attention" : "aucune anomalie"} icon={ShieldAlert} tone={data.alerts?.length ? "amber" : "teal"} />
      <StatCard label="Shift actif" value={data.activeShift ? data.activeShift.pumpName : "—"} detail={data.activeShift ? `${data.activeShift.staffName} · depuis ${dateTime(data.activeShift.startedAt)}` : "aucun shift ouvert"} icon={Clock3} tone="amber" />
    </div>
    <div className="grid gap-5 xl:grid-cols-[1.35fr_.8fr]">
      <section className="ops-card rounded-2xl p-5 sm:p-6">
        <SectionHeading title="Rythme des ventes" detail="Recettes cumulées · aujourd’hui" action={<span className="inline-flex items-center gap-1.5 rounded-lg bg-[#2f8c79]/10 px-2.5 py-1.5 font-mono text-[10px] font-bold text-[#25725f]"><TrendingUp size={13} /> +8,4%</span>} />
        <div className="mt-7 flex h-52 items-end gap-2 border-b border-border px-1 sm:gap-3">
          {trend.length ? trend.map((point) => <div className="group flex h-full flex-1 flex-col justify-end gap-2" key={point.label}><div className="relative w-full rounded-t-md bg-primary/90 transition-all group-hover:bg-accent" style={{ height: `${Math.max(8, point.amount / maxAmount * 100)}%` }}><span className="absolute -top-7 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-primary px-2 py-1 font-mono text-[9px] text-primary-foreground group-hover:block">{money(point.amount)} DA</span></div><span className="font-mono text-center text-[9px] text-muted-foreground">{point.label}</span></div>) : <EmptyState title="Pas encore de tendance" description="Les ventes apparaîtront ici dès le premier encaissement." />}
        </div>
        <div className="mt-4 flex justify-between text-[10px] text-muted-foreground"><span>06:00</span><span>12:00</span><span>18:00</span><span>Maintenant</span></div>
      </section>
      <section className="ops-card rounded-2xl p-5 sm:p-6">
        <SectionHeading title="État des citernes" detail={`${data.tankSummary?.length ?? 0} réservoirs surveillés`} action={<Link href="/tanks" className="text-muted-foreground hover:text-primary" data-testid="link-tanks-overview"><ChevronRight size={18} /></Link>} />
        <div className="space-y-4">
          {(data.tankSummary ?? []).map((tank) => <TankRow key={tank.id} tank={tank} />)}
          {!data.tankSummary?.length && <EmptyState title="Aucune citerne" description="La configuration des citernes apparaîtra ici." />}
        </div>
      </section>
    </div>
    <div className="mt-5 grid gap-5 xl:grid-cols-[.9fr_1.1fr]">
      <section className="ops-card rounded-2xl p-5 sm:p-6"><SectionHeading title="Points d’attention" detail="Priorités opérationnelles" action={<span className="font-mono text-[10px] text-muted-foreground">MAJ il y a 4 min</span>} />
        <div className="space-y-3">{(data.alerts ?? []).slice(0, 3).map((alert) => <div key={alert.id} className="flex gap-3 rounded-xl border border-border/80 bg-background/50 p-3.5"><span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg ${alert.severity === "critical" ? "bg-destructive/10 text-destructive" : "bg-accent/20 text-[#8a5c00]"}`}><ShieldAlert size={15} /></span><div className="min-w-0"><div className="flex items-center gap-2"><p className="text-xs font-bold">{alert.title}</p><StatusPill tone={alert.severity === "critical" ? "critical" : "warning"}>{alert.severity === "critical" ? "Critique" : "À suivre"}</StatusPill></div><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{alert.description}</p></div></div>)}{!data.alerts?.length && <EmptyState title="Quart de travail tranquille" description="Aucune alerte active pour le moment." />}</div>
      </section>
      <ActivityPanel items={activity.data} loading={activity.isLoading} error={activity.isError} />
    </div>
  </DashboardFrame>;
}

function DashboardFrame({ children }: { children: React.ReactNode }) { return <div className="mx-auto max-w-[1480px]">{children}</div>; }
function DashboardSkeleton() { return <div className="space-y-5"><div className="h-20 w-72 animate-pulse rounded-xl bg-muted" /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[1,2,3,4].map((i) => <div key={i} className="h-36 animate-pulse rounded-2xl bg-muted" />)}</div><div className="grid gap-5 xl:grid-cols-2"><div className="h-80 animate-pulse rounded-2xl bg-muted" /><div className="h-80 animate-pulse rounded-2xl bg-muted" /></div></div>; }
function TankRow({ tank }: { tank: { id: number; name: string; fuelType: string; currentLevel: number; capacity: number; levelPercent: number; status: string } }) {
  const tone = tank.status === "critical" ? "bg-destructive" : tank.status === "warning" ? "bg-accent" : "bg-[#2f8c79]";
  return <div className="rounded-xl border border-border/80 p-3.5"><div className="flex items-center justify-between"><div><p className="text-xs font-bold">{tank.name}</p><p className="mt-0.5 text-[11px] text-muted-foreground">{tank.fuelType} · {money(tank.currentLevel)} / {money(tank.capacity)} L</p></div><span className="font-mono text-sm font-bold">{Math.round(tank.levelPercent)}%</span></div><div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${tone} transition-all`} style={{ width: `${tank.levelPercent}%` }} /></div></div>;
}
function ActivityPanel({ items, loading, error }: { items?: Array<{ id: number; type: string; title: string; description: string; time: string }>; loading: boolean; error: boolean }) {
  return <section className="ops-card rounded-2xl p-5 sm:p-6"><SectionHeading title="Journal d’activité" detail="Les dernières actions sur le site" action={<Link href="/sales" className="flex items-center gap-1 text-xs font-semibold text-primary hover:gap-2" data-testid="link-activity-more">Tout voir <ArrowRight size={14} /></Link>} />{loading ? <LoadingState rows={3} /> : error ? <ErrorState /> : <div className="divide-y divide-border/70">{(items ?? []).slice(0, 5).map((item) => <div key={item.id} className="flex items-center gap-3 py-3 first:pt-1 last:pb-0"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-muted text-primary"><ActivityIcon type={item.type} /></span><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{item.title}</p><p className="truncate text-[11px] text-muted-foreground">{item.description}</p></div><span className="whitespace-nowrap font-mono text-[10px] text-muted-foreground">{item.time}</span></div>)}{!items?.length && <EmptyState title="Le journal est vide" description="Les prochaines actions seront enregistrées ici." />}</div>}</section>;
}

function SalesPage() {
  const queryClient = useQueryClient();
  const sales = useGetSales(salesParams); const fuel = useGetFuelTypes(); const shifts = useGetShifts();
  const createSale = useCreateSale(); const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ pumpName: "Piste 01", staffName: "", fuelType: "", liters: "" });
  const submit = (event: FormEvent) => { event.preventDefault(); createSale.mutate({ data: { ...form, liters: Number(form.liters) } }, { onSuccess: () => { setOpen(false); setForm({ ...form, liters: "" }); queryClient.invalidateQueries({ queryKey: getGetSalesQueryKey(salesParams) }); queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() }); } }); };
  return <DashboardFrame><PageHeader eyebrow="Flux de caisse · temps réel" title="Ventes" description="Enregistrez chaque passage et gardez une vue nette du débit." action={<BusyButton onClick={() => setOpen(!open)}><Plus size={15} /> Nouvelle vente</BusyButton>} />
    {open && <form onSubmit={submit} className="ops-card ops-enter mb-5 grid gap-3 rounded-2xl p-5 sm:grid-cols-2 lg:grid-cols-5" data-testid="form-new-sale"><Field label="Piste"><select value={form.pumpName} onChange={(e) => setForm({ ...form, pumpName: e.target.value })} data-testid="select-sale-pump"><option>Piste 01</option><option>Piste 02</option><option>Piste 03</option></select></Field><Field label="Opérateur"><select required value={form.staffName} onChange={(e) => setForm({ ...form, staffName: e.target.value })} data-testid="select-sale-staff"><option value="">Choisir</option>{(shifts.data ?? []).filter((s) => s.status === "open").map((s) => <option key={s.id} value={s.staffName}>{s.staffName}</option>)}</select></Field><Field label="Carburant"><select required value={form.fuelType} onChange={(e) => setForm({ ...form, fuelType: e.target.value })} data-testid="select-sale-fuel"><option value="">Choisir</option>{(fuel.data ?? []).map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}</select></Field><Field label="Volume (L)"><input required min="0.1" step="0.1" type="number" value={form.liters} onChange={(e) => setForm({ ...form, liters: e.target.value })} placeholder="45,5" data-testid="input-sale-liters" /></Field><BusyButton type="submit" busy={createSale.isPending} className="self-end">Valider la vente</BusyButton></form>}
    <section className="ops-card rounded-2xl p-5 sm:p-6"><SectionHeading title="Ventes récentes" detail={`${sales.data?.length ?? 0} opérations affichées`} action={<div className="flex items-center gap-2 text-[11px] text-muted-foreground"><SlidersHorizontal size={14} /> Aujourd’hui</div>} />{sales.isLoading ? <LoadingState /> : sales.isError ? <ErrorState onRetry={() => sales.refetch()} /> : !sales.data?.length ? <EmptyState title="Aucune vente enregistrée" description="La première vente de la journée apparaîtra dans cette liste." action={<BusyButton onClick={() => setOpen(true)}>Enregistrer une vente</BusyButton>} /> : <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left"><thead><tr className="border-b border-border text-[10px] uppercase tracking-[.14em] text-muted-foreground"><th className="pb-3 pl-2 font-mono font-normal">Heure</th><th className="pb-3 font-mono font-normal">Piste</th><th className="pb-3 font-mono font-normal">Opérateur</th><th className="pb-3 font-mono font-normal">Carburant</th><th className="pb-3 text-right font-mono font-normal">Volume</th><th className="pb-3 pr-2 text-right font-mono font-normal">Montant</th></tr></thead><tbody>{sales.data.map((sale) => <tr key={sale.id} className="group border-b border-border/60 last:border-0 hover:bg-muted/30" data-testid={`row-sale-${sale.id}`}><td className="py-4 pl-2 font-mono text-xs text-muted-foreground">{dateTime(sale.soldAt)}</td><td className="py-4 text-xs font-semibold">{sale.pumpName}</td><td className="py-4 text-xs">{sale.staffName}</td><td className="py-4"><span className="rounded-md bg-accent/15 px-2 py-1 text-[11px] font-semibold text-[#8a5c00]">{sale.fuelType}</span></td><td className="py-4 text-right font-mono text-xs">{sale.liters.toFixed(1)} L</td><td className="py-4 pr-2 text-right font-mono text-xs font-bold">{money(sale.amount)} DA</td></tr>)}</tbody></table></div>}</section>
  </DashboardFrame>;
}

function TanksPage() {
  const queryClient = useQueryClient(); const tanks = useGetTanks(); const replenishment = useCreateReplenishment(); const [selected, setSelected] = useState<number | null>(null); const [quantity, setQuantity] = useState(""); const [supplier, setSupplier] = useState("");
  const submit = (event: FormEvent) => { event.preventDefault(); if (!selected) return; replenishment.mutate({ id: selected, data: { quantity: Number(quantity), supplier } }, { onSuccess: () => { setQuantity(""); setSupplier(""); setSelected(null); queryClient.invalidateQueries({ queryKey: getGetTanksQueryKey() }); queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() }); } }); };
  return <DashboardFrame><PageHeader eyebrow="Stock & sécurité" title="Citernes" description="Surveillez les niveaux et tracez chaque livraison avant qu’elle ne devienne urgente." action={<span className="inline-flex items-center gap-2 rounded-xl border border-[#2f8c79]/25 bg-[#2f8c79]/10 px-3 py-2 text-xs font-semibold text-[#25725f]"><span className="h-2 w-2 rounded-full bg-[#2f8c79] ops-pulse" /> Surveillance active</span>} />
    <div className="grid gap-5 lg:grid-cols-2">{tanks.isLoading ? <LoadingState rows={4} /> : tanks.isError ? <ErrorState onRetry={() => tanks.refetch()} /> : (tanks.data ?? []).map((tank) => <div className="ops-card rounded-2xl p-5 sm:p-6" key={tank.id} data-testid={`card-tank-${tank.id}`}><div className="flex items-start justify-between"><div><p className="font-mono text-[10px] uppercase tracking-[.18em] text-muted-foreground">{tank.name}</p><h2 className="mt-2 text-xl font-bold tracking-tight">{tank.fuelType}</h2></div><StatusPill tone={tank.status === "healthy" ? "success" : tank.status === "warning" ? "warning" : "critical"}>{tank.status === "healthy" ? "Normal" : tank.status === "warning" ? "À surveiller" : "Critique"}</StatusPill></div><div className="mt-8 flex items-end justify-between"><div><span className="font-mono text-4xl font-bold tracking-[-.08em]">{Math.round(tank.levelPercent)}%</span><span className="ml-2 text-xs text-muted-foreground">de capacité</span></div><span className="font-mono text-xs text-muted-foreground">{money(tank.currentLevel)} / {money(tank.capacity)} L</span></div><div className="mt-3 h-3 overflow-hidden rounded-full bg-muted"><div className={`h-full rounded-full ${tank.status === "critical" ? "bg-destructive" : tank.status === "warning" ? "bg-accent" : "bg-[#2f8c79]"}`} style={{ width: `${tank.levelPercent}%` }} /></div><div className="mt-4 flex items-center justify-between border-t border-border pt-4"><p className="text-[11px] text-muted-foreground">Seuil d’alerte <span className="font-mono font-bold text-foreground">{tank.alertThreshold} L</span></p><button onClick={() => setSelected(selected === tank.id ? null : tank.id)} className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:gap-2" data-testid={`button-replenish-${tank.id}`}><Plus size={14} /> Réapprovisionner</button></div>{selected === tank.id && <form onSubmit={submit} className="mt-4 grid gap-3 rounded-xl bg-muted/50 p-3 sm:grid-cols-[1fr_1fr_auto]"><input required min="0.1" step="0.1" type="number" placeholder="Quantité en litres" value={quantity} onChange={(e) => setQuantity(e.target.value)} data-testid="input-replenishment-quantity" /><input required placeholder="Fournisseur" value={supplier} onChange={(e) => setSupplier(e.target.value)} data-testid="input-replenishment-supplier" /><BusyButton type="submit" busy={replenishment.isPending}>Ajouter</BusyButton></form>}</div>)}{!tanks.isLoading && !tanks.data?.length && <EmptyState title="Aucune citerne configurée" description="Ajoutez une citerne côté administration pour commencer le suivi." />}</div>
  </DashboardFrame>;
}

function ShiftsPage() {
  const queryClient = useQueryClient(); const staff = useGetStaff(); const shifts = useGetShifts(); const create = useCreateShift(); const close = useCloseShift(); const [form, setForm] = useState({ staffName: "", pumpName: "Piste 01" }); const [open, setOpen] = useState(false);
  const submit = (event: FormEvent) => { event.preventDefault(); create.mutate({ data: form }, { onSuccess: () => { setOpen(false); setForm({ ...form, staffName: "" }); queryClient.invalidateQueries({ queryKey: getGetShiftsQueryKey() }); queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() }); } }); };
  return <DashboardFrame><PageHeader eyebrow="Présence & relève" title="Équipes & shifts" description="Ouvrez, suivez et clôturez les shifts avec une responsabilité claire." action={<BusyButton onClick={() => setOpen(!open)}><Plus size={15} /> Ouvrir un shift</BusyButton>} />
    {open && <form onSubmit={submit} className="ops-card ops-enter mb-5 grid gap-3 rounded-2xl p-5 sm:grid-cols-[1fr_1fr_auto]" data-testid="form-new-shift"><Field label="Opérateur"><select required value={form.staffName} onChange={(e) => setForm({ ...form, staffName: e.target.value })} data-testid="select-shift-staff"><option value="">Choisir un opérateur</option>{(staff.data ?? []).filter((s) => s.status === "active").map((person) => <option key={person.id}>{person.name}</option>)}</select></Field><Field label="Piste"><select value={form.pumpName} onChange={(e) => setForm({ ...form, pumpName: e.target.value })} data-testid="select-shift-pump"><option>Piste 01</option><option>Piste 02</option><option>Piste 03</option></select></Field><BusyButton type="submit" busy={create.isPending} className="self-end">Démarrer</BusyButton></form>}
    <section className="ops-card rounded-2xl p-5 sm:p-6"><SectionHeading title="Shifts du jour" detail="Suivi des opérateurs et des pistes" /><div className="space-y-3">{shifts.isLoading ? <LoadingState /> : shifts.isError ? <ErrorState onRetry={() => shifts.refetch()} /> : (shifts.data ?? []).map((shift) => <div key={shift.id} className="flex flex-col gap-4 rounded-xl border border-border/80 p-4 sm:flex-row sm:items-center" data-testid={`row-shift-${shift.id}`}><span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${shift.status === "open" ? "bg-[#2f8c79]/10 text-[#25725f]" : "bg-muted text-muted-foreground"}`}><UsersRound size={18} /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="text-sm font-bold">{shift.staffName}</p><StatusPill tone={shift.status === "open" ? "success" : "neutral"}>{shift.status === "open" ? "En cours" : "Clôturé"}</StatusPill></div><p className="mt-1 text-xs text-muted-foreground">{shift.pumpName} · commencé à {dateTime(shift.startedAt)}</p></div><div className="flex gap-7"><div><p className="font-mono text-sm font-bold">{money(shift.salesTotal)} DA</p><p className="text-[10px] text-muted-foreground">ventes</p></div><div><p className="font-mono text-sm font-bold">{money(shift.litersTotal)} L</p><p className="text-[10px] text-muted-foreground">volume</p></div></div>{shift.status === "open" && <button onClick={() => close.mutate({ id: shift.id }, { onSuccess: () => { queryClient.invalidateQueries({ queryKey: getGetShiftsQueryKey() }); queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() }); } })} className="rounded-lg border border-border px-3 py-2 text-xs font-bold text-muted-foreground hover:border-destructive/30 hover:text-destructive" data-testid={`button-close-shift-${shift.id}`}>Clôturer</button>}</div>)}{!shifts.isLoading && !shifts.data?.length && <EmptyState title="Aucun shift aujourd’hui" description="Ouvrez le premier shift pour attribuer une piste." action={<BusyButton onClick={() => setOpen(true)}>Ouvrir un shift</BusyButton>} />}</div></section>
  </DashboardFrame>;
}

function PricingPage() {
  const queryClient = useQueryClient(); const fuels = useGetFuelTypes(); const update = useUpdateFuelPrice(); const [editing, setEditing] = useState<number | null>(null); const [price, setPrice] = useState("");
  return <DashboardFrame><PageHeader eyebrow="Prix à la pompe" title="Tarification" description="Gardez les prix visibles et synchronisés pour chaque opérateur." action={<div className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs text-muted-foreground"><Settings2 size={14} /> Dernière mise à jour centralisée</div>} /><div className="grid gap-5 lg:grid-cols-3">{fuels.isLoading ? <LoadingState rows={3} /> : fuels.isError ? <ErrorState onRetry={() => fuels.refetch()} /> : (fuels.data ?? []).map((fuel) => <div className="ops-card rounded-2xl p-5 sm:p-6" key={fuel.id} data-testid={`card-fuel-${fuel.id}`}><div className="flex items-start justify-between"><span className="grid h-10 w-10 place-items-center rounded-xl bg-accent text-accent-foreground"><Fuel size={19} /></span><StatusPill tone="success">Actif</StatusPill></div><p className="mt-7 text-sm font-bold">{fuel.name}</p><div className="mt-2 flex items-baseline gap-2"><span className="font-mono text-3xl font-bold tracking-[-.07em]">{fuel.price.toFixed(2)}</span><span className="text-xs text-muted-foreground">DA / {fuel.unit}</span></div><p className="mt-3 text-[11px] text-muted-foreground">Mis à jour {dateTime(fuel.updatedAt)}</p>{editing === fuel.id ? <form className="mt-5 flex gap-2" onSubmit={(e) => { e.preventDefault(); update.mutate({ id: fuel.id, data: { price: Number(price) } }, { onSuccess: () => { setEditing(null); queryClient.invalidateQueries({ queryKey: getGetFuelTypesQueryKey() }); } }); }}><input required min="0.01" step="0.01" type="number" value={price} onChange={(e) => setPrice(e.target.value)} data-testid={`input-price-${fuel.id}`} /><BusyButton type="submit" busy={update.isPending}>Enregistrer</BusyButton></form> : <button onClick={() => { setEditing(fuel.id); setPrice(String(fuel.price)); }} className="mt-5 w-full rounded-xl border border-border py-2.5 text-xs font-bold text-primary hover:border-primary/40 hover:bg-primary/5" data-testid={`button-edit-price-${fuel.id}`}>Modifier le prix</button>}</div>)}{!fuels.isLoading && !fuels.data?.length && <EmptyState title="Aucun carburant" description="Les prix configurés apparaîtront ici." />}</div></DashboardFrame>;
}

function CashPage() {
  const queryClient = useQueryClient(); const reconciliations = useGetReconciliations(); const create = useCreateReconciliation(); const [open, setOpen] = useState(false); const [countedAmount, setCountedAmount] = useState(""); const today = new Date().toISOString().slice(0, 10);
  const submit = (event: FormEvent) => { event.preventDefault(); create.mutate({ data: { date: today, countedAmount: Number(countedAmount) } }, { onSuccess: () => { setOpen(false); setCountedAmount(""); queryClient.invalidateQueries({ queryKey: getGetReconciliationsQueryKey() }); queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() }); } }); };
  return <DashboardFrame><PageHeader eyebrow="Contrôle financier" title="Caisse" description="Comparez le compté au calculé, puis fermez la journée en confiance." action={<BusyButton onClick={() => setOpen(!open)}><WalletCards size={15} /> Clôturer la journée</BusyButton>} />
    {open && <form onSubmit={submit} className="ops-card ops-enter mb-5 flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-end" data-testid="form-reconciliation"><Field label="Montant compté (DA)"><input required min="0" step="1" type="number" value={countedAmount} onChange={(e) => setCountedAmount(e.target.value)} placeholder="Ex. 248500" data-testid="input-counted-amount" /></Field><div className="rounded-xl bg-accent/15 px-4 py-3 text-xs text-[#8a5c00]"><p className="font-bold">Avant de fermer</p><p className="mt-1">Vérifiez la caisse physique et les tickets de carte.</p></div><BusyButton type="submit" busy={create.isPending}>Confirmer la clôture</BusyButton></form>}
    <section className="ops-card rounded-2xl p-5 sm:p-6"><SectionHeading title="Historique des clôtures" detail="Réconciliations quotidiennes" /><div className="space-y-3">{reconciliations.isLoading ? <LoadingState /> : reconciliations.isError ? <ErrorState onRetry={() => reconciliations.refetch()} /> : (reconciliations.data ?? []).map((item) => <div key={item.id} className="flex flex-col gap-3 rounded-xl border border-border/80 p-4 sm:flex-row sm:items-center" data-testid={`row-reconciliation-${item.id}`}><span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${item.status === "balanced" ? "bg-[#2f8c79]/10 text-[#25725f]" : "bg-destructive/10 text-destructive"}`}>{item.status === "balanced" ? <CheckCircle2 size={19} /> : <ShieldAlert size={19} />}</span><div className="flex-1"><p className="text-sm font-bold">{dateOnly(item.date)}</p><p className="mt-1 text-xs text-muted-foreground">Calculé <span className="font-mono">{money(item.calculatedTotal)} DA</span> · Compté <span className="font-mono">{money(item.countedAmount)} DA</span></p></div><div className="text-left sm:text-right"><p className={`font-mono text-sm font-bold ${item.difference === 0 ? "text-[#25725f]" : "text-destructive"}`}>{item.difference === 0 ? "Équilibrée" : `${item.difference > 0 ? "+" : ""}${money(item.difference)} DA`}</p><p className="mt-1 text-[10px] uppercase tracking-wider text-muted-foreground">{item.status === "balanced" ? "RAS" : "Écart à vérifier"}</p></div></div>)}{!reconciliations.isLoading && !reconciliations.data?.length && <EmptyState title="Aucune clôture enregistrée" description="La première clôture de journée apparaîtra ici." action={<BusyButton onClick={() => setOpen(true)}>Commencer une clôture</BusyButton>} />}</div></section>
  </DashboardFrame>;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) { return <label className="block"><span className="mb-1.5 block font-mono text-[10px] uppercase tracking-[.14em] text-muted-foreground">{label}</span>{children}</label>; }

function PublicLanding() {
  return <div className="min-h-[100dvh] bg-sidebar px-6 py-10 text-sidebar-foreground"><div className="mx-auto flex min-h-[calc(100dvh-5rem)] max-w-5xl flex-col justify-between rounded-[2rem] border border-sidebar-border bg-sidebar-accent/40 p-8 shadow-2xl sm:p-12"><div><div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-accent text-accent-foreground"><Fuel size={23} /></span><div><p className="text-lg font-bold">Station Ops</p><p className="font-mono text-[9px] uppercase tracking-[.25em] text-sidebar-foreground/50">Algérie · S01</p></div></div><div className="mt-24 max-w-2xl"><p className="font-mono text-[10px] uppercase tracking-[.22em] text-accent">Pilotage station-service</p><h1 className="mt-4 text-4xl font-bold tracking-[-.05em] sm:text-6xl">Le service continue.<br /><span className="text-accent">Les chiffres aussi.</span></h1><p className="mt-6 max-w-xl text-base leading-8 text-sidebar-foreground/65">Une console opérationnelle pour suivre les cuves, les ventes, les shifts et la caisse de votre station avec une seule source de vérité.</p></div></div><div className="flex flex-col gap-4 border-t border-sidebar-border pt-7 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs text-sidebar-foreground/45">Accès réservé à l’équipe de la station.</p><div className="flex gap-3"><Link href="/sign-in" className="rounded-xl border border-sidebar-border px-4 py-3 text-xs font-bold hover:bg-sidebar-accent">Se connecter</Link><Link href="/sign-up" className="rounded-xl bg-accent px-4 py-3 text-xs font-bold text-accent-foreground hover:brightness-105">Créer un accès</Link></div></div></div></div>;
}
function AppRoutes() {
  return <StationShell><Switch><Route path="/" component={DashboardPage} /><Route path="/dashboard" component={DashboardPage} /><Route path="/sales" component={SalesPage} /><Route path="/tanks" component={TanksPage} /><Route path="/shifts" component={ShiftsPage} /><Route path="/pricing" component={PricingPage} /><Route path="/cash" component={CashPage} /><Route component={NotFound} /></Switch></StationShell>;
}
function AuthGate() {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) return <div className="grid min-h-[100dvh] place-items-center bg-background"><div className="h-10 w-10 animate-pulse rounded-full bg-accent" /></div>;
  return isSignedIn ? <AppRoutes /> : <PublicLanding />;
}
function SignInPage() { return <div className="grid min-h-[100dvh] place-items-center bg-background px-4"><SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} /></div>; }
function SignUpPage() { return <div className="grid min-h-[100dvh] place-items-center bg-background px-4"><SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} /></div>; }
const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "#f5b62f",
    colorForeground: "#173246",
    colorMutedForeground: "#6d7b84",
    colorDanger: "#bd4b3c",
    colorBackground: "#fffdf8",
    colorInput: "#f5f1e8",
    colorInputForeground: "#173246",
    colorNeutral: "#dfe4df",
    fontFamily: "Sansation, sans-serif",
    borderRadius: "0.9rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-[#fffdf8] rounded-2xl w-[440px] max-w-full overflow-hidden",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-[#173246] font-bold",
    headerSubtitle: "text-[#6d7b84]",
    socialButtonsBlockButtonText: "text-[#173246]",
    formFieldLabel: "text-[#173246]",
    footerActionLink: "text-[#b27b00] font-bold",
    footerActionText: "text-[#6d7b84]",
    dividerText: "text-[#6d7b84]",
    identityPreviewEditButton: "text-[#b27b00]",
    formFieldSuccessText: "text-[#25725f]",
    alertText: "text-[#bd4b3c]",
    logoBox: "rounded-xl",
    logoImage: "rounded-xl",
    socialButtonsBlockButton: "border-[#dfe4df] bg-[#f5f1e8]",
    formButtonPrimary: "bg-[#173246] hover:bg-[#24465c]",
    formFieldInput: "border-[#dfe4df] bg-[#f5f1e8] text-[#173246]",
    footerAction: "bg-transparent",
    dividerLine: "bg-[#dfe4df]",
    alert: "bg-[#bd4b3c]/10",
    otpCodeFieldInput: "border-[#dfe4df] bg-[#f5f1e8] text-[#173246]",
    formFieldRow: "gap-2",
    main: "gap-5",
  },
};
export default function App() {
  return <ClerkProvider publishableKey={clerkPubKey} proxyUrl={clerkProxyUrl} appearance={clerkAppearance} signInUrl={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`}><QueryClientProvider client={queryClient}><ErrorBoundary><Switch><Route path="/sign-in/*?" component={SignInPage} /><Route path="/sign-up/*?" component={SignUpPage} /><Route component={AuthGate} /></Switch></ErrorBoundary></QueryClientProvider></ClerkProvider>;
}