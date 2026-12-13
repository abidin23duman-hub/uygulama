import { z } from "zod";

export const ERP_OPTIONS = ["Logo", "Mikro", "Netsis", "Excel / CSV", "Diğer", "Bilmiyorum"] as const;

const t = (max: number) => z.string().trim().max(max);
export const demoSchema = z.object({
  name: t(120).min(2, "Adınızı yazın"),
  company: t(160).min(2, "Firma adını yazın"),
  email: t(200).email("Geçerli bir e-posta adresi yazın"),
  phone: t(40).refine((v) => v.replace(/\D/g, "").length >= 10, "Telefon numarasını alan koduyla yazın"),
  sector: t(40).optional(),
  erp: t(40).optional(),
  city: t(80).optional(),
  message: t(2000).optional(),
  kvkk: z.literal("on", { error: "Aydınlatma metnini okuduğunuzu onaylayın" }),
});
export type DemoInput = z.infer<typeof demoSchema>;

/** Bir IP'den saatte en çok bu kadar talep kabul edilir. */
export const DEMO_RATE_LIMIT = 5;

/** Demo talepleri bu süre sonunda silinir (günlük cron). Gizlilik metnindeki süreyle aynı olmalı. */
export const DEMO_RETENTION_DAYS = 365;

/** ADMIN_EMAILS (virgülle ayrılmış) listesindeki kullanıcılar demo taleplerini panelde görür. */
export const isAdminEmail = (email: string, env: Record<string, string | undefined> = process.env) =>
  (env.ADMIN_EMAILS ?? "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean).includes(email.trim().toLowerCase());
