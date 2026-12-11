import type { ReactNode } from "react";
import { delta } from "@/lib/format";

export function Kpi({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="kpi">
      <div className="kl">{label}</div>
      <div className="kv">{value}</div>
      {sub && <div className="ks">{sub}</div>}
    </div>
  );
}

/** Değişim yüzdesi; inverse=true ise artış kötü (ör. maliyet) kabul edilir. */
export function Delta({ v, inverse }: { v: number; inverse?: boolean }) {
  const good = v >= 0 !== !!inverse;
  return <b className={good ? "up" : "dn"}>{delta(v)}</b>;
}

export function Chip({ kind, children }: { kind: "ok" | "warn" | "bad"; children: ReactNode }) {
  return <span className={`chip ${kind}`}>{children}</span>;
}

export function Card({ title, note, children, className }: { title: ReactNode; note?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={"card " + (className ?? "")}>
      <h2>{title}</h2>
      {note && <p className="note">{note}</p>}
      {children}
    </section>
  );
}

export function Legend({ items }: { items: { name: string; color: string; dashed?: boolean }[] }) {
  return (
    <div className="lg">
      {items.map((i) => (
        <span key={i.name}>
          <i className={i.dashed ? "d" : ""} style={{ background: i.color }} />
          {i.name}
        </span>
      ))}
    </div>
  );
}

export function Bars({ rows, max }: { rows: { label: string; value: number; display: ReactNode; color?: string }[]; max?: number }) {
  const m = max ?? Math.max(...rows.map((r) => r.value), 0);
  return (
    <div className="bars">
      {rows.map((r) => (
        <div className="br" key={r.label}>
          <span className="bl" title={r.label}>{r.label}</span>
          <span className="bt"><i style={{ width: `${Math.min(100, Math.max(1, m ? (r.value / m) * 100 : 0))}%`, background: r.color ?? "var(--acc)" }} /></span>
          <span className="bv">{r.display}</span>
        </div>
      ))}
    </div>
  );
}

export type Col = { head: string; num?: boolean };
export function Table({ cols, rows, stack }: { cols: Col[]; rows: ReactNode[][]; stack?: boolean }) {
  return (
    <div className="scroll">
      <table className={stack ? "stack" : undefined}>
        <thead>
          <tr>{cols.map((c) => <th key={c.head} className={c.num ? "n" : undefined}>{c.head}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((cell, j) => <td key={j} className={cols[j].num ? "n" : undefined} data-l={cols[j].head}>{cell}</td>)}
            </tr>
          ))}
          {!rows.length && <tr><td colSpan={cols.length} className="empty">Kayıt yok.</td></tr>}
        </tbody>
      </table>
    </div>
  );
}
