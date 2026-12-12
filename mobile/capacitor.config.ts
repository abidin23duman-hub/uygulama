import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Pusula mobil kabuğu. Uygulama sunucuda çalışan web panelini (PUSULA_URL) açar; panel ve oturum web'deki ile aynıdır.
 * Paket kimliğini (appId) mağazaya ilk yüklemeden önce kendi alan adınıza göre değiştirin; sonradan değiştirilemez.
 *
 * Mağaza kuralları: uygulamada ödeme, fiyat veya abonelik satın alma bağlantısı yoktur. Panel, Kullanıcı Ajanı'ndaki
 * "PusulaApp" işaretini görünce bunları gizler (src/lib/auth.ts APP_UA_MARK). Abonelik yalnızca web'den yönetilir.
 */
const url = process.env.PUSULA_URL || "https://pusula.example.com";
const host = new URL(url).host;

const config: CapacitorConfig = {
  appId: process.env.PUSULA_APP_ID || "app.pusula.panel",
  appName: "Pusula",
  webDir: "www",
  appendUserAgent: "PusulaApp/1.0",
  backgroundColor: "#16211b",
  server: {
    url,
    androidScheme: "https",
    // Panel dışındaki adresler (ör. iyzico, e-posta bağlantıları) sistem tarayıcısında açılır
    allowNavigation: [host],
    // Bağlantı yoksa gösterilen yerel sayfa
    errorPath: "hata.html",
  },
  android: { allowMixedContent: false },
  ios: { contentInset: "automatic", limitsNavigationsToAppBoundDomains: false },
};

export default config;
