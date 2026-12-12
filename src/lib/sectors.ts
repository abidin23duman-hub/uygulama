import type { Channel } from "@/db/schema";

/**
 * Sektör tanımları. Veri modeli her sektörde aynıdır (üç kanal yuvası: zincir, yerel, horeca);
 * sektör yalnızca bu yuvaların adını, ekranlarda kullanılan terimleri, hangi modüllerin
 * öne çıkacağını ve örnek veriyi belirler.
 */
export const SECTOR_IDS = ["gida", "icecek", "temizlik", "fmcg", "toptanci", "ilac", "yapi", "oto", "tarim", "market"] as const;
export type SectorId = (typeof SECTOR_IDS)[number];

type Demo = {
  /** ad, liste fiyatı, brüt marj, raf ömrü kısa mı (SKT partileri için) */
  products: [string, number, number, boolean][];
  /** müşteri / şube adları, kanal yuvasına göre */
  customers: [string, Channel][];
  suppliers: string[];
  competitors: string[];
  /** kanal yuvalarının ciro payı */
  mix: [number, number, number];
};

export type Sector = {
  id: SectorId;
  label: string;
  desc: string;
  channels: Record<Channel, string>;
  /** Müşteri yerine kullanılan kelime (market zincirinde şube). */
  party: { one: string; many: string };
  /** Rakip fiyatı girilirken "nokta" alanının adı */
  point: string;
  modules: {
    /** Son kullanma tarihi takibi */
    skt: boolean;
    /** Çek ve senet portföyü öne çıkarılır */
    cek: boolean;
    /** Müşteri alacakları ve kredi limitleri (perakende zincirinde yok) */
    alacak: boolean;
  };
  /** SKT yaklaşan parti için öneriler: [10 günden az, 30 günden az] */
  sktAdvice: [string, string];
  sktLabel: string;
  demo: Demo;
};

const S = (x: Sector) => x;

export const SECTORS: Record<SectorId, Sector> = {
  gida: S({
    id: "gida", label: "Gıda dağıtımı", desc: "Kuru gıda, süt ürünleri, şarküteri",
    channels: { zincir: "Zincir market", yerel: "Yerel market", horeca: "HoReCa" },
    party: { one: "Müşteri", many: "Müşteriler" }, point: "Market / nokta",
    modules: { skt: true, cek: false, alacak: true },
    sktAdvice: ["İndirimli HoReCa satışı", "Saha ekibine öncelik"], sktLabel: "Son kullanma tarihi",
    demo: {
      products: [["Ayçiçek yağı 5 L", 520, 0.085, false], ["Baldo pirinç 2,5 kg", 210, 0.12, false], ["Spagetti makarna 500 g", 24, 0.14, false], ["Toz şeker 5 kg", 190, 0.07, false], ["Domates salçası 830 g", 95, 0.16, false], ["Siyah çay 1 kg", 310, 0.18, false], ["Zeytinyağı 1 L", 420, 0.13, false], ["Beyaz peynir 1 kg", 290, 0.19, true], ["Kaşar peyniri 700 g", 330, 0.17, true], ["UHT süt 1 L", 38, 0.1, true], ["Süzme yoğurt 1 kg", 95, 0.2, true], ["Yeşil zeytin 1 kg", 190, 0.22, true]],
      customers: [["Kuzey Yıldızı Market Zinciri", "zincir"], ["Bereket Süpermarketleri", "zincir"], ["Ekonomik Gross", "zincir"], ["Çınar Market", "yerel"], ["Güneş Bakkaliye", "yerel"], ["Ata Şarküteri", "yerel"], ["Doğa Market", "yerel"], ["Liman Otel", "horeca"], ["Sofra Restoran Grubu", "horeca"], ["Kampüs Yemek Hizmetleri", "horeca"]],
      suppliers: ["Toros Yağ Sanayi", "Anadolu Un Fabrikası", "Karadeniz Çay İşletmesi", "Yeşilova Süt Ürünleri", "Ege Bakliyat", "Çukurova Makarna"],
      competitors: ["Anadolu Toptan", "Ege Gıda Dağıtım", "Kardeşler Toptan"], mix: [0.38, 0.32, 0.3],
    },
  }),
  icecek: S({
    id: "icecek", label: "İçecek dağıtımı", desc: "Su, meşrubat, meyve suyu, enerji içeceği",
    channels: { zincir: "Zincir market", yerel: "Bakkal ve büfe", horeca: "HoReCa" },
    party: { one: "Müşteri", many: "Müşteriler" }, point: "Market / nokta",
    modules: { skt: true, cek: false, alacak: true },
    sktAdvice: ["Büfe ve bakkala kampanyalı satış", "Saha ekibine öncelik"], sktLabel: "Son kullanma tarihi",
    demo: {
      products: [["Doğal kaynak suyu 0,5 L ×12", 96, 0.14, false], ["Damacana su 19 L", 110, 0.22, false], ["Kola 1 L ×12", 420, 0.11, false], ["Gazoz 1 L ×6", 150, 0.13, false], ["Maden suyu 200 ml ×24", 230, 0.17, false], ["Şeftali meyve suyu 1 L ×12", 480, 0.12, true], ["Ayran 200 ml ×20", 210, 0.15, true], ["Enerji içeceği 250 ml ×24", 960, 0.16, false], ["Soğuk çay 330 ml ×24", 520, 0.14, false], ["Limonata 1 L ×6", 260, 0.18, true]],
      customers: [["Kuzey Yıldızı Market Zinciri", "zincir"], ["Bereket Süpermarketleri", "zincir"], ["Ekonomik Gross", "zincir"], ["Köşe Büfe", "yerel"], ["Güneş Bakkaliye", "yerel"], ["Sahil Kantin", "yerel"], ["Durak Tekel ve Büfe", "yerel"], ["Liman Otel", "horeca"], ["Sofra Restoran Grubu", "horeca"], ["Kampüs Kafe Zinciri", "horeca"]],
      suppliers: ["Pınarbaşı Su", "Anadolu Meşrubat", "Ege Meyve Suyu", "Toroslar Maden Suyu"],
      competitors: ["Bölge İçecek Dağıtım", "Kardeşler Toptan", "Akın Su"], mix: [0.34, 0.41, 0.25],
    },
  }),
  temizlik: S({
    id: "temizlik", label: "Temizlik ve kozmetik", desc: "Deterjan, kâğıt, kişisel bakım",
    channels: { zincir: "Zincir market", yerel: "Kozmetik ve parfümeri", horeca: "Kurumsal (otel, hastane)" },
    party: { one: "Müşteri", many: "Müşteriler" }, point: "Mağaza / nokta",
    modules: { skt: false, cek: true, alacak: true },
    sktAdvice: ["Kampanyalı satış", "Saha ekibine öncelik"], sktLabel: "Son kullanma tarihi",
    demo: {
      products: [["Toz deterjan 9 kg", 420, 0.16, false], ["Sıvı deterjan 3 L", 260, 0.18, false], ["Bulaşık deterjanı 1,5 L", 95, 0.2, false], ["Tuvalet kâğıdı 32'li", 330, 0.12, false], ["Kâğıt havlu 12'li", 240, 0.13, false], ["Çamaşır suyu 4 L", 85, 0.22, false], ["Şampuan 500 ml", 140, 0.26, false], ["Duş jeli 750 ml", 125, 0.25, false], ["Diş macunu 100 ml", 75, 0.24, false], ["Islak mendil 90'lı", 45, 0.28, false]],
      customers: [["Kuzey Yıldızı Market Zinciri", "zincir"], ["Bereket Süpermarketleri", "zincir"], ["Ekonomik Gross", "zincir"], ["Lale Kozmetik", "yerel"], ["Gül Parfümeri", "yerel"], ["Işıl Kozmetik", "yerel"], ["Mahalle Temizlik Market", "yerel"], ["Liman Otel", "horeca"], ["Şifa Özel Hastanesi", "horeca"], ["Yıldız Tesis Yönetimi", "horeca"]],
      suppliers: ["Anadolu Kimya", "Marmara Kâğıt", "Ege Kozmetik Üretim", "Trakya Ambalaj"],
      competitors: ["Bölge Temizlik Dağıtım", "Kardeşler Toptan", "Parlak Kozmetik"], mix: [0.46, 0.3, 0.24],
    },
  }),
  fmcg: S({
    id: "fmcg", label: "FMCG ve tütün", desc: "Sigara, şekerleme, atıştırmalık, kart",
    channels: { zincir: "Zincir market", yerel: "Bakkal ve tekel bayi", horeca: "Akaryakıt istasyonu" },
    party: { one: "Müşteri", many: "Müşteriler" }, point: "Bayi / nokta",
    modules: { skt: true, cek: false, alacak: true },
    sktAdvice: ["Bayiye kampanyalı satış", "Saha ekibine öncelik"], sktLabel: "Son kullanma tarihi",
    demo: {
      products: [["Sigara, A markası (karton)", 1050, 0.04, false], ["Sigara, B markası (karton)", 980, 0.04, false], ["Çikolata 80 g ×24", 720, 0.15, true], ["Gofret 40 g ×36", 430, 0.17, true], ["Cips 150 g ×12", 420, 0.16, true], ["Sakız ×100", 600, 0.18, false], ["Kuruyemiş karışık 200 g ×12", 690, 0.19, true], ["Çakmak ×50", 450, 0.22, false], ["Hazır kart 100 TL", 100, 0.03, false]],
      customers: [["Kuzey Yıldızı Market Zinciri", "zincir"], ["Bereket Süpermarketleri", "zincir"], ["Ekonomik Gross", "zincir"], ["Merkez Tekel Bayi", "yerel"], ["Güneş Bakkaliye", "yerel"], ["Köşe Büfe", "yerel"], ["Çarşı Tekel", "yerel"], ["Otoyol Akaryakıt", "horeca"], ["Kavşak Petrol", "horeca"], ["Sahil Akaryakıt", "horeca"]],
      suppliers: ["Anadolu Tütün Dağıtım", "Ege Şekerleme", "Marmara Atıştırmalık", "Kuruyemişçi Hasan"],
      competitors: ["Bölge Tütün Dağıtım", "Kardeşler Toptan", "Yıldız Dağıtım"], mix: [0.3, 0.5, 0.2],
    },
  }),
  toptanci: S({
    id: "toptanci", label: "Toptancı / cash & carry", desc: "Çok kategorili toptan satış",
    channels: { zincir: "Perakende (market, bakkal)", yerel: "Esnaf ve küçük işletme", horeca: "HoReCa ve toplu tüketim" },
    party: { one: "Müşteri", many: "Müşteriler" }, point: "Mağaza / nokta",
    modules: { skt: true, cek: true, alacak: true },
    sktAdvice: ["Mağaza içi indirim", "Raf önüne alın"], sktLabel: "Son kullanma tarihi",
    demo: {
      products: [["Ayçiçek yağı 5 L", 520, 0.07, false], ["Toz şeker 5 kg", 190, 0.06, false], ["Un 25 kg", 780, 0.08, false], ["Siyah çay 1 kg", 310, 0.14, false], ["Toz deterjan 9 kg", 420, 0.12, false], ["Tuvalet kâğıdı 32'li", 330, 0.1, false], ["Kola 1 L ×12", 420, 0.09, false], ["Beyaz peynir 1 kg", 290, 0.15, true], ["Kaşar peyniri 700 g", 330, 0.14, true], ["Plastik bardak ×1000", 260, 0.2, false]],
      customers: [["Çınar Market", "zincir"], ["Güneş Bakkaliye", "zincir"], ["Doğa Market", "zincir"], ["Usta Pide Salonu", "yerel"], ["Kuaför Elif", "yerel"], ["Ofis Kırtasiye", "yerel"], ["Mahalle Fırını", "yerel"], ["Liman Otel", "horeca"], ["Sofra Restoran Grubu", "horeca"], ["Kampüs Yemek Hizmetleri", "horeca"]],
      suppliers: ["Toros Yağ Sanayi", "Anadolu Un Fabrikası", "Anadolu Kimya", "Marmara Kâğıt", "Yeşilova Süt Ürünleri"],
      competitors: ["Bölge Cash & Carry", "Kardeşler Toptan", "Mega Toptan"], mix: [0.42, 0.28, 0.3],
    },
  }),
  ilac: S({
    id: "ilac", label: "İlaç ve medikal depo", desc: "Ecza deposu, medikal sarf",
    channels: { zincir: "Hastane", yerel: "Eczane", horeca: "Medikal ve klinik" },
    party: { one: "Müşteri", many: "Müşteriler" }, point: "Eczane / kurum",
    modules: { skt: true, cek: true, alacak: true },
    sktAdvice: ["Üreticiye iade veya kısa miat kampanyası", "Eczanelere öncelikli dağıtım"], sktLabel: "Miat (son kullanma)",
    demo: {
      products: [["Ağrı kesici tablet 20'li", 68, 0.11, true], ["Antibiyotik süspansiyon", 145, 0.1, true], ["Vitamin D damla", 120, 0.14, true], ["Serum fizyolojik 500 ml", 42, 0.16, true], ["Steril gazlı bez ×100", 210, 0.22, true], ["Enjektör 5 ml ×100", 260, 0.2, true], ["Muayene eldiveni ×100", 140, 0.18, false], ["Tansiyon aleti", 1250, 0.24, false], ["Cerrahi maske ×50", 90, 0.25, false], ["Bebek maması 400 g", 380, 0.09, true]],
      customers: [["Şehir Hastanesi", "zincir"], ["Şifa Özel Hastanesi", "zincir"], ["Devlet Hastanesi", "zincir"], ["Hayat Eczanesi", "yerel"], ["Merkez Eczanesi", "yerel"], ["Sağlık Eczanesi", "yerel"], ["Güven Eczanesi", "yerel"], ["Diş Polikliniği", "horeca"], ["Tıp Merkezi", "horeca"], ["Medikal Market", "horeca"]],
      suppliers: ["Anadolu İlaç", "Ege Medikal Üretim", "Marmara Sarf Malzeme", "İthal Ürünler Distribütörü"],
      competitors: ["Bölge Ecza Deposu", "Yıldız Medikal", "Kardeşler Ecza"], mix: [0.34, 0.5, 0.16],
    },
  }),
  yapi: S({
    id: "yapi", label: "Yapı malzemesi ve hırdavat", desc: "Çimento, demir, boya, tesisat, hırdavat",
    channels: { zincir: "Proje ve müteahhit", yerel: "Bayi ve nalbur", horeca: "Usta ve taşeron" },
    party: { one: "Müşteri", many: "Müşteriler" }, point: "Bayi / şantiye",
    modules: { skt: false, cek: true, alacak: true },
    sktAdvice: ["", ""], sktLabel: "",
    demo: {
      products: [["Çimento 50 kg", 260, 0.08, false], ["İnşaat demiri (ton)", 24500, 0.05, false], ["Tuğla (palet)", 6800, 0.1, false], ["Alçı 35 kg", 230, 0.14, false], ["İç cephe boyası 15 L", 1650, 0.2, false], ["Seramik yapıştırıcı 25 kg", 210, 0.16, false], ["PPR boru 20 mm (4 m)", 85, 0.22, false], ["Elektrik kablosu 3×2,5 (100 m)", 3400, 0.15, false], ["Vida ve dübel seti", 180, 0.3, false], ["Matkap ucu seti", 420, 0.28, false]],
      customers: [["Kuzey Yapı İnşaat", "zincir"], ["Başak Konut Projesi", "zincir"], ["Yıldız Müteahhitlik", "zincir"], ["Çınar Nalbur", "yerel"], ["Güneş Yapı Market", "yerel"], ["Ata Hırdavat", "yerel"], ["Doğa Boya Bayi", "yerel"], ["Usta Ahmet Tesisat", "horeca"], ["Elektrikçi Mehmet", "horeca"], ["Kardeş Alçı Taşeron", "horeca"]],
      suppliers: ["Anadolu Çimento", "Ege Demir Çelik", "Marmara Boya", "Toros Tuğla", "Trakya Kablo"],
      competitors: ["Bölge Yapı Market", "Kardeşler Yapı", "Mega Hırdavat"], mix: [0.45, 0.35, 0.2],
    },
  }),
  oto: S({
    id: "oto", label: "Oto yedek parça", desc: "Yedek parça, madeni yağ, aksesuar",
    channels: { zincir: "Yedek parça bayisi", yerel: "Servis ve tamirhane", horeca: "Filo ve kurumsal" },
    party: { one: "Müşteri", many: "Müşteriler" }, point: "Bayi / servis",
    modules: { skt: false, cek: true, alacak: true },
    sktAdvice: ["", ""], sktLabel: "",
    demo: {
      products: [["Fren balatası (ön takım)", 1450, 0.24, false], ["Yağ filtresi", 220, 0.3, false], ["Hava filtresi", 260, 0.3, false], ["Motor yağı 5W-30 4 L", 1350, 0.15, false], ["Akü 60 Ah", 3200, 0.14, false], ["Silecek süpürgesi takımı", 380, 0.32, false], ["Triger seti", 4200, 0.2, false], ["Amortisör (ön)", 2650, 0.19, false], ["Buji takımı", 640, 0.26, false], ["Antifriz 3 L", 310, 0.22, false]],
      customers: [["Kuzey Oto Yedek Parça", "zincir"], ["Bereket Otomotiv", "zincir"], ["Yıldız Parça Market", "zincir"], ["Usta Oto Servis", "yerel"], ["Çınar Oto Tamir", "yerel"], ["Sanayi Motor", "yerel"], ["Hızlı Lastik ve Bakım", "yerel"], ["Liman Lojistik Filo", "horeca"], ["Şehir Taksi Kooperatifi", "horeca"], ["Akdeniz Kiralama", "horeca"]],
      suppliers: ["Anadolu Fren Sistemleri", "Ege Filtre", "Marmara Madeni Yağ", "İthal Parça Distribütörü"],
      competitors: ["Bölge Oto Parça", "Kardeşler Otomotiv", "Mega Yedek Parça"], mix: [0.4, 0.42, 0.18],
    },
  }),
  tarim: S({
    id: "tarim", label: "Tarım, yem ve gübre", desc: "Yem, gübre, tohum, zirai ilaç",
    channels: { zincir: "Bayi", yerel: "Çiftçi ve üretici", horeca: "Kooperatif ve kurum" },
    party: { one: "Müşteri", many: "Müşteriler" }, point: "Bayi / bölge",
    modules: { skt: true, cek: true, alacak: true },
    sktAdvice: ["Bayiye iade veya kampanyalı satış", "Sezon içinde öncelikli satış"], sktLabel: "Son kullanma tarihi",
    demo: {
      products: [["Süt yemi 50 kg", 620, 0.08, true], ["Besi yemi 50 kg", 580, 0.08, true], ["Üre gübre 50 kg", 1150, 0.07, false], ["DAP gübre 50 kg", 1680, 0.07, false], ["Kompoze gübre 15-15-15", 1320, 0.09, false], ["Buğday tohumu 50 kg", 1450, 0.12, true], ["Mısır tohumu (paket)", 3900, 0.15, true], ["Zirai ilaç (herbisit) 1 L", 820, 0.2, true], ["Damla sulama borusu (rulo)", 2400, 0.18, false]],
      customers: [["Kuzey Tarım Bayi", "zincir"], ["Bereket Zirai Bayi", "zincir"], ["Ova Tarım Market", "zincir"], ["Hasan Çiftliği", "yerel"], ["Yeşil Sera İşletmesi", "yerel"], ["Ova Besi Çiftliği", "yerel"], ["Ali Usta Süt Çiftliği", "yerel"], ["Köy Kalkınma Kooperatifi", "horeca"], ["Pancar Üreticileri Kooperatifi", "horeca"], ["Belediye Park Bahçeler", "horeca"]],
      suppliers: ["Anadolu Yem Fabrikası", "Ege Gübre", "Toros Tohum", "Marmara Zirai İlaç"],
      competitors: ["Bölge Tarım Dağıtım", "Kardeşler Zirai", "Ova Yem"], mix: [0.48, 0.32, 0.2],
    },
  }),
  market: S({
    id: "market", label: "Market zinciri", desc: "Çok şubeli perakende",
    channels: { zincir: "Büyük mağaza", yerel: "Orta boy mağaza", horeca: "Ekspres mağaza" },
    party: { one: "Şube", many: "Şubeler" }, point: "Rakip mağaza",
    modules: { skt: true, cek: false, alacak: false },
    sktAdvice: ["Mağaza içi indirim etiketi", "Raf önüne alın"], sktLabel: "Son kullanma tarihi",
    demo: {
      products: [["Ayçiçek yağı 5 L", 560, 0.12, false], ["Baldo pirinç 2,5 kg", 230, 0.16, false], ["Toz şeker 5 kg", 205, 0.1, false], ["Siyah çay 1 kg", 335, 0.2, false], ["Beyaz peynir 1 kg", 310, 0.22, true], ["UHT süt 1 L", 41, 0.12, true], ["Ekmek", 15, 0.25, true], ["Domates (kg)", 45, 0.28, true], ["Tavuk but (kg)", 165, 0.18, true], ["Toz deterjan 9 kg", 450, 0.19, false]],
      customers: [["Merkez Şube", "zincir"], ["Çarşı Şube", "zincir"], ["Organize Sanayi Şube", "zincir"], ["Lara Şube", "yerel"], ["Konyaaltı Şube", "yerel"], ["Kepez Şube", "yerel"], ["Muratpaşa Şube", "yerel"], ["Kampüs Ekspres", "horeca"], ["Sahil Ekspres", "horeca"], ["Terminal Ekspres", "horeca"]],
      suppliers: ["Toros Yağ Sanayi", "Yeşilova Süt Ürünleri", "Ova Tarım Kooperatifi", "Anadolu Kimya", "Şehir Fırını"],
      competitors: ["Ulusal Zincir A", "Ulusal Zincir B", "İndirim Marketi"], mix: [0.48, 0.38, 0.14],
    },
  }),
};

export const sectorOf = (id: string | null | undefined): Sector => SECTORS[(id ?? "gida") as SectorId] ?? SECTORS.gida;

export const CHANNEL_COLORS: Record<Channel, string> = { zincir: "var(--acc)", yerel: "var(--ok)", horeca: "var(--warn)" };
const ORDER: Channel[] = ["zincir", "yerel", "horeca"];

export const channelsFor = (s: Sector) => ORDER.map((id) => ({ id, label: s.channels[id], color: CHANNEL_COLORS[id] }));

const norm = (v: string) => v.trim().toLocaleLowerCase("tr-TR").replace(/\s+/g, " ");

/** Dosyadaki kanal adını sektörün kanal adlarıyla eşleştirir (tam ad veya ilk kelime). */
export function sectorChannel(s: Sector, text: unknown): Channel | null {
  const k = norm(String(text ?? ""));
  if (!k) return null;
  for (const id of ORDER) if (norm(s.channels[id]) === k) return id;
  for (const id of ORDER) if (norm(s.channels[id]).split(/[ (,]/)[0] === k.split(/[ (,]/)[0]) return id;
  return null;
}

/** Kanal yuvalarının genel adı: market zincirinde mağaza tipi. */
export const channelWord = (s: Sector) => (s.id === "market" ? "Mağaza tipi" : "Kanal");

/** "Market / nokta" → "market"; "Rakip mağaza" → "mağaza" */
export const pointWord = (s: Sector) => s.point.split(" /")[0].replace(/^Rakip /, "").toLocaleLowerCase("tr-TR");
