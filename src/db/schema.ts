import {
  pgTable, uuid, text, timestamp, numeric, date, integer, bigserial, primaryKey, uniqueIndex, index, pgEnum,
} from "drizzle-orm/pg-core";

const money = (name: string) => numeric(name, { precision: 16, scale: 2, mode: "number" });

export const roleEnum = pgEnum("role", ["owner", "manager", "viewer"]);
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
  channel: channelEnum("channel").notNull(),
  creditLimit: money("credit_limit").notNull().default(0),
  // Alacak yaşlandırma kovaları (TL)
  due0to30: money("due_0_30").notNull().default(0),
  due31to60: money("due_31_60").notNull().default(0),
  due61to90: money("due_61_90").notNull().default(0),
  due90plus: money("due_90_plus").notNull().default(0),
}, (t) => [uniqueIndex("customers_tenant_name").on(t.tenantId, t.name)]);

export const products = pgTable("products", {
  id: uuid("id").primaryKey().defaultRandom(),
  tenantId: uuid("tenant_id").notNull().references(() => tenants.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  unitPrice: money("unit_price").notNull(),
  unitCost: money("unit_cost").notNull(),
}, (t) => [uniqueIndex("products_tenant_name").on(t.tenantId, t.name)]);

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

export type Channel = (typeof channelEnum.enumValues)[number];
export type Role = (typeof roleEnum.enumValues)[number];
