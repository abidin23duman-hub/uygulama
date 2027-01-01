import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal";
import { legal } from "@/lib/legal";
import { publicUrl } from "@/lib/public-url";

// Şirket bilgileri (LEGAL_*) çalışma anında okunur
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Hesap ve veri silme" };

/** Girişsiz erişilebilir hesap silme sayfası (Google Play "hesap silme bağlantısı" şartı). */
export default function DeletionInfo() {
  const l = legal();
  const loginUrl = `${publicUrl() ?? ""}/giris`;
  return (
    <LegalPage title="Hesap ve veri silme">
      <p>Pusula hesabınızı ve verilerinizi istediğiniz zaman silebilirsiniz. Bu sayfa, uygulamayı yüklemeden de silme talebinde bulunabilmeniz için hazırlanmıştır. Uygulama: <b>Pusula</b>, geliştirici: <b>{l.company}</b>.</p>

      <h2>Kendi hesabınızı silmek</h2>
      <ol>
        <li>Giriş yapın: <Link href="/giris">{loginUrl}</Link> (web) veya mobil uygulama.</li>
        <li>Menüden <b>Hesabım</b> sayfasını açın.</li>
        <li><b>Hesabı sil</b> bölümünde şifrenizi girin, onay kutusunu işaretleyin ve <b>Hesabımı kalıcı olarak sil</b> düğmesine basın.</li>
      </ol>
      <p>Bu yolla yapılan silme işlemi onayladığınız anda gerçekleşir.</p>
      <p>Sahibi olduğunuz ve başka kullanıcıları bulunan bir firma varsa, önce sahipliği başka bir kullanıcıya devretmeniz veya firmayı silmeniz istenir.</p>

      <h2>Firmayı ve tüm verilerini silmek (firma sahipleri)</h2>
      <p>Giriş yaptıktan sonra <b>Firma ayarları</b> sayfasındaki <b>Firmayı sil</b> bölümünden, firma adını ve şifrenizi yazarak firmayı ve tüm verilerini silebilirsiniz. Varsa iyzico üzerinden tanımlı abonelik de iptal edilir.</p>

      <h2>Giriş yapamıyorsanız</h2>
      <p>Hesabınıza kayıtlı e-posta adresinden <b>{l.email}</b> adresine &quot;Hesap silme talebi&quot; konulu bir e-posta gönderin. Kimliğinizi doğruladıktan sonra talebiniz en geç 30 gün içinde yerine getirilir ve size bildirilir.</p>

      <h2>Neler silinir, neler saklanır</h2>
      <table>
        <thead><tr><th>Veri</th><th>Ne olur</th></tr></thead>
        <tbody>
          <tr><td>Ad, e-posta, şifre (özet), firma üyelikleri, oturumlar</td><td>Hesap silindiğinde hemen silinir.</td></tr>
          <tr><td>Firmaya girdiğiniz kayıtlar (rakip fiyatı, dosya yükleme geçmişi)</td><td>Firma verisi olarak firmada kalır; adınız kayıtlardan kaldırılır.</td></tr>
          <tr><td>Firma verileri (satış, müşteri, stok, finans, piyasa, ERP bağlantıları)</td><td>Firma silindiğinde hemen silinir.</td></tr>
          <tr><td>Yedekler</td><td>Şifreli yedeklerden en geç 30 gün içinde kendiliğinden silinir.</td></tr>
          <tr><td>Fatura ve ödeme kayıtları</td><td>Vergi mevzuatı gereği (Vergi Usul Kanunu ve Türk Ticaret Kanunu) 10 yıl saklanır; başka amaçla kullanılmaz. Kart bilgileri Pusula&apos;da tutulmaz, ödeme kuruluşunda (iyzico) saklanır.</td></tr>
        </tbody>
      </table>
      <p>Ayrıntılar için <Link href="/gizlilik">Gizlilik politikası ve KVKK aydınlatma metni</Link>ne bakın.</p>
    </LegalPage>
  );
}
