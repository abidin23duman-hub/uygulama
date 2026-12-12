"use client";
import Link from "next/link";
import { useActionState } from "react";
import { requestDemo, type DemoState } from "./demo-actions";
import { ERP_OPTIONS } from "@/lib/demo-request";

export function DemoForm({ sectors }: { sectors: { id: string; label: string }[] }) {
  const [state, action, pending] = useActionState<DemoState, FormData>(requestDemo, {});
  if (state.ok) return (
    <div className="okbox" role="status">
      <h3 style={{ margin: "0 0 6px" }}>Talebiniz alındı, teşekkürler</h3>
      <p style={{ margin: 0, color: "var(--mute)" }}>Bir iş günü içinde sizi arayıp size uygun bir demo saati belirleyeceğiz. Beklemek istemezseniz panele hemen <Link href="/kayit">ücretsiz deneme</Link> ile girebilirsiniz.</p>
    </div>
  );
  const v = state.values ?? {};
  return (
    <form action={action} className="dform" noValidate>
      <div className="fgrid">
        <label>Adınız soyadınız<input name="name" autoComplete="name" required defaultValue={v.name} /></label>
        <label>Firma<input name="company" autoComplete="organization" required defaultValue={v.company} /></label>
      </div>
      <div className="fgrid">
        <label>E-posta<input name="email" type="email" autoComplete="email" required defaultValue={v.email} /></label>
        <label>Telefon<input name="phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="05xx xxx xx xx" required defaultValue={v.phone} /></label>
      </div>
      <div className="fgrid">
        <label>Sektör<select name="sector" defaultValue={v.sector ?? ""}><option value="">Seçin</option>{sectors.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
        <label>Kullandığınız ERP<select name="erp" defaultValue={v.erp ?? ""}><option value="">Seçin</option>{ERP_OPTIONS.map((e) => <option key={e}>{e}</option>)}</select></label>
        <label>Şehir<input name="city" autoComplete="address-level1" defaultValue={v.city} /></label>
      </div>
      <div className="fgrid" style={{ gridTemplateColumns: "1fr" }}>
        <label>Notunuz (isteğe bağlı)<textarea name="message" placeholder="Örneğin: 3 depomuz var, en çok nakit ve vade takibinde zorlanıyoruz." defaultValue={v.message} /></label>
      </div>
      <div className="hp" aria-hidden="true"><label>Web sitesi<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      <label className="check" style={{ display: "flex", gap: 10, alignItems: "flex-start", fontSize: 14 }}>
        <input type="checkbox" name="kvkk" required style={{ flex: "none", width: 20, height: 20, marginTop: 2 }} />
        <span>Bilgilerimin demo görüşmesi için işlenmesine ilişkin <Link href="/gizlilik" target="_blank">aydınlatma metnini</Link> okudum.</span>
      </label>
      {state.error && <p className="err" role="alert">{state.error}</p>}
      <button className="btn pri lg" type="submit" disabled={pending}>{pending ? "Gönderiliyor..." : "Demo talebini gönder"}</button>
    </form>
  );
}
