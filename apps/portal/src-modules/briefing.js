/* ---------- Weekly broker briefing (Morten, 4 and 7 Dec 2026; CLAUDE.md, Writing, Weekly broker briefing; manual 12.7, Appendix H) ----------
   A friendly, positive issue each week. The Director starts the draft (the week's broker changes from the change log, and
   three checked quotes to pick from: sales, inspirational, aviation or service), edits it, ticks who gets it (brokers, and
   people close to finishing joining) and presses Send: each person gets one short email with a link, and reads the issue
   here, where "I have read this" is logged. Nothing goes out before Send. Everything goes through /api/briefing. */
(function(){
  const local = () => !window.__sb || !!window.__TEST_AS;
  async function bapi(body){
    const sess = (await window.__sb.auth.getSession()).data.session;
    const r = await fetch("/api/briefing", {method: "POST", headers: {"content-type": "application/json", authorization: "Bearer " + ((sess || {}).access_token || "")}, body: JSON.stringify(body)});
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || "Could not reach the briefing."); return j;
  }
  const B = () => S.brf || (S.brf = {});
  const isDir = () => !!S.isOwner && acting() === "owner" && !S.preview;
  const KIND = {sales: "Sales", inspirational: "Inspirational", aviation: "Aviation and service"};
  const paras = t => String(t || "").split(/\n{2,}/).map(p => p.trim()).filter(Boolean).map(p => `<p style="margin:0 0 12px">${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
  if (typeof FIELD_HELP === "object") Object.assign(FIELD_HELP, {
    br_title: "The issue's title, as it shows in the email and the portal.",
    br_hello: "The opening lines, in a friendly and positive tone.",
    br_habits: "Optional: one or two small habits or tips that make a difference this week.",
    br_soon: "Optional: what is coming next, in a line or two.",
    br_extra: "Email addresses of people without a portal login who should get a copy of the whole issue, separated by commas. There is no read log for them.",
    br_spot_h: "Optional: the heading of one topic told in full this week.", br_spot: "The topic in a few short paragraphs: what it is, what brokers do with it.",
    br_sign: "How the issue is signed.",
    br_qt: "Your own quote: the words exactly as published, never reworded.", br_qw: "The person who said or wrote it.", br_qs: "Where it was published (book and year, letter, speech), so anyone can check it.",
  });

  // the issue as everyone reads it: the quote first, then the news (the layout of the briefing: charcoal and silver)
  function issueHtml(x){
    const q = x.quote;
    const day = x.sentAt ? new Date(x.sentAt).toLocaleDateString("en-GB", {day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Singapore"}).toUpperCase() : "DRAFT";
    // the agreed layout (docs/drafts/newsletter-2026-12-07.html): the Archē logo on white, then the quote in charcoal, then the news
    return `<article class="brf" style="max-width:640px;margin:0 auto;border:1px solid #d9dce1;background:#fff;color:#3b4047;font-family:'Hanken Grotesk',Helvetica,Arial,sans-serif">
      <div style="text-align:center;padding:26px 28px 16px;border-bottom:3px solid #2b2e33"><img src="img/arche-email-logo.png" width="150" alt="Archē Executive" style="display:inline-block;width:150px;height:auto"><p style="margin:12px 0 0;font-size:12px;letter-spacing:.22em;color:#5d636b">BROKER BRIEFING · No. ${esc(String(x.number || ""))} · ${esc(day)}</p></div>
      ${q ? `<div style="background:#2b2e33;color:#fff;padding:30px 34px 26px"><p style="margin:0;font-family:Prata,Georgia,serif;font-size:40px;line-height:.6;color:#c6cbd2" aria-hidden="true">“</p><p style="margin:6px 0 14px;font-family:Prata,Georgia,serif;font-size:22px;line-height:1.45;color:#fff">${esc(q.text)}</p><p style="margin:0;font-size:14px;color:#d5d9de">${esc(q.who)}, ${esc(q.source)}</p></div>` : ""}
      <div style="padding:24px 28px">${paras(x.hello)}
        ${(x.items || []).length ? `<h3 style="font-family:Prata,Georgia,serif;font-weight:400;margin:18px 0 8px;color:#1d2024">Good news this week</h3><ul style="margin:0 0 12px;padding-left:20px">${x.items.map(i => `<li style="margin:0 0 8px">${i.h ? `<b style="color:#1d2024">${esc(i.h)}</b> ` : ""}${esc(i.text)}</li>`).join("")}</ul>` : ""}
        ${x.spot && x.spot.text ? `<div style="margin:20px 0 4px;padding:16px 18px;background:#f4f5f7;border-left:3px solid #2b2e33"><h3 style="font-family:Prata,Georgia,serif;font-weight:400;margin:0 0 8px;color:#1d2024">${esc(x.spot.h || "")}</h3>${paras(x.spot.text)}</div>` : ""}
        ${x.habits ? `<h3 style="font-family:Prata,Georgia,serif;font-weight:400;margin:18px 0 8px;color:#1d2024">Small habits, big difference</h3>${paras(x.habits)}` : ""}
        ${x.soon ? `<h3 style="font-family:Prata,Georgia,serif;font-weight:400;margin:18px 0 8px;color:#1d2024">Coming soon</h3>${paras(x.soon)}` : ""}
        <p style="margin:18px 0 0">${esc(x.signoff || "")}</p></div></article>`;
  }
  window.briefingIssueHtml = issueHtml;

  async function loadMine(){ try { B().mine = (await bapi({act: "mine"})).issues || []; B().err = ""; } catch(e){ B().mine = B().mine || []; B().err = e.message; } }
  async function loadDir(){ try { B().dir = await bapi({act: "dir.list"}); B().err = ""; } catch(e){ B().dir = B().dir || {issues: [], reads: [], people: []}; B().err = e.message; } }
  const unread = () => (B().mine || []).filter(i => !i.readAt).length;

  function readerPanel(i){
    return `${issueHtml(i)}<div class="row" style="justify-content:center;margin:14px 0 4px">${i.readAt ? `<span class="chip c-flown">Read ${esc(fmtD(i.readAt))}</span>` : `<button class="btn primary" type="button" data-brf="read|${esc(i.id)}">I have read this</button>`}</div>`;
  }
  function vReader(){
    if (B().mine === undefined) { loadMine().then(() => render()); return `<div class="panel"><p class="muted">Loading the briefing…</p></div>`; }
    const L = B().mine, open = L.find(i => i.id === (S.sel || B().open)) || L.find(i => !i.readAt) || L[0];
    return `<div class="head"><h1>Briefing</h1></div>${B().err ? `<div class="note bad">${esc(B().err)}</div>` : ""}
      <p class="small muted">Every week: what is new at Archē, in a few minutes. Read it and press "I have read this" at the end.</p>
      ${open ? readerPanel(open) : `<div class="panel empty"><p>No briefing yet. The first one arrives soon.</p></div>`}
      ${L.length > 1 ? `<div class="panel"><h2>Earlier issues</h2><ul>${L.map(i => `<li><a href="#/briefing/${esc(i.id)}" data-brf="open|${esc(i.id)}">${esc(i.title)}</a> · ${esc(fmtD(i.sentAt))}${i.readAt ? "" : " · <b>not read yet</b>"}</li>`).join("")}</ul></div>` : ""}`;
  }

  function vDirector(){
    if (B().dir === undefined) { loadDir().then(() => render()); return `<div class="panel"><p class="muted">Loading the briefing…</p></div>`; }
    const D = B().dir, wk = D.issues.find(i => (i.data || {}).status === "draft"), U = B();
    const sent = D.issues.filter(i => (i.data || {}).status === "sent");
    const nm = id => { const p = D.people.find(p => p.id === id); return p ? p.name : (typeof window.nm === "function" ? window.nm(id) : id.slice(0, 8)); };
    let draft = "";
    if (wk) {
      const x = wk.data || {}, picked = (x.quote || {}).id;
      if (U.toFor !== wk.id) { U.to = Object.fromEntries(D.people.map(p => [p.id, !!p.on])); U.toFor = wk.id; }
      const qCard = q => `<label class="check" style="align-items:flex-start;padding:10px;border:1px solid var(--line,#d9dce1);margin:0 0 8px"><input type="radio" name="br_q" value="${esc(q.id)}" ${picked === q.id ? "checked" : ""} data-brf="pick|${esc(q.id)}"><span><b>${esc(KIND[q.kind] || q.kind)}</b><br>"${esc(q.text)}"<br><span class="small muted">${esc(q.who)}, ${esc(q.source)}</span></span></label>`;
      draft = `<div class="panel stack" id="brDraft"><h2 style="margin:0">${esc(x.title)} · draft</h2>
        <p class="small muted">Nothing goes out until you press Send. Pick the quote that opens the issue, tick the changes to include, add a line if you like, then tick who gets it.</p>
        ${x.lowQuotes ? `<div class="note">Fewer than six unused quotes are left in the quote bank. Add checked quotes (docs/QUOTES.json), or type your own below with its source.</div>` : ""}
        <h3 style="margin:8px 0 4px">1. The quote (the first thing they read)</h3>${(x.quotes || []).map(qCard).join("") || `<p class="small">No quotes left in the bank: add your own below.</p>`}
        ${x.quote && x.quote.own ? `<div class="note info">Your own quote: "${esc(x.quote.text)}" · ${esc(x.quote.who)}, ${esc(x.quote.source)}</div>` : ""}
        <details><summary class="small">Use your own quote instead</summary><div class="fgrid"><label class="f" for="br_qt">The words, exactly as published<textarea id="br_qt" rows="2"></textarea></label><label class="f" for="br_qw">Who<input id="br_qw"></label><label class="f" for="br_qs">Where it was published<input id="br_qs"></label></div><button class="btn small" type="button" data-brf="own|${esc(wk.id)}">Use this quote</button></details>
        <h3 style="margin:8px 0 4px">2. The words</h3>
        <div class="fgrid"><label class="f" for="br_title">Title<input id="br_title" value="${esc(x.title)}"></label><label class="f" for="br_sign">Signed<input id="br_sign" value="${esc(x.signoff)}"></label></div>
        <label class="f" for="br_hello">Opening<textarea id="br_hello" rows="4">${esc(x.hello)}</textarea></label>
        <fieldset style="border:0;padding:0;margin:0"><legend class="small"><b>Good news this week</b> (from the change log, broker items only)</legend>${(x.items || []).map((it, n) => `<label class="check" style="align-items:flex-start"><input type="checkbox" data-bri="${n}" ${it.on ? "checked" : ""}><span class="small">${esc(fmtD(it.date))}: ${it.h ? "<b>" + esc(it.h) + "</b> " : ""}${esc(it.text)}</span></label>`).join("") || `<p class="small muted">No new broker items in the change log since the last issue.</p>`}</fieldset>
        <label class="f" for="br_spot_h">In focus (one topic told in full; leave empty to leave it out)<input id="br_spot_h" value="${esc((x.spot || {}).h || "")}"></label>
        <label class="f" for="br_spot">In focus: the text<textarea id="br_spot" rows="6">${esc((x.spot || {}).text || "")}</textarea></label>
        <label class="f" for="br_habits">Small habits, big difference<textarea id="br_habits" rows="3">${esc(x.habits || "")}</textarea></label>
        <label class="f" for="br_soon">Coming soon<textarea id="br_soon" rows="3">${esc(x.soon || "")}</textarea></label>
        <div class="row"><button class="btn" type="button" data-brf="save|${esc(wk.id)}">Save the draft</button><button class="btn" type="button" data-brf="prev|${esc(wk.id)}">${U.prev ? "Hide the preview" : "Preview"}</button><button class="btn quiet" type="button" data-brf="del|${esc(wk.id)}">Delete the draft</button></div>
        ${U.prev ? issueHtml(x) : ""}
        <h3 style="margin:8px 0 4px">3. Who gets it</h3>
        <p class="small muted">Brokers, and people close to finishing joining (half the academy or more, or an agreement in progress). Untick anyone who should not get this issue.</p>
        ${(() => { const box = p => `<label class="check"><input type="checkbox" data-brt="${esc(p.id)}" ${U.to[p.id] ? "checked" : ""}><span>${esc(p.name)} <span class="small muted">· ${p.kind === "member" ? "broker" : p.kind === "joining" ? "joining" + (p.progress ? ", " + esc(p.progress) : "") : "portal login"}</span></span></label>`;
          const main = D.people.filter(p => p.kind !== "other"), other = D.people.filter(p => p.kind === "other");
          return (main.length ? main.map(box).join("") : `<p class="small">No brokers or joiners yet.</p>`)
            + (other.length ? `<details ${other.some(p => U.to[p.id]) ? "open" : ""}><summary class="small"><b>Add others with a portal login (${other.length})</b>, for example the other owner</summary>${other.map(box).join("")}</details>` : ""); })()}
        <label class="f" for="br_extra">Also send a copy by email to (people without a portal login; addresses separated by commas; they get the whole issue in the email, without the read log)<input id="br_extra" value="${esc(U.extra || "")}" placeholder="name@example.com"></label>
        <div class="row" style="margin-top:8px"><button class="btn primary" type="button" data-brf="send|${esc(wk.id)}">Send to ${Object.values(U.to || {}).filter(Boolean).length} people</button></div></div>`;
    }
    const readsOf = id => D.reads.filter(r => r.briefing_id === id);
    return `<div class="head"><h1>Briefing</h1><div class="row">${wk ? "" : `<button class="btn primary" type="button" data-brf="new">Start this week's draft</button>`}<button class="btn" type="button" data-brf="reload">Refresh</button></div></div>
      ${B().err ? `<div class="note bad">${esc(B().err)}</div>` : ""}
      <p class="small muted">One issue a week for brokers and people close to finishing joining: a checked quote first, then the week's changes from the change log. Each person gets one short email with a link and reads it here; you see who has read it.</p>
      ${draft}
      <div class="panel"><h2>Sent</h2>${sent.length ? `<div class="tbl"><table class="small"><thead><tr><th scope=col>Issue</th><th scope=col>Sent</th><th scope=col>Read</th><th scope=col>Not read yet</th></tr></thead><tbody>${sent.map(i => { const x = i.data || {}, rd = readsOf(i.id), who = new Set(rd.map(r => r.user_id)), not = (x.to || []).filter(id => !who.has(id));
        return `<tr><td><a href="#" data-brf="view|${esc(i.id)}">${esc(x.title)}</a></td><td>${esc(fmtD(x.sentAt))}</td><td>${rd.length} of ${(x.to || []).length}${(x.copies || []).length ? ` <span class="muted">(+ ${(x.copies || []).length} by email)</span>` : ""}${rd.length ? `<br><span class="muted">${rd.map(r => esc(nm(r.user_id)) + " " + esc(fmtD(r.at))).join(", ")}</span>` : ""}</td><td>${not.map(id => esc(nm(id))).join(", ") || "—"}</td></tr>`; }).join("")}</tbody></table></div>` : `<p class="muted">Nothing sent yet.</p>`}
      ${U.view ? (() => { const i = sent.find(s => s.id === U.view); if (!i) return ""; const had = new Set((i.data || {}).to || []), more = D.people.filter(p => !had.has(p.id));
        return `<div class="panel stack" style="margin-top:12px"><h3 style="margin:0">Pass ${esc((i.data || {}).title || "")} on to more people</h3>
          ${more.length ? `<details><summary class="small"><b>People with a portal login who did not get it (${more.length})</b></summary>${more.map(p => `<label class="check"><input type="checkbox" data-brc="${esc(p.id)}"><span>${esc(p.name)} <span class="small muted">· ${p.kind === "member" ? "broker" : p.kind === "joining" ? "joining" : "portal login"}</span></span></label>`).join("")}</details>` : ""}
          <label class="f" for="br_cextra">Send a copy by email to (addresses separated by commas)<input id="br_cextra" placeholder="name@example.com"></label>
          <div class="row"><button class="btn primary" type="button" data-brf="copy|${esc(i.id)}">Send</button></div></div>` + issueHtml(i.data || {}); })() : ""}</div>`;
  }
  function vBriefing(){
    if (local()) return `<div class="panel"><h1>Briefing</h1><p class="muted">The briefing works in the live portal only: the test version has no issues.</p></div>`;
    return isDir() ? vDirector() : vReader();
  }
  window.vBriefing = vBriefing;

  // the menu: Briefing for everyone signed in to the portal, with the number not read yet
  const _nav = navItems;
  navItems = function(){
    const items = _nav(); if (!items.length || items.some(x => x[0] === "briefing")) return items;
    if (!local() && !isDir() && B().mine === undefined && !B().loading) { B().loading = true; loadMine().then(() => { B().loading = false; render(); }); }
    const n = isDir() ? 0 : unread(), i = items.findIndex(x => x[0] === "help");
    items.splice(i < 0 ? items.length : i, 0, ["briefing", n ? `Briefing (${n} new)` : "Briefing"]); return items;
  };
  // people joining: the newest issue sent to them, at the top of their joining steps
  const _vp = vPending;
  vPending = function(){
    const base = _vp(); if (local()) return base;
    if (B().mine === undefined && !B().loading) { B().loading = true; loadMine().then(() => { B().loading = false; render(); }); }
    const i = (B().mine || []).find(x => !x.readAt);
    return i ? `<div class="panel stack"><h2 style="margin:0">This week's briefing</h2><p class="small muted">You are close to joining, so you get the weekly briefing too.</p>${readerPanel(i)}</div>${base}` : base;
  };

  document.addEventListener("change", e => {
    const t = e.target; if (!t || !t.dataset) return;
    if (t.dataset.brt !== undefined) { B().to = {...(B().to || {}), [t.dataset.brt]: t.checked}; render(); }
  });
  document.addEventListener("click", async e => {
    const b = e.target.closest && e.target.closest("[data-brf]"); if (!b) return;
    const [a, x] = b.dataset.brf.split("|"), U = B();
    const v = id => ($(id) || {}).value;
    const patch = () => ({title: v("br_title"), signoff: v("br_sign"), hello: v("br_hello"), habits: v("br_habits"), soon: v("br_soon"), spotH: v("br_spot_h"), spotText: v("br_spot"), items: [...document.querySelectorAll("[data-bri]")].map(c => c.checked)});
    try {
      if (a === "read") { await bapi({act: "read", id: x}); toast("Thank you. Marked as read."); U.mine = undefined; render(); return; }
      if (a === "open") { e.preventDefault(); U.open = x; S.sel = x; render(); return; }
      if (!isDir()) return;
      if (a === "reload") { U.dir = undefined; render(); return; }
      if (a === "new") { await bapi({act: "dir.draft"}); U.dir = undefined; render(); return; }
      if (a === "view") { e.preventDefault(); U.view = U.view === x ? null : x; render(); return; }
      if (a === "prev") { const j = await bapi({act: "dir.save", id: x, patch: patch()}); Object.assign(U.dir.issues.find(i => i.id === x), {data: j.data}); U.prev = !U.prev; render(); return; }
      if (a === "pick") { const j = await bapi({act: "dir.save", id: U.dir.issues.find(i => (i.data || {}).status === "draft").id, patch: {...patch(), pick: x}}); Object.assign(U.dir.issues.find(i => (i.data || {}).status === "draft"), {data: j.data}); render(); return; }
      if (a === "own") { const j = await bapi({act: "dir.save", id: x, patch: {...patch(), pick: {text: v("br_qt"), who: v("br_qw"), source: v("br_qs")}}}); Object.assign(U.dir.issues.find(i => i.id === x), {data: j.data}); toast("Your quote opens the issue."); render(); return; }
      if (a === "save") { const j = await bapi({act: "dir.save", id: x, patch: patch()}); Object.assign(U.dir.issues.find(i => i.id === x), {data: j.data}); toast("Draft saved."); render(); return; }
      if (a === "copy") {
        const to = [...document.querySelectorAll("[data-brc]")].filter(c => c.checked).map(c => c.dataset.brc);
        const extra = (v("br_cextra") || "").split(/[,;\s]+/).map(e => e.trim()).filter(Boolean);
        if (extra.some(e => !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(e))) { toast("Check the email addresses: one of them is not an email address."); return; }
        if (!to.length && !extra.length) { toast("Tick someone, or add an email address."); return; }
        if (!confirm(`Pass this issue on now? ${to.length ? `${to.length} with a portal login get the short email with the link` : ""}${to.length && extra.length ? ", and " : ""}${extra.length ? `${extra.length} get a copy of the whole issue by email` : ""}.`)) return;
        const j = await bapi({act: "dir.copy", id: x, to, extra}); const ok = j.result.filter(r => r.sent === "sent").length;
        toast(`Sent to ${ok} of ${j.result.length}.`); U.dir = undefined; render(); return;
      }
      if (a === "del") { if (!confirm("Delete this draft? You can start a new one.")) return; await bapi({act: "dir.delete", id: x}); U.dir = undefined; render(); return; }
      if (a === "send") {
        await bapi({act: "dir.save", id: x, patch: patch()});
        const to = Object.entries(U.to || {}).filter(([, on]) => on).map(([id]) => id);
        const extra = (v("br_extra") || "").split(/[,;\s]+/).map(e => e.trim()).filter(Boolean); U.extra = v("br_extra") || "";
        if (extra.some(e => !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(e))) { toast("Check the extra email addresses: one of them is not an email address."); return; }
        const n = to.length + extra.length;
        if (!confirm(`Send this issue now? ${to.length} ${to.length === 1 ? "person gets" : "people get"} one short email with a link to read it in the portal${extra.length ? `, and ${extra.length} ${extra.length === 1 ? "address gets" : "addresses get"} a copy of the whole issue by email` : ""}. It cannot be unsent.`)) return;
        const j = await bapi({act: "dir.send", id: x, to, extra}); const ok = j.result.filter(r => r.sent === "sent").length;
        audit("Briefing sent", `${x} · ${ok} of ${n}`); toast(ok === n ? `Sent to ${ok}.` : `${ok} of ${n} emails went out; the issue is in the portal for everyone ticked.`); U.dir = undefined; U.extra = ""; render(); return;
      }
    } catch(err){ toast(err.message); }
  });
})();
