/* ---------- New enquiry in three screens (Morten, 7 Dec 2026: "It should be the same on phone, tablet and laptop, so better
   break it down to what you suggest here on all three to keep one uniform standard") ----------
   The "Client and trip" part of the trip editor (manual Template B.1) shows one screen at a time: 1 Client, 2 Trip,
   3 Intake checklist, with Back and Next and a bar to jump between them. It is still one form: the screens not shown
   keep their values, so nothing is lost when moving between them and one Save stores everything. A new enquiry is
   saved from any screen (Save for now), as the note under the form says; Next checks the required fields of
   the screen it leaves. The Operator quote part is unchanged (one screen). */
let edReveal = null;   // set while the form is open: shows the screen that holds a field (used by the Still needed links)
const ED_STEPS = [["Client", "Client"], ["Trip", "Trip"], ["Intake checklist", "Intake checklist"]];
function edStepsInit(t){
  const f = $("edForm"); if (!f || S.tripAll) return;              // ?steps=all shows everything at once (as for the trip steps)
  const secs = ED_STEPS.map(([h]) => [...f.children].find(c => c.querySelector(":scope > h3") && c.querySelector(":scope > h3").textContent.trim() === h));
  if (secs.some(s => !s)) return;                                  // a layout we do not know: leave it as it is
  const isNew = !(t && t.did), head = f.querySelector(":scope > .head"), save = f.querySelector(':scope > .row button[type="submit"]');
  const bar = document.createElement("nav"); bar.className = "edsteps"; bar.setAttribute("aria-label", "Screens of this form");
  bar.innerHTML = ED_STEPS.map(([, label], i) => `<button type="button" data-eds="${i}"><span class="edn" aria-hidden="true">${i + 1}</span> ${label}</button>`).join("");
  head.after(bar);
  const nav = document.createElement("div"); nav.className = "row edsnav";
  nav.innerHTML = `<button class="btn" type="button" data-edsgo="-1">Back</button><span class="small muted" id="edsPos"></span><button class="btn primary" type="button" data-edsgo="1">Next</button>`;
  secs[2].after(nav);
  secs.forEach((s, i) => { s.dataset.edstep = i; });
  const show = i => {
    S.edStep = i;
    secs.forEach((s, k) => { s.style.display = k === i ? "" : "none"; });
    bar.querySelectorAll("[data-eds]").forEach(b => { const k = +b.dataset.eds; if (k === i) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); b.classList.toggle("on", k === i); b.classList.toggle("done", k < i); });
    nav.querySelector('[data-edsgo="-1"]').style.visibility = i ? "visible" : "hidden";
    nav.querySelector('[data-edsgo="1"]').style.display = i < secs.length - 1 ? "" : "none";
    $("edsPos").textContent = `${i + 1} of ${secs.length}`;
    if (save && f.dataset.part !== "quote") { save.classList.toggle("primary", !isNew || i === secs.length - 1); if (isNew) save.textContent = i === secs.length - 1 ? "Save the enquiry" : "Save for now"; }
  };
  const ok = i => { const bad = [...secs[i].querySelectorAll("input,select,textarea")].find(el => !el.checkValidity()); if (bad) { bad.reportValidity(); return false; } return true; };
  const go = to => { if (to > S.edStep && !ok(S.edStep)) return; show(Math.max(0, Math.min(secs.length - 1, to))); f.scrollIntoView({block:"start"}); const first = secs[S.edStep].querySelector("input,select,textarea"); if (first) first.focus({preventScroll:true}); };
  bar.addEventListener("click", e => { const b = e.target.closest("[data-eds]"); if (b) go(+b.dataset.eds); });
  nav.addEventListener("click", e => { const b = e.target.closest("[data-edsgo]"); if (b) go(S.edStep + +b.dataset.edsgo); });
  f.addEventListener("keydown", e => { if (e.key === "Enter" && !e.defaultPrevented && isNew && f.dataset.part !== "quote" && S.edStep < secs.length - 1 && e.target.matches("input:not([type=checkbox]):not(.apt)")) { e.preventDefault(); go(S.edStep + 1); } });
  f.addEventListener("invalid", e => { const s = e.target.closest("[data-edstep]"); if (s && +s.dataset.edstep !== S.edStep) show(+s.dataset.edstep); }, true);
  // the operator quote part is one screen: no bar there; back on Client and trip the bar returns on the same screen
  const part = () => { const q = f.dataset.part === "quote"; bar.hidden = q; nav.hidden = q; if (!q) show(S.edStep || 0); };
  new MutationObserver(part).observe(f, {attributes: true, attributeFilter: ["data-part"]});
  edReveal = el => { const s = el.closest && el.closest("[data-edstep]"); if (s && f.isConnected && f.dataset.part !== "quote") show(+s.dataset.edstep); };
  S.edStep = 0; show(0); part();
}
(function(){
  const css = document.createElement("style");
  css.textContent = `.edsteps{display:flex;gap:6px;flex-wrap:wrap;margin:2px 0 4px}
.edsteps button{display:inline-flex;align-items:center;gap:8px;background:transparent;border:1px solid var(--line2);color:var(--text);font:500 13px var(--body);padding:8px 14px;border-radius:999px;cursor:pointer;min-height:40px}
.edsteps button .edn{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;border:1px solid currentColor;font-size:12px}
.edsteps button.on{background:var(--steel);border-color:var(--steel);color:#fff}
.edsteps button.done{color:var(--ink)}
.edsnav{justify-content:space-between;align-items:center;margin-top:4px}
.edsteps[hidden],.edsnav[hidden]{display:none!important}
@media (max-width:760px){.edsteps button{flex:1 1 0;justify-content:center;padding:8px 6px;font-size:12.5px;line-height:1.2}}`;
  document.head.append(css);
  const _open = openEditor;
  openEditor = function(){ const r = _open.apply(this, arguments); try { edStepsInit(arguments[0]); } catch (e) {} return r; };
})();
