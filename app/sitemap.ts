import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = (process.env.PUBLIC_URL || "https://pusula.example.com").replace(/\/$/, "");
  return ["", "/sektorler", "/entegrasyonlar", "/fiyatlar", "/demo", "/kayit", "/gizlilik", "/kosullar"].map((p) => ({ url: base + p }));
}
