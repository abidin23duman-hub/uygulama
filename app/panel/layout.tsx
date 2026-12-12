import Link from "next/link";
import { requireCtx } from "@/lib/auth";
import { logout, switchTenant } from "../actions";
import { Nav, TenantSwitch } from "./nav";
import { sectorOf } from "@/lib/sectors";
import { isAdminEmail } from "@/lib/demo-request";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireCtx({ allowLocked: true });
  return (
    <div className="app">
      <aside>
        <div className="brand">
          <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="12.5" fill="none" stroke="#e4ece2" strokeWidth="2" /><path d="M14 4l3.2 10L14 24l-3.2-10z" fill="#ff6c50" /><path d="M14 14l3.2 0L14 24z" fill="#b3321f" /></svg>
          Pusula
        </div>
        <Nav billing={!ctx.app} admin={isAdminEmail(ctx.user.email)} />
      </aside>
      <main>
        <div className="top">
          <div className="tl"><span className="kl">{ctx.tenant.name}{ctx.tenant.city ? `, ${ctx.tenant.city}` : ""} · {sectorOf(ctx.tenant.sector).label}</span></div>
          <div className="tr">
            <TenantSwitch tenants={ctx.tenants} current={ctx.tenant.id} action={switchTenant} />
            <form action={logout}><button className="ghost" type="submit" title={ctx.user.email}>Çıkış ({ctx.user.name.split(" ")[0]})</button></form>
          </div>
        </div>
        {ctx.access.state === "trial" && ctx.access.daysLeft <= 14 && (
          <div className="banner warn" role="status">Deneme sürenizin bitmesine {ctx.access.daysLeft} gün kaldı.{!ctx.app && ctx.role === "owner" && <> <Link href="/panel/abonelik">Abone olun</Link></>}</div>
        )}
        {ctx.access.state === "grace" && (
          <div className="banner bad" role="alert">Abonelik ödemesi alınamadı. Panel {ctx.access.daysLeft} gün içinde kapanacak.{!ctx.app && ctx.role === "owner" && <> <Link href="/panel/abonelik">Ödeme bilgilerini kontrol edin</Link></>}</div>
        )}
        {children}
      </main>
    </div>
  );
}
