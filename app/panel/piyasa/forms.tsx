"use client";
import { useActionState } from "react";
import { addPrice, importPrices, type PriceState } from "./actions";

export function PriceEntry({ products, today, competitors, point }: { products: { id: string; name: string }[]; today: string; competitors: string[]; point: string }) {
  const [state, action, pending] = useActionState<PriceState, FormData>(addPrice, {});
  const k = state.keep ?? {};
  return (
    <form action={action} className="file" key={state.ok ?? state.error ?? "ilk"}>
      <div className="fgrid">
        <label>Ürün<select id="pr-product" name="productId" defaultValue={k.productId ?? ""} required>
          <option value="" disabled>Seçin</option>
          {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select></label>
        <label>Fiyat (₺)<input id="pr-price" name="price" inputMode="decimal" placeholder="529,90" defaultValue={k.price ?? ""} required /></label>
        <label>Rakip firma veya marka<input id="pr-comp" name="competitor" list="rakipler" defaultValue={k.competitor ?? ""} required /></label>
        <label>{point}<input id="pr-store" name="store" defaultValue={k.store ?? ""} /></label>
        <label>Tarih<input id="pr-date" name="observedOn" type="date" max={today} defaultValue={k.observedOn || today} required /></label>
      </div>
      <datalist id="rakipler">{competitors.map((c) => <option key={c} value={c} />)}</datalist>
      <div className="acts"><button type="submit" disabled={pending}>{pending ? "Kaydediliyor…" : "Fiyatı kaydet"}</button>
        {state.ok && <b className="up" role="status">{state.ok}</b>}{state.error && <b className="dn" id="pr-err">{state.error}</b>}</div>
    </form>
  );
}

export function PriceUpload({ point }: { point: string }) {
  const [state, action, pending] = useActionState<PriceState, FormData>(importPrices, {});
  return (
    <form action={action} className="file">
      <label htmlFor="pr-file" className="kl">Excel (.xlsx) veya CSV. Sütunlar: tarih, ürün (ad veya stok kodu), rakip, {point.split(" /")[0].replace(/^Rakip /, "").toLocaleLowerCase("tr-TR")}, fiyat</label>
      <input id="pr-file" name="file" type="file" accept=".xlsx,.csv,.txt" required />
      <div className="acts"><button type="submit" disabled={pending}>{pending ? "Yükleniyor…" : "Yükle"}</button></div>
      <div className="msg" role="status">{state.ok && <b className="up">{state.ok}</b>}{state.error && <b className="dn">{state.error}</b>}</div>
      {!!state.errors?.length && <ul className="errlist">{state.errors.map((e) => <li key={e.line}>Satır {e.line}: {e.reason}</li>)}</ul>}
    </form>
  );
}
