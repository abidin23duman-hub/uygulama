"use client";
import { useActionState, useEffect, useRef } from "react";
import type { Plan } from "@/lib/plans";
import { startCheckout, type CheckoutState } from "./actions";

const tl = (n: number) => n.toLocaleString("tr-TR") + " ₺";

/** iyzico ödeme formu: dönen HTML'deki betikler elle çalıştırılır (innerHTML betik çalıştırmaz). */
function IyzicoForm({ html }: { html: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const tmp = document.createElement("div");
    tmp.innerHTML = html;
    tmp.querySelectorAll("script").forEach((old) => {
      const sc = document.createElement("script");
      for (const a of Array.from(old.attributes)) sc.setAttribute(a.name, a.value);
      sc.text = old.text;
      box.appendChild(sc);
    });
  }, [html]);
  return <div ref={ref}><div id="iyzipay-checkout-form" className="responsive" /></div>;
}

export function CheckoutForm({ plans, current, info, testMode }: { plans: Plan[]; current: string; info: Record<string, string>; testMode: boolean }) {
  const [state, action, pending] = useActionState<CheckoutState, FormData>(startCheckout, {});
  if (state.checkout) return <IyzicoForm html={state.checkout} />;
  const v = state.values ?? { ...info, plan: current };
  return (
    <form action={action} key={JSON.stringify(v)} style={{ display: "grid", gap: 16 }}>
      <fieldset className="plans">
        <legend>Plan</legend>
        {plans.map((p) => (
          <label key={p.id}>
            <input type="radio" name="plan" value={p.id} defaultChecked={v.plan === p.id} required />
            <span>
              <b>{p.name}</b>
              <em>{tl(p.price)}<small> / ay + KDV</small></em>
              {p.note && <small>{p.note}</small>}
              <ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
            </span>
          </label>
        ))}
      </fieldset>
      <div className="fgrid">
        <label>Ad<input id="b-name" name="name" defaultValue={v.name} autoComplete="given-name" required /></label>
        <label>Soyad<input id="b-surname" name="surname" defaultValue={v.surname} autoComplete="family-name" required /></label>
        <label>Cep telefonu<input id="b-phone" name="phone" defaultValue={v.phone} inputMode="tel" placeholder="05xx xxx xx xx" autoComplete="tel" required /></label>
        <label>Fatura unvanı<input id="b-company" name="company" defaultValue={v.company} autoComplete="organization" required /></label>
        <label>VKN veya TCKN<input id="b-tax" name="taxId" defaultValue={v.taxId} inputMode="numeric" required /></label>
        <label>Vergi dairesi<input id="b-taxoffice" name="taxOffice" defaultValue={v.taxOffice} required /></label>
        <label>Şehir<input id="b-city" name="city" defaultValue={v.city} autoComplete="address-level2" required /></label>
      </div>
      <div className="fgrid"><label>Fatura adresi<input id="b-address" name="address" defaultValue={v.address} autoComplete="street-address" required /></label></div>
      {state.error && <b className="dn" role="alert" id="b-err">{state.error}</b>}
      <div className="acts">
        <button type="submit" disabled={pending}>{pending ? "Ödeme formu hazırlanıyor…" : "Ödemeye geç"}</button>
        <span className="hint">{testMode ? "Test modu: gerçek ödeme alınmaz." : "Kart bilgileri iyzico'nun güvenli formunda girilir; her ay otomatik yenilenir, istediğiniz zaman iptal edilir."}</span>
      </div>
    </form>
  );
}
