/* ---------- Partners (Morten, 7 Dec 2026; CLAUDE.md "Partners"; Partner Agreement draft 0.4; manual 12.6, Appendix H) ----------
   Businesses that introduce clients. Each introduction has its own Introduction ID (PTR-0007-0012). Here:
   - the trip: the broker enters the Introduction ID on the Client screen; the server links it to this one trip (only that
     booking counts) and tells whether the partner gave its 20% to the client as a discount;
   - the price: with a discount, 20% of the Archē fee at 9% comes off the price, shown on the confirmation as
     "Partner ID: <ID> discount"; never on costs added during or after the trip; commission stays on the full 9% fee;
   - the Director: Partners (partners, their users, every introduction, closing one, recording a payment).
   Partners themselves use partner.html, never this portal. All partner data goes through /api/partner. */
(function(){
  const RX = /^PTR-\d{4}-\d{4}$/, norm = s => String(s || "").trim().toUpperCase().replace(/\s+/g, "");
  const local = () => !window.__sb || !!window.__TEST_AS;
  window.partnerDiscOf = function(t, base, cost){
    const i = ((t && t.d) || {}).intro; if (!i || !i.disc || !RX.test(i.id || "")) return null;
    // always 20% of the fee at 9%, whatever fee the Director set on the booking (Morten, 7 Dec 2026: "Of course of the 9%")
    const c = num(cost), amount = Math.max(0, Math.floor((priceOf(c, 0) - c) * 0.2)); void base; return amount > 0 ? {id: i.id, amount} : null;
  };
  async function papi(body){
    const sess = (await window.__sb.auth.getSession()).data.session;
    const r = await fetch("/api/partner", {method: "POST", headers: {"content-type": "application/json", authorization: "Bearer " + ((sess || {}).access_token || "")}, body: JSON.stringify(body)});
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "Could not reach the partner records."); return j;
  }
  window.partnerApi = papi;
  // at Save at authorisation and at Issue the discount is taken only as the partner server has it: the introduction must be
  // linked to this very trip and the partner must have chosen the discount (a trip record alone never gives a discount)
  window.introPricePatch = async function(t, op, dc){
    const base = tripPrice({d: {}, st: t.st || {}}, op, dc, true), cost = num(op) + num(dc), i = (t.d || {}).intro;
    if (!i || !RX.test(i.id || "")) return {price: base, introId: null, introDisc: 0};
    let disc = !!i.disc;
    if (!local()) { try { const j = await papi({act: "check", id: i.id, did: t.did, bid: t.bid}); disc = !!j.disc && !!j.mine; if (!j.mine) toast("The Introduction ID on this trip is not linked to it on the partner records: no partner discount applied. Check it with the Director."); }
      catch(err){ disc = false; toast("Could not check the partner introduction (" + err.message + "): no partner discount applied."); } }
    const amount = disc ? Math.max(0, Math.floor((priceOf(cost, 0) - cost) * 0.2)) : 0;   // 20% of the fee at 9%, always
    return {price: base - amount, introId: i.id, introDisc: amount};
  };
  if (typeof FIELD_HELP === "object") Object.assign(FIELD_HELP, {
    e_intro: "Only if a partner introduced this client: the Introduction ID the client or the partner gave you, e.g. PTR-0007-0012. It links this one trip to the partner.",
    pt_co: "The partner company's registered name.", pt_reg: "Its company registration number.", pt_ct: "The country where the company is registered.",
    pt_ad: "Its registered address.", pt_sg: "The person who signs for the partner, and their title.", pt_em: "Where notices and invoices come from.",
    pt_tx: "Its GST or VAT registration, if it has one.", pt_sa: "The date both sides signed the Partner Agreement. The company check comes first.", pt_ow: "Owners of 25% or more, one per line, as the company register extract shows them (people or companies). They are screened in the company check.", pt_cn: "Directors and others who control the company, one per line. Screened in the company check.",
    pk_how: "How it was checked, e.g. the company register extract of a date and the owners shown in it. Never an ID or account number.", pk_at: "The day of the check. It is done before signing and again every 12 months.", pk_rel: "Only after a possible match: why it is a different person or company (dates of birth, nationality, addresses). The Director releases it.", pd_kind: "What the file is. The signed Partner Agreement is needed before the partner becomes Active.",
    pw_ok: "Tick only if the signed agreement has clause 9 (announcing the partnership).", pw_nm: "The partner's name as it wants it shown.", pw_ln: "One line on what the partner does, in the words the partner approved.", pw_url: "The partner's own website, starting with https://.", pw_ap: "The day the partner approved this listing in writing (clause 9.5). Only then can it go on the website.", pt_st: "Draft until signed and checked; Active lets its users register introductions; Ended stops new ones.",
    pu_nm: "The person's name.", pu_em: "Their work email at the partner company. They get a link to set their password.", pu_ad: "May add and remove the partner's own users.",
    pp_inv: "The partner company's invoice number.", pp_dt: "The day the payment left through the banking partner.", pc_why: "The status the partner sees on this introduction.", pu_why: "Why this introduction is taken off the trip, for the record (for example linked to the wrong trip)."
  });

  /* ---------- the trip: Introduction ID on the Client screen ---------- */
  const hint = i => i && i.id ? (i.disc ? `The partner gives its 20% to the client: the confirmation shows "Partner ID: ${esc(i.id)} discount". Your commission is on the full 9% fee.` : `The partner earns 20% of the Archē fee from Archē's own share. The client pays the normal price and your commission does not change.`) : "";
  const _open = openEditor;
  openEditor = function(t){
    const r = _open.apply(this, arguments);
    try {
      const grid = document.querySelector("#edForm .fgrid"); if (grid && !$("e_intro")) {
        const i = ((t && t.d) || {}).intro || {}, fixed = !!i.linkedAt;
        const lab = document.createElement("label"); lab.className = "f"; lab.htmlFor = "e_intro";
        lab.innerHTML = `Introduction ID, if a partner introduced the client<input id="e_intro" value="${esc(i.id || "")}" placeholder="PTR-0007-0012" autocomplete="off" ${fixed ? 'readonly aria-readonly="true" title="Linked to this trip. Only the Director can change it." style="background:var(--raised)"' : ""}><span class="small muted" id="e_intro_m">${hint(i)}</span>`;
        grid.appendChild(lab);
        const f = $("edForm"); if (f && i.disc) f.dataset.introDisc = "1";
      }
    } catch(e){}
    return r;
  };
  document.addEventListener("change", async e => {
    if (!e.target || e.target.id !== "e_intro" || e.target.readOnly) return;
    const v = norm(e.target.value), m = $("e_intro_m"), f = $("edForm"); if (!m || !f) return;
    delete f.dataset.introDisc; if (typeof updatePreview === "function") updatePreview();
    if (!v) { m.textContent = ""; return; }
    if (!RX.test(v)) { m.textContent = "An Introduction ID looks like PTR-0007-0012."; return; }
    if (local()) { m.textContent = "Checked on save in the live portal."; return; }
    try { const j = await papi({act: "check", id: v, did: f.dataset.did || "", bid: f.dataset.bid || ""});
      if (j.taken) { m.textContent = "This ID is already on another trip. Only that one booking counts: check it with the Director."; return; }
      if (j.disc) f.dataset.introDisc = "1"; m.innerHTML = `${esc(j.partner)}. ${hint({id: v, disc: j.disc})}`; if (typeof updatePreview === "function") updatePreview();
    } catch(err){ m.textContent = err.message; }
  });
  const _prev = updatePreview;
  updatePreview = function(){
    _prev.apply(this, arguments);
    const p = $("pricePreview"), f = $("edForm"), id = norm(($("e_intro") || {}).value); if (!p || !f || f.dataset.introDisc !== "1" || !RX.test(id)) return;
    const op = num(($("q_pr") || {}).value), dc = num(($("q_dc") || {}).value), pr = priceOf(op, dc); if (!pr) return;
    const pd = Math.max(0, Math.floor((pr - op - dc) * 0.2));
    p.textContent += ` Partner ID: ${id} discount ${usd(pd)}: the client pays ${usd(pr - pd)}. Your commission is worked out on the full 9% fee.`;
  };
  const _tc = window.tcBeforeSave;
  window.tcBeforeSave = async function(body, ids){
    if (typeof _tc === "function") await _tc(body, ids);
    const el = $("e_intro"); if (!el) return;
    if (el.readOnly) { const i = body.intro || {}; if (!local() && RX.test(i.id || "")) { try { const j = await papi({act: "check", id: i.id, did: ids.did, bid: ids.bid}); if (j.mine) body.intro = {...i, disc: !!j.disc, checkedAt: now()}; } catch(err){} } return; }
    const v = norm(el.value);
    if (!v) { delete body.intro; return; }
    if (!RX.test(v)) { delete body.intro; toast("An Introduction ID looks like PTR-0007-0012. Saved without it."); return; }
    if (local()) { body.intro = {id: v, disc: false, linkedAt: now()}; return; }
    try { const j = await papi({act: "link", id: v, did: ids.did, bid: ids.bid}); body.intro = {id: j.id, disc: !!j.disc, partner: j.partner || "", linkedAt: now(), by: S.uid}; }
    catch(err){ delete body.intro; toast(err.message + " Saved without the Introduction ID."); }
  };
  // on the trip page
  window.introBlock = function(t){
    const i = (t.d || {}).intro; if (!i || !RX.test(i.id || "")) return "";
    const st = t.st || {}, amt = num(st.introDisc);
    return `<div class="note info small" id="secIntro"><b>Partner introduction ${esc(i.id)}</b>${i.partner ? " from " + esc(i.partner) : ""}. ${i.disc ? `The partner gives its 20% to the client${amt ? `: "Partner ID: ${esc(i.id)} discount" ${usd(amt)} on the confirmation` : ""}. Your commission is worked out on the full 9% fee.` : "The partner earns 20% of the Archē fee from Archē's own share once the trip is completed; the client pays the normal price and your commission does not change."} Never book this trip outside the introduction, and never ask the client to drop the ID.</div>`;
  };

  /* ---------- the Director: Partners ---------- */
  const canSee = () => !!S.isOwner && acting() === "owner" && !S.preview;
  const _nav = navItems;
  navItems = function(){ const items = _nav(); if (canSee() && !items.some(x => x[0] === "partners")) { const i = items.findIndex(x => x[0] === "prospects"); items.splice(i < 0 ? items.length : i + 1, 0, ["partners", "Partners"]); } return items; };
  const PS = () => S.partnersUi || (S.partnersUi = {});
  async function load(){
    if (local()) { S.partnersData = {partners: [], users: [], intros: [], payments: [], active: {}, local: true}; return; }
    try { S.partnersData = await papi({act: "dir.list"}); S.partnersErr = ""; } catch(e){ S.partnersErr = e.message; S.partnersData = S.partnersData || null; }
  }
  const STATUS_CLS = {Registered: "c-enq", Quoted: "c-quoted", Confirmed: "c-issued", Payable: "c-review", Paid: "c-flown", "Discount given": "c-flown", Closed: "c-cancelled"};
  const due12 = d => { if (!/^\d{4}-\d{2}-\d{2}$/.test(d || "")) return ""; const x = new Date(d + "T00:00:00Z"); x.setUTCMonth(x.getUTCMonth() + 12); return x.toISOString().slice(0, 10); };
  function partnerForm(p){
    const d = (p || {}).data || {};
    const f = (id, label, v, type) => `<label class="f" for="${id}">${label}<input id="${id}" ${type ? `type="${type}"` : ""} value="${esc(v || "")}"></label>`;
    return `<form class="panel stack" id="ptForm" data-id="${esc((p || {}).id || "")}"><h2 style="margin:0">${p ? "Partner " + esc(p.id) : "Add a partner"}</h2>
      <p class="small muted">The steps, in order: Schedule 1 details and owners, the company check (KYB) in the portal, the signed agreement attached, the signing date, then Active. The check is renewed every 12 months. Never bank details here: the partner registers its account directly with the banking partner.</p>
      <div class="fgrid">${f("pt_co", "Company name", d.company)}${f("pt_reg", "Registration number", d.reg)}${f("pt_ct", "Country", d.country)}${f("pt_ad", "Registered address", d.address)}${f("pt_sg", "Signatory and title", d.signatory)}${f("pt_em", "Email for notices and invoices", d.email, "email")}${f("pt_tx", "Tax registration (if any)", d.tax)}${f("pt_sa", "Agreement signed on (both sides)", d.signedAt, "date")}<label class="f" for="pt_ow">Owners of 25% or more<textarea id="pt_ow" rows="3">${esc((d.owners || []).join("\n"))}</textarea></label><label class="f" for="pt_cn">Directors and controllers<textarea id="pt_cn" rows="3">${esc((d.controllers || []).join("\n"))}</textarea></label>
      <fieldset class="stack" style="border:1px solid var(--line);border-radius:8px;padding:10px 12px"><legend class="small">On our website and social media (clause 9)</legend>
        <label class="check" for="pw_ok"><input type="checkbox" id="pw_ok" ${(d.publicity || {}).allowed ? "checked" : ""}><span>The signed agreement allows us to name the partner (clause 9)</span></label>
        <div class="fgrid">${f("pw_nm", "Name shown", (d.publicity || {}).name || d.company)}${f("pw_ln", "One line, as the partner approved it", (d.publicity || {}).line)}${f("pw_url", "Partner's website", (d.publicity || {}).url, "url")}${f("pw_ap", "Partner approved the listing on", (d.publicity || {}).approvedAt, "date")}</div>
        <p class="small muted" style="margin:0">Never a client, a booking or a figure. Social media posts still go out only on the Director's go.</p></fieldset>
      <label class="f" for="pt_st">Status<select id="pt_st">${[["draft", "Draft"], ["active", "Active"], ["ended", "Ended"]].map(([k, l]) => `<option value="${k}" ${(d.status || "draft") === k ? "selected" : ""}>${l}</option>`).join("")}</select></label></div>
      <div class="row"><button class="btn primary" type="submit">Save the partner</button><button class="btn" type="button" data-pt="cancel">Close</button></div></form>`;
  }
  // the steps to Active, the company check and the documents (11 Dec 2026; agreement clause 7.3)
  function stepsPanel(p, D){
    const d = p.data || {}, k = d.kyb || {}, gaps = (D.gaps || {})[p.id] || [], docs = (d.docs || []).filter(x => x && x.id), U = PS();
    const step = (done, label) => `<li>${done ? "✓" : "○"} ${label}</li>`;
    return `<div class="panel stack" id="ptSteps" style="padding:12px 14px"><h3 style="margin:0">Steps to Active</h3>
      <ol class="small" style="margin:0;padding-left:18px;list-style:none">${step(!!(d.company && d.reg && d.country && d.address && d.signatory && d.email && (d.owners || []).length), "Schedule 1 details, owners and controllers (Edit the details)")}${step(!!d.kybRef && !gaps.some(g => /company check/.test(g)), "Company check (KYB) in the portal" + (d.kybRef ? `: <b>${esc(d.kybRef)}</b>, ${esc(fmtD(d.kybAt))}, ${esc(k.outcome || "")}${k.release ? " (released: " + esc(k.release) + ")" : ""}` : ""))}${step(docs.some(x => x.kind === "Signed Partner Agreement"), "Signed Partner Agreement attached")}${step(!!d.signedAt, "Signing date" + (d.signedAt ? ": " + esc(fmtD(d.signedAt)) : ""))}${step(!!D.active[p.id], "Status Active, then invite the partner's users")}</ol>
      ${gaps.length ? `<div class="note warn small">${gaps.map(esc).join("<br>")}</div>` : D.active[p.id] ? "" : `<div class="note info small">All steps done: set the status to Active in Edit the details.</div>`}
      <div class="fgrid"><label class="f" for="pk_how">How it was checked<input id="pk_how" placeholder="e.g. ACRA extract of 11 Dec 2026, owners and directors as listed"></label><label class="f" for="pk_at">Date of the check<input type="date" id="pk_at" max="${new Date().toISOString().slice(0, 10)}" value="${new Date().toISOString().slice(0, 10)}"></label>${U.hit === p.id ? `<label class="f wide" for="pk_rel">Director: why it is a different person or company<input id="pk_rel"></label>` : ""}</div>
      <div class="row"><button class="btn" type="button" data-pt="kyb|${esc(p.id)}">${d.kybRef ? "Run the company check again" : "Run the company check"}</button><span class="small muted">Screens ${esc(String(1 + 1 + (d.owners || []).length + (d.controllers || []).length))} names against the UN, US, EU and UK lists; the portal sets the reference.</span></div>
      ${docs.length ? `<table class="small"><thead><tr><th scope=col>Type</th><th scope=col>File</th><th scope=col>Added</th></tr></thead><tbody>${docs.map(x => `<tr><td>${esc(x.kind)}</td><td><a href="/_blob/${encodeURIComponent(x.id)}" target="_blank" rel="noopener">${esc(x.name)}</a></td><td>${esc(fmtT(x.at))}</td></tr>`).join("")}</tbody></table>` : ""}
      <div class="row"><label class="f" for="pd_kind" style="margin:0">Document<select id="pd_kind">${["Signed Partner Agreement", "Company register extract", "Ownership and control", "Other"].map(x => `<option>${esc(x)}</option>`).join("")}</select></label><input type="file" id="pd_file" aria-label="Document file" style="width:auto"><button class="btn small" type="button" data-pt="doc|${esc(p.id)}">Attach</button></div></div>`;
  }
  function vPartners(){
    if (S.partnersData === undefined) { load().then(() => { if (S.view === "partners") render(); }); return `<div class="panel"><p class="muted">Loading partners…</p></div>`; }
    const D = S.partnersData || {partners: [], users: [], intros: [], payments: [], active: {}}, U = PS();
    if (D.local) return `<div class="panel"><h1>Partners</h1><p class="muted">Partners work in the live portal only: the test version has no partner records.</p></div>`;
    const partner = id => D.partners.find(p => p.id === id) || {data: {}};
    const rowsP = D.partners.map(p => { const d = p.data || {}, due = due12(d.kybAt), late = due && due < new Date().toISOString().slice(0, 10), n = D.users.filter(u => u.partner_id === p.id && u.active).length;
      return `<tr><td class="mono">${esc(p.id)}</td><td>${esc(d.company || "")}<br><span class="muted">${esc(d.country || "")}</span></td><td>${D.active[p.id] ? '<span class="chip c-flown">Active</span>' : `<span class="chip c-enq">${esc(d.status === "ended" ? "Ended" : d.status === "active" ? "Check needed" : "Draft")}</span>`}</td><td>${esc(d.signedAt || "–")}</td><td>${esc(d.kybAt || "–")}${due ? `<br><span class="${late ? "bad" : "muted"}">${late ? "Overdue since" : "Renew by"} ${esc(due)}</span>` : ""}</td><td>${n}</td><td><button class="btn small" type="button" data-pt="edit|${esc(p.id)}">Open</button></td></tr>`; }).join("");
    const sel = U.open ? partner(U.open) : null, users = sel ? D.users.filter(u => u.partner_id === U.open) : [];
    const intros = D.intros.filter(i => !U.only || i.partner === U.only);
    const payable = {}; D.intros.forEach(i => { if (i.status === "Payable" && i.share > 0) (payable[i.partner] = payable[i.partner] || []).push(i); });
    return `<div class="head"><h1>Partners</h1><div class="row"><button class="btn primary" type="button" data-pt="new">Add a partner</button><button class="btn" type="button" data-pt="reload">Refresh</button></div></div>
      ${S.partnersErr ? `<div class="note bad">${esc(S.partnersErr)}</div>` : ""}
      <p class="small muted">Businesses that introduce clients (Partner Agreement). Each introduction has its own Introduction ID; only the booking from it counts. The partner earns 20% of the Archē fee in the confirmed price once the booking is completed, or gives all of it to the client as a discount. Partners use their own page (partner.html); they never see the portal.</p>
      ${U.form ? partnerForm(U.form === "new" ? null : partner(U.form)) : ""}
      <div class="panel"><h2>Partners</h2>${rowsP ? `<div class="tbl"><table class="small"><thead><tr><th scope=col>ID</th><th scope=col>Company</th><th scope=col>Status</th><th scope=col>Agreement</th><th scope=col>Company check</th><th scope=col>Users</th><th scope=col></th></tr></thead><tbody>${rowsP}</tbody></table></div>` : `<p class="muted small">No partners yet. Add one once the agreement is signed.</p>`}</div>
      <div class="panel"><h2>On our website</h2>${(D.website || []).length ? `<p class="small">${D.website.map(w => `<b>${esc(w.name)}</b>${w.line ? ": " + esc(w.line) : ""}`).join("<br>")}</p><p class="small muted">These partners may be listed (Active, clause 9 in the signed agreement, listing approved by the partner). The website shows them once the list goes into the site's next build.</p>` : `<p class="small muted">No partner is listed yet. A partner appears here once it is Active, its signed agreement has clause 9 and it has approved the listing.</p>`}</div>
      ${sel ? `<div class="panel stack" id="ptUsers"><h2 style="margin:0">${esc(sel.data.company || sel.id)}: users and details</h2>
        <div class="row"><button class="btn small" type="button" data-pt="form|${esc(sel.id)}">Edit the details</button><button class="btn small" type="button" data-pt="only|${esc(sel.id)}">${U.only === sel.id ? "Show all introductions" : "Show only its introductions"}</button></div>
        ${stepsPanel(sel, D)}
        ${users.length ? `<div class="tbl"><table class="small"><thead><tr><th scope=col>Name</th><th scope=col>Email</th><th scope=col>Role</th><th scope=col></th></tr></thead><tbody>${users.map(u => `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${u.active ? (u.admin ? "Administrator" : "User") : "Removed"}</td><td>${u.active ? `<button class="btn small" type="button" data-pt="urem|${esc(u.user_id)}|${u.admin ? 1 : 0}">Remove</button>` : `<button class="btn small" type="button" data-pt="uon|${esc(u.user_id)}|${u.admin ? 1 : 0}">Give access again</button>`}</td></tr>`).join("")}</tbody></table></div>` : `<p class="small muted">No users yet.</p>`}
        <div class="fgrid"><label class="f" for="pu_nm">Name<input id="pu_nm"></label><label class="f" for="pu_em">Work email<input id="pu_em" type="email"></label><label class="check" for="pu_ad"><input type="checkbox" id="pu_ad"><span>Administrator of the partner's users</span></label></div>
        <div class="row"><button class="btn" type="button" data-pt="invite|${esc(sel.id)}" ${D.active[sel.id] ? "" : "disabled"}>Send the invitation</button>${D.active[sel.id] ? "" : `<span class="small muted">Users can be invited once the partner is Active.</span>`}</div></div>` : ""}
      <div class="panel"><h2>Introductions${U.only ? " · " + esc(partner(U.only).data.company || U.only) : ""}</h2>${intros.length ? `<div class="tbl"><table class="small"><thead><tr><th scope=col>ID</th><th scope=col>Client</th><th scope=col>Registered</th><th scope=col>Status</th><th scope=col>Trip</th><th scope=col class="num">Archē fee</th><th scope=col class="num">Partner</th><th scope=col></th></tr></thead><tbody>${intros.map(i => `<tr><td class="mono">${esc(i.id)}</td><td>${esc(i.client || "(details removed)")}${i.dup && i.dup.length ? `<br><span class="bad">Same client email also on ${i.dup.map(esc).join(", ")}: the first registration counts</span>` : ""}</td><td>${esc(fmtD((i.at || "").slice(0, 10)))}</td><td><span class="chip ${STATUS_CLS[i.status] || ""}">${esc(i.status)}</span>${i.why ? `<br><span class="muted">${esc(i.why)}</span>` : ""}</td><td>${esc(i.ref || (i.trip ? "Linked" : "–"))}</td><td class="num">${i.fee ? usd(i.fee) : "–"}</td><td class="num">${i.disc ? (i.toClient ? usd(i.toClient) + " to client" : "Discount") : i.share ? usd(i.share) : "–"}</td><td>${["Registered", "Quoted"].includes(i.status) ? (U.close === i.id ? `<select id="pc_why" aria-label="Status for the partner"><option>No booking</option><option>Client declined</option><option>Introduced first by another partner</option><option>Not accepted</option></select> <button class="btn small danger" type="button" data-pt="closeyes|${esc(i.id)}">Close</button>` : `<button class="btn small" type="button" data-pt="close|${esc(i.id)}">Close</button>`) : ""}${i.trip && ["Registered", "Quoted"].includes(i.status) ? (U.unlink === i.id ? `<label class="f" for="pu_why">Why it comes off the trip<input id="pu_why"></label><button class="btn small danger" type="button" data-pt="unlinkyes|${esc(i.id)}">Take it off the trip</button>` : ` <button class="btn small" type="button" data-pt="unlink|${esc(i.id)}">Take off the trip</button>`) : ""}</td></tr>`).join("")}</tbody></table></div>` : `<p class="small muted">No introductions yet.</p>`}</div>
      <div class="panel stack"><h2 style="margin:0">To pay</h2><p class="small muted">Pay the partner company first, through the banking partner, to the account the partner registered there (never from bank details on an invoice). Then record it here: Books posts it by itself. An invoice is for at least USD 500; smaller amounts carry forward until the agreement ends.</p>
        ${Object.keys(payable).length ? Object.entries(payable).map(([pid, list]) => { const tot = list.reduce((a, i) => a + i.share, 0), ok = tot >= 500 || (partner(pid).data || {}).status === "ended";
          return `<div class="note ${ok ? "info" : ""}"><b>${esc(partner(pid).data.company || pid)}</b>: ${list.map(i => `${esc(i.id)} ${usd(i.share)}`).join(" · ")} · total ${usd(tot)}${ok ? `<div class="row" style="margin-top:8px"><label class="f" for="pp_inv">Partner's invoice number<input id="pp_inv" data-pp="${esc(pid)}"></label><label class="f" for="pp_dt">Date paid<input id="pp_dt" type="date" data-pp="${esc(pid)}" value="${new Date().toISOString().slice(0, 10)}"></label><button class="btn primary" type="button" data-pt="pay|${esc(pid)}|${list.map(i => i.id).join(",")}">Record the payment</button></div>` : `<br><span class="small muted">Under USD 500: carries forward.</span>`}</div>`; }).join("") : `<p class="small muted">Nothing payable.</p>`}
        ${D.payments.length ? `<details class="small"><summary>Payments recorded (${D.payments.length})</summary><ul>${D.payments.map(p => `<li>${esc(p.date)} · ${esc(partner(p.partner).data.company || p.partner)} · ${usd(p.amount)} · invoice ${esc(p.invoice)} · ${esc((p.intros || []).join(", "))}</li>`).join("")}</ul></details>` : ""}</div>`;
  }
  window.vPartners = vPartners;
  const _rn = renderNow;
  renderNow = function(){ _rn(); if (S.view === "partners" && canSee() && !S.editing) { const m = $("main"); if (m) m.innerHTML = vPartners(); } };
  document.addEventListener("click", async e => {
    const b = e.target.closest && e.target.closest("[data-pt]"); if (!b || !canSee()) return;
    const [a, x, y] = b.dataset.pt.split("|"), U = PS();
    try {
      if (a === "new") { U.form = "new"; render(); return; }
      if (a === "cancel") { U.form = null; render(); return; }
      if (a === "edit") { U.open = U.open === x ? null : x; render(); return; }
      if (a === "form") { U.form = x; render(); return; }
      if (a === "only") { U.only = U.only === x ? null : x; render(); return; }
      if (a === "reload") { S.partnersData = undefined; render(); return; }
      if (a === "close") { U.close = x; render(); return; }
      if (a === "closeyes") { await papi({act: "dir.close", id: x, reason: ($("pc_why") || {}).value || "No booking"}); audit("Introduction closed", x); toast("Closed. The partner sees the status; the client's contact details are removed if there was no booking."); U.close = null; await load(); render(); return; }
      if (a === "unlink") { U.unlink = x; render(); return; }
      if (a === "unlinkyes") { await papi({act: "dir.unlink", id: x, reason: (($("pu_why") || {}).value || "").trim()}); toast("Taken off the trip. The broker removes the ID from the trip; the next trip can carry it."); U.unlink = null; await load(); render(); return; }
      if (a === "invite") { const j = await papi({act: "dir.invite", partner: x, name: ($("pu_nm") || {}).value || "", email: ($("pu_em") || {}).value || "", admin: !!($("pu_ad") || {}).checked}); toast(j.sent === "sent" ? "Invitation sent." : "Login made; the email was " + j.sent + "."); await load(); render(); return; }
      if (a === "urem" || a === "uon") { await papi({act: "dir.user", user_id: x, active: a === "uon", admin: y === "1"}); toast(a === "uon" ? "Access given again." : "Removed. They can no longer sign in to the partner page."); await load(); render(); return; }
      if (a === "kyb") { const rel = (($("pk_rel") || {}).value || "").trim();
        try { const j = await papi({act: "dir.kyb", partner: x, how: (($("pk_how") || {}).value || "").trim(), checkedAt: ($("pk_at") || {}).value || "", release: rel}); U.hit = null; toast(`Company check recorded: ${j.ref} (${j.outcome}).`); }
        catch(err){ if (/Possible match/.test(err.message)) U.hit = x; toast(err.message); }
        await load(); render(); return; }
      if (a === "doc") { const fl = ($("pd_file") || {}).files && $("pd_file").files[0]; if (!fl) { toast("Choose a file first."); return; }
        const assets = await claude.use("assets"); if (!assets) { toast("Document upload is not available here."); return; }
        toast(`Uploading ${fl.name}…`); const r = await assets.upload(fl, {folder: "partners/" + x});
        await papi({act: "dir.doc", partner: x, doc: {id: r.id, name: fl.name, kind: ($("pd_kind") || {}).value || "Other", size: fl.size}}); toast("Attached."); await load(); render(); return; }
      if (a === "pay") { const inv = (document.querySelector(`#pp_inv[data-pp="${x}"]`) || {}).value || "", dt = (document.querySelector(`#pp_dt[data-pp="${x}"]`) || {}).value || "";
        const j = await papi({act: "dir.pay", partner: x, ids: y.split(","), invoice: inv.trim(), date: dt}); toast(`Payment of ${usd(j.amount)} recorded. Books posts it.`); await load(); render(); return; }
    } catch(err){ toast(err.message); }
  });
  document.addEventListener("submit", async e => {
    if (!e.target || e.target.id !== "ptForm" || !canSee()) return; e.preventDefault();
    const v = id => (($(id) || {}).value || "").trim();
    try { const j = await papi({act: "dir.savePartner", partner: {id: e.target.dataset.id || "", company: v("pt_co"), reg: v("pt_reg"), country: v("pt_ct"), address: v("pt_ad"), signatory: v("pt_sg"), email: v("pt_em"), tax: v("pt_tx"), signedAt: v("pt_sa"), owners: v("pt_ow"), controllers: v("pt_cn"), publicity: {allowed: !!($("pw_ok") || {}).checked, name: v("pw_nm"), line: v("pw_ln"), url: v("pw_url"), approvedAt: v("pw_ap")}, status: v("pt_st")}});
      toast("Partner " + j.id + " saved."); PS().form = null; PS().open = j.id; await load(); render(); } catch(err){ toast(err.message); }
  });
})();
