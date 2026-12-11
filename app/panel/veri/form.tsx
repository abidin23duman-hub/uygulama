"use client";
import { useActionState } from "react";
import { importSales, type ImportState } from "./actions";

export function ImportForm({ allowed }: { allowed: boolean }) {
  const [state, action, pending] = useActionState<ImportState, FormData>(importSales, {});
  if (!allowed) return <p className="hint">Veri yükleme yalnızca firma sahibi ve yöneticilere açık.</p>;
  return (
    <form action={action} className="file">
      <label htmlFor="file" className="kl">Excel (.xlsx) veya CSV dosyası</label>
      <input id="file" name="file" type="file" accept=".xlsx,.csv,.txt" required />
      <div className="acts">
        <button type="submit" disabled={pending}>{pending ? "Yükleniyor…" : "Yükle"}</button>
        <a href="/panel/veri/sablon" className="hint">Şablonu indir (CSV)</a>
      </div>
      <div className="msg" role="status">
        {state.ok && <b className="up">{state.ok}</b>}
        {state.error && <b className="dn">{state.error}</b>}
      </div>
      {!!state.errors?.length && (
        <ul className="errlist">{state.errors.map((e) => <li key={e.line}>Satır {e.line}: {e.reason}</li>)}</ul>
      )}
    </form>
  );
}
