#!/usr/bin/env node
/**
 * Pusula Bağlayıcı
 * ERP veritabanından (Microsoft SQL Server) salt okunur sorgularla veri okur ve Pusula'ya gönderir.
 *
 *   node src/index.mjs --test     bağlantıları ve sorguları dener, hiçbir şey göndermez
 *   node src/index.mjs --once     bir kez eşitler ve çıkar (Görev Zamanlayıcı için)
 *   node src/index.mjs            her "aralikDakika" dakikada bir eşitler
 *   --config yol/config.json      ayar dosyası (varsayılan: ./config.json)
 */
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { queriesFor } from "./adapters.mjs";
import { addDays, agingFromBalance, chunk, mapChannel, round2, windows, ymd } from "./core.mjs";

const log = (...a) => console.log(new Date().toLocaleString("tr-TR"), ...a);

export function todayTR() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(new Date());
}

/** Pusula API istemcisi; geçici hatalarda 3 kez dener. */
export function apiClient(cfg, fetchImpl = fetch) {
  const base = String(cfg.apiUrl).replace(/\/+$/, "");
  async function call(method, path, body) {
    let last;
    for (let i = 0; i < 3; i++) {
      try {
        const res = await fetchImpl(base + "/api/v1/" + path, {
          method,
          headers: { Authorization: `Bearer ${cfg.apiKey}`, "Content-Type": "application/json" },
          body: body ? JSON.stringify(body) : undefined,
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok) return data;
        const err = new Error(data.error ?? `HTTP ${res.status}`);
        if (res.status < 500) throw Object.assign(err, { permanent: true });
        last = err;
      } catch (e) {
        if (e.permanent) throw e;
        last = e;
      }
      await new Promise((r) => setTimeout(r, 2000 * (i + 1)));
    }
    throw last;
  }
  return {
    ping: () => call("GET", "ping"),
    send: (entity, body) => call("POST", entity, body),
    report: (step, ok, message) => call("POST", "rapor", { step, ok, message: message?.slice(0, 1000) }).catch(() => {}),
  };
}

/**
 * Tek eşitleme turu. runQuery(adı, parametreler) ERP sorgusunu çalıştırır;
 * testlerde sahte bir fonksiyon verilebilir.
 */
export async function syncOnce({ cfg, runQuery, api, today = todayTR(), state = {} }) {
  const q = queriesFor(cfg);
  const summary = {};
  const step = async (name, fn) => {
    try {
      summary[name] = await fn();
      log(`✓ ${name}: ${summary[name]} satır`);
    } catch (e) {
      summary[name] = "hata";
      log(`✗ ${name}: ${e.message}`);
      await api.report(name, false, e.message);
    }
  };

  await step("urunler", async () => {
    const rows = (await runQuery(q.urunler)).filter((r) => r.code).map((r) => ({ code: String(r.code).trim(), name: String(r.name ?? r.code).trim() || String(r.code) }));
    for (const part of chunk(rows, 10000)) await api.send("products", { rows: part });
    return rows.length;
  });

  await step("cariler", async () => {
    const [custs, bals, debits] = await Promise.all([
      runQuery(q.musteriler),
      runQuery(q.bakiyeler),
      runQuery(q.borclar, { since: addDays(today, -400) }),
    ]);
    const bal = new Map(bals.map((b) => [String(b.code).trim(), Number(b.bal) || 0]));
    const deb = new Map();
    for (const d of debits) {
      const k = String(d.code).trim();
      if (!deb.has(k)) deb.set(k, []);
      deb.get(k).push({ date: ymd(d.d), amount: Number(d.amt) || 0 });
    }
    const rows = custs.filter((c) => c.code).map((c) => {
      const code = String(c.code).trim();
      return {
        code, name: String(c.name ?? code).trim() || code,
        channel: mapChannel(c.grp, cfg.kanalEslestirme, cfg.varsayilanKanal),
        aging: agingFromBalance(bal.get(code) ?? 0, deb.get(code) ?? [], today),
      };
    });
    for (const part of chunk(rows, 10000)) await api.send("customers", { rows: part });
    return rows.length;
  });

  await step("satislar", async () => {
    const days = state.ilkYuklemeTamam ? cfg.artimliGun ?? 45 : cfg.ilkYuklemeGun ?? 400;
    const to = addDays(today, -0), from = addDays(today, -days);
    let total = 0;
    for (const [a, b] of windows(from, to, 31)) {
      const rows = (await runQuery(q.satislar, { from: a, to: b }))
        .map((r) => ({
          date: ymd(r.d),
          customerCode: r.cust ? String(r.cust).trim() || undefined : undefined,
          productCode: r.prod ? String(r.prod).trim() || undefined : undefined,
          amount: round2(r.amount),
          ...(r.cost != null ? { cost: round2(r.cost) } : {}),
        }))
        .filter((r) => r.amount !== 0);
      const parts = rows.length ? chunk(rows, 15000) : [[]];
      for (const [i, part] of parts.entries()) await api.send("sales", { from: a, to: b, rows: part, replace: i === 0 });
      total += rows.length;
    }
    return total;
  });

  await step("alislar", async () => {
    const days = state.ilkYuklemeTamam ? cfg.artimliGun ?? 45 : cfg.ilkYuklemeGun ?? 400;
    const from = addDays(today, -days);
    let total = 0;
    for (const [a, b] of windows(from, today, 31)) {
      const rows = (await runQuery(q.alislar, { from: a, to: b }))
        .map((r) => ({
          date: ymd(r.d),
          supplier: String(r.supp ?? "").trim() || "Bilinmeyen tedarikçi",
          productCode: r.prod ? String(r.prod).trim() || undefined : undefined,
          qty: round2(r.qty),
          amount: round2(r.amount),
        }))
        .filter((r) => r.amount !== 0);
      const parts = rows.length ? chunk(rows, 15000) : [[]];
      for (const [i, part] of parts.entries()) await api.send("purchases", { from: a, to: b, rows: part, replace: i === 0 });
      total += rows.length;
    }
    return total;
  });

  if (summary.satislar !== "hata") state.ilkYuklemeTamam = true;

  return summary;
}

async function loadConfig(path) {
  const cfg = JSON.parse(await readFile(path, "utf8"));
  for (const k of ["apiUrl", "apiKey", "erp", "sql"]) if (!cfg[k]) throw new Error(`config.json içinde "${k}" eksik`);
  return cfg;
}

async function mssqlRunner(cfg) {
  const sql = (await import("mssql")).default;
  const pool = await new sql.ConnectionPool({ requestTimeout: 300000, ...cfg.sql }).connect();
  const run = async (text, params = {}) => {
    const req = pool.request();
    for (const [k, v] of Object.entries(params)) req.input(k, sql.Date, new Date(v + "T00:00:00Z"));
    return (await req.query(text)).recordset;
  };
  return { run, close: () => pool.close() };
}

async function main() {
  const args = process.argv.slice(2);
  const cfgPath = resolve(args.includes("--config") ? args[args.indexOf("--config") + 1] : "config.json");
  const statePath = resolve(cfgPath, "..", "durum.json");
  const cfg = await loadConfig(cfgPath);
  const api = apiClient(cfg);
  const info = await api.ping();
  log(`Pusula bağlantısı tamam: ${info.tenant} / ${info.connector} (${info.erp})`);
  if (info.erp !== cfg.erp) log(`Uyarı: panelde bu bağlantı ${info.erp} olarak tanımlı, config.json'da ${cfg.erp} yazıyor.`);

  if (args.includes("--test")) {
    const db = await mssqlRunner(cfg);
    const q = queriesFor(cfg), today = todayTR();
    const params = { urunler: {}, musteriler: {}, bakiyeler: {}, borclar: { since: addDays(today, -30) }, satislar: { from: addDays(today, -7), to: today }, alislar: { from: addDays(today, -30), to: today } };
    for (const [name, p] of Object.entries(params)) {
      try {
        const rows = await db.run(q[name], p);
        log(`✓ ${name}: ${rows.length} satır`, rows[0] ? JSON.stringify(rows[0]) : "");
      } catch (e) {
        log(`✗ ${name}: ${e.message}`);
      }
    }
    await db.close();
    return;
  }

  const state = JSON.parse(await readFile(statePath, "utf8").catch(() => "{}"));
  const once = async () => {
    const db = await mssqlRunner(cfg).catch(async (e) => {
      await api.report("sql-baglanti", false, e.message);
      throw e;
    });
    try {
      await syncOnce({ cfg, runQuery: db.run, api, state });
      await writeFile(statePath, JSON.stringify(state, null, 2));
    } finally {
      await db.close();
    }
  };
  if (args.includes("--once")) return once();
  const every = Math.max(5, Number(cfg.aralikDakika) || 60) * 60000;
  for (;;) {
    await once().catch((e) => log("Eşitleme başarısız:", e.message));
    await new Promise((r) => setTimeout(r, every));
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((e) => {
    log("Hata:", e.message);
    process.exit(1);
  });
}
