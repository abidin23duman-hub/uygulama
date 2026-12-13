import type { MetadataRoute } from "next";
import { publicUrl } from "@/lib/public-url";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = publicUrl() ?? "https://pusula.example.com";
  return ["", "/sektorler", "/entegrasyonlar", "/fiyatlar", "/demo", "/kayit", "/gizlilik", "/kosullar", "/veri-isleme"].map((p) => ({ url: base + p }));
}
