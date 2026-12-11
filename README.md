# Pusula

Gıda distribütörleri ve toptancılar için çoklu firmalı (multi-tenant) günlük yönetim paneli. Firma sahibi her sabah dün kapanan günü, ayın hedefe göre gidişatını, nakit durumunu, alacak riskini ve son kullanma tarihi yaklaşan stoğu tek ekranda görür.

## Özellikler

- **Günün özeti:** dünkü ciro, ay başından beri ciro, ay sonu tahmini, hedef ve geçen yıl karşılaştırması, otomatik uyarılar
- **Satış:** 45 günlük günlük ciro, kanal kırılımı (zincir, yerel market, HoReCa), ürün ve müşteri sıralamaları, brüt marj
- **Finans:** 30 günlük nakit akış tahmini, alacak yaşlandırma ve DSO, çek/senet ve ödeme takvimi, kredi limit doluluğu
- **Stok:** stok değeri ve stok günü, son kullanma tarihi yaklaşan partiler
- **Veri kaynakları:** Excel (.xlsx) ve CSV yükleme, yükleme geçmişi, firma kullanıcıları
- **Çoklu firma ve roller:** her sorgu oturumdaki firmayla sınırlıdır; roller sahip, yönetici, izleyici (izleyici veri yükleyemez)

## Teknoloji

Next.js 16 (App Router, Server Actions), React 19, TypeScript, PostgreSQL, Drizzle ORM, jose (oturum), bcryptjs, ExcelJS, Papa Parse.

## Kurulum

```bash
npm install
cp .env.example .env          # DATABASE_URL ve SESSION_SECRET'ı doldurun
docker compose up -d          # yerel PostgreSQL (isteğe bağlı)
npm run db:migrate            # tabloları oluşturur
npm run db:seed               # 3 demo firma ve ~14 aylık örnek veri
npm run dev                   # http://localhost:3000
```

Demo girişleri (şifre hepsinde `demo1234`):

| E-posta | Erişim |
| --- | --- |
| patron@pusula.demo | Üç firma, sahip |
| yonetici@akdeniz.demo | Akdeniz Gıda, yönetici |
| izleyici@marmara.demo | Marmara Toptan, izleyici |

## Veri yükleme biçimi

İlk satır başlık olmalı. Zorunlu sütunlar `tarih`, `kanal`, `tutar`; isteğe bağlı `müşteri`, `ürün`, `maliyet`. Tarih `YYYY-AA-GG` veya `GG.AA.YYYY`; tutarlar `1.234,56` veya `1234.56` yazılabilir. Dosyadaki günlerin eski kayıtları yenileriyle değiştirilir, aynı dosyanın iki kez yüklenmesi çift saymaz. Şablon panelden indirilebilir.

## Testler

```bash
npm test        # birim testleri (içe aktarma ayrıştırıcı, tahmin hesapları)
npm run lint    # TypeScript kontrolü
```

## Yol haritası

1. Logo, Mikro ve Netsis için otomatik eşitleme (yerel ajan veya ERP veritabanından salt okunur görünüm)
2. Kasa/banka, cari ve çek/senet için dosya yükleme şablonları
3. Operasyon (OTIF, araç doluluğu, saha satış) ve Piyasa (TCMB kurları, tedarikçi ve rakip fiyatları) ekranları
4. Firma yönetimi: kullanıcı davet, şifre sıfırlama, hedef girişi
5. Abonelik ve faturalama (iyzico veya PayTR), KVKK metinleri, denetim kaydı
6. Sabah özeti e-postası ve WhatsApp bildirimi
