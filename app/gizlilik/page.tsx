import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal";
import { legal } from "@/lib/legal";

// Şirket bilgileri (LEGAL_*) çalışma anında okunur
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Gizlilik politikası ve KVKK aydınlatma metni" };

export default function Privacy() {
  const l = legal();
  return (
    <LegalPage title="Gizlilik politikası ve KVKK aydınlatma metni">
      <p>Bu metin, Pusula yönetim paneli (web sitesi ve Android/iOS uygulamaları, birlikte &quot;Hizmet&quot;) kapsamında kişisel verilerin nasıl işlendiğini, 6698 sayılı Kişisel Verilerin Korunması Kanunu (&quot;KVKK&quot;) madde 10 uyarınca açıklar.</p>

      <h2>1. Veri sorumlusu</h2>
      <p><b>{l.company}</b> (&quot;Pusula&quot;, &quot;biz&quot;)<br />Adres: {l.address}<br />MERSİS: {l.mersis}<br />E-posta: {l.email} · KEP: {l.kep}</p>

      <h3>Müşteri firmaların verileri hakkında</h3>
      <p>Hizmeti kullanan firmalar (&quot;Müşteri&quot;) panele kendi iş verilerini (müşteri ve cari kayıtları, satış, stok, finans, rakip fiyatları) yükler veya ERP sistemlerinden aktarır. Bu verilerde yer alan kişisel veriler bakımından <b>veri sorumlusu Müşteri firmadır</b>; Pusula bu verileri yalnızca Müşteri adına ve onun talimatıyla, hizmetin sunulması amacıyla işleyen <b>veri işleyendir</b>. Bu verilere ilişkin talepler için ilgili firmaya başvurulmalıdır.</p>

      <h2>2. İşlenen kişisel veriler</h2>
      <table>
        <thead><tr><th>Kategori</th><th>Veriler</th></tr></thead>
        <tbody>
          <tr><td>Kimlik</td><td>Ad, soyad; fatura için T.C. kimlik veya vergi kimlik numarası ve vergi dairesi</td></tr>
          <tr><td>İletişim</td><td>E-posta adresi, cep telefonu, fatura adresi</td></tr>
          <tr><td>Müşteri işlem</td><td>Firma ve üyelik bilgileri, rol, davetler, abonelik planı ve durumu, fatura unvanı</td></tr>
          <tr><td>İşlem güvenliği</td><td>Şifre (geri döndürülemez biçimde özetlenmiş), oturum çerezi, IP adresi, giriş ve işlem kayıtları</td></tr>
          <tr><td>Finans</td><td>Ödeme işlem referansları. Kart bilgileri Pusula tarafından görülmez ve saklanmaz; doğrudan ödeme kuruluşu iyzico tarafından alınır.</td></tr>
        </tbody>
      </table>

      <h3>Demo talebi</h3>
      <p>Demo talep formunda paylaştığınız ad soyad, firma, e-posta, telefon ile isteğe bağlı sektör, ERP, şehir ve not bilgileri ve kötüye kullanımı önlemek için IP adresiniz; talebinizi değerlendirmek, sizinle iletişime geçmek ve demo sunmak amacıyla işlenir. Hukuki sebep, sözleşmenin kurulması (KVKK m.5/2-c) ve meşru menfaattir (m.5/2-f). Bu bilgiler talep tarihinden itibaren 1 yıl saklanır ve süre sonunda silinir; bir uyuşmazlık varsa ilgili kayıtlar zamanaşımı süresi boyunca tutulabilir.</p>

      <h2>3. İşleme amaçları ve hukuki sebepler</h2>
      <ul>
        <li><b>Hesabın açılması, Hizmetin sunulması, kullanıcı ve firma yönetimi, destek:</b> sözleşmenin kurulması ve ifası (KVKK m.5/2-c).</li>
        <li><b>Abonelik ücretinin tahsili, faturalandırma, muhasebe kayıtları:</b> sözleşmenin ifası ve hukuki yükümlülük (m.5/2-c ve ç; Vergi Usul Kanunu, Türk Ticaret Kanunu).</li>
        <li><b>Bilgi güvenliği, kötüye kullanımın önlenmesi, hata ayıklama, kayıt tutma:</b> meşru menfaat (m.5/2-f) ve 5651 sayılı Kanun kapsamındaki yükümlülükler (m.5/2-ç).</li>
        <li><b>Yetkili kurum taleplerinin karşılanması, hukuki uyuşmazlıklar:</b> hukuki yükümlülük ve bir hakkın tesisi, kullanılması veya korunması (m.5/2-ç ve e).</li>
      </ul>
      <p>Pazarlama amaçlı ileti gönderilmez ve kişisel veriler reklam amacıyla üçüncü kişilerle paylaşılmaz. İleride ticari elektronik ileti gönderilecekse ayrıca onay alınır.</p>

      <h2>4. Toplama yöntemi</h2>
      <p>Veriler; kayıt, davet, abonelik ve ayar formlarına girdiğiniz bilgilerden, Hizmeti kullanırken otomatik olarak oluşan kayıtlardan ve Müşterinin kurduğu ERP bağlantılarından elektronik ortamda toplanır.</p>

      <h2>5. Aktarım</h2>
      <ul>
        <li><b>Barındırma ve altyapı hizmet sağlayıcıları:</b> Hizmetin çalıştırılması için Vercel Inc. (ABD) ve verilerin saklandığı veritabanı için Neon (sunucular Frankfurt, Almanya / Avrupa Birliği). Bu sağlayıcılar verileri yalnızca bizim talimatımızla, veri işleyen sıfatıyla işler.</li>
        <li><b>iyzico Ödeme Hizmetleri A.Ş.:</b> abonelik ödemelerinin alınması için ad, soyad, e-posta, telefon, kimlik/vergi numarası ve fatura adresi.</li>
        <li><b>Yapay zekâ hizmet sağlayıcısı (Anthropic PBC, Amerika Birleşik Devletleri):</b> yalnızca Müşteri yapay zekâ özelliklerini (asistan, günlük yorum, akıllı tahmin önerileri, belge okuma) kullandığında, isteğin cevaplanması için gereken firma verileri (soru metni, soruyla ilgili satış, cari, stok ve finans kayıtları, okutulan belge görüntüsü) bu sağlayıcıya gönderilir. Ayrıntılar aşağıda, &quot;Yapay zekâ özellikleri&quot; başlığında.</li>
        <li><b>Mali müşavir ve e-fatura hizmet sağlayıcısı:</b> fatura düzenlenmesi için.</li>
        <li><b>Yetkili kamu kurum ve kuruluşları:</b> yasal talep halinde.</li>
      </ul>
      <h3>Yurt dışına aktarım</h3>
      <p>Hizmet yurt dışındaki altyapı üzerinde çalıştığından, Hizmeti kullanırken işlenen kişisel veriler (kimlik, iletişim, müşteri işlem ve işlem güvenliği verileri ile Müşteri firmaların panele yüklediği veriler) <b>Amerika Birleşik Devletleri</b>&apos;ne (Vercel Inc., uygulama sunucuları) ve <b>Almanya</b>&apos;ya (Neon, Frankfurt veritabanı sunucuları) aktarılmaktadır. {l.sccSigned ? (
        <>Kişisel Verileri Koruma Kurulu tarafından bu ülkeler hakkında verilmiş bir yeterlilik kararı bulunmadığından aktarım, KVKK m.9/4 uyarınca Kurulca ilan edilen <b>standart sözleşme</b> (veri sorumlusundan veri işleyene aktarım) güvencesine dayanılarak yapılır. Standart sözleşme, imzaların tamamlanmasından itibaren 5 iş günü içinde Kişisel Verileri Koruma Kurumu&apos;na bildirilir.</>
      ) : (
        <>[Aktarım güvencesi: standart sözleşmeler imzalanıp Kurum&apos;a bildirildikten sonra LEGAL_SCC_SIGNED=1 yapılmalı.]</>
      )}</p>

      <h3>Yapay zekâ özellikleri</h3>
      <p>Profesyonel ve Kurumsal paketlerdeki yapay zekâ özellikleri, Anthropic PBC&apos;nin Claude modellerini API üzerinden kullanır. Bu özellikler kullanıldığında:</p>
      <ul>
        <li>Gönderilen veriler, yalnızca o isteğe cevap üretmek için kullanılır. Anthropic&apos;in ticari kullanım koşulları gereği API üzerinden gönderilen veriler model eğitiminde kullanılmaz; sağlayıcı bu verileri kötüye kullanımı önlemek amacıyla sınırlı bir süre saklayabilir. [Güncel saklama süresi ve sözleşme hükümleri avukatla birlikte kontrol edilmeli.]</li>
        <li>Asistan, verilere doğrudan erişemez; yalnızca o firmaya ait, soruyla ilgili özet kayıtlar sunucumuz tarafından sorgulanıp gönderilir. Başka bir firmanın verisi hiçbir istekte yer almaz.</li>
        <li>Okutulan belge görüntüleri Pusula sunucularında saklanmaz; yalnızca kullanıcının onayladığı alanlar kaydedilir.</li>
        <li>Yapay zekâ cevapları öneri niteliğindedir ve hata içerebilir; hiçbir kayıt kullanıcı onayı olmadan otomatik olarak değiştirilmez.</li>
        <li>Sağlayıcı yurt dışında (ABD) bulunduğundan aktarım, KVKK m.9 uyarınca Kurulca ilan edilen standart sözleşmeler gibi uygun güvencelerle yapılır ve standart sözleşme imzalandıktan sonra 5 iş günü içinde Kişisel Verileri Koruma Kurumu&apos;na bildirilir. [Hangi güvencenin kullanılacağı avukatla belirlenmeli.]</li>
        <li>Müşteri, yapay zekâ özelliklerini kullanmayarak bu aktarımın hiç yapılmamasını sağlayabilir; kullanmadığı sürece veriler bu sağlayıcıya gönderilmez.</li>
      </ul>

      <h2>6. Saklama süreleri</h2>
      <ul>
        <li>Hesap ve üyelik verileri: hesap silinene kadar; silme talebinde derhal silinir.</li>
        <li>Firma verileri: firma silinene kadar; Müşteri firmayı silebilir veya sözleşme sona erdiğinde talep halinde silinir.</li>
        <li>Fatura ve muhasebe kayıtları: 10 yıl.</li>
        <li>Demo talepleri: talep tarihinden itibaren 1 yıl.</li>
        <li>Erişim ve işlem güvenliği kayıtları: 2 yıl.</li>
        <li>Yedekler: en geç 30 gün içinde yenileriyle değiştirilerek silinir.</li>
      </ul>
      <p>Süresi dolan veriler silinir, yok edilir veya anonim hale getirilir. Hesap ve firma silme adımları için <Link href="/hesap-silme">Hesap ve veri silme</Link> sayfasına bakın.</p>

      <h2>7. Çerezler</h2>
      <p>Hizmet yalnızca oturumunuzu açık tutmak için zorunlu bir çerez (<code>pusula_oturum</code>, 7 gün) kullanır. Reklam, analiz veya izleme çerezi kullanılmaz. Zorunlu çerezler için onay gerekmez.</p>

      <h2>8. Güvenlik</h2>
      <p>Veriler şifreli bağlantı (HTTPS) üzerinden aktarılır; şifreler geri döndürülemez biçimde saklanır; her firmanın verisine yalnızca o firmanın yetkili kullanıcıları erişebilir; ERP bağlantı anahtarlarının yalnızca özeti tutulur.</p>

      <h2>9. Haklarınız (KVKK m.11)</h2>
      <p>Kişisel verilerinizin işlenip işlenmediğini öğrenme, işlenmişse bilgi talep etme, işlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenme, aktarıldığı üçüncü kişileri bilme, eksik veya yanlış işlenmişse düzeltilmesini, KVKK m.7 çerçevesinde silinmesini veya yok edilmesini ve bu işlemlerin aktarılan üçüncü kişilere bildirilmesini isteme, münhasıran otomatik sistemlerle analiz sonucu aleyhinize bir sonucun ortaya çıkmasına itiraz etme ve kanuna aykırı işleme nedeniyle zarara uğramanız halinde zararın giderilmesini talep etme haklarına sahipsiniz.</p>

      <h2>10. Başvuru</h2>
      <p>Taleplerinizi, Veri Sorumlusuna Başvuru Usul ve Esasları Hakkında Tebliğ&apos;e uygun olarak; kimliğinizi gösteren bilgilerle birlikte yazılı olarak {l.address} adresine, KEP ile {l.kep} adresine veya sistemimizde kayıtlı e-posta adresinizden {l.email} adresine iletebilirsiniz. Başvurular en geç 30 gün içinde ücretsiz olarak sonuçlandırılır; işlemin ayrıca bir maliyet gerektirmesi halinde Kurulca belirlenen tarife uygulanabilir.</p>

      <h2>11. Değişiklikler</h2>
      <p>Bu metin güncellendiğinde yeni sürüm bu sayfada yayımlanır ve önemli değişiklikler kayıtlı e-posta adresinize bildirilir.</p>
    </LegalPage>
  );
}
