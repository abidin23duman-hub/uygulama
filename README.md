# Pusula

Gıda distribütörleri ve toptancılar için çoklu firmalı (multi-tenant) günlük yönetim paneli. Firma sahibi her sabah dün kapanan günü, ayın hedefe göre gidişatını, nakit durumunu, alacak riskini ve son kullanma tarihi yaklaşan stoğu tek ekranda görür.

## Özellikler

- **Günün özeti:** dünkü ciro, ay başından beri ciro, ay sonu tahmini, hedef ve geçen yıl karşılaştırması, otomatik uyarılar
- **Satış:** 45 günlük günlük ciro, kanal kırılımı (zincir, yerel market, HoReCa), ürün ve müşteri sıralamaları, brüt marj
- **Finans:** 30 günlük nakit akış tahmini, alacak yaşlandırma ve DSO, çek/senet ve ödeme takvimi, kredi limit doluluğu
- **Stok:** stok değeri ve stok günü, son kullanma tarihi yaklaşan partiler
- **Veri kaynakları:** Logo, Mikro ve Netsis bağlantıları (bağlayıcı ajan + API anahtarı), Excel (.xlsx) ve CSV yükleme, eşitleme ve yükleme geçmişi, firma kullanıcıları
- **Piyasa:** TCMB döviz kurları (her gün otomatik), sahadan telefonla veya Excel ile girilen rakip/raf fiyatları ve liste fiyatıyla karşılaştırma, ERP alış faturalarından tedarikçi fiyat değişimleri
- **Hedefler:** aylık ciro hedefi girişi, geçen yıl ve gerçekleşen karşılaştırması, büyüme oranıyla toplu doldurma
- **Ekip:** davet bağlantısıyla kullanıcı ekleme (7 gün geçerli, tek kullanımlık), rol değiştirme, kullanıcı çıkarma
- **Sektörler:** firma kurulurken 10 sektörden biri seçilir (gıda, içecek, temizlik/kozmetik, FMCG/tütün, toptancı/cash & carry, ilaç/medikal depo, yapı malzemesi/hırdavat, oto yedek parça, tarım/yem/gübre, market zinciri). Kanal adları, ekran başlıkları, öne çıkan modüller (SKT/miat, çek ve senet portföyü, şube kırılımı, yavaş dönen stok) ve örnek veri sektöre göre değişir. Tanımlar `src/lib/sectors.ts` içinde
- **Firma oluşturma:** `/kayit` sayfasından sektör seçerek firma açma, isteğe bağlı sektöre uygun örnek veri; Firma ayarlarından sektör değiştirme, örnek verileri silme ve yeni firma ekleme
- **Hesap ve veri silme:** kullanıcı Hesabım sayfasından kendi hesabını, firma sahibi Firma ayarlarından firmayı ve tüm verisini silebilir; girişsiz bilgi sayfası `/hesap-silme`
- **Yasal metinler:** `/gizlilik` (gizlilik politikası ve KVKK aydınlatma metni), `/kosullar` (kullanım koşulları). Şirket bilgileri `LEGAL_*` ortam değişkenlerinden gelir; avukat kontrolü sonrası `LEGAL_APPROVED=1` ile taslak uyarısı kalkar
- **Yapay zekâ (Profesyonel ve Kurumsal paketler, deneme süresinde de açık):** Claude API ile çalışır, `ANTHROPIC_API_KEY` yoksa ekranlarda bilgi mesajı görünür ve başka hiçbir şey etkilenmez. Firma başına günlük sınırlar ve token kullanımı `ai_usage` tablosunda tutulur (`AI_DAILY_LIMIT*`).
  - **Asistan** (`/panel/asistan`): "Bu ay en çok hangi müşterinin ödemesi gecikti?" gibi Türkçe sorular. Model SQL yazmaz; yalnızca okuyan ve oturumdaki firmaya sınırlı hazır sorgu araçlarını çağırır (`src/lib/ai/tools.ts`)
  - **Günün yorumu** (Günün özeti): dün, son 7 gün, kanal, müşteri ve ürün hareketlerinden üretilen 3-5 maddelik açıklama ve bugünkü öneri. Günde bir kez üretilip `ai_insights` tablosunda saklanır; yönetici yeniletebilir
  - **Akıllı tahmin** (`/panel/tahmin`): stok tükenme tarihi ve sipariş önerisi (son 14/42 gün tüketimi, geçen yıla göre mevsim düzeltmesi), siparişi geciken veya alımı azalan müşteriler, 0-100 tahsilat riski puanı. Hesaplar kurallıdır ve anahtar olmadan da çalışır (`src/lib/forecast.ts`); yapay zekâ bunlardan günün 3-5 eylem önerisini yazar
  - **Belge okuma** (`/panel/belge`): alış faturası, irsaliye/teslim fişi, çek/senet ve rakip fiyat etiketinin fotoğrafı ya da PDF'i okunur, kullanıcı düzeltip onaylayınca alışlara, ödeme takvimine, çek-senet takibine veya rakip fiyatlarına yazılır. Fotoğraf tarayıcıda küçültülür, görüntü saklanmaz; onaylanan belgeler `documents` tablosunda tutulur (irsaliyeler teslimat kaydı olarak). Saha personeli yalnızca rakip fiyatı okutabilir
- **Çoklu firma ve roller:** her sorgu oturumdaki firmayla sınırlıdır; roller sahip, yönetici, saha personeli, izleyici (saha personeli yalnızca rakip fiyatı girer; izleyici veri giremez)

## Teknoloji

Next.js 16 (App Router, Server Actions), React 19, TypeScript, PostgreSQL, Drizzle ORM, jose (oturum), bcryptjs, ExcelJS, Papa Parse.

## Kurulum

```bash
npm install
cp .env.example .env          # DATABASE_URL ve SESSION_SECRET'ı doldurun
docker compose up -d          # yerel PostgreSQL (isteğe bağlı)
npm run db:migrate            # tabloları oluşturur
npm run db:seed               # farklı sektörlerden 6 demo firma ve ~14 aylık örnek veri
npm run dev                   # http://localhost:3000
```

### Vercel'e yayınlama

Vercel derlemesi `vercel-build` betiğini çalıştırır: önce `scripts/migrate.mjs` ile `drizzle/` klasöründeki migration'lar `DATABASE_URL` veritabanına uygulanır, sonra `next build` çalışır. Uygulanmış migration'lar atlandığı için her deploy'da güvenle çalışır; boş bir Neon veritabanında tablolar ilk deploy'da kurulur. Şema değişince `npm run db:generate` ile yeni migration üretip commit etmek yeterlidir.

Vercel'de tanımlanması gereken ortam değişkenleri: `DATABASE_URL`, `SESSION_SECRET`, `PUBLIC_URL` (ör. `https://uygulama-pi.vercel.app`), `CRON_SECRET`, `ADMIN_EMAILS`. Ödeme ve yasal metin değişkenleri `.env.example` içinde.

### Döviz kurları (TCMB)

Kurlar `fx_rates` tablosunda tutulur ve tüm firmalar için ortaktır. Piyasa ekranı açıldığında eksik günler kendiliğinden çekilir; ayrıca sunucuda günde bir kez (ör. hafta içi 15:45 sonrası) şu çağrıyı zamanlayın:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://ALAN-ADINIZ/api/cron/kurlar          # son 7 gün
curl -H "Authorization: Bearer $CRON_SECRET" "https://ALAN-ADINIZ/api/cron/kurlar?gun=400" # ilk kurulumda geçmiş
```

Vercel'de `vercel.json` içindeki cron tanımı bu ucu her gün 13:00 UTC'de (16:00 TSİ) çağırır; Vercel `CRON_SECRET` değerini başlığa kendisi ekler. Hobby planında cron günde en fazla bir kez çalışır ve saat o saat dilimi içinde kayabilir.

Demo girişleri (şifre hepsinde `demo1234`):

| E-posta | Erişim |
| --- | --- |
| patron@pusula.demo | Altı firma (gıda, yapı, ilaç, market zinciri), sahip |
| yonetici@akdeniz.demo | Akdeniz Gıda, yönetici |
| izleyici@marmara.demo | Marmara Toptan, izleyici |

## Veri yükleme biçimi

İlk satır başlık olmalı. Zorunlu sütunlar `tarih`, `kanal`, `tutar`; isteğe bağlı `müşteri`, `ürün`, `maliyet`. Tarih `YYYY-AA-GG` veya `GG.AA.YYYY`; tutarlar `1.234,56` veya `1234.56` yazılabilir. Dosyadaki günlerin eski kayıtları yenileriyle değiştirilir, aynı dosyanın iki kez yüklenmesi çift saymaz. Şablon panelden indirilebilir.

Alacak yaşlandırma (müşteri + 0-30/31-60/61-90/90+ sütunları, ya da müşteri + fatura tarihi + kalan tutar) ve stok (ürün, son kullanma tarihi, miktar, tutar) dosyaları aynı ekrandan yüklenir. Bu iki dosya o anki durumun tamamıdır ve öncekinin yerine geçer.

## ERP bağlantıları

ERP veritabanları genellikle müşterinin kendi sunucusundadır. Bu yüzden `connector/` klasöründeki **Pusula Bağlayıcı** müşterinin sunucusuna kurulur, veriyi salt okunur sorgularla okur ve firmaya özel API anahtarıyla aşağıdaki uçlara gönderir. Kurulum için [connector/README.md](connector/README.md).

| Uç | Açıklama |
| --- | --- |
| `GET /api/v1/ping` | Anahtar testi, firma adını döner |
| `POST /api/v1/products` | Stok kartları (kodla güncellenir) |
| `POST /api/v1/customers` | Cari kartlar, kanal, yaşlandırma |
| `POST /api/v1/sales` | `from`–`to` aralığındaki satışları değiştirir |
| `POST /api/v1/cash_accounts` | Kasa ve banka bakiyeleri |
| `POST /api/v1/rapor` | Bağlayıcının ERP tarafındaki hatalarını bildirir |

Anahtarlar veritabanında yalnızca SHA-256 özeti olarak saklanır ve oluşturulduklarında bir kez gösterilir. Her istek anahtarın ait olduğu firmayla sınırlıdır.

## Abonelik ve ödeme (iyzico)

Her firma açıldığında 14 günlük deneme başlar (`TRIAL_DAYS`). Deneme veya ödenmiş dönem bitince panel kapanır ve yalnızca **Abonelik** sayfası açılır; veriler silinmez. Yenileme ödemesi alınamazsa 3 gün ek süre tanınır. Erişim kuralı `src/lib/billing.ts` içindeki `accessOf()`.

Planlar ve fiyatlar `src/lib/plans.ts` içinde; fiyatlar `PLAN_BASLANGIC_TL`, `PLAN_PROFESYONEL_TL`, `PLAN_KURUMSAL_TL` ile değiştirilebilir (varsayılan 2.500 / 6.000 / 12.000 ₺, aylık, KDV hariç).

Kurulum:

1. iyzico merchant panelinden (önce sandbox: https://sandbox-merchant.iyzipay.com) API ve gizli anahtarı alın, `.env`'ye `IYZICO_API_KEY`, `IYZICO_SECRET_KEY` yazın. Canlıda `IYZICO_BASE_URL=https://api.iyzipay.com`.
2. Abonelik ürününü ve planları oluşturun, çıkan kodları `.env`'ye yazın:
   ```bash
   npx tsx scripts/iyzico-kurulum.ts
   ```
3. `PUBLIC_URL`'i ayarlayın (iyzico ödeme sonrası `PUBLIC_URL/api/odeme/iyzico/donus` adresine döner).
4. Merchant panelinde bildirim (webhook) adresi olarak `PUBLIC_URL/api/odeme/iyzico/bildirim` girin. İmza doğrulaması için iyzico'dan imza özelliğini açtırıp `IYZICO_MERCHANT_ID` yazın. Bildirim içeriğine tek başına güvenilmez; abonelik durumu her bildirimde iyzico'dan sorgulanır.

Anahtar yokken geliştirme ortamında (veya `BILLING_TEST_MODE=1` ile) ödeme adımı taklit edilir: "Ödemeye geç" bir test onay sayfası açar. Canlıda anahtar yoksa abonelik başlatılamaz.

Mobil uygulamada (Kullanıcı Ajanı'nda `PusulaApp` işareti varsa) fiyat, plan, ödeme düğmesi ve abonelik bağlantısı gösterilmez; abonelik yalnızca web'den yönetilir.

PayTR alternatifi: `src/lib/iyzico.ts` ile aynı arayüzde (ödeme formu başlatma, dönüş doğrulama, bildirim) bir sağlayıcı eklenerek bağlanabilir; şu an yalnızca iyzico var.

## Mobil uygulama (Android ve iOS)

`mobile/` klasöründe paneli açan Capacitor kabuğu var. Mağaza kuralları gereği uygulamada ödeme, fiyat ve abonelik bağlantısı gösterilmez. Kurulum ve Google Play / App Store yayın adımları: [mobile/README.md](mobile/README.md).

## Testler

```bash
npm test                     # birim testleri (içe aktarma ayrıştırıcı, tahmin hesapları)
cd connector && npm test     # bağlayıcı testleri (yaşlandırma, kanal eşleştirme, eşitleme turu)
npm run lint                 # TypeScript kontrolü
```

## Yol haritası

1. Bağlayıcı: kasa/banka, çek/senet ve stok partisi (SKT) sorguları; Windows kurulum paketi
2. Kasa/banka, cari ve çek/senet için dosya yükleme şablonları
3. Operasyon ekranı (OTIF, araç doluluğu, saha satış)
4. Davetlerin e-postayla otomatik gönderimi, şifre sıfırlama, kanal bazında hedef
5. e-Fatura/e-Arşiv entegrasyonu, plan yükseltme, KVKK metinleri, denetim kaydı
6. Sabah özeti e-postası ve WhatsApp bildirimi
