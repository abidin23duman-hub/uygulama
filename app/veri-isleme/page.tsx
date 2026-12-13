import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal";
import { legal } from "@/lib/legal";

// Şirket bilgileri (LEGAL_*) çalışma anında okunur
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Veri işleme sözleşmesi" };

export default function DataProcessing() {
  const l = legal();
  return (
    <LegalPage title="Veri işleme sözleşmesi">
      <p>Bu sözleşme <Link href="/kosullar">Kullanım koşulları</Link>nın ekidir ve <b>{l.company}</b> (&quot;Pusula&quot;) ile Hizmeti kullanan firma (&quot;Müşteri&quot;) arasında geçerlidir.</p>

      <h2>1. Taraflar ve roller</h2>
      <p>Müşterinin panele yüklediği veya ERP sisteminden aktardığı verilerdeki kişisel veriler bakımından Müşteri veri sorumlusu, Pusula veri işleyendir.</p>

      <h2>2. Kapsam</h2>
      <ul>
        <li><b>Amaç:</b> verileri yalnızca Hizmeti sunmak için ve Müşterinin yazılı talimatı doğrultusunda işlemek.</li>
        <li><b>İlgili kişiler:</b> Müşterinin cari ve müşteri kayıtlarında yer alan gerçek kişiler, tedarikçileri ve Hizmeti kullanan çalışanları.</li>
        <li><b>Veri türleri:</b> ad veya unvan, cari kodu, satış, alacak, ödeme ve stok kayıtları ile Müşterinin yüklediği diğer iş verileri. Özel nitelikli kişisel veri yüklenmemelidir.</li>
        <li><b>Süre:</b> hizmet sözleşmesi boyunca.</li>
      </ul>

      <h2>3. Müteselsil sorumluluk</h2>
      <p>6698 sayılı KVKK m.12/2 uyarınca Müşteri; kişisel verilerin hukuka aykırı işlenmesini ve bu verilere hukuka aykırı erişilmesini önlemeye, verilerin muhafazasını sağlamaya yönelik tedbirlerin alınması hususunda Pusula ile birlikte müştereken sorumludur.</p>

      <h2>4. Gizlilik ve güvenlik</h2>
      <p>Pusula gerekli teknik ve idari tedbirleri alır. Verilere erişimi olan kişiler gizlilik yükümlülüğü altındadır; bu yükümlülük görevleri sona erse de devam eder.</p>

      <h2>5. Alt veri işleyenler</h2>
      <p>Müşteri aşağıdaki alt veri işleyenlerin kullanılmasına onay verir:</p>
      <table>
        <thead><tr><th>Sağlayıcı</th><th>Hizmet</th><th>Konum</th></tr></thead>
        <tbody>
          <tr><td>Vercel Inc.</td><td>Barındırma ve uygulama sunucusu</td><td>ABD merkezli; sunucu bölgesi Frankfurt</td></tr>
          <tr><td>Neon</td><td>Veritabanı</td><td>Frankfurt, Almanya</td></tr>
        </tbody>
      </table>
      <p>Yeni bir alt veri işleyen en az 15 gün önce e-postayla bildirilir; Müşteri itiraz edebilir ve itirazı karşılanamazsa sözleşmeyi cezai şart ödemeden feshedebilir. Pusula, alt veri işleyenlere bu sözleşmedekilerle eşdeğer yükümlülükler yükler.</p>

      <h2>6. Yurt dışına aktarım</h2>
      <p>Yurt dışına aktarım yalnızca KVKK m.9&apos;a uygun güvencelerle yapılır.</p>

      <h2>7. İhlal bildirimi</h2>
      <p>Pusula, bir veri ihlalini öğrendiğinde gecikmeksizin ve en geç 24 saat içinde Müşteriye bildirir ve ihlale ilişkin bildiklerini paylaşır.</p>

      <h2>8. Destek ve denetim</h2>
      <p>Pusula, ilgili kişi başvurularının yanıtlanmasında Müşteriye yardımcı olur ve makul bir süre önceden bildirilmesi şartıyla denetime imkân tanır.</p>

      <h2>9. Sona erme</h2>
      <p>Sözleşme sona erdiğinde veriler Müşterinin tercihine göre 30 gün içinde iade edilir veya silinir. Müşteri talepte bulunmazsa Kullanım koşullarındaki silme süresi uygulanır. Yedekler en geç 30 gün içinde silinir; yasal saklama zorunlulukları saklıdır.</p>
    </LegalPage>
  );
}
