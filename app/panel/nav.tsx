"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/panel", label: "Günün özeti", icon: "M3 12h4l3-8 4 16 3-8h4" },
  { href: "/panel/satis", label: "Satış", icon: "M4 20V10M10 20V4M16 20v-7M22 20H2" },
  { href: "/panel/finans", label: "Finans", icon: "M3 7h18v12H3zM3 11h18M7 15h3" },
  { href: "/panel/stok", label: "Stok", icon: "M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9" },
  { href: "/panel/veri", label: "Veri kaynakları", icon: "M12 3c5 0 8 1.5 8 3s-3 3-8 3-8-1.5-8-3 3-3 8-3zM4 6v12c0 1.5 3 3 8 3s8-1.5 8-3V6M4 12c0 1.5 3 3 8 3s8-1.5 8-3" },
];

export function Nav() {
  const path = usePathname();
  return (
    <nav>
      {ITEMS.map((i) => (
        <Link key={i.href} href={i.href} className={path === i.href ? "on" : undefined}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={i.icon} /></svg>
          {i.label}
        </Link>
      ))}
    </nav>
  );
}

export function TenantSwitch({ tenants, current, action }: { tenants: { id: string; name: string }[]; current: string; action: (f: FormData) => void }) {
  const path = usePathname();
  if (tenants.length < 2) return <span className="kl">{tenants[0]?.name}</span>;
  return (
    <form action={action}>
      <input type="hidden" name="back" value={path} />
      <label htmlFor="tenant" className="kl" style={{ marginRight: 8 }}>Firma</label>
      <select id="tenant" name="tenant" defaultValue={current} onChange={(e) => e.currentTarget.form?.requestSubmit()}>
        {tenants.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select>
    </form>
  );
}
