// Books: read the monthly finance register (Arche_Finance_Register.xlsx) and turn its lines into receipts to check.
// Morten, 30 Nov 2026: "ensure we can import the excel file you are doing, so when i upload the file once a month, it is all
// booked in correctly". Nothing is posted here: each line becomes a receipt in To do; the owner ticks and presses
// "Post the ticked receipts" once, and every line still goes through every check (tests in tests/books.register.test.mjs).
import { inflateRawSync } from "node:zlib";
import { createHash } from "node:crypto";

// ---------- a small .xlsx reader: the zip directory, shared strings and one sheet's cells ----------
function unzip(buf) {
  const files = {}; let eocd = -1, total = 0;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66000); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error("This is not an Excel (.xlsx) file.");
  const n = buf.readUInt16LE(eocd + 10); let p = buf.readUInt32LE(eocd + 16);
  for (let k = 0; k < n; k++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error("The Excel file is damaged.");
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), el = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), off = buf.readUInt32LE(p + 42);
    const name = buf.slice(p + 46, p + 46 + nl).toString("utf8"); p += 46 + nl + el + cl;
    if (!/^(xl\/(workbook\.xml|sharedStrings\.xml|_rels\/workbook\.xml\.rels|worksheets\/[^/]+\.xml))$/.test(name)) continue;
    const start = off + 30 + buf.readUInt16LE(off + 26) + buf.readUInt16LE(off + 28), raw = buf.slice(start, start + csize);
    let data = null;
    try { data = method === 0 ? raw : method === 8 ? inflateRawSync(raw, { maxOutputLength: 8e6 }) : null; }
    catch (e) { throw new Error(/maxOutputLength|buffer|size/i.test(e.message) || e.code === "ERR_BUFFER_TOO_LARGE" ? "The Excel file is too large." : "The Excel file is damaged."); }
    if (!data) throw new Error("The Excel file uses a packing Books cannot read: save it again in Excel.");
    total += data.length; if (data.length > 8e6 || total > 16e6) throw new Error("The Excel file is too large.");
    files[name] = data.toString("utf8");
  }
  return files;
}
const unxml = s => String(s).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d)).replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&amp;/g, "&");
const textOf = x => unxml([...String(x).matchAll(/<t(?:\s[^>]*?)?(?<!\/)>([\s\S]*?)<\/t>/g)].map(m => m[1]).join(""));
// a cell with a formula that Excel has not worked out yet (a file written by a program, never opened in Excel)
export const UNCALCULATED = "\u0000uncalculated";
const colNo = ref => { let n = 0; for (const ch of String(ref).replace(/\d+$/, "")) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };

// the rows of one sheet (by name, else the first sheet) as arrays of strings and numbers
export function readSheet(buf, wanted = "Register") {
  try { return readSheetRaw(buf, wanted); }
  catch (e) { throw new Error(/^(This is not|The Excel|The sheet)/.test(e.message) ? e.message : "The Excel file is damaged."); }
}
function readSheetRaw(buf, wanted) {
  const f = unzip(Buffer.isBuffer(buf) ? buf : Buffer.from(buf)), wb = f["xl/workbook.xml"], rels = f["xl/_rels/workbook.xml.rels"];
  if (!wb || !rels) throw new Error("This is not an Excel (.xlsx) file.");
  const sheets = [...wb.matchAll(/<sheet\b[^>]*>/g)].map(m => ({ name: unxml((m[0].match(/name="([^"]*)"/) || [])[1] || ""), rid: (m[0].match(/r:id="([^"]*)"/) || [])[1] }));
  const sh = sheets.find(s => s.name.toLowerCase() === String(wanted).toLowerCase()) || sheets[0];
  if (!sh) throw new Error("The Excel file has no sheets.");
  const rel = [...rels.matchAll(/<Relationship\b[^>]*>/g)].map(m => m[0]).find(r => r.includes(`Id="${sh.rid}"`)) || "";
  const target = String((rel.match(/Target="([^"]*)"/) || [])[1] || "").replace(/^\/?(xl\/)?/, "");
  const xml = f["xl/" + target]; if (!xml) throw new Error(`The sheet "${sh.name}" could not be read.`);
  const shared = [...String(f["xl/sharedStrings.xml"] || "").matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => textOf(m[1]));
  const rows = [];
  for (const rm of xml.matchAll(/<row\b[^>]*?(?:\/>|>([\s\S]*?)<\/row>)/g)) {
    const r = Math.max(0, +((rm[0].match(/\br="(\d+)"/) || [])[1] || rows.length + 1) - 1), row = [];
    for (const cm of String(rm[1] || "").matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const at = cm[1], inner = cm[2] || "", ref = (at.match(/\br="([A-Z]+\d+)"/) || [])[1], t = (at.match(/\bt="(\w+)"/) || [])[1] || "n";
      const v = (inner.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
      let val = /<f[\s>\/]/.test(inner) && (v == null || v === "") ? UNCALCULATED : t === "s" ? shared[+v] ?? "" : t === "inlineStr" ? textOf(inner) : t === "str" || t === "e" ? unxml(v ?? "") : t === "b" ? (v === "1") : t === "d" ? String(v ?? "").slice(0, 10) : v == null ? "" : +v;
      row[ref ? colNo(ref) : row.length] = val;
    }
    rows[r] = Array.from(row, x => x ?? "");
  }
  return Array.from(rows, x => x || []);
}

// ---------- the register's lines as receipts ----------
const s = (v, n) => v == null ? "" : String(v).replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
// a date typed as text (2026-11-17) or kept by Excel as a day number (46343)
export function isoDate(v) {
  if (typeof v === "number" && v > 20000 && v < 80000) return new Date(Date.UTC(1899, 11, 30) + Math.floor(v) * 864e5).toISOString().slice(0, 10);
  const t = String(v || "").trim(); return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : null;
}
const amount = v => { if (typeof v === "number") return v; const t = String(v || "").replace(/[, ]/g, ""); return t && isFinite(+t) ? +t : NaN; };
// "Paid personally": yes (Morten paid it himself, the company owes him: 2500) or no (the company paid; the bank line will match it)
export function paidBy(v) { const t = String(v ?? "").trim().toLowerCase(); return /^(yes|y|ja|true|me|director)$/.test(t) || v === true ? "me" : /^(no|n|nej|false|company|co)$/.test(t) || v === false ? "co" : ""; }

// the lines of the register, with what Books will do with each. accounts: [{code, kind, active}] from Books.
// Each "take" line is a receipt to check; each "skip" line says why it was left out.
export function registerLines(rows, accounts = []) {
  const hi = rows.findIndex(r => r.some(c => /^books account$/i.test(String(c).trim())));
  if (hi < 0) throw new Error('This is not the finance register: no column called "Books account".');
  const H = rows[hi].map(c => String(c).trim().toLowerCase()), col = (...names) => H.findIndex(h => names.includes(h));
  const iD = col("date"), iS = col("supplier"), iRef = col("reference"), iW = col("what it is"), iA = col("books account"), iC = col("currency"),
        iTax = col("tax"), iT = col("total"), iP = col("paid personally"), iSt = col("status");
  if ([iD, iS, iA, iC, iT].some(i => i < 0)) throw new Error("The register is missing one of the columns Date, Supplier, Books account, Currency or Total.");
  const costs = new Set(accounts.filter(a => a.active !== false && (a.kind === "expense" || a.code === "1300" || a.code === "1500")).map(a => String(a.code)));
  const out = [], seen = {};
  for (let r = hi + 1; r < rows.length; r++) {
    const row = rows[r] || []; if (!row.some(c => String(c).trim())) continue;
    const supplier = s(row[iS], 80), acc = String(row[iA] ?? "").trim().replace(/\.0+$/, ""), line = r + 1;
    if (!supplier && !acc) continue;                                              // notes and totals under the table
    const date = isoDate(row[iD]), total = amount(row[iT]), cur = s(row[iC], 10).toUpperCase(), status = s(iSt >= 0 ? row[iSt] : "", 80);
    const base = { line, supplier, date, total: isFinite(total) ? Math.round(total * 100) / 100 : null, currency: cur, account: acc };
    const skip = why => out.push({ ...base, take: false, why });
    if (/^posted/i.test(status)) { skip("Already marked as posted in the register."); continue; }
    if (acc === "3000") { skip("Share capital: it goes in from the bank line when the money arrives."); continue; }
    if ([row[iD], row[iT], iTax >= 0 ? row[iTax] : ""].includes(UNCALCULATED)) { skip("A formula Excel has not worked out yet: open the file in Excel, save it, and import again."); continue; }
    if (!date) { skip(String(row[iD] ?? "").trim() && /\d/.test(String(row[iD])) ? "The date is not one Books can read: use 2026-11-17." : "No date yet (expected or waiting)."); continue; }
    if (total < 0) { skip("A negative amount (a refund or credit note): post it by hand as a New entry."); continue; }
    if (!(total > 0)) { skip("No amount yet."); continue; }
    if (!/^[A-Z]{3}$/.test(cur)) { skip("The currency is not a 3-letter code (USD, SGD, THB …)."); continue; }
    if (!costs.has(acc)) { skip(`Account ${acc || "(empty)"} is not a cost account in Books.`); continue; }
    const tax = amount(iTax >= 0 ? row[iTax] : 0), who = paidBy(iP >= 0 ? row[iP] : "");
    const ref = s(iRef >= 0 ? row[iRef] : "", 40), same = ["register", supplier.toLowerCase(), ref.toLowerCase(), date, base.total.toFixed(2), cur].join("|");
    seen[same] = (seen[same] || 0) + 1;                                           // two real taxi rides alike on one day are two lines
    out.push({ ...base, take: true, description: s(iW >= 0 ? row[iW] : "", 120), invoiceNo: ref,
      gst: cur === "SGD" && tax > 0 && tax < total ? Math.round(tax * 100) / 100 : 0,   // only Singapore GST counts as GST; other tax is part of the cost
      paid: who, key: createHash("sha256").update(same + (seen[same] > 1 ? "|" + seen[same] : "")).digest("hex") });
  }
  return out;
}
// what a register line keeps in the receipt: "ready" for the one-press list only when who paid it is known
export function registerData(l) {
  return { supplier: l.supplier, date: l.date, total: l.total, currency: l.currency, gst: l.gst, description: l.description, account: l.account, invoiceNo: l.invoiceNo,
    confidence: l.paid ? "high" : "low", read_by: "register", registerLine: l.line, paidPersonally: l.paid === "me", paidKnown: !!l.paid };
}
