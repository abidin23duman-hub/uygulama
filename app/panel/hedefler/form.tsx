"use client";
import { useActionState, useState } from "react";
import { saveTargets, type TargetState } from "./actions";

export type MonthRow = { month: string; label: string; lastYear: number; actual: number | null; target: number | null; past: boolean };
const nf = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
const short = (v: number) => (v >= 1e6 ? new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 }).format(v / 1e6) + " mn ₺" : nf.format(v) + " ₺");

export function TargetsForm({ rows, editable }: { rows: MonthRow[]; editable: boolean }) {
  const [state, action, pending] = useActionState<TargetState, FormData>(saveTargets, {});
  const [growth, setGrowth] = useState("40");
  // Değerler state'te tutulur; kayıt hatasında girilenler kaybolmaz.
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(rows.map((r) => [r.month, r.target != null ? nf.format(r.target) : ""])));
  const fill = (onlyEmpty: boolean) => {
    const g = Number(growth.replace(",", ".")) / 100;
    if (!Number.isFinite(g)) return;
    setVals((v) => {
      const n = { ...v };
      for (const r of rows) {
        if (r.past || !r.lastYear || (onlyEmpty && n[r.month]?.trim())) continue;
        n[r.month] = nf.format(Math.round((r.lastYear * (1 + g)) / 1e4) * 1e4);
      }
      return n;
    });
  };
  return (
    <form action={action}>
      {editable && (
        <div className="acts" style={{ marginBottom: 12 }}>
          <label className="kl" htmlFor="growth">Geçen yıla göre büyüme %</label>
          <input id="growth" value={growth} onChange={(e) => setGrowth(e.target.value)} inputMode="decimal" className="num-in" style={{ width: 90 }} />
          <button type="button" className="ghost" onClick={() => fill(true)}>Boş ayları doldur</button>
          <button type="button" className="ghost" onClick={() => fill(false)}>Hepsini yeniden hesapla</button>
        </div>
      )}
      <div className="scroll">
        <table className="stack mid">
          <thead><tr><th>Ay</th><th className="n">Geçen yıl</th><th className="n">Gerçekleşen</th><th className="n">Hedef (₺)</th><th className="n">Hedefe göre</th></tr></thead>
          <tbody>
            {rows.map((r) => {
              const pct = r.actual != null && r.target && r.past ? r.actual / r.target - 1 : null;
              const done = !r.past && r.actual != null && r.target ? r.actual / r.target : null;
              return (
                <tr key={r.month}>
                  <td data-l="Ay">{r.label}</td>
                  <td className="n" data-l="Geçen yıl">{r.lastYear ? short(r.lastYear) : "—"}</td>
                  <td className="n" data-l="Gerçekleşen">{r.actual != null ? short(r.actual) : "—"}</td>
                  <td className="n" data-l="Hedef (₺)">
                    {editable
                      ? <input name={"t_" + r.month} aria-label={`${r.label} hedefi`} value={vals[r.month] ?? ""} onChange={(e) => setVals((v) => ({ ...v, [r.month]: e.target.value }))} inputMode="decimal" className="num-in" placeholder={r.lastYear && !r.past ? nf.format(Math.round((r.lastYear * 1.4) / 1e4) * 1e4) : ""} />
                      : r.target != null ? short(r.target) : "—"}
                  </td>
                  <td className="n" data-l="Hedefe göre">{done != null ? <span className="hint">{"%" + new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 }).format(done * 100)} tamamlandı</span> : pct == null ? "—" : <b className={pct >= 0 ? "up" : "dn"}>{(pct < 0 ? "−" : "+") + "%" + new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 }).format(Math.abs(pct * 100))}</b>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {editable && <div className="acts"><button type="submit" disabled={pending}>{pending ? "Kaydediliyor…" : "Hedefleri kaydet"}</button>
        {state.ok && <b className="up" role="status">{state.ok}</b>}{state.error && <b className="dn" id="t-err" role="alert">{state.error}</b>}</div>}
    </form>
  );
}
