/* ---------- Books: Arche Aviation Pte. Ltd.'s own accounts, owners only (Morten, 10 Nov 2026) ----------
   "for me and my wife only ... our own accounting section in the portal ... password protected a second security layer".
   Everything is read and written through /api/books (api/_books): the database gives the browser no access to any books
   table. Opening Books needs the portal sign-in plus a passkey (Face ID, Touch ID) or an authenticator code; the books
   session lives only in this page's memory and locks after 15 minutes without use. Advice is advice: nothing here posts,
   pays or files by itself, and the AI review sees totals only. */
const BK = {role: null, entity: "", unlocked: false, sess: "", tab: "todo", d: {}, busy: false, last: 0, st: null, acc: [], lines: [{account: "", debit: "", credit: ""}, {account: "", debit: "", credit: ""}], rep: {type: "pl"}};
const bkMoney = n => (+n < 0 ? "-" : "") + "USD " + Math.abs(+n || 0).toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2});
const bkB64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const bkUnB64 = s => Uint8Array.from(atob(String(s).replace(/-/g, "+").replace(/_/g, "/") + "===".slice((String(s).length + 3) % 4)), c => c.charCodeAt(0));
async function bkApi(body){
  if (!window.__sb) throw new Error("Books need the live portal.");
  const sess = (await window.__sb.auth.getSession()).data.session;
  const r = await fetch("/api/books", {method: "POST", headers: {"content-type": "application/json", authorization: "Bearer " + ((sess || {}).access_token || ""), ...(BK.sess ? {"x-books-session": BK.sess} : {})}, body: JSON.stringify({...body, today: new Date().toISOString().slice(0, 10)})});
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && j.error === "locked") { bkLock(true); throw new Error("Books locked. Unlock again."); }
  if (r.status === 409 && j.warns) { const e = new Error(j.error); e.warns = j.warns; e.body = body; throw e; }
  if (!r.ok) throw new Error(j.error || "Could not reach Books.");
  BK.last = Date.now(); return j;
}
async function bkStatus(){
  try { const s = await bkApi({mode: "status"}); BK.role = s.role; BK.entity = s.entity; BK.st = s; if (!s.unlocked) { BK.unlocked = false; BK.sess = ""; } render(); } catch(e){ BK.role = null; }
}
function bkLock(silent){ if (BK.sess) fetch("/api/books", {method: "POST", headers: {"content-type": "application/json", "x-books-session": BK.sess}, body: JSON.stringify({mode: "lock"})}).catch(() => {});
  BK.sess = ""; BK.unlocked = false; BK.d = {}; if (!silent) toast("Books locked."); render(); }
setInterval(() => { if (BK.unlocked && Date.now() - BK.last > 15 * 60e3) bkLock(true); }, 30e3);
document.addEventListener("visibilitychange", () => { if (document.hidden && BK.unlocked && Date.now() - BK.last > 5 * 60e3) bkLock(true); });
// ask until the sign-in is known: a page opened before signing in, or a slow session restore, still gets Books in the menu
let bkTries = 0; (function bkPoll(){ if (!window.__sb || BK.role || bkTries > 40) return; bkTries++;
  window.__sb.auth.getSession().then(r => { if (r && r.data && r.data.session) bkStatus(); else setTimeout(bkPoll, bkTries < 5 ? 1500 : 15000); }).catch(() => setTimeout(bkPoll, 15000)); })();
if (window.__sb && window.__sb.auth && window.__sb.auth.onAuthStateChange) window.__sb.auth.onAuthStateChange(ev => { if (ev === "SIGNED_IN" || ev === "TOKEN_REFRESHED") { if (!BK.role) bkStatus(); } if (ev === "SIGNED_OUT") { BK.role = null; BK.unlocked = false; BK.sess = ""; } });
{ const _nav = navItems;
  navItems = function(){ const items = _nav(); if (BK.role && !S.preview && !items.some(x => x[0] === "books")) { const i = items.findIndex(x => x[0] === "team"); items.splice(i < 0 ? items.length : i, 0, ["books", "Books"]); } return items; }; }

async function bkLoad(tab){
  BK.busy = true; render();
  try {
    if (!BK.acc.length) BK.acc = (await bkApi({mode: "accounts"})).accounts;
    if (tab === "overview" || (tab === "todo" && !BK.d.ov)) BK.d.ov = await bkApi({mode: "overview"});
    if (tab === "todo") BK.d.todo = await bkApi({mode: "todo"});
    if (tab === "receipts") BK.d.rec = (await bkApi({mode: "receipts"})).rows;
    if (tab === "bank") BK.d.rules = (await bkApi({mode: "rules"})).rows;
    if (tab === "entry") BK.d.reps = (await bkApi({mode: "recurring"})).rows;
    if (tab === "tx") BK.d.tx = await bkApi({mode: "journal", from: BK.f || undefined, to: BK.t || undefined, q: BK.q || "", account: BK.fa || ""});
    if (tab === "entry") BK.d.drafts = (await bkApi({mode: "drafts"})).rows;
    if (tab === "bank") BK.d.bank = (await bkApi({mode: "bankLines"})).rows;
    if (tab === "advice") BK.d.ov = await bkApi({mode: "overview"});
    if (tab === "settings") { BK.d.set = (await bkApi({mode: "settings"})).settings; BK.d.keys = await bkApi({mode: "passkeys"}); if (BK.role === "owner") { BK.d.mem = await bkApi({mode: "members"}); BK.d.log = (await bkApi({mode: "log"})).rows; } }
  } catch(e){ toast(e.message); }
  BK.busy = false; render();
}
function bkTab(t){ BK.tab = t; bkLoad(t); }

function vBooks(){
  if (!BK.role) return `<div class="panel empty"><p><b>Books</b></p><p class="small">Checking your access…</p></div>`;
  const head = `<div class="head"><div><h1>Books <span class="chip c-review" title="Beta: in use and improving step by step">Beta</span></h1><p class="muted small">${esc(BK.entity || "Arche Aviation Pte. Ltd.")}, trading as Archē Executive · US dollars · ${esc({owner: "owner", accountant: "accountant (read and draft)", bookkeeper: "bookkeeper (read, draft, bank)"}[BK.role] || "")}</p></div>${BK.unlocked ? `<div class="row"><button class="btn small" type="button" data-bk="lock">Lock now</button></div>` : ""}</div>`;
  if (BK.st && BK.st.setup) return head + `<div class="note warn">${esc(BK.st.setup)}</div>`;
  if (!BK.unlocked) return head + bkLocked();
  if (!BK.busy && !BK.d.ov && (BK.tab === "overview" || BK.tab === "todo")) setTimeout(() => bkLoad(BK.tab), 0);
  const n = (BK.d.todo || {}).count ?? (BK.d.ov || {}).todoCount;
  const tabs = [["todo", "To do" + (n ? ` (${n})` : "")],["overview","Overview"],["receipts","Receipts"],["tx","Transactions"],["entry","New entry"],["bank","Bank"],["reports","Reports"],["budget","Budget"],["advice","Advice"],["settings","Settings and access"]]
    .filter(([k]) => !(k === "budget" && BK.role !== "owner"));
  const bar = `<div class="row" role="tablist" style="flex-wrap:wrap;gap:6px;margin-bottom:12px">${tabs.map(([k, l]) => `<button type="button" role="tab" aria-selected="${BK.tab === k}" class="btn small ${BK.tab === k ? "primary" : ""}" data-bk="tab" data-t="${k}">${l}</button>`).join("")}</div>`;
  const warn = BK.warn ? `<div class="note warn" role="alert"><p><b>Check before it goes in the books.</b></p><ul>${BK.warn.warns.map(w => `<li>${esc(w)}</li>`).join("")}</ul>
    <div class="row"><button class="btn danger" type="button" data-bk="confirm">I checked: post anyway</button><button class="btn" type="button" data-bk="unconfirm">Cancel</button></div></div>` : "";
  const body = warn + (BK.busy ? `<div class="panel empty"><p class="small">Loading…</p></div>` : ({todo: bkTodo, receipts: bkReceipts, overview: bkOverview, tx: bkTx, entry: bkEntry, bank: bkBank, reports: bkReports, budget: bkBudget, advice: bkAdvice, settings: bkSettings}[BK.tab] || bkTodo)());
  return head + bar + body;
}
function bkLocked(){
  const s = BK.st || {};
  const first = !s.passkeys && !s.totp;
  return `<div class="panel" style="max-width:640px"><h2>Unlock Books</h2>
    <p class="small">Books are locked. Your portal sign-in is not enough: confirm it is you with ${first ? "a second step, set up once:" : "your passkey or your authenticator code."}</p>
    ${s.passkeys ? `<div class="row"><button class="btn primary" type="button" data-bk="unlockPk">Unlock with passkey (Face ID, Touch ID)</button></div>` : ""}
    ${s.totp ? `<label class="f" for="bk_code"><span class="flab">Authenticator code${bkQ("code")}</span><input id="bk_code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" style="max-width:140px"></label><div class="row"><button class="btn ${s.passkeys ? "" : "primary"}" type="button" data-bk="unlockTotp">Unlock with the code</button></div>` : ""}
    ${first ? `<div class="note small">First time: sign out and in again, then within 10 minutes set up a passkey on this device. Add an authenticator app afterwards as the back-up.</div>
      <div class="row"><button class="btn primary" type="button" data-bk="addPk">Set up a passkey on this device</button><button class="btn" type="button" data-bk="totpStart">Use an authenticator app instead</button></div>` : ""}
    <div id="bkTotp"></div>
    <p class="small muted">Books lock again after 15 minutes without use, and when you leave the page for a while. Eight failed attempts in an hour lock them for an hour.</p></div>`;
}
function bkKpi(l, v, sub){ return `<div class="kpi"><div class="l">${esc(l)}</div><div class="v">${v}</div>${sub ? `<div class="small muted">${sub}</div>` : ""}</div>`; }
function bkAdv(a){ return `<div class="flag"><span class="sev ${a.sev === "high" ? "high" : a.sev === "med" ? "med" : "low"}" aria-hidden="true"></span><div><p><b>${esc(a.area)}.</b> ${esc(a.text)}</p><p class="small muted">${esc(a.who)}${a.src ? ` · <a href="${esc(a.src)}" target="_blank" rel="noopener noreferrer">source</a>` : ""}</p></div></div>`; }
function bkOverview(){
  const o = BK.d.ov; if (!o) return `<div class="panel empty"><p class="small">No data yet.</p></div>`;
  const cash = o.cash.filter(c => c.code !== "1100").reduce((s, c) => s + c.amount, 0), client = (o.cash.find(c => c.code === "1100") || {}).amount || 0;
  const bud = o.bva ? `${bkMoney(o.bva.profitBudget)} budgeted` : "no budget loaded";
  return `${!o.chainOk ? `<div class="note warn"><b>The ledger's hash chain is broken.</b> An entry was changed outside the portal. Open Settings and access, then Check the ledger.</div>` : ""}
  ${(o.health || []).map(h => `<div class="note ${h.sev === "high" ? "warn" : ""}">${esc(h.text)}</div>`).join("")}
  ${o.errors.length ? `<div class="note warn">${o.errors.length} money step${o.errors.length > 1 ? "s" : ""} could not post by itself. See Advice.</div>` : ""}
  <div class="kpis">${bkKpi("Operating cash", bkMoney(cash))}${bkKpi("Client payment account", bkMoney(client), "client money, not Archē's")}${bkKpi("Revenue this year", bkMoney(o.pl.totalIncome), o.fy.first ? `first year, with costs from ${esc(o.fy.start)}` : `from ${esc(o.fy.start)}`)}${bkKpi("Profit this year", bkMoney(o.pl.profit), bud)}</div>
  <div class="grid2"><div class="panel"><h2>What needs you</h2>${o.advice.slice(0, 6).map(bkAdv).join("") || `<p class="small">Nothing.</p>`}<div class="row"><button class="btn small" type="button" data-bk="tab" data-t="advice">All advice</button></div></div>
  <div class="panel tbl"><h2>Cash and bank</h2><table><tbody>${o.cash.map(c => `<tr><td>${esc(c.code)} ${esc(c.name)}</td><td class="n">${bkMoney(c.amount)}</td></tr>`).join("")}</tbody></table>
  <p class="small muted">${o.entries} entries · ledger ${o.chainOk ? "intact" : "BROKEN"} · ${o.unmatched} bank line${o.unmatched === 1 ? "" : "s"} to match</p></div></div>`;
}
// "?" beside every field (Morten, 10 Nov 2026: "ensure you have a ? for every field so it is intuitive for me and users"):
// a tap shows one plain sentence under the label, without leaving the screen or losing what was typed
const BK_HELP = {"code": "The 6 numbers your authenticator app shows for Archē (Google Authenticator, Microsoft Authenticator, 1Password). They change every 30 seconds.","tc": "After scanning the square code with your authenticator app, type the 6 numbers it shows to confirm it is set up.","q": "Find entries by words in the description or the trip reference.","fa": "Show only entries that touch this account.","f": "Show entries from this date.","t": "Show entries up to this date.","ed": "The day it happened: the date on the bill or the bank line, not today. Dates in a closed period are refused.","em": "A few words that say what it is, e.g. \"Office rent December\". It shows in Transactions and the reports.","la": "Where the amount is recorded. Pick by name. Not sure? Add it as a receipt instead and Books suggests the account.","ld": "Debit: a cost, or money arriving in an account. Example: a USD 100 software bill is Debit \"Software\" 100.","lc": "Credit: where the money came from. Same example: Credit the bank account 100. Debits and credits must add up to the same total.","ln": "Optional note for this line only.","rpe": "How often the entry above comes back as a draft for you to post.","rpu": "Leave empty to repeat until you stop it. Set a date for something that ends, like a 12-month lease.","ba": "Which company bank account the statement is from: one of the banking partner accounts (1010 to 1030) or the client payment account (1100).","bf": "The statement exported from the bank as a CSV file. Lines already in Books are skipped, so importing the same month twice is safe.","m": "Where this money belongs. Books has already picked the most likely account; change it only if it is wrong.","al": "Ticked: the next line from this payee goes to the same account by itself, unless something looks unusual (then it waits here). Rules can be stopped or undone in Bank.","me": "Only when this money is already in the books, for example a client payment posted from the trip, or a transfer between our own accounts. The entry number is in Transactions.","rs": "The company on the receipt. Books uses it to suggest the account next time.","rd": "The date printed on the receipt or invoice.","rt": "The total actually paid or owed, including GST or other tax.","rc": "The currency on the receipt. Books turns it into US dollars at the European Central Bank rate of that day.","rg": "The GST shown on the receipt. Used only once the company is registered for GST.","ra": "What the money was spent on. Books suggests the account used last time for this supplier.","rw": "The company: paid from a company account or card; the bank line will mark it paid. Me personally: you paid with your own money, and Books records that the company owes you.","reg": "The finance register kept in Google Drive (Arche_Finance_Register.xlsx, tab Register). Each line with a date, an amount and a cost account becomes a receipt in To do: with Paid personally (yes or no) it joins the one-press list, without it you check it on its own. Lines already taken or marked Posted, without a date or amount, for share capital or other accounts are left out with the reason.","pick": "Tick the receipts that are right. One press posts all ticked ones; each still goes through every check, and any with a warning is held back with its reason.","rtype": "Profit and loss: income and costs. Balance sheet: what the company owns and owes. Trial balance: every account's total. Cash flow, budget against actual, general ledger and the tax estimate.","rf": "The first day the report covers.","rto": "The last day the report covers.","gla": "The account whose every entry the general ledger lists.","bj": "The budget file: Arche_Aviation_Books_Budget_V2_2026-11-16.json in Final versions.","bm1": "The calendar month that the budget's month 1 stands for: the first month of trading.","ya": "The tax year (Year of Assessment) to estimate. YA 2027 taxes the profit of the financial year that ends in 2026.","yai": "1 for the company's first tax year, 2 for the second, and so on. The start-up exemption applies to the first three.","uen": "The company's registration number from ACRA (on the BizFile profile).", "coName": "The registered name with ACRA, and the brand used with clients.", "coInc": "The day ACRA registered the company, and its company type.", "coAddr": "The registered office on the ACRA profile, provided by the corporate services firm.", "coSsic": "The business activity codes registered with ACRA.", "coCap": "The share capital on the ACRA profile. Record the payment into the company account as an entry when the money arrives.", "coFy": "The first financial year runs from incorporation to the year end registered with ACRA, and also takes in the costs paid for the company before it was incorporated (the director's set-up costs, owed back to him); after that, twelve months each. Your accountant confirms.","fye": "The last day of the company's financial year, as registered with ACRA.","gst": "Tick only when IRAS has registered the company for GST. Until then GST accounts are blocked.","fx": "Singapore dollars per US dollar. Used only on a day the European Central Bank has no rate.","fxd": "Where the rate came from and its date, for example \"MAS, 31 Dec 2026\".","aic": "The most Books may spend on AI in a month (reading receipts, the AI review). When it is used up, receipt fields are typed by hand.","lk": "Once your accountant has finished a month or year, close it: nothing dated up to this day can then be posted or undone.","mem": "The portal sign-in email of your accountant or bookkeeper. They need a portal account first.","mrole": "Accountant: sees everything, downloads reports, makes drafts. Bookkeeper: sees everything, imports bank files, adds receipts, makes drafts. Only the owners post."};
function bkQ(key, sfx){ const id = "bkq_" + key + (sfx ? "_" + String(sfx).replace(/[^\w-]/g, "") : ""); return ` <button type="button" class="bkq" data-bkq="${id}" aria-expanded="false" aria-controls="${id}" aria-label="What is this?" title="What is this?">?</button><span class="small bkqt" id="${id}" hidden>${esc(BK_HELP[key] || "")}</span>`; }
document.addEventListener("click", e => { const q = e.target.closest && e.target.closest("[data-bkq]"); if (!q) return; e.preventDefault(); e.stopPropagation();
  const t = document.getElementById(q.dataset.bkq); if (!t) return; t.hidden = !t.hidden; q.setAttribute("aria-expanded", String(!t.hidden)); }, true);
function bkAccSel(id, val, filter){ return `<select id="${id}" aria-label="Account">${[`<option value="">Account</option>`, ...BK.acc.filter(a => a.active && (!filter || filter(a))).map(a => `<option value="${a.code}" ${a.code === val ? "selected" : ""}>${a.code} ${esc(a.name)}</option>`)].join("")}</select>`; }
function bkTx(){
  const t = BK.d.tx || {rows: []}, own = BK.role === "owner";
  return `<div class="panel"><div class="row" style="flex-wrap:wrap"><label class="f" for="bk_f"><span class="flab">From${bkQ("f")}</span><input type="date" id="bk_f" value="${esc(BK.f || t.from || "")}"></label><label class="f" for="bk_t"><span class="flab">To${bkQ("t")}</span><input type="date" id="bk_t" value="${esc(BK.t || t.to || "")}"></label>
    <label class="f" for="bk_q"><span class="flab">Search${bkQ("q")}</span><input id="bk_q" value="${esc(BK.q || "")}" placeholder="memo or trip"></label><label class="f" for="bk_fa"><span class="flab">Account${bkQ("fa")}</span>${bkAccSel("bk_fa", BK.fa || "")}</label><button class="btn small" type="button" data-bk="txFind">Show</button></div></div>
  <div class="panel tbl">${t.rows.length ? `<table><thead><tr><th scope=col>Date</th><th scope=col>Entry</th><th scope=col>What</th><th scope=col>Kind</th><th scope=col class="n">Amount</th>${own ? "<th scope=col></th>" : ""}</tr></thead><tbody>
    ${t.rows.map(j => { const amt = j.lines.reduce((s, l) => s + (+l.debit || 0), 0); return `<tr><td>${esc(j.jdate)}</td><td class="mono">${j.id}</td><td>${esc(j.memo)}${j.reverses ? ` <span class="chip">reverses ${j.reverses}</span>` : ""}${j.reversed ? ` <span class="chip c-cancel">reversed</span>` : ""}
      <div class="small muted">${j.lines.map(l => `${esc(l.account)} ${+l.debit ? "Dr " + bkMoney(l.debit) : "Cr " + bkMoney(l.credit)}`).join(" · ")}</div></td><td>${esc({auto: "From the portal", manual: "By hand", reversal: "Undo", opening: "Opening", import: "Bank"}[j.kind] || j.kind)}</td><td class="n">${bkMoney(amt)}</td>
      ${own ? `<td>${!j.reversed && j.kind !== "reversal" ? (BK.revAsk === j.id ? `<button class="btn small danger" type="button" data-bk="revYes" data-id="${j.id}">Yes, undo it</button><button class="btn small" type="button" data-bk="revNo">Keep</button>` : `<button class="btn small" type="button" data-bk="rev" data-id="${j.id}">Undo</button>`) : ""}</td>` : ""}</tr>`; }).join("")}</tbody></table>` : `<div class="empty"><p class="small">No entries in this period.</p></div>`}
  <p class="small muted">Posted entries never change. Undo posts a reversing entry: both stay on record, and a bank line or bill it belonged to goes back to To do.</p></div>`;
}
function bkEntry(){
  const own = BK.role === "owner", dr = BK.lines.reduce((s, l) => s + (+l.debit || 0), 0), cr = BK.lines.reduce((s, l) => s + (+l.credit || 0), 0), bal = Math.abs(dr - cr) < 0.005 && dr > 0;
  return `<div class="panel"><h2>New entry</h2><p class="small muted">Money from trips and commission posts by itself. Use this for everything else: costs, capital, loans, dividends, corrections.</p>
    <div class="row" style="flex-wrap:wrap"><label class="f" for="bk_ed"><span class="flab">Date${bkQ("ed")}</span><input type="date" id="bk_ed" value="${esc(BK.ed || new Date().toISOString().slice(0, 10))}"></label><label class="f" for="bk_em" style="flex:1"><span class="flab">What it is for${bkQ("em")}</span><input id="bk_em" value="${esc(BK.em || "")}" maxlength="300"></label></div>
    <div class="tbl"><table><thead><tr><th scope=col>Account${bkQ("la")}</th><th scope=col class="n">Debit${bkQ("ld")}</th><th scope=col class="n">Credit${bkQ("lc")}</th><th scope=col>Note${bkQ("ln")}</th><th scope=col></th></tr></thead><tbody>
      ${BK.lines.map((l, i) => `<tr><td>${bkAccSel("bk_la" + i, l.account)}</td><td class="n"><input id="bk_ld${i}" inputmode="decimal" value="${esc(l.debit)}" style="max-width:120px" aria-label="Debit"></td><td class="n"><input id="bk_lc${i}" inputmode="decimal" value="${esc(l.credit)}" style="max-width:120px" aria-label="Credit"></td><td><input id="bk_lm${i}" value="${esc(l.memo || "")}" aria-label="Note"></td><td>${BK.lines.length > 2 ? `<button class="btn small" type="button" data-bk="lineDel" data-i="${i}" aria-label="Remove line">×</button>` : ""}</td></tr>`).join("")}
      <tr><td><button class="btn small" type="button" data-bk="lineAdd">Add line</button></td><td class="n"><b>${bkMoney(dr)}</b></td><td class="n"><b>${bkMoney(cr)}</b></td><td colspan="2">${bal ? `<span class="chip c-flown">Balanced</span>` : `<span class="chip c-review">Debits and credits must be equal</span>`}</td></tr></tbody></table></div>
    <div class="row">${own ? `<button class="btn primary" type="button" data-bk="post" ${bal ? "" : "disabled"}>Post entry</button>` : ""}<button class="btn" type="button" data-bk="draft" ${bal ? "" : "disabled"}>${own ? "Save as draft" : "Save draft for the owners"}</button>
      <button class="btn small" type="button" data-bk="tmpl" data-k="capital">Share capital paid in</button><button class="btn small" type="button" data-bk="tmpl" data-k="cost">Cost paid from the bank</button><button class="btn small" type="button" data-bk="tmpl" data-k="dividend">Dividend declared</button></div></div>
  <div class="panel"><h2>Repeating entries</h2><p class="small muted">Rent, the accountant's fee, depreciation: fill in the entry above once, then let it come back as a draft on the same day every month. You still press Post each time.</p>
    ${own ? `<div class="row" style="flex-wrap:wrap"><label class="f" for="bk_rpe"><span class="flab">Every${bkQ("rpe")}</span><select id="bk_rpe"><option value="1">month</option><option value="3">3 months</option><option value="12">year</option></select></label><label class="f" for="bk_rpu"><span class="flab">Until (optional)${bkQ("rpu")}</span><input type="date" id="bk_rpu"></label><button class="btn small" type="button" data-bk="repSave" ${bal ? "" : "disabled"}>Repeat the entry above</button></div>` : ""}
    ${(BK.d.reps || []).length ? `<div class="tbl"><table><tbody>${BK.d.reps.map(r => `<tr><td>${esc(r.memo)}</td><td class="small">${r.active ? "next " + esc(r.next_date) : "stopped"}${r.every_months > 1 ? `, every ${r.every_months} months` : ", monthly"}</td><td>${own && r.active ? `<button class="btn small" type="button" data-bk="repEnd" data-id="${esc(r.id)}">Stop</button>` : ""}</td></tr>`).join("")}</tbody></table></div>` : ""}</div>
  ${(BK.d.drafts || []).length ? `<div class="panel tbl"><h2>Drafts waiting for an owner</h2><table><tbody>${BK.d.drafts.map(d => `<tr><td>${esc(d.data.date)}</td><td>${esc(d.data.memo)}<div class="small muted">${d.data.lines.map(l => `${esc(l.account)} ${l.debit ? "Dr " + bkMoney(l.debit) : "Cr " + bkMoney(l.credit)}`).join(" · ")}</div></td><td>${own ? `<button class="btn small primary" type="button" data-bk="dPost" data-id="${d.id}">Post</button><button class="btn small" type="button" data-bk="dRej" data-id="${d.id}">Reject</button>` : `<span class="chip c-review">Waiting</span>`}</td></tr>`).join("")}</tbody></table></div>` : ""}`;
}
function bkBank(){
  const rows = BK.d.bank || [], cash = a => ["1000","1010","1020","1030","1100"].includes(a.code), own = BK.role === "owner", rules = BK.d.rules || [], wise = (BK.d.ov || {}).wise;
  const how = l => l.journal_id ? `<span class="chip c-flown">${esc({entry: "Found in the books", rule: "By your rule", receipt: "Paid a bill", person: "By hand"}[l.how] || "Done")} · ${l.journal_id}</span>` : `<span class="chip c-review">In To do</span>`;
  return `<div class="panel"><h2>Bank</h2><p class="small muted">${wise ? "Lines from the banking partner with a live feed come in by themselves when Books opens (every 6 hours at most)." : "Lines from a banking partner can come in by themselves once its read-only token is set in Vercel."} Other banking partners: export the statement as CSV and import it here. Lines already in Books are skipped; each new line is matched, posted by your rules, or put in To do.</p>
    <div class="row" style="flex-wrap:wrap">${wise ? `<button class="btn" type="button" data-bk="sync">Get bank lines now</button>` : ""}<label class="f" for="bk_ba"><span class="flab">Account${bkQ("ba")}</span>${bkAccSel("bk_ba", BK.ba || "1030", cash)}</label><label class="f" for="bk_bf"><span class="flab">Statement (CSV)${bkQ("bf")}</span><input type="file" id="bk_bf" accept=".csv,text/csv"></label><button class="btn primary" type="button" data-bk="bankImp">Import</button></div>
    <p class="small muted">Singapore-dollar accounts: each line is turned into US dollars at the ECB reference rate of its day, shown on the line.</p></div>
  <div class="panel tbl"><h2>Your rules</h2><p class="small muted">Made when you tick "do the same next time". A line with the words posts by itself to that account, unless something looks wrong (an amount above the limit, a possible double, a closed period): then it waits in To do.</p>
    ${rules.length ? `<table><thead><tr><th scope=col>When the bank text has</th><th scope=col>Goes to</th><th scope=col class="n">Up to</th><th scope=col class="n">Used</th><th scope=col></th></tr></thead><tbody>${rules.map(r => `<tr><td><b>${esc(r.match)}</b> <span class="small muted">${r.direction === "in" ? "money in" : "money out"}</span></td><td>${esc(r.account)} ${esc((BK.acc.find(a => a.code === r.account) || {}).name || "")}</td><td class="n">${r.max_usd ? bkMoney(r.max_usd) : "any"}</td><td class="n">${r.hits || 0}</td>
      <td>${!r.active ? `<span class="small muted">stopped</span>` : own ? (BK.undoAsk === r.id ? `<button class="btn small danger" type="button" data-bk="ruleUndo" data-id="${esc(r.id)}">Undo all ${r.hits || 0}</button><button class="btn small" type="button" data-bk="ruleKeep">Keep</button>` : `<button class="btn small" type="button" data-bk="ruleEnd" data-id="${esc(r.id)}">Stop</button><button class="btn small" type="button" data-bk="ruleAsk" data-id="${esc(r.id)}">Undo what it posted</button>`) : ""}</td></tr>`).join("")}</tbody></table>` : `<p class="small">No rules yet.</p>`}</div>
  <div class="panel tbl"><h2>All bank lines</h2>${rows.length ? `<table><thead><tr><th scope=col>Date</th><th scope=col>Account</th><th scope=col>Text</th><th scope=col class="n">Amount</th><th scope=col></th></tr></thead><tbody>${rows.map(l => `<tr><td>${esc(l.bdate)}</td><td>${esc(l.bank_account)}</td><td>${esc(l.description)}</td><td class="n">${bkAmt(l)}</td><td>${how(l)}</td></tr>`).join("")}</tbody></table>` : `<div class="empty"><p class="small">No bank lines yet.</p></div>`}</div>`;
}
function bkAmt(l){ return (l.currency && l.currency !== "USD" ? `${+l.amount < 0 ? "-" : ""}${esc(l.currency)} ${Math.abs(+l.amount).toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2})}<div class="small muted">${bkMoney(l.amount_usd)} · ${esc(l.fx_source || "")}</div>` : bkMoney(l.amount_usd ?? l.amount)); }
function bkAccName(c){ const a = BK.acc.find(x => x.code === c); return a ? `${a.code} ${a.name}` : c; }
// To do: everything that needs a person, one tap each (Morten, 10 Nov 2026: "even ... my 11 year old daughter can do this")
function bkTodo(){
  const t = BK.d.todo, o = BK.d.ov || {}, own = BK.role === "owner", gst = ((o.settings || {}).gstRegistered);
  if (!t) return `<div class="panel empty"><p class="small">Loading…</p></div>`;
  const pick = a => !["1000","1010","1020","1030","1100"].includes(a.code), spend = a => a.kind === "expense" && a.code !== "7000" || a.code === "1500" || a.code === "1300";
  const bank = t.bank.map(l => { const sg = l.suggestion || {}, k = l.id.slice(0, 12), out = +(l.amount_usd ?? l.amount) < 0;
    return `<div class="panel" data-line="${esc(l.id)}"><div class="row" style="justify-content:space-between;flex-wrap:wrap"><div><b>${esc(l.description || "Bank line")}</b><div class="small muted">${esc(l.bdate)} · ${esc(bkAccName(l.bank_account))}</div></div><div class="n"><b>${bkAmt(l)}</b><div class="small muted">${out ? "money out" : "money in"}</div></div></div>
      ${sg.why ? `<p class="small">${esc(sg.why)}${sg.account ? `: <b>${esc(bkAccName(sg.account))}</b>` : ""}</p>` : ""}${(sg.warns || []).map(w => `<p class="small" style="color:var(--warn,#a15c00)">${esc(w)}</p>`).join("")}
      ${own ? (sg.receipt ? `<div class="row"><button class="btn primary" type="button" data-bk="payBill" data-id="${esc(l.id)}" data-r="${esc(sg.receipt)}">Yes, it pays that bill</button></div>` : "") + (sg.entry ? `<div class="row"><button class="btn primary" type="button" data-bk="linkE" data-id="${esc(l.id)}" data-e="${+sg.entry}">Yes, it is entry ${+sg.entry}</button></div>` : "") + (sg.receipt || sg.entry ? `<details class="small"><summary>No, it is something else</summary>` : "") + `<div class="row" style="flex-wrap:wrap;align-items:flex-end"><label class="f" for="bk_m${k}"><span class="flab">${out ? "What was it for?" : "What is it?"}${bkQ("m", k)}</span>${bkAccSel("bk_m" + k, sg.account || "", pick)}</label>
        <button class="btn ${sg.receipt ? "" : "primary"}" type="button" data-bk="match" data-id="${esc(l.id)}">Put it in the books</button></div>
        <label class="check" for="bk_al${k}"><input type="checkbox" id="bk_al${k}" checked><span>Do the same next time for "${esc(bkWords(l.description))}"</span>${bkQ("al", k)}</label>
        <details class="small"><summary>It is already in the books (a trip payment, a transfer)</summary><div class="row"><label class="f" for="bk_me${k}"><span class="flab">Entry number${bkQ("me", k)}</span><input id="bk_me${k}" inputmode="numeric" style="max-width:110px"></label><button class="btn small" type="button" data-bk="match" data-id="${esc(l.id)}" data-link="1">Link</button></div></details>` + (sg.receipt || sg.entry ? `</details>` : "") : `<p class="small muted">An owner puts it in the books.</p>`}</div>`; }).join("");
  const ready = t.receipts.filter(r => r.ready), single = t.receipts.filter(r => !r.ready);
  const all = ready.length ? `<div class="panel tbl"><h2>Clear receipts: ${ready.length}</h2><p class="small muted">Read in full by the AI, or taken from your finance register. Look down the list, untick any that are wrong or not a company cost, and post them in one go. A receipt read by the AI that you paid personally? Untick it and post it on its own below. Register lines already say who paid.</p>
    <table><thead><tr><th scope=col><span class="flab">Post${bkQ("pick")}</span></th><th scope=col>Supplier</th><th scope=col>Date</th><th scope=col class="n">Total</th><th scope=col>For</th><th scope=col></th></tr></thead><tbody>${ready.map(r => { const d = r.data;
      return `<tr><td><input type="checkbox" class="bk_pa" value="${esc(r.id)}" checked aria-label="Post ${esc(d.supplier)}"></td><td>${esc(d.supplier)}<div class="small muted">${esc(d.description || "")}</div></td><td>${esc(d.date)}</td><td class="n">${esc(d.currency)} ${(+d.total).toLocaleString("en-US", {minimumFractionDigits: 2, maximumFractionDigits: 2})}</td><td class="small">${esc(bkAccName(d.account))}${d.read_by === "register" ? `<div class="small muted">${d.paidPersonally ? "Paid by you (the company owes you)" : "Paid by the company"} · register line ${+d.registerLine || ""}</div>` : ""}</td><td>${r.file_type === "register" ? `<span class="small muted">From the register</span>` : `<button class="btn small" type="button" data-bk="recOpen" data-id="${esc(r.id)}">Open</button>`}</td></tr>`; }).join("")}</tbody></table>
    ${own ? `<div class="row"><button class="btn primary" type="button" data-bk="recPostAll">Post the ticked receipts</button></div>` : `<p class="small muted">An owner posts them.</p>`}</div>` : "";
  const recs = single.map(r => { const d = r.data || {}, k = r.id.slice(0, 8);
    return `<div class="panel"><div class="row" style="justify-content:space-between;flex-wrap:wrap"><b>${esc(d.supplier || "Receipt")}</b>${r.file_type === "register" ? `<span class="small muted">From the register, line ${+d.registerLine || ""}</span>` : `<button class="btn small" type="button" data-bk="recOpen" data-id="${esc(r.id)}">Open the file</button>`}</div>
      <p class="small muted">${(d.held || []).length ? "Held back: " + esc(d.held[0]) : d.read_by === "register" ? (d.paidKnown ? "From your finance register: check each field." : "From your finance register: the register does not say who paid it. Choose Paid by.") : d.read_by === "ai" ? (d.confidence === "high" ? "Read by the AI: check each field." : "Read by the AI, partly unclear: check each field carefully.") : "Fill in from the receipt."}</p>
      <div class="row" style="flex-wrap:wrap"><label class="f" for="bk_rs${k}"><span class="flab">Supplier${bkQ("rs", k)}</span><input id="bk_rs${k}" value="${esc(d.supplier || "")}" maxlength="80"></label><label class="f" for="bk_rd${k}"><span class="flab">Date on it${bkQ("rd", k)}</span><input type="date" id="bk_rd${k}" value="${esc(d.date || "")}"></label>
        <label class="f" for="bk_rt${k}"><span class="flab">Total paid${bkQ("rt", k)}</span><input id="bk_rt${k}" inputmode="decimal" value="${esc(d.total ?? "")}" style="max-width:120px"></label><label class="f" for="bk_rc${k}"><span class="flab">Currency${bkQ("rc", k)}</span><select id="bk_rc${k}">${["USD","SGD","EUR","GBP","THB","AUD","JPY","HKD","CHF","DKK"].map(c => `<option ${(d.currency || "USD") === c ? "selected" : ""}>${c}</option>`).join("")}</select></label>
        ${gst ? `<label class="f" for="bk_rg${k}"><span class="flab">GST on it${bkQ("rg", k)}</span><input id="bk_rg${k}" inputmode="decimal" value="${esc(d.gst || "")}" style="max-width:100px"></label>` : ""}</div>
      <div class="row" style="flex-wrap:wrap;align-items:flex-end"><label class="f" for="bk_ra${k}"><span class="flab">What was it for?${bkQ("ra", k)}</span>${bkAccSel("bk_ra" + k, d.account || "", spend)}</label><label class="f" for="bk_rw${k}"><span class="flab">Paid by${bkQ("rw", k)}</span><select id="bk_rw${k}">${d.read_by === "register" && !d.paidKnown ? `<option value="" selected>Choose who paid it</option>` : ""}<option value="co">the company (the bank line will match it)</option><option value="me" ${d.paidKnown && d.paidPersonally ? "selected" : ""}>me personally (the company owes me)</option></select></label></div>
      ${own ? `<div class="row"><button class="btn primary" type="button" data-bk="recPost" data-id="${esc(r.id)}">Put it in the books</button><button class="btn small" type="button" data-bk="recRej" data-id="${esc(r.id)}">Not a company cost</button></div>` : `<p class="small muted">An owner puts it in the books.</p>`}</div>`; }).join("");
  const drafts = t.drafts.map(d => `<div class="panel"><b>${esc(d.data.memo)}</b> <span class="small muted">${esc(d.data.date)}${d.source && String(d.source).startsWith("rec:") ? " · repeating" : ""}</span><div class="small muted">${d.data.lines.map(l => `${esc(bkAccName(l.account))} ${l.debit ? "Dr " + bkMoney(l.debit) : "Cr " + bkMoney(l.credit)}`).join(" · ")}</div>
    ${own ? `<div class="row"><button class="btn primary small" type="button" data-bk="dPost" data-id="${d.id}" data-back="todo">Post</button><button class="btn small" type="button" data-bk="dRej" data-id="${d.id}" data-back="todo">Reject</button></div>` : ""}</div>`).join("");
  const errs = t.errors.map(e => `<div class="panel"><b>A money step did not post by itself</b><p class="small">${esc(e.message)} <span class="mono small muted">${esc(e.source)}</span></p>${own ? `<div class="row"><button class="btn small" type="button" data-bk="errOk" data-id="${e.id}" data-back="todo">Done by hand</button></div>` : ""}</div>`).join("");
  const head = `<div class="panel"><h2>${t.count ? `${t.count} thing${t.count > 1 ? "s" : ""} need${t.count > 1 ? "" : "s"} you` : "All done: the books are up to date"}</h2>
    <p class="small muted">Everything Books could do by itself is done: trip money, matched bank lines, lines your rules cover. Each item here needs one choice. Every check runs before anything goes in, and anything can be undone in Transactions.</p>
    <div class="row" style="flex-wrap:wrap"><label class="btn primary" for="bk_up">Add receipts or bills<input type="file" id="bk_up" accept="image/*,application/pdf" multiple style="display:none" data-bkfile="1"></label><label class="btn" for="bk_reg">Import the month's register (Excel)<input type="file" id="bk_reg" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" style="display:none" data-bkreg="1"></label>${bkQ("reg")}${o.wise ? `<button class="btn" type="button" data-bk="sync">Get bank lines now</button>` : ""}<button class="btn" type="button" data-bk="tab" data-t="bank">Import a statement</button></div></div>
    ${(o.health || []).map(h => `<div class="note ${h.sev === "high" ? "warn" : ""}">${esc(h.text)}</div>`).join("")}${BK.regNote ? `<div class="note">${esc(BK.regNote)} <button class="btn small" type="button" data-bk="regNoteOk">Close</button></div>` : ""}`;
  return head + all + (recs ? `<h2 class="sec">${ready.length ? "Receipts to check one by one" : "Receipts to check"}</h2>${recs}` : "") + (bank ? `<h2 class="sec">Bank lines</h2>${bank}` : "") + (drafts ? `<h2 class="sec">Drafts to post</h2>${drafts}` : "") + (errs ? `<h2 class="sec">Could not post by itself</h2>${errs}` : "");
}
function bkWords(desc){ const w = String(desc || "").replace(/\s+/g, " ").match(/(?:issued by|received money from|sent money to|(?:payment|transfer|giro|fast|paynow) (?:to|from)) (.+?)(?: with reference| ref|,| {2}|$)/i);
  const t = (w ? w[1] : String(desc || "")).toLowerCase().replace(/[^a-z& ]+/g, " ").replace(/\b(inc|ltd|pte|llc|limited|co|corp|sg|usd|sgd|singapore|the)\b/g, " ").replace(/\s+/g, " ").trim().split(" ");
  return (t[0] && (t[0].length >= 4 || t.length === 1) ? t[0] : t.slice(0, 2).join(" ")) || "this payee"; }
function bkReceipts(){
  const rows = BK.d.rec || [];
  return `<div class="panel"><h2>Receipts and bills</h2><p class="small muted">Take photos through the month and add them all at once, or one at a time. The AI reads the supplier, date, total and GST and suggests what it was for; you check it in To do and press Post. The same file is never taken twice. Files are kept privately with the books. Or import the month's finance register (Arche_Finance_Register.xlsx from the Finance folder in Google Drive): each line becomes a receipt in To do, and the same line is never taken twice.</p>
    <div class="row" style="flex-wrap:wrap"><label class="btn primary" for="bk_up2">Add receipts or bills<input type="file" id="bk_up2" accept="image/*,application/pdf" multiple style="display:none" data-bkfile="1"></label><label class="btn" for="bk_reg2">Import the month's register (Excel)<input type="file" id="bk_reg2" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" style="display:none" data-bkreg="1"></label>${bkQ("reg")}</div></div>
  <div class="panel tbl">${rows.length ? `<table><thead><tr><th scope=col>Date</th><th scope=col>Supplier</th><th scope=col class="n">Total</th><th scope=col>Status</th><th scope=col></th></tr></thead><tbody>${rows.map(r => { const d = r.data || {}; return `<tr><td>${esc(d.date || String(r.created_at).slice(0, 10))}</td><td>${esc(d.supplier || "")}<div class="small muted">${esc(d.description || "")}</div></td><td class="n">${d.total ? esc(d.currency || "USD") + " " + (+d.total).toLocaleString("en-US", {minimumFractionDigits: 2}) : ""}</td>
    <td>${esc({new: "To check", read: "To check", posted: "In the books, not paid yet", paid: "Paid", rejected: "Not a company cost"}[r.status] || r.status)}${r.journal_id ? ` <span class="small muted">entry ${r.journal_id}</span>` : ""}</td><td>${r.file_type === "register" ? `<span class="small muted">From the register</span>` : `<button class="btn small" type="button" data-bk="recOpen" data-id="${esc(r.id)}">Open</button>`}</td></tr>`; }).join("")}</tbody></table>` : `<div class="empty"><p class="small">No receipts yet.</p></div>`}</div>`;
}
// a photo is made smaller in the browser first (long side 1600 px, JPEG), so it uploads fast and stays under 3 MB
async function bkFileData(f){
  if (f.type === "application/pdf") { if (f.size > 3e6) throw new Error("The PDF must be under 3 MB."); return {type: f.type, data: await bkB64Std(await f.arrayBuffer())}; }
  if (!/^image\//.test(f.type)) throw new Error("Choose a photo or a PDF.");
  const img = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, "image/jpeg", 0.82)); return {type: "image/jpeg", data: await bkB64Std(await blob.arrayBuffer())};
}
async function bkB64Std(buf){ const u = new Uint8Array(buf); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); }
// the monthly finance register: one Excel file, each line a receipt in To do; nothing is posted until the owner presses Post
document.addEventListener("change", async e => {
  if (!e.target.dataset || !e.target.dataset.bkreg || S.view !== "books") return; const f = (e.target.files || [])[0]; if (!f) return;
  e.target.disabled = true;
  try { if (!/\.xlsx$/i.test(f.name)) throw new Error("Choose the register as an Excel file (.xlsx).");
    if (f.size > 3e6) throw new Error("The Excel file must be under 3 MB.");
    toast("Reading the register…"); const r = await bkApi({mode: "registerImport", name: f.name, data: await bkB64Std(await f.arrayBuffer())});
    const left = r.skipped.length ? ` ${r.skipped.length} left out: ${r.skipped.map(x => `line ${x.line} ${x.supplier || ""} (${x.why})`).join("; ")}` : "";
    BK.regNote = `From the register: ${r.added} line${r.added === 1 ? "" : "s"} added to To do (${r.ready} clear, ready to tick)${r.already ? `, ${r.already} already in Books` : ""}.${left}`; toast("Register read."); bkTab("todo"); }
  catch(err){ toast(err.message); }
  e.target.value = ""; e.target.disabled = false;
});
// many at once: collect the month's photos and add them together; each is read in turn, the same file is never taken twice
document.addEventListener("change", async e => {
  if (!e.target.dataset || !e.target.dataset.bkfile || S.view !== "books") return; const fs = [...(e.target.files || [])].slice(0, 60); if (!fs.length) return;
  let read = 0, dup = 0, bad = []; e.target.disabled = true;
  for (let i = 0; i < fs.length; i++) { toast(`Reading ${i + 1} of ${fs.length}…`);
    try { const r = await bkApi({mode: "receiptUpload", name: fs[i].name, ...(await bkFileData(fs[i]))}); read++; }
    catch(err){ if (/already in Books/.test(err.message)) dup++; else bad.push(fs[i].name + ": " + err.message); } }
  e.target.value = ""; e.target.disabled = false;
  toast(`${read} added${dup ? `, ${dup} already in Books (skipped)` : ""}${bad.length ? `, ${bad.length} not taken: ${bad.join("; ")}` : ""}. Check them in To do.`); bkTab("todo");
});
function bkReports(){
  const r = BK.rep, out = BK.d.rep;
  const types = [["pl","Profit and loss"],["bs","Balance sheet"],["tb","Trial balance"],["cash","Cash flow"],["bva","Actual against budget"],["gl","General ledger (one account)"],["tax","Corporate tax estimate"]];
  return `<div class="panel"><div class="row" style="flex-wrap:wrap"><label class="f" for="bk_rt"><span class="flab">Report${bkQ("rtype")}</span><select id="bk_rt">${types.map(([k, l]) => `<option value="${k}" ${r.type === k ? "selected" : ""}>${l}</option>`).join("")}</select></label>
    <label class="f" for="bk_rf"><span class="flab">From${bkQ("rf")}</span><input type="date" id="bk_rf" value="${esc(r.from || "")}"></label><label class="f" for="bk_rto"><span class="flab">To${bkQ("rto")}</span><input type="date" id="bk_rto" value="${esc(r.to || "")}"></label>${r.type === "gl" ? `<label class="f" for="bk_ra"><span class="flab">Account${bkQ("gla")}</span>${bkAccSel("bk_ra", r.account || "1000")}</label>` : ""}
    <button class="btn primary" type="button" data-bk="rep">Show</button>${BK.role !== "bookkeeper" ? `<button class="btn" type="button" data-bk="repCsv">Download CSV</button>` : ""}</div><p class="small muted">Empty dates mean this financial year to today.</p></div>
  ${out ? `<div class="panel tbl">${bkRepHtml(out.type, out.report)}</div>` : ""}`;
}
function bkRows(xs){ return xs.map(x => `<tr><td>${esc(x.code || "")} ${esc(x.name)}</td><td class="n">${bkMoney(x.amount)}</td></tr>`).join(""); }
function bkRepHtml(type, o){
  if (type === "pl") return `<h2>Profit and loss ${esc(o.from)} to ${esc(o.to)}</h2><table><tbody><tr><th scope=row colspan=2>Income</th></tr>${bkRows(o.income)}<tr><td><b>Total income</b></td><td class="n"><b>${bkMoney(o.totalIncome)}</b></td></tr>
    <tr><th scope=row colspan=2>Costs</th></tr>${bkRows(o.expenses)}<tr><td><b>Gross profit</b> (revenue less cost of sales: commission, supervisor reward and introducer fees)</td><td class="n">${bkMoney(o.grossProfit)}</td></tr><tr><td><b>Profit before tax</b></td><td class="n">${bkMoney(o.profitBeforeTax)}</td></tr><tr><td><b>Profit</b></td><td class="n"><b>${bkMoney(o.profit)}</b></td></tr></tbody></table>`;
  if (type === "bs") return `<h2>Balance sheet at ${esc(o.at)}</h2><table><tbody><tr><th scope=row colspan=2>Assets</th></tr>${bkRows(o.assets)}<tr><td><b>Total assets</b></td><td class="n"><b>${bkMoney(o.totalAssets)}</b></td></tr>
    <tr><th scope=row colspan=2>Liabilities</th></tr>${bkRows(o.liabilities)}<tr><td><b>Total liabilities</b></td><td class="n">${bkMoney(o.totalLiabilities)}</td></tr><tr><th scope=row colspan=2>Equity</th></tr>${bkRows(o.equity)}
    <tr><td>Profit of earlier years</td><td class="n">${bkMoney(o.earlierProfit)}</td></tr><tr><td>Profit this year</td><td class="n">${bkMoney(o.yearProfit)}</td></tr><tr><td><b>Total equity</b></td><td class="n"><b>${bkMoney(o.totalEquity)}</b></td></tr></tbody></table><p class="small ${o.balanced ? "muted" : ""}">${o.balanced ? "Assets equal liabilities plus equity." : "Does not balance: check Advice."}</p>`;
  if (type === "tb") return `<h2>Trial balance</h2><table><thead><tr><th scope=col>Account</th><th scope=col class="n">Debit</th><th scope=col class="n">Credit</th></tr></thead><tbody>${o.rows.map(x => `<tr><td>${esc(x.code)} ${esc(x.name)}</td><td class="n">${x.debit ? bkMoney(x.debit) : ""}</td><td class="n">${x.credit ? bkMoney(x.credit) : ""}</td></tr>`).join("")}<tr><td><b>Total</b></td><td class="n"><b>${bkMoney(o.debit)}</b></td><td class="n"><b>${bkMoney(o.credit)}</b></td></tr></tbody></table>`;
  if (type === "cash") return `<h2>Cash flow ${esc(o.from)} to ${esc(o.to)}</h2><table><tbody><tr><td>Opening cash</td><td class="n">${bkMoney(o.opening)}</td></tr>${o.groups.map(g => `<tr><td>${esc(g.name)}</td><td class="n">${bkMoney(g.amount)}</td></tr>`).join("")}<tr><td><b>Closing cash</b></td><td class="n"><b>${bkMoney(o.closing)}</b></td></tr></tbody></table><p class="small muted">Includes the client payment account.</p>`;
  if (type === "bva") return `<h2>Actual against budget ${esc(o.from)} to ${esc(o.to)}</h2><table><thead><tr><th scope=col>Account</th><th scope=col class="n">Actual</th><th scope=col class="n">Budget</th><th scope=col class="n">Difference</th></tr></thead><tbody>${o.rows.map(x => `<tr><td>${esc(x.code)} ${esc(x.name)}</td><td class="n">${bkMoney(x.actual)}</td><td class="n">${bkMoney(x.budget)}</td><td class="n">${bkMoney(x.diff)}${x.pct != null ? ` (${x.pct}%)` : ""}</td></tr>`).join("")}<tr><td><b>Profit</b></td><td class="n"><b>${bkMoney(o.profitActual)}</b></td><td class="n"><b>${bkMoney(o.profitBudget)}</b></td><td class="n">${bkMoney(o.profitActual - o.profitBudget)}</td></tr></tbody></table>`;
  if (type === "gl") return `<h2>General ledger: ${esc(o.account)}</h2><table><thead><tr><th scope=col>Date</th><th scope=col>Entry</th><th scope=col>What</th><th scope=col class="n">Debit</th><th scope=col class="n">Credit</th><th scope=col class="n">Balance</th></tr></thead><tbody><tr><td colspan=5>Opening</td><td class="n">${bkMoney(o.opening)}</td></tr>${o.rows.map(x => `<tr><td>${esc(x.date)}</td><td class="mono">${x.entry}</td><td>${esc(x.memo)}</td><td class="n">${x.debit ? bkMoney(x.debit) : ""}</td><td class="n">${x.credit ? bkMoney(x.credit) : ""}</td><td class="n">${bkMoney(x.balance)}</td></tr>`).join("")}</tbody></table>`;
  if (type === "tax") return `<h2>Corporate tax estimate, financial year ${esc(o.fy.first ? o.fy.incorporated : o.fy.start)} to ${esc(o.fy.end)}</h2>${o.fy.first ? `<p class="small muted">Includes the costs paid for the company before incorporation, from ${esc(o.fy.start)}.</p>` : ""}${o.estimate ? `<table><tbody><tr><td>Profit before tax</td><td class="n">${bkMoney(o.profitBeforeTaxUsd)}</td></tr><tr><td>In Singapore dollars at ${o.sgdPerUsd}</td><td class="n">S$${Math.round(o.estimate.chargeable).toLocaleString("en-US")}</td></tr><tr><td>Exempt (${esc(o.estimate.scheme)})</td><td class="n">S$${Math.round(o.estimate.exempt).toLocaleString("en-US")}</td></tr><tr><td>Tax at 17%</td><td class="n">S$${Math.round(o.estimate.grossTax).toLocaleString("en-US")}</td></tr><tr><td>Rebate</td><td class="n">S$${Math.round(o.estimate.rebate).toLocaleString("en-US")}</td></tr><tr><td><b>Estimated tax</b> (effective ${o.estimate.effectiveRate}%)</td><td class="n"><b>S$${Math.round(o.estimate.tax).toLocaleString("en-US")}</b></td></tr></tbody></table>` : `<p class="small">Set the SGD per USD rate in Settings first.</p>`}<p class="small muted">${esc(o.note)} Rules checked ${esc(o.tax.checked)}: ${o.tax.sources.map(s => `<a href="${esc(s)}" target="_blank" rel="noopener noreferrer">source</a>`).join(", ")}.</p>`;
  return "";
}
function bkBudget(){
  const s = (BK.d.ov || {}).settings || {};
  return `<div class="panel" style="max-width:760px"><h2>Budget</h2><p class="small">Load the locked budget so every report and the advice compare actual with plan. Use the budget file Claude made from the locked budget model (Monthly USD sheet). It replaces the budget loaded before.</p>
    ${s.budgetLoaded ? `<p class="small muted">Loaded ${esc(String(s.budgetLoaded).slice(0, 10))} from ${esc(s.budgetSource || "")}.</p>` : `<p class="small muted">No budget loaded yet.</p>`}
    <div class="row" style="flex-wrap:wrap"><label class="f" for="bk_bm1"><span class="flab">Month 1 of the budget is${bkQ("bm1")}</span><input type="month" id="bk_bm1" value="2026-12"></label><label class="f" for="bk_bj"><span class="flab">Budget file (JSON)${bkQ("bj")}</span><input type="file" id="bk_bj" accept=".json,application/json"></label><button class="btn primary" type="button" data-bk="budImp">Load budget</button></div></div>`;
}
function bkAdvice(){
  const o = BK.d.ov || {advice: [], errors: []}, own = BK.role === "owner";
  return `<div class="panel"><h2>Advice</h2><p class="small muted">Suggestions only. Nothing here posts, pays, files or decides; each line says who decides. Tax and law: confirm with your accountant before acting.</p>${o.advice.map(bkAdv).join("") || `<p class="small">Nothing to suggest.</p>`}</div>
  ${o.errors.length ? `<div class="panel tbl"><h2>Money steps that did not post by themselves</h2><table><tbody>${o.errors.map(e => `<tr><td>${esc(String(e.at).slice(0, 16).replace("T", " "))}</td><td class="mono small">${esc(e.source)}</td><td>${esc(e.message)}</td><td>${own ? `<button class="btn small" type="button" data-bk="errOk" data-id="${e.id}">Done by hand</button>` : ""}</td></tr>`).join("")}</tbody></table></div>` : ""}
  ${own ? `<div class="panel"><h2>AI review</h2><p class="small">A second opinion on value and tax efficiency from the AI. It sees only the totals per account: no names, notes, trips or bank text. It cannot change anything. Each review costs a few cents and counts against the monthly Books AI budget in Settings.</p>
    <div class="row"><button class="btn" type="button" data-bk="ai">Ask for a review</button></div>${BK.d.ai ? `<div class="note"><p class="small muted">Spent this month: USD ${BK.d.ai.spentUsd} of ${BK.d.ai.capUsd}</p><div style="white-space:pre-wrap">${esc(BK.d.ai.text)}</div></div>` : ""}</div>` : ""}`;
}
function bkSettings(){
  const s = BK.d.set || {}, own = BK.role === "owner", k = BK.d.keys || {rows: []}, mem = BK.d.mem || {rows: []};
  return `<div class="grid2"><div class="stack">
    <div class="panel"><h2>Company</h2>${s.incorporated ? `<table class="small"><tbody>
      <tr><td>Name${bkQ("coName")}</td><td>Arche Aviation Pte. Ltd., trading as Archē Executive</td></tr>
      <tr><td>Incorporated${bkQ("coInc")}</td><td>${esc(s.incorporated)} · ${esc(s.type || "")}</td></tr>
      <tr><td>Registered office${bkQ("coAddr")}</td><td>${esc(s.registeredOffice || "")}</td></tr>
      <tr><td>Business activities${bkQ("coSsic")}</td><td>${esc(s.ssic || "")}</td></tr>
      <tr><td>Share capital${bkQ("coCap")}</td><td>${s.shareCapital ? `Issued ${esc(s.shareCapital.currency)} ${esc(s.shareCapital.issued)}, paid-up ${esc(s.shareCapital.currency)} ${esc(s.shareCapital.paidUp)}, ${esc(s.shareCapital.shares)} ${esc(String(s.shareCapital.type || "").toLowerCase())} shares, ${esc(s.shareCapital.holder || "")}` : ""}</td></tr>
      <tr><td>First financial year${bkQ("coFy")}</td><td>${esc(s.incorporated)} to ${esc(s.fyEnd || "")}${s.preIncorporationFrom ? `, with the costs paid for the company before incorporation from ${esc(s.preIncorporationFrom)}` : ""}</td></tr></tbody></table><p class="small muted">From ${esc(s.source || "the ACRA business profile")}.</p>` : ""}${own ? `
      <label class="f" for="bk_fye"><span class="flab">Financial year end (a date)${bkQ("fye")}</span><input type="date" id="bk_fye" value="${esc(s.fyEnd || "")}"></label>
      <label class="f" for="bk_uen"><span class="flab">UEN${bkQ("uen")}</span><input id="bk_uen" value="${esc(s.uen || "")}" maxlength="12"></label>
      <div class="row"><label class="f" for="bk_fx"><span class="flab">SGD per USD${bkQ("fx")}</span><input id="bk_fx" inputmode="decimal" value="${esc(s.sgdPerUsd || "")}" style="max-width:110px"></label><label class="f" for="bk_fxd"><span class="flab">Rate date and source${bkQ("fxd")}</span><input id="bk_fxd" value="${esc(s.sgdRateDate || "")}" placeholder="e.g. MAS, 2026-11-30"></label></div>
      <div class="row"><label class="f" for="bk_ya"><span class="flab">Year of assessment${bkQ("ya")}</span><input id="bk_ya" inputmode="numeric" value="${esc(s.ya || "")}" style="max-width:90px"></label><label class="f" for="bk_yai"><span class="flab">Which YA of the company (1 = first)${bkQ("yai")}</span><input id="bk_yai" inputmode="numeric" value="${esc(s.yaIndex || 1)}" style="max-width:70px"></label></div>
      <label class="check" for="bk_gst"><input type="checkbox" id="bk_gst" ${s.gstRegistered ? "checked" : ""}><span>Registered for GST</span>${bkQ("gst")}</label>
      <label class="f" for="bk_aic"><span class="flab">Books AI budget a month (USD)${bkQ("aic")}</span><input id="bk_aic" inputmode="decimal" value="${esc(s.aiCapUsd ?? 5)}" style="max-width:90px"></label>
      <div class="row"><button class="btn primary" type="button" data-bk="setSave">Save</button></div>` : `<p class="small">Year end ${esc(s.fyEnd || "not set")} · UEN ${esc(s.uen || "–")} · GST ${s.gstRegistered ? "registered" : "not registered"}</p>`}</div>
    <div class="panel"><h2>Your second step</h2><table><tbody>${k.rows.map(x => `<tr><td>${esc(x.name || "Passkey")}</td><td class="small muted">added ${esc(String(x.created_at).slice(0, 10))}${x.last_used ? ", used " + esc(String(x.last_used).slice(0, 10)) : ""}</td><td><button class="btn small" type="button" data-bk="pkDel" data-id="${esc(x.id)}">Remove</button></td></tr>`).join("")}
      <tr><td>Authenticator app</td><td class="small muted">${k.totp ? "set up" : "not set up"}</td><td>${k.totp ? "" : `<button class="btn small" type="button" data-bk="totpStart">Set up</button>`}</td></tr></tbody></table>
      <div class="row"><button class="btn small" type="button" data-bk="addPk">Add a passkey on this device</button></div><div id="bkTotp"></div>
      <p class="small muted">Keep at least two: a passkey on your phone and the authenticator app, so losing one device never locks you out.</p></div>
    ${own ? `<div class="panel"><h2>Close a period</h2><p class="small">Once your accountant has finished a month or a year, close it: nothing can then be posted or undone with a date up to that day, so filed figures cannot move. ${s.lockedUntil ? `<b>Closed up to ${esc(s.lockedUntil)}.</b>` : "Nothing is closed yet."}</p>
      <div class="row" style="flex-wrap:wrap"><label class="f" for="bk_lk"><span class="flab">Closed up to${bkQ("lk")}</span><input type="date" id="bk_lk" value="${esc(s.lockedUntil || "")}"></label><button class="btn small" type="button" data-bk="lockSave">Save</button>${s.lockedUntil ? `<button class="btn small" type="button" data-bk="lockOpen">Reopen</button>` : ""}</div></div>` : ""}
    <div class="panel"><h2>Ledger check</h2><p class="small">Every entry carries the fingerprint of the one before it. Checking recomputes them all.</p><div class="row"><button class="btn small" type="button" data-bk="verify">Check the ledger</button></div></div>
  </div><div class="stack">
    ${own ? `<div class="panel"><h2>People with access</h2><p class="small">Owners are set in Vercel (BOOKS_OWNERS), not here, so nobody can make themselves an owner from the portal. Share the books with your bookkeeper or accountant: they need a portal sign-in first, and their own passkey or authenticator code. Accountants read, export and draft; bookkeepers read, draft and import bank statements; only owners post.</p>
      <table><tbody>${mem.rows.map(m => `<tr><td>${esc(m.email)}</td><td>${esc(m.role)}</td><td>${m.active ? `<button class="btn small danger" type="button" data-bk="memEnd" data-id="${esc(m.user_id)}">End access</button>` : `<span class="small muted">ended ${esc(String(m.ended_at || "").slice(0, 10))}</span>`}</td></tr>`).join("") || `<tr><td class="small muted">Only the owners.</td></tr>`}</tbody></table>
      <div class="row" style="flex-wrap:wrap"><label class="f" for="bk_me"><span class="flab">Their portal email${bkQ("mem")}</span><input id="bk_me" type="email"></label><label class="f" for="bk_mr"><span class="flab">Role${bkQ("mrole")}</span><select id="bk_mr"><option value="accountant">Accountant</option><option value="bookkeeper">Bookkeeper</option></select></label><button class="btn small" type="button" data-bk="memAdd">Give access</button></div></div>
    <div class="panel tbl"><h2>Books log</h2><table><tbody>${(BK.d.log || []).slice(0, 60).map(x => `<tr><td class="small">${esc(String(x.at).slice(0, 16).replace("T", " "))}</td><td>${esc(x.action)}</td><td class="small muted">${esc(x.user_id === S.uid ? "you" : String(x.user_id || "").slice(0, 8))}</td></tr>`).join("")}</tbody></table><p class="small muted">Every opening, report, export and change is logged and cannot be edited.</p></div>` : ""}
  </div></div>`;
}

// ---------- second step: passkey and authenticator app ----------
async function bkAddPasskey(){
  try {
    const o = await bkApi({mode: "regOptions"});
    const cred = await navigator.credentials.create({publicKey: {challenge: bkUnB64(o.challenge), rp: o.rp, user: {...o.user, id: bkUnB64(o.user.id)}, pubKeyCredParams: o.pubKeyCredParams,
      authenticatorSelection: o.authenticatorSelection, attestation: "none", timeout: o.timeout, excludeCredentials: (o.excludeCredentials || []).map(c => ({...c, id: bkUnB64(c.id)}))}});
    const r = cred.response; if (!r.getPublicKey || !r.getPublicKey()) { toast("This browser cannot set up passkeys for Books. Use the authenticator app."); return; }
    const name = /iPhone|iPad/.test(navigator.userAgent) ? "iPhone or iPad" : /Mac/.test(navigator.userAgent) ? "Mac" : /Android/.test(navigator.userAgent) ? "Android" : "This device";
    const v = await bkApi({mode: "regVerify", challenge: o.challenge, id: cred.id, clientDataJSON: bkB64(r.clientDataJSON), authenticatorData: bkB64(r.getAuthenticatorData()), publicKey: bkB64(r.getPublicKey()), alg: r.getPublicKeyAlgorithm(), name});
    if (v.session) { BK.sess = v.session; BK.unlocked = true; }
    toast("Passkey saved."); await bkStatus(); bkTab(BK.unlocked ? (BK.tab === "settings" ? "settings" : "overview") : BK.tab);
  } catch(e){ toast(e.name === "NotAllowedError" ? "Cancelled." : e.message); }
}
async function bkUnlockPasskey(){
  try {
    const o = await bkApi({mode: "unlockOptions"});
    const a = await navigator.credentials.get({publicKey: {challenge: bkUnB64(o.challenge), rpId: o.rpId, allowCredentials: o.allowCredentials.map(c => ({...c, id: bkUnB64(c.id)})), userVerification: "required", timeout: o.timeout}});
    const r = a.response, v = await bkApi({mode: "unlockPasskey", challenge: o.challenge, id: a.id, clientDataJSON: bkB64(r.clientDataJSON), authenticatorData: bkB64(r.authenticatorData), signature: bkB64(r.signature)});
    BK.sess = v.session; BK.unlocked = true; bkTab("todo");
  } catch(e){ toast(e.name === "NotAllowedError" ? "Cancelled." : e.message); }
}
async function bkUnlockTotp(){
  try {
    const code = (($("bk_code") || {}).value || "").trim(); if (!/^\d{6}$/.test(code)) { toast("Enter the 6-digit code."); return; }
    const f = await window.__sb.auth.mfa.listFactors(); const tf = ((f.data || {}).totp || []).find(x => x.status === "verified"); if (!tf) { toast("No authenticator app set up."); return; }
    const r = await window.__sb.auth.mfa.challengeAndVerify({factorId: tf.id, code}); if (r.error) { toast("That code was not accepted."); return; }
    const v = await bkApi({mode: "unlockTotp"}); BK.sess = v.session; BK.unlocked = true; bkTab("todo");
  } catch(e){ toast(e.message); }
}
async function bkTotpStart(){
  try {
    const e = await window.__sb.auth.mfa.enroll({factorType: "totp", friendlyName: "Archē Books " + new Date().toISOString().slice(0, 10)});
    if (e.error) { toast(e.error.message); return; }
    BK.totpId = e.data.id;
    const box = $("bkTotp"); if (box) box.innerHTML = `<div class="note"><p class="small">Scan this with Google Authenticator, Microsoft Authenticator or 1Password, then enter the code it shows.</p>
      <img src="${esc(e.data.totp.qr_code)}" alt="QR code for the authenticator app" width="180" height="180" style="background:#fff;padding:6px"><p class="small muted">Or type the key: <span class="mono">${esc(e.data.totp.secret)}</span></p>
      <label class="f" for="bk_tc"><span class="flab">Code${bkQ("tc")}</span><input id="bk_tc" inputmode="numeric" maxlength="6" style="max-width:120px"></label><button class="btn small primary" type="button" data-bk="totpVerify">Confirm</button></div>`;
  } catch(e){ toast(e.message); }
}
async function bkTotpVerify(){
  try {
    const code = (($("bk_tc") || {}).value || "").trim(); const r = await window.__sb.auth.mfa.challengeAndVerify({factorId: BK.totpId, code});
    if (r.error) { toast("That code was not accepted."); return; }
    toast("Authenticator app set up."); const v = await bkApi({mode: "unlockTotp"}).catch(() => null); if (v && v.session) { BK.sess = v.session; BK.unlocked = true; }
    await bkStatus(); bkTab(BK.unlocked ? BK.tab : "overview");
  } catch(e){ toast(e.message); }
}

// a posting: if the checks find something, show it and wait for "post anyway"; otherwise done
async function bkSend(body, done, back){
  try { const r = await bkApi(body); toast(typeof done === "function" ? done(r) : done); BK.d.ov = null; return bkLoad(back || BK.tab); }
  catch(e){ if (e.warns) { BK.warn = {body, warns: e.warns, done, back}; render(); window.scrollTo && window.scrollTo(0, 0); return; } throw e; }
}
// ---------- actions ----------
function bkReadLines(){ BK.lines = BK.lines.map((l, i) => ({account: ($("bk_la" + i) || {}).value || l.account, debit: ($("bk_ld" + i) || {}).value ?? l.debit, credit: ($("bk_lc" + i) || {}).value ?? l.credit, memo: ($("bk_lm" + i) || {}).value ?? l.memo}));
  BK.ed = ($("bk_ed") || {}).value || BK.ed; BK.em = ($("bk_em") || {}).value ?? BK.em; }
function bkDownload(name, text){ const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], {type: "text/csv"})); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
document.addEventListener("input", e => { if (e.target.id && /^bk_l[dc]\d+$/.test(e.target.id)) { bkReadLines(); clearTimeout(bkReadLines.h); bkReadLines.h = setTimeout(() => { const f = document.activeElement && document.activeElement.id; render(); if (f && $(f)) { $(f).focus(); const v = $(f).value; $(f).setSelectionRange && $(f).setSelectionRange(v.length, v.length); } }, 400); } });
document.addEventListener("click", async e => {
  const b = e.target.closest && e.target.closest("[data-bk]"); if (!b || S.view !== "books") return;
  const a = b.dataset.bk, entry = () => { bkReadLines(); return {date: BK.ed || new Date().toISOString().slice(0, 10), memo: BK.em, lines: BK.lines.map(l => ({account: l.account, debit: +l.debit || 0, credit: +l.credit || 0, memo: l.memo || ""}))}; };
  try {
    if (a === "tab") return bkTab(b.dataset.t);
    if (a === "lock") return bkLock();
    if (a === "addPk") return bkAddPasskey();
    if (a === "unlockPk") return bkUnlockPasskey();
    if (a === "unlockTotp") return bkUnlockTotp();
    if (a === "totpStart") return bkTotpStart();
    if (a === "totpVerify") return bkTotpVerify();
    if (a === "txFind") { BK.f = $("bk_f").value; BK.t = $("bk_t").value; BK.q = $("bk_q").value; BK.fa = $("bk_fa").value; return bkLoad("tx"); }
    if (a === "rev") { BK.revAsk = +b.dataset.id; return render(); }
    if (a === "revNo") { BK.revAsk = null; return render(); }
    if (a === "revYes") { const r = await bkApi({mode: "reverse", id: +b.dataset.id}); BK.revAsk = null; toast("Undone." + (r.reopened ? " The bank line is back in To do." : "")); return bkLoad("tx"); }
    if (a === "lineAdd") { bkReadLines(); BK.lines.push({account: "", debit: "", credit: ""}); return render(); }
    if (a === "lineDel") { bkReadLines(); BK.lines.splice(+b.dataset.i, 1); return render(); }
    if (a === "tmpl") { const t = {capital: [["1000", "debit"], ["3000", "credit"], "Share capital paid in"], cost: [["5900", "debit"], ["1000", "credit"], "Cost paid from the bank"], dividend: [["3300", "debit"], ["2600", "credit"], "Dividend declared by directors' resolution"]}[b.dataset.k];
      BK.lines = [{account: t[0][0], debit: "", credit: ""}, {account: t[1][0], debit: "", credit: ""}]; BK.em = t[2]; return render(); }
    if (a === "post") return bkSend({mode: "post", entry: entry()}, r => { BK.lines = [{account: "", debit: "", credit: ""}, {account: "", debit: "", credit: ""}]; BK.em = ""; return "Entry " + r.id + " posted."; }, "entry");
    if (a === "draft") { await bkApi({mode: "draft", entry: entry()}); toast("Draft saved for an owner to post."); BK.lines = [{account: "", debit: "", credit: ""}, {account: "", debit: "", credit: ""}]; BK.em = ""; return bkLoad("entry"); }
    if (a === "dPost" || a === "dRej") return bkSend({mode: "decideDraft", id: b.dataset.id, decision: a === "dPost" ? "post" : "reject"}, () => a === "dPost" ? "Posted." : "Rejected.", b.dataset.back || "entry");
    if (a === "bankAll") { BK.allBank = b.checked; return bkLoad("bank"); }
    if (a === "bankImp") { const f = ($("bk_bf").files || [])[0]; if (!f) { toast("Choose the CSV file."); return; } BK.ba = $("bk_ba").value; if (!BK.ba) { toast("Choose the account."); return; }
      const r = await bkApi({mode: "bankImport", account: BK.ba, csv: await f.text()}); toast(`${r.lines} lines read: ${r.added || 0} new, ${(r.matched || 0) + (r.posted || 0)} done by themselves, ${r.suggested || 0} in To do.`); return bkLoad("bank"); }
    if (a === "match") { const id = b.dataset.id, k = id.slice(0, 12), link = b.dataset.link, ent = link ? +($("bk_me" + k) || {}).value || 0 : 0, counter = link ? "" : ($("bk_m" + k) || {}).value;
      if (link && !ent) { toast("Give the entry number that already holds it."); return; }
      if (!link && !counter) { toast("Choose what it was for."); return; }
      return bkSend({mode: "bankMatch", id, entry: ent || undefined, counter: counter || undefined, always: !link && !!($("bk_al" + k) || {}).checked}, r => (r.rule ? "Done. Next time it goes there by itself." : "Done: entry " + r.id + "."), "todo"); }
    if (a === "linkE") return bkSend({mode: "bankMatch", id: b.dataset.id, entry: +b.dataset.e}, () => "Linked.", "todo");
    if (a === "payBill") return bkSend({mode: "bankMatch", id: b.dataset.id, receipt: b.dataset.r}, () => "Bill marked as paid.", "todo");
    if (a === "confirm") { const w = BK.warn; BK.warn = null; return bkSend({...w.body, confirm: true}, w.done, w.back); }
    if (a === "unconfirm") { BK.warn = null; return render(); }
    if (a === "sync") { b.disabled = true; const r = await bkApi({mode: "bankSync"}); const n = r.accounts.reduce((s, x) => s + (x.added || 0), 0); toast(n ? n + " new bank lines; " + r.accounts.reduce((s, x) => s + (x.posted || 0) + (x.matched || 0), 0) + " done by themselves." : "No new bank lines."); return bkLoad(BK.tab); }
    if (a === "recOpen") { const r = await bkApi({mode: "receiptFile", id: b.dataset.id}); window.open(r.url, "_blank", "noopener"); return; }
    if (a === "recPost") { const id = b.dataset.id, k = id.slice(0, 8), v = x => ($(x + k) || {}).value;
      if (!v("bk_rw")) { toast("Choose who paid it: the company or you personally."); return; }
      return bkSend({mode: "receiptPost", id, fields: {supplier: v("bk_rs"), date: v("bk_rd"), total: +String(v("bk_rt") || "").replace(/[, ]/g, ""), currency: v("bk_rc"), gst: +String(v("bk_rg") || 0).replace(/[, ]/g, "") || 0, account: v("bk_ra"), paidPersonally: v("bk_rw") === "me"}}, r => "In the books: entry " + r.id + ".", "todo"); }
    if (a === "regNoteOk") { BK.regNote = ""; render(); return; }
    if (a === "recPostAll") { const ids = [...document.querySelectorAll(".bk_pa:checked")].map(x => x.value); if (!ids.length) { toast("Tick the receipts to post."); return; }
      b.disabled = true; const r = await bkApi({mode: "receiptPostAll", ids}); toast(`${r.posted} posted.${r.held.length ? ` ${r.held.length} held back with the reason; check them one by one.` : ""}`); BK.d.ov = null; return bkLoad("todo"); }
    if (a === "recRej") { await bkApi({mode: "receiptReject", id: b.dataset.id}); toast("Set aside as not a company cost."); return bkLoad("todo"); }
    if (a === "ruleEnd") { await bkApi({mode: "rules", end: b.dataset.id}); toast("Rule stopped. What it posted stays."); return bkLoad("bank"); }
    if (a === "ruleAsk") { BK.undoAsk = b.dataset.id; return render(); }
    if (a === "ruleKeep") { BK.undoAsk = null; return render(); }
    if (a === "ruleUndo") { const r = await bkApi({mode: "rules", undo: b.dataset.id}); BK.undoAsk = null; toast(r.reversed + " entries undone; their lines are back in To do."); return bkLoad("bank"); }
    if (a === "repSave") { const e1 = entry(); await bkApi({mode: "recurring", save: {memo: e1.memo, lines: e1.lines, start: e1.date, every: $("bk_rpe").value, end: $("bk_rpu").value || undefined}}); toast("It will come up as a draft on that day."); return bkLoad("entry"); }
    if (a === "repEnd") { await bkApi({mode: "recurring", end: b.dataset.id}); toast("Stopped."); return bkLoad("entry"); }
    if (a === "lockSave" || a === "lockOpen") { const r = await bkApi({mode: "lockPeriod", until: a === "lockOpen" ? null : $("bk_lk").value}); toast(r.lockedUntil ? "Closed up to " + r.lockedUntil + "." : "Reopened."); return bkLoad("settings"); }
    if (a === "rep" || a === "repCsv") { BK.rep = {type: $("bk_rt").value, from: $("bk_rf").value, to: $("bk_rto").value, account: ($("bk_ra") || {}).value};
      const r = await bkApi({mode: "report", ...BK.rep, from: BK.rep.from || undefined, to: BK.rep.to || undefined, csv: a === "repCsv"}); if (a === "repCsv") { bkDownload(r.filename, r.csv); return; } BK.d.rep = r; return render(); }
    if (a === "budImp") { const f = ($("bk_bj").files || [])[0], m1 = $("bk_bm1").value; if (!f || !m1) { toast("Choose the budget file and month 1."); return; }
      const j = JSON.parse(await f.text()), start = new Date(m1 + "-01T00:00:00Z");
      const rows = (j.rows || []).map(r => { const d = new Date(start); d.setUTCMonth(d.getUTCMonth() + (+r.m - 1)); return {month: d.toISOString().slice(0, 10), account: r.account, amount: r.amount}; });
      const r = await bkApi({mode: "budgetImport", rows, version: j.version || "locked", source: (j.source || f.name) + ", month 1 = " + m1}); toast(r.lines + " budget lines loaded."); return bkLoad("overview").then(() => { BK.tab = "budget"; render(); }); }
    if (a === "errOk") { await bkApi({mode: "resolveError", id: +b.dataset.id}); return bkLoad(b.dataset.back || "advice"); }
    if (a === "ai") { b.disabled = true; BK.d.ai = await bkApi({mode: "aiReview"}); return render(); }
    if (a === "setSave") { await bkApi({mode: "settings", set: {fyEnd: $("bk_fye").value, uen: $("bk_uen").value, sgdPerUsd: $("bk_fx").value, sgdRateDate: $("bk_fxd").value, ya: $("bk_ya").value, yaIndex: $("bk_yai").value, gstRegistered: $("bk_gst").checked, aiCapUsd: $("bk_aic").value}}); toast("Saved."); return bkLoad("settings"); }
    if (a === "pkDel") { await bkApi({mode: "passkeys", remove: b.dataset.id}); toast("Passkey removed."); return bkLoad("settings"); }
    if (a === "memAdd") { await bkApi({mode: "members", add: {email: $("bk_me").value, role: $("bk_mr").value}}); toast("Access given. They unlock with their own second step."); return bkLoad("settings"); }
    if (a === "memEnd") { await bkApi({mode: "members", end: b.dataset.id}); toast("Access ended."); return bkLoad("settings"); }
    if (a === "verify") { const r = await bkApi({mode: "verify"}); toast(r.ok ? "Ledger intact: every entry matches its fingerprint." : "Ledger changed outside the portal at entry " + ((r.bad || [])[0] || {}).bad_id + "."); return; }
  } catch(err){ toast(err.message); b.disabled = false; }
});
