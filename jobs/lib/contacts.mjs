// Named BUSINESS contacts on prospects (rule approved by Morten, 20 Oct 2026; see CLAUDE.md).
// A contact is a professional in a business role at an organisation: name, role, WORK email/phone, and where it came from.
// Never private individuals as such, never personal email or phone, never guessed, never from bought lists or LinkedIn.
// Opt-outs are kept only as one-way codes (SHA-256) of the email and of name + organisation.
import { createHash } from "crypto";

export const RETENTION_DAYS = 365;
const WEBMAIL = /@(gmail|googlemail|yahoo|ymail|hotmail|outlook|live|msn|icloud|me|mac|aol|proton|protonmail|gmx|mail|yandex|qq|163|126|naver|hanmail)\./i;
const normName = s => String(s || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const normOrg = s => normName(s).replace(/\b(ltd|limited|pte|llc|inc|co|company|group|the)\b/g, "").replace(/\s+/g, " ").trim();
const host = u => { try { return new URL(u).hostname.replace(/^www\./, "").toLowerCase(); } catch { return ""; } };
const normUrl = u => { try { const x = new URL(u); return (x.hostname.replace(/^www\./, "") + x.pathname.replace(/\/$/, "")).toLowerCase(); } catch { return ""; } };
const clean = (v, n = 200) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);

export const sha = s => createHash("sha256").update(s).digest("hex");
export function hashes(c, org) {
  const out = [];
  if (c.email) out.push(sha("e:" + String(c.email).toLowerCase().trim()));
  if (c.name) out.push(sha("n:" + normName(c.name) + "|" + normOrg(org)));
  return out;
}
export const optedOut = (c, org, set) => hashes(c, org).some(h => set.has(h));

// contacts found by research: only from the organisation's own website (a page seen in this run), work email on its domain
export function vetContacts(list, seen, website, org, optSet = new Set()) {
  const site = host(website); if (!site) return [];
  return (Array.isArray(list) ? list : []).map(c => ({ name: clean(c && c.name, 80), role: clean(c && c.role, 80), email: clean(c && c.email, 120).toLowerCase(),
      phone: clean(c && c.phone, 40), source: clean(c && c.url, 400) }))
    .filter(c => c.name && c.role && c.source && seen.has(normUrl(c.source)) && host(c.source).endsWith(site))
    .filter(c => !c.email || (/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(c.email) && !WEBMAIL.test(c.email) && c.email.split("@")[1].endsWith(site)))
    .filter(c => !/^(mr|mrs|ms|dr)\.?$/i.test(c.name))
    .filter(c => !optedOut(c, org, optSet))
    .slice(0, 3)
    .map(c => ({ ...c, sourceType: "Organisation's own website", added: new Date().toISOString(), addedBy: "research" }));
}

// keep a contact while it is younger than the retention period or was contacted within it
export function keep(c, lastActivity, now = Date.now()) {
  const t = Math.max(Date.parse(c.added || 0) || 0, Date.parse(c.lastContact || 0) || 0, Date.parse(lastActivity || 0) || 0);
  return now - t < RETENTION_DAYS * 864e5;
}
const lastLog = r => (r.log || []).reduce((m, x) => (x.t > m ? x.t : m), "");

// every few hours: apply opt-outs and the 12-month limit to every list, and copy brokers' contacts to the shared prospect
export async function sweep(db, log = () => {}, now = Date.now()) {
  const opt = new Set((await db.all("optouts")).map(r => r.id));
  const tidy = (contacts, org, last) => {
    const kept = (contacts || []).filter(c => !optedOut(c, org, opt) && keep(c, last, now));
    return { kept, removed: (contacts || []).length - kept.length };
  };
  let removed = 0, merged = 0;
  const leadRows = await db.all("leads");
  const byPid = {};
  for (const r of leadRows) {
    const d = r.data || {}; if (!(d.contacts || []).length) continue;
    const t = tidy(d.contacts, d.org, lastLog(d));
    if (t.removed) { await db.set(`leads/${r.owner_id}/items/${r.id}`, { ...d, contacts: t.kept }); removed += t.removed; }
    (byPid[r.id] = byPid[r.id] || []).push(...t.kept);
  }
  for (const r of await db.all("prospects")) {
    const d = r.data || {}; const t = tidy(d.contacts, d.org, lastLog(d));
    const have = new Set(t.kept.map(c => (c.email || c.name).toLowerCase()));
    const extra = (byPid[r.id] || []).filter(c => !have.has((c.email || c.name).toLowerCase()) && have.add((c.email || c.name).toLowerCase()));
    if (t.removed || extra.length) { await db.set("prospects/" + r.id, { ...d, contacts: [...t.kept, ...extra] }); removed += t.removed; merged += extra.length; }
  }
  for (const r of await db.all("owner_prospects")) {
    if (r.id === "_status") continue;
    const d = r.data || {}; if (!(d.contacts || []).length) continue;
    const ir = d.ir || {}, last = [lastLog(d), lastLog(ir)].sort().pop();   // Navoryx investor relations activity counts too
    const t = tidy(d.contacts, d.org, last);
    if (t.removed) {
      // a removed person's investor-relations entries go with them (access, requests); the record's history stays anonymous
      const gone = new Set((d.contacts || []).filter(c => !t.kept.includes(c)).map(c => String(c.email || "").toLowerCase()).filter(Boolean));
      const nir = d.ir ? { ...ir, access: Object.fromEntries(Object.entries(ir.access || {}).filter(([k]) => !gone.has(k))), requests: (ir.requests || []).filter(q => !gone.has(String(q.email || "").toLowerCase())) } : undefined;
      await db.set("owner/" + r.id, { ...d, contacts: t.kept, ...(nir ? { ir: nir } : {}) }); removed += t.removed;
    }
  }
  // partner introductions (Morten, 7 Dec 2026; Partner Agreement 8.3): an opt-out removes the client's details at once; an
  // introduction that never became a booking is closed after 12 months and its client details removed. The enquiry copy
  // the brokers received goes the same way. A booked introduction keeps only what the trip itself holds.
  try {
    const enq = await db.all("website_enquiries").catch(() => []);
    for (const r of await db.all("partner_intros")) {
      const d = r.data || {}, c = d.client || {}; if (!c.name && !c.email) continue;
      const out = optedOut(c, c.company || "", opt), stale = !d.trip && !d.payable && now - (Date.parse(d.at || r.created_at || 0) || now) >= RETENTION_DAYS * 864e5;
      if (!out && !stale) continue;
      const at = new Date(now).toISOString(), nd = { ...d, client: { name: "", company: "", role: "", email: "", phone: "", removed: at, why: out ? "opt-out" : "12 months without a booking" }, need: "" };
      if (!d.trip && !d.closed) nd.closed = { reason: out ? "Client opted out" : "No booking", at, by: "clean-up" };
      ck(await db.sb.from("partner_intros").upsert({ id: r.id, partner_id: r.partner_id, data: nd, updated_at: at }, { onConflict: "id" }));
      for (const e of enq.filter(e => (e.data || {}).type === "partner" && (e.data || {}).introId === r.id && ((e.data || {}).email || (e.data || {}).name)))
        ck(await db.sb.from("website_enquiries").upsert({ id: e.id, data: { type: "partner", introId: r.id, partner: (e.data || {}).partner || "", handled: true, removed: at, at: (e.data || {}).at || at } }, { onConflict: "id" }));
      removed++;
    }
  } catch (e) { if (!/does not exist|schema cache|PGRST205|Could not find the table/i.test(e.message || "")) throw e; }   // before SQL 0030
  // empty-leg alert sign-ups from the website (Morten, 7 Dec 2026): deleted 12 months after sign-up, the same limit as
  // business contacts; an unsubscribe deletes them at once (the alert email's link), and an opt-out made anywhere else
  // after the sign-up deletes them here
  const optAt = new Map((await db.all("optouts")).map(o => [o.id, (o.data || {}).at || o.created_at || ""]));
  // the quote form's tick for alerts and news counts the same way: after 12 months, or an opt-out, the alerts stop (the
  // trip request itself stays, as a request)
  for (const e of (await db.all("website_enquiries").catch(() => [])).filter(e => (e.data || {}).type === "alert" || ((e.data || {}).type === "quote" && (e.data || {}).news === true))) {
    const t = Date.parse(e.at || (e.data || {}).at || ""), h = (e.data || {}).email ? sha("e:" + String(e.data.email).toLowerCase().trim()) : "";
    const out = h && optAt.has(h) && (!optAt.get(h) || !t || optAt.get(h) > new Date(t).toISOString());
    if (!out && (!t || now - t < RETENTION_DAYS * 864e5)) continue;
    if (e.data.type === "quote") ck(await db.sb.from("website_enquiries").upsert({ id: e.id, data: { ...e.data, news: false, newsOff: new Date(now).toISOString() } }, { onConflict: "id" }));
    else ck(await db.sb.from("website_enquiries").delete().eq("id", e.id));
    removed++;
  }
  // clients who agreed to be kept for future trip offers (Morten, 7 Dec 2026): the consent ends 12 months after the last
  // contact on the trip, or at once when their address or name has opted out after they agreed; the trip itself stays
  for (const r of await db.all("trips").catch(() => [])) {
    const d = r.data || {}, c = d.client || {}, k = c.keep; if (!k) continue;
    const last = [d.updated, d.contactedAt, k.at].filter(Boolean).sort().pop() || "", t = Date.parse(last);
    const hs = hashes({ email: c.email, name: c.name }, c.company || ""), out = hs.some(h => optAt.has(h) && (!optAt.get(h) || String(optAt.get(h)) > String(k.at)));
    if (!out && t && now - t < RETENTION_DAYS * 864e5) continue;
    const nd = { ...d, client: { ...c, keepOff: { at: new Date(now).toISOString(), by: "clean-up", why: out ? "opted out" : "12 months after the last contact" } } }; delete nd.client.keep;
    ck(await db.sb.from("trips").upsert({ owner_id: r.owner_id, id: r.id, data: nd, updated_at: new Date(now).toISOString() }, { onConflict: "owner_id,id" })); removed++;
  }
  return { removed, merged };
}
const ck = r => { if (r && r.error) throw new Error(r.error.message); return r; };
