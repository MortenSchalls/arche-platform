// The monthly finance register import (Morten, 30 Nov 2026): example data only.
import { readFileSync } from "node:fs";
import * as X from "../api/_books/xlsx.mjs";
import * as C from "../api/_books/core.mjs";
const here = new URL(".", import.meta.url).pathname;
let fails = 0; const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const ACC = [{ code: "5300", kind: "expense" }, { code: "5500", kind: "expense" }, { code: "1010", kind: "asset" }, { code: "3000", kind: "equity" }, { code: "1300", kind: "asset" }];

for (const f of ["register-example.xlsx", "register-example-lo.xlsx"]) {
  const rows = X.readSheet(readFileSync(here + "fixtures/" + f), "Register"), L = X.registerLines(rows, ACC);
  const by = s => L.find(l => l.supplier === s), take = L.filter(l => l.take);
  ok(rows[0] && /Example Co/.test(rows[0][0]), `${f}: reads the sheet called Register, not the first sheet`);
  ok(take.length === 3, `${f}: three lines to take (got ${take.length})`);
  const h = by("Example Hosting");
  ok(h.take && h.date === "2026-10-19" && h.total === 5681.61 && h.currency === "THB" && h.account === "5300" && h.paid === "me", `${f}: text date, total, currency, account, paid personally`);
  ok(h.gst === 0, `${f}: Thai tax is part of the cost, not GST`);
  ok(h.description === "Domain & email b", `${f}: markup in the text is removed`);
  const c = by("Example Cloud"); ok(c.take && c.date === "2026-11-17" && c.paid === "", `${f}: an Excel date is read; empty Paid personally stays unknown`);
  const s = by("Example Secretary"); ok(s.take && s.gst === 270 && s.paid === "co", `${f}: SGD GST kept; paid by the company`);
  ok(!by("Example Network").take && /No date/.test(by("Example Network").why), `${f}: an expected bill without a date waits`);
  ok(!by("Owner").take && /Share capital/.test(by("Owner").why), `${f}: share capital is left for the bank line`);
  ok(!by("Example Bank").take && /not a cost account/.test(by("Example Bank").why), `${f}: a bank account is not a cost`);
  ok(!by("Example Again").take && /posted/.test(by("Example Again").why), `${f}: a line marked posted is not taken again`);
  ok(!by("Example Bad").take && /currency/.test(by("Example Bad").why), `${f}: a bad currency is refused`);
  ok(!L.some(l => /Totals/.test(l.supplier)), `${f}: the totals under the table are not a line`);
  ok(new Set(take.map(l => l.key)).size === 3 && take.every(l => /^[0-9a-f]{64}$/.test(l.key)), `${f}: each line has its own key`);
  // the receipt it becomes
  const dh = X.registerData(h), dc = X.registerData(c);
  ok(C.receiptReady(dh) && dh.read_by === "register" && dh.paidPersonally === true, `${f}: a line with Paid personally is clear for the one-press list`);
  ok(!C.receiptReady(dc), `${f}: a line without Paid personally is checked on its own`);
  const e = C.receiptEntry(C.cleanReceipt({ ...dh, confidence: "high" }, ACC), { id: "abcdef12-0000", usd: 160, paidPersonally: dh.paidPersonally });
  ok(e.lines[0].account === "5300" && e.lines[0].debit === 160 && e.lines[1].account === "2500" && e.lines[1].credit === 160, `${f}: paid personally posts Dr 5300 / Cr 2500`);
}
// the same line twice gives the same key (never taken twice); a changed amount is a different line
const a = X.registerLines(X.readSheet(readFileSync(here + "fixtures/register-example.xlsx")), ACC).filter(l => l.take).map(l => l.key);
const b = X.registerLines(X.readSheet(readFileSync(here + "fixtures/register-example-lo.xlsx")), ACC).filter(l => l.take).map(l => l.key);
ok(a.join() === b.join(), "the same register saved by another program gives the same keys");
ok(X.isoDate(46343) === "2026-11-17" && X.isoDate("2026-11-17") === "2026-11-17" && X.isoDate("17/11/2026") === null, "dates: Excel day number and ISO text");
ok(X.paidBy("Yes") === "me" && X.paidBy("no") === "co" && X.paidBy("") === "", "Paid personally: yes, no, empty");
let threw = ""; try { X.readSheet(Buffer.from("not a zip at all, just text")); } catch (e) { threw = e.message; }
ok(/not an Excel/.test(threw), "a file that is not Excel is refused with a plain sentence");
threw = ""; try { X.registerLines([["a", "b"], ["c", "d"]], ACC); } catch (e) { threw = e.message; }
ok(/Books account/.test(threw), "a sheet that is not the register is refused");
// the AI receipts keep their rule
ok(C.receiptReady({ read_by: "ai", confidence: "high", supplier: "S", date: "2026-11-01", total: 5, account: "5300" }), "AI receipts read in full stay clear");
ok(!C.receiptReady({ read_by: "register", paidKnown: false, confidence: "high", supplier: "S", date: "2026-11-01", total: 5, account: "5300" }), "register line without who paid is not clear");
// edge cases found in review (30 Nov 2026)
{ const L = X.registerLines(X.readSheet(readFileSync(here + "fixtures/register-edge.xlsx")), [...ACC, { code: "5800", kind: "expense" }]);
  const taxi = L.filter(l => l.supplier === "Example Taxi");
  ok(taxi.length === 2 && taxi.every(l => l.take && l.date === "2026-11-30") , "a date with a time keeps its day (18:00 does not become the next day)");
  ok(taxi[0].key !== taxi[1].key, "two lines exactly alike are both taken, each with its own key");
  const f = L.find(l => l.supplier === "Example Formula"); ok(!f.take && /formula Excel has not worked out/.test(f.why), "a formula with no worked-out value is left out with the reason");
  const n = L.find(l => l.supplier === "Example Refund"); ok(!n.take && /negative amount/i.test(n.why), "a refund is left out with its own reason");
  const d = L.find(l => l.supplier === "Example Slash"); ok(!d.take && /not one Books can read/.test(d.why), "a date Books cannot read says so"); }
{ // a small file that unpacks to something huge is refused before it fills the memory
  const { deflateRawSync } = await import("node:zlib");
  const big = deflateRawSync(Buffer.alloc(20e6, 32)), name = Buffer.from("xl/worksheets/sheet1.xml");
  const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(8, 8); lh.writeUInt32LE(big.length, 18); lh.writeUInt32LE(20e6, 22); lh.writeUInt16LE(name.length, 26);
  const cd = Buffer.alloc(46); cd.writeUInt32LE(0x02014b50, 0); cd.writeUInt16LE(8, 10); cd.writeUInt32LE(big.length, 20); cd.writeUInt32LE(20e6, 24); cd.writeUInt16LE(name.length, 28); cd.writeUInt32LE(0, 42);
  const body = Buffer.concat([lh, name, big]), dir = Buffer.concat([cd, name]), eo = Buffer.alloc(22);
  eo.writeUInt32LE(0x06054b50, 0); eo.writeUInt16LE(1, 8); eo.writeUInt16LE(1, 10); eo.writeUInt32LE(dir.length, 12); eo.writeUInt32LE(body.length, 16);
  let m = ""; try { X.readSheet(Buffer.concat([body, dir, eo])); } catch (e) { m = e.message; }
  ok(m === "The Excel file is too large.", "a zip bomb is refused with a plain sentence (" + m + ")");
  m = ""; const good = readFileSync(here + "fixtures/register-example.xlsx"); try { X.readSheet(good.slice(0, good.length - 200)); } catch (e) { m = e.message; }
  ok(/not an Excel|damaged/.test(m), "a cut-off file is refused with a plain sentence (" + m + ")"); }
console.log(fails ? `FAILED ${fails}` : "ALL OK"); process.exit(fails ? 1 : 0);
