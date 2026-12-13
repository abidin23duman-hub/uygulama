"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema as s } from "@/db";
import { requireCtx } from "@/lib/auth";
import { aiGate } from "@/lib/ai/config";
import { AiError, userMessage } from "@/lib/ai/client";
import { MEDIA, readDocument, type Media } from "@/lib/ai/documents";
import { reserve } from "@/lib/ai/usage";
import { canReadDoc, DOC_KINDS, type DocKind } from "@/lib/doc-kinds";
import { tl } from "@/lib/format";

export type ReadResult = { ok: true; data: Record<string, unknown>; products: { id: string; name: string }[] } | { ok: false; error: string };

const MAX_BYTES = 3.5 * 1024 * 1024;

export async function readDoc(kind: DocKind, media: Media, base64: string): Promise<ReadResult> {
  const ctx = await requireCtx();
  if (!DOC_KINDS.includes(kind)) return { ok: false, error: "Belge türü geçersiz." };
  if (!canReadDoc(ctx.role, kind)) return { ok: false, error: "Bu belge türü için yetkiniz yok." };
  const gate = aiGate(ctx.tenant, ctx.access);
  if (!gate.ok) return { ok: false, error: gate.reason === "plan" ? "Belge okuma Profesyonel ve Kurumsal paketlerde kullanılabilir." : "Yapay zekâ özellikleri henüz etkinleştirilmedi." };
  if (!MEDIA.includes(media)) return { ok: false, error: "Yalnızca fotoğraf (JPEG, PNG, WebP) veya PDF yükleyebilirsiniz." };
  if (typeof base64 !== "string" || !base64 || base64.length * 0.75 > MAX_BYTES) return { ok: false, error: "Dosya çok büyük (en fazla 3,5 MB)." };
  try {
    if (!(await reserve(ctx.tenant.id, "belge"))) throw new AiError("limit", "Firmanızın bugünkü belge okuma sınırı doldu.");
    const r = await readDocument(ctx.tenant, kind, media, base64);
    return { ok: true, data: r.data as Record<string, unknown>, products: r.products };
  } catch (e) {
    return { ok: false, error: userMessage(e) };
  }
}

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tarih GG.AA.YYYY olarak girilmeli").refine((v) => !Number.isNaN(Date.parse(v)), "Tarih geçersiz");
const optDate = z.union([date, z.literal("")]);
const pid = z.string().uuid().nullable();
const amt = z.number().finite().min(0).max(1e12);

const SAVE = {
  fatura: z.object({
    belge_no: z.string().max(80), tarih: date, tedarikci: z.string().trim().min(1, "Tedarikçi adı gerekli").max(200), vade: optDate,
    kalemler: z.array(z.object({ aciklama: z.string().max(300), productId: pid, miktar: amt, tutar: amt })).max(300),
    genel_toplam: amt, odeme_ekle: z.boolean(),
  }),
  irsaliye: z.object({
    belge_no: z.string().max(80), tarih: date, musteri: z.string().trim().min(1, "Müşteri adı gerekli").max(200), teslim_alan: z.string().max(200), imzali: z.boolean(),
    kalemler: z.array(z.object({ aciklama: z.string().max(300), productId: pid, miktar: amt })).max(300),
  }),
  cek: z.object({
    tur: z.enum(["cek", "senet"]), yon: z.enum(["alinan", "verilen"]), banka: z.string().max(120), cek_no: z.string().max(80),
    taraf: z.string().trim().min(1, "Karşı taraf gerekli").max(200), vade: date, tutar: amt.refine((v) => v > 0, "Tutar gerekli"),
  }),
  rakip: z.object({
    rakip: z.string().trim().min(1, "Rakip adı gerekli").max(120), nokta: z.string().max(200), tarih: date,
    fiyatlar: z.array(z.object({ aciklama: z.string().max(300), productId: pid, fiyat: amt })).max(300),
  }),
};

export type SaveResult = { ok: true; message: string } | { ok: false; error: string };

export async function saveDoc(kind: DocKind, payload: unknown): Promise<SaveResult> {
  const ctx = await requireCtx();
  if (!DOC_KINDS.includes(kind) || !canReadDoc(ctx.role, kind)) return { ok: false, error: "Bu belge türü için yetkiniz yok." };
  const parsed = SAVE[kind].safeParse(payload);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Bilgiler eksik ya da hatalı." };
  const tid = ctx.tenant.id;
  // Ürün kimlikleri yalnızca bu firmanın ürünlerinden olabilir
  const own = new Set((await db.select({ id: s.products.id }).from(s.products).where(eq(s.products.tenantId, tid))).map((p) => p.id));
  const okPid = (id: string | null) => (id && own.has(id) ? id : null);
  const base = { tenantId: tid, kind, createdBy: ctx.user.id };
  try {
    let message = "";
    await db.transaction(async (tx) => {
      if (kind === "fatura") {
        const d = parsed.data as z.infer<typeof SAVE.fatura>;
        const lines = d.kalemler.filter((k) => k.tutar > 0);
        if (lines.length) await tx.insert(s.purchases).values(lines.map((k) => ({ tenantId: tid, date: d.tarih, supplier: d.tedarikci, productId: okPid(k.productId), qty: k.miktar, amount: k.tutar })));
        const pay = d.odeme_ekle && d.vade && d.genel_toplam > 0;
        if (pay) await tx.insert(s.cashItems).values({ tenantId: tid, dueDate: d.vade, party: d.tedarikci, kind: "havale", amount: -d.genel_toplam });
        await tx.insert(s.documents).values({ ...base, docDate: d.tarih, party: d.tedarikci, amount: d.genel_toplam, summary: `${d.tedarikci} faturası${d.belge_no ? " " + d.belge_no : ""}, ${lines.length} kalem`, data: d });
        message = `${lines.length} kalem alış kaydına eklendi${pay ? `, ${tl(d.genel_toplam)} ödeme takvimine yazıldı` : ""}.`;
      } else if (kind === "irsaliye") {
        const d = parsed.data as z.infer<typeof SAVE.irsaliye>;
        await tx.insert(s.documents).values({ ...base, docDate: d.tarih, party: d.musteri, summary: `${d.musteri} teslimatı${d.belge_no ? " " + d.belge_no : ""}, ${d.imzali ? "imzalı" : "imzasız"}`, data: d });
        message = `Teslimat kaydedildi${d.imzali ? " (imzalı)" : ""}.`;
      } else if (kind === "cek") {
        const d = parsed.data as z.infer<typeof SAVE.cek>;
        const kindDb = d.yon === "alinan" ? "alinan_cek" : "verilen_cek";
        const word = d.tur === "cek" ? "çek" : "senet";
        await tx.insert(s.cashItems).values({ tenantId: tid, dueDate: d.vade, party: `${d.taraf} (${word}${d.cek_no ? " " + d.cek_no : ""})`, kind: kindDb, amount: d.yon === "alinan" ? d.tutar : -d.tutar });
        await tx.insert(s.documents).values({ ...base, docDate: d.vade, party: d.taraf, amount: d.tutar, summary: `${d.yon === "alinan" ? "Alınan" : "Verilen"} ${word}, ${d.taraf}`, data: d });
        message = `${d.yon === "alinan" ? "Alınan" : "Verilen"} ${word} çek-senet takibine eklendi.`;
      } else {
        const d = parsed.data as z.infer<typeof SAVE.rakip>;
        const rows = d.fiyatlar.filter((f) => okPid(f.productId) && f.fiyat > 0);
        if (!rows.length) throw new AiError("input", "Kaydetmek için en az bir fiyatı bir ürünle eşleştirin.");
        await tx.insert(s.competitorPrices).values(rows.map((f) => ({ tenantId: tid, productId: okPid(f.productId) as string, competitor: d.rakip, store: d.nokta || null, price: f.fiyat, observedOn: d.tarih, enteredBy: ctx.user.id })));
        await tx.insert(s.documents).values({ ...base, docDate: d.tarih, party: d.rakip, summary: `${d.rakip} fiyatları${d.nokta ? ", " + d.nokta : ""}, ${rows.length} ürün`, data: d });
        const skipped = d.fiyatlar.length - rows.length;
        message = `${rows.length} rakip fiyatı kaydedildi${skipped ? `, eşleşmeyen ${skipped} satır atlandı` : ""}.`;
      }
    });
    revalidatePath("/panel", "layout");
    return { ok: true, message };
  } catch (e) {
    if (e instanceof AiError) return { ok: false, error: e.message };
    console.error("[belge] kayıt hatası", e);
    return { ok: false, error: "Kayıt sırasında hata oluştu. Lütfen tekrar deneyin." };
  }
}
