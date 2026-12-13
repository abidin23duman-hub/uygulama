import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal";
import { legal } from "@/lib/legal";
import { plans, trialDays } from "@/lib/plans";

// Şirket bilgileri (LEGAL_*) çalışma anında okunur
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Kullanım koşulları" };

export default function Terms() {
  const l = legal();
  return (
    <LegalPage title="Kullanım koşulları">
      <p>Bu koşullar, <b>{l.company}</b> (&quot;Pusula&quot;) ile Pusula yönetim panelini (web ve mobil uygulamalar, &quot;Hizmet&quot;) kullanan firma (&quot;Müşteri&quot;) ve Müşterinin yetkilendirdiği kullanıcılar arasındaki ilişkiyi düzenler. Hesap oluşturarak veya Hizmeti kullanarak bu koşulları ve ekindeki <Link href="/veri-isleme">Veri işleme sözleşmesi</Link>ni kabul etmiş olursunuz.</p>

      <h2>1. Hizmet</h2>
      <p>Pusula; satış, finans, stok, piyasa ve hedef verilerini tek panelde gösteren, ERP sistemleri ve dosya yükleme ile beslenen bulut tabanlı bir yönetim panelidir. Hizmet ticari amaçla, tacir veya esnaf niteliğindeki firmalara sunulur. Abonelik başlatılırken vergi numarası (şahıs işletmelerinde T.C. kimlik numarası) ve vergi dairesi bilgisi zorunludur. Kullanıcının buna rağmen mevzuat gereği tüketici sayıldığı hallerde 6502 sayılı Tüketicinin Korunması Hakkında Kanundan doğan hakları saklıdır.</p>

      <h2>2. Hesap ve kullanıcılar</h2>
      <ul>
        <li>Firmayı oluşturan kişi firma sahibidir ve firmayı temsil etmeye yetkili olduğunu beyan eder.</li>
        <li>Firma sahibi ve yöneticiler kullanıcı davet eder, rollerini belirler ve kullanıcıların işlemlerinden Müşteri sorumludur.</li>
        <li>Şifrelerin gizliliğinden kullanıcı sorumludur; yetkisiz kullanım fark edildiğinde derhal {l.email} adresine bildirilmelidir.</li>
      </ul>

      <h2>3. Deneme, abonelik ve ödeme</h2>
      <ul>
        <li>Her yeni firma {trialDays()} günlük ücretsiz deneme ile başlar. Deneme sonunda abonelik başlatılmazsa panele erişim durur; veriler silinmez.</li>
        <li>Abonelik aylıktır ve iptal edilene kadar her ay aynı gün, kayıtlı karttan otomatik yenilenir. Güncel planlar: {plans().map((p) => `${p.name} ${p.price.toLocaleString("tr-TR")} ₺`).join(", ")} (aylık, KDV hariç). Fiyat değişikliklerine 10. madde uygulanır.</li>
        <li>Ödemeler iyzico aracılığıyla alınır; kart bilgileri Pusula tarafından saklanmaz.</li>
        <li>Abonelik, web panelindeki Abonelik sayfasından istenildiği zaman iptal edilebilir. İptal, ödenmiş dönemin sonunda geçerli olur ve kalan süre için ücret iadesi yapılmaz.</li>
        <li>Yenileme ödemesi alınamazsa 3 günlük ek sürenin sonunda erişim durdurulur.</li>
        <li>Mobil uygulamalar üzerinden satın alma yapılmaz; abonelik yalnızca web üzerinden yönetilir.</li>
      </ul>

      <h2>4. Müşteri verileri</h2>
      <ul>
        <li>Panele yüklenen veya ERP&apos;den aktarılan veriler Müşteriye aittir. Pusula bu verileri yalnızca Hizmeti sunmak için işler; satmaz, reklam amacıyla kullanmaz.</li>
        <li>Bu verilerdeki kişisel veriler bakımından Müşteri veri sorumlusu, Pusula veri işleyendir. Müşteri, verileri hukuka uygun şekilde topladığını ve aktarma yetkisi olduğunu kabul eder. Ayrıntılar <Link href="/veri-isleme">Veri işleme sözleşmesi</Link> ve <Link href="/gizlilik">Gizlilik politikası</Link>ndadır.</li>
        <li>Müşteri firmayı ve tüm verilerini Firma ayarlarından dilediği zaman silebilir. Sözleşme sona erdiğinde veriler, Müşterinin talebi üzerine veya erişim durduktan sonra [90] gün içinde silinir.</li>
      </ul>

      <h2>5. ERP bağlantısı</h2>
      <p>Bağlayıcı ajan Müşterinin sunucusunda çalışır ve ERP veritabanından yalnızca okuma yapar. Bağlayıcının kurulumu, sunucu erişimi ve ERP lisans koşullarına uyum Müşterinin sorumluluğundadır.</p>

      <h2>6. Kullanım kuralları</h2>
      <p>Hizmet; hukuka aykırı amaçlarla, başkalarının haklarını ihlal edecek şekilde, sistemin güvenliğini veya işleyişini bozacak biçimde, tersine mühendislik yapılarak ya da otomatik araçlarla aşırı yük oluşturularak kullanılamaz. Bu kurallara aykırılık halinde Pusula erişimi askıya alabilir.</p>

      <h2>7. Hizmet seviyesi ve sorumluluk</h2>
      <ul>
        <li>Pusula Hizmetin kesintisiz ve hatasız çalışması için makul çabayı gösterir; planlı bakımlar önceden duyurulur. Panelde gösterilen tahmin ve öneriler bilgi amaçlıdır; ticari kararların sorumluluğu Müşteriye aittir.</li>
        <li>Pusula&apos;nın sorumluluğu, kasıt ve ağır ihmal halleri saklı kalmak üzere, zararın doğduğu tarihten önceki 12 ayda Müşterinin ödediği abonelik bedeliyle sınırlıdır. Dolaylı zararlar, kâr kaybı ve veri kaybından doğan zararlar kapsam dışındadır.</li>
        <li>Bu maddedeki sınırlama ve istisnalar yalnızca hafif kusur hallerinde uygulanır. Zarar kast veya ağır kusurdan doğmuşsa, 6098 sayılı Türk Borçlar Kanunu m.115 uyarınca uygulanmaz. Emredici hükümlerden ve tüketici mevzuatından doğan haklar saklıdır.</li>
      </ul>

      <h2>8. Fikri mülkiyet</h2>
      <p>Hizmetin yazılımı, tasarımı ve markası Pusula&apos;ya aittir. Müşteriye abonelik süresince Hizmeti kendi iç işleri için kullanma hakkı verilir; bu hak devredilemez.</p>

      <h2>9. Fesih</h2>
      <p>Müşteri aboneliği iptal ederek veya firmayı silerek sözleşmeyi dilediği zaman sona erdirebilir. Pusula, bu koşulların esaslı ihlali halinde yazılı bildirimle sözleşmeyi feshedebilir.</p>

      <h2>10. Sözleşme ve koşullarda değişiklikler</h2>
      <p><b>10.1. Teknik değişiklikler:</b> Pusula; arayüz, küçük özellik ve teknik düzenlemelere ilişkin değişiklikleri tek taraflı yapabilir. Müşterinin haklarını daraltmayan ve ek mali yük getirmeyen bu güncellemeler yayımlandığı tarihte yürürlüğe girer.</p>
      <p><b>10.2. Esaslı değişiklikler:</b> Ücret, paket veya hizmet kapsamı, yasal sorumluluk ile Müşterinin hak ve yükümlülüklerini esaslı biçimde etkileyen diğer değişiklikler, yürürlükten en az 15 gün önce kayıtlı e-posta adresine bildirilir ve Müşterinin açık onayına sunulur. Onaylanmayan değişiklik Müşteriye uygulanmaz.</p>
      <p><b>10.3. Onaylamama ve fesih:</b> Susma veya Hizmeti kullanmaya devam etme onay sayılmaz. Onay vermeyen Müşteri için mevcut koşullar ödenmiş abonelik döneminin sonuna kadar geçerlidir; abonelik yeni koşullarla yenilenmez. Müşteri ayrıca cezai şart ödemeden sözleşmeyi feshedebilir ve talep etmesi halinde verilerinin makine tarafından okunabilir bir kopyasını alır. Bu fesihte peşin ödenmiş ve kullanılmamış süreye karşılık gelen bedel iade edilir. Mevzuat gereği zorunlu değişikliklerde emredici hükümler uygulanır.</p>
      <p><b>10.4. Ücret değişiklikleri:</b> Ücret artışı mevcut abonelik döneminde uygulanmaz. Yenileme döneminde geçerli olabilmesi için yenilemeden en az 15 gün önce bildirilmesi ve Müşterinin açıkça onaylaması gerekir.</p>

      <h2>11. Uygulanacak hukuk ve yetki</h2>
      <p>Bu koşullara Türk hukuku uygulanır. Uyuşmazlıklarda {l.court} mahkemeleri ve icra daireleri yetkilidir.</p>

      <h2>12. İletişim</h2>
      <p>{l.company}, {l.address}<br />E-posta: {l.email} · KEP: {l.kep}</p>
    </LegalPage>
  );
}
