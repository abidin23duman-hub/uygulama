"use client";
import { useEffect, useState, useTransition } from "react";
import type { Comment } from "@/lib/ai/insights";
import { getComment, type CommentResult } from "./yorum-actions";

const KIND = { iyi: "ok", dikkat: "warn", kotu: "bad" } as const;
const time = (iso: string) => new Intl.DateTimeFormat("tr-TR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul" }).format(new Date(iso));

export function DailyComment({ initial, canRefresh }: { initial: { comment: Comment; at: string } | null; canRefresh: boolean }) {
  const [res, setRes] = useState<CommentResult | null>(initial ? { ok: true, ...initial } : null);
  const [pending, start] = useTransition();
  const [note, setNote] = useState<string | null>(null);
  const load = (refresh: boolean) => start(async () => {
    const r = await getComment(refresh).catch(() => ({ ok: false as const, error: "Bağlantı hatası. Sayfayı yenileyin." }));
    // Yenileme başarısız olursa eski yorumu koru
    setRes((old) => (!r.ok && old?.ok ? old : r));
    if (!r.ok && refresh) setNote(r.error);
  });
  useEffect(() => { if (!initial) load(false); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (!res) return <p className="hint"><span className="dots">Bugünün yorumu hazırlanıyor</span></p>;
  if (!res.ok) return <p className="hint">{res.error}</p>;
  const c = res.comment;
  return (
    <div>
      <p style={{ margin: "0 0 10px", fontWeight: 700 }}>{c.ozet}</p>
      <ul className="alerts">
        {c.maddeler.map((m, i) => <li key={i} className={KIND[m.tur]}><div><span style={{ color: "var(--ink)", fontSize: 14 }}>{m.metin}</span></div></li>)}
      </ul>
      {c.oneri && <p style={{ margin: "12px 0 0" }}><b>Bugün için öneri:</b> {c.oneri}</p>}
      <div className="acts">
        <span className="hint">{time(res.at)} itibarıyla. Yapay zekâ yorumudur, hata içerebilir.</span>
        {canRefresh && <button type="button" className="ghost" disabled={pending} onClick={() => { setNote(null); load(true); }}>{pending ? "Yenileniyor…" : "Yenile"}</button>}
      </div>
      {note && <p className="hint" role="status">{note}</p>}
    </div>
  );
}
