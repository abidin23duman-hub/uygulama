import { addDays, todayTR } from "@/lib/dates";

export function GET() {
  const d = addDays(todayTR(), -1);
  const body = [
    "tarih;kanal;tutar;müşteri;ürün;maliyet",
    `${d};Zincir market;125.400,00;Kuzey Yıldızı Market Zinciri;Ayçiçek yağı 5 L;114.800,00`,
    `${d};Yerel market;18.950,50;Çınar Market;Baldo pirinç 2,5 kg;16.680,00`,
    `${d};HoReCa;9.720,00;Liman Otel;Beyaz peynir 1 kg;7.870,00`,
  ].join("\r\n");
  return new Response("﻿" + body, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="pusula-satis-sablonu.csv"' },
  });
}
