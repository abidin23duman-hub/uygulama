"use client";
import { useActionState, useState } from "react";
import { createConnector, deleteConnector, rotateKey, type ConnectorState } from "./connector-actions";

export type ConnectorRow = { id: string; erp: string; name: string; keyPrefix: string; settings: Record<string, string>; lastSeen: string | null; lastSync: string | null; lastError: string | null };
const ERP_NAME: Record<string, string> = { logo: "Logo (Tiger, Go3)", mikro: "Mikro", netsis: "Netsis" };

function KeyBox({ state, apiUrl, erp, settings }: { state: ConnectorState; apiUrl: string; erp?: string; settings?: Record<string, string> }) {
  const [copied, setCopied] = useState(false);
  if (!state.key) return null;
  const cfg = JSON.stringify({ apiUrl, apiKey: state.key, erp: erp ?? "logo", ...(settings && Object.keys(settings).length ? { logo: settings } : {}) }, null, 2);
  return (
    <div className="keybox" role="status">
      <b>{state.name} için API anahtarı oluşturuldu. Bu anahtar yalnızca şimdi gösterilir.</b>
      <code>{state.key}</code>
      <p className="hint">Bağlayıcının <code>config.json</code> dosyasına bu satırları ekleyin (SQL bağlantı bilgilerini sunucuda siz doldurursunuz):</p>
      <pre>{cfg}</pre>
      <button type="button" className="ghost" onClick={() => navigator.clipboard?.writeText(cfg).then(() => setCopied(true), () => setCopied(false))}>{copied ? "Kopyalandı" : "Ayarları kopyala"}</button>
    </div>
  );
}

export function NewConnector({ apiUrl }: { apiUrl: string }) {
  const [state, action, pending] = useActionState<ConnectorState, FormData>(createConnector, {});
  const [erp, setErp] = useState("logo");
  const [firma, setFirma] = useState("1"), [donem, setDonem] = useState("1");
  return (
    <form action={action} className="file">
      <div className="fgrid">
        <label>ERP<select id="erp" name="erp" value={erp} onChange={(e) => setErp(e.target.value)}><option value="logo">Logo (Tiger, Go3)</option><option value="mikro">Mikro</option><option value="netsis">Netsis</option></select></label>
        <label>Bağlantı adı<input id="cname" name="name" defaultValue="Merkez ERP" required /></label>
        {erp === "logo" && <>
          <label>Firma no<input id="firma" name="firma" inputMode="numeric" value={firma} onChange={(e) => setFirma(e.target.value)} /></label>
          <label>Dönem no<input id="donem" name="donem" inputMode="numeric" value={donem} onChange={(e) => setDonem(e.target.value)} /></label>
        </>}
      </div>
      <div className="acts"><button type="submit" disabled={pending}>{pending ? "Oluşturuluyor…" : "Bağlantı oluştur"}</button></div>
      {state.error && <b className="dn">{state.error}</b>}
      <KeyBox state={state} apiUrl={apiUrl} erp={erp} settings={erp === "logo" ? { firma: firma.padStart(3, "0"), donem: donem.padStart(2, "0") } : undefined} />
    </form>
  );
}

export function ConnectorItem({ c, apiUrl, canEdit }: { c: ConnectorRow; apiUrl: string; canEdit: boolean }) {
  const [state, action, pending] = useActionState<ConnectorState, FormData>(rotateKey, {});
  const status = c.lastError ? <span className="chip bad">Hata</span> : c.lastSync ? <span className="chip ok">Çalışıyor</span> : <span className="chip warn">Kurulum bekleniyor</span>;
  return (
    <div className="int">
      <h3>{c.name}</h3>
      <p>{ERP_NAME[c.erp]}{c.settings.firma ? `, firma ${c.settings.firma}, dönem ${c.settings.donem}` : ""}. Anahtar {c.keyPrefix}…</p>
      <p>Son eşitleme: {c.lastSync ?? "henüz yok"}{c.lastSeen && !c.lastSync ? ` · son temas ${c.lastSeen}` : ""}</p>
      {c.lastError && <p className="dn">{c.lastError}</p>}
      <div>{status}</div>
      {canEdit && (
        <div className="acts">
          <form action={action}><input type="hidden" name="id" value={c.id} /><button className="ghost" type="submit" disabled={pending}>Yeni anahtar üret</button></form>
          <form action={deleteConnector}><input type="hidden" name="id" value={c.id} /><button className="ghost" type="submit">Kaldır</button></form>
        </div>
      )}
      <KeyBox state={state} apiUrl={apiUrl} erp={c.erp} settings={c.settings} />
    </div>
  );
}
