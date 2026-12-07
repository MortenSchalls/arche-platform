// The weekly broker briefing's server (Morten, 4 and 7 Dec 2026; CLAUDE.md, Writing, Weekly broker briefing). POST
// /api/briefing is rewritten to /api/me?x=briefing (vercel.json; the plan's function limit). Every call carries a portal
// sign-in token.
//  - anyone it was sent to (a member, or a person joining): "mine" lists the issues sent to them; "read" logs "I have read this";
//  - the Director (profile role owner): "dir.list", "dir.draft" (this week's draft from the change log and the quote bank),
//    "dir.save", "dir.send" (one short email per person with a link; nothing goes out before this press).
// Issues and the read log are in briefings and briefing_reads (SQL 0031): the Director reads them in the browser, every
// write goes through here. Environment: SUPABASE_URL, SUPABASE_SECRET_KEY, SUPABASE_PUBLISHABLE_KEY, RESEND_API_KEY,
// optional PORTAL_URL, BRIEFING_FROM.
import * as B from "./core.mjs";
import { FEED, QUOTES } from "./feed.mjs";

const PORTAL = process.env.PORTAL_URL || "https://portal.archeaviation.com";
const FROM = process.env.BRIEFING_FROM || "Archē Executive <welcome@archeaviation.com>";
const isUuid = s => typeof s === "string" && /^[0-9a-f-]{36}$/i.test(s);
const enc = encodeURIComponent;

async function sb(path, opt = {}) {
  const KEY = process.env.SUPABASE_SECRET_KEY;
  const r = await fetch(`${process.env.SUPABASE_URL}${path}`, { ...opt, headers: { apikey: KEY, authorization: `Bearer ${KEY}`, "content-type": "application/json", ...(opt.headers || {}) } });
  return { ok: r.ok, status: r.status, body: await r.json().catch(() => null) };
}
const rows = async path => { const r = await sb(path); if (!r.ok) throw new Error("read " + r.status); return r.body || []; };
const audit = (by, action, detail) => sb("/rest/v1/audit_log", { method: "POST", headers: { prefer: "return=minimal" }, body: JSON.stringify({ by, action, detail: String(detail || "").slice(0, 300) }) });
async function allUsers() {
  const out = [];
  for (let page = 1; page <= 20; page++) { const r = await sb(`/auth/v1/admin/users?page=${page}&per_page=200`); const ul = (r.body && r.body.users) || []; out.push(...ul); if (ul.length < 200) break; }
  return out;
}
// people joining: a login with no profile and no partner page, who has started the academy, asked to join or has an agreement
async function joiners(profiles) {
  const prog = await rows("/rest/v1/academy_progress?select=id,data"), jr = await rows("/rest/v1/join_requests?select=user_id"), ag = await rows("/rest/v1/agreements?select=id");
  const pu = await rows("/rest/v1/partner_users?select=user_id").catch(() => []);
  const member = new Set(profiles.map(p => p.id)), partner = new Set(pu.map(p => p.user_id));
  const ids = new Set([...prog.map(p => p.id), ...jr.map(j => j.user_id), ...ag.map(a => a.id)].filter(id => isUuid(id) && !member.has(id) && !partner.has(id)));
  return [...ids].map(id => {
    const p = (prog.find(x => x.id === id) || {}).data || {}, mods = Object.values(p.mods || {});
    return { id, name: p.name || "", passed: mods.filter(m => m && m.passed).length, of: 19, completed: !!p.completedAt, joinRequest: jr.some(j => j.user_id === id), agreement: ag.some(a => a.id === id) };
  });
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
    const [prof0] = await rows(`/rest/v1/profiles?select=role,active&id=eq.${me.id}`);
    const prof = prof0 && prof0.active !== false ? prof0 : null, director = !!prof && prof.role === "owner";
    const now = new Date().toISOString(), today = now.slice(0, 10);

    // ---------------- a reader: the issues sent to them, and "I have read this" ----------------
    if (act === "mine" || act === "read") {
      const sent = await rows("/rest/v1/briefings?select=id,data&order=id.desc");
      const mine = sent.filter(i => (i.data || {}).status === "sent" && (director || ((i.data || {}).to || []).includes(me.id)));
      if (act === "mine") {
        const reads = await rows(`/rest/v1/briefing_reads?select=briefing_id,at&user_id=eq.${me.id}`);
        return res.status(200).json({ issues: mine.slice(0, 26).map(i => ({ ...B.readerView(i), readAt: (reads.find(r => r.briefing_id === i.id) || {}).at || null })) });
      }
      const id = String(b.id || ""); if (!B.isIssueId(id) || !mine.some(i => i.id === id)) return res.status(404).json({ error: "This briefing was not sent to you." });
      if (director) return res.status(200).json({ ok: true, at: now });   // the Director's own reading is not logged
      const r = await sb("/rest/v1/briefing_reads?on_conflict=briefing_id,user_id", { method: "POST", headers: { prefer: "resolution=ignore-duplicates,return=minimal" }, body: JSON.stringify({ briefing_id: id, user_id: me.id, at: now }) });
      if (!r.ok) return res.status(500).json({ error: "Could not record it. Try again." });
      return res.status(200).json({ ok: true, at: now });
    }

    // ---------------- the Director ----------------
    if (!act.startsWith("dir.")) return res.status(400).json({ error: "Unknown request." });
    if (!director) return res.status(403).json({ error: "The Director only." });
    const all = await rows("/rest/v1/briefings?select=id,data&order=id.desc");
    const sentList = all.filter(i => (i.data || {}).status === "sent");

    if (act === "dir.list") {
      const reads = await rows("/rest/v1/briefing_reads?select=briefing_id,user_id,at");
      const profiles = await rows("/rest/v1/profiles?select=id,role,active,contract_name");
      const users = await allUsers();
      const pu = await rows("/rest/v1/partner_users?select=user_id").catch(() => []);
      const people = B.recipients({ profiles, joiners: await joiners(profiles), users, director: me.id, partnerIds: pu.map(x => x.user_id) });
      return res.status(200).json({ issues: all.slice(0, 52), reads, people: people.map(({ email, ...p }) => p) });
    }
    if (act === "dir.draft") {
      const id = B.issueId(today);
      if (all.some(i => i.id === id)) return res.status(409).json({ error: "This week's issue already exists. Open it." });
      const data = B.draftFor({ feed: FEED, bank: QUOTES, sent: sentList, today, number: sentList.length + 1 });
      if (!data.items.length) data.hello += "\n\n(No new broker changes in the change log since the last issue: write a line or two of your own below.)";
      const r = await sb("/rest/v1/briefings", { method: "POST", headers: { prefer: "return=minimal" }, body: JSON.stringify({ id, data: { ...data, createdAt: now, by: me.id } }) });
      if (!r.ok) return res.status(500).json({ error: "Could not start the draft (" + r.status + "). Has SQL 0031 been run?" });
      await audit(me.id, "Briefing draft started", id);
      return res.status(200).json({ ok: true, id, data });
    }
    const id = String(b.id || ""), cur = all.find(i => i.id === id);
    if (!cur) return res.status(404).json({ error: "No such issue." });
    if (act === "dir.save") {
      if ((cur.data || {}).status !== "draft") return res.status(409).json({ error: "A sent issue cannot be changed." });
      const data = B.cleanEdit(cur.data, b.patch);
      await sb(`/rest/v1/briefings?id=eq.${enc(id)}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ data, updated_at: now }) });
      return res.status(200).json({ ok: true, data });
    }
    if (act === "dir.delete") {
      if ((cur.data || {}).status !== "draft") return res.status(409).json({ error: "A sent issue stays on record." });
      await sb(`/rest/v1/briefings?id=eq.${enc(id)}`, { method: "DELETE", headers: { prefer: "return=minimal" } });
      await audit(me.id, "Briefing draft deleted", id);
      return res.status(200).json({ ok: true });
    }
    if (act === "dir.send") {
      const profiles = await rows("/rest/v1/profiles?select=id,role,active,contract_name"), users = await allUsers();
      const pu = await rows("/rest/v1/partner_users?select=user_id").catch(() => []);
      const people = B.recipients({ profiles, joiners: await joiners(profiles), users, director: me.id, partnerIds: pu.map(x => x.user_id) });
      const want = new Set((Array.isArray(b.to) ? b.to : []).filter(isUuid)), to = people.filter(p => want.has(p.id));
      // a copy by email for people without a portal login (at most 10 addresses; no read log for them)
      const EM = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i, extra = [...new Set((Array.isArray(b.extra) ? b.extra : []).map(e => String(e || "").trim().toLowerCase()).filter(e => EM.test(e)))].filter(e => !to.some(p => p.email === e));
      if (extra.length > 10) return res.status(400).json({ error: "At most 10 extra email addresses." });
      const why = B.sendRefusal(cur.data || {}, to.length ? to : extra); if (why) return res.status(409).json({ error: why });
      // mark it sent first, so a second press can never send it twice
      const data = { ...cur.data, status: "sent", sentAt: now, sentBy: me.id, to: to.map(p => p.id), copies: extra };
      const lock = await sb(`/rest/v1/briefings?id=eq.${enc(id)}&data->>status=eq.draft`, { method: "PATCH", headers: { prefer: "return=representation" }, body: JSON.stringify({ data, updated_at: now }) });
      if (!lock.ok || !(lock.body || []).length) return res.status(409).json({ error: "This issue has been sent already." });
      const result = [];
      for (const p of to) {
        if (!process.env.RESEND_API_KEY) { result.push({ id: p.id, sent: "not sent: RESEND_API_KEY missing in Vercel" }); continue; }
        const m = B.mailOf(data, { name: p.name, link: `${PORTAL}/#/briefing/${id}` });
        const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
          body: JSON.stringify({ from: FROM, to: [p.email], reply_to: "contact@archeaviation.com", subject: m.subject, text: m.text, html: m.html }) });
        result.push({ id: p.id, sent: r.ok ? "sent" : `not sent (${r.status})` });
      }
      if (extra.length) { const cm = B.copyMailOf(B.readerView({ id, data }));
        for (const e of extra) {
          if (!process.env.RESEND_API_KEY) { result.push({ email: e, sent: "not sent: RESEND_API_KEY missing in Vercel" }); continue; }
          const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
            body: JSON.stringify({ from: FROM, to: [e], reply_to: "contact@archeaviation.com", subject: cm.subject, text: cm.text, html: cm.html }) });
          result.push({ email: e, sent: r.ok ? "sent" : `not sent (${r.status})` });
        } }
      await sb(`/rest/v1/briefings?id=eq.${enc(id)}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ data: { ...data, mail: result }, updated_at: now }) });
      await audit(me.id, "Briefing sent", `${id} · ${result.filter(r => r.sent === "sent").length} of ${to.length + extra.length} emails sent`);
      return res.status(200).json({ ok: true, result });
    }
    // a sent issue passed on to more people afterwards (Morten, 7 Dec 2026: he sent No. 1 before this option existed):
    // more portal logins (a short email with the link, and the read log) and copies of the whole issue by email
    if (act === "dir.copy") {
      if ((cur.data || {}).status !== "sent") return res.status(409).json({ error: "Send the issue first." });
      const profiles = await rows("/rest/v1/profiles?select=id,role,active,contract_name"), users = await allUsers();
      const pu = await rows("/rest/v1/partner_users?select=user_id").catch(() => []);
      const people = B.recipients({ profiles, joiners: await joiners(profiles), users, director: me.id, partnerIds: pu.map(x => x.user_id) });
      const had = new Set(cur.data.to || []), want = new Set((Array.isArray(b.to) ? b.to : []).filter(isUuid)), to = people.filter(p => want.has(p.id) && !had.has(p.id));
      const EM = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i, extra = [...new Set((Array.isArray(b.extra) ? b.extra : []).map(e => String(e || "").trim().toLowerCase()).filter(e => EM.test(e)))].filter(e => !to.some(p => p.email === e));
      if (!to.length && !extra.length) return res.status(400).json({ error: "Tick someone new, or add an email address." });
      if (extra.length > 10) return res.status(400).json({ error: "At most 10 extra email addresses." });
      const data = { ...cur.data, to: [...(cur.data.to || []), ...to.map(p => p.id)], copies: [...new Set([...(cur.data.copies || []), ...extra])] }, result = [];
      await sb(`/rest/v1/briefings?id=eq.${enc(id)}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ data, updated_at: now }) });
      const cm = extra.length ? B.copyMailOf(B.readerView({ id, data })) : null;
      for (const p of to) {
        if (!process.env.RESEND_API_KEY) { result.push({ id: p.id, sent: "not sent: RESEND_API_KEY missing in Vercel" }); continue; }
        const m = B.mailOf(data, { name: p.name, link: `${PORTAL}/#/briefing/${id}` });
        const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" }, body: JSON.stringify({ from: FROM, to: [p.email], reply_to: "contact@archeaviation.com", subject: m.subject, text: m.text, html: m.html }) });
        result.push({ id: p.id, sent: r.ok ? "sent" : `not sent (${r.status})` });
      }
      for (const e of extra) {
        if (!process.env.RESEND_API_KEY) { result.push({ email: e, sent: "not sent: RESEND_API_KEY missing in Vercel" }); continue; }
        const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" }, body: JSON.stringify({ from: FROM, to: [e], reply_to: "contact@archeaviation.com", subject: cm.subject, text: cm.text, html: cm.html }) });
        result.push({ email: e, sent: r.ok ? "sent" : `not sent (${r.status})` });
      }
      await sb(`/rest/v1/briefings?id=eq.${enc(id)}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ data: { ...data, mail: [...(cur.data.mail || []), ...result] }, updated_at: now }) });
      await audit(me.id, "Briefing passed on", `${id} · ${result.filter(r => r.sent === "sent").length} of ${to.length + extra.length}`);
      return res.status(200).json({ ok: true, result });
    }
    return res.status(400).json({ error: "Unknown request." });
  } catch (e) { return res.status(400).json({ error: String(e.message || e).slice(0, 200) }); }
}
