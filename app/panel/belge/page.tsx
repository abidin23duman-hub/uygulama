import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { requireCtx } from "@/lib/auth";
import { aiGate, dailyLimit } from "@/lib/ai/config";
import { canReadDoc, DOC_KINDS, DOC_LABELS, type DocKind } from "@/lib/doc-kinds";
import { fmtDay, todayTR } from "@/lib/dates";
import { tlc } from "@/lib/format";
import { Card, Table } from "@/components/ui";
import { PageHead } from "@/components/header";
import { AiOff } from "@/components/ai";
import { Reader } from "./reader";

export const metadata: Metadata = { title: "Belge okuma" };
export const maxDuration = 90;

export default async function Documents() {
  const ctx = await requireCtx();
  const gate = aiGate(ctx.tenant, ctx.access);
  const kinds = DOC_KINDS.filter((k) => canReadDoc(ctx.role, k));
  const recent = await db.select({ kind: s.documents.kind, summary: s.documents.summary, docDate: s.documents.docDate, amount: s.documents.amount, createdAt: s.documents.createdAt, user: s.users.name })
    .from(s.documents).leftJoin(s.users, eq(s.documents.createdBy, s.users.id))
    .where(eq(s.documents.tenantId, ctx.tenant.id)).orderBy(desc(s.documents.createdAt)).limit(15);
  const limit = dailyLimit("belge");
  return (
    <>
      <PageHead title="Belge okuma" sub="Fatura, irsaliye, çek ve fiyat etiketinden otomatik veri girişi" />
      <Card title="Belge okut" className="mb" note={`Fotoğraf yapay zekâ ile okunur, siz onaylayınca kaydedilir. Görüntünün kendisi saklanmaz.${limit ? ` Firma başına günde ${limit} belge.` : ""}`}>
        {!gate.ok ? <AiOff gate={gate} owner={ctx.role === "owner"} app={ctx.app} />
          : kinds.length ? <Reader kinds={kinds} today={todayTR()} />
          : <p className="hint">Belge okutmak için yönetici ya da saha personeli yetkisi gerekir.</p>}
      </Card>
      <Card title="Son kaydedilen belgeler">
        <Table stack cols={[{ head: "Tür" }, { head: "Belge" }, { head: "Tarih", num: true }, { head: "Tutar", num: true }, { head: "Kaydeden" }]}
          rows={recent.map((r) => [DOC_LABELS[r.kind as DocKind]?.label ?? r.kind, r.summary, r.docDate ? fmtDay(r.docDate) : "—", r.amount ? tlc(r.amount) : "—", r.user ?? "—"])} />
      </Card>
    </>
  );
}
