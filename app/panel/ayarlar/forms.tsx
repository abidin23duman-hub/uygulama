"use client";
import { useActionState } from "react";
import { SectorPicker } from "@/components/sector-picker";
import { addFirm, deleteFirm, updateFirm, type DeleteFirmState, type FirmState } from "./actions";

export function FirmForm({ firm, city, sector, owner }: { firm: string; city: string; sector: string; owner: boolean }) {
  const [state, action, pending] = useActionState<FirmState, FormData>(updateFirm, {});
  const v = state.values ?? { firm, city, sector };
  return (
    <form action={action} className="file" key={JSON.stringify(state)}>
      <fieldset disabled={!owner} style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 12, minWidth: 0 }}>
        <div className="fgrid">
          <label>Firma adı<input id="st-firm" name="firm" defaultValue={v.firm} required /></label>
          <label>Şehir<input id="st-city" name="city" defaultValue={v.city} /></label>
        </div>
        <SectorPicker value={v.sector} />
        <div className="acts"><button type="submit" disabled={pending}>{pending ? "Kaydediliyor…" : "Kaydet"}</button></div>
      </fieldset>
      {state.error && <b className="dn" role="alert">{state.error}</b>}
      {state.ok && <b className="up" role="status" id="st-ok">{state.ok}</b>}
    </form>
  );
}

export function NewFirmForm() {
  const [state, action, pending] = useActionState<FirmState, FormData>(addFirm, {});
  const v = state.values ?? {};
  return (
    <form action={action} className="file" key={JSON.stringify(v)}>
      <div className="fgrid">
        <label>Firma adı<input id="nf-firm" name="firm" defaultValue={v.firm} required /></label>
        <label>Şehir<input id="nf-city" name="city" defaultValue={v.city} /></label>
      </div>
      <SectorPicker value={v.sector} name="sector" />
      <label className="check"><input name="demo" type="checkbox" defaultChecked={state.values ? v.demo === "on" : true} /><span>Örnek verilerle başla</span></label>
      <div className="acts"><button type="submit" disabled={pending}>{pending ? "Firma hazırlanıyor…" : "Firmayı oluştur"}</button></div>
      {state.error && <b className="dn" role="alert">{state.error}</b>}
    </form>
  );
}

export function DeleteFirmForm({ name }: { name: string }) {
  const [state, action, pending] = useActionState<DeleteFirmState, FormData>(deleteFirm, {});
  return (
    <form action={action} className="danger">
      <div className="fgrid">
        <label>Onay için firma adını yazın: <b>{name}</b><input id="df-name" name="confirmName" autoComplete="off" required /></label>
        <label>Şifreniz<input id="df-password" name="password" type="password" autoComplete="current-password" required /></label>
      </div>
      {state.error && <b className="dn" role="alert" id="df-err">{state.error}</b>}
      <div className="acts"><button type="submit" disabled={pending} id="df-btn">{pending ? "Siliniyor…" : "Firmayı ve tüm verilerini sil"}</button></div>
    </form>
  );
}
