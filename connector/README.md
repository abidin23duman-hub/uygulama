# Pusula Bağlayıcı

Logo (Tiger, Go3), Mikro ve Netsis veritabanlarından **salt okunur** sorgularla veri okuyup Pusula paneline gönderen küçük bir programdır. ERP sunucusunda veya ERP veritabanına erişebilen herhangi bir Windows/Linux makinede çalışır. Sunucuya dışarıdan erişim açmak gerekmez; bağlayıcı yalnızca dışarıya (Pusula'ya) HTTPS ile bağlanır.

## Gönderilen veriler

| Veri | Kaynak | Sıklık |
| --- | --- | --- |
| Stok kartları | Logo `ITEMS`, Mikro `STOKLAR`, Netsis `TBLSTSABIT` | Her eşitlemede |
| Cari kartlar, kanal, bakiye ve yaşlandırma | Logo `CLCARD` + `CLFLINE`, Mikro `CARI_HESAPLAR` + `CARI_HESAP_HAREKETLERI`, Netsis `TBLCASABIT` + `TBLCAHAR` | Her eşitlemede |
| Satış faturası satırları (günlük, cari ve ürün bazında net tutar) | Logo `STLINE`, Mikro `STOK_HAREKETLERI`, Netsis `TBLSTHAR` | İlk kurulumda son 400 gün, sonra her seferinde son 45 gün |
| Alış faturası satırları (tedarikçi, ürün, miktar, net tutar) | Logo `STLINE` (TRCODE 1, 6), Mikro `STOK_HAREKETLERI` (sth_tip 0), Netsis `TBLSTHAR` (giriş faturası) | Satışlarla aynı |

Yaşlandırma: ERP'lerde açık kalem eşleştirmesi her zaman tutulmadığı için ödemelerin en eski borçları kapattığı varsayılır ve kalan bakiye en yeni borç kayıtlarına dağıtılır.

## Kurulum

1. Sunucuya [Node.js 20 veya üstü](https://nodejs.org) kurun.
2. Bu klasörü sunucuya kopyalayın ve içinde `npm install` çalıştırın.
3. SQL Server'da yalnızca okuma yetkili bir kullanıcı açın (ERP veritabanında `db_datareader` rolü yeterlidir).
4. Pusula panelinde **Veri kaynakları → Yeni bağlantı** ile bağlantı oluşturun ve verilen ayarları kopyalayın.
5. `config.example.json` dosyasını `config.json` olarak kopyalayın; panelden aldığınız `apiUrl`, `apiKey`, `erp` (ve Logo için `firma`, `donem`) değerlerini ve SQL bağlantı bilgilerini girin.
6. Deneme: `node src/index.mjs --test`. Panel bağlantısını ve her sorguyu dener, satır sayılarını ve ilk satırı yazar, hiçbir şey göndermez.
7. İlk eşitleme: `node src/index.mjs --once`.
8. Sürekli çalıştırma için iki yol:
   - Windows Görev Zamanlayıcı ile saatte bir `node C:\pusula-baglayici\src\index.mjs --once --config C:\pusula-baglayici\config.json`
   - veya `node src/index.mjs` komutunu bir servis olarak çalıştırın (ör. NSSM); `aralikDakika` aralığında kendisi tekrarlar.

## Ayarlar

| Alan | Açıklama |
| --- | --- |
| `kanalEslestirme` | ERP'deki cari özel kodu / grup kodunu Pusula kanalına eşler: `{"ZNC": "zincir", "HRC": "horeca"}`. Kodun başı eşleşmesi yeterlidir. |
| `varsayilanKanal` | Eşleşmeyen cariler için kanal (`zincir`, `yerel`, `horeca`). |
| `ilkYuklemeGun` / `artimliGun` | İlk yüklemede ve sonraki eşitlemelerde kaç gün geriye gidileceği. |
| `sorgular` | Herhangi bir varsayılan sorguyu değiştirmek için: `musteriler`, `urunler`, `satislar`, `alislar`, `bakiyeler`, `borclar`. Sütun adları `src/adapters.mjs` başındaki açıklamadaki gibi olmalıdır. |

## Doğrulama notu

Varsayılan sorgular yaygın şemalara göre yazılmıştır, ancak tablo ve alan adları ERP sürümüne ve kurulumuna göre farklılık gösterebilir. Her yeni müşteride `--test` çıktısını ve ilk eşitlemeden sonra panel rakamlarını ERP'deki satış ve cari bakiye raporlarıyla karşılaştırın. Özellikle:

- **Logo:** satışlar `TRCODE` 7 ve 8, iadeler 2 ve 3 ile alınır; maliyet varsayılan sorguda yoktur.
- **Mikro:** faturalanmış stok çıkışları satış, faturalanmış iade girişleri iade sayılır; tutar iskontolar düşülmüş net tutardır.
- **Netsis:** varsayılan sorgu satış iadelerini içermez; iade kodlaması kuruluma göre değiştiği için gerekiyorsa `sorgular.satislar` ile ekleyin.

Bağlayıcının karşılaştığı hatalar (SQL bağlantısı, sorgu hatası) paneldeki **Son eşitlemeler** tablosunda görünür.
