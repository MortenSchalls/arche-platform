// Empty-leg alerts' server (Morten, 7 Dec 2026; sign-ups from the website since 27 Oct 2026, SQL 0019). POST /api/legs is
// rewritten to /api/me?x=legs, /api/unsubscribe to /api/me?x=unsub (vercel.json; the plan's function limit).
//  - a portal member: "list" (the sign-ups: routes and dates, never email addresses), "match" (who fits a leg),
//    "send" (the broker checks the email and presses Send: one email per person, from Archē, replies to the broker);
//  - anyone with the link in an alert email: GET shows one button, its POST (or the mail program's one-click) deletes the
//    sign-up and any other with the same address at once, keeping only a one-way code.
// Each send is logged in leg_alerts (SQL 0031) with the leg and the sign-up ids, never addresses. Environment: SUPABASE_URL,
// SUPABASE_SECRET_KEY, SUPABASE_PUBLISHABLE_KEY, RESEND_API_KEY, optional PORTAL_URL, LEGS_FROM.
import { createHash } from "crypto";
import * as L from "./core.mjs";

const PORTAL = process.env.PORTAL_URL || "https://portal.archeaviation.com";
const FROM = process.env.LEGS_FROM || "Archē Executive <contact@archeaviation.com>";
const isUuid = s => typeof s === "string" && /^[0-9a-f-]{36}$/i.test(s);
const enc = encodeURIComponent;
const sha = s => createHash("sha256").update(s).digest("hex");
const optHash = email => sha("e:" + String(email || "").toLowerCase().trim());   // the same one-way code as every opt-out (jobs/lib/contacts.mjs)

async function sb(path, opt = {}) {
  const KEY = process.env.SUPABASE_SECRET_KEY;
  const r = await fetch(`${process.env.SUPABASE_URL}${path}`, { ...opt, headers: { apikey: KEY, authorization: `Bearer ${KEY}`, "content-type": "application/json", ...(opt.headers || {}) } });
  return { ok: r.ok, status: r.status, body: await r.json().catch(() => null) };
}
const rows = async path => { const r = await sb(path); if (!r.ok) throw new Error("read " + r.status); return r.body || []; };
const audit = (by, action, detail) => sb("/rest/v1/audit_log", { method: "POST", headers: { prefer: "return=minimal" }, body: JSON.stringify({ by, action, detail: String(detail || "").slice(0, 300) }) });
// who asked for alerts: the alert sign-up on the website, and the quote form's own tick for alerts and news (Morten,
// 7 Dec 2026: the quote form asks for both email and phone, so everyone who ticks it can get alerts; their route is the trip)
const ALERTS = "data->>type=in.(alert,quote)";
const wants = r => { const d = r.data || {}; return d.type === "alert" || (d.type === "quote" && d.news === true); };
const routeOf = d => d.type === "quote" ? (d.legs || []).map(l => `${l.from} - ${l.to}`).join(", ") : String(d.route || "");
// the sign-ups that may receive alerts: consent given, not opted out after signing up
async function signups() {
  const all = (await rows(`/rest/v1/website_enquiries?select=id,at,data,consent&${ALERTS}`)).filter(wants);
  const opt = new Map((await rows("/rest/v1/optouts?select=id,data,created_at")).map(o => [o.id, (o.data || {}).at || o.created_at || ""]));
  return all.filter(r => r.consent && (r.data || {}).email).filter(r => { const o = opt.get(optHash(r.data.email)); return o === undefined || (!!o && String(r.at || "") > o); })   // signed up again after opting out: a new consent
    .map(r => { const d = r.data || {}; return { id: r.id, at: r.at, route: routeOf(d), from: d.type === "quote" ? "quote form" : "alert sign-up", email: String(d.email), lastSent: d.lastSent || null, by: d.alertBy || null, byName: d.alertByName || "", searchedAt: d.searchedAt || null }; });
}
const page = (title, body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title></head>
<body style="margin:0;background:#f3f4f6;font:16px/1.6 Helvetica,Arial,sans-serif;color:#24262a"><div style="background:#2a2d33;color:#f3f5f8;padding:18px 24px;letter-spacing:.2em;font-size:13px">ARCHĒ EXECUTIVE</div>
<div style="max-width:520px;margin:48px auto;padding:32px;background:#fff;border:1px solid #d9dce1"><h1 style="font:400 26px Georgia,serif;margin:0 0 12px">${title}</h1>${body}</div></body></html>`;

// GET shows a page with one button; only the POST (that button, or a mail program's one-click unsubscribe, RFC 8058)
// deletes, so a mail scanner that opens links never unsubscribes anyone by itself
export async function unsubscribe(req, res) {
  res.setHeader("Cache-Control", "no-store"); res.setHeader("content-type", "text/html; charset=utf-8");
  const q = req.query || {}, id = String(q.id || ""), code = String(q.c || "");
  if (!isUuid(id) || !L.unsubOk(id, code, process.env.SUPABASE_SECRET_KEY || "")) return res.status(400).send(page("Link not recognised", `<p>This link is not complete. Write to <a href="mailto:privacy@archeaviation.com">privacy@archeaviation.com</a> and we stop the alerts by hand.</p>`));
  if (req.method !== "POST") return res.status(200).send(page("Stop empty-leg alerts?", `<p>Press the button and we delete your email address and the routes you gave us at once.</p><form method="post" action="/api/unsubscribe?id=${id}&amp;c=${code}"><button type="submit" style="font:15px Helvetica,Arial,sans-serif;padding:12px 22px;background:#34373d;color:#f3f5f8;border:0;cursor:pointer">Stop the alerts</button></form>`));
  const [r] = await rows(`/rest/v1/website_enquiries?select=id,data&id=eq.${id}`);
  if (r) {
    const at = new Date().toISOString(), email = String((r.data || {}).email || "").toLowerCase().trim();
    if (email) await sb("/rest/v1/optouts?on_conflict=id", { method: "POST", headers: { prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ id: optHash(email), data: { at, from: "empty-leg alerts" }, updated_at: at }) });
    // every alert sign-up with the same address goes, not only the one in the link
    const same = email ? (await rows(`/rest/v1/website_enquiries?select=id,data&${ALERTS}`)).filter(e => wants(e) && String((e.data || {}).email || "").toLowerCase().trim() === email) : [];
    if (!same.some(e => e.id === id)) same.push(r);
    for (const e of same) {
      if ((e.data || {}).type === "quote") await sb(`/rest/v1/website_enquiries?id=eq.${e.id}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ data: { ...e.data, news: false, newsOff: at } }) });   // a trip request stays, only the alerts stop
      else await sb(`/rest/v1/website_enquiries?id=eq.${e.id}`, { method: "DELETE", headers: { prefer: "return=minimal" } });
    }
    await audit(null, "Empty-leg alerts: unsubscribed (sign-up deleted)", id);
  }
  return res.status(200).send(page("You will get no more alerts", `<p>Your email address and the routes you gave us for alerts are deleted (a trip request you sent stays with your advisor, without alerts). We keep only a one-way code so we never add you again by mistake.</p><p>If you want alerts again later, sign up on <a href="https://archeaviation.com">archeaviation.com</a>.</p>`));
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SECRET_KEY) return res.status(503).json({ error: "not set up" });
  try {
    const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, ""), PK = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_SECRET_KEY;
    const who = await fetch(`${process.env.SUPABASE_URL}/auth/v1/user`, { headers: { apikey: PK, authorization: `Bearer ${token}` } });
    if (!who.ok) return res.status(401).json({ error: "Sign in again." });
    const me = await who.json(), b = req.body || {}, act = String(b.act || "");
    const [prof] = await rows(`/rest/v1/profiles?select=role,active,contract_name,data&id=eq.${me.id}`);
    if (!prof || prof.active === false || !["owner", "broker", "consultant", "ops"].includes(prof.role)) return res.status(403).json({ error: "Portal members only." });

    if (act === "list") {
      const S = await signups();
      return res.status(200).json({ signups: S.map(({ email, ...s }) => s) });
    }
    // the request-first way (Morten, 7 Dec 2026: "a reversed task, so we see the request and the broker search for the
    // specific"): a broker takes a sign-up, searches for legs on that route, and records each search with nothing found
    if (act === "take" || act === "release" || act === "searched") {
      const id = String(b.id || ""); if (!isUuid(id)) return res.status(400).json({ error: "Which request?" });
      const [row] = await rows(`/rest/v1/website_enquiries?select=data&id=eq.${id}&${ALERTS}`);
      if (!row || !wants(row)) return res.status(404).json({ error: "This sign-up is no longer on the list." });
      const d = { ...row.data }, mine = d.alertBy === me.id, at = new Date().toISOString();
      if (act === "take") { if (d.alertBy && !mine && prof.role !== "owner") return res.status(409).json({ error: `${d.alertByName || "Another broker"} has this request.` }); d.alertBy = me.id; d.alertByName = ((prof.data || {}).self || {}).preferredName || prof.contract_name || ""; d.takenAt = at; }
      if (act === "release") { if (!mine && prof.role !== "owner") return res.status(403).json({ error: "Only the broker who took it, or the Director." }); delete d.alertBy; delete d.alertByName; delete d.takenAt; }
      if (act === "searched") { if (!mine) return res.status(403).json({ error: "Take the request first." }); d.searchedAt = at; }
      await sb(`/rest/v1/website_enquiries?id=eq.${id}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ data: d }) });
      return res.status(200).json({ ok: true });
    }
    if (act === "match") return res.status(200).json({ matches: L.matches(await signups(), b.from, b.to) });
    if (act === "preview") {   // the email as the first person ticked would get it (the unsubscribe link is made at sending)
      const leg = L.cleanLeg(b.leg || {}), [cfg] = await rows("/rest/v1/config?select=value&key=eq.company");
      const c = (cfg || {}).value || {}, self = ((prof.data || {}).self || {});
      return res.status(200).json(L.mailOf(leg, { route: String(b.route || "the routes they gave"), unsub: PORTAL + "/api/unsubscribe?…", broker: self.preferredName || prof.contract_name || "", replyTo: (prof.data || {}).workEmail || me.email, company: [c.name, c.reg ? "UEN " + c.reg : "", c.address].filter(Boolean).join(" · ") }));
    }
    if (act === "send") {
      const leg = L.cleanLeg(b.leg || {});
      if (leg.date < new Date().toISOString().slice(0, 10)) return res.status(400).json({ error: "This leg's date has passed." });
      const S = await signups(), fit = new Map(L.matches(S, leg.from, leg.to).map(m => [m.id, m]));
      const ids = [...new Set((Array.isArray(b.ids) ? b.ids : []).filter(isUuid))];
      if (!ids.length) return res.status(400).json({ error: "Tick at least one person." });
      // the request the broker took and searched for counts as a fit: the broker judged its route against the leg
      const own = String(b.for || ""), ownOk = !!S.find(x => x.id === own && x.by === me.id);
      if (ids.some(id => !fit.has(id) && !(ownOk && id === own))) return res.status(409).json({ error: "Only people whose routes fit this leg can be sent it." });
      if (ids.length > 200) return res.status(400).json({ error: "At most 200 at a time." });
      // never the same leg twice to the same person
      const before = new Set((await rows("/rest/v1/leg_alerts?select=data")).filter(a => { const l = (a.data || {}).leg || {}; return L.norm(l.from) === L.norm(leg.from) && L.norm(l.to) === L.norm(leg.to) && l.date === leg.date; })
        .flatMap(a => ((a.data || {}).to || []).filter(t => t.sent === "sent").map(t => t.id)));
      if (ids.some(id => before.has(id))) return res.status(409).json({ error: "This leg has already been sent to someone ticked. Untick them and send again." });
      const [cfg] = await rows("/rest/v1/config?select=value&key=eq.company");
      const c = (cfg || {}).value || {}, company = [c.name, c.reg ? "UEN " + c.reg : "", c.address].filter(Boolean).join(" · ");
      const self = ((prof.data || {}).self || {}), broker = self.preferredName ? `${self.preferredName}` : (prof.contract_name || "");
      const replyTo = (prof.data || {}).workEmail || me.email;
      const logId = crypto.randomUUID(), at = new Date().toISOString(), out = [];
      for (const id of ids) {
        const s = S.find(x => x.id === id);
        if (!process.env.RESEND_API_KEY) { out.push({ id, sent: "not sent: RESEND_API_KEY missing in Vercel" }); continue; }
        const m = L.mailOf(leg, { route: s.route, unsub: `${PORTAL}/api/unsubscribe?id=${id}&c=${L.unsubCode(id, process.env.SUPABASE_SECRET_KEY)}`, broker, replyTo, company });
        const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
          body: JSON.stringify({ from: FROM, to: [s.email], reply_to: replyTo, subject: m.subject, text: m.text, html: m.html,
            headers: { "List-Unsubscribe": `<${PORTAL}/api/unsubscribe?id=${id}&c=${L.unsubCode(id, process.env.SUPABASE_SECRET_KEY)}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } }) });
        out.push({ id, sent: r.ok ? "sent" : `not sent (${r.status})` });
        if (r.ok) { const [row] = await rows(`/rest/v1/website_enquiries?select=data&id=eq.${id}`); if (row) await sb(`/rest/v1/website_enquiries?id=eq.${id}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ data: { ...row.data, lastSent: at, ...(ownOk && id === own ? { searchedAt: at } : {}) } }) }); }   // sending the leg for your own request is today's search
      }
      await sb("/rest/v1/leg_alerts", { method: "POST", headers: { prefer: "return=minimal" }, body: JSON.stringify({ id: logId, by: me.id, at, data: { leg, to: out } }) });
      await audit(me.id, "Empty-leg alert sent", `${leg.from} to ${leg.to} ${leg.date} · ${out.filter(o => o.sent === "sent").length} of ${ids.length}`);
      return res.status(200).json({ ok: true, result: out });
    }
    return res.status(400).json({ error: "Unknown request." });
  } catch (e) { return res.status(400).json({ error: String(e.message || e).slice(0, 200) }); }
}
