"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/panel", label: "Günün özeti", icon: "M3 12h4l3-8 4 16 3-8h4" },
  { href: "/panel/asistan", label: "Asistan", icon: "M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z" },
  { href: "/panel/satis", label: "Satış", icon: "M4 20V10M10 20V4M16 20v-7M22 20H2" },
  { href: "/panel/finans", label: "Finans", icon: "M3 7h18v12H3zM3 11h18M7 15h3" },
  { href: "/panel/stok", label: "Stok", icon: "M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9" },
  { href: "/panel/piyasa", label: "Piyasa", icon: "M3 17l6-6 4 4 8-8M15 7h6v6" },
  { href: "/panel/tahmin", label: "Akıllı tahmin", icon: "M3 3v18h18M7 15l4-4 3 3 6-6M17 8h3v3" },
  { href: "/panel/belge", label: "Belge okuma", icon: "M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9zM14 3v6h6M8 13h8M8 17h5" },
  { href: "/panel/hedefler", label: "Hedefler", icon: "M12 22a10 10 0 100-20 10 10 0 000 20zM12 18a6 6 0 100-12 6 6 0 000 12zM12 14a2 2 0 100-4 2 2 0 000 4z" },
  { href: "/panel/ekip", label: "Ekip", icon: "M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM22 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8" },
  { href: "/panel/veri", label: "Veri kaynakları", icon: "M12 3c5 0 8 1.5 8 3s-3 3-8 3-8-1.5-8-3 3-3 8-3zM4 6v12c0 1.5 3 3 8 3s8-1.5 8-3V6M4 12c0 1.5 3 3 8 3s8-1.5 8-3" },
  { href: "/panel/ayarlar", label: "Firma ayarları", icon: "M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" },
];

const ACCOUNT = { href: "/panel/hesap", label: "Hesabım", icon: "M20 21a8 8 0 10-16 0M12 13a4 4 0 100-8 4 4 0 000 8z" };
const ADMIN = { href: "/panel/talepler", label: "Demo talepleri", icon: "M4 4h16v12H5.2L4 17.2zM8 9h8M8 12h5" };
const BILLING = { href: "/panel/abonelik", label: "Abonelik", icon: "M2 7h20v12H2zM2 11h20M6 15h4" };

export function Nav({ billing = true, admin = false }: { billing?: boolean; admin?: boolean }) {
  const path = usePathname();
  return (
    <nav>
      {[...ITEMS, ...(billing ? [BILLING] : []), ACCOUNT, ...(admin ? [ADMIN] : [])].map((i) => (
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
