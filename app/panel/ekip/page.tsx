import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { canImport, requireCtx } from "@/lib/auth";
import { Card, Table } from "@/components/ui";
import { PageHead } from "@/components/header";
import { changeRole, pendingInvites, removeMember, revokeInvite } from "./actions";
import { InviteForm, RoleSelect } from "./forms";
import { ResetLinkButton } from "./reset-form";

export const metadata: Metadata = { title: "Ekip" };
const ROLE = { owner: "Sahip", manager: "Yönetici", viewer: "İzleyici", field: "Saha personeli" } as const;
const fmt = (d: Date) => d.toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul" });

export default async function Team() {
  const ctx = await requireCtx();
  const [people, invites] = await Promise.all([
    db.select({ id: s.users.id, name: s.users.name, email: s.users.email, role: s.memberships.role })
      .from(s.memberships).innerJoin(s.users, eq(s.memberships.userId, s.users.id))
      .where(eq(s.memberships.tenantId, ctx.tenant.id)).orderBy(s.users.name),
    pendingInvites(ctx.tenant.id),
  ]);
  const owner = ctx.role === "owner";
  return (
    <>
      <PageHead title="Ekip" sub="Kullanıcılar, roller ve davetler" />
      <div className="r11">
        <Card title="Kullanıcılar" note="Sahip her şeyi yönetir. Yönetici veri yükler, bağlantı kurar, hedef girer ve davet gönderir. Saha personeli rakip fiyatı girer. İzleyici yalnızca görür.">
          <Table stack cols={[{ head: "Ad" }, { head: "E-posta" }, { head: "Rol" }, { head: "" }]}
            rows={people.map((p) => [
              p.name, p.email,
              owner && p.id !== ctx.user.id ? <RoleSelect key="r" userId={p.id} role={p.role} action={changeRole} /> : ROLE[p.role],
              owner && p.id !== ctx.user.id ? <div key="d">{p.role !== "owner" && <ResetLinkButton userId={p.id} />}<form action={removeMember}><input type="hidden" name="userId" value={p.id} /><button className="ghost" type="submit">Çıkar</button></form></div> : p.id === ctx.user.id ? <span className="hint">Siz</span> : null,
            ])} />
        </Card>
        <Card title="Kullanıcı davet et" note="Davet bağlantısını kişiye siz iletirsiniz. E-posta ile otomatik gönderim sonraki adımda eklenecek.">
          {canImport(ctx.role) ? <InviteForm canOwner={owner} /> : <p className="hint">Davet göndermek yöneticilere açık.</p>}
          <h2 style={{ marginTop: 22 }}>Bekleyen davetler</h2>
          <Table stack cols={[{ head: "E-posta" }, { head: "Rol" }, { head: "Son gün" }, { head: "" }]}
            rows={invites.map((i) => [i.email, ROLE[i.role], fmt(i.expiresAt), canImport(ctx.role) ? <form key="x" action={revokeInvite}><input type="hidden" name="id" value={i.id} /><button className="ghost" type="submit">İptal et</button></form> : null])} />
        </Card>
      </div>
    </>
  );
}
