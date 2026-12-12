import type { Metadata } from "next";
import Link from "next/link";
import { isApp } from "@/lib/auth";
import { RegisterForm } from "./form";

export const metadata: Metadata = { title: "Firma oluştur" };

export default async function Page() {
  // Mağaza uygulamasında firma açılmaz; hesaplar web'den oluşturulur veya davetle gelir
  if (await isApp()) return (<div className="auth"><div className="authbox"><h1>Pusula</h1><p className="hint">Hesabınızı firma yöneticiniz oluşturur veya davet bağlantısıyla katılırsınız.</p><Link href="/giris">Girişe dön</Link></div></div>);
  return (
    <div className="auth">
      <RegisterForm />
    </div>
  );
}
