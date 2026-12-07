// Partners (Morten, 7 Dec 2026; CLAUDE.md "Partners"; Partner Agreement draft 0.3): the rules as plain functions, so the
// server (handler.mjs) and the tests share one copy. No network here.
//  - one introduction = one enquiry = its own Introduction ID (PTR-0007-0012); only the booking from it counts
//  - the share is 20% of the Archē fee in the price on the charter confirmation; costs added during or after the trip
//    are never shared; nothing on a cancelled booking
//  - or, all or nothing, the partner gives the 20% to the client as a discount, deducted from the price worked out at 9%;
//    the choice can change until the first quote (an operator price on the linked trip), not after
//  - payable on a Completed Booking (flown, client paid and cleared, operator paid); invoices of at least USD 500
export const RATE = 0.2, MIN_INVOICE = 500;
export const STATUSES = ["Registered", "Quoted", "Confirmed", "Payable", "Paid", "Discount given", "Closed"];
const num = v => { const n = parseFloat(v); return isFinite(n) ? n : 0; };
const r2 = n => Math.round(n * 100) / 100;

export const isPartnerId = s => /^PTR-\d{4}$/.test(String(s || ""));
export const isIntroId = s => /^PTR-\d{4}-\d{4}$/.test(String(s || "").trim().toUpperCase());
export const normIntroId = s => String(s || "").trim().toUpperCase().replace(/\s+/g, "");
export const nextPartnerId = ids => "PTR-" + String(Math.max(0, ...ids.filter(isPartnerId).map(x => +x.slice(4))) + 1).padStart(4, "0");
export const nextIntroId = (pid, ids) => pid + "-" + String(Math.max(0, ...ids.filter(x => String(x).startsWith(pid + "-")).map(x => +String(x).slice(9))) + 1).padStart(4, "0");

// what a partner sends: name, role, work contact, the need, the client's consent (Schedule 3); never documents or numbers
const EMAIL_RX = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i;
const clean = (s, n) => String(s ?? "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
export function cleanIntro(x) {
  x = x || {};
  const c = { name: clean(x.name, 120), company: clean(x.company, 120), role: clean(x.role, 80), email: clean(x.email, 160).toLowerCase(), phone: clean(x.phone, 30) };
  const need = clean(x.need, 600);
  if (!c.name) throw new Error("Write the client's name.");
  if (!EMAIL_RX.test(c.email)) throw new Error("Write the client's work email address.");
  if (c.phone && !/^\+?[0-9 ()-]{6,30}$/.test(c.phone)) throw new Error("Phone: digits, spaces and + only, with the country code.");
  // no passport, card or account numbers in the free text (Schedule 3)
  if (/\d{8,}/.test(need.replace(/[\s.\/-]/g, ""))) throw new Error("Leave out passport, card and account numbers. Archē asks the client for what it needs.");
  if (x.consent !== true) throw new Error("Tick that the client agreed to be contacted by Archē and to the status being shared with you.");
  return { client: c, need, consent: true, disc: x.disc === true, actsFor: x.actsFor === true, disclosed: x.actsFor === true ? x.disclosed === true : null };
}
export function introRefusal(i) {
  if (i.actsFor && !i.disc && !i.disclosed) return "You act for this client: tell them in writing that you receive a share of Archē's fee, then tick it (clause 6.3), or give the 20% to the client as a discount.";
  return "";
}

// the Archē fee in the price on the charter confirmation (status record of the linked trip). The price recorded is what
// the client pays, after any partner discount, so the discount is added back: the fee is always worked out at 9%.
// Only the charter price counts: fixed-price requests, costs expected during the trip and costs added during or after it
// are never shared (Morten, 7 Dec 2026: "Extras added after is only Arché and brokers"). A refund beyond the estimate for
// costs during the trip is a refunded part of the price: its share of the fee comes off.
// The fee is always the fee at 9% of the charter price, whatever fee the Director set on the booking (Morten, 7 Dec 2026:
// "Of course of the 9%").
export const FEE_RATE = 0.09;
export function feeOf(st) {
  st = st || {};
  const price9 = num(st.price) + num(st.introDisc); if (!num(st.price)) return 0;
  const cost = num(st.opPrice) + num(st.direct), fee = cost > 0 ? Math.ceil(cost / (1 - FEE_RATE)) - cost : 0;
  const refunded = (st.refunds || []).reduce((a, x) => a + Math.max(0, num(x.amount)), 0) - num((st.estSettled || {}).refundDue);
  return r2(Math.max(0, refunded > 0.5 ? fee * (1 - Math.min(1, refunded / price9)) : fee));
}
export const shareOf = fee => r2(Math.max(0, fee) * RATE);
// the discount deducted on the confirmation: 20% of the fee in the price worked out at 9% (whole dollars, rounded down,
// so the client never pays a cent more than the price less the discount and the fee never drops below 80%)
export const discountOf = (price9, cost) => Math.max(0, Math.floor((num(price9) - num(cost)) * RATE));

export const isComplete = s => !!(s && s.state === "flown" && s.clientPaid && s.operatorPaid && s.flownDate);
export const completeDate = s => [s.flownDate, s.clientPaidDate, s.operatorPaidDate].map(x => String(x || "").slice(0, 10)).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x)).sort().pop() || "";
const firstDep = d => (((d || {}).trip || {}).legs || []).map(l => l.date).filter(x => /^\d{4}-\d{2}-\d{2}/.test(x || "")).sort()[0] || "";

// one introduction's status for the partner page, from the introduction and its linked trip (desk data d, status st)
export function statusOf(intro, d, st) {
  const i = (intro || {}).data || intro || {};
  if (i.closed) return { status: "Closed", why: i.closed.reason || "" };
  const disc = i.disc === true;
  if (i.paid) return { status: "Paid" };
  if (!d && !st) return { status: "Registered" };
  const stage = (st && st.state) || (d && d.stage) || "enquiry";
  if (stage === "cancelled") return { status: "Closed", why: "Booking cancelled" };
  if (isComplete(st)) return { status: disc ? "Discount given" : "Payable" };
  if (["issued", "clientPaid", "flown"].includes(stage) || (st && st.issuedAt)) return { status: "Confirmed" };
  if (["review", "returned", "submitted", "quoted"].includes(stage) || num(((d || {}).quote || {}).opPrice) > 0) return { status: "Quoted" };
  return { status: "Registered" };
}
// the choice (share or discount) may change until the first quote: no operator price on the linked trip yet
export const choiceOpen = (d, st) => !(num(((d || {}).quote || {}).opPrice) > 0) && !((st || {}).state && st.state !== "enquiry") && !(st || {}).issuedAt;

// the partner's view of one introduction: never routes, passengers, documents or payment details (clause 8.4)
export function viewOf(intro, d, st) {
  const i = intro.data || {}, s = statusOf(intro, d, st), confirmed = ["Confirmed", "Payable", "Paid", "Discount given"].includes(s.status);
  const fee = confirmed ? feeOf(st) : 0, amount = confirmed ? (i.disc ? num((st || {}).introDisc) || shareOf(fee) : i.payable ? num(i.payable.amount) : shareOf(fee)) : 0;
  return { id: intro.id, at: i.at || intro.created_at || "", client: (i.client || {}).company ? `${i.client.name} (${i.client.company})` : (i.client || {}).name || "",
    status: s.status, why: s.why || "", month: confirmed ? firstDep(d).slice(0, 7) : "", fee, share: i.disc ? 0 : amount, toClient: i.disc ? amount : 0,
    disc: i.disc === true, canChoose: !i.closed && choiceOpen(d, st), paidRef: i.paid ? i.paid.paymentId : "" };
}

// what the partner may invoice now: Payable shares not yet paid, at least USD 500 together (smaller amounts carry forward)
export function payableNow(views, ended) {
  const due = views.filter(v => v.status === "Payable" && v.share > 0), total = r2(due.reduce((a, v) => a + v.share, 0));
  return { ids: due.map(v => v.id), total, canInvoice: total > 0 && (total >= MIN_INVOICE || !!ended) };
}

// a partner is active only once the agreement is signed and the company check (KYB) is done, and that check is under 12 months old
export function partnerActive(p, today) {
  const d = (p || {}).data || p || {};
  if (d.status !== "active" || !/^\d{4}-\d{2}-\d{2}$/.test(d.signedAt || "") || !/^\d{4}-\d{2}-\d{2}$/.test(d.kybAt || "")) return false;
  const due = new Date(d.kybAt + "T00:00:00Z"); due.setUTCMonth(due.getUTCMonth() + 12);
  return (today || new Date().toISOString().slice(0, 10)) <= due.toISOString().slice(0, 10);
}
