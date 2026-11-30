/* ---------- Sanctions screening record on every booking (Morten, 27 Oct 2026) ----------
   The broker lists the other travellers and owners in the intake (screened with the rest on every save); the Director,
   or a person the Director has mandated, checks the record at authorisation and may add names. Every name to screen: the charterer, its company, the payer, owners of 25% or more
   and anyone who controls the company, every passenger, the operator and the aircraft owner (manual 3.2).
   "Screen names now" checks them against the official UN, US (OFAC), EU and UK lists (api/screen.mjs, index built
   daily by jobs/screen.mjs). The result is saved on the trip with date, person, lists and outcome.
   A confirmation cannot be issued without a clear record that still covers the charterer and company on the trip.
   A possible match stops the booking: only the Director can record a decision after checking the details. */
(function(){
  S.scr = S.scr || {};
  // the lead passenger and the charterer's signatory from the confirmation are screened too (workflow audit, 25 Nov 2026)
  const tripNames = t => { const c = t.d.client || {}, q = t.d.quote || {}, cf = t.d.conf || {}; return [...new Set([c.name, c.company, c.payer, cf.lead || (t.d.intake || {}).lead, cf.cName, q.operator, ...String((t.d.intake || {}).screen || "").split(/[;\n]/)].map(x => x && String(x).trim()).filter(x => x && x.length >= 3))]; };
  // the broker's automatic screen (saved with the trip) is reused when it covers the same names and is under 48 hours old,
  // so operations does not run it again; operations adds passengers and owners and saves the record (31 Oct 2026)
  const brokerScreen = (t, names) => { const b = t.d.screen || {}; if (!b.at || !(b.results || []).length) return null;
    if (Date.now() - new Date(b.at).getTime() > 48 * 3600e3) return null;
    const have = new Map(b.results.map(r => [key(r.name), r])); if (!names.every(n => have.has(key(n)))) return null;
    return {text: names.join("\n"), results: names.map(n => ({...have.get(key(n)), name: n})), lists: b.lists || [], at: b.listsAt || b.at, stale: false, failed: [], logId: b.logId || null, fromBroker: true}; };
  const key = s => String(s || "").toLowerCase().replace(/\s+/g, " ").trim();
  window.screenOk = function(t, st){
    const s = (st || {}).screen; if (!s) return false;
    if (!(s.outcome === "clear" || (s.outcome === "possible match" && s.ownerDecision && s.ownerDecision.verdict === "proceed"))) return false;
    const done = new Set((s.names || []).map(key));
    return tripNames(t).filter(n => n !== (t.d.quote || {}).operator).every(n => done.has(key(n)));   // charterer and company on the trip now were screened
  };
  window.screenBlock = function(t, st){
    const s = st.screen, ok = screenOk(t, st);
    if (!S.scr[t.did] && !ok) { const b = brokerScreen(t, tripNames(t)); if (b) S.scr[t.did] = b; else { S.scr[t.did] = {auto: true}; setTimeout(() => autoRun(t), 0); } }
    const live = S.scr[t.did] || {};
    const pre = live.text !== undefined ? live.text : ((s && s.names) || tripNames(t)).join("\n");
    const res = live.results ? `<table class="small" style="margin-top:8px"><thead><tr><th>Name</th><th>Result</th></tr></thead><tbody>${live.results.map(r => `<tr><td>${esc(r.name)}</td><td>${r.result === "no match" ? "No match" : `<b>Possible match</b>: ${esc(r.hits.map(h => h.listed + " (" + h.list + ")").join("; "))}`}</td></tr>`).join("")}</tbody></table>
      <p class="small muted">Lists: ${esc((live.lists || []).join(", "))}, loaded ${esc(fmtT(live.at))}${live.stale ? " · <b>older than 48 hours</b>: also check the official search pages below" : ""}${(live.failed || []).length ? " · could not load " + esc(live.failed.join(", ")) : ""}.</p>
      ${live.fromBroker ? `<p class="small muted">Screened automatically when the broker saved the trip. Add passengers, owners of 25% or more and the aircraft owner above if they are not listed yet, then save.</p>` : ""}
      <button class="btn small primary" type="button" data-scr="save|${esc(t.did)}">Save this screening record</button>` : (live.running ? `<p class="small muted">Screening the names…</p>` : "");
    const rec = s ? `<div class="note ${s.outcome === "clear" ? "ok" : "bad"} small" style="margin-top:8px">Recorded ${esc(fmtT(s.at))} by ${esc(nm(s.by))}: <b>${s.outcome === "clear" ? "no match" : "possible match"}</b> · ${s.names.length} names · ${esc((s.lists || []).join(", "))}${s.ownerDecision ? ` · Director decision: <b>${esc(s.ownerDecision.verdict)}</b> (${esc(s.ownerDecision.note)})` : ""}${!ok && s.outcome === "clear" ? " · <b>the charterer or company has changed since: screen again</b>" : ""}</div>` : "";
    const decide = s && s.outcome === "possible match" && !s.ownerDecision ? (S.isOwner && acting() === "owner" ? `<div class="fgrid" style="margin-top:8px"><label class="f wide" for="scr_note">Director decision after checking dates of birth, nationality and addresses against the listing<input id="scr_note" placeholder="e.g. different person: listed person born 1961, our client born 1985"></label></div><div class="row"><button class="btn small" type="button" data-scr="proceed|${esc(t.did)}">Not the listed person: proceed</button><button class="btn small danger" type="button" data-scr="stop|${esc(t.did)}">Stop the booking</button></div>` : `<div class="note bad small">Stop. Do not tell the client why and take no payment. The Director decides (manual 3.2).</div>`) : "";
    return `<div class="panel" style="margin:12px 0;padding:16px"><h3 style="margin-top:0">Sanctions screening</h3>
      <p class="small muted">One name per line: charterer, company, payer, owners of 25% or more and anyone who controls the company, every passenger, the operator and the aircraft owner. Add date of birth after a person's name if known.</p>
      <label class="f wide" for="scr_names_${esc(t.did)}">Names to screen<textarea id="scr_names_${esc(t.did)}" rows="6" data-scrtext="${esc(t.did)}">${esc(pre)}</textarea></label>
      <div class="row"><button class="btn small" type="button" data-scr="run|${esc(t.did)}">Screen names now</button>
      <a class="small" href="https://sanctionssearch.ofac.treas.gov/" target="_blank" rel="noopener">OFAC search</a> · <a class="small" href="https://www.sanctionsmap.eu/" target="_blank" rel="noopener">EU map</a> · <a class="small" href="https://search-uk-sanctions-list.service.gov.uk/" target="_blank" rel="noopener">UK list</a> · <a class="small" href="https://main.un.org/securitycouncil/content/un-sc-consolidated-list" target="_blank" rel="noopener">UN list</a></div>
      ${res}${rec}${decide}</div>`;
  };
  /* at Issue (review of 25 Nov 2026): a screen that covers every name on the trip now, from the server: the broker's screen
     only when under 48 hours old and covering the names, otherwise a fresh screen; never the broker's copy as it stands */
  // the broker's screen counts as done only when under 48 hours old and covering every name now (as at Issue)
  window.screenBrokerOk = function(t){ const b = brokerScreen(t, tripNames(t)); return !!b && b.results.every(r => r.result === "no match"); };
  window.screenForIssue = async function(t){
    const names = tripNames(t), covers = L => L && L.results && names.every(n => L.results.some(r => key(r.name) === key(n)));
    let L = S.scr[t.did]; if (covers(L) && !L.fromBroker) return L;
    const b = brokerScreen(t, names); if (covers(b)) return b;
    S.scr[t.did] = {}; await autoRun(t); L = S.scr[t.did];
    return covers(L) ? L : null;
  };
  // screen automatically when operations opens a trip without a current record (no button press needed)
  async function autoRun(t){
    const did = t.did, names = tripNames(t); if (!names.length || (S.scr[did] || {}).results) return;
    S.scr[did] = {...(S.scr[did] || {}), running: true};
    try {
      const s = window.__sb ? (await window.__sb.auth.getSession()).data.session : null;
      const r = await fetch("/api/screen", {method: "POST", headers: {"content-type": "application/json", authorization: "Bearer " + (s ? s.access_token : "")}, body: JSON.stringify({names, log: "operations", tripOwner: t.bid, tripId: did})});
      const j = await r.json(); if (!r.ok) throw new Error(j.error || r.status);
      j.results.forEach((x, i) => { x.name = names[i]; });
      S.scr[did] = {text: names.join("\n"), results: j.results, lists: j.lists, at: j.at, stale: j.stale, failed: j.failed, logId: j.logId || null};
    } catch(e){ S.scr[did] = {auto: true, failed: true}; }
    render();
  }
  document.addEventListener("input", ev => { const el = ev.target.closest("[data-scrtext]"); if (el) { S.scr[el.dataset.scrtext] = {...(S.scr[el.dataset.scrtext] || {}), text: el.value, results: null}; } });
  document.addEventListener("click", async ev => {
    const b = ev.target.closest("[data-scr]"); if (!b) return; ev.preventDefault();
    const [a, did] = b.dataset.scr.split("|"); const t = tripById(did); if (!t) return;
    if (ownTrip(t) && a !== "run") { toast("A person the Director has mandated must record the screening on your own trip."); return; }
    const box = $("scr_names_" + did), names = (box ? box.value : "").split("\n").map(x => x.trim()).filter(Boolean);
    if (a === "run") {
      if (!names.length) { toast("Add the names to screen."); return; }
      b.disabled = true; b.textContent = "Screening…";
      try {
        const s = window.__sb ? (await window.__sb.auth.getSession()).data.session : null;
        const r = await fetch("/api/screen", {method: "POST", headers: {"content-type": "application/json", authorization: "Bearer " + (s ? s.access_token : "")}, body: JSON.stringify({names: names.map(n => n.replace(/\s*\(?\b(19|20)\d\d[-/.]\d\d?[-/.]\d\d?\)?\s*$/, "")), log: "operations", tripOwner: t.bid, tripId: t.did})});
        const j = await r.json(); if (!r.ok) throw new Error(j.error || r.status);
        j.results.forEach((x, i) => { x.name = names[i]; });
        S.scr[did] = {text: names.join("\n"), results: j.results, lists: j.lists, at: j.at, stale: j.stale, failed: j.failed, logId: j.logId || null};
      } catch(e){ toast("Screening not available: " + String(e.message || e).slice(0, 140) + ". Use the official search pages and record the result in a note."); }
      render(); return;
    }
    if (a === "save") {
      const L = S.scr[did]; if (!L || !L.results) return;
      const hit = L.results.some(r => r.result !== "no match");
      const screen = {at: now(), by: S.uid, names: L.results.map(r => r.name), lists: L.lists, listsAt: L.at, stale: !!L.stale, logId: L.logId || null, outcome: hit ? "possible match" : "clear", hits: L.results.filter(r => r.result !== "no match").map(r => ({name: r.name, hits: r.hits}))};
      await statusWrite(t, {screen}, hit ? "Sanctions screening: possible match, the Director decides" : "Sanctions screening: no match");
      audit("Sanctions screening recorded", `${(t.st || {}).ref || t.did} · ${hit ? "possible match" : "no match"} · ${screen.names.length} names`);
      S.scr[did] = {}; toast(hit ? "Recorded. The booking stops until the Director decides." : "Recorded: no match."); return;
    }
    if ((a === "proceed" || a === "stop") && S.isOwner) {
      const note = ($("scr_note") || {}).value || ""; if (note.trim().length < 15) { toast("Write what you checked (at least 15 characters)."); return; }
      const s = {...(t.st || {}).screen, ownerDecision: {verdict: a, note: note.trim(), at: now(), by: S.uid}};
      await statusWrite(t, {screen: s}, a === "proceed" ? "Director: not the listed person, proceed" : "Director: booking stopped after sanctions screening");
      audit("Sanctions decision", `${(t.st || {}).ref || t.did} · ${a}`); toast("Decision recorded."); return;
    }
  });
})();
