import type { Metadata } from "next";
import { and, between, eq, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { canImport, requireCtx } from "@/lib/auth";
import { addDays, todayTR } from "@/lib/dates";
import { AYLAR } from "@/lib/format";
import { Card } from "@/components/ui";
import { PageHead } from "@/components/header";
import { TargetsForm, type MonthRow } from "./form";

export const metadata: Metadata = { title: "Hedefler" };

function shiftMonth(ym: string, n: number) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}

export default async function Targets() {
  const ctx = await requireCtx();
  const tid = ctx.tenant.id, today = todayTR(), cur = today.slice(0, 7);
  const months = Array.from({ length: 12 }, (_, i) => shiftMonth(cur, i - 2));
  const from = shiftMonth(months[0], -12) + "-01", to = addDays(shiftMonth(months[11], 1) + "-01", -1);
  const [totals, targets] = await Promise.all([
    db.select({ m: sql<string>`to_char(${s.sales.date}, 'YYYY-MM')`, v: sql<string>`sum(${s.sales.amount})` })
      .from(s.sales).where(and(eq(s.sales.tenantId, tid), between(s.sales.date, from, to)))
      .groupBy(sql`to_char(${s.sales.date}, 'YYYY-MM')`),
    db.select().from(s.targets).where(eq(s.targets.tenantId, tid)),
  ]);
  const tot = new Map(totals.map((t) => [t.m, Number(t.v)]));
  const tgt = new Map(targets.map((t) => [t.month, t.amount]));
  const rows: MonthRow[] = months.map((m) => {
    const [y, mo] = m.split("-").map(Number);
    return {
      month: m, label: `${AYLAR[mo - 1]} ${y}`, lastYear: tot.get(shiftMonth(m, -12)) ?? 0,
      actual: m <= cur ? tot.get(m) ?? 0 : null, target: tgt.get(m) ?? null, past: m < cur,
    };
  });
  return (
    <>
      <PageHead title="Hedefler" sub="Aylık ciro hedefleri" />
      <Card title="Aylık ciro hedefleri" note="Hedefler Günün özeti ekranındaki ay gidişatı ve ay sonu tahmininde kullanılır. Hedef girilmeyen aylarda geçen yılın %42 fazlası varsayılır. Tutarları 1.250.000 veya 1250000 biçiminde yazabilirsiniz.">
        <TargetsForm rows={rows} editable={canImport(ctx.role)} />
      </Card>
    </>
  );
}
