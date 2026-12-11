/* ---------- Member assessment (Morten, 8 Dec 2026: "add one for Natalia and for Sandro and myself to work with") ----------
   A team member who never asked to join through the portal has no join request, so no assessment card. The Director
   opens one from Onboarding > Member assessments. It lives on the private assessment record (assess/<uid>.member):
   only the Director and people with the assess right can read it (database rule, SQL 0015); the member never sees it.
   It shows the same Archē record, qualification checklist, skills check and interview with the assessor notes as a
   joining card, without the agreement step (they already have one). The Director closes it when the decision is made. */
(function(){
  const may = () => S.isOwner || (typeof canRight === "function" && canRight("assess"));
  function maWatch(){ if (!S.db || S.subs["assess"] || !may()) return; if (!S.assess) S.assess = {};
    watchCol("assess", snap => { snap.docs.forEach(d => { S.assess[d.id] = d.data(); }); render(); }); }
  function maOpen(){ return Object.entries(S.assess || {}).filter(([id, a]) => a && a.member && !a.member.closedAt && id !== S.uid); }
  function maName(id, a){ return ((a || {}).member || {}).name || ((S.roster || {})[id] || {}).contractName || "Team member"; }
  function maJoin(id, a){ const p = (S.roster || {})[id] || {}; return {contractName: maName(id, a), role: p.role === "ops" ? "ops" : "broker", base: p.base || "", cert: p.cert || "", at: a.member.openedAt, member: true}; }
  // a member whose assessment is closed and who has no agreement in force yet (Morten, 11 Dec 2026: "I will close Natalias
  // now so that we can proceed to get her ready and send the agreement"): the card stays here with the agreement steps
  function maWaiting(){ if (typeof agrWatchOwner === "function") agrWatchOwner(); if (!S.agrs) return [];   // only once the agreements are loaded
    return Object.entries(S.assess || {}).filter(([id, a]) => { const r = (S.roster || {})[id], g = (S.agrs || {})[id];
    return a && a.member && a.member.closedAt && r && r.active !== false && r.role !== "owner" && id !== S.uid && !(g && g.status === "active"); }); }
  function maReady(id){ const r = (S.roster || {})[id] || {}, q = assessState(id), s = asState(id);
    if (!q.ok) return q.flags ? "A red flag is ticked on the qualification checklist." : `Qualification checklist not complete (${q.min} of ${Object.keys(QUAL_MIN).length} minimum items).`;
    if (s.sk < Object.keys(ASK_SKILLS).length) return `Portal skills check not complete (${s.sk} of ${Object.keys(ASK_SKILLS).length} tasks).`;
    if (s.iv < Object.keys(ASK_INTERVIEW).length) return `Interview not complete (${s.iv} of ${Object.keys(ASK_INTERVIEW).length} questions have a note). The assessor writes the notes on this card.`;
    if (!countryChecked(r.base)) return `${r.base || "Their country"} is new for Archē: the counsel check comes first.`;
    if (!agrCoReady()) return "Fill in the company details in Settings first (legal name, UEN, address, bookings email, signatory and title).";
    return ""; }
  function maAgr(id, j){
    const g = (S.agrs || {})[id], first = j.contractName.split(" ")[0];
    if (!g) { const why = maReady(id);
      return `<div class="note ${why ? "warn" : "info"} small" style="margin-top:8px"><b>Agreement.</b> ${why ? esc(why) : `Ready: the broker agreement (version ${esc(AGR_VERSION)}) goes to ${esc(first)}'s portal, where ${esc(first)} reads, fills in Schedule 2 and signs. Nothing is emailed by the portal; tell ${esc(first)} it is there.`}</div>
        <div class="fgrid" style="margin-top:6px"><label class="f" for="ma_note_${id}">Assessment notes<input id="ma_note_${id}" autocomplete="off" placeholder="What you checked and the result"></label><label class="f" for="ma_start_${id}">Start date (optional)<input id="ma_start_${id}" type="date"></label></div>
        <div class="row" style="margin-top:6px"><button class="btn small primary" type="button" data-ma="send" data-uid="${id}" ${why ? "disabled" : ""}>Passed: send agreement</button><button class="btn small" type="button" data-ma="reopen" data-uid="${id}">Open the card again</button></div>`; }
    if (g.status === "sent") return `<p class="small" style="margin-top:8px"><b>Agreement sent</b> ${fmtT(g.sentAt)}: waiting for ${esc(first)} to sign it in the portal (Today shows "Read and sign your agreement").</p><div class="row"><button class="btn small" type="button" data-agr="view|${id}">View agreement</button><button class="btn small" type="button" data-agr="withdraw|${id}">Withdraw</button></div>${S.agrView === id ? agrModal() : ""}`;
    if (g.status === "signed") return `<p class="small" style="margin-top:8px"><b>Signed</b> by ${esc(g.signedName)} on ${fmtT(g.signedAt)}.</p>${(S.roster[id] || {}).workEmail ? "" : `<div class="fgrid" style="margin-top:6px"><label class="f" for="ma_mail_${id}">Archē email address created for them<input id="ma_mail_${id}" type="email" autocomplete="off" value="${esc(obSuggestMail(j.contractName))}" placeholder="firstname.lastname@${esc(obDomain())}"></label></div><p class="small muted" style="margin:4px 0 0">Create this mailbox in GoDaddy first (Email & Office > Add user, Email Essentials), with their own name as display name, a temporary password, and their private email under "Send account info to": that is how they get their sign-in.</p>`}
      <div class="row"><button class="btn small" type="button" data-agr="view|${id}">View agreement</button><button class="btn small primary" type="button" data-ma="counter" data-uid="${id}">Countersign and issue onboarding package</button></div>${S.agrView === id ? agrModal() : ""}`;
    return `<p class="small muted">Agreement ${esc(g.status)}.</p>`;
  }
  function maCard(id, a, waiting){
    const j = maJoin(id, a), first = j.contractName.split(" ")[0];
    obLoadProg(id);
    return `<div class="flag" id="ma_${id}"><span class="sev low" aria-hidden="true"></span><div style="flex:1;min-width:0">
      <p><b>${esc(j.contractName)}</b> · team member${j.base ? ` · ${esc(j.base)}` : ""}</p>
      <p class="small muted">${waiting ? `Assessment closed ${fmtD(a.member.closedAt)}; no agreement in force yet.` : `Member assessment opened ${fmtD(j.at)}.`} ${esc(first)} does not see this card. Follow the 90-minute plan: Archē record, the full trial booking in the test version with ${esc(first)} at the keyboard, interview, Q&amp;A and decision. Every tick and note is saved at once and logged.</p>
      ${asRecord(id, j)}${assessBlock(id)}${asSkillsInterview(id)}
      ${waiting ? (S.isOwner ? maAgr(id, j) : "") : S.isOwner ? `<div class="row" style="margin-top:8px"><button class="btn small" type="button" data-ma="close" data-uid="${id}">Close the assessment</button><span class="small muted">Close it when you have made your decision. The record is kept. If the person has no agreement yet, the card waits below for it.</span></div>` : ""}</div></div>`;
  }
  function maPanel(owner){
    maWatch();
    const open = maOpen();
    const team = Object.entries(S.roster || {}).filter(([id, p]) => p && p.active !== false && p.role !== "owner" && id !== S.uid && !(S.assess && S.assess[id] && S.assess[id].member && !S.assess[id].member.closedAt));
    const opener = owner ? `<div class="row" style="margin:6px 0 10px"><label class="f" for="ma_pick" style="max-width:320px">Team member<select id="ma_pick"><option value="">Choose…</option>${team.map(([id, p]) => `<option value="${esc(id)}">${esc(p.contractName || id)}</option>`).join("")}</select></label><button class="btn small" type="button" data-ma="open">Open an assessment card</button></div>` : "";
    return `<div class="panel" style="margin-bottom:16px" id="maPanel"><h2>Member assessments${open.length ? ` (${open.length})` : ""}</h2>
      <p class="small muted">For people already on the team who never asked to join through the portal. The card is the same as for a new joiner, without the agreement step. Only the Director and assessors see it.</p>
      ${opener}${open.length ? open.map(([id, a]) => maCard(id, a)).join("") : `<p class="small muted">No member assessments open.</p>`}
      ${owner && maWaiting().length ? `<h3 style="margin:14px 0 6px">Closed, waiting for the agreement</h3>${maWaiting().map(([id, a]) => maCard(id, a, true)).join("")}` : ""}</div>`;
  }
  const _vOn = vOnboarding;
  vOnboarding = function(){ const h = _vOn(), k = h.indexOf('<div class="panel" style="margin-bottom:16px"><h2>Waiting for assessment');
    return k < 0 ? h + maPanel(true) : h.slice(0, k) + maPanel(true) + h.slice(k); };
  const _vSup = vSupervise;
  vSupervise = function(){ const h = _vSup(); return canRight("assess") ? h + maPanel(false) : h; };
  document.addEventListener("click", async e => {
    const b = e.target.closest("[data-ma]"); if (!b || !S.isOwner) return;
    if (b.dataset.ma === "open") {
      const id = (($("ma_pick") || {}).value || ""); if (!id) { toast("Choose a team member first."); return; }
      try { const d = await S.db.doc("assess/" + id).get(), cur = d.exists ? d.data() : {}, name = ((S.roster || {})[id] || {}).contractName || "";
        const next = {...cur, member: {name, openedAt: now(), by: S.uid}};
        await S.db.doc("assess/" + id).set(next); S.assess[id] = next; audit("Member assessment opened", name); toast("Assessment card opened. Assessors see it under Supervision."); render(); }
      catch(err){ toast("Could not open it. Run SQL 0015 if you have not."); }
      return;
    }
    if (b.dataset.ma === "reopen") { const id = b.dataset.uid, cur = S.assess[id] || {}; if (!cur.member) return;
      const next = {...cur, member: {...cur.member, closedAt: null, reopenedAt: now()}};
      try { await S.db.doc("assess/" + id).set(next); S.assess[id] = next; audit("Member assessment opened again", maName(id, cur)); toast("The card is open again above."); render(); } catch(err){ toast("Could not save. Try again."); }
      return; }
    if (b.dataset.ma === "send") { const id = b.dataset.uid, cur = S.assess[id] || {}, why = maReady(id); if (why) { toast(why); return; }
      const note = (($("ma_note_" + id) || {}).value || "").trim(), start = (($("ma_start_" + id) || {}).value || "");
      if (!note) { toast("Add a short note on the assessment."); return; }
      try { await S.db.doc("agr/" + id).set({status: "sent", version: AGR_VERSION, sentAt: now(), sentBy: S.uid, start, member: true, assess: {notes: note, at: now(), by: S.uid}, company: {...S.company}});
        audit("Member assessment passed; agreement sent", maName(id, cur)); toast("Agreement sent: it is on their Today screen now. Tell them it is there."); render(); }
      catch(err){ toast(err.code === "permission_denied" || err.code === "unknown_path" ? "Agreements are not set up yet (run 0009 in Supabase)." : "Could not save."); }
      return; }
    if (b.dataset.ma === "counter") { const id = b.dataset.uid, g = (S.agrs || {})[id], r = (S.roster || {})[id]; if (!g || g.status !== "signed" || !r) return;
      const c = S.company || {}; if (!c.signName || !c.signTitle) { toast("Add the authorised signatory and title in Settings first."); return; }
      const mail = r.workEmail || (($("ma_mail_" + id) || {}).value || "").trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(mail)) { toast("Enter the Archē email address you created for them."); return; }
      if (OB_WEBMAIL.test(mail)) { toast("Use their dedicated Archē address, not a personal one."); return; }
      if (!mail.endsWith("@" + obDomain())) { toast(`Use their address on ${obDomain()}.`); return; }
      const at = now(), done = {...g, status: "active", counterName: c.signName, counterTitle: c.signTitle, counterAt: at, counterBy: S.uid}; done.html = agrRender(done);
      try { await S.db.doc("agr/" + id).set(done);
        // the same onboarding package as a new joiner: their Archē email, signature, Standards of Conduct, meeting background, confirm
        await S.db.doc("roster/" + id).update({workEmail: mail, onboarding: {...(r.onboarding || {}), assessedAt: (g.assess || {}).at || at, assessedBy: (g.assess || {}).by || S.uid, notes: (g.assess || {}).notes || "", issuedAt: (r.onboarding || {}).issuedAt || at, agreement: g.version || AGR_VERSION, countersignedAt: at}});
        audit("Agreement countersigned (member)", maName(id, S.assess[id])); toast("Countersigned. The agreement is in force; their portal opens with the onboarding package."); render(); }
      catch(err){ toast("Could not countersign. Try again."); }
      return; }
    if (b.dataset.ma === "close") {
      const id = b.dataset.uid, cur = S.assess[id] || {}; if (!cur.member) return;
      const next = {...cur, member: {...cur.member, closedAt: now(), closedBy: S.uid}};
      try { await S.db.doc("assess/" + id).set(next); S.assess[id] = next; audit("Member assessment closed", maName(id, cur)); toast("Closed. The record is kept."); render(); }
      catch(err){ toast("Could not save. Try again."); }
    }
  });
  window.maOpen = maOpen; window.maWaiting = maWaiting;
  // the member's own side: an agreement sent to someone already on the team shows on Today and Home until signed
  function agrBanner(){ if (!S.db || !S.uid || S.isOwner || S.preview) return "";
    if (!S.subs["agr/" + S.uid]) watchDoc("agr/" + S.uid, snap => { S.myAgr = snap.exists ? snap.data() : null; render(); });
    const g = S.myAgr; if (!g || g.status !== "sent") return "";
    return `<div class="panel stack" id="agrBanner" style="margin-bottom:12px"><h2 style="margin:0">Read and sign your agreement</h2><p class="small">Archē has sent you the broker agreement. Read it in full, fill in your details and sign it here; the Director then countersigns.</p><div class="row"><button class="btn primary" type="button" data-agr="open">Read and sign</button></div></div>`; }
  const _rnA = renderNow;
  renderNow = function(){ _rnA(); if (S.isOwner || !["today", "home"].includes(S.view) || S.editing) return; const m = $("main"); if (!m) return;
    if (S.agrOpen && S.myAgr && S.myAgr.status === "sent") { m.innerHTML = vAgreementSign(); return; }
    const b = agrBanner(); if (b && !document.getElementById("agrBanner")) m.insertAdjacentHTML("afterbegin", b); };
})();
