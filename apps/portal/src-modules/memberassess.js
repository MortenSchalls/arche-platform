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
  function maCard(id, a){
    const j = maJoin(id, a), first = j.contractName.split(" ")[0];
    obLoadProg(id);
    return `<div class="flag" id="ma_${id}"><span class="sev low" aria-hidden="true"></span><div style="flex:1;min-width:0">
      <p><b>${esc(j.contractName)}</b> · team member${j.base ? ` · ${esc(j.base)}` : ""}</p>
      <p class="small muted">Member assessment opened ${fmtD(j.at)}. ${esc(first)} does not see this card. Follow the 90-minute plan: Archē record, the full trial booking in the test version with ${esc(first)} at the keyboard, interview, Q&amp;A and decision. Every tick and note is saved at once and logged.</p>
      ${asRecord(id, j)}${assessBlock(id)}${asSkillsInterview(id)}
      ${S.isOwner ? `<div class="row" style="margin-top:8px"><button class="btn small" type="button" data-ma="close" data-uid="${id}">Close the assessment</button><span class="small muted">Close it when you have made your decision. The record is kept.</span></div>` : ""}</div></div>`;
  }
  function maPanel(owner){
    maWatch();
    const open = maOpen();
    const team = Object.entries(S.roster || {}).filter(([id, p]) => p && p.active !== false && p.role !== "owner" && id !== S.uid && !(S.assess && S.assess[id] && S.assess[id].member && !S.assess[id].member.closedAt));
    const opener = owner ? `<div class="row" style="margin:6px 0 10px"><label class="f" for="ma_pick" style="max-width:320px">Team member<select id="ma_pick"><option value="">Choose…</option>${team.map(([id, p]) => `<option value="${esc(id)}">${esc(p.contractName || id)}</option>`).join("")}</select></label><button class="btn small" type="button" data-ma="open">Open an assessment card</button></div>` : "";
    return `<div class="panel" style="margin-bottom:16px" id="maPanel"><h2>Member assessments${open.length ? ` (${open.length})` : ""}</h2>
      <p class="small muted">For people already on the team who never asked to join through the portal. The card is the same as for a new joiner, without the agreement step. Only the Director and assessors see it.</p>
      ${opener}${open.length ? open.map(([id, a]) => maCard(id, a)).join("") : `<p class="small muted">No member assessments open.</p>`}</div>`;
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
    if (b.dataset.ma === "close") {
      const id = b.dataset.uid, cur = S.assess[id] || {}; if (!cur.member) return;
      const next = {...cur, member: {...cur.member, closedAt: now(), closedBy: S.uid}};
      try { await S.db.doc("assess/" + id).set(next); S.assess[id] = next; audit("Member assessment closed", maName(id, cur)); toast("Closed. The record is kept."); render(); }
      catch(err){ toast("Could not save. Try again."); }
    }
  });
  window.maOpen = maOpen;
})();
