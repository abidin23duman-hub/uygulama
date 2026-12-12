import type { Metadata } from "next";
import Link from "next/link";
import { requireCtx } from "@/lib/auth";
import { soleOwnedFirms } from "@/lib/account";
import { Card } from "@/components/ui";
import { PageHead } from "@/components/header";
import { LegalLinks } from "@/components/legal-links";
import { DeleteAccountForm } from "./forms";

export const metadata: Metadata = { title: "Hesabım" };

export default async function Account() {
  const ctx = await requireCtx({ allowLocked: true });
  const firms = await soleOwnedFirms(ctx.user.id);
  const blocking = firms.filter((f) => f.otherMembers > 0), solo = firms.filter((f) => f.otherMembers === 0);
  return (
    <>
      <PageHead title="Hesabım" sub={ctx.user.email} />
      <div className="r11">
        <Card title="Bilgileriniz">
          <p style={{ margin: 0, lineHeight: 1.8 }}>Ad soyad: <b>{ctx.user.name}</b><br />E-posta: <b>{ctx.user.email}</b><br />Üye olduğunuz firmalar: {ctx.tenants.map((t) => t.name).join(", ")}</p>
          <LegalLinks className="mt" />
        </Card>
        <Card title="Hesabı sil" note="Hesabınız, üyelikleriniz ve oturumlarınız kalıcı olarak silinir. Firma verileri firmada kalır; girdiğiniz kayıtlarda adınız görünmez.">
          {blocking.length > 0 && <p className="dn" style={{ fontWeight: 600 }} id="del-blocked">Sahibi olduğunuz ve başka kullanıcıları bulunan firmalar var: {blocking.map((f) => f.name).join(", ")}. Hesabınızı silmeden önce Ekip ekranından başka birine sahip rolü verin veya <Link href="/panel/ayarlar">Firma ayarları</Link>ndan firmayı silin.</p>}
          {solo.length > 0 && <p className="note" id="del-solo">Tek kullanıcısı olduğunuz şu firmalar da tüm verileriyle birlikte silinir, varsa abonelikleri iptal edilir: <b>{solo.map((f) => f.name).join(", ")}</b>.</p>}
          <DeleteAccountForm blocked={blocking.length > 0} />
        </Card>
      </div>
    </>
  );
}
