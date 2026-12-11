/**
 * ERP'ye özel salt okunur SQL sorguları.
 *
 * Her sorgu aynı sütun adlarını döndürür, böylece bağlayıcının geri kalanı ERP'den bağımsızdır:
 *   musteriler: code, name, grp
 *   urunler:    code, name
 *   satislar:   d, cust, prod, amount, cost (cost olmayabilir)   parametreler: @from, @to
 *   bakiyeler:  code, bal                                         (pozitif = müşteri borçlu)
 *   borclar:    code, d, amt                                      parametre: @since
 *   alislar:    d, supp, prod, qty, amount                        parametreler: @from, @to (supp: tedarikçi unvanı)
 *
 * ÖNEMLİ: Tablo ve alan adları ERP sürümüne ve firmanın kurulumuna göre değişebilir.
 * İlk kurulumda `--test` ile her sorguyu çalıştırıp sonuçları muhasebe raporlarıyla karşılaştırın.
 * Gerekirse config.json içindeki "sorgular" alanıyla herhangi bir sorguyu değiştirebilirsiniz.
 */

function logo(cfg) {
  const F = String(cfg.logo?.firma ?? "001").padStart(3, "0");
  const P = String(cfg.logo?.donem ?? "01").padStart(2, "0");
  if (!/^\d{3}$/.test(F) || !/^\d{2}$/.test(P)) throw new Error("Logo firma (3 hane) ve dönem (2 hane) numarası geçersiz");
  const T = (t) => `LG_${F}_${t}`, TP = (t) => `LG_${F}_${P}_${t}`;
  return {
    musteriler: `SELECT C.CODE AS code, C.DEFINITION_ AS name, C.SPECODE AS grp
      FROM ${T("CLCARD")} C WHERE C.ACTIVE = 0 AND C.CARDTYPE <> 22`,
    urunler: `SELECT I.CODE AS code, I.NAME AS name FROM ${T("ITEMS")} I WHERE I.ACTIVE = 0 AND I.CARDTYPE <> 22`,
    // TRCODE 7 perakende, 8 toptan satış faturası; 2 perakende, 3 toptan satış iadesi. LINENET: indirimler sonrası KDV hariç tutar.
    satislar: `SELECT CAST(S.DATE_ AS date) AS d, C.CODE AS cust, I.CODE AS prod,
        SUM(CASE WHEN S.TRCODE IN (2,3) THEN -S.LINENET ELSE S.LINENET END) AS amount
      FROM ${TP("STLINE")} S
      JOIN ${T("ITEMS")} I ON I.LOGICALREF = S.STOCKREF
      LEFT JOIN ${T("CLCARD")} C ON C.LOGICALREF = S.CLIENTREF
      WHERE S.TRCODE IN (2,3,7,8) AND S.LINETYPE = 0 AND S.CANCELLED = 0 AND S.INVOICEREF > 0
        AND S.DATE_ >= @from AND S.DATE_ < DATEADD(day, 1, @to)
      GROUP BY CAST(S.DATE_ AS date), C.CODE, I.CODE`,
    // SIGN 0 borç, 1 alacak
    bakiyeler: `SELECT C.CODE AS code, SUM(CASE WHEN L.SIGN = 0 THEN L.AMOUNT ELSE -L.AMOUNT END) AS bal
      FROM ${TP("CLFLINE")} L JOIN ${T("CLCARD")} C ON C.LOGICALREF = L.CLIENTREF
      WHERE L.CANCELLED = 0 GROUP BY C.CODE`,
    borclar: `SELECT C.CODE AS code, CAST(L.DATE_ AS date) AS d, SUM(L.AMOUNT) AS amt
      FROM ${TP("CLFLINE")} L JOIN ${T("CLCARD")} C ON C.LOGICALREF = L.CLIENTREF
      WHERE L.CANCELLED = 0 AND L.SIGN = 0 AND L.DATE_ >= @since
      GROUP BY C.CODE, CAST(L.DATE_ AS date)`,
    // TRCODE 1 satınalma faturası, 6 satınalma iade faturası. AMOUNT miktar, LINENET net tutar.
    alislar: `SELECT CAST(S.DATE_ AS date) AS d, C.DEFINITION_ AS supp, I.CODE AS prod,
        SUM(CASE WHEN S.TRCODE = 6 THEN -S.AMOUNT ELSE S.AMOUNT END) AS qty,
        SUM(CASE WHEN S.TRCODE = 6 THEN -S.LINENET ELSE S.LINENET END) AS amount
      FROM ${TP("STLINE")} S
      JOIN ${T("ITEMS")} I ON I.LOGICALREF = S.STOCKREF
      JOIN ${T("CLCARD")} C ON C.LOGICALREF = S.CLIENTREF
      WHERE S.TRCODE IN (1,6) AND S.LINETYPE = 0 AND S.CANCELLED = 0 AND S.INVOICEREF > 0
        AND S.DATE_ >= @from AND S.DATE_ < DATEADD(day, 1, @to)
      GROUP BY CAST(S.DATE_ AS date), C.DEFINITION_, I.CODE`,
  };
}

function mikro() {
  const net = "(sth_tutar - sth_iskonto1 - sth_iskonto2 - sth_iskonto3 - sth_iskonto4 - sth_iskonto5 - sth_iskonto6)";
  return {
    musteriler: `SELECT cari_kod AS code, cari_unvan1 AS name, cari_grup_kodu AS grp FROM CARI_HESAPLAR WHERE cari_iptal = 0`,
    urunler: `SELECT sto_kod AS code, sto_isim AS name FROM STOKLAR WHERE sto_iptal = 0`,
    // Faturalanmış çıkışlar satış, faturalanmış normal_iade girişleri satış iadesi.
    satislar: `SELECT CAST(sth_tarih AS date) AS d, sth_cari_kodu AS cust, sth_stok_kod AS prod,
        SUM(CASE WHEN sth_tip = 0 THEN -${net} ELSE ${net} END) AS amount
      FROM STOK_HAREKETLERI
      WHERE sth_iptal = 0 AND sth_cari_kodu <> ''
        AND sth_fat_uid <> '00000000-0000-0000-0000-000000000000'
        AND ((sth_tip = 1 AND sth_normal_iade = 0) OR (sth_tip = 0 AND sth_normal_iade = 1))
        AND sth_tarih >= @from AND sth_tarih < DATEADD(day, 1, @to)
      GROUP BY CAST(sth_tarih AS date), sth_cari_kodu, sth_stok_kod`,
    // cha_tip 0 borç, 1 alacak; cha_cari_cins 0 = cari hesap
    bakiyeler: `SELECT cha_kod AS code, SUM(CASE WHEN cha_tip = 0 THEN cha_meblag ELSE -cha_meblag END) AS bal
      FROM CARI_HESAP_HAREKETLERI WHERE cha_iptal = 0 AND cha_cari_cins = 0 GROUP BY cha_kod`,
    borclar: `SELECT cha_kod AS code, CAST(cha_tarihi AS date) AS d, SUM(cha_meblag) AS amt
      FROM CARI_HESAP_HAREKETLERI WHERE cha_iptal = 0 AND cha_cari_cins = 0 AND cha_tip = 0 AND cha_tarihi >= @since
      GROUP BY cha_kod, CAST(cha_tarihi AS date)`,
    // Faturalanmış normal girişler alış faturasıdır.
    alislar: `SELECT CAST(H.sth_tarih AS date) AS d, C.cari_unvan1 AS supp, H.sth_stok_kod AS prod,
        SUM(H.sth_miktar) AS qty, SUM(H.sth_tutar - H.sth_iskonto1 - H.sth_iskonto2 - H.sth_iskonto3 - H.sth_iskonto4 - H.sth_iskonto5 - H.sth_iskonto6) AS amount
      FROM STOK_HAREKETLERI H JOIN CARI_HESAPLAR C ON C.cari_kod = H.sth_cari_kodu
      WHERE H.sth_iptal = 0 AND H.sth_tip = 0 AND H.sth_normal_iade = 0
        AND H.sth_fat_uid <> '00000000-0000-0000-0000-000000000000'
        AND H.sth_tarih >= @from AND H.sth_tarih < DATEADD(day, 1, @to)
      GROUP BY CAST(H.sth_tarih AS date), C.cari_unvan1, H.sth_stok_kod`,
  };
}

function netsis() {
  return {
    musteriler: `SELECT CARI_KOD AS code, CARI_ISIM AS name, GRUP_KODU AS grp FROM TBLCASABIT`,
    urunler: `SELECT STOK_KODU AS code, STOK_ADI AS name FROM TBLSTSABIT`,
    // STHAR_FTIRSIP '1' satış faturası; GCKOD 'C' çıkış. Net tutar = net fiyat × miktar.
    // Satış iadeleri kurulumlara göre farklı kodlandığı için varsayılan sorguya dahil değildir.
    satislar: `SELECT CAST(STHAR_TARIH AS date) AS d, STHAR_CARIKOD AS cust, STOK_KODU AS prod,
        SUM(STHAR_NF * STHAR_GCMIK) AS amount
      FROM TBLSTHAR
      WHERE STHAR_GCKOD = 'C' AND STHAR_FTIRSIP = '1'
        AND STHAR_TARIH >= @from AND STHAR_TARIH < DATEADD(day, 1, @to)
      GROUP BY CAST(STHAR_TARIH AS date), STHAR_CARIKOD, STOK_KODU`,
    bakiyeler: `SELECT CARI_KOD AS code, SUM(ISNULL(BORC,0) - ISNULL(ALACAK,0)) AS bal FROM TBLCAHAR GROUP BY CARI_KOD`,
    borclar: `SELECT CARI_KOD AS code, CAST(TARIH AS date) AS d, SUM(BORC) AS amt
      FROM TBLCAHAR WHERE ISNULL(BORC,0) > 0 AND TARIH >= @since GROUP BY CARI_KOD, CAST(TARIH AS date)`,
    // STHAR_FTIRSIP '2' alış faturası; GCKOD 'G' giriş.
    alislar: `SELECT CAST(H.STHAR_TARIH AS date) AS d, C.CARI_ISIM AS supp, H.STOK_KODU AS prod,
        SUM(H.STHAR_GCMIK) AS qty, SUM(H.STHAR_NF * H.STHAR_GCMIK) AS amount
      FROM TBLSTHAR H JOIN TBLCASABIT C ON C.CARI_KOD = H.STHAR_CARIKOD
      WHERE H.STHAR_GCKOD = 'G' AND H.STHAR_FTIRSIP = '2'
        AND H.STHAR_TARIH >= @from AND H.STHAR_TARIH < DATEADD(day, 1, @to)
      GROUP BY CAST(H.STHAR_TARIH AS date), C.CARI_ISIM, H.STOK_KODU`,
  };
}

const ADAPTERS = { logo, mikro, netsis };

export function queriesFor(cfg) {
  const make = ADAPTERS[cfg.erp];
  if (!make) throw new Error(`Desteklenmeyen ERP: ${cfg.erp}. logo, mikro veya netsis olmalı.`);
  return { ...make(cfg), ...(cfg.sorgular ?? {}) };
}
