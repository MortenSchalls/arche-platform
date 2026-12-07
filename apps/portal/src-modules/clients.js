/* ---------- My clients: clients who asked us to keep their details (Morten, 7 Dec 2026: "ok to your suggestion"; manual 12.5, Appendix H) ----------
   A client may tick, on the website's quote form, "Keep my details so Archē can offer me future trips by email, phone or
   WhatsApp. I can opt out at any time." (never ticked for them), or give the same consent to the broker in writing. The
   consent and its date travel with the enquiry to the trip (client.keep). My clients lists the clients of the broker's own
   trips who gave it (the Director sees all), with the date as the evidence. Opted out removes it at once from every trip of
   that client and keeps only a one-way code; the contacts sweep removes it 12 months after the last contact. Never in
   Prospects (organisations and business contacts only). */
(function(){
  const KEEP_TEXT = "Keep my details so Archē can offer me future trips by email, phone or WhatsApp. I can opt out at any time.";
  window.KEEP_TEXT = KEEP_TEXT;
  const DAY = 864e5, YEAR = 365 * DAY;
  if (typeof FIELD_HELP === "object") Object.assign(FIELD_HELP, {
    e_keep: "Tick only if the client agreed, in writing, to be offered future trips by email, phone or WhatsApp (the website's quote form tick counts). Untick if they opt out.",
  });
  const lastContact = t => [t.d.updated, t.d.contactedAt, (t.st || {}).flownDate, ((t.d.client || {}).keep || {}).at].filter(Boolean).sort().pop() || "";
  /* the trip editor: the consent on the Client screen */
  const _open = openEditor;
  openEditor = function(t){
    const r = _open.apply(this, arguments);
    try {
      const grid = document.querySelector("#edForm .fgrid"); if (grid && !$("e_keep")) {
        const k = (((t && t.d) || {}).client || {}).keep || null;
        const lab = document.createElement("label"); lab.className = "check"; lab.htmlFor = "e_keep"; lab.style.gridColumn = "1 / -1";
        lab.innerHTML = `<input type="checkbox" id="e_keep" data-keep='${esc(JSON.stringify(k || null))}' ${k ? "checked" : ""}><span>The client agreed in writing to be offered future trips (My clients)${k ? ` <span class="small muted">· since ${esc(fmtD(k.at))}, ${esc(k.how || "")}</span>` : ""}</span>`;
        grid.appendChild(lab);
      }
    } catch(e){}
    return r;
  };
  const _tc = window.tcBeforeSave;
  window.tcBeforeSave = async function(body, ids){
    if (typeof _tc === "function") await _tc(body, ids);
    const el = $("e_keep"); if (!el || !body.client) return;
    let prev = null; try { prev = JSON.parse(el.dataset.keep || "null"); } catch(e){}
    if (el.checked) body.client.keep = prev || {at: now(), how: "written consent recorded by the broker", by: S.uid, text: KEEP_TEXT};
    else if (prev) { delete body.client.keep; body.client.keepOff = {at: now(), by: S.uid}; }
  };

  /* My clients */
  const isDir = () => !!S.isOwner && acting() === "owner" && !S.preview;
  const member = () => ["owner", "ops", "broker"].includes(acting()) && !S.preview;
  function clientRows(){
    const by = {};
    for (const t of allTrips()) {
      if (!isDir() && t.bid !== S.uid) continue;
      const c = t.d.client || {}; if (!c.keep) continue;
      const lc = lastContact(t); if (lc && Date.now() - Date.parse(lc) >= YEAR) continue;   // 12 months after the last contact: the sweep removes it
      const key = (c.email || c.phone || c.name || "").toLowerCase().trim(); if (!key) continue;
      const cur = by[key] || (by[key] = {key, name: c.name, company: c.company, email: c.email, phone: c.phone, since: c.keep.at, how: c.keep.how, last: "", trips: [], brokers: new Set()});
      cur.trips.push(t); cur.brokers.add(t.bid); if (lc > cur.last) cur.last = lc; if (c.keep.at < cur.since) cur.since = c.keep.at;
    }
    return Object.values(by).sort((a, b) => b.last.localeCompare(a.last));
  }
  window.myClients = clientRows;
  function vClients(){
    if (!member()) return "";
    const R = clientRows();
    return `<div class="head"><h1>${isDir() ? "Clients" : "My clients"}</h1></div>
      <p class="small muted">Clients of ${isDir() ? "all trips" : "your own trips"} who agreed to be offered future trips by email, phone or WhatsApp, with the date they agreed (the website's quote form tick, or their written consent you recorded on the trip). Only these may get offers from us. If one asks to stop, press Opted out: it is removed at once. Each drops off 12 months after the last contact.</p>
      <div class="panel">${R.length ? `<div class="tbl"><table class="small"><thead><tr><th scope=col>Client</th><th scope=col>Email and phone</th><th scope=col>Agreed</th><th scope=col>Last contact</th>${isDir() ? "<th scope=col>Broker</th>" : ""}<th scope=col></th></tr></thead><tbody>${R.map(c => `<tr><td>${esc(c.name || "")}${c.company ? `<br><span class="muted">${esc(c.company)}</span>` : ""}</td><td>${esc(c.email || "")}${c.phone ? `<br>${esc(c.phone)}` : ""}</td><td>${esc(fmtD(c.since))}<br><span class="muted">${esc(c.how || "")}</span></td><td>${esc(fmtD(c.last))}<br><span class="muted">${c.trips.length} trip${c.trips.length === 1 ? "" : "s"}</span></td>${isDir() ? `<td>${[...c.brokers].map(b => esc(nm(b))).join(", ")}</td>` : ""}<td><button class="btn small" type="button" data-cl="out|${esc(c.key)}">Opted out</button></td></tr>`).join("")}</tbody></table></div>` : `<p class="muted">None yet. When a client ticks "Keep my details" on the quote form, or agrees in writing and you tick it on the trip, they appear here.</p>`}</div>`;
  }
  window.vClients = vClients;
  const _nav = navItems;
  navItems = function(){
    const items = _nav(); if (!items.length || items.some(x => x[0] === "myclients") || !member()) return items;
    const i = items.findIndex(x => x[0] === "leads" || x[0] === "prospects");
    items.splice(i < 0 ? items.length : i + 1, 0, ["myclients", isDir() ? "Clients" : "My clients"]); return items;
  };
  document.addEventListener("click", async e => {
    const b = e.target.closest && e.target.closest("[data-cl]"); if (!b || !member()) return;
    const [a, key] = b.dataset.cl.split("|");
    if (a !== "out") return;
    const c = clientRows().find(x => x.key === key); if (!c) return;
    if (!confirm(`${c.name || "This client"} opted out: remove the consent from ${c.trips.length === 1 ? "their trip" : "all " + c.trips.length + " trips"} now? They get no more offers.`)) return;
    try {
      for (const t of c.trips) { const d = JSON.parse(JSON.stringify(t.d)); delete d.client.keep; d.client.keepOff = {at: now(), by: S.uid, why: "opted out"}; await S.db.collection(`desk/${t.bid}/deals`).doc(t.did).set(d); }
      if (typeof ctHashes === "function") for (const h of await ctHashes({email: c.email, name: c.name}, c.company || "")) await S.db.doc("optouts/" + h).set({at: now(), from: "client offers"});
      audit("Client opted out of offers", c.trips.map(t => t.did).join(", ")); toast("Removed. They get no more offers."); render();
    } catch(err){ toast("Could not save. Try again."); }
  });
})();
