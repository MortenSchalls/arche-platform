// Empty-leg alerts: rules (Morten, 7 Dec 2026: "YES to all"; website sign-up of 27 Oct 2026, SQL 0019). A visitor leaves
// a work or private email and the routes they fly, with their consent; Archē emails them only legs that fit, each email
// with an unsubscribe link. The broker who finds a leg types where it flies from and to; the portal shows who fits
// (never their email addresses), the broker checks the email and presses Send. Sign-ups are deleted 12 months after
// sign-up (the contacts sweep) or at once on unsubscribe. Pure functions, used by the server and the tests.
import { createHmac, timingSafeEqual } from "crypto";

export const RETENTION_DAYS = 365;
const clean = (s, n) => String(s ?? "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
export const norm = s => " " + String(s || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim() + " ";
// a place as the broker types it: one or more names or codes, split by "/" or ",": "Singapore / WSSL / SIN"
export const terms = s => String(s || "").split(/[\/,;]| or /i).map(t => norm(t).trim()).filter(t => t.length >= 3);
const has = (route, ts) => ts.some(t => route.includes(" " + t + " "));

// who fits a leg: both ends in the route they gave first, then one end
export function matches(signups, from, to) {
  const F = terms(from), T = terms(to);
  if (!F.length || !T.length) throw new Error("Type where the leg flies from and to: a city or airport code (for example Singapore / WSSL).");
  const out = [];
  for (const s of signups) {
    const r = norm(s.route), a = has(r, F), b = has(r, T);
    if (a || b) out.push({ id: s.id, route: s.route, at: s.at, lastSent: s.lastSent || null, fit: a && b ? "both" : "one" });
  }
  return out.sort((x, y) => (x.fit === y.fit ? String(y.at).localeCompare(String(x.at)) : x.fit === "both" ? -1 : 1));
}

// the leg the broker found: facts only, from the operator's listing; never a price promise or anything not confirmed
export function cleanLeg(x) {
  const l = { from: clean(x.from, 80), to: clean(x.to, 80), date: clean(x.date, 10), flex: clean(x.flex, 60), aircraft: clean(x.aircraft, 60), seats: Math.max(0, Math.min(19, Math.round(Number(x.seats) || 0))), note: clean(x.note, 300) };
  if (!l.from || !l.to) throw new Error("Where the leg flies from and to.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(l.date)) throw new Error("The date of the leg.");
  if (/\b\d{8,}\b/.test(l.note)) throw new Error("No long numbers in the note.");
  // price on request: never a price in the alert (no currency signs or codes)
  if (/[$€£¥฿]|\b(USD|SGD|EUR|GBP|THB|HKD|AUD|CHF|JPY|AED)\b|\bprice[sd]?\s*[:=]?\s*\d/i.test([l.note, l.flex, l.aircraft].join(" "))) throw new Error("No price in an alert: the client asks for it by replying.");
  return l;
}

// the unsubscribe link: a code only the server can make, tied to that one sign-up
export const unsubCode = (id, key) => createHmac("sha256", "unsub:" + key).update(String(id)).digest("hex").slice(0, 32);
export function unsubOk(id, code, key) {
  const want = Buffer.from(unsubCode(id, key)), got = Buffer.from(String(code || ""));
  return got.length === want.length && timingSafeEqual(want, got);
}

// the email: the facts of the leg, the conditions, how to reply, and the unsubscribe line
export function mailOf(l, { route, unsub, broker, replyTo, company }) {
  const day = new Date(l.date + "T00:00:00Z").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const facts = [`${l.from} to ${l.to}`, `${day}${l.flex ? ` (${l.flex})` : ""}`, l.aircraft ? `Aircraft: ${l.aircraft}` : "", l.seats ? `Up to ${l.seats} seats` : "", l.note].filter(Boolean);
  const cond = "An empty leg is an aircraft flying anyway, without passengers. The operator can change the time or cancel the flight if its main trip changes; we confirm every condition in writing before you book. The price is on request.";
  const why = `You asked us for empty-leg alerts on archeaviation.com for: ${route}.`;
  const text = ["Hello,", "", "An empty leg that may fit your travel:", "", ...facts.map(f => "  " + f), "", cond, "", `Reply to this email and ${broker || "your Archē advisor"} will come back to you within the hour.`, "", why,
    `Stop these alerts: ${unsub}`, "", "Kind regards,", broker || "", "Archē Executive", company || ""].filter((x, i, a) => !(x === "" && a[i - 1] === "")).join("\n");
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const html = `<div style="font:15px/1.6 Helvetica,Arial,sans-serif;color:#24262a;max-width:560px"><p>Hello,</p><p>An empty leg that may fit your travel:</p>
<table role="presentation" style="border-collapse:collapse;margin:8px 0 16px">${facts.map((f, i) => `<tr><td style="padding:4px 0;${i === 0 ? "font-size:18px;font-weight:600" : ""}">${esc(f)}</td></tr>`).join("")}</table>
<p style="font-size:14px;color:#3b3f45">${esc(cond)}</p><p>Reply to this email and ${esc(broker || "your Archē advisor")} will come back to you within the hour.</p>
<p style="font-size:13px;color:#5b6067;margin-top:24px">${esc(why)} <a href="${esc(unsub)}" style="color:#5b6067">Stop these alerts</a>: one press and you are off the list.</p>
<p>Kind regards,<br>${broker ? esc(broker) + "<br>" : ""}Archē Executive${company ? "<br><span style=\"font-size:12px;color:#5b6067\">" + esc(company) + "</span>" : ""}</p></div>`;
  return { subject: `Empty leg: ${l.from} to ${l.to}, ${day}`, text, html, replyTo };
}

// the sweep: sign-ups older than 12 months are deleted (the same limit as business contacts)
export const stale = (at, now = Date.now()) => now - (Date.parse(at || 0) || 0) >= RETENTION_DAYS * 864e5;
