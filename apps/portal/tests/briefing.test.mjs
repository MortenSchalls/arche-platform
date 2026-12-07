// Weekly broker briefing and empty-leg alerts (Morten, 4 and 7 Dec 2026): the rules and the servers, against an in-memory
// database. Example data only.
import * as B from "../api/_brief/core.mjs";
import * as L from "../api/_legs/core.mjs";
import { FEED, QUOTES } from "../api/_brief/feed.mjs";
const ok = (k, v) => { console.log((v ? "PASS " : "FAIL ") + k); if (!v) process.exitCode = 1; };
const throws = f => { try { f(); return false; } catch (e) { return true; } };

// ---------- briefing rules ----------
ok("ISO weeks: 7 Dec 2026 is week 50; 31 Dec 2026 is week 53; 1 Jan 2027 is still 2026-W53", B.isoWeek("2026-12-07") === "2026-W50" && B.isoWeek("2026-12-31") === "2026-W53" && B.isoWeek("2027-01-01") === "2026-W53" && B.issueId("2026-12-07") === "BR-2026-W50");
ok("the feed holds broker lines only, never internal ones", FEED.length > 0 && !FEED.some(f => /internal/i.test(f.text.slice(-12))) && FEED.every(f => /^\d{4}-\d{2}-\d{2}$/.test(f.date)));
ok("every quote in the bank has its person and source", QUOTES.length >= 9 && QUOTES.every(q => q.text && q.who && q.source && B.KINDS.includes(q.kind)));
const q3 = B.pickQuotes(QUOTES, new Set());
ok("three quotes offered, one of each kind", q3.length === 3 && JSON.stringify(q3.map(q => q.kind)) === JSON.stringify(B.KINDS));
const used = new Set(QUOTES.filter(q => q.kind === "sales").map(q => q.id));
ok("a quote used in a sent issue is never offered again; a missing kind is filled from the others", (x => x.length === 3 && !x.some(q => used.has(q.id)))(B.pickQuotes(QUOTES, used)));
const feed = [{ date: "2026-11-28", text: "Old item" }, { date: "2026-12-03", text: "Week item" }, { date: "2026-12-07", text: "Today item" }];
const d0 = B.draftFor({ feed, bank: QUOTES, sent: [], today: "2026-12-07", number: 1 });
ok("issue No. 1 starts with the words and news agreed for it", d0.title === "Archē Briefing No. 1" && d0.items.length === B.FIRST.items.length && d0.items.every(i => i.h && i.on) && d0.hello === B.FIRST.hello);
const d1 = B.draftFor({ feed, bank: QUOTES, sent: [], today: "2026-12-07", number: 2 });
ok("a draft with no issue before takes the last 7 days of the change log", JSON.stringify(d1.items.map(i => i.text)) === JSON.stringify(["Week item", "Today item"]) && d1.status === "draft" && d1.title === "Archē Briefing No. 2" && !d1.quote);
const d2 = B.draftFor({ feed, bank: QUOTES, sent: [{ data: { sentAt: "2026-12-05T10:00:00Z", quote: { id: q3[0].id } } }], today: "2026-12-07", number: 2 });
const d3 = B.draftFor({ feed, bank: QUOTES, sent: [{ data: { sentAt: "2026-12-07T10:00:00Z", items: [{ text: "Today item", on: true }] } }], today: "2026-12-14", number: 2 });
ok("a line already in a sent issue never comes back, even one dated on the day it was sent", !d3.items.some(i => i.text === "Today item"));
ok("a later draft takes what came after the last issue, and not its quote", JSON.stringify(d2.items.map(i => i.text)) === JSON.stringify(["Today item"]) && !d2.quotes.some(q => q.id === q3[0].id));
ok("the Director picks one of the three offered, nothing else", B.cleanEdit(d1, { pick: q3[1].id }).quote.id === q3[1].id && throws(() => B.cleanEdit(d1, { pick: "made-up" })));
ok("the Director's own quote needs the words, the person and where it was published", throws(() => B.cleanEdit(d1, { pick: { text: "Some words here", who: "Someone" } })) && B.cleanEdit(d1, { pick: { text: "Some words here", who: "Someone", source: "A book (1999)" } }).quote.own);
ok("unticking a change keeps it out of the issue", B.readerView({ id: "BR-2026-W50", data: B.cleanEdit(d1, { items: [false, true] }) }).items.length === 1);
ok("no markup kept in the Director's text", !/[<>]/.test(B.cleanEdit(d1, { hello: "<b>Hi</b>" }).hello));
ok("not sent without a quote, without content or without people", !!B.sendRefusal(d1, [{}]) && !!B.sendRefusal({ ...d1, quote: q3[0], items: [], habits: "", soon: "" }, [{}]) && !!B.sendRefusal({ ...d1, quote: q3[0] }, []) && !B.sendRefusal({ ...d1, quote: q3[0] }, [{}]));
const people = B.recipients({ director: "d", users: [{ id: "b1", email: "b1@example.com" }, { id: "j1", email: "j1@example.com" }, { id: "j2", email: "j2@example.com" }, { id: "d", email: "d@example.com" }, { id: "x", email: "x@example.com" }],
  profiles: [{ id: "d", role: "owner" }, { id: "b1", role: "broker", contract_name: "Example Broker" }, { id: "x", role: "broker", active: false }],
  joiners: [{ id: "j1", passed: 12, of: 19 }, { id: "j2", passed: 2, of: 19 }] });
ok("recipients: active brokers and people joining, never the Director or a leaver", JSON.stringify(people.map(p => p.id)) === JSON.stringify(["b1", "j1", "j2"]));
ok("people close to finishing are ticked; early joiners are listed but not ticked", people.find(p => p.id === "j1").on && !people.find(p => p.id === "j2").on && people.find(p => p.id === "b1").on);
const m1 = B.mailOf({ ...d1, quote: q3[0] }, { name: "Example Broker", link: "https://portal.example/#/briefing/BR-2026-W50" });
const people2 = B.recipients({ director: "d", partnerIds: ["pp"], users: [{ id: "d", email: "d@example.com" }, { id: "o2", email: "wife@example.com" }, { id: "s1", email: "s@example.com" }, { id: "pp", email: "p@example.com" }, { id: "x", email: "x@example.com" }],
  profiles: [{ id: "d", role: "owner" }, { id: "o2", role: "owner", contract_name: "Second Owner" }, { id: "x", role: "broker", active: false }], joiners: [] });
ok("others with a portal login can be added (the other owner, any login), never ticked by themselves, never a partner, a leaver or the Director", JSON.stringify(people2.map(p => p.id + ":" + p.kind + ":" + p.on)) === JSON.stringify(["o2:other:false", "s1:other:false"]));
const cm = B.copyMailOf({ title: "Archē Briefing No. 1", number: 1, quote: q3[0], hello: "Hello", items: [{ h: "Lead", text: "Item <b>" }], spot: { h: "Focus", text: "Text" }, signoff: "Morten" });
ok("a copy by email holds the whole issue, escaped", /Lead/.test(cm.html) && /Focus/.test(cm.html) && cm.html.includes(q3[0].text) && !cm.html.includes("<b>Item") && cm.html.includes("&lt;b&gt;"));
ok("the email is one short line and the link; the issue is read in the portal", m1.text.includes("https://portal.example/#/briefing/BR-2026-W50") && m1.text.length < 600 && !m1.text.includes("Week item"));

// ---------- empty-leg rules ----------
const S = [{ id: "s1", route: "Singapore - Bangkok", at: "2026-12-01" }, { id: "s2", route: "Hong Kong, Singapore", at: "2026-12-02" }, { id: "s3", route: "London to Nice", at: "2026-12-03" }, { id: "s4", route: "WSSL VTBS", at: "2026-12-04" }];
const mt = L.matches(S, "Singapore / WSSL", "Bangkok / VTBS");
ok("matching: both ends first, then one end; codes as well as city names", JSON.stringify(mt.map(m => m.id + ":" + m.fit)) === JSON.stringify(["s4:both", "s1:both", "s2:one"]));
ok("matching needs both places typed", throws(() => L.matches(S, "", "Bangkok")));
ok("a leg needs from, to and date; no long numbers in the note", throws(() => L.cleanLeg({ from: "A", to: "B" })) && throws(() => L.cleanLeg({ from: "Singapore", to: "Bangkok", date: "2026-12-20", note: "call 123456789012" })) && !!L.cleanLeg({ from: "Singapore", to: "Bangkok", date: "2026-12-20", seats: 40 }) && L.cleanLeg({ from: "Singapore", to: "Bangkok", date: "2026-12-20", seats: 40 }).seats === 19);
ok("the unsubscribe code belongs to one sign-up and the server key", L.unsubOk("s1", L.unsubCode("s1", "k"), "k") && !L.unsubOk("s2", L.unsubCode("s1", "k"), "k") && !L.unsubOk("s1", L.unsubCode("s1", "k"), "other") && !L.unsubOk("s1", "x", "k"));
const lm = L.mailOf(L.cleanLeg({ from: "Singapore", to: "Bangkok", date: "2026-12-20", aircraft: "Example Jet" }), { route: "Singapore - Bangkok", unsub: "https://u.example/x", broker: "Example Broker", company: "Example Co" });
ok("the email: the leg, the conditions in writing, why they get it, the one-click unsubscribe, no price", /Singapore to Bangkok/.test(lm.text) && /cancel/.test(lm.text) && /in writing/.test(lm.text) && /You asked us/.test(lm.text) && lm.text.includes("https://u.example/x") && /price is on request/.test(lm.text) && !/USD|\$/.test(lm.text));
ok("no price in an alert: currency signs and codes are refused", throws(() => L.cleanLeg({ from: "Singapore", to: "Bangkok", date: "2026-12-20", note: "USD 18,500" })) && throws(() => L.cleanLeg({ from: "Singapore", to: "Bangkok", date: "2026-12-20", note: "$18k" })) && !!L.cleanLeg({ from: "Singapore", to: "Bangkok", date: "2026-12-20", aircraft: "Global 7500" }));
ok("sign-ups are stale after 12 months", L.stale(new Date(Date.now() - 366 * 864e5).toISOString()) && !L.stale(new Date(Date.now() - 300 * 864e5).toISOString()));

// ---------- the servers, against an in-memory database ----------
process.env.SUPABASE_URL = "https://db.example"; process.env.SUPABASE_SECRET_KEY = "k"; process.env.RESEND_API_KEY = "r";
const U = { dir: "00000000-0000-0000-0000-00000000000d", brk: "00000000-0000-0000-0000-00000000000b", brk2: "00000000-0000-0000-0000-00000000000c", join: "00000000-0000-0000-0000-0000000000a1", early: "00000000-0000-0000-0000-0000000000a2", partner: "00000000-0000-0000-0000-0000000000a3", stranger: "00000000-0000-0000-0000-0000000000ff" };
const E = { a1: "10000000-0000-0000-0000-000000000001", a2: "10000000-0000-0000-0000-000000000002", a3: "10000000-0000-0000-0000-000000000003", a4: "10000000-0000-0000-0000-000000000004" };
const DB = {
  profiles: [{ id: U.dir, role: "owner", contract_name: "Example Director", data: {} }, { id: U.brk, role: "broker", contract_name: "Example Broker", data: { workEmail: "broker@example.com" } }, { id: U.brk2, role: "broker", contract_name: "Second Broker", data: {} }],
  academy_progress: [{ id: U.join, data: { mods: Object.fromEntries(Array.from({ length: 12 }, (_, i) => ["m" + i, { passed: true }])) } }, { id: U.early, data: { mods: { m0: { passed: true } } } }, { id: U.partner, data: {} }],
  join_requests: [], agreements: [], partner_users: [{ user_id: U.partner }], briefings: [], briefing_reads: [], leg_alerts: [], audit_log: [], optouts: [{ id: "optold", data: {} }],
  config: [{ key: "company", value: { name: "Example Co Pte. Ltd.", reg: "000000000X", address: "1 Example Street" } }],
  website_enquiries: [
    { id: E.a1, at: "2026-12-01T00:00:00Z", consent: true, data: { type: "alert", email: "one@example.com", route: "Singapore - Bangkok" } },
    { id: E.a2, at: "2026-12-02T00:00:00Z", consent: true, data: { type: "alert", email: "two@example.com", route: "Hong Kong" } },
    { id: E.a3, at: "2026-12-03T00:00:00Z", consent: true, data: { type: "alert", email: "opted@example.com", route: "Singapore - Bangkok" } },
    { id: E.a4, at: "2026-12-04T00:00:00Z", consent: true, data: { type: "quote", name: "Not an alert" } },
    { id: "10000000-0000-0000-0000-000000000005", at: "2026-12-04T00:00:00Z", consent: true, data: { type: "quote", name: "Example Client", email: "trip@example.com", phone: "+65 6000 0000", news: true, legs: [{ from: "Singapore", to: "Tokyo" }] } }],
};
import { createHash } from "crypto";
DB.optouts.push({ id: createHash("sha256").update("e:opted@example.com").digest("hex"), data: { at: "2026-12-05T00:00:00Z" } });
const SENT = [];
const parse = url => { const u = new URL(url); const table = u.pathname.split("/").pop(); const f = []; for (const [k, v] of u.searchParams) { if (["select", "order", "limit", "on_conflict", "page", "per_page"].includes(k)) continue; f.push([k, v]); } return { table, f }; };
const pick = (row, k) => k.split(/->>?/).reduce((o, x) => (o == null ? o : o[x]), row);
const match = (row, f) => f.every(([k, v]) => { const val = String(pick(row, k) ?? ""); if (v.startsWith("eq.")) return val === decodeURIComponent(v.slice(3)); if (v.startsWith("in.(")) return v.slice(4, -1).split(",").includes(val); return true; });
global.fetch = async (url, opt = {}) => {
  const res = (status, body) => ({ ok: status < 300, status, json: async () => body });
  if (url === "https://api.resend.com/emails") { SENT.push(JSON.parse(opt.body)); return res(200, { id: "m" }); }
  if (url.endsWith("/auth/v1/user")) { const tok = (opt.headers.authorization || "").split(" ")[1]; return U[tok] ? res(200, { id: U[tok], email: tok + "@example.com" }) : res(401, {}); }
  if (url.includes("/auth/v1/admin/users")) return res(200, { users: Object.entries(U).map(([k, id]) => ({ id, email: k + "@example.com", user_metadata: { name: "Example " + k } })) });
  const { table, f } = parse(url), m = (opt.method || "GET").toUpperCase(), T = DB[table] || (DB[table] = []);
  if (m === "GET") return res(200, T.filter(r => match(r, f)).map(r => JSON.parse(JSON.stringify(r))));
  if (m === "DELETE") { DB[table] = T.filter(r => !match(r, f)); return res(204, null); }
  const body = JSON.parse(opt.body || "{}");
  if (m === "POST") {
    const same = table === "briefing_reads" ? r => r.briefing_id === body.briefing_id && r.user_id === body.user_id : r => body.id && r.id === body.id;
    const i = T.findIndex(same), pref = (opt.headers || {}).prefer || "";
    if (i >= 0 && /ignore-duplicates/.test(pref)) return res(201, null);
    if (i >= 0 && !/merge-duplicates/.test(pref)) return res(409, {});
    if (i >= 0) T[i] = { ...T[i], ...body }; else T.push(body); return res(201, null);
  }
  if (m === "PATCH") { const hit = T.filter(r => match(r, f)); hit.forEach(r => Object.assign(r, body)); return res(200, /representation/.test((opt.headers || {}).prefer || "") ? hit : null); }
  return res(400, {});
};
const brief = (await import("../api/_brief/handler.mjs")).default;
const legs = await import("../api/_legs/handler.mjs");
const call = async (h, who, body, query, method) => { let out; const res = { setHeader() {}, send(x) { out = { c: 200, html: x }; return res; }, status(c) { return { json: j => (out = { c, j }), send: x => (out = { c, html: x }) }; } };
  await h({ method: method || (query ? "GET" : "POST"), query: query || {}, headers: { authorization: "Bearer " + who }, body }, res); return out; };

let r = await call(brief, "brk", { act: "dir.list" });
ok("briefing: only the Director manages issues", r.c === 403);
r = await call(brief, "dir", { act: "dir.draft" });
ok("the Director starts this week's draft from the change log, with three quotes", r.c === 200 && B.isIssueId(r.j.id) && r.j.data.quotes.length === 3 && DB.briefings.length === 1);
const id = r.j.id;
r = await call(brief, "dir", { act: "dir.draft" });
ok("one issue a week", r.c === 409);
r = await call(brief, "dir", { act: "dir.list" });
const ppl = r.j.people;
ok("the list offers brokers and people joining, never a partner or the Director, without email addresses", ppl.some(p => p.id === U.brk) && ppl.some(p => p.id === U.join) && !ppl.some(p => p.id === U.partner || p.id === U.dir) && !JSON.stringify(ppl).includes("@"));
ok("people close to finishing are ticked, early joiners are not", ppl.find(p => p.id === U.join).on && !ppl.find(p => p.id === U.early).on);
r = await call(brief, "dir", { act: "dir.send", id, to: [U.brk] });
ok("not sent before a quote is picked", r.c === 409 && /quote/.test(r.j.error) && !SENT.length);
await call(brief, "dir", { act: "dir.save", id, patch: { pick: DB.briefings[0].data.quotes[1].id, habits: "Reply within the hour." } });
r = await call(brief, "brk", { act: "mine" });
ok("a draft is never seen by brokers", r.c === 200 && r.j.issues.length === 0);
r = await call(brief, "dir", { act: "dir.send", id, to: [U.brk, U.join, U.partner, U.dir], extra: ["copy@example.com", "not-an-email"] });
ok("sent: one email each, only to people on the list (never a partner or the Director)", r.c === 200 && SENT.length === 3 && SENT.slice(0, 2).every(m => m.text.includes("#/briefing/" + id)) && !SENT.some(m => m.to[0].startsWith("partner") || m.to[0].startsWith("dir")));
ok("a copy by email goes to an extra address with the whole issue; a bad address is left out", SENT[2].to[0] === "copy@example.com" && /Good news this week|In focus|BROKER BRIEFING/.test(SENT[2].html) && DB.briefings[0].data.copies.length === 1);
r = await call(brief, "dir", { act: "dir.send", id, to: [U.brk] });
ok("an issue is sent once only", r.c === 409 && SENT.length === 3);
r = await call(brief, "dir", { act: "dir.save", id, patch: { hello: "changed" } });
ok("a sent issue cannot be changed", r.c === 409);
r = await call(brief, "dir", { act: "dir.copy", id, to: [U.brk2, U.brk], extra: ["late@example.com"] });
ok("a sent issue can be passed on: someone new with a login gets the link (not again to those who had it), an address gets the copy", r.c === 200 && SENT.length === 5 && SENT[3].to[0] === "brk2@example.com" && SENT[4].to[0] === "late@example.com" && DB.briefings[0].data.to.includes(U.brk2) && DB.briefings[0].data.to.filter(x => x === U.brk).length === 1);
r = await call(brief, "stranger", { act: "read", id });
ok("someone it was not sent to cannot log reading it", r.c === 404);
r = await call(brief, "join", { act: "mine" });
ok("a person joining it was sent to sees it, with the quote first and only the ticked items", r.j.issues.length === 1 && !!r.j.issues[0].quote && !r.j.issues[0].readAt);
r = await call(brief, "brk", { act: "read", id }); await call(brief, "brk", { act: "read", id });
ok("\"I have read this\" is logged once", r.c === 200 && DB.briefing_reads.length === 1 && DB.briefing_reads[0].user_id === U.brk);
r = await call(brief, "brk2", { act: "mine" });
ok("someone it was passed on to sees it", r.j.issues.length === 1);
r = await call(brief, "stranger", { act: "mine" });
ok("a sign-in with nothing sent sees nothing", r.c === 200 && r.j.issues.length === 0);

SENT.length = 0;
r = await call(legs.default, "partner", { act: "list" });
ok("empty legs: portal members only", r.c === 403);
r = await call(legs.default, "brk", { act: "list" });
ok("brokers see the requests (routes and dates), never an email address; opted-out rows and quotes without the alert tick are left out", r.c === 200 && r.j.signups.length === 3 && !JSON.stringify(r.j).includes("@"));
ok("a quote request with the alerts tick is on the list, its trip as the route", r.j.signups.some(x => x.route === "Singapore - Tokyo" && x.from === "quote form"));
{ const q = "10000000-0000-0000-0000-000000000005", c = L.unsubCode(q, "k");
  const u = await call(legs.unsubscribe, "", {}, { id: q, c }, "POST"), row = DB.website_enquiries.find(e => e.id === q);
  ok("unsubscribing from a quote request's alerts keeps the trip request and stops the alerts", u.c === 200 && !!row && row.data.news === false && row.data.email === "trip@example.com"); }
r = await call(legs.default, "brk", { act: "take", id: E.a1 });
ok("a broker takes a request", r.c === 200 && DB.website_enquiries.find(e => e.id === E.a1).data.alertBy === U.brk);
r = await call(legs.default, "brk2", { act: "take", id: E.a1 });
ok("another broker cannot take a request someone has", r.c === 409 && /Example Broker/.test(r.j.error));
r = await call(legs.default, "brk2", { act: "searched", id: E.a1 });
ok("only the broker who took it records a search", r.c === 403);
r = await call(legs.default, "brk", { act: "searched", id: E.a1 });
ok("\"Searched, nothing yet\" is recorded with the date", r.c === 200 && !!DB.website_enquiries.find(e => e.id === E.a1).data.searchedAt);
const leg = { from: "Singapore", to: "Bangkok", date: "2099-01-10", aircraft: "Example Jet" };
r = await call(legs.default, "brk", { act: "match", from: "Singapore", to: "Bangkok" });
ok("who fits: the sign-up with both ends, not the one who opted out", r.c === 200 && r.j.matches.length === 1 && r.j.matches[0].id === E.a1);
r = await call(legs.default, "brk", { act: "send", leg, ids: [E.a2] });
ok("a leg goes only to people whose routes fit", r.c === 409 && !SENT.length);
r = await call(legs.default, "brk", { act: "send", leg: { ...leg, date: "2020-01-01" }, ids: [E.a1] });
ok("a leg whose date has passed is not sent", r.c === 400 && !SENT.length);
r = await call(legs.default, "brk", { act: "send", leg, ids: [E.a1], for: E.a1 });
const mail = SENT[0] || {};
ok("sent from Archē, replies to the broker, with the one-click unsubscribe; logged without the address", r.c === 200 && SENT.length === 1 && mail.to[0] === "one@example.com" && mail.reply_to === "broker@example.com" && /api\/unsubscribe\?id=/.test(mail.text) && !!mail.headers["List-Unsubscribe"] && DB.leg_alerts.length === 1 && !JSON.stringify(DB.leg_alerts).includes("@"));
ok("mail programs get the one-click unsubscribe header (RFC 8058)", mail.headers["List-Unsubscribe-Post"] === "List-Unsubscribe=One-Click");
ok("sending the leg for your own request counts as today's search", !!DB.website_enquiries.find(e => e.id === E.a1).data.searchedAt);
r = await call(legs.default, "brk", { act: "send", leg, ids: [E.a1], for: E.a1 });
ok("the same leg is never sent twice to the same person", r.c === 409 && SENT.length === 1);
const link = new URL(mail.text.match(/https:\/\/\S+\/api\/unsubscribe\?\S+/)[0]);
r = await call(legs.unsubscribe, "", null, { id: link.searchParams.get("id"), c: link.searchParams.get("c") });
ok("opening the link only shows a button: a mail scanner never unsubscribes anyone", r.c === 200 && /Stop the alerts/.test(r.html) && DB.website_enquiries.some(e => e.id === E.a1));
DB.website_enquiries.push({ id: "10000000-0000-0000-0000-000000000009", at: "2026-12-06T00:00:00Z", consent: true, data: { type: "alert", email: "ONE@example.com", route: "Bali" } });
r = await call(legs.unsubscribe, "", null, { id: link.searchParams.get("id"), c: "wrong" });
ok("a wrong unsubscribe code changes nothing", r.c === 400 && DB.website_enquiries.some(e => e.id === E.a1));
r = await call(legs.unsubscribe, "", {}, { id: link.searchParams.get("id"), c: link.searchParams.get("c") }, "POST");
ok("one click unsubscribes: the sign-up and any other with the same address are deleted at once, only a one-way code is kept", r.c === 200 && !DB.website_enquiries.some(e => e.id === E.a1 || String(e.data.email || "").toLowerCase() === "one@example.com") && DB.optouts.some(o => o.id === createHash("sha256").update("e:one@example.com").digest("hex")) && /no more alerts/.test(r.html));
