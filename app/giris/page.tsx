import type { Metadata } from "next";
import { isApp } from "@/lib/auth";
import { LoginForm } from "./form";

export const metadata: Metadata = { title: "Giriş" };

export default async function Page({ searchParams }: { searchParams: Promise<{ silindi?: string; sifre?: string }> }) {
  const { silindi, sifre } = await searchParams;
  return (
    <div className="auth">
      <LoginForm notice={sifre === "ok" ? "Şifreniz değişti. Yeni şifrenizle giriş yapın." : silindi === "hesap" ? "Hesabınız ve ilgili verileriniz silindi." : silindi === "firma" ? "Firma ve tüm verileri silindi." : undefined} signup={!(await isApp())} demo={process.env.NODE_ENV !== "production" || process.env.SHOW_DEMO_LOGIN === "1"} />
    </div>
  );
}
