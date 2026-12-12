import type { MetadataRoute } from "next";
import { publicUrl } from "@/lib/public-url";

const base = () => publicUrl() ?? "https://pusula.example.com";

export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/panel", "/api"] }], sitemap: `${base()}/sitemap.xml` };
}
