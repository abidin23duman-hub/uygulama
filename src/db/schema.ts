import {
  pgTable, uuid, text, timestamp, numeric, date, integer, bigserial, primaryKey, uniqueIndex, index, pgEnum, jsonb, boolean,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

const money = (name: string) => numeric(name, { precision: 16, scale: 2, mode: "number" });

// field: saha personeli; panelleri görür, yalnızca rakip fiyatı girebilir.
export const roleEnum = pgEnum("role", ["owner", "manager", "viewer", "field"]);
export const channelEnum = pgEnum("channel", ["zincir", "yerel", "horeca"]);
export const cashKindEnum = pgEnum("cash_kind", ["havale", "verilen_cek", "alinan_cek", "maas", "kamu", "diger"]);

/** Bir abone firma (kiracı). Tüm iş verisi tenant_id ile ayrılır. */
export const tenants = pgTable("tenants", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  city: text("city"),
  plan: text("plan").notNull().default("baslangic"),
  erp: text("erp"),
  // Sektör kodu (src/lib/sectors.ts): kanal adları, terimler ve öne çıkan modüller buna göre değişir
  sector: text("sector").notNull().default("gida"),
  // Firma örnek verilerle açıldıysa true; örnek veriler yalnızca bu durumda tek tuşla silinebilir
  demoData: boolean("demo_data").notNull().default(false),
  // Abonelik: trial → active → (past_due | canceled). Erişim kuralı src/lib/billing.ts accessOf()
  billingStatus: text("billing_status").notNull().default("trial"),
  trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }).notNull().default(sql`now() + interval '14 days'`),
  paidUntil: timestamp("paid_until", { withTimezone: true }),
  iyzicoSubscriptionRef: text("iyzico_subscription_ref").unique(),
  iyzicoCustomerRef: text("iyzico_customer_ref"),
  // Son kullanılan fatura bilgileri (ödeme formunu yeniden doldurmak için)
  billingInfo: jsonb("billing_info").$type<Record<string, string>>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const memberships = pgTable("memberships", {
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" }),
  role: roleEnum("role").notNull().default("viewer"),
}, (t) => [primaryKey({ columns: [t.userId, t.tenantId] })]);

export const customers = pgTable("customers", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  externalCode: text("external_code"), // ERP cari kodu
  channel: channelEnum("channel").notNull(),
  creditLimit: money("credit_limit").notNull().default(0),
  // Alacak yaşlandırma kovaları (TL)
  due0to30: money("due_0_30").notNull().default(0),
  due31to60: money("due_31_60").notNull().default(0),
  due61to90: money("due_61_90").notNull().default(0),
  due90plus: money("due_90_plus").notNull().default(0),
}, (t) => [uniqueIndex("customers_tenant_name").on(t.tenantId, t.name), uniqueIndex("customers_tenant_code").on(t.tenantId, t.externalCode)]);

export const products = pgTable("products", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  externalCode: text("external_code"), // ERP stok kodu
  unitPrice: money("unit_price").notNull(),
  unitCost: money("unit_cost").notNull(),
}, (t) => [uniqueIndex("products_tenant_name").on(t.tenantId, t.name), uniqueIndex("products_tenant_code").on(t.tenantId, t.externalCode)]);

/** Satış satırları. ERP'den veya dosyadan gelen günlük toplamlar ya da fatura satırları. */
export const sales = pgTable("sales", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" }),
  date: date("date", { mode: "string" }).notNull(),
  channel: channelEnum("channel").notNull(),
  customerId: uuid("customer_id").references(() => customers.id, { onDelete: "set null" }),
  productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
  amount: money("amount").notNull(),
  cost: money("cost"),
}, (t) => [index("sales_tenant_date").on(t.tenantId, t.date)]);

export const cashAccounts = pgTable("cash_accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  balance: money("balance").notNull(),
});

/** Planlı nakit hareketleri: tedarikçi ödemeleri, çekler, maaş, vergi. Tutar işaretli (giriş +, çıkış −). */
export const cashItems = pgTable("cash_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" }),
  dueDate: date("due_date", { mode: "string" }).notNull(),
  party: text("party").notNull(),
  kind: cashKindEnum("kind").notNull(),
  amount: money("amount").notNull(),
}, (t) => [index("cash_items_tenant_due").on(t.tenantId, t.dueDate)]);

export const creditLines = pgTable("credit_lines", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  limitAmount: money("limit_amount").notNull(),
  used: money("used").notNull(),
});

export const stockLots = pgTable("stock_lots", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  lot: text("lot").notNull(),
  expiryDate: date("expiry_date", { mode: "string" }).notNull(),
  qty: integer("qty").notNull(),
  value: money("value").notNull(),
});

export const targets = pgTable("targets", {
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" }),
  month: text("month").notNull(), // YYYY-MM
  amount: money("amount").notNull(),
}, (t) => [primaryKey({ columns: [t.tenantId, t.month] })]);

export const imports = pgTable("imports", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" }),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  fileName: text("file_name").notNull(),
  rows: integer("rows").notNull(),
  days: integer("days").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const erpEnum = pgEnum("erp", ["logo", "mikro", "netsis"]);

/** Firmanın ERP bağlantısı. Bağlayıcı ajan bu kaydın API anahtarıyla veri gönderir. */
export const connectors = pgTable("connectors", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" }),
  erp: erpEnum("erp").notNull(),
  name: text("name").notNull(),
  settings: jsonb("settings").$type<Record<string, string>>().notNull().default({}),
  keyPrefix: text("key_prefix").notNull(),
  keyHash: text("key_hash").notNull().unique(), // sha256(anahtar); anahtarın kendisi saklanmaz
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }),
  lastSyncAt: timestamp("last_sync_at", { withTimezone: true }),
  lastError: text("last_error"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("connectors_tenant").on(t.tenantId)]);

export const syncRuns = pgTable("sync_runs", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" }),
  connectorId: uuid("connector_id").notNull().references(() => connectors.id, { onDelete: "cascade" }),
  entity: text("entity").notNull(),
  rows: integer("rows").notNull(),
  ok: boolean("ok").notNull(),
  message: text("message"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("sync_runs_connector").on(t.connectorId, t.createdAt)]);

/** Firmaya kullanıcı daveti. Bağlantıdaki belirteç yalnızca özet olarak saklanır, tek kullanımlıktır. */
export const invites = pgTable("invites", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  role: roleEnum("role").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  invitedBy: uuid("invited_by").references(() => users.id, { onDelete: "set null" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  acceptedAt: timestamp("accepted_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("invites_tenant").on(t.tenantId)]);

/** TCMB gösterge kurları (tüm firmalar için ortak). */
export const fxRates = pgTable("fx_rates", {
  date: date("date", { mode: "string" }).notNull(),
  code: text("code").notNull(), // USD, EUR, ...
  buying: numeric("buying", { precision: 12, scale: 4, mode: "number" }).notNull(),
  selling: numeric("selling", { precision: 12, scale: 4, mode: "number" }).notNull(),
}, (t) => [primaryKey({ columns: [t.date, t.code] })]);

/** Sahadan veya dosyadan girilen rakip raf/teklif fiyatları. */
export const competitorPrices = pgTable("competitor_prices", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  competitor: text("competitor").notNull(), // rakip firma veya marka
  store: text("store"), // gözlemlendiği market / müşteri
  price: money("price").notNull(),
  observedOn: date("observed_on", { mode: "string" }).notNull(),
  enteredBy: uuid("entered_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("competitor_prices_tenant").on(t.tenantId, t.observedOn)]);

/** ERP'den gelen alış faturası satırları (günlük, tedarikçi ve ürün bazında). */
export const purchases = pgTable("purchases", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" }),
  date: date("date", { mode: "string" }).notNull(),
  supplier: text("supplier").notNull(),
  productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
  qty: numeric("qty", { precision: 16, scale: 3, mode: "number" }).notNull(),
  amount: money("amount").notNull(),
}, (t) => [index("purchases_tenant_date").on(t.tenantId, t.date)]);

export type Erp = (typeof erpEnum.enumValues)[number];
export type Channel = (typeof channelEnum.enumValues)[number];
export type Role = (typeof roleEnum.enumValues)[number];

/** Başlatılan ödeme formları: iyzico dönüşündeki token'ı firmaya ve plana bağlar. */
export const billingCheckouts = pgTable("billing_checkouts", {
  token: text("token").primaryKey(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" }),
  plan: text("plan").notNull(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

/** Ödeme sağlayıcısından gelen bildirimler; aynı bildirim iki kez işlenmez (id = iyziReferenceCode). */
export const billingEvents = pgTable("billing_events", {
  id: text("id").primaryKey(),
  tenantId: uuid("tenant_id").references(() => tenants.id, { onDelete: "set null" }),
  type: text("type").notNull(),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Tanıtım sitesindeki "demo iste" formundan gelen talepler (panelde /panel/talepler, ADMIN_EMAILS). */
export const demoRequests = pgTable("demo_requests", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  name: text("name").notNull(),
  company: text("company").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
  sector: text("sector"),
  erp: text("erp"),
  city: text("city"),
  message: text("message"),
  ip: text("ip"),
  status: text("status").notNull().default("yeni"), // yeni | gorusuldu
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("demo_requests_created").on(t.createdAt)]);

/**
 * Yapay zekâ kullanımı: firma, gün ve özellik başına istek ve token sayısı.
 * Günlük sınır (AI_DAILY_LIMIT) ve maliyet takibi için.
 */
export const aiUsage = pgTable("ai_usage", {
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" }),
  day: date("day", { mode: "string" }).notNull(),
  feature: text("feature").notNull(), // soru | yorum | tahmin | belge
  requests: integer("requests").notNull().default(0),
  inputTokens: integer("input_tokens").notNull().default(0),
  outputTokens: integer("output_tokens").notNull().default(0),
}, (t) => [primaryKey({ columns: [t.tenantId, t.day, t.feature] })]);

/** Yapay zekânın ürettiği günlük metinler (günlük yorum, tahmin önerileri). Firma, gün ve tür başına bir kayıt. */
export const aiInsights = pgTable("ai_insights", {
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" }),
  day: date("day", { mode: "string" }).notNull(),
  kind: text("kind").notNull(), // yorum | tahmin
  content: jsonb("content").$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.tenantId, t.day, t.kind] })]);

/**
 * Yapay zekâ ile okunup kullanıcının onayladığı belgeler (fatura, irsaliye, çek/senet, rakip fiyat).
 * Görüntünün kendisi saklanmaz; yalnızca onaylanan alanlar. İrsaliyeler teslimat kaydı olarak burada tutulur.
 */
export const documents = pgTable("documents", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(), // fatura | irsaliye | cek | rakip
  docDate: date("doc_date", { mode: "string" }),
  party: text("party"),
  amount: money("amount"),
  summary: text("summary").notNull(),
  data: jsonb("data").$type<Record<string, unknown>>().notNull(),
  createdBy: uuid("created_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("documents_tenant").on(t.tenantId, t.createdAt)]);
