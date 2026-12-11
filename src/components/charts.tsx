"use client";
import { useEffect, useRef, useState } from "react";

const esc = (v: unknown) => String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const nf0 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const FORMATS = {
  tl: (v: number) => (Math.abs(v) >= 1e6 ? nf1.format(v / 1e6) + " mn" : Math.abs(v) >= 1e3 ? nf0.format(v / 1e3) + " bin" : nf0.format(v)),
  pct: (v: number) => "%" + nf0.format(v * 100),
  num: (v: number) => nf1.format(v),
};
export type Fmt = keyof typeof FORMATS;

function ticks(lo: number, hi: number, n: number) {
  const span = hi - lo || Math.abs(hi) || 1, raw = span / n, p = 10 ** Math.floor(Math.log10(raw));
  const st = [1, 2, 2.5, 5, 10].map((m) => m * p).find((s) => s >= raw)!;
  const a = Math.floor(lo / st) * st, b = Math.ceil(hi / st) * st, o: number[] = [];
  for (let v = a; v <= b + st / 2; v += st) o.push(+v.toFixed(6));
  return o;
}

function useSize() {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return { ref, ...size };
}

export type Series = { values: (number | null)[]; color: string; width?: number; dash?: string; area?: boolean; dot?: boolean; endLabel?: boolean };

export function LineChart(props: {
  labels: string[]; series: Series[]; fmt: Fmt; zero?: boolean; hline?: number;
  annotate?: { index: number; value: number; text: string }; small?: boolean; label: string;
}) {
  const { ref, w: W, h: H } = useSize();
  const f = FORMATS[props.fmt];
  let g = "";
  if (W > 0) {
    const nr = W < 520, L = nr ? 46 : 62, R = nr ? 14 : 96, T = 16, B = 28, n = props.labels.length;
    const all = props.series.flatMap((s) => s.values.filter((v): v is number => v != null));
    if (props.hline != null) all.push(props.hline);
    const tk = ticks(props.zero ? Math.min(0, ...all) : Math.min(...all), Math.max(...all), nr ? 3 : 4);
    const lo = tk[0], hi = tk[tk.length - 1];
    const x = (i: number) => L + (W - L - R) * (n < 2 ? 0 : i / (n - 1));
    const y = (v: number) => T + (H - T - B) * (1 - (v - lo) / (hi - lo || 1));
    for (const v of tk) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" class="ax">${esc(f(v))}</text>`;
    const step = Math.max(1, Math.ceil(n / (nr ? 4 : 7)));
    for (let i = 0; i < n; i += step) g += `<text x="${x(i)}" y="${H - 6}" text-anchor="middle" class="ax">${esc(props.labels[i])}</text>`;
    if (props.hline != null) g += `<line x1="${L}" x2="${W - R}" y1="${y(props.hline)}" y2="${y(props.hline)}" stroke="var(--ink)" stroke-dasharray="5 4" opacity=".6"/>`;
    const ends: { y: number; c: string; t: string }[] = [];
    for (const s of props.series) {
      let p = "", on = false, fi = -1, li = -1;
      s.values.forEach((v, i) => {
        if (v == null) { on = false; return; }
        if (fi < 0) fi = i;
        li = i;
        p += (on ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1);
        on = true;
      });
      if (li < 0) continue;
      const lv = s.values[li] as number;
      if (s.area) g += `<path d="${p}L${x(li)} ${y(Math.max(lo, 0))}L${x(fi)} ${y(Math.max(lo, 0))}Z" fill="${s.color}" opacity=".13"/>`;
      g += `<path d="${p}" fill="none" stroke="${s.color}" stroke-width="${s.width ?? 2}" ${s.dash ? `stroke-dasharray="${s.dash}"` : ""} stroke-linejoin="round" stroke-linecap="round"/>`;
      if (s.dot) g += `<circle cx="${x(li)}" cy="${y(lv)}" r="5" fill="${s.color}" stroke="var(--bg)" stroke-width="2"/><text x="${x(li) - 8}" y="${y(lv) - 12}" text-anchor="end" class="ev">${esc(f(lv))}</text>`;
      else if (li === n - 1 && !nr && s.endLabel !== false) ends.push({ y: y(lv), c: s.color, t: f(lv) });
    }
    ends.sort((a, b) => a.y - b.y);
    for (let i = 1; i < ends.length; i++) if (ends[i].y - ends[i - 1].y < 18) ends[i].y = ends[i - 1].y + 18;
    for (const e of ends) g += `<text x="${W - R + 8}" y="${e.y + 4}" class="ev" style="fill:${e.c}">${esc(e.t)}</text>`;
    if (props.annotate) {
      const a = props.annotate, ax = x(a.index), ay = y(a.value), left = ax > W / 2;
      g += `<circle cx="${ax}" cy="${ay}" r="5" fill="none" stroke="var(--ink)" stroke-width="2"/><text x="${ax + (left ? -10 : 10)}" y="${ay + 22}" text-anchor="${left ? "end" : "start"}" class="ev">${esc(a.text)}</text>`;
    }
  }
  return (
    <div ref={ref} className={props.small ? "fig s" : "fig"}>
      <svg role="img" aria-label={props.label} dangerouslySetInnerHTML={{ __html: g }} />
    </div>
  );
}

export function ColumnChart(props: { labels: string[]; values: number[]; line?: number[]; muted?: boolean[]; fmt: Fmt; small?: boolean; label: string }) {
  const { ref, w: W, h: H } = useSize();
  const f = FORMATS[props.fmt];
  let g = "";
  if (W > 0 && props.values.length) {
    const nr = W < 520, L = nr ? 46 : 62, R = 12, T = 12, B = 28, n = props.values.length;
    const tk = ticks(0, Math.max(...props.values, ...(props.line ?? [])), nr ? 3 : 4), hi = tk[tk.length - 1];
    const bw = (W - L - R) / n, y = (v: number) => T + (H - T - B) * (1 - v / (hi || 1));
    for (const v of tk) g += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end" class="ax">${esc(f(v))}</text>`;
    props.values.forEach((v, i) => {
      const c = props.muted?.[i] ? "color-mix(in srgb,var(--acc) 35%,var(--bg))" : "var(--acc)";
      g += `<rect x="${L + i * bw + bw * 0.15}" y="${y(v)}" width="${bw * 0.7}" height="${Math.max(0, y(0) - y(v))}" rx="2" fill="${c}"/>`;
    });
    if (props.line) {
      let p = "";
      props.line.forEach((v, i) => (p += (i ? "L" : "M") + (L + i * bw + bw / 2).toFixed(1) + " " + y(v).toFixed(1)));
      g += `<path d="${p}" fill="none" stroke="var(--ly)" stroke-width="2"/>`;
    }
    const step = Math.max(1, Math.ceil(n / (nr ? 4 : 8)));
    for (let i = n - 1; i >= 0; i -= step) g += `<text x="${L + i * bw + bw / 2}" y="${H - 6}" text-anchor="middle" class="ax">${esc(props.labels[i])}</text>`;
  }
  return (
    <div ref={ref} className={props.small ? "fig s" : "fig"}>
      <svg role="img" aria-label={props.label} dangerouslySetInnerHTML={{ __html: g }} />
    </div>
  );
}
