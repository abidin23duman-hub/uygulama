import { requireCtx } from "@/lib/auth";
import { addDays, todayTR } from "@/lib/dates";
import { channelWord, sectorOf } from "@/lib/sectors";

const tr = (n: number) => n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Firmanın sektörüne göre kanal ve örnek adlarıyla satış yükleme şablonu. */
export async function GET() {
  const { tenant } = await requireCtx();
  const sec = sectorOf(tenant.sector), d = addDays(todayTR(), -1);
  const pick = (ch: "zincir" | "yerel" | "horeca", i: number) => {
    const cust = sec.demo.customers.find((c) => c[1] === ch)![0];
    const [prod, price, margin] = sec.demo.products[i % sec.demo.products.length];
    const amount = price * [240, 36, 18][["zincir", "yerel", "horeca"].indexOf(ch)];
    return `${d};${sec.channels[ch]};${tr(amount)};${cust};${prod};${tr(amount * (1 - margin))}`;
  };
  const body = [
    `tarih;${channelWord(sec).toLocaleLowerCase("tr-TR")};tutar;${sec.party.one.toLocaleLowerCase("tr-TR")};ürün;maliyet`,
    pick("zincir", 0), pick("yerel", 1), pick("horeca", 2),
  ].join("\r\n");
  return new Response("﻿" + body, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="pusula-satis-sablonu.csv"' },
  });
}
