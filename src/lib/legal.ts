/**
 * Yasal metinlerde geçen şirket bilgileri. Ortam değişkeniyle doldurulur; boşsa köşeli parantezli yer tutucu görünür.
 * Metinler avukat kontrolünden geçip LEGAL_APPROVED=1 yapılana kadar sayfalarda "taslak" uyarısı gösterilir.
 */
const v = (key: string, ph: string) => process.env[key]?.trim() || ph;

export const legal = () => ({
  company: v("LEGAL_COMPANY", "[Şirket unvanı]"),
  address: v("LEGAL_ADDRESS", "[Şirket adresi]"),
  mersis: v("LEGAL_MERSIS", "[MERSİS no]"),
  email: v("SUPPORT_EMAIL", "[destek e-posta adresi]"),
  kep: v("LEGAL_KEP", "[KEP adresi]"),
  court: v("LEGAL_COURT", "İstanbul (Merkez)"),
  updated: v("LEGAL_UPDATED", "14 Aralık 2026"),
  approved: process.env.LEGAL_APPROVED === "1",
  // Yurt dışı aktarım için standart sözleşmeler imzalanıp Kurum'a bildirildiyse 1
  sccSigned: process.env.LEGAL_SCC_SIGNED === "1",
});
