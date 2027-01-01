import { requireCtx } from "@/lib/auth";
import { addDays, todayTR } from "@/lib/dates";
import { channelWord, sectorOf } from "@/lib/sectors";

const tr = (n: number) => n.toLocaleString("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Firmanın sektörüne göre kanal ve örnek adlarıyla satış yükleme şablonu. */
export async function GET(req: Request) {
  const { tenant } = await requireCtx();
  const tur = new URL(req.url).searchParams.get("tur");
  if (tur === "alacak" || tur === "stok") {
    const csv = tur === "alacak"
      ? "müşteri;0-30;31-60;61-90;90+\r\nÖrnek Market;12.500,00;4.000,00;0,00;1.250,00"
      : `ürün;parti;son kullanma tarihi;miktar;tutar\r\nÖrnek Ürün;P-001;${addDays(todayTR(), 45)};120;3.600,00`;
    return new Response("\uFEFF" + csv, {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="pusula-${tur}-sablonu.csv"` },
    });
  }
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
