"use client";
import { useEffect, useState, useTransition } from "react";
import type { Advice } from "@/lib/ai/insights";
import { getAdvice, type AdviceResult } from "./actions";

const time = (iso: string) => new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" }).format(new Date(iso));

export function AdviceList({ initial, canRefresh }: { initial: { advice: Advice; at: string } | null; canRefresh: boolean }) {
  const [res, setRes] = useState<AdviceResult | null>(initial ? { ok: true, ...initial } : null);
  const [note, setNote] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const load = (refresh: boolean) => start(async () => {
    const r = await getAdvice(refresh).catch(() => ({ ok: false as const, error: "Bağlantı hatası. Sayfayı yenileyin." }));
    setRes((old) => (!r.ok && old?.ok ? old : r));
    if (!r.ok && refresh) setNote(r.error);
  });
  useEffect(() => { if (!initial) load(false); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!res) return <p className="hint"><span className="dots">Öneriler hazırlanıyor</span></p>;
  if (!res.ok) return <p className="hint">{res.error}</p>;
  return (
    <div>
      <ul className="alerts">
        {res.advice.maddeler.map((m, i) => <li key={i} className={m.oncelik === "yuksek" ? "bad" : "warn"}><div><b>{m.baslik}</b><span>{m.metin}</span></div></li>)}
      </ul>
      <div className="acts">
        <span className="hint">{time(res.at)} itibarıyla. Yapay zekâ önerisidir, hata içerebilir.</span>
        {canRefresh && <button type="button" className="ghost" disabled={pending} onClick={() => { setNote(null); load(true); }}>{pending ? "Yenileniyor…" : "Yenile"}</button>}
      </div>
      {note && <p className="hint" role="status">{note}</p>}
    </div>
  );
}
