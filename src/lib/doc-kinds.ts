export const DOC_KINDS = ["fatura", "irsaliye", "cek", "rakip"] as const;
export type DocKind = (typeof DOC_KINDS)[number];

export const DOC_LABELS: Record<DocKind, { label: string; hint: string }> = {
  fatura: { label: "Alış faturası", hint: "Ürünler, fiyatlar ve vade alış kayıtlarına ve ödeme takvimine eklenir" },
  irsaliye: { label: "İrsaliye / teslim fişi", hint: "İmzalı teslimat kaydı olarak saklanır" },
  cek: { label: "Çek / senet", hint: "Vade ve tutar çek-senet takibine eklenir" },
  rakip: { label: "Rakip fiyatı", hint: "Raf etiketi veya fiyat listesinden rakip fiyatları kaydedilir" },
};

/** Saha personeli yalnızca rakip fiyatı okutabilir; diğer belgeler yönetici yetkisi ister. */
export const canReadDoc = (role: string, kind: DocKind) =>
  role === "owner" || role === "manager" || (role === "field" && kind === "rakip");
