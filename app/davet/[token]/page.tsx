import type { Metadata } from "next";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { findInvite } from "./actions";
import { AcceptForm } from "./form";

export const metadata: Metadata = { title: "Davet" };
const ROLE = { owner: "sahip", manager: "yönetici", viewer: "izleyici", field: "saha personeli" } as const;

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const inv = await findInvite(token);
  if (!inv) {
    return (
      <div className="auth"><div className="authbox">
        <h1>Davet geçersiz</h1>
        <p className="hint">Bağlantının süresi dolmuş, iptal edilmiş veya daha önce kullanılmış olabilir. Sizi davet eden kişiden yeni bir bağlantı isteyin.</p>
        <Link href="/giris">Giriş sayfası</Link>
      </div></div>
    );
  }
  const existing = !!(await db.query.users.findFirst({ where: eq(s.users.email, inv.email) }));
  return (
    <div className="auth"><div className="authbox">
      <h1>{inv.tenant}</h1>
      <p className="hint"><b>{inv.email}</b> olarak {ROLE[inv.role]} rolüyle davet edildiniz.{existing ? " Bu e-postayla zaten bir hesabınız var; şifrenizle katılın." : ""}</p>
      <AcceptForm token={token} existing={existing} />
    </div></div>
  );
}
