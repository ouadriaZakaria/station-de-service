import { useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Bell, CircleHelp, Fuel, LayoutDashboard, Menu, ReceiptText, Settings2, ShieldCheck, Tags, UsersRound, WalletCards, X } from "lucide-react";

const todayLabel = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "2-digit", month: "long", year: "numeric" }).format(new Date());

const navItems = [
  { href: "/dashboard", label: "Vue d’ensemble", icon: LayoutDashboard },
  { href: "/sales", label: "Ventes", icon: ReceiptText },
  { href: "/tanks", label: "Citernes", icon: Fuel },
  { href: "/shifts", label: "Équipes & shifts", icon: UsersRound },
  { href: "/pricing", label: "Tarification", icon: Tags },
  { href: "/cash", label: "Caisse", icon: WalletCards },
];

export function StationShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <div className="min-h-[100dvh] bg-background text-foreground">
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[258px] flex-col bg-sidebar text-sidebar-foreground transition-transform duration-300 lg:translate-x-0 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-[82px] items-center justify-between border-b border-sidebar-border px-6">
          <Link href="/dashboard" className="flex items-center gap-3" data-testid="link-brand">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground shadow-lg shadow-sidebar-primary/10">
              <Fuel size={22} strokeWidth={2.5} />
            </span>
            <span>
              <span className="block text-[15px] font-bold tracking-tight">Station Ops</span>
              <span className="block font-mono text-[9px] uppercase tracking-[.26em] text-sidebar-foreground/55">Algérie · S01</span>
            </span>
          </Link>
          <button className="rounded-lg p-2 text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-sidebar-foreground lg:hidden" onClick={() => setMenuOpen(false)} aria-label="Fermer le menu" data-testid="button-close-menu"><X size={18} /></button>
        </div>
        <div className="px-4 pt-7">
          <p className="px-3 pb-3 font-mono text-[9px] uppercase tracking-[.2em] text-sidebar-foreground/40">Pilotage station</p>
          <nav className="space-y-1">
            {navItems.map(({ href, label, icon: Icon }) => {
              const active = location === href || (href === "/dashboard" && location === "/");
              return <Link key={href} href={href} onClick={() => setMenuOpen(false)} className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-[13px] font-medium ${active ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-md shadow-sidebar-primary/10" : "text-sidebar-foreground/65 hover:bg-sidebar-accent hover:text-sidebar-foreground"}`} data-testid={`link-nav-${href.slice(1)}`}>
                <Icon size={18} strokeWidth={active ? 2.5 : 1.8} /><span>{label}</span>{active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-sidebar-primary-foreground" />}
              </Link>;
            })}
          </nav>
        </div>
        <div className="mt-auto px-4 pb-5">
          <div className="mb-4 rounded-xl border border-sidebar-border bg-sidebar-accent/60 p-3">
            <div className="flex items-center gap-2.5">
              <span className="relative grid h-8 w-8 place-items-center rounded-lg bg-[#2f8c79] text-xs font-bold text-white">AM</span>
              <div className="min-w-0"><p className="truncate text-xs font-semibold">Amine Mansouri</p><p className="text-[10px] text-sidebar-foreground/50">Responsable de site</p></div>
              <span className="ml-auto h-2 w-2 rounded-full bg-[#66c6a4]" />
            </div>
          </div>
          <div className="flex items-center gap-2 border-t border-sidebar-border px-2 pt-4 text-[11px] text-sidebar-foreground/45">
            <ShieldCheck size={14} /><span>Session sécurisée</span><span className="ml-auto font-mono">v2.4</span>
          </div>
        </div>
      </aside>
      {menuOpen && <button className="fixed inset-0 z-30 bg-[hsl(204_48%_9%/.4)] lg:hidden" onClick={() => setMenuOpen(false)} aria-label="Fermer le menu" data-testid="button-overlay-menu" />}
      <main className="min-h-[100dvh] lg:pl-[258px]">
        <header className="sticky top-0 z-20 flex h-[82px] items-center justify-between border-b border-border/80 bg-background/90 px-5 backdrop-blur-md sm:px-8 lg:px-10">
          <div className="flex items-center gap-3">
            <button className="rounded-lg p-2 text-muted-foreground hover:bg-muted lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Ouvrir le menu" data-testid="button-open-menu"><Menu size={21} /></button>
            <div><p className="font-mono text-[10px] uppercase tracking-[.19em] text-muted-foreground">{todayLabel}</p><p className="mt-0.5 text-sm font-semibold text-foreground">Bon début de service, Amine.</p></div>
          </div>
          <div className="flex items-center gap-2.5">
            <button className="relative grid h-9 w-9 place-items-center rounded-xl border border-border bg-card text-muted-foreground hover:border-primary/30 hover:text-primary" aria-label="Voir les alertes" data-testid="button-notifications"><Bell size={17} /><span className="absolute right-2 top-1.5 h-1.5 w-1.5 rounded-full bg-destructive" /></button>
            <button className="hidden h-9 items-center gap-2 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-muted-foreground hover:border-primary/30 hover:text-primary sm:flex" data-testid="button-help"><CircleHelp size={15} /> Aide</button>
            <button className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-xs font-bold text-primary-foreground lg:hidden" data-testid="button-profile-mobile">AM</button>
          </div>
        </header>
        <div className="ops-grid min-h-[calc(100dvh-82px)] px-5 py-7 sm:px-8 lg:px-10 lg:py-9">{children}</div>
      </main>
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, action }: { eyebrow: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="mb-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
    <div className="ops-enter"><p className="font-mono text-[10px] uppercase tracking-[.22em] text-primary">{eyebrow}</p><h1 className="mt-2 text-[clamp(1.65rem,3vw,2.35rem)] font-bold tracking-[-.045em] text-foreground">{title}</h1>{description && <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">{description}</p>}</div>
    {action && <div className="ops-enter ops-delay-1">{action}</div>}
  </div>;
}