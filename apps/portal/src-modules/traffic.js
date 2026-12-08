/* ---------- Website statistics and organisation links (Morten, 26 Oct 2026) ----------
   "Ensure that all traffic is monitored and used for internal analytical improvements and sales push (prospects)."
   The website (track.js → /api/collect → submit_visit) records visits without cookies or browser storage; the IP
   address is never stored. Supabase migration 0017_site_traffic.sql.
   - Owner: Website page (visits, sources, campaigns, countries, sections reached, what was used, enquiries sent,
     suggestions to improve the site, and which organisation links were opened).
   - Brokers: a website link per lead (archeaviation.com/?r=CODE). When the organisation opens it, Today shows it so
     the broker can follow up while the interest is warm. Brokers see only their own links (database rule).
   - Website enquiries on Today show where the visitor came from. */
(function(){
  if (!window.__sb) return;                                   // live platform only
  const sb = () => window.__sb;
  const SITE = "https://archeaviation.com";
  const KIND = {call:"Call", whatsapp:"WhatsApp", email:"Email", quote_start:"Quote form started", quote_sent:"Quote sent", callback_start:"Call-back started", callback_sent:"Call-back sent", finder:"Aircraft finder", language:"Language", portal:"Portal link", section:"Section"};
  const SEC = {services:"Services", why:"Why Archē", fleet:"Aircraft", journey:"How it works", contact:"Contact"};
  const CTRY = c => { try { return new Intl.DisplayNames(["en"], {type: "region"}).of(c) || c; } catch(e){ return c || "?"; } };
  const pct = (a, b) => b ? Math.round(100 * a / b) + "%" : "–";
  S.web = S.web || {days: 30, stats: null, loading: false, err: "", links: null, opens: null, byCode: {}, ev: null, evErr: "", hideOwn: true};
  /* Our own visits (Morten, 8 Dec 2026: "show gains and potential areas of improvement"): the Director names the towns we
     work from in config/website, and visits from them are left out by default, with the data-centre towns where
     automated checks come from. The raw events are read here (owner only, as the database allows) so every figure can
     leave them out and be compared with the period before. */
  const addFieldHelp = () => { if (S.web.fh) return; S.web.fh = true; Object.assign(FIELD_HELP, {
    web_hideown: "Leaves out visits from our own towns and from data centres, where automated checks come from, in every figure on this page.",
    web_own: "The towns we work from, separated by commas, written as in the table of cities (for example Hua Hin)."
  }); };   // FIELD_HELP is declared after this module runs
  const BOTS = ["Ashburn", "Council Bluffs", "Prineville", "Boardman", "The Dalles", "Santa Clara", "Des Moines", "Forest City", "Altoona"];
  const ownTowns = () => ((S.webCfg || {}).own || ["Hua Hin"]).map(x => String(x).trim()).filter(Boolean);
  function cfgWatch(){ if (!S.db || S.subs["config/website"]) return; watchDoc("config/website", snap => { S.webCfg = snap.exists ? snap.data() : {}; render(); }); }
  async function loadEvents(){
    const span = S.web.days <= 180 ? S.web.days * 2 : S.web.days, since = new Date(Date.now() - span * 864e5).toISOString();
    let rows = [];
    for (let i = 0; i < 60; i++) {
      const r = await sb().from("site_events").select("at,visit,kind,detail,path,ref,utm,code,device,secs,country,city").gte("at", since).order("id").range(i * 1000, i * 1000 + 999);
      if (r.error) throw r.error;
      rows = rows.concat(r.data || []); if ((r.data || []).length < 1000) return rows;
    }
    throw new Error("too many");
  }
  async function loadStats(){
    if (S.web.loading) return; S.web.loading = true; S.web.err = ""; S.web.evErr = ""; cfgWatch();
    try { const r = await sb().rpc("site_stats", {days: S.web.days}); if (r.error) throw r.error; S.web.stats = r.data || {}; }
    catch(e){ S.web.err = /site_stats|function|PGRST20/.test(String((e && (e.message || e.code)) || e)) ? "missing" : String(e.message || e); }
    if (!S.web.err) { try { S.web.ev = await loadEvents(); } catch(e){ S.web.ev = null; S.web.evErr = String((e && e.message) || e) === "too many" ? "too many" : "failed"; } }
    S.web.loading = false; S.web.at = Date.now(); render();
  }
  const tbl = (rows, head, fmt) => rows && rows.length ? `<div style="overflow-x:auto;max-width:100%"><table class="small"><thead><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(fmt).join("")}</tbody></table></div>` : `<p class="small muted">Nothing yet.</p>`;
  /* the same figures as site_stats, from the raw events, for one period and without the visits left out */
  function agg(ev, from, to, skip){
    const inP = ev.filter(e => e.at >= from && e.at < to), V = {};
    inP.forEach(e => { if (e.kind === "view" && !V[e.visit]) V[e.visit] = e; });
    const keep = new Set(Object.keys(V).filter(k => !skip(V[k]))), E = inP.filter(e => keep.has(e.visit)), vs = [...keep].map(k => V[k]);
    const count = (arr, f, lim) => { const o = {}; arr.forEach(x => { const k = f(x); o[k] = (o[k] || 0) + 1; }); return Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, lim || 99).map(([k, n]) => ({k, n})); };
    const distinct = (kind, f) => { const o = {}; E.filter(e => e.kind === kind).forEach(e => { const k = f(e); (o[k] = o[k] || new Set()).add(e.visit); }); return Object.entries(o).map(([k, s]) => ({k, n: s.size})).sort((a, b) => b.n - a.n); };
    const actions = {}; E.forEach(e => { (actions[e.kind] = actions[e.kind] || new Set()).add(e.visit); }); Object.keys(actions).forEach(k => actions[k] = actions[k].size);
    const src = v => (v.utm && v.utm.source) || v.ref || "direct", secs = E.filter(e => e.kind === "leave" && e.secs >= 1 && e.secs <= 7200).map(e => e.secs);
    const sent = new Set(E.filter(e => e.kind === "quote_sent" || e.kind === "callback_sent").map(e => e.visit));
    const short = vs.filter(v => { const l = E.filter(e => e.visit === v.visit && e.kind === "leave"); return l.length && Math.max(...l.map(e => e.secs)) < 10; }).length;
    return {visits: vs.length, left: Object.keys(V).length - vs.length, short,
      byDay: count(vs, v => v.at.slice(0, 10)).sort((a, b) => a.k.localeCompare(b.k)).map(x => ({d: x.k, n: x.n})),
      sources: count(vs, src, 15), countries: count(vs, v => v.country || "?", 15), cities: count(vs, v => (v.city || "?") + ", " + (v.country || "?"), 15),
      pages: count(vs, v => v.path, 10), devices: count(vs, v => v.device || "?"),
      campaigns: count(vs.filter(v => v.utm && v.utm.campaign), v => v.utm.campaign, 15).map(c => ({...c, sent: vs.filter(v => v.utm && v.utm.campaign === c.k && sent.has(v.visit)).length})),
      sections: distinct("section", e => e.detail), finder: distinct("finder", e => e.detail).slice(0, 10), actions,
      avgSecs: secs.length ? Math.round(secs.reduce((a, b) => a + b, 0) / secs.length) : 0};
  }
  function periods(){
    const ev = S.web.ev; if (!ev) return null;
    const own = ownTowns(), skip = v => S.web.hideOwn && (own.includes(v.city) || BOTS.includes(v.city));
    const now = new Date(Date.now() + 6e4).toISOString(), d = S.web.days, from = new Date(Date.now() - d * 864e5).toISOString(), prevFrom = new Date(Date.now() - 2 * d * 864e5).toISOString();
    return {cur: agg(ev, from, now, skip), prev: d <= 180 ? agg(ev, prevFrom, from, skip) : null};
  }
  const sentOf = s => ((s.actions || {}).quote_sent || 0) + ((s.actions || {}).callback_sent || 0);
  const contactOf = s => ((s.actions || {}).call || 0) + ((s.actions || {}).whatsapp || 0) + ((s.actions || {}).email || 0);
  function delta(a, b){
    if (b === null || b === undefined) return "";
    if (!b) return a ? `<div class="small" style="color:var(--good,#2e7d4f)">▲ new (none before)</div>` : `<div class="small muted">same as before</div>`;
    const p = Math.round(100 * (a - b) / b);
    return p === 0 ? `<div class="small muted">same as before (${b})</div>` : `<div class="small" style="color:${p > 0 ? "var(--good,#2e7d4f)" : "var(--bad,#b3261e)"}">${p > 0 ? "▲" : "▼"} ${Math.abs(p)}% (before: ${b})</div>`;
  }
  /* what grew: new sources, countries and pages against the period before */
  function gains(c, p){
    if (!p) return [];
    const out = [], grew = (cur, prev, label, name) => cur.forEach(x => { const was = (prev.find(y => y.k === x.k) || {}).n || 0; if (x.n >= 3 && x.n >= 2 * Math.max(1, was)) out.push(`${label} ${name(x.k)}: ${x.n} visits${was ? ` (before: ${was})` : " (new)"}.`); });
    if (c.visits > p.visits) out.push(`Visits up from ${p.visits} to ${c.visits}.`);
    grew(c.sources.filter(x => x.k !== "direct"), p.sources, "Source", k => k);
    grew(c.countries, p.countries, "Country", CTRY);
    grew(c.pages, p.pages, "Page", k => k);
    if (sentOf(c) > sentOf(p)) out.push(`Enquiries up from ${sentOf(p)} to ${sentOf(c)}.`);
    if (contactOf(c) > contactOf(p)) out.push(`Calls, WhatsApp and email clicks up from ${contactOf(p)} to ${contactOf(c)}.`);
    return out.slice(0, 8);
  }
  function ideas(s, cut){
    const a = s.actions || {}, v = s.visits || 0, out = [];
    if (cut) out.push(`${cut} visits from our own towns and from data centres are left out of every figure here. Untick "Leave out our own visits" to see them.`);
    const social = (s.sources || []).filter(x => /facebook|instagram|linkedin|t\.co|twitter/.test(x.k)).reduce((n, x) => n + x.n, 0);
    if (social >= 5) out.push(`${social} visits came from social media. Links in our posts and profiles stay short, with no campaign tag (Morten, 8 Dec 2026), so compare the days of these visits with the days posts went out to see which post brought them.`);
    if (!(s.sources || []).some(x => /google|bing|duckduckgo|yahoo|baidu/.test(x.k))) out.push("No visits from search engines. While the website is in preview it is closed to them; at launch, search is the biggest channel to watch.");
    if (v < 30) return out.concat([`Too few visits (${v}) for firmer conclusions. More suggestions appear from 30 visits.`]);
    const secN = k => ((s.sections || []).find(x => x.k === k) || {}).n || 0;
    if (s.short / v > 0.3) out.push(`${pct(s.short, v)} of visitors leave within 10 seconds. The first screen must say at once what we do and how to reach us.`);
    else if ((s.avgSecs || 0) && s.avgSecs < 25) out.push(`Visitors stay ${s.avgSecs} seconds on average. The first screen must say what we do and how to reach us at once.`);
    if ((a.quote_start || 0) >= 5 && (a.quote_sent || 0) / a.quote_start < 0.4) out.push(`${pct(a.quote_sent || 0, a.quote_start)} of visitors who start the quote form send it. Make it shorter, or offer WhatsApp beside it.`);
    if (secN("contact") / v < 0.3) out.push(`Only ${pct(secN("contact"), v)} of visitors reach Contact. Put the way to reach us higher on the page.`);
    if (secN("fleet") / v > 0.5 && !(s.finder || []).length) out.push("Many see the aircraft section but few use the finder. Make the passenger and distance controls more obvious.");
    const phone = ((s.devices || []).find(x => x.k === "phone") || {}).n || 0;
    if (phone / v > 0.6) out.push(`${pct(phone, v)} of visits are on phones. Check every change at phone width first; WhatsApp is the likely first contact.`);
    (s.campaigns || []).filter(c => c.n >= 20 && !c.sent).forEach(c => out.push(`Campaign "${c.k}" brought ${c.n} visits and no enquiry. Change the message or the landing page.`));
    return out.length ? out : ["No problems found in this period."];
  }
  window.vWebsite = function(){
    addFieldHelp();
    if (!S.web.stats && !S.web.loading && !S.web.err) loadStats();
    const per = [7, 30, 90, 365].map(d => `<button class="btn small${S.web.days === d ? " primary" : ""}" type="button" data-web="days|${d}">${d === 365 ? "12 months" : d + " days"}</button>`).join("");
    const head = `<div class="head"><div><h1>Website</h1><p class="muted small">Visits to archeaviation.com, counted without cookies and without storing anyone's IP address. Use it to see what grows, to improve the site and to follow up organisations that opened their link. Kept 13 months.</p></div><div class="row">${per}<button class="btn small" type="button" data-web="reload">Refresh</button></div></div>`;
    if (S.web.err === "missing") return head + `<div class="note warn">Run the database step "Website statistics" (0017) from the task list in Team first.</div>`;
    if (S.web.err) return head + `<div class="note bad small">Could not load: ${esc(S.web.err)}</div>`;
    if (!S.web.stats) return head + `<div class="panel"><p class="small muted">Loading…</p></div>`;
    const P = periods(), s = P ? P.cur : S.web.stats, pv = P ? P.prev : null, a = s.actions || {}, v = s.visits || 0, max = Math.max(1, ...(s.byDay || []).map(x => x.n));
    const own = ownTowns();
    const opts = `<div class="panel"><label class="check" for="web_hideown"><input type="checkbox" id="web_hideown" data-web-own ${S.web.hideOwn ? "checked" : ""} ${P ? "" : "disabled"}> Leave out our own visits</label>
      <div class="row" style="align-items:flex-end;margin-top:8px"><label class="f" for="web_own" style="flex:1;min-width:0">Our own towns<input id="web_own" value="${esc(own.join(", "))}"></label><button class="btn small" type="button" data-web="own">Save</button></div>
      ${P ? "" : `<p class="small muted">${S.web.evErr === "too many" ? "Too many visits to read one by one for this period: the figures are all visits, with no comparison." : "The visits could not be read one by one: the figures are all visits, with no comparison."}</p>`}
      ${pv === null && P ? `<p class="small muted">No comparison for 12 months: visits are kept 13 months.</p>` : ""}</div>`;
    const sent = sentOf(s), cont = contactOf(s), cmp = pv ? ` compared with the ${S.web.days} days before` : "";
    const kpis = `<div class="kpis"><div class="kpi"><div class="l">Visits</div><div class="v">${v}</div>${pv ? delta(v, pv.visits) : ""}</div><div class="kpi"><div class="l">Enquiries sent</div><div class="v">${sent}</div><div class="small muted">${pct(sent, v)} of visits</div>${pv ? delta(sent, sentOf(pv)) : ""}</div><div class="kpi"><div class="l">Calls, WhatsApp, email</div><div class="v">${cont}</div>${pv ? delta(cont, contactOf(pv)) : ""}</div><div class="kpi"><div class="l">Average time</div><div class="v">${s.avgSecs ? Math.floor(s.avgSecs / 60) + ":" + String(s.avgSecs % 60).padStart(2, "0") : "–"}</div>${pv ? delta(s.avgSecs || 0, pv.avgSecs || 0) : ""}</div></div>${cmp ? `<p class="small muted">Arrows: each figure${esc(cmp)}.</p>` : ""}`;
    const g = gains(s, pv), gain = pv ? `<div class="panel"><h2>Gains</h2>${g.length ? g.map(t => `<div class="flag"><span class="sev low" aria-hidden="true"></span><div><p>${esc(t)}</p></div></div>`).join("") : `<p class="small muted">Nothing grew against the ${S.web.days} days before.</p>`}</div>` : "";
    const days = (s.byDay || []).length ? `<div class="panel"><h2>Visits per day</h2><div style="display:flex;align-items:flex-end;gap:2px;height:120px" role="img" aria-label="Visits per day">${s.byDay.map(x => `<div title="${esc(fmtD(x.d))}: ${x.n}" style="flex:1;min-width:2px;background:var(--accent,#4e6584);height:${Math.max(2, Math.round(100 * x.n / max))}%"></div>`).join("")}</div></div>` : "";
    const funnel = `<div class="panel"><h2>How far visitors get</h2>${tbl(Object.keys(SEC).map(k => ({k, n: ((s.sections || []).find(x => x.k === k) || {}).n || 0})), ["Section", "Visits", "Share"], x => `<tr><td>${SEC[x.k]}</td><td>${x.n}</td><td>${pct(x.n, v)}</td></tr>`)}
      <h3>What they used</h3>${tbl(["quote_start","quote_sent","callback_start","callback_sent","call","whatsapp","email","finder","language","portal"].map(k => ({k, n: a[k] || 0})), ["Action", "Visits"], x => `<tr><td>${KIND[x.k]}</td><td>${x.n}</td></tr>`)}</div>`;
    const src = `<div class="panel"><h2>Where they came from</h2>${tbl(s.sources, ["Source", "Visits"], x => `<tr><td>${esc(x.k === "direct" ? "Typed the address or a saved link" : x.k)}</td><td>${x.n}</td></tr>`)}
      <h3>Campaigns</h3><p class="small muted">Campaign tags go only on links that people do not see written out, such as mailings; posts and profiles use the plain address.</p>${tbl(s.campaigns, ["Campaign", "Visits", "Enquiries"], x => `<tr><td>${esc(x.k)}</td><td>${x.n}</td><td>${x.sent || 0}</td></tr>`)}</div>`;
    const geo = `<div class="panel"><h2>Countries and cities</h2>${tbl(s.countries, ["Country", "Visits"], x => `<tr><td>${esc(CTRY(x.k))}</td><td>${x.n}</td></tr>`)}<h3>Cities</h3>${tbl(s.cities, ["City", "Visits"], x => `<tr><td>${esc(x.k)}</td><td>${x.n}</td></tr>`)}
      <h3>Pages and devices</h3>${tbl(s.pages, ["Page", "Visits"], x => `<tr><td>${esc(x.k)}</td><td>${x.n}</td></tr>`)}${tbl(s.devices, ["Device", "Visits"], x => `<tr><td>${esc(x.k)}</td><td>${x.n}</td></tr>`)}</div>`;
    const links = `<div class="panel"><h2>Organisation links opened</h2><p class="small muted">Brokers make a link for each lead in My leads. Here you see which organisations opened theirs and what they did.</p>${tbl(S.web.stats.links, ["Organisation", "Broker", "Visits", "Last", "Did"], x => `<tr><td>${esc(x.org)}</td><td>${esc(nm(x.by))}</td><td>${x.visits}</td><td>${esc(fmtT(x.last))}</td><td>${esc((x.acts || []).map(k => KIND[k] || k).join(", ") || "Read")}</td></tr>`)}</div>`;
    const tips = `<div class="panel"><h2>Suggestions</h2>${ideas(s, P && S.web.hideOwn ? s.left : 0).map(t => `<div class="flag"><span class="sev low" aria-hidden="true"></span><div><p>${esc(t)}</p></div></div>`).join("")}</div>`;
    return head + opts + kpis + `<div class="grid2"><div class="stack">${gain}${tips}${days}${funnel}</div><div class="stack">${src}${geo}${links}</div></div>`;
  };
  const _nav = navItems;
  navItems = function(){ const items = _nav(); if (S.isOwner && acting() === "owner" && !items.some(x => x[0] === "website")) { const i = items.findIndex(x => x[0] === "prospects"); items.splice(i < 0 ? items.length : i + 1, 0, ["website", "Website"]); } return items; };

  /* ---- links per lead ---- */
  function newCode(){ const c = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789", a = new Uint8Array(8); crypto.getRandomValues(a); return [...a].map(x => c[x % c.length]).join(""); }
  async function makeLink(id){
    const l = S.leads[id]; if (!l || l.linkCode) return;
    for (let i = 0; i < 3; i++) {
      const code = newCode(), r = await sb().from("site_links").insert({code, lead_id: id, org: (l.org || "").slice(0, 120)});
      if (!r.error) { try { await S.db.doc(`leads/${S.uid}/items/${id}`).update({linkCode: code}); audit("Website link made", l.org || id); toast("Link ready. Use it in your first message."); } catch(e){ toast("Could not save the link on the lead."); } return; }
      if (!/duplicate|23505/.test(r.error.message || r.error.code || "")) { toast(/site_links|PGRST20/.test(r.error.message || r.error.code || "") ? "The Director must first run the database step for website statistics." : "Could not make the link."); return; }
    }
  }
  async function loadCode(code){
    if (S.web.byCode[code] && Date.now() - S.web.byCode[code].at < 60000) return;
    S.web.byCode[code] = {at: Date.now(), rows: (S.web.byCode[code] || {}).rows || null};
    const r = await sb().from("site_events").select("at,visit,kind,detail,path,country,city").eq("code", code).order("at", {ascending: false}).limit(200);
    S.web.byCode[code] = {at: Date.now(), rows: r.error ? [] : r.data}; render();
  }
  function linkBlock(l, id){
    if (l.status === "dnc" || l.status === "duplicate") return "";
    if (!l.linkCode) return `<div><h3>Website link</h3><p class="small muted">A link to archeaviation.com for this organisation only. When someone there opens it, Today tells you, so you can follow up while they are interested. It shows the organisation, never who the person is.</p><button class="btn small" type="button" data-web="mk|${esc(id)}">Make a website link</button></div>`;
    loadCode(l.linkCode);
    const rows = (S.web.byCode[l.linkCode] || {}).rows, visits = rows ? [...new Set(rows.filter(r => r.kind === "view").map(r => r.visit))] : [];
    const did = rows ? [...new Set(rows.filter(r => !["view","leave","section"].includes(r.kind)).map(r => KIND[r.kind] || r.kind))] : [];
    const secs = rows ? [...new Set(rows.filter(r => r.kind === "section").map(r => SEC[r.detail] || r.detail))] : [];
    const url = `${SITE}/?r=${l.linkCode}`, th = `${SITE}/th?r=${l.linkCode}`;
    return `<div><h3>Website link</h3><p class="small"><span class="mono">${esc(url)}</span> <button class="btn small" type="button" data-web="copy|${esc(url)}">Copy</button> <button class="btn small" type="button" data-web="copy|${esc(th)}">Copy Thai page</button></p>
      <p class="small muted">${rows === null ? "Checking…" : visits.length ? `Opened ${visits.length} time${visits.length > 1 ? "s" : ""}, last ${esc(fmtT(rows[0].at))}${rows[0].city ? " from " + esc(rows[0].city) : ""}. ${secs.length ? "Read: " + esc(secs.join(", ")) + ". " : ""}${did.length ? "Used: " + esc(did.join(", ")) + "." : ""}` : "Not opened yet."}</p></div>`;
  }
  const _vLeads = vLeads;
  vLeads = function(){
    const h = _vLeads(), id = S.pSel, l = id && S.leads[id]; if (!l) return h;
    const at = h.indexOf("<div><h3>Contact routes</h3>"); return at < 0 ? h : h.slice(0, at) + linkBlock(l, id) + h.slice(at);
  };

  /* ---- Today: organisations that opened their link (last 48 hours) ---- */
  async function loadOpens(){
    if (S.web.opensAt && Date.now() - S.web.opensAt < 120000) return; S.web.opensAt = Date.now();
    const since = new Date(Date.now() - 48 * 3600e3).toISOString();
    let ev, lk;
    try { [ev, lk] = await Promise.all([
      sb().from("site_events").select("code,at,kind,city").neq("code", "").gte("at", since).order("at", {ascending: false}).limit(500),
      sb().from("site_links").select("code,lead_id,org,owner_id").limit(2000)]); } catch(e){ S.web.opens = []; return; }
    if (!ev || !lk || ev.error || lk.error) { S.web.opens = []; return; }
    const links = Object.fromEntries((lk.data || []).map(x => [x.code, x])), by = {};
    (ev.data || []).forEach(e => { const L = links[e.code]; if (!L) return; const o = by[e.code] = by[e.code] || {L, last: e.at, city: e.city, acts: new Set()}; if (!["view","leave","section"].includes(e.kind)) o.acts.add(KIND[e.kind] || e.kind); });
    S.web.opens = Object.values(by).sort((a, b) => b.last.localeCompare(a.last)); render();
  }
  function opensPanel(){
    if (!["owner","broker","ops"].includes(acting())) return "";
    loadOpens(); const rows = S.web.opens || []; if (!rows.length) return "";
    return `<div class="panel" style="margin-bottom:16px"><h2>Opened their website link (48 hours)</h2><p class="small muted">Follow up today while they are interested. Say nothing about what they looked at.</p>${rows.slice(0, 12).map(o => `<div class="flag"><span class="sev ${o.acts.size ? "high" : "med"}" aria-hidden="true"></span><div><p>${o.L.owner_id === S.uid ? `<a href="#" data-view="leads" data-lead="${esc(o.L.lead_id)}">${esc(o.L.org)}</a>` : `${esc(o.L.org)} · ${esc(nm(o.L.owner_id))}`}</p><p class="small muted">${esc(fmtT(o.last))}${o.city ? " · " + esc(o.city) : ""}${o.acts.size ? " · " + esc([...o.acts].join(", ")) : ""}</p></div></div>`).join("")}</div>`;
  }
  const _vT = vToday; vToday = function(){ return afterHead(_vT(), opensPanel()); };

  /* ---- where a website enquiry came from (owner) ---- */
  window.enqSourceTag = function(e){
    if (!S.isOwner || !e || !e.visit) return "";
    const c = S.web.enqSrc = S.web.enqSrc || {};
    if (!(e.visit in c)) { c[e.visit] = null; sb().from("site_events").select("ref,utm,country,city,path,code").eq("visit", e.visit).eq("kind", "view").limit(1).then(r => { const x = r.data && r.data[0]; c[e.visit] = x ? [x.utm && x.utm.source ? x.utm.source + (x.utm.campaign ? " / " + x.utm.campaign : "") : x.ref || "direct", x.city || CTRY(x.country), x.path].filter(Boolean).join(" · ") : ""; render(); }); }
    return c[e.visit] ? ` <span class="tag">${esc(c[e.visit])}</span>` : "";
  };

  document.addEventListener("change", ev => { if (ev.target.matches && ev.target.matches("[data-web-own]")) { S.web.hideOwn = ev.target.checked; render(); } });
  document.addEventListener("click", async ev => {
    const b = ev.target.closest("[data-web]"); if (!b) return; ev.preventDefault();
    const [k, v] = b.dataset.web.split(/\|(.*)/s);
    if (k === "days") { S.web.days = +v; S.web.stats = null; S.web.ev = null; loadStats(); }
    else if (k === "reload") { S.web.stats = null; S.web.ev = null; loadStats(); }
    else if (k === "own") {
      const list = [...new Set(((document.getElementById("web_own") || {}).value || "").split(",").map(x => x.trim()).filter(Boolean))].slice(0, 20);
      try { await S.db.doc("config/website").set({...(S.webCfg || {}), own: list}); S.webCfg = {...(S.webCfg || {}), own: list}; audit("Website: our own towns", list.join(", ") || "none"); toast("Saved."); render(); } catch(e){ toast("Could not save."); }
    }
    else if (k === "mk") { b.disabled = true; await makeLink(v); render(); }
    else if (k === "copy") { try { await navigator.clipboard.writeText(v); toast("Copied."); } catch(e){ toast(v); } }
  });
})();
