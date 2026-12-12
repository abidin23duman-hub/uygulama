"use client";
import Link from "next/link";
import { useActionState } from "react";
import { SectorPicker } from "@/components/sector-picker";
import { register, type RegisterState } from "./actions";

export function RegisterForm() {
  const [state, action, pending] = useActionState<RegisterState, FormData>(register, {});
  const v = state.values ?? {};
  return (
    <form action={action} className="authbox wide" key={JSON.stringify(v)}>
      <h1>Firmanızı oluşturun</h1>
      <p className="hint">Sektörünüzü seçin; kanal adları, ekranlar ve örnek veriler ona göre hazırlanır. Sonradan değiştirebilirsiniz.</p>
      <div className="fgrid">
        <label>Firma adı<input id="firm" name="firm" defaultValue={v.firm} autoComplete="organization" required /></label>
        <label>Şehir<input id="city" name="city" defaultValue={v.city} autoComplete="address-level2" /></label>
      </div>
      <SectorPicker value={v.sector} />
      <div className="fgrid">
        <label>Adınız soyadınız<input id="name" name="name" defaultValue={v.name} autoComplete="name" required /></label>
        <label>E-posta<input id="email" name="email" type="email" defaultValue={v.email} autoComplete="username" required /></label>
        <label>Şifre (en az 8 karakter)<input id="password" name="password" type="password" autoComplete="new-password" required /></label>
        <label>Şifre tekrar<input id="password2" name="password2" type="password" autoComplete="new-password" required /></label>
      </div>
      <label className="check"><input id="demo" name="demo" type="checkbox" defaultChecked={state.values ? v.demo === "on" : true} /><span>Sektörüme uygun örnek verilerle başla. Panelin nasıl çalıştığını görmek için; kendi verinizi yüklemeden önce Firma ayarlarından tek tuşla silinir.</span></label>
      <p className="hint">Firmayı oluşturarak <Link href="/kosullar" target="_blank">Kullanım koşulları</Link>nı kabul etmiş olursunuz. Kişisel verilerinizin nasıl işlendiği <Link href="/gizlilik" target="_blank">Aydınlatma metni</Link>nde anlatılır.</p>
      {state.error && <p className="err" role="alert">{state.error}</p>}
      <button type="submit" disabled={pending}>{pending ? "Firma hazırlanıyor…" : "Firmayı oluştur"}</button>
      <p className="hint">Hesabınız var mı? <Link href="/giris">Giriş yapın</Link></p>
    </form>
  );
}
