# Pusula mobil uygulaması (Android ve iOS)

Bu klasör, Pusula web panelini Android ve iOS'ta açan [Capacitor](https://capacitorjs.com) kabuğudur. Uygulama, sunucuda çalışan paneli (`PUSULA_URL`) kendi penceresinde açar. Ekranlar, oturum ve veriler web'deki ile aynıdır, bu yüzden panelde yapılan her değişiklik mağaza güncellemesi gerekmeden uygulamaya da yansır.

## Mağaza kuralları: uygulamada ödeme yok

Abonelik yalnızca web'den satılır, böylece Apple ve Google'ın uygulama içi satın alma komisyonu doğmaz. Bunun için uygulamada şunlar **yoktur**:

- fiyat, plan, "abone ol" düğmesi;
- abonelik veya ödeme sayfasına giden bağlantı;
- yeni firma kaydı (hesaplar web'den oluşturulur ya da davetle gelir).

Uygulama, Kullanıcı Ajanı'na `PusulaApp` ekler. Panel bu işareti görünce yukarıdakileri gizler (`src/lib/auth.ts`, `APP_UA_MARK`). Deneme süresi biten firmada uygulama yalnızca "Abonelik işlemleri bu uygulamadan yapılmaz" yazısını gösterir.

Bu model Apple'ın 3.1.3(c) "Enterprise Services" maddesine dayanır: ürün yalnızca firmalara, çalışanlarının kullanması için satılır. Bireysel tüketiciye satış yapılırsa uygulama içi satın alma zorunlu olur. İnceleme notunda bunu açıkça yazın (aşağıda örnek var).

## Gerekenler

- Node.js 24 veya üstü (Capacitor 9 bunu istiyor)
- Android için Android Studio 2026.1.4 veya üstü (compileSdk 37, en düşük Android 8 / API 26)
- iOS için macOS ve Xcode 27 veya üstü (en düşük iOS 16)
- Google Play Console hesabı (bir kerelik 25 $) ve Apple Developer Program üyeliği (yıllık 99 $). Şirket adına açarsanız D-U-N-S numarası gerekir.
- Panelin HTTPS ile yayında olması (ör. `https://panel.alanadiniz.com`)

## İlk kurulum

```bash
cd mobile
npm install
export PUSULA_URL=https://panel.alanadiniz.com   # yayındaki panel adresi
export PUSULA_APP_ID=com.alanadiniz.pusula        # paket kimliği, mağazaya ilk yüklemeden sonra değişmez
npx cap sync                                      # ayarları android/ ve ios/ projelerine yazar
```

`PUSULA_APP_ID` değiştirildiyse Android'de `android/app/build.gradle` içindeki `namespace` ve `applicationId`, iOS'ta Xcode'daki "Bundle Identifier" da aynı değere çekilmeli (`npx cap sync` bunları değiştirmez).

İkonlar ve açılış ekranı `assets/` klasöründen üretilmiştir; markayı değiştirince `npm run ikon` ile yeniden oluşturun.

## Android: Google Play'e yayın

1. `npx cap open android` ile projeyi Android Studio'da açın. Bir emülatörde veya telefonda çalıştırıp giriş yapın.
2. Sürüm: `android/app/build.gradle` içinde her yüklemede `versionCode`'u bir artırın, `versionName`'i güncelleyin.
3. İmza anahtarı: Android Studio > Build > Generate Signed App Bundle > "Create new" ile bir yükleme anahtarı (`.jks`) oluşturun. Bu dosyayı ve şifresini güvenli bir yerde saklayın, **repoya koymayın**.
4. Aynı menüden **Android App Bundle (.aab)**, `release` derlemesini üretin.
5. [Play Console](https://play.google.com/console)'da uygulama oluşturun ve şunları doldurun:
   - Uygulama erişimi: inceleme ekibi için bir demo hesabı verin (ör. örnek verili, aboneliği aktif bir firma).
   - Veri güvenliği formu: toplanan veriler (e-posta, ad, firma verileri); şifreli aktarım (HTTPS); hesap silme yöntemi: uygulama içinde **Hesabım > Hesabı sil**, web bağlantısı olarak `PUSULA_URL/hesap-silme`.
   - Gizlilik politikası adresi (`PUSULA_URL/gizlilik`), içerik derecelendirmesi, hedef kitle (18+, iş).
   - Ödemeler: "Uygulamada satın alma yok".
6. Önce **Dahili test**, sonra **Kapalı test** kanalına yükleyin. 2023 sonrasında açılan kişisel geliştirici hesaplarında üretime çıkmadan önce en az 12 test kullanıcısıyla 14 gün kapalı test zorunludur; kuruluş hesaplarında bu şart yoktur.
7. Üretim kanalına gönderin. İnceleme genellikle birkaç gün sürer.

## iOS: App Store'a yayın

1. macOS'ta `npx cap open ios` ile Xcode'u açın (bağımlılıklar Swift Package Manager ile gelir, CocoaPods gerekmez).
2. Signing & Capabilities: ekibinizi seçin, Bundle Identifier'ı `PUSULA_APP_ID` ile aynı yapın.
3. Sürüm: General sekmesinde Version (1.0.0) ve her yüklemede artan Build numarası.
4. [App Store Connect](https://appstoreconnect.apple.com)'te uygulamayı oluşturun ve şunları doldurun:
   - Kategori: İş. Fiyat: Ücretsiz.
   - Gizlilik etiketi (App Privacy): toplanan veriler.
   - Gizlilik politikası adresi: `PUSULA_URL/gizlilik`.
   - Hesap silme (5.1.1(v)): uygulamada **Hesabım > Hesabı sil**; firma sahipleri **Firma ayarları > Firmayı sil** ile firmayı ve tüm verisini silebilir.
5. Xcode > Product > Archive > Distribute App > App Store Connect ile yükleyin. Önce TestFlight'ta deneyin.
6. İncelemeye gönderirken "App Review Information" kısmına bir demo hesabı ve şu notu yazın:

   > Pusula, gıda ve diğer sektörlerdeki distribütör firmalara sözleşmeyle satılan bir B2B yönetim panelidir. Hesaplar firmaya açılır ve çalışanlar davetle katılır. Abonelik firmalar tarafından web'den satın alınır; uygulamada satın alma, fiyat veya satın almaya yönlendiren bağlantı yoktur (Guideline 3.1.3(c), Enterprise Services).

### Bilinen inceleme riski

Apple, yalnızca bir web sitesini saran uygulamaları 4.2 (Minimum Functionality) maddesiyle reddedebilir. Riski azaltmak için ilk sürümden önce veya ret gelirse şu yerel özellikler eklenebilir:

- sabah özeti ve kritik uyarılar için anlık bildirim (`@capacitor/push-notifications`);
- Face ID / parmak iziyle hızlı giriş;
- saha personeli için kamerayla raf fotoğrafı ve barkod okuma.

## Geliştirme

Yerelde çalışan paneli uygulamada açmak için (yalnızca geliştirme):

```bash
PUSULA_URL=http://192.168.1.20:3000 npx cap sync   # bilgisayarınızın yerel IP'si
```

HTTP adresi Android'de ayrıca `server.cleartext: true` ister; bunu mağaza derlemesinde açık bırakmayın.
