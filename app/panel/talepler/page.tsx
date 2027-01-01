import { notFound } from "next/navigation";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { demoRequests } from "@/db/schema";
import { requireCtx } from "@/lib/auth";
import { isAdminEmail } from "@/lib/demo-request";
import { sectorOf } from "@/lib/sectors";
import { toggleDemoStatus } from "./actions";
import { SupportResetForm } from "./reset-form";

export const dynamic = "force-dynamic";

export default async function Talepler() {
  const ctx = await requireCtx({ allowLocked: true });
  if (!isAdminEmail(ctx.user.email)) notFound();
  const rows = await db.select().from(demoRequests).orderBy(desc(demoRequests.createdAt)).limit(500);
  const fresh = rows.filter((r) => r.status === "yeni").length;
  const fmt = new Intl.DateTimeFormat("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" });
  return (
    <>
      <h1>Demo talepleri</h1>
      <p className="hint">Tanıtım sitesindeki formdan gelen talepler. Yalnızca ADMIN_EMAILS listesindeki kullanıcılar görür. {fresh} yeni talep var.</p>
      <div className="card">
        {rows.length === 0 ? <p className="note">Henüz talep yok.</p> : (
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead><tr><th>Tarih</th><th>Kişi ve firma</th><th>İletişim</th><th>Sektör / ERP / şehir</th><th>Not</th><th>Durum</th></tr></thead>
              <tbody>{rows.map((r) => (
                <tr key={r.id} style={r.status === "yeni" ? { fontWeight: 600 } : { color: "var(--mute)" }}>
                  <td style={{ whiteSpace: "nowrap" }}>{fmt.format(r.createdAt)}</td>
                  <td>{r.name}<br /><span className="kl">{r.company}</span></td>
                  <td><a href={`mailto:${r.email}`}>{r.email}</a><br /><a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`}>{r.phone}</a></td>
                  <td>{r.sector ? sectorOf(r.sector).label : "-"}<br /><span className="kl">{[r.erp, r.city].filter(Boolean).join(" · ") || "-"}</span></td>
                  <td style={{ maxWidth: 320, fontWeight: 400 }}>{r.message || "-"}</td>
                  <td><form action={toggleDemoStatus}><input type="hidden" name="id" value={r.id} /><button className="ghost" type="submit">{r.status === "yeni" ? "Görüşüldü yap" : "Görüşüldü ✓"}</button></form></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </div>
      <div className="card">
        <h2>Şifresini unutan kullanıcı</h2>
        <p className="hint">Bağlantıyı göndermeden önce karşınızdakinin hesabın sahibi olduğundan emin olun (kayıtlı telefonundan arayın).</p>
        <SupportResetForm />
      </div>
    </>
  );
}
