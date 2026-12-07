// The weekly broker briefing: rules (CLAUDE.md, Writing, Weekly broker briefing; Morten, 4 and 7 Dec 2026).
// A friendly, positive issue each week in the portal: it opens with a real, correctly attributed quote the Director picks
// from three offered (one sales, one inspirational, one aviation or service), then the week's changes from the change log
// (never internal items). Nothing is sent until the Director presses Send; then each person gets one short email with a
// link to read it in the portal, where "I have read this" is logged. Pure functions, used by the server and the tests.
export const KINDS = ["sales", "inspirational", "aviation"];
export const KIND_LABEL = { sales: "Sales", inspirational: "Inspirational", aviation: "Aviation and service" };
const clean = (s, n) => String(s ?? "").replace(/[\u0000-\u0008\u000b-\u001f<>]/g, " ").replace(/[ \t]+/g, " ").trim().slice(0, n);

// ISO week of a date (YYYY-MM-DD): "2026-W50"; the issue id is "BR-2026-W50"
export function isoWeek(day) {
  const d = new Date(day + "T00:00:00Z"), dow = (d.getUTCDay() + 6) % 7;   // Monday 0
  d.setUTCDate(d.getUTCDate() - dow + 3);                                   // Thursday of this week decides the year
  const y = d.getUTCFullYear(), jan4 = new Date(Date.UTC(y, 0, 4));
  const w = 1 + Math.round(((d - jan4) / 864e5 - 3 + ((jan4.getUTCDay() + 6) % 7)) / 7);
  return `${y}-W${String(w).padStart(2, "0")}`;
}
export const issueId = day => "BR-" + isoWeek(day);
export const isIssueId = s => /^BR-\d{4}-W\d{2}$/.test(s || "");

// three quotes not used in an issue already sent: one of each kind where the bank has one, else any unused
export function pickQuotes(bank, used) {
  const free = bank.filter(q => !used.has(q.id)), out = [];
  for (const k of KINDS) { const q = free.find(x => x.kind === k && !out.includes(x)); if (q) out.push(q); }
  for (const q of free) { if (out.length >= 3) break; if (!out.includes(q)) out.push(q); }
  return out.slice(0, 3);
}

// the first issue's own words (Briefing No. 1, docs/drafts/newsletter-2026-12-07.html, agreed with Morten 7 Dec 2026);
// later issues start from a short greeting the Director writes over
export const FIRST = {
  hello: "Hello everyone,\n\nWhat a week! Our website is live, our Singapore number is ringing, partners can now bring us clients, and the portal sits comfortably in your pocket. Here is everything new, in about five minutes. Thank you for all the questions and ideas that shaped it.",
  habits: "Paid before we fly. Every service is paid before it is provided, by bank transfer through a payment request from our banking partner. Costs expected during the trip go into the balance as the operator's written estimate and are settled afterwards.\n\nSearch Avinode wide. Leave its insurance and safety filters off (they only count what operators typed in), and note on the trip which operators you asked.\n\nPromise what we deliver. Phone in office hours, written replies within the hour. Please don't promise 24/7 phone cover.\n\n\"Cost ÷ 0.91\" is there on purpose. It shows clients exactly how every extra is charged, so there is nothing to argue about later. If asked, it is our Archē fee, the same as on the charter price.",
  soon: "Three checked options for every client to compare: best fit, best value, and an empty leg when one fits. We will tell you when it starts; until then, carry on as you do.",
  signoff: "Have a great week, and happy selling. Morten, Director",
  // one topic told in full (Morten, 7 Dec 2026: "should we not expand more on the whole partner deal, as the brokers
  // reaching out to the various prospects, they might be needed to offer this deal to them?")
  spot: { h: "Partners: a deal you can offer", text: "Many businesses on your prospect lists are exactly who our Partner Agreement is for: travel agents, concierges, family offices and hotels whose clients fly. When you speak to one, you can offer them the partnership.\n\nThey introduce a client and we do the rest: they never quote, sell flights or take payment. For each introduction that becomes a completed booking they earn 20% of the Archē fee, paid from Archē's own share and never from your commission, or they can give all of it to their client as a discount on the price. Each introduction has its own ID, and they follow it on their own partner page. Whichever they choose, your commission is worked out on the full 9% Archē fee.\n\nHow to offer it: tell the Director which business is interested. The Director checks the company, signs the agreement with them and opens their partner page. Never promise more than this, and never pay anyone for an introduction outside a signed Partner Agreement." },
  // the first issue's news, in the friendly words agreed for it (the change log lines of the same days, said shorter)
  items: [
    { date: "2026-12-07", h: "We are live.", text: "archeaviation.com is open, scores top marks in Google's own page check and is ready for search engines. If a request ever fails to send, the visitor is asked to email us, so no client gets lost.", on: true },
    { date: "2026-12-07", h: "Our own Singapore number.", text: "+65 6817 7923 for calls and WhatsApp, answered Monday to Friday, 09:00 to 18:00 Singapore time.", on: true },
    { date: "2026-12-07", h: "The portal fits your phone.", text: "No more zooming in: Menu opens every section on one screen, and forms show one field per row.", on: true },
    { date: "2026-12-07", h: "New enquiry in three easy screens:", text: "Client, Trip and Intake checklist. Next and Back keep everything you typed, on phone, tablet and computer alike.", on: true },
    { date: "2026-12-07", h: "A client deck to be proud of.", text: "For your meetings: the market, our published standard, and how we compare with 20 international brokers. Just add your name and the date.", on: true },
    { date: "2026-12-07", h: "Partners bring us clients.", text: "Travel agents, concierges, family offices and hotels can now sign our Partner Agreement and introduce their clients. Each introduction has its own ID, such as PTR-0007-0012: when a client gives you one, enter it on the Client screen of New enquiry. Your commission is always worked out on the full 9% Archē fee.", on: true },
    { date: "2026-12-07", h: "Empty-leg alerts, request first.", text: "People who ask on our website for empty-leg alerts now show as requests under Empty-leg alerts, with the routes they fly. Take one, search Avinode for it every day (empty legs change daily), and when a leg fits, the portal writes the email for you, with your name and an unsubscribe link. You never handle their email address.", on: true },
    { date: "2026-12-07", h: "This briefing lives in the portal.", text: "Every week you get a short email with a link; the briefing opens in the portal under Briefing, and \"I have read this\" at the end ticks it off.", on: true }],
};
// a new draft: the change log lines since the last issue sent (or the last 7 days for the first issue)
export function draftFor({ feed, bank, sent, today, number }) {
  const used = new Set(sent.flatMap(i => [(i.data || {}).quote && (i.data || {}).quote.id].filter(Boolean)));
  const last = sent.map(i => (i.data || {}).sentAt || "").sort().pop();
  const from = last ? last.slice(0, 10) : new Date(Date.parse(today + "T00:00:00Z") - 7 * 864e5).toISOString().slice(0, 10);
  // a line already offered in a sent issue never comes back (lines dated on the day of the last issue may be new or not)
  const seen = new Set(sent.flatMap(i => ((i.data || {}).items || []).map(t => t.text)));
  const items = number === 1 ? FIRST.items.map(i => ({ ...i })) : feed.filter(f => f.date >= from && f.date <= today && !seen.has(f.text)).map(f => ({ date: f.date, text: f.text, on: true }));
  const quotes = pickQuotes(bank, used);
  return {
    status: "draft", number, week: isoWeek(today), title: `Archē Briefing No. ${number}`,
    quotes, quote: null,
    hello: number === 1 ? FIRST.hello : "Hello everyone,\n\nHere is what is new this week. Thank you for the care you put into every trip.",
    items, spot: number === 1 ? { ...FIRST.spot } : { h: "", text: "" }, habits: number === 1 ? FIRST.habits : "", soon: number === 1 ? FIRST.soon : "", signoff: number === 1 ? FIRST.signoff : "Morten, Director",
    lowQuotes: bank.filter(q => !used.has(q.id)).length < 6,
  };
}

// what the Director may change in a draft; a quote must be one offered, or one the Director adds with its source
export function cleanEdit(cur, patch) {
  const x = { ...cur }, p = patch || {};
  for (const [k, n] of [["title", 80], ["hello", 1500], ["habits", 1500], ["soon", 1500], ["signoff", 80]]) if (k in p) x[k] = clean(p[k], n);
  if ("spotH" in p || "spotText" in p) x.spot = { h: clean(p.spotH ?? (cur.spot || {}).h, 120), text: clean(p.spotText ?? (cur.spot || {}).text, 3000) };
  if (Array.isArray(p.items)) x.items = (cur.items || []).map((it, i) => ({ ...it, on: p.items[i] === undefined ? it.on : !!p.items[i] }));
  if ("pick" in p) {
    const pk = p.pick;
    if (pk === null) x.quote = null;
    else if (typeof pk === "string") { const q = (x.quotes || []).find(q => q.id === pk); if (!q) throw new Error("Pick one of the three quotes offered."); x.quote = q; }
    else if (pk && typeof pk === "object") {   // the Director's own quote: the words as published, the person and the source
      const q = { id: "own-" + Date.now().toString(36), kind: KINDS.includes(pk.kind) ? pk.kind : "inspirational", text: clean(pk.text, 400), who: clean(pk.who, 120), source: clean(pk.source, 200), own: true };
      if (q.text.length < 10 || !q.who || q.source.length < 4) throw new Error("A quote needs its words, the person and where it was published.");
      x.quote = q;
    }
  }
  return x;
}

// ready to send: a quote picked, at least one item or a message, people to send to
export function sendRefusal(x, to) {
  if (x.status !== "draft") return "This issue has been sent already.";
  if (!x.quote) return "Pick the quote that opens this issue first.";
  if (!(x.items || []).some(i => i.on) && !x.habits && !x.soon && !((x.spot || {}).text)) return "Tick at least one change, or write a line, before sending.";
  if (!to.length) return "Tick at least one person to send it to.";
  return "";
}

// who it can go to: active brokers and members (not the Director), and people joining who are close to finishing
// (academy at least half passed, or completed, or an agreement in progress) are ticked; others joining are listed to tick
export function recipients({ profiles, joiners, users, director }) {
  const email = id => ((users.find(u => u.id === id) || {}).email || "").toLowerCase();
  const nameOf = id => { const u = users.find(u => u.id === id) || {}; return ((u.user_metadata || {}).name || (u.user_metadata || {}).full_name || "").trim(); };
  const out = [];
  for (const p of profiles) {
    if (p.id === director || p.active === false || !["broker", "consultant", "ops"].includes(p.role)) continue;
    out.push({ id: p.id, name: p.contract_name || nameOf(p.id) || email(p.id), email: email(p.id), kind: "member", on: true });
  }
  for (const j of joiners) {
    if (out.some(o => o.id === j.id)) continue;
    const half = j.of ? j.passed / j.of >= 0.5 : false;
    out.push({ id: j.id, name: j.name || nameOf(j.id) || email(j.id), email: email(j.id), kind: "joining", progress: j.of ? `${j.passed} of ${j.of} academy steps` : "academy not started", on: !!(half || j.completed || j.agreement) });
  }
  return out.filter(r => /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(r.email));
}

// the email: one short line and a link; the issue itself is read in the portal (read log)
export function mailOf(x, { name, link }) {
  const first = (name || "").split(/\s+/)[0] || "";
  const text = [`Hello ${first || "there"},`, "", `${x.title} is ready for you in the portal, opening with a few words from ${x.quote ? x.quote.who.split(",")[0] : "someone worth reading"}.`, "", link, "",
    "Open it, read it in a couple of minutes, and press \"I have read this\" at the end.", "", "Have a good week,", "Archē Executive"].join("\n");
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const html = `<div style="font:15px/1.6 Helvetica,Arial,sans-serif;color:#24262a;max-width:560px"><p>Hello ${esc(first || "there")},</p><p><b>${esc(x.title)}</b> is ready for you in the portal, opening with a few words from ${esc(x.quote ? x.quote.who.split(",")[0] : "someone worth reading")}.</p>
<p style="margin:24px 0"><a href="${esc(link)}" style="background:#34373d;color:#f3f5f8;padding:12px 22px;text-decoration:none;letter-spacing:.08em;font-size:13px">READ THE BRIEFING</a></p>
<p style="font-size:13px;color:#5b6067">Read it in a couple of minutes and press "I have read this" at the end.</p><p>Have a good week,<br>Archē Executive</p></div>`;
  return { subject: `${x.title}: your week at Archē`, text, html };
}

// the issue as a reader sees it: only what was ticked
export function readerView(i) {
  const x = i.data || {};
  return { id: i.id, title: x.title, number: x.number, sentAt: x.sentAt, quote: x.quote, hello: x.hello, items: (x.items || []).filter(t => t.on).map(t => ({ date: t.date, h: t.h || "", text: t.text })), spot: x.spot && x.spot.text ? x.spot : null, habits: x.habits, soon: x.soon, signoff: x.signoff };
}
