import type { MetadataRoute } from "next";

const base = () => (process.env.PUBLIC_URL || "https://pusula.example.com").replace(/\/$/, "");

export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", allow: "/", disallow: ["/panel", "/api"] }], sitemap: `${base()}/sitemap.xml` };
}
