"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import { AiText } from "@/components/ai";
import { askQuestion } from "./actions";

type Item = { q: string; a?: string; error?: string };

export function Chat({ suggestions }: { suggestions: string[] }) {
  const [items, setItems] = useState<Item[]>([]);
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [items, pending]);

  const send = (q: string) => {
    q = q.trim();
    if (!q || pending) return;
    const history = items.filter((i) => i.a).map((i) => ({ q: i.q, a: i.a as string }));
    setItems((v) => [...v, { q }]);
    setText("");
    start(async () => {
      const r = await askQuestion(q, history).catch(() => ({ ok: false as const, error: "Bağlantı hatası. Lütfen tekrar deneyin." }));
      setItems((v) => v.map((it, i) => (i === v.length - 1 ? (r.ok ? { ...it, a: r.answer } : { ...it, error: r.error }) : it)));
    });
  };

  return (
    <div>
      <div className="chat" aria-live="polite">
        {items.map((it, i) => (
          <div key={i} style={{ display: "contents" }}>
            <div className="q">{it.q}</div>
            {it.a ? <div className="a"><AiText text={it.a} /></div> : it.error ? <div className="a err">{it.error}</div> : <div className="a"><span className="dots">Verileriniz inceleniyor</span></div>}
          </div>
        ))}
        <div ref={end} />
      </div>
      {!items.length && (
        <div className="sugg">
          {suggestions.map((s) => <button key={s} type="button" onClick={() => send(s)}>{s}</button>)}
        </div>
      )}
      <form className="ask" onSubmit={(e) => { e.preventDefault(); send(text); }}>
        <label htmlFor="q" className="sr">Sorunuz</label>
        <textarea id="q" value={text} maxLength={1000} placeholder="Ör. Bu ay en çok hangi müşterinin ödemesi gecikti?"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(text); } }} />
        <button type="submit" disabled={pending || !text.trim()}>Sor</button>
      </form>
    </div>
  );
}
