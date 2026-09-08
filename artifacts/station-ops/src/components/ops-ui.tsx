import { type ReactNode } from "react";
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Check, ChevronRight, CircleDollarSign, Droplets, Loader2, Minus, RefreshCcw, TrendingUp } from "lucide-react";

export function StatCard({ label, value, detail, icon: Icon, tone = "navy", trend }: { label: string; value: string; detail: string; icon: typeof Droplets; tone?: "navy" | "amber" | "teal" | "red"; trend?: "up" | "down" }) {
  const color = { navy: "bg-primary text-primary-foreground", amber: "bg-accent text-accent-foreground", teal: "bg-[#2f8c79] text-white", red: "bg-destructive text-destructive-foreground" }[tone];
  return <div className="ops-card ops-enter rounded-2xl p-5">
    <div className="flex items-start justify-between"><div><p className="font-mono text-[10px] uppercase tracking-[.16em] text-muted-foreground">{label}</p><p className="mt-3 text-[clamp(1.5rem,3vw,2rem)] font-bold tracking-[-.05em] text-foreground">{value}</p></div><span className={`grid h-10 w-10 place-items-center rounded-xl ${color}`}><Icon size={19} /></span></div>
    <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">{trend === "up" ? <ArrowUpRight size={14} className="text-[#2f8c79]" /> : trend === "down" ? <ArrowDownRight size={14} className="text-destructive" /> : <Minus size={14} />}{detail}</div>
  </div>;
}

export function LoadingState({ rows = 4 }: { rows?: number }) {
  return <div className="space-y-3" aria-label="Chargement" data-testid="state-loading">{Array.from({ length: rows }).map((_, index) => <div key={index} className="h-12 animate-pulse rounded-xl bg-muted/70" />)}</div>;
}

export function ErrorState({ onRetry }: { onRetry?: () => void }) {
  return <div className="rounded-2xl border border-destructive/25 bg-destructive/5 p-8 text-center" data-testid="state-error"><AlertTriangle className="mx-auto text-destructive" size={24} /><p className="mt-3 font-semibold">Les données ne sont pas disponibles</p><p className="mt-1 text-sm text-muted-foreground">Vérifiez votre connexion puis réessayez.</p>{onRetry && <button onClick={onRetry} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90" data-testid="button-retry"><RefreshCcw size={14} /> Réessayer</button>}</div>;
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-border bg-card/60 px-6 py-12 text-center" data-testid="state-empty"><div className="mx-auto grid h-11 w-11 place-items-center rounded-2xl bg-muted text-muted-foreground"><Droplets size={20} /></div><p className="mt-4 font-semibold">{title}</p><p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>{action && <div className="mt-5">{action}</div>}</div>;
}

export function SectionHeading({ title, detail, action }: { title: string; detail?: string; action?: ReactNode }) {
  return <div className="mb-4 flex items-center justify-between gap-4"><div><h2 className="text-sm font-bold tracking-tight">{title}</h2>{detail && <p className="mt-1 text-xs text-muted-foreground">{detail}</p>}</div>{action}</div>;
}

export function StatusPill({ children, tone = "neutral" }: { children: ReactNode; tone?: "success" | "warning" | "critical" | "neutral" }) {
  const cls = { success: "bg-[#2f8c79]/10 text-[#25725f]", warning: "bg-accent/20 text-[#8a5c00]", critical: "bg-destructive/10 text-destructive", neutral: "bg-muted text-muted-foreground" }[tone];
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[.06em] ${cls}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{children}</span>;
}

export function Money({ value }: { value: number }) { return <span>{new Intl.NumberFormat("fr-DZ", { style: "currency", currency: "DZD", maximumFractionDigits: 0 }).format(value)}</span>; }
export function BusyButton({ children, busy, onClick, className = "", type = "button" }: { children: ReactNode; busy?: boolean; onClick?: () => void; className?: string; type?: "button" | "submit" }) {
  return <button type={type} onClick={onClick} disabled={busy} className={`inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground shadow-sm hover:-translate-y-0.5 hover:bg-primary/90 disabled:cursor-wait disabled:opacity-60 ${className}`} data-testid="button-submit">{busy && <Loader2 size={14} className="animate-spin" />}{children}</button>;
}

export function MiniTrend({ values, color = "#2f8c79" }: { values: number[]; color?: string }) {
  const max = Math.max(...values, 1);
  return <div className="flex h-10 items-end gap-1">{values.map((value, index) => <span key={index} className="min-w-[5px] flex-1 rounded-t-sm opacity-80" style={{ height: `${Math.max(14, value / max * 100)}%`, background: color }} />)}</div>;
}

export function ActivityIcon({ type }: { type: string }) {
  if (type === "sale") return <CircleDollarSign size={16} />;
  if (type === "replenishment") return <Droplets size={16} />;
  if (type === "cash") return <Check size={16} />;
  return <TrendingUp size={16} />;
}