import type { Metadata } from "next";
import Link from "next/link";
import { userForReset } from "@/lib/reset";
import { ResetForm } from "./form";

export const metadata: Metadata = { title: "Yeni şifre", robots: { index: false }, referrer: "no-referrer" };

export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const user = await userForReset(token);
  return (
    <div className="auth"><div className="authbox">
      {user ? <>
        <h1>Yeni şifre</h1>
        <p className="hint"><b>{user.email}</b> hesabı için yeni şifre belirleyin.</p>
        <ResetForm token={token} />
      </> : <>
        <h1>Bağlantı geçersiz</h1>
        <p className="hint">Süresi dolmuş veya daha önce kullanılmış olabilir. Yeni bir bağlantı isteyin.</p>
        <Link href="/giris">Giriş sayfası</Link>
      </>}
    </div></div>
  );
}
