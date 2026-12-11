// Partners' server (Morten, 7 Dec 2026; CLAUDE.md "Partners"). POST /api/partner is rewritten to /api/me?x=partner
// (vercel.json; the plan's function limit). Every call carries a portal sign-in token. Three kinds of caller:
//  - a partner user (partner_users, active, partner active): its own introductions only, never another partner's, never
//    the portal's own data. Partners have no profile, so the database itself gives them nothing (SQL 0030);
//  - a portal member (a profile): links an Introduction ID to their own trip and reads the choice (share or discount);
//  - the Director (profile role owner): partners, users, all introductions, closing, and recording payments.
// Never bank details, passports or card numbers. Environment: SUPABASE_URL, SUPABASE_SECRET_KEY, SUPABASE_PUBLISHABLE_KEY,
// RESEND_API_KEY (invitation emails), optional PORTAL_URL, INVITE_FROM.
import * as P from "./core.mjs";
import { check as screenCheck, loadIndex } from "../screen.mjs";

const PORTAL = process.env.PORTAL_URL || "https://portal.archeaviation.com";
const FROM = process.env.INVITE_FROM || "Archē Executive <welcome@archeaviation.com>";
const EMAIL_RX = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i;
const clean = (s, n) => String(s ?? "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const isUuid = s => typeof s === "string" && /^[0-9a-f-]{36}$/i.test(s);
const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s || "");
const enc = encodeURIComponent;

async function sb(path, opt = {}) {
  const KEY = process.env.SUPABASE_SECRET_KEY;
  const r = await fetch(`${process.env.SUPABASE_URL}${path}`, { ...opt, headers: { apikey: KEY, authorization: `Bearer ${KEY}`, "content-type": "application/json", ...(opt.headers || {}) } });
  return { ok: r.ok, status: r.status, body: await r.json().catch(() => null) };
}
const rows = async path => { const r = await sb(path); if (!r.ok) throw new Error("read " + r.status); return r.body || []; };
const audit = (by, action, detail) => sb("/rest/v1/audit_log", { method: "POST", headers: { prefer: "return=minimal" }, body: JSON.stringify({ by, action, detail: String(detail || "").slice(0, 300) }) });

// the linked trips of a set of introductions: desk data and status record, by "bid:did"
async function tripsFor(intros) {
  const keys = intros.map(i => (i.data || {}).trip).filter(t => t && isUuid(t.bid) && /^[\w-]{1,80}$/.test(t.did || ""));
  const out = {};
  for (const t of keys) {
    const k = t.bid + ":" + t.did; if (out[k]) continue;
    const [d] = await rows(`/rest/v1/trips?select=data&owner_id=eq.${t.bid}&id=eq.${enc(t.did)}`);
    const [s] = await rows(`/rest/v1/trip_status?select=data&owner_id=eq.${t.bid}&id=eq.${enc(t.did)}`);
    out[k] = { d: d ? d.data : null, st: s ? s.data : null };
  }
  return out;
}
const linked = (T, i) => { const t = (i.data || {}).trip; return t ? T[t.bid + ":" + t.did] || {} : {}; };

// freeze the share when an introduction becomes payable (Books posts it by itself, SQL 0030), once only
async function sync(intros, T) {
  for (const i of intros) {
    const { d, st } = linked(T, i), s = P.statusOf(i, d, st), x = i.data || {};
    if ((s.status === "Payable" || s.status === "Discount given") && !x.payable) {
      const fee = P.feeOf(st), amount = P.shareOf(fee);
      x.payable = { amount, fee, date: P.completeDate(st), at: new Date().toISOString() };
      await sb(`/rest/v1/partner_intros?id=eq.${enc(i.id)}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ data: x, updated_at: x.payable.at }) });
    }
  }
}

async function sendInvite({ email, name, company, pid, strict }) {
  let user = null;
  for (let page = 1; page <= 20 && !user; page++) { const r = await sb(`/auth/v1/admin/users?page=${page}&per_page=200`); const ul = (r.body && r.body.users) || []; user = ul.find(x => String(x.email || "").toLowerCase() === email) || null; if (ul.length < 200) break; }
  if (user) {
    const [prof] = await rows(`/rest/v1/profiles?select=id&id=eq.${user.id}`); if (prof) throw new Error("This email already has a broker portal login. Partners use their own company address.");
    const [pu] = await rows(`/rest/v1/partner_users?select=partner_id&user_id=eq.${user.id}`);
    if (pu && pu.partner_id !== pid) throw new Error("This email already belongs to another partner's page.");
    if (strict && !pu) throw new Error("This email already has a login. Ask Archē Executive to add this person.");
  }
  const type = !user ? "invite" : user.last_sign_in_at ? "recovery" : "magiclink";
  const gl = await sb("/auth/v1/admin/generate_link", { method: "POST", body: JSON.stringify({ type, email, redirect_to: PORTAL + "/partner.html", data: { partner: true, name } }) });
  const link = gl.body && (gl.body.action_link || (gl.body.properties || {}).action_link);
  const uid = (gl.body && (gl.body.user || {}).id) || (user || {}).id;
  if (!gl.ok || !link || !isUuid(uid)) throw new Error("Could not create the login (" + gl.status + ").");
  let sent = "not sent: RESEND_API_KEY missing in Vercel";
  if (process.env.RESEND_API_KEY) {
    const first = (name || "").split(/\s+/)[0] || "";
    const text = [`Dear ${first || "colleague"},`, "", `You now have access to the Archē Executive partner page for ${company}. There you register the clients you introduce, follow each introduction by its Introduction ID, and see what you can invoice.`, "",
      link, "", "The link works once and only for a short time. Open it, choose your password, and sign in later at " + PORTAL + "/partner.html with this email address.", "", "Kind regards,", "Archē Executive"].join("\n");
    const r = await fetch("https://api.resend.com/emails", { method: "POST", headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ from: FROM, to: [email], reply_to: "contact@archeaviation.com", subject: "Your Archē Executive partner page", text }) });
    sent = r.ok ? "sent" : `not sent (${r.status})`;
  }
  return { uid, link, sent };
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
    const [prof0] = await rows(`/rest/v1/profiles?select=role,active,data&id=eq.${me.id}`);
    const prof = prof0 && prof0.active !== false ? prof0 : null, director = !!prof && prof.role === "owner";
    const today = new Date().toISOString().slice(0, 10), now = new Date().toISOString();

    // ---------------- a portal member: link an Introduction ID to their own trip ----------------
    if (act === "link" || act === "check") {
      if (!prof) return res.status(403).json({ error: "Portal members only." });
      const id = P.normIntroId(b.id); if (!P.isIntroId(id)) return res.status(400).json({ error: "An Introduction ID looks like PTR-0007-0012." });
      const [i] = await rows(`/rest/v1/partner_intros?select=id,partner_id,data,created_at&id=eq.${enc(id)}`);
      if (!i) return res.status(404).json({ error: "No introduction with this ID. Check it with the client or the partner." });
      if ((i.data || {}).closed) return res.status(409).json({ error: "This introduction is closed." });
      const [p] = await rows(`/rest/v1/partners?select=id,data&id=eq.${enc(i.partner_id)}`);
      const staff = director || prof.role === "ops";
      const bid = b.bid && staff && isUuid(b.bid) ? b.bid : me.id, did = clean(b.did, 80), t = (i.data || {}).trip, mine = !!t && t.bid === bid && t.did === did;
      if (act === "check") return res.status(200).json({ ok: true, id, disc: (i.data || {}).disc === true, partner: (p.data || {}).company || "", taken: !!t && !mine, mine });
      if (!isUuid(bid) || !/^[\w-]{1,80}$/.test(did)) return res.status(400).json({ error: "The trip is missing." });
      if (t && !mine) return res.status(409).json({ error: "This Introduction ID is already on another trip. Only that one booking counts." });
      if (mine) return res.status(200).json({ ok: true, id, disc: (i.data || {}).disc === true, partner: (p.data || {}).company || "" });
      const other = await rows(`/rest/v1/partner_intros?select=id&data->trip->>bid=eq.${bid}&data->trip->>did=eq.${enc(did)}`);
      if (other.length) return res.status(409).json({ error: "This trip already has an introduction (" + other[0].id + "). A trip carries one partner only." });
      // a new trip may not exist yet (the ID is linked as it is first saved); an existing one must still be an enquiry or quote,
      // and must not have been opened before the introduction was registered (the first enquiry received counts)
      const [d] = await rows(`/rest/v1/trips?select=data&owner_id=eq.${bid}&id=eq.${enc(did)}`);
      const [s0] = await rows(`/rest/v1/trip_status?select=data&owner_id=eq.${bid}&id=eq.${enc(did)}`);
      if (s0 && ((s0.data || {}).issuedAt || ["issued", "clientPaid", "flown", "cancelled"].includes((s0.data || {}).state))) return res.status(409).json({ error: "This trip is already confirmed. An Introduction ID can only be added while the trip is an enquiry or a quote." });
      const opened = d && ((d.data || {}).enquiryAt || (d.data || {}).created), regAt = (i.data || {}).at || i.created_at;
      if (opened && regAt && Date.parse(opened) + 10 * 60000 < Date.parse(regAt)) return res.status(409).json({ error: "This trip was opened before the introduction was registered, so the earlier enquiry counts. Check it with the Director." });
      const x = { ...(i.data || {}), trip: { bid, did, at: now, by: me.id } };
      await sb(`/rest/v1/partner_intros?id=eq.${enc(id)}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ data: x, updated_at: now }) });
      await audit(me.id, "Introduction linked to a trip", `${id} · ${did}`);
      return res.status(200).json({ ok: true, id, disc: x.disc === true, partner: (p.data || {}).company || "" });
    }

    // ---------------- the Director ----------------
    if (act.startsWith("dir.")) {
      if (!director) return res.status(403).json({ error: "The Director only." });
      if (act === "dir.list") {
        const partners = await rows("/rest/v1/partners?select=id,data,created_at&order=id");
        const users = await rows("/rest/v1/partner_users?select=user_id,partner_id,data");
        const intros = await rows("/rest/v1/partner_intros?select=id,partner_id,data,created_at&order=id.desc&limit=500");
        const pays = await rows("/rest/v1/partner_payments?select=id,partner_id,data,created_at&order=created_at.desc&limit=200");
        const T = await tripsFor(intros); await sync(intros, T);
        const byEmail = {}; intros.forEach(i => { const e = ((i.data || {}).client || {}).email; if (e && !(i.data || {}).closed) (byEmail[e] = byEmail[e] || []).push(i.id); });
        return res.status(200).json({ partners, users: users.map(u => ({ user_id: u.user_id, partner_id: u.partner_id, name: (u.data || {}).name || "", email: (u.data || {}).email || "", admin: !!(u.data || {}).admin, active: (u.data || {}).active !== false })),
          intros: intros.map(i => { const { d, st } = linked(T, i); return { ...P.viewOf(i, d, st), partner: i.partner_id, clientDetail: (i.data || {}).client || {}, need: (i.data || {}).need || "", trip: (i.data || {}).trip || null, ref: (st || {}).ref || "", dup: (byEmail[((i.data || {}).client || {}).email] || []).filter(x => x !== i.id) }; }),
          payments: pays.map(p => ({ id: p.id, partner: p.partner_id, ...(p.data || {}) })), active: Object.fromEntries(partners.map(p => [p.id, P.partnerActive(p, today)])),
          gaps: Object.fromEntries(partners.map(p => [p.id, P.activationGaps(p.data, today)])),
          website: P.websiteList(partners, Object.fromEntries(partners.map(p => [p.id, P.partnerActive(p, today)])), today) });
      }
      if (act === "dir.savePartner") {
        const f = b.partner || {}, all = await rows("/rest/v1/partners?select=id,data");
        const id = P.isPartnerId(f.id) ? f.id : P.nextPartnerId(all.map(x => x.id)), cur = (all.find(x => x.id === id) || {}).data || {};
        // the check's date and reference come only from the company check below (dir.kyb), never typed (11 Dec 2026)
        const pub = f.publicity || {}, wurl = clean(pub.url, 200);
        const data = { ...cur, company: clean(f.company, 160), reg: clean(f.reg, 40), country: clean(f.country, 60), address: clean(f.address, 240), signatory: clean(f.signatory, 120),
          email: clean(f.email, 160).toLowerCase(), tax: clean(f.tax, 60), signedAt: isDate(f.signedAt) ? f.signedAt : "",
          owners: P.peopleOf(f.owners), controllers: P.peopleOf(f.controllers),
          publicity: { allowed: pub.allowed === true, name: clean(pub.name, 80), line: clean(pub.line, 140), url: wurl, approvedAt: isDate(pub.approvedAt) ? pub.approvedAt : "" },
          status: ["draft", "active", "ended"].includes(f.status) ? f.status : "draft", updatedAt: now, updatedBy: me.id };
        if (!data.company) return res.status(400).json({ error: "Write the partner company's name." });
        if (data.email && !EMAIL_RX.test(data.email)) return res.status(400).json({ error: "The email for notices does not look right." });
        if (data.signedAt && data.signedAt > today) return res.status(400).json({ error: "The signing date cannot be in the future." });
        if (wurl && !/^https:\/\/[^\s<>"]+$/.test(wurl)) return res.status(400).json({ error: "The partner's website starts with https://." });
        if (data.publicity.approvedAt && !data.publicity.allowed) return res.status(400).json({ error: "Tick that the signed agreement allows the listing (clause 9.3) before recording the partner's approval." });
        if (data.status === "active") { const gaps = P.activationGaps(data, today); if (gaps.length) return res.status(400).json({ error: "Not Active yet: " + gaps.join(" ") }); }
        if (data.status === "ended" && !cur.endedAt) data.endedAt = today;
        const r = await sb("/rest/v1/partners?on_conflict=id", { method: "POST", headers: { prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ id, data, updated_at: now }) });
        if (!r.ok) return res.status(500).json({ error: "Could not save. Has SQL 0030 been run?" });
        await audit(me.id, "Partner saved", `${id} · ${data.status}`);
        return res.status(200).json({ ok: true, id });
      }
      // the company check (KYB, agreement clause 7.3): the portal screens the company, its signatory, owners of 25% or more and
      // controllers against the official lists and numbers the reference itself. A possible match is held until the Director
      // releases it with a reason. Done before signing, and again every 12 months.
      if (act === "dir.kyb") {
        const [p] = await rows(`/rest/v1/partners?select=id,data&id=eq.${enc(String(b.partner || ""))}`);
        if (!p) return res.status(404).json({ error: "Save the partner first." });
        const d = p.data || {}, how = clean(b.how, 200), at = isDate(b.checkedAt) ? b.checkedAt : today, release = clean(b.release, 240);
        if (!d.company || !d.signatory) return res.status(400).json({ error: "Fill in the company name and its signatory first." });
        if (!d.owners || !d.owners.length) return res.status(400).json({ error: "Write the owners of 25% or more (people or companies) from the company register extract, then save." });
        if (at > today) return res.status(400).json({ error: "The date of the check cannot be in the future." });
        if (!how) return res.status(400).json({ error: "Write how it was checked (for example the company register extract and its date)." });
        if (/\d{12,}/.test(how.replace(/[\s-]/g, "")) || /\b[A-Z]{1,2}\d{7,9}\b/.test(how)) return res.status(400).json({ error: "That looks like a passport, card or account number. Describe how it was checked without it (a company number is fine)." });
        let ix; try { ix = await loadIndex(); } catch (e) { return res.status(503).json({ error: "The sanctions lists are not loaded yet. Try again later." }); }
        const names = P.kybNames(d), results = screenCheck(names, ix.names), hit = results.filter(r => r.result !== "no match");
        const outcome = hit.length ? "possible match" : "clear";
        if (hit.length && release.length < 10) {
          await audit(me.id, "Partner check: possible match", `${p.id} · ${hit.length}`);
          return res.status(409).json({ error: "Possible match: " + hit.map(r => `${r.name} resembles ${r.hits.map(h => h.listed + " (" + h.list + ")").join("; ")}`).join(" · ") + ". Check dates of birth, nationality and addresses against the listing; if it is a different person or company, write why and run the check again. Otherwise the partner is not taken.", hits: hit });
        }
        const used = (await rows("/rest/v1/partners?select=data")).map(x => (x.data || {}).kybRef).filter(Boolean);
        const ref = P.nextKybRef(used, at);
        const kyb = { ref, checkedAt: at, how, names, outcome, release: hit.length ? release : "", results: results.map(r => ({ name: r.name, result: r.result, hits: (r.hits || []).map(h => ({ listed: h.listed, list: h.list })) })), lists: ix.lists, listsAt: ix.at, by: me.id, at: now };
        const data = { ...d, kyb, kybAt: at, kybRef: ref, kybLog: [...(d.kybLog || []), { ref, checkedAt: at, outcome, by: me.id, at: now }].slice(-20), updatedAt: now, updatedBy: me.id };
        await sb(`/rest/v1/partners?id=eq.${enc(p.id)}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ data, updated_at: now }) });
        try { await sb("/rest/v1/screen_log", { method: "POST", headers: { prefer: "return=minimal" }, body: JSON.stringify({ by: me.id, role: "owner", trip_owner: null, trip_id: "partner:" + p.id, purpose: "operations", names, results: kyb.results, outcome: hit.length ? "possible match" : "clear", lists: ix.lists, lists_at: ix.at, stale: (Date.now() - new Date(ix.at).getTime()) / 3600e3 > 48 }) }); } catch (e) { /* the record on the partner stands */ }
        await audit(me.id, "Partner check recorded", `${p.id} · ${ref} · ${outcome}${hit.length ? " · released" : ""}`);
        return res.status(200).json({ ok: true, ref, outcome, names: names.length });
      }
      // documents on the partner (the signed agreement, the register extract): stored by the portal, recorded here
      if (act === "dir.doc") {
        const [p] = await rows(`/rest/v1/partners?select=id,data&id=eq.${enc(String(b.partner || ""))}`);
        if (!p) return res.status(404).json({ error: "Save the partner first." });
        const x = b.doc || {}, kind = P.DOC_KINDS.includes(x.kind) ? x.kind : "";
        if (!kind || !/^[\w.:\/-]{6,200}$/.test(String(x.id || ""))) return res.status(400).json({ error: "Choose the document type and the file." });
        const rec = { id: String(x.id), name: clean(x.name, 160), kind, size: Math.max(0, parseInt(x.size, 10) || 0), by: me.id, at: now };
        const data = { ...(p.data || {}), docs: [...((p.data || {}).docs || []), rec], updatedAt: now, updatedBy: me.id };
        await sb(`/rest/v1/partners?id=eq.${enc(p.id)}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ data, updated_at: now }) });
        await audit(me.id, "Partner document added", `${p.id} · ${kind}`);
        return res.status(200).json({ ok: true });
      }
      if (act === "dir.invite") {
        const pid = String(b.partner || ""), email = clean(b.email, 160).toLowerCase(), name = clean(b.name, 120);
        const [p] = await rows(`/rest/v1/partners?select=id,data&id=eq.${enc(pid)}`);
        if (!p) return res.status(404).json({ error: "No such partner." });
        if (!P.partnerActive(p, today)) return res.status(409).json({ error: "Make the partner active first (agreement signed and company check within 12 months)." });
        if (!EMAIL_RX.test(email) || !name) return res.status(400).json({ error: "Write the person's name and work email." });
        const inv = await sendInvite({ email, name, company: p.data.company, pid });
        await sb("/rest/v1/partner_users?on_conflict=user_id", { method: "POST", headers: { prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ user_id: inv.uid, partner_id: pid, data: { name, email, admin: b.admin === true, active: true, addedAt: now, addedBy: me.id } }) });
        await audit(me.id, "Partner user invited", `${pid} · ${email.replace(/^(.).*?(@.*)$/, "$1***$2")} · email ${inv.sent}`);
        return res.status(200).json({ ok: true, sent: inv.sent });
      }
      if (act === "dir.user") {
        if (!isUuid(b.user_id)) return res.status(400).json({ error: "No such user." });
        const [u] = await rows(`/rest/v1/partner_users?select=data&user_id=eq.${b.user_id}`); if (!u) return res.status(404).json({ error: "No such user." });
        await sb(`/rest/v1/partner_users?user_id=eq.${b.user_id}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ data: { ...u.data, active: b.active === true, admin: b.admin === true } }) });
        await audit(me.id, "Partner user changed", `${b.active === true ? "active" : "removed"}${b.admin === true ? " · admin" : ""}`);
        return res.status(200).json({ ok: true });
      }
      if (act === "dir.close") {
        const id = P.normIntroId(b.id), reason = clean(b.reason, 120);
        if (!reason) return res.status(400).json({ error: "Choose the status to show the partner." });
        const [i] = await rows(`/rest/v1/partner_intros?select=data&id=eq.${enc(id)}`); if (!i) return res.status(404).json({ error: "No such introduction." });
        if ((i.data || {}).payable) return res.status(409).json({ error: "This introduction is already payable and cannot be closed." });
        { const T = await tripsFor([{ id, data: i.data }]), { st } = linked(T, { data: i.data });
          if (st && (st.issuedAt || ["issued", "clientPaid", "flown"].includes(st.state))) return res.status(409).json({ error: "The trip is confirmed: the introduction cannot be closed. Unlink it only if it was linked by mistake." }); }
        // closed without a booking: keep only the ID and status, delete the client's contact details (clause 8.3)
        const x = { ...(i.data || {}), closed: { reason, at: now, by: me.id } };
        if (!x.trip) x.client = { name: "", company: "", role: "", email: "", phone: "", removed: now };
        await sb(`/rest/v1/partner_intros?id=eq.${enc(id)}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ data: x, updated_at: now }) });
        if (!x.trip) for (const e of await rows(`/rest/v1/website_enquiries?select=id,data&data->>introId=eq.${enc(id)}`))
          await sb(`/rest/v1/website_enquiries?id=eq.${enc(e.id)}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ data: { type: "partner", introId: id, partner: (e.data || {}).partner || "", handled: true, removed: now, at: (e.data || {}).at || now } }) });
        await audit(me.id, "Introduction closed", `${id} · ${reason}`);
        return res.status(200).json({ ok: true });
      }
      if (act === "dir.unlink") {
        const id = P.normIntroId(b.id), reason = clean(b.reason, 160);
        if (reason.length < 5) return res.status(400).json({ error: "Write why the introduction is taken off the trip." });
        const [i] = await rows(`/rest/v1/partner_intros?select=data&id=eq.${enc(id)}`); if (!i || !(i.data || {}).trip) return res.status(404).json({ error: "This introduction is not on a trip." });
        const T = await tripsFor([{ id, data: i.data }]), { st } = linked(T, { data: i.data });
        if (st && (st.issuedAt || ["issued", "clientPaid", "flown"].includes(st.state))) return res.status(409).json({ error: "The trip is confirmed: the introduction stays on it." });
        const x = { ...(i.data || {}), unlinked: [...((i.data || {}).unlinked || []), { ...(i.data || {}).trip, at: now, by: me.id, reason }] }; delete x.trip;
        await sb(`/rest/v1/partner_intros?id=eq.${enc(id)}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ data: x, updated_at: now }) });
        await audit(me.id, "Introduction taken off a trip", `${id} · ${reason.slice(0, 80)}`);
        return res.status(200).json({ ok: true });
      }
      if (act === "dir.pay") {
        const pid = String(b.partner || ""), ids = [...new Set((b.ids || []).map(P.normIntroId))].filter(P.isIntroId), invoice = clean(b.invoice, 40), date = isDate(b.date) ? b.date : "";
        if (!ids.length || !invoice || !date) return res.status(400).json({ error: "Choose the introductions, and write the partner's invoice number and the date paid." });
        if (date > today) return res.status(400).json({ error: "The date paid cannot be in the future." });
        const [p] = await rows(`/rest/v1/partners?select=id,data&id=eq.${enc(pid)}`); if (!p) return res.status(404).json({ error: "No such partner." });
        const intros = await rows(`/rest/v1/partner_intros?select=id,partner_id,data,created_at&id=in.(${ids.map(enc).join(",")})`);
        const T = await tripsFor(intros); await sync(intros, T);
        const fresh = await rows(`/rest/v1/partner_intros?select=id,partner_id,data,created_at&id=in.(${ids.map(enc).join(",")})`);
        const views = fresh.map(i => { const { d, st } = linked(T, i); return { ...P.viewOf(i, d, st), pid: i.partner_id }; });
        if (views.length !== ids.length || views.some(v => v.pid !== pid || v.status !== "Payable" || !(v.share > 0))) return res.status(409).json({ error: "Only Payable introductions of this partner, not yet paid, can be paid." });
        const due = P.payableNow(views, (p.data || {}).status === "ended");
        if (!due.canInvoice) return res.status(409).json({ error: `Together these come to USD ${due.total.toFixed(2)}. An invoice is for at least USD ${P.MIN_INVOICE}; smaller amounts carry forward.` });
        const payId = "PAY-" + pid + "-" + date.replace(/-/g, "") + "-" + Math.random().toString(36).slice(2, 6).toUpperCase();
        const r = await sb("/rest/v1/rpc/partner_pay", { method: "POST", body: JSON.stringify({ p_id: payId, p_partner: pid, p_ids: due.ids, p_data: { date, invoice, by: me.id, at: now } }) });
        if (!r.ok) return res.status(409).json({ error: String((r.body || {}).message || "Could not record the payment.").slice(0, 160) });
        await audit(me.id, "Partner payment recorded", `${pid} · USD ${due.total.toFixed(2)} · invoice ${invoice}`);
        return res.status(200).json({ ok: true, id: payId, amount: due.total });
      }
      return res.status(400).json({ error: "Unknown request." });
    }

    // ---------------- a partner user: own introductions only ----------------
    // a broker or the Director who opens the partner page (same sign-in as the portal): send them back, never sign them out
    if (prof && act === "me") return res.status(403).json({ error: "You are signed in with your broker portal login. Partners have their own logins.", member: true, director });
    const [pu] = await rows(`/rest/v1/partner_users?select=partner_id,data&user_id=eq.${me.id}`);
    if (!pu || (pu.data || {}).active === false) return res.status(403).json({ error: "This sign-in has no partner page. Ask Archē Executive." });
    const [p] = await rows(`/rest/v1/partners?select=id,data&id=eq.${enc(pu.partner_id)}`);
    if (!p || (p.data || {}).status === "draft") return res.status(403).json({ error: "Your partner page is not open yet." });
    const active = P.partnerActive(p, today), admin = !!(pu.data || {}).admin, pid = p.id;

    if (act === "me") {
      const intros = await rows(`/rest/v1/partner_intros?select=id,partner_id,data,created_at&partner_id=eq.${enc(pid)}&order=id.desc&limit=500`);
      const T = await tripsFor(intros); await sync(intros, T);
      const fresh = await rows(`/rest/v1/partner_intros?select=id,partner_id,data,created_at&partner_id=eq.${enc(pid)}&order=id.desc&limit=500`);
      const views = fresh.map(i => { const { d, st } = linked(T, i); return P.viewOf(i, d, st); });
      const pays = await rows(`/rest/v1/partner_payments?select=id,data,created_at&partner_id=eq.${enc(pid)}&order=created_at.desc&limit=50`);
      const users = admin ? (await rows(`/rest/v1/partner_users?select=user_id,data&partner_id=eq.${enc(pid)}`)).map(u => ({ user_id: u.user_id, name: (u.data || {}).name || "", email: (u.data || {}).email || "", admin: !!(u.data || {}).admin, active: (u.data || {}).active !== false, you: u.user_id === me.id })) : null;
      return res.status(200).json({ partner: { id: pid, company: p.data.company, status: p.data.status, active }, you: { name: (pu.data || {}).name || "", admin }, intros: views,
        invoice: P.payableNow(views, p.data.status === "ended"), min: P.MIN_INVOICE, payments: pays.map(x => ({ id: x.id, amount: x.data.amount, date: x.data.date, invoice: x.data.invoice, intros: x.data.intros })), users });
    }
    if (act === "register") {
      if (!active) return res.status(409).json({ error: "New introductions open once your agreement and Archē's yearly company check are up to date. Write to contact@archeaviation.com." });
      const i = P.cleanIntro(b.intro), why = P.introRefusal(i); if (why) return res.status(400).json({ error: why });
      const ids = (await rows(`/rest/v1/partner_intros?select=id&partner_id=eq.${enc(pid)}`)).map(x => x.id);
      let id = P.nextIntroId(pid, ids), ok = false;
      for (let k = 0; k < 3 && !ok; k++) {
        const r = await sb("/rest/v1/partner_intros", { method: "POST", headers: { prefer: "return=minimal" }, body: JSON.stringify({ id, partner_id: pid, data: { ...i, at: now, by: me.id } }) });
        ok = r.ok; if (!ok) id = P.nextIntroId(pid, [...ids, id]);
      }
      if (!ok) return res.status(500).json({ error: "Could not register. Try again." });
      // the enquiry for the brokers (the Director's Today and Enquiries), with the Introduction ID
      await sb("/rest/v1/website_enquiries", { method: "POST", headers: { prefer: "return=minimal" }, body: JSON.stringify({ data: { type: "partner", introId: id, partner: p.data.company, name: i.client.name, company: i.client.company, role: i.client.role, email: i.client.email, phone: i.client.phone, need: i.need, disc: i.disc, at: now } }) });
      await audit(me.id, "Introduction registered", `${id} · ${pid}`);
      return res.status(200).json({ ok: true, id });
    }
    if (act === "choose") {
      const id = P.normIntroId(b.id);
      const [i] = await rows(`/rest/v1/partner_intros?select=id,partner_id,data,created_at&id=eq.${enc(id)}&partner_id=eq.${enc(pid)}`);
      if (!i) return res.status(404).json({ error: "No such introduction." });
      const T = await tripsFor([i]), { d, st } = linked(T, i);
      if ((i.data || {}).closed || !P.choiceOpen(d, st)) return res.status(409).json({ error: "The first quote has gone to the client, so the choice is fixed for this introduction." });
      const disc = b.disc === true;
      if (!disc && (i.data || {}).actsFor && !(i.data || {}).disclosed && b.disclosed !== true) return res.status(400).json({ error: "You act for this client: tick that you told them in writing that you receive a share of Archē's fee (clause 6.3)." });
      const x = { ...(i.data || {}), disc, ...(b.disclosed === true ? { disclosed: true } : {}), choiceAt: now };
      await sb(`/rest/v1/partner_intros?id=eq.${enc(id)}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ data: x, updated_at: now }) });
      await audit(me.id, "Partner choice changed", `${id} · ${disc ? "discount to the client" : "share to the partner"}`);
      return res.status(200).json({ ok: true, disc });
    }
    if (act === "user.add" || act === "user.remove") {
      if (!admin) return res.status(403).json({ error: "Only your company's administrator can change users." });
      if (act === "user.add") {
        if (!active) return res.status(409).json({ error: "Users can be added once your agreement and Archē's yearly company check are up to date." });
        const email = clean(b.email, 160).toLowerCase(), name = clean(b.name, 120);
        if (!EMAIL_RX.test(email) || !name) return res.status(400).json({ error: "Write the person's name and work email." });
        const inv = await sendInvite({ email, name, company: p.data.company, pid, strict: true });
        const ins = await sb("/rest/v1/partner_users", { method: "POST", headers: { prefer: "return=minimal" }, body: JSON.stringify({ user_id: inv.uid, partner_id: pid, data: { name, email, admin: false, active: true, addedAt: now, addedBy: me.id } }) });
        if (!ins.ok && ins.status !== 409) return res.status(500).json({ error: "Could not add the user." });
        await audit(me.id, "Partner user added by the partner", `${pid} · email ${inv.sent}`);
        return res.status(200).json({ ok: true, sent: inv.sent });
      }
      if (!isUuid(b.user_id) || b.user_id === me.id) return res.status(400).json({ error: "You cannot remove yourself here." });
      const [u] = await rows(`/rest/v1/partner_users?select=data&user_id=eq.${b.user_id}&partner_id=eq.${enc(pid)}`); if (!u) return res.status(404).json({ error: "No such user." });
      await sb(`/rest/v1/partner_users?user_id=eq.${b.user_id}`, { method: "PATCH", headers: { prefer: "return=minimal" }, body: JSON.stringify({ data: { ...u.data, active: false, removedAt: now } }) });
      await audit(me.id, "Partner user removed by the partner", pid);
      return res.status(200).json({ ok: true });
    }
    return res.status(400).json({ error: "Unknown request." });
  } catch (e) { return res.status(400).json({ error: String(e.message || e).slice(0, 200) }); }
}
