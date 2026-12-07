/* ---------- Empty-leg alerts (Morten, 7 Dec 2026; website sign-up since 27 Oct 2026; manual 9.5, Appendix H) ----------
   Request first (Morten, 7 Dec 2026: "a reversed task, so we see the request and the broker search for the specific"):
   every sign-up from the website is a request on this list, with the routes the person flies. A broker takes a request,
   searches Avinode for empty legs on that route, and either records "Searched, nothing yet" (it comes up again the next day: empty legs change daily)
   or types in the leg found: the portal writes the email with an unsubscribe link, shows anyone else whose routes fit
   the same leg, and the broker checks it and presses Send. Brokers never see email addresses. Sign-ups are deleted 12
   months after sign-up, or at once on unsubscribe. Everything goes through /api/legs. */
(function(){
  const local = () => !window.__sb || !!window.__TEST_AS;
  async function lapi(body){
    const sess = (await window.__sb.auth.getSession()).data.session;
    const r = await fetch("/api/legs", {method: "POST", headers: {"content-type": "application/json", authorization: "Bearer " + ((sess || {}).access_token || "")}, body: JSON.stringify(body)});
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "Could not reach the alert list."); return j;
  }
  const A = () => S.legs || (S.legs = {});
  const member = () => ["owner", "ops", "broker"].includes(acting()) && !S.preview;
  const sgDay = t => new Date(t).toLocaleDateString("en-CA", {timeZone: "Asia/Singapore"});   // the day in Singapore, where Archē works
  const due = r => !r.searchedAt || sgDay(r.searchedAt) < sgDay(Date.now());   // daily: empty legs change every day (Morten, 7 Dec 2026)
  if (typeof FIELD_HELP === "object") Object.assign(FIELD_HELP, {
    lg_from: "Where the empty leg departs: a city or airport code. Several names may be given with / (Singapore / WSSL).",
    lg_to: "Where it arrives: a city or airport code, as above.",
    lg_date: "The day the operator has the leg flying.",
    lg_flex: "Optional: how much the time can move, as the operator states it (for example ± 1 day).",
    lg_ac: "Optional: the aircraft type, as the operator lists it.",
    lg_seats: "Optional: the most passengers the operator will take on this leg.",
    lg_note: "Optional: anything else the operator states. No price: the client asks for it by replying.",
  });
  async function load(){ try { A().list = (await lapi({act: "list"})).signups || []; A().err = ""; } catch(e){ A().list = A().list || []; A().err = e.message; } }

  function legForm(forId){
    const U = A(), m = U.matches;
    const f = (id, label, type, extra) => `<label class="f" for="${id}">${label}<input id="${id}" ${type ? `type="${type}"` : ""} ${extra || ""}></label>`;
    return `<div class="panel stack" id="lgForm"><h2 style="margin:0">${forId ? "The leg you found" : "Came across a leg? See who it fits"}</h2>
      <p class="small muted">Only what the operator lists. The email says the operator may change or cancel the leg and that every condition is confirmed in writing before booking; the price is on request.</p>
      <div class="fgrid">${f("lg_from", "From")}${f("lg_to", "To")}${f("lg_date", "Date", "date")}${f("lg_flex", "Flexibility")}${f("lg_ac", "Aircraft")}${f("lg_seats", "Seats", "number", 'min="0" max="19"')}</div>
      <label class="f" for="lg_note">Note<input id="lg_note"></label>
      <div class="row"><button class="btn" type="button" data-lg="find|${esc(forId || "")}">Find who fits</button>${forId ? `<button class="btn quiet" type="button" data-lg="cancel">Close</button>` : ""}</div>
      ${m ? `${m.length ? `<p class="small"><b>${m.length}</b> ${m.length === 1 ? "person fits" : "people fit"}. Both ends in their routes are ticked; tick the others only if the leg really suits them.</p>
        ${m.map(x => `<label class="check" style="align-items:flex-start"><input type="checkbox" data-lgt="${esc(x.id)}" ${U.tick[x.id] ? "checked" : ""}><span class="small">${x.id === forId ? "<b>Your request</b> · " : ""}${esc(x.route || "(no route given)")} <span class="muted">· ${x.fit === "both" ? "both ends" : x.fit === "one" ? "one end" : "the request you took"} · signed up ${esc(fmtD(x.at))}${x.lastSent ? " · last alert " + esc(fmtD(x.lastSent)) : ""}</span></span></label>`).join("")}
        <div class="row"><button class="btn" type="button" data-lg="preview">${U.preview ? "Hide the email" : "See the email"}</button><button class="btn primary" type="button" data-lg="send|${esc(forId || "")}">Send to ${Object.values(U.tick).filter(Boolean).length}</button></div>
        ${U.preview ? `<pre class="small" style="white-space:pre-wrap;border:1px solid var(--line,#d9dce1);padding:12px">Subject: ${esc(U.preview.subject)}\n\n${esc(U.preview.text)}</pre>` : ""}` : `<p class="small muted">Nobody's routes fit this leg.</p>`}` : ""}</div>`;
  }

  function vLegs(){
    if (!member()) return "";
    if (local()) return `<div class="panel"><h1>Empty-leg alerts</h1><p class="muted">Empty-leg alerts work in the live portal only: the test version has no sign-ups.</p></div>`;
    if (A().list === undefined) { load().then(() => render()); return `<div class="panel"><p class="muted">Loading the alert list…</p></div>`; }
    const L = A().list, U = A(), me = S.uid;
    const mine = L.filter(r => r.by === me), open = L.filter(r => !r.by), others = L.filter(r => r.by && r.by !== me);
    const card = r => `<div class="flag"><span class="sev ${r.by === me && due(r) ? "med" : "low"}" aria-hidden="true"></span><div style="flex:1;min-width:0">
      <p><b>Wants:</b> ${esc(r.route || "(no route given: any leg may suit)")}</p>
      <p class="small muted">${r.from === "quote form" ? "Ticked alerts on a quote request · " : ""}Signed up ${esc(fmtD(r.at))}${r.by ? ` · ${r.by === me ? "yours" : "with " + esc(r.byName || "another broker")}` : " · nobody has it yet"}${r.searchedAt ? " · last searched " + esc(fmtD(r.searchedAt)) : ""}${r.lastSent ? " · last alert " + esc(fmtD(r.lastSent)) : ""}${r.by === me && due(r) ? " · <b>search today</b>" : ""}</p>
      <div class="row" style="margin-top:6px">${!r.by ? `<button class="btn small primary" type="button" data-lg="take|${esc(r.id)}">Take this request</button>` : ""}
        ${r.by === me ? `<button class="btn small" type="button" data-lg="found|${esc(r.id)}">Found a leg</button><button class="btn small" type="button" data-lg="none|${esc(r.id)}">Searched, nothing yet</button><button class="btn small quiet" type="button" data-lg="release|${esc(r.id)}">Give it back</button>` : ""}
        ${r.by && r.by !== me && S.isOwner && acting() === "owner" ? `<button class="btn small quiet" type="button" data-lg="release|${esc(r.id)}">Take it off ${esc(r.byName || "the broker")}</button>` : ""}</div>
      ${U.for === r.id ? legForm(r.id) : ""}</div></div>`;
    return `<div class="head"><h1>Empty-leg alerts</h1><button class="btn" type="button" data-lg="reload">Refresh</button></div>
      ${U.err ? `<div class="note bad">${esc(U.err)}</div>` : ""}
      <p class="small muted">People who asked on our website for empty-leg alerts, with the routes they fly. Take a request, search Avinode for empty legs on that route, and send the ones that fit. You never see their email address: the portal sends the email from Archē, replies come to you, and every email has an unsubscribe link. Sign-ups are deleted 12 months after sign-up.</p>
      <div class="panel"><h2>Your requests (${mine.length})</h2>${mine.length ? mine.sort((a, b) => (due(b) - due(a)) || String(a.searchedAt || "").localeCompare(String(b.searchedAt || ""))).map(card).join("") : `<p class="muted">None. Take one below.</p>`}</div>
      <div class="panel"><h2>Waiting for a broker (${open.length})</h2>${open.length ? open.map(card).join("") : `<p class="muted">Every request has a broker.</p>`}</div>
      ${others.length ? `<details class="panel"><summary><b>With other brokers (${others.length})</b></summary>${others.map(card).join("")}</details>` : ""}
      ${U.for ? "" : legForm("")}`;
  }
  window.vLegs = vLegs;

  const _nav = navItems;
  navItems = function(){
    const items = _nav(); if (!items.length || items.some(x => x[0] === "legs") || !member()) return items;
    const i = items.findIndex(x => x[0] === "leads" || x[0] === "prospects");
    // daily: the menu shows how many of your requests still need today's search
    if (!local() && A().list === undefined && !A().loading) { A().loading = true; load().then(() => { A().loading = false; render(); }); }
    const n = (A().list || []).filter(r => r.by === S.uid && due(r)).length;
    items.splice(i < 0 ? items.length : i + 1, 0, ["legs", n ? `Empty-leg alerts (${n} to search)` : "Empty-leg alerts"]); return items;
  };

  const leg = () => ({from: ($("lg_from") || {}).value || "", to: ($("lg_to") || {}).value || "", date: ($("lg_date") || {}).value || "", flex: ($("lg_flex") || {}).value || "", aircraft: ($("lg_ac") || {}).value || "", seats: ($("lg_seats") || {}).value || "", note: ($("lg_note") || {}).value || ""});
  document.addEventListener("change", e => { const t = e.target; if (t && t.dataset && t.dataset.lgt !== undefined) { A().tick = {...(A().tick || {}), [t.dataset.lgt]: t.checked}; render(); } });
  document.addEventListener("click", async e => {
    const b = e.target.closest && e.target.closest("[data-lg]"); if (!b || !member()) return;
    const [a, x] = b.dataset.lg.split("|"), U = A();
    try {
      if (a === "reload") { U.list = undefined; render(); return; }
      if (a === "take" || a === "release") { await lapi({act: a, id: x}); toast(a === "take" ? "Yours. Search Avinode for empty legs on this route." : "Given back to the list."); await load(); render(); return; }
      if (a === "none") { await lapi({act: "searched", id: x}); toast("Recorded. It comes up again tomorrow: empty legs change every day."); await load(); render(); return; }
      if (a === "found") { U.for = x; U.matches = null; U.preview = null; U.tick = {}; render(); return; }
      if (a === "cancel") { U.for = null; U.matches = null; U.preview = null; render(); return; }
      if (a === "find") {
        S.dirty.add && ["lg_from", "lg_to", "lg_date", "lg_flex", "lg_ac", "lg_seats", "lg_note"].forEach(id => S.dirty.add(id));
        const l = leg(), j = await lapi({act: "match", from: l.from, to: l.to}); let m = j.matches || [];
        if (x && !m.some(r => r.id === x)) { const r = (U.list || []).find(r => r.id === x); if (r) m = [{id: r.id, route: r.route, at: r.at, lastSent: r.lastSent, fit: "yours"}, ...m]; }
        U.matches = m; U.tick = Object.fromEntries(m.map(r => [r.id, r.fit === "both" || r.id === x])); U.preview = null; render(); return;
      }
      if (a === "preview") { if (U.preview) { U.preview = null; render(); return; } const first = (U.matches || []).find(r => U.tick[r.id]); U.preview = await lapi({act: "preview", leg: leg(), route: first ? first.route : ""}); render(); return; }
      if (a === "send") {
        const ids = Object.entries(U.tick || {}).filter(([, on]) => on).map(([id]) => id);
        if (!ids.length) { toast("Tick at least one person."); return; }
        if (!confirm(`Send this empty leg to ${ids.length} ${ids.length === 1 ? "person" : "people"}? Each gets the email from Archē with your name; replies come to you.`)) return;
        if (U.sending) return; U.sending = true; b.disabled = true;
        let j; try { j = await lapi({act: "send", leg: leg(), ids, for: x || ""}); } finally { U.sending = false; }
        const ok = j.result.filter(r => r.sent === "sent").length;
        toast(ok === ids.length ? `Sent to ${ok}.` : `${ok} of ${ids.length} sent.`); U.for = null; U.matches = null; U.preview = null; U.tick = {}; ["lg_from", "lg_to", "lg_date", "lg_flex", "lg_ac", "lg_seats", "lg_note"].forEach(id => S.dirty.delete && S.dirty.delete(id)); await load(); render(); return;
      }
    } catch(err){ toast(err.message); }
  });
})();
