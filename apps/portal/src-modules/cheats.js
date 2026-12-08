/* ---------- Call cheat sheets (Morten, 8 Dec 2026: "I need the cheat sheet to be available for all brokers ... downloadable/printable
   version under training in the portal ... easy readable for each broker, psychologically arranged so it is easy to understand and follow") ----------
   Training > Call cheat sheets. The cards come from cheats.json, written by the manual build from apps/manual/cheat-sheets.json
   (the master, also Appendix B.7), so the manual, the academy, the portal and the printed pack always say the same.
   Each card runs in the order of the call: Use when, Open, Ask, Close, Avoid, After the call. "Which card?" maps what the
   client says to the card. Print all, or one card, one card per page. */
(function(){
  function cheatsLoad(){
    if (S.cheats || S.cheatsLoading) return; S.cheatsLoading = true;
    fetch("cheats.json", {cache: "no-cache"}).then(r => r.ok ? r.json() : null).then(j => { S.cheats = j || {cards: [], groups: [], index: []}; }, () => { S.cheats = {cards: [], groups: [], index: [], failed: true}; }).finally(() => { S.cheatsLoading = false; render(); });
  }
  const say = t => `<p style="margin:0;font-size:15px;line-height:1.55">“${esc(t)}”</p>`;
  const part = (label, body, tone) => `<div class="cc-part" style="border-left:4px solid ${tone};padding:6px 0 6px 12px;margin:10px 0"><p class="small" style="margin:0 0 4px;font-weight:600;letter-spacing:.02em">${label}</p>${body}</div>`;
  function card(c, gname, n){
    const asks = `<ol style="margin:0;padding-left:0;list-style:none">${c.ask.map(q => `<li style="margin:5px 0;display:flex;gap:8px;line-height:1.45"><span aria-hidden="true" style="flex:none;width:15px;height:15px;border:1.5px solid currentColor;border-radius:3px;margin-top:3px"></span><span>${esc(q)}</span></li>`).join("")}</ol>`;
    const avoid = `<ul style="margin:0;padding-left:18px">${c.avoid.map(q => `<li style="margin:3px 0">${esc(q)}</li>`).join("")}</ul>`;
    const after = `<ol style="margin:0;padding-left:20px">${c.after.map(q => `<li style="margin:3px 0">${esc(q)}</li>`).join("")}</ol>`;
    return `<details class="panel callcard" id="cc_${esc(c.id)}" style="margin:0 0 12px;padding:12px 16px;scroll-margin-top:210px" ${S.cheatsOpen === c.id ? "open" : ""}>
      <summary style="cursor:pointer;list-style:revert"><b style="font-size:16px">${n}. ${esc(c.title)}</b><br><span class="small muted">Use when: ${esc(c.when)}</span></summary>
      ${part("1 · Open: say", say(c.open), "var(--accent, #6e86a3)")}
      ${part("2 · Ask", asks, "var(--accent, #6e86a3)")}
      ${part("3 · Close: say", say(c.close), "var(--accent, #6e86a3)")}
      ${part("Avoid", avoid, "#c0392b")}
      ${part("After the call, in the portal", after, "var(--line, #9aa3ad)")}
      <div class="row noprint" style="margin-top:6px"><button class="btn small" type="button" data-cheat="print1" data-id="${esc(c.id)}">Print this card</button></div></details>`;
  }
  function callsView(){
    cheatsLoad();
    const C = S.cheats;
    if (!C) return `<p class="muted small">Loading the cheat sheets…</p>`;
    if (!C.cards.length) return `<p class="small">The cheat sheets could not be loaded. Reload the page, or open Appendix B.7 in the manual.</p>`;
    let n = 0; const num = {}; C.groups.forEach(([g]) => C.cards.filter(c => c.group === g).forEach(c => num[c.id] = ++n));
    const byId = Object.fromEntries(C.cards.map(c => [c.id, c]));
    const index = `<div class="panel noprint" style="margin-bottom:14px"><h2 style="margin-top:0">Which card?</h2><p class="small muted" style="margin:0 0 8px">Tap what the client says to open the card.</p>
      <div class="tbl"><table class="small"><thead><tr><th scope="col">The client says</th><th scope="col">Card</th></tr></thead><tbody>${C.index.map(([s, id]) => byId[id] ? `<tr><td>${esc(s)}</td><td><a href="#cc_${esc(id)}" data-cheat="open" data-id="${esc(id)}">${num[id]}. ${esc(byId[id].title)}</a></td></tr>` : "").join("")}</tbody></table></div></div>`;
    const groups = C.groups.map(([g, gn]) => { const cs = C.cards.filter(c => c.group === g); return cs.length ? `<h2 style="margin:18px 0 8px">${esc(gn)}</h2>${cs.map(c => card(c, gn, num[c.id])).join("")}` : ""; }).join("");
    return `<style>@media print{body *{visibility:hidden!important}#callsPrint,#callsPrint *{visibility:visible!important}#callsPrint{position:absolute;left:0;top:0;width:100%}#callsPrint .noprint{display:none!important}#callsPrint .callcard{break-after:page;border:none!important}#callsPrint .callcard.cc-skip{display:none!important}#callsPrint summary{list-style:none}#callsPrint summary::-webkit-details-marker{display:none}}</style>
      <div id="callsPrint" style="max-width:780px"><div class="row noprint" style="justify-content:space-between;margin-bottom:10px"><p class="small muted" style="margin:0;max-width:640px">${esc(C.intro)}</p><button class="btn small primary" type="button" data-cheat="printall">Print or save all as PDF</button></div>
      ${index}${groups}<p class="small muted">From the manual, Appendix B.7 · cards version ${esc(C.version || "")}</p></div>`;
  }
  function printCards(only){
    const cards = [...document.querySelectorAll("#callsPrint .callcard")];
    const was = cards.map(d => d.open);
    cards.forEach(d => { d.open = true; d.classList.toggle("cc-skip", !!only && d.id !== "cc_" + only); });
    setTimeout(() => { window.print(); cards.forEach((d, i) => { d.open = was[i]; d.classList.remove("cc-skip"); }); }, 50);
  }
  const _tabs = trTabs;
  trTabs = function(){ const h = _tabs(); const on = (S.trTab || "course") === "calls";
    return h.replace(/<\/div>$/, `<button class="btn ${on ? "primary" : ""}" type="button" role="tab" aria-selected="${on}" data-trtab="calls">Call cheat sheets</button></div>`); };
  const _vT = vTraining;
  vTraining = function(){
    if ((S.trTab || "course") !== "calls") return _vT();
    return `<div class="head"><div><h1>Training</h1><p class="muted small">Call cheat sheets: what to say, what to ask and what to avoid, card by card (manual Appendix B.7).</p></div></div>` + trTabs() + callsView();
  };
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-cheat]"); if (!b) return;
    if (b.dataset.cheat === "open") { e.preventDefault(); S.cheatsOpen = b.dataset.id; render(); setTimeout(() => { const el = $("cc_" + b.dataset.id); if (el) el.scrollIntoView({block: "start"}); }, 30); return; }
    if (b.dataset.cheat === "printall") { printCards(null); return; }
    if (b.dataset.cheat === "print1") { printCards(b.dataset.id); }
  });
  window.callsView = callsView;
})();
