import type { Metadata } from "next";
import { requireCtx } from "@/lib/auth";
import { aiGate, dailyLimit } from "@/lib/ai/config";
import { sectorOf } from "@/lib/sectors";
import { Card } from "@/components/ui";
import { PageHead } from "@/components/header";
import { AiOff } from "@/components/ai";
import { Chat } from "./chat";

export const metadata: Metadata = { title: "Asistan" };
// Araç çağrıları birkaç tur sürebilir
export const maxDuration = 120;

export default async function Assistant() {
  const ctx = await requireCtx();
  const gate = aiGate(ctx.tenant, ctx.access);
  const sec = sectorOf(ctx.tenant.sector);
  const party = sec.party.one.toLocaleLowerCase("tr-TR");
  const suggestions = [
    sec.modules.alacak ? `Ödemesi en çok geciken 5 ${party} hangisi?` : `Bu ay en çok satış yapan ${sec.party.one.toLocaleLowerCase("tr-TR")} hangisi?`,
    "Bu ayın satışı geçen yılın aynı dönemine göre nasıl?",
    "Son 30 günde cirosu en çok düşen ürünler hangileri?",
    "Önümüzdeki 2 haftada nakit sıkışması var mı?",
    ...(sec.modules.skt ? ["Son kullanma tarihine 15 günden az kalan stok ne kadar?"] : []),
  ];
  const limit = dailyLimit("soru");
  return (
    <>
      <PageHead title="Asistan" sub="Firmanızın verileri hakkında Türkçe soru sorun" />
      <Card title="Panele soru sorun" note={`Cevaplar yalnızca ${ctx.tenant.name} verilerinden hesaplanır. Yapay zekâ hata yapabilir; önemli kararlardan önce ilgili ekrandan kontrol edin.${limit ? ` Firma başına günde ${limit} soru.` : ""}`}>
        {gate.ok ? <Chat suggestions={suggestions} /> : <AiOff gate={gate} owner={ctx.role === "owner"} app={ctx.app} />}
      </Card>
    </>
  );
}
