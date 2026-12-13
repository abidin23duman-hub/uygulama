"use client";
import { useState, useTransition } from "react";
import { DOC_LABELS, type DocKind } from "@/lib/doc-kinds";
import { readDoc, saveDoc } from "./actions";

type Product = { id: string; name: string };
type Row = Record<string, string | number | boolean | null>;
type Form = Record<string, string | number | boolean | Row[]>;

const MAX_SIDE = 2000;

/** Fotoğrafı tarayıcıda küçültüp JPEG'e çevirir: yükleme hızlanır, sunucu sınırına takılmaz. */
async function prepare(file: File): Promise<{ media: "image/jpeg" | "application/pdf"; data: string }> {
  const toB64 = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1] ?? ""); r.onerror = rej; r.readAsDataURL(b); });
  if (file.type === "application/pdf") return { media: "application/pdf", data: await toB64(file) };
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, MAX_SIDE / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("görüntü"))), "image/jpeg", 0.85));
  return { media: "image/jpeg", data: await toB64(blob) };
}

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const str = (v: unknown) => (typeof v === "string" ? v : "");
/** Türkçe sayı girişi: "1.250,50" → 1250.5 */
const parseNum = (v: string) => { const t = v.trim().replace(/\s/g, ""); const n = Number(/,/.test(t) ? t.replace(/\./g, "").replace(",", ".") : t); return Number.isFinite(n) ? n : 0; };

function toForm(kind: DocKind, d: Record<string, unknown>, products: Product[], today: string): Form {
  const byName = new Map(products.map((p) => [p.name, p.id]));
  const pid = (r: Record<string, unknown>) => byName.get(str(r.eslesen_urun)) ?? "";
  const rows = (k: string) => (Array.isArray(d[k]) ? (d[k] as Record<string, unknown>[]) : []);
  const date = (v: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(str(v)) ? str(v) : "");
  switch (kind) {
    case "fatura": return { belge_no: str(d.belge_no), tarih: date(d.tarih) || today, tedarikci: str(d.tedarikci), vade: date(d.vade), genel_toplam: num(d.genel_toplam), odeme_ekle: !!date(d.vade), kalemler: rows("kalemler").map((r) => ({ aciklama: str(r.aciklama), productId: pid(r), miktar: num(r.miktar), tutar: num(r.tutar) })) };
    case "irsaliye": return { belge_no: str(d.belge_no), tarih: date(d.tarih) || today, musteri: str(d.musteri), teslim_alan: str(d.teslim_alan), imzali: !!d.imzali, kalemler: rows("kalemler").map((r) => ({ aciklama: str(r.aciklama), productId: pid(r), miktar: num(r.miktar) })) };
    case "cek": return { tur: d.tur === "senet" ? "senet" : "cek", yon: "alinan", banka: str(d.banka), cek_no: str(d.cek_no), taraf: str(d.kesideci) || str(d.lehdar), vade: date(d.vade), tutar: num(d.tutar), para_birimi: str(d.para_birimi) || "TL" };
    case "rakip": return { rakip: str(d.rakip), nokta: str(d.nokta), tarih: date(d.tarih) || today, fiyatlar: rows("fiyatlar").map((r) => ({ aciklama: str(r.aciklama), productId: pid(r), fiyat: num(r.fiyat) })) };
  }
}

function toPayload(kind: DocKind, f: Form) {
  const rows = (k: string) => (f[k] as Row[]).map((r) => ({ ...r, productId: r.productId || null }));
  if (kind === "fatura") return { ...f, kalemler: rows("kalemler") };
  if (kind === "irsaliye") return { ...f, kalemler: rows("kalemler") };
  if (kind === "rakip") return { ...f, fiyatlar: rows("fiyatlar") };
  const { para_birimi: _, ...rest } = f;
  return rest;
}

export function Reader({ kinds, today }: { kinds: DocKind[]; today: string }) {
  const [kind, setKind] = useState<DocKind>(kinds[0]);
  const [file, setFile] = useState<File | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [notes, setNotes] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const reset = () => { setForm(null); setFile(null); setNotes(""); };
  const read = () => start(async () => {
    if (!file) return;
    setMsg(null);
    if (file.size > 25 * 1024 * 1024 || (file.type === "application/pdf" && file.size > 3.5 * 1024 * 1024)) { setMsg({ ok: false, text: "Dosya çok büyük. PDF en fazla 3,5 MB olabilir." }); return; }
    let prepared;
    try { prepared = await prepare(file); } catch { setMsg({ ok: false, text: "Dosya açılamadı. Fotoğraf (JPEG, PNG) ya da PDF seçin." }); return; }
    const r = await readDoc(kind, prepared.media, prepared.data).catch(() => ({ ok: false as const, error: "Bağlantı hatası. Lütfen tekrar deneyin." }));
    if (!r.ok) { setMsg({ ok: false, text: r.error }); return; }
    setProducts(r.products);
    setNotes(str(r.data.notlar));
    setForm(toForm(kind, r.data, r.products, today));
  });
  const save = () => start(async () => {
    if (!form) return;
    const r = await saveDoc(kind, toPayload(kind, form)).catch(() => ({ ok: false as const, error: "Bağlantı hatası. Lütfen tekrar deneyin." }));
    if (r.ok) { setMsg({ ok: true, text: r.message }); reset(); } else setMsg({ ok: false, text: r.error });
  });

  const set = (k: string, v: string | number | boolean) => setForm((f) => (f ? { ...f, [k]: v } : f));
  const setRow = (list: string, i: number, k: string, v: string | number) => setForm((f) => (f ? { ...f, [list]: (f[list] as Row[]).map((r, j) => (j === i ? { ...r, [k]: v } : r)) } : f));
  const delRow = (list: string, i: number) => setForm((f) => (f ? { ...f, [list]: (f[list] as Row[]).filter((_, j) => j !== i) } : f));

  const text = (k: string, label: string, type = "text") => (
    <label>{label}<input type={type} value={str(form?.[k])} onChange={(e) => set(k, e.target.value)} /></label>
  );
  const money = (k: string, label: string) => (
    <label>{label}<input inputMode="decimal" defaultValue={num(form?.[k]) ? String(num(form?.[k])).replace(".", ",") : ""} onChange={(e) => set(k, parseNum(e.target.value))} /></label>
  );
  const items = (list: string, cols: { k: string; label: string }[]) => {
    const rows = (form?.[list] as Row[]) ?? [];
    if (!rows.length) return <p className="hint">Belgede kalem okunamadı.</p>;
    return (
      <div className="docrows">
        {rows.map((r, i) => (
          <div key={i} className="docrow">
            <div className="hint" title={str(r.aciklama)}>{str(r.aciklama) || `Satır ${i + 1}`}</div>
            <label>Ürün
              <select value={str(r.productId)} onChange={(e) => setRow(list, i, "productId", e.target.value)}>
                <option value="">{list === "fiyatlar" ? "Eşleştirin (yoksa kaydedilmez)" : "Eşleşmedi"}</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </label>
            {cols.map((c) => (
              <label key={c.k}>{c.label}<input inputMode="decimal" defaultValue={num(r[c.k]) ? String(num(r[c.k])).replace(".", ",") : ""} onChange={(e) => setRow(list, i, c.k, parseNum(e.target.value))} /></label>
            ))}
            <button type="button" className="ghost" onClick={() => delRow(list, i)} aria-label={`Satır ${i + 1} sil`}>Sil</button>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div>
      {!form && (
        <div className="file">
          <fieldset className="sectors">
            <legend>Belge türü</legend>
            {kinds.map((k) => (
              <label key={k}><input type="radio" name="kind" checked={kind === k} onChange={() => setKind(k)} /><span>{DOC_LABELS[k].label}<small>{DOC_LABELS[k].hint}</small></span></label>
            ))}
          </fieldset>
          <label className="kl" htmlFor="docfile">Fotoğraf çekin ya da dosya seçin (fotoğraf veya PDF)</label>
          <input id="docfile" type="file" accept="image/*,application/pdf" capture="environment" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setMsg(null); }} />
          <div className="acts">
            <button type="button" disabled={!file || pending} onClick={read}>{pending ? <span className="dots">Okunuyor</span> : "Belgeyi oku"}</button>
          </div>
        </div>
      )}
      {form && (
        <div className="file">
          <p style={{ margin: 0 }}><b>{DOC_LABELS[kind].label}</b>: okunan bilgileri kontrol edin, gerekirse düzeltin. Onaylamadan hiçbir şey kaydedilmez.</p>
          {notes && <p className="banner warn" style={{ margin: 0 }}>Not: {notes}</p>}
          <div className="fgrid">
            {kind === "fatura" && <>{text("tedarikci", "Tedarikçi")}{text("belge_no", "Fatura no")}{text("tarih", "Fatura tarihi", "date")}{text("vade", "Vade", "date")}{money("genel_toplam", "Genel toplam (KDV dahil)")}</>}
            {kind === "irsaliye" && <>{text("musteri", "Müşteri")}{text("belge_no", "İrsaliye no")}{text("tarih", "Tarih", "date")}{text("teslim_alan", "Teslim alan")}</>}
            {kind === "cek" && <>
              <label>Tür<select value={str(form.tur)} onChange={(e) => set("tur", e.target.value)}><option value="cek">Çek</option><option value="senet">Senet</option></select></label>
              <label>Yön<select value={str(form.yon)} onChange={(e) => set("yon", e.target.value)}><option value="alinan">Alınan (müşteriden)</option><option value="verilen">Verilen (tedarikçiye)</option></select></label>
              {text("taraf", "Karşı taraf")}{text("banka", "Banka")}{text("cek_no", "Çek / senet no")}{text("vade", "Vade", "date")}{money("tutar", "Tutar (TL)")}
            </>}
            {kind === "rakip" && <>{text("rakip", "Rakip firma / marka")}{text("nokta", "Market / nokta")}{text("tarih", "Tarih", "date")}</>}
          </div>
          {kind === "cek" && str(form.para_birimi) && !/^(TL|TRY|₺)$/i.test(str(form.para_birimi)) && <p className="banner warn" style={{ margin: 0 }}>Belge {str(form.para_birimi)} cinsinden. Tutarı TL karşılığı olarak girin.</p>}
          {kind === "fatura" && <>
            <label className="check"><input type="checkbox" checked={!!form.odeme_ekle} onChange={(e) => set("odeme_ekle", e.target.checked)} />Vadedeki ödemeyi nakit takvimine ekle</label>
            <h3 style={{ margin: "6px 0 0", fontSize: 16 }}>Kalemler (KDV hariç)</h3>
            {items("kalemler", [{ k: "miktar", label: "Miktar" }, { k: "tutar", label: "Tutar (₺)" }])}
          </>}
          {kind === "irsaliye" && <>
            <label className="check"><input type="checkbox" checked={!!form.imzali} onChange={(e) => set("imzali", e.target.checked)} />Teslim alındı imzası / kaşesi var</label>
            <h3 style={{ margin: "6px 0 0", fontSize: 16 }}>Kalemler</h3>
            {items("kalemler", [{ k: "miktar", label: "Miktar" }])}
          </>}
          {kind === "rakip" && <><h3 style={{ margin: "6px 0 0", fontSize: 16 }}>Fiyatlar</h3>{items("fiyatlar", [{ k: "fiyat", label: "Fiyat (₺)" }])}</>}
          <div className="acts">
            <button type="button" disabled={pending} onClick={save}>{pending ? "Kaydediliyor…" : "Onayla ve kaydet"}</button>
            <button type="button" className="ghost" disabled={pending} onClick={() => { reset(); setMsg(null); }}>Vazgeç</button>
          </div>
        </div>
      )}
      {msg && <p className={msg.ok ? "msg up" : "msg err"} role="status">{msg.text}</p>}
    </div>
  );
}
