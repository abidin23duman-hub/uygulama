import Link from "next/link";
import type { ReactNode } from "react";
import type { AiGate } from "@/lib/ai/config";

/** Yapay zekâ kapalıyken gösterilen açıklama: plan uygun değil ya da anahtar tanımlı değil. */
export function AiOff({ gate, owner, app }: { gate: Exclude<AiGate, { ok: true }>; owner: boolean; app: boolean }) {
  if (gate.reason === "plan") {
    return (
      <p className="hint">
        Yapay zekâ özellikleri Profesyonel ve Kurumsal paketlerde yer alır.
        {owner && !app && <> <Link href="/panel/abonelik">Paketi yükseltin</Link></>}
      </p>
    );
  }
  return <p className="hint">Yapay zekâ özellikleri henüz etkinleştirilmedi. Sistem yöneticisinin yapay zekâ anahtarını tanımlaması gerekiyor.</p>;
}

/** Model cevabındaki basit biçimleri (satır, "- " madde, **kalın**) güvenli şekilde gösterir. */
export function AiText({ text }: { text: string }) {
  const bold = (line: string): ReactNode[] => line.split(/(\*\*[^*]+\*\*)/g).map((p, i) => (p.startsWith("**") && p.endsWith("**") ? <b key={i}>{p.slice(2, -2)}</b> : p));
  const blocks: ReactNode[] = [];
  let list: string[] = [];
  const flush = () => { if (list.length) blocks.push(<ul key={blocks.length}>{list.map((l, i) => <li key={i}>{bold(l)}</li>)}</ul>); list = []; };
  for (const raw of text.split("\n")) {
    const line = raw.trim();
    const m = line.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/);
    if (m) { list.push(m[1]); continue; }
    flush();
    if (line) blocks.push(<p key={blocks.length}>{bold(line.replace(/^#+\s*/, ""))}</p>);
  }
  flush();
  return <div className="aitext">{blocks}</div>;
}
