// Partners (Morten, 7 Dec 2026; CLAUDE.md "Partners"): the rules and the server, against an in-memory database. Example data only.
import * as P from "../api/_partner/core.mjs";
const ok = (k, v) => { console.log((v ? "PASS " : "FAIL ") + k); if (!v) process.exitCode = 1; };
const throws = f => { try { f(); return false; } catch (e) { return true; } };

// ---------- rules ----------
ok("IDs: next partner and next introduction", P.nextPartnerId(["PTR-0001", "PTR-0007"]) === "PTR-0008" && P.nextIntroId("PTR-0007", ["PTR-0007-0011", "PTR-0008-0040"]) === "PTR-0007-0012");
ok("an Introduction ID is read in any case and with spaces", P.isIntroId(" ptr-0007-0012 ") && P.normIntroId(" ptr-0007-0012") === "PTR-0007-0012" && !P.isIntroId("PTR-7-12"));
const good = { name: "Example Client", company: "Example Co", role: "CFO", email: "client@example.com", phone: "+65 6000 0000", need: "Singapore to Tokyo, 6 people, mid January", consent: true };
ok("a registration keeps only the listed fields", JSON.stringify(Object.keys(P.cleanIntro({ ...good, passport: "X" }).client)) === JSON.stringify(["name", "company", "role", "email", "phone"]));
ok("no consent, no registration", throws(() => P.cleanIntro({ ...good, consent: false })));
ok("long numbers (passport, card, account) are refused in the text", throws(() => P.cleanIntro({ ...good, need: "passport 123456789" })));
ok("no markup kept", !/[<>]/.test(P.cleanIntro({ ...good, name: "<b>Ex</b>" }).client.name));
ok("a partner acting for the client must disclose the share, unless it gives it as a discount",
  !!P.introRefusal(P.cleanIntro({ ...good, actsFor: true })) && !P.introRefusal(P.cleanIntro({ ...good, actsFor: true, disclosed: true })) && !P.introRefusal(P.cleanIntro({ ...good, actsFor: true, disc: true })));
// USD 45,000 example: operator + direct 40,950 -> fee 4,050 -> share 810
const st = { state: "flown", price: 45000, opPrice: 40000, direct: 950, clientPaid: true, operatorPaid: true, flownDate: "2027-01-15", clientPaidDate: "2027-01-08", operatorPaidDate: "2027-01-09", extraCosts: [{ cost: 1000, client: 1099 }] };
ok("fee = the fee in the confirmation price (4,050); extras after the trip are not in it", P.feeOf(st) === 4050 && P.shareOf(P.feeOf(st)) === 810);
ok("fixed-price requests and the estimate for costs during the trip are not shared", P.feeOf({ ...st, xsClient: 1099, xsCost: 1000 }) === 4050);
ok("a refund of part of the price takes its part of the fee off (no share on a refunded part)", P.feeOf({ ...st, refunds: [{ amount: 4500 }] }) === 3645 && P.feeOf({ ...st, refunds: [{ amount: 800 }], estSettled: { refundDue: 800 } }) === 4050);
ok("with a discount the price recorded is lower, the fee is still worked out at 9%", P.feeOf({ ...st, price: 44190, introDisc: 810 }) === 4050);
ok("when the Director sets another fee on the booking, the partner's 20% is still of the fee at 9%", P.feeOf({ ...st, price: 43564 }) === 4050 && P.feeOf({ ...st, price: 48000 }) === 4050);
ok("the discount is 20% of the fee at 9%, whole dollars down", P.discountOf(45000, 40950) === 810 && P.discountOf(45001, 40950) === 810);
const I = (data) => ({ id: "PTR-0007-0012", data: { client: good, ...data } });
ok("status: Registered without a trip", P.statusOf(I({}), null, null).status === "Registered");
ok("status: Quoted once there is an operator price", P.statusOf(I({}), { quote: { opPrice: 40000 } }, null).status === "Quoted");
ok("status: Confirmed once issued", P.statusOf(I({}), {}, { state: "issued", issuedAt: "x", price: 45000 }).status === "Confirmed");
ok("status: Payable on a Completed Booking only", P.statusOf(I({}), {}, st).status === "Payable" && P.statusOf(I({}), {}, { ...st, operatorPaid: false }).status === "Confirmed");
ok("status: Discount given instead of Payable", P.statusOf(I({ disc: true }), {}, st).status === "Discount given");
ok("status: Closed when cancelled or closed by Archē", P.statusOf(I({}), {}, { state: "cancelled" }).status === "Closed" && P.statusOf(I({ closed: { reason: "No booking" } }), null, null).why === "No booking");
ok("status: Paid", P.statusOf(I({ paid: { paymentId: "PAY-1" } }), {}, st).status === "Paid");
ok("the choice is open until the first quote, then fixed", P.choiceOpen({}, null) && !P.choiceOpen({ quote: { opPrice: 1 } }, null) && !P.choiceOpen({}, { state: "review" }));
const v = P.viewOf(I({}), { trip: { legs: [{ from: "WSSL", to: "RJTT", date: "2027-01-15" }] } }, st);
ok("the partner's view: month only, no route, no passengers", v.month === "2027-01" && !JSON.stringify(v).includes("WSSL") && v.share === 810);
ok("the discount view shows the amount passed to the client and no share", (x => x.share === 0 && x.toClient === 810)(P.viewOf(I({ disc: true }), {}, st)));
ok("invoices of at least USD 500; smaller amounts carry forward; any amount when the agreement has ended",
  !P.payableNow([{ status: "Payable", share: 300, id: "a" }]).canInvoice && P.payableNow([{ status: "Payable", share: 300, id: "a" }, { status: "Payable", share: 250, id: "b" }]).canInvoice && P.payableNow([{ status: "Payable", share: 300, id: "a" }], true).canInvoice);
ok("active only with agreement and a company check under 12 months", P.partnerActive({ status: "active", signedAt: "2026-12-01", kybAt: "2026-12-01" }, "2027-11-30") && !P.partnerActive({ status: "active", signedAt: "2026-12-01", kybAt: "2025-11-30" }, "2026-12-07") && !P.partnerActive({ status: "draft", signedAt: "2026-12-01", kybAt: "2026-12-01" }, "2026-12-07"));

// ---------- the server, against an in-memory database ----------
process.env.SUPABASE_URL = "https://db.example"; process.env.SUPABASE_SECRET_KEY = "k";
const U = { dir: "00000000-0000-0000-0000-00000000000d", brk: "00000000-0000-0000-0000-00000000000b", pa: "00000000-0000-0000-0000-0000000000a1", pb: "00000000-0000-0000-0000-0000000000b1", stranger: "00000000-0000-0000-0000-0000000000ff" };
const DB = {
  profiles: [{ id: U.dir, role: "owner", data: {} }, { id: U.brk, role: "broker", data: {} }],
  partners: [{ id: "PTR-0001", data: { company: "Partner A", status: "active", signedAt: "2026-12-01", kybAt: "2026-12-01" } }, { id: "PTR-0002", data: { company: "Partner B", status: "active", signedAt: "2026-12-01", kybAt: "2026-12-01" } }],
  partner_users: [{ user_id: U.pa, partner_id: "PTR-0001", data: { name: "A User", admin: true } }, { user_id: U.pb, partner_id: "PTR-0002", data: { name: "B User" } }],
  partner_intros: [], partner_payments: [], website_enquiries: [], audit_log: [],
  trips: [{ owner_id: U.brk, id: "t1", data: { stage: "enquiry", trip: { legs: [{ from: "WSSL", to: "RJTT", date: "2027-01-15" }] } } }, { owner_id: U.brk, id: "t2", data: { stage: "enquiry" } }],
  trip_status: [],
};
const parse = (url) => { const u = new URL(url); const table = u.pathname.split("/").pop(); const f = []; for (const [k, v] of u.searchParams) { if (["select", "order", "limit", "on_conflict"].includes(k)) continue; f.push([k, v]); } return { table, f, u }; };
const pick = (row, k) => k.split(/->>?/).reduce((o, x) => (o == null ? o : o[x]), row);
const match = (row, f) => f.every(([k, v]) => { const val = String(pick(row, k) ?? ""); if (v.startsWith("eq.")) return val === decodeURIComponent(v.slice(3)); if (v.startsWith("neq.")) return val !== decodeURIComponent(v.slice(4)); if (v.startsWith("in.(")) return v.slice(4, -1).split(",").map(decodeURIComponent).includes(val); return true; });
global.fetch = async (url, opt = {}) => {
  const res = (status, body) => ({ ok: status < 300, status, json: async () => body });
  if (url.includes("/storage/v1/object/sanctions/index.json")) return res(200, { at: new Date().toISOString(), lists: ["UN", "OFAC"], names: { "example listed person": "OFAC" }, kinds: {} });
  if (url.endsWith("/auth/v1/user")) { const tok = (opt.headers.authorization || "").split(" ")[1]; return U[tok] ? res(200, { id: U[tok], email: tok + "@example.com" }) : res(401, {}); }
  const { table, f } = parse(url), m = (opt.method || "GET").toUpperCase();
  if (url.includes("/rpc/partner_pay")) { const a = JSON.parse(opt.body); const L = DB.partner_intros.filter(i => a.p_ids.includes(i.id));
    if (L.length !== a.p_ids.length || L.some(i => i.partner_id !== a.p_partner || !i.data.payable || i.data.paid || i.data.disc)) return res(400, { message: "Only payable introductions of this partner, not yet paid, can be paid." });
    const total = L.reduce((x, i) => x + i.data.payable.amount, 0); DB.partner_payments.push({ id: a.p_id, partner_id: a.p_partner, data: { ...a.p_data, amount: total, intros: a.p_ids } }); L.forEach(i => { i.data.paid = { paymentId: a.p_id }; }); return res(200, total); }
  const T = DB[table] || (DB[table] = []);
  if (m === "GET") return res(200, T.filter(r => match(r, f)).map(r => JSON.parse(JSON.stringify(r))));
  const body = JSON.parse(opt.body || "{}");
  if (m === "POST") { const key = table === "partner_users" ? "user_id" : "id"; const i = T.findIndex(r => body[key] && r[key] === body[key]); if (i >= 0 && !/merge-duplicates/.test((opt.headers || {}).prefer || "")) return res(409, {}); if (i >= 0) T[i] = { ...T[i], ...body }; else T.push(body); return res(201, null); }
  if (m === "PATCH") { T.filter(r => match(r, f)).forEach(r => Object.assign(r, body)); return res(204, null); }
  return res(400, {});
};
const { default: handler } = await import("../api/_partner/handler.mjs");
const call = async (who, body) => { let out; const res = { setHeader() {}, status(c) { return { json: j => (out = { c, j }) }; } }; await handler({ method: "POST", headers: { authorization: "Bearer " + who }, body }, res); return out; };

let r = await call("stranger", { act: "me" });
ok("a sign-in that is no partner gets nothing", r.c === 403);
r = await call("dir", { act: "me" });
ok("the Director on the partner page is sent back to the portal, with the example page offered", r.c === 403 && r.j.member === true && r.j.director === true);
r = await call("brk", { act: "me" });
ok("a broker on the partner page is sent back to the portal, without the Director's example link", r.c === 403 && r.j.member === true && r.j.director === false);
r = await call("pa", { act: "register", intro: good });
ok("a partner registers an introduction and gets its ID", r.c === 200 && r.j.id === "PTR-0001-0001");
ok("the brokers get the enquiry with the Introduction ID", DB.website_enquiries.some(e => e.data.type === "partner" && e.data.introId === "PTR-0001-0001"));
r = await call("pb", { act: "register", intro: { ...good, email: "other@example.com" } });
ok("each partner numbers its own introductions", r.j.id === "PTR-0002-0001");
r = await call("pb", { act: "me" });
ok("a partner sees only its own introductions", r.c === 200 && r.j.intros.length === 1 && r.j.intros[0].id === "PTR-0002-0001");
r = await call("pb", { act: "choose", id: "PTR-0001-0001", disc: true });
ok("a partner cannot touch another partner's introduction", r.c === 404);
r = await call("pa", { act: "link", id: "PTR-0001-0001", did: "t1" });
ok("a partner cannot link trips (portal members only)", r.c === 403);
r = await call("brk", { act: "link", id: "PTR-0001-0001", did: "t1" });
ok("the broker links the ID to their own trip", r.c === 200 && DB.partner_intros[0].data.trip.did === "t1");
r = await call("brk", { act: "link", id: "PTR-0001-0001", did: "t2" });
ok("the same ID cannot go on a second trip (only that one booking counts)", r.c === 409);
r = await call("pa", { act: "choose", id: "PTR-0001-0001", disc: true });
ok("before the first quote the partner can choose the discount (the partner record is the source; the broker's trip is never rewritten)", r.c === 200 && DB.partner_intros[0].data.disc === true && !DB.trips[0].data.intro);
r = await call("brk", { act: "check", id: "PTR-0001-0001", did: "t1" });
ok("the portal reads the choice for this very trip only", r.j.disc === true && r.j.mine === true && (await call("brk", { act: "check", id: "PTR-0001-0001", did: "t2" })).j.mine === false);
DB.trips[0].data.quote = { opPrice: 40000 };
r = await call("pa", { act: "choose", id: "PTR-0001-0001", disc: false });
ok("after the first quote the choice is fixed", r.c === 409);
r = await call("brk", { act: "dir.list" });
ok("only the Director sees all partners", r.c === 403);
DB.trip_status.push({ owner_id: U.brk, id: "t1", data: { ...st, price: 44190, introDisc: 810 } });
r = await call("pa", { act: "me" });
ok("with the discount: Discount given, USD 810 to the client, nothing to invoice", r.j.intros[0].status === "Discount given" && r.j.intros[0].toClient === 810 && r.j.invoice.total === 0);
ok("Books is not asked to post a share on a discount", !(DB.partner_intros[0].data.payable.amount > 0 && DB.partner_intros[0].data.disc !== true));
// a trip opened before the introduction, a confirmed trip, and a second introduction on one trip are refused
DB.trips.push({ owner_id: U.brk, id: "t0", data: { stage: "enquiry", created: "2026-01-01T00:00:00Z" } });
await call("pa", { act: "register", intro: { ...good, email: "early@example.com" } });
const early = DB.partner_intros[DB.partner_intros.length - 1].id;
ok("a trip opened before the introduction keeps the earlier enquiry", (await call("brk", { act: "link", id: early, did: "t0" })).c === 409);
DB.trips.push({ owner_id: U.brk, id: "t9", data: { stage: "quoted" } }); DB.trip_status.push({ owner_id: U.brk, id: "t9", data: { state: "issued", issuedAt: "2026-12-07" } });
ok("an ID cannot be added to a confirmed trip", (await call("brk", { act: "link", id: early, did: "t9" })).c === 409);
ok("a trip carries one introduction only", (await call("brk", { act: "link", id: early, did: "t1" })).c === 409);
ok("a broker cannot link an ID to another broker's trip", (await call("brk", { act: "link", id: early, did: "tx", bid: U.dir })).j.id === early && DB.partner_intros.find(i => i.id === early).data.trip.bid === U.brk);
// a second introduction kept as a share
const second = (await call("pa", { act: "register", intro: { ...good, email: "client2@example.com" } })).j.id;
await call("brk", { act: "link", id: second, did: "t2" });
DB.trip_status.push({ owner_id: U.brk, id: "t2", data: { ...st, price: 20000, opPrice: 18000, direct: 200 } });
r = await call("pa", { act: "me" });
const two = r.j.intros.find(x => x.id === second);
ok("a share: Payable with 20% of the fee (1,800 x 20% = 360)", two.status === "Payable" && two.share === 360 && DB.partner_intros.find(i => i.id === second).data.payable.amount === 360);
ok("under USD 500 it cannot be invoiced yet", r.j.invoice.total === 360 && r.j.invoice.canInvoice === false);
r = await call("dir", { act: "dir.pay", partner: "PTR-0001", ids: [second], invoice: "INV-1", date: "2026-12-07" });
ok("the Director cannot record a payment under USD 500 while the agreement runs", r.c === 409);
r = await call("dir", { act: "dir.savePartner", partner: { id: "PTR-0001", company: "Partner A", status: "ended", signedAt: "2026-12-01", kybAt: "2026-12-01" } });
r = await call("dir", { act: "dir.pay", partner: "PTR-0001", ids: [second], invoice: "INV-1", date: "2026-12-07" });
ok("after the agreement ends the smaller amount is paid", r.c === 200 && DB.partner_payments.length === 1 && DB.partner_payments[0].data.amount === 360);
r = await call("pa", { act: "me" });
ok("the partner sees it Paid", r.j.intros.find(x => x.id === second).status === "Paid");
r = await call("dir", { act: "dir.pay", partner: "PTR-0001", ids: [second], invoice: "INV-2", date: "2026-12-07" });
ok("the same share cannot be paid twice", r.c === 409);
await call("pb", { act: "register", intro: { ...good, email: "c3@example.com" } });
r = await call("dir", { act: "dir.close", id: "PTR-0002-0002", reason: "No booking" });
const closed = DB.partner_intros.find(i => i.id === "PTR-0002-0002").data;
ok("closing without a booking deletes the client's contact details", r.c === 200 && closed.client.email === "" && closed.closed.reason === "No booking");
r = await call("pb", { act: "user.add", email: "x@example.com", name: "X" });
ok("only the partner's administrator adds users", r.c === 403);
ok("nothing anywhere holds bank or passport fields", !/iban|swift|account number|passport no/i.test(JSON.stringify(DB)));

// ---------- the steps to a signed, Active partner (Morten, 11 Dec 2026: "test the flow and the steps to signed agreement") ----------
r = await call("dir", { act: "dir.savePartner", partner: { company: "Example Retreats Ltd", status: "active" } });
ok("a new partner cannot be saved as Active before the steps", r.c === 400 && /company check/.test(r.j.error) && /signed Partner Agreement/.test(r.j.error));
r = await call("dir", { act: "dir.savePartner", partner: { company: "Example Retreats Ltd", reg: "12345", country: "Italy", address: "1 Example Street", signatory: "Example Signer, Director", email: "partners@example.com", status: "draft" } });
const NP = r.j.id;
ok("saved as a draft with the next partner ID", r.c === 200 && NP === "PTR-0003");
r = await call("dir", { act: "dir.savePartner", partner: { id: NP, company: "Example Retreats Ltd", kybAt: "2026-12-11", kybRef: "MYREF", status: "draft" } });
ok("the check's date and reference can never be typed", r.c === 200 && !DB.partners.find(p => p.id === NP).data.kybRef);
await call("dir", { act: "dir.savePartner", partner: { id: NP, company: "Example Retreats Ltd", reg: "12345", country: "Italy", address: "1 Example Street", signatory: "Example Signer, Director", email: "partners@example.com", status: "draft" } });
r = await call("dir", { act: "dir.kyb", partner: NP, how: "Register extract of 11 Dec 2026" });
ok("the company check needs the owners of 25% or more first", r.c === 400 && /owners/.test(r.j.error));
r = await call("dir", { act: "dir.savePartner", partner: { id: NP, company: "Example Retreats Ltd", reg: "12345", country: "Italy", address: "1 Example Street", signatory: "Example Signer, Director", email: "partners@example.com", owners: "Example Owner\nExample Listed Person", controllers: "Example Signer", status: "draft" } });
r = await call("dir", { act: "dir.kyb", partner: NP, how: "passport AB1234567" });
ok("no passport or account numbers in how it was checked", r.c === 400);
r = await call("dir", { act: "dir.kyb", partner: NP, how: "Register extract of 11 Dec 2026" });
ok("a possible match is held, with the listed name, and nothing is recorded", r.c === 409 && /Example Listed Person/.test(r.j.error) && !DB.partners.find(p => p.id === NP).data.kybRef);
r = await call("dir", { act: "dir.kyb", partner: NP, how: "Register extract of 11 Dec 2026", release: "Different person: listed person born 1950, our owner born 1980" });
const kd = DB.partners.find(p => p.id === NP).data;
ok("released by the Director with a reason: the portal numbers the reference itself", r.c === 200 && /^KYB-\d{4}-[0-9A-Z]{4}$/.test(kd.kybRef) && kd.kyb.outcome === "possible match" && /born 1980/.test(kd.kyb.release) && kd.kyb.names.length === 4);
ok("the screening is logged by the server", DB.screen_log.some(x => x.trip_id === "partner:" + NP));
r = await call("pa", { act: "dir.kyb", partner: NP, how: "x" });
ok("only the Director runs the check", r.c === 403);
r = await call("dir", { act: "dir.savePartner", partner: { id: NP, company: "Example Retreats Ltd", reg: "12345", country: "Italy", address: "1 Example Street", signatory: "Example Signer, Director", email: "partners@example.com", owners: "Example Owner\nExample Listed Person", controllers: "Example Signer", signedAt: "2026-12-11", status: "active" } });
ok("not Active without the signed agreement attached", r.c === 400 && /signed Partner Agreement/.test(r.j.error));
r = await call("dir", { act: "dir.doc", partner: NP, doc: { id: "partners/PTR-0003/agreement.pdf", name: "agreement.pdf", kind: "Signed Partner Agreement", size: 1000 } });
ok("the signed agreement is attached", r.c === 200);
r = await call("dir", { act: "dir.savePartner", partner: { id: NP, company: "Example Retreats Ltd", reg: "12345", country: "Italy", address: "1 Example Street", signatory: "New Signer, Director", email: "partners@example.com", owners: "Example Owner\nExample Listed Person", controllers: "Example Signer", signedAt: "2026-12-11", status: "active" } });
ok("a new signatory after the check means the check is run again", r.c === 400 && /changed after the company check/.test(r.j.error));
r = await call("dir", { act: "dir.savePartner", partner: { id: NP, company: "Example Retreats Ltd", reg: "12345", country: "Italy", address: "1 Example Street", signatory: "Example Signer, Director", email: "partners@example.com", owners: "Example Owner\nExample Listed Person", controllers: "Example Signer", signedAt: "2026-12-10", status: "active" } });
ok("the check must come before signing (clause 7.3)", r.c === 400 && /before signing/.test(r.j.error));
r = await call("dir", { act: "dir.savePartner", partner: { id: NP, company: "Example Retreats Ltd", reg: "12345", country: "Italy", address: "1 Example Street", signatory: "Example Signer, Director", email: "partners@example.com", owners: "Example Owner\nExample Listed Person", controllers: "Example Signer", signedAt: "2026-12-11", status: "active", publicity: { allowed: true, name: "Example Retreats", line: "Luxury retreats in Italy", url: "https://example.com" } } });
ok("with every step done the partner becomes Active", r.c === 200);
r = await call("dir", { act: "dir.list" });
ok("the list shows it Active with no steps left", r.j.active[NP] === true && r.j.gaps[NP].length === 0);
ok("not on the website before the partner approved the listing", !r.j.website.some(w => w.name === "Example Retreats"));
r = await call("dir", { act: "dir.savePartner", partner: { id: NP, company: "Example Retreats Ltd", reg: "12345", country: "Italy", address: "1 Example Street", signatory: "Example Signer, Director", email: "partners@example.com", owners: "Example Owner\nExample Listed Person", controllers: "Example Signer", signedAt: "2026-12-11", status: "active", publicity: { allowed: true, name: "Example Retreats", line: "Luxury retreats in Italy", url: "https://example.com", approvedAt: "2026-12-11" } } });
r = await call("dir", { act: "dir.list" });
ok("once approved it is on the website list: name, line and website only", (() => { const w = r.j.website.find(x => x.name === "Example Retreats"); return w && w.url === "https://example.com" && !("email" in w) && !("reg" in w); })());
r = await call("dir", { act: "dir.savePartner", partner: { id: NP, company: "Example Retreats Ltd", publicity: { allowed: false, approvedAt: "2026-12-11" }, status: "draft" } });
ok("no approval recorded without clause 9 in the agreement", r.c === 400);

