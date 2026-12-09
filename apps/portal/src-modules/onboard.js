/* ---------- Onboarding: academy first, assessment by the Director, then the onboarding package unlocks the portal (Morten, 24 Oct 2026) ----------
   1. A new person signs in and completes the Archē Broker Academy (academy.html, same login). Progress: progress/<uid>.
   2. They ask for assessment (the join request, academy completion code required).
   3. The Director assesses them in Team and, only if passed, enters their dedicated Archē email address and approves.
      That activates the person and issues the onboarding package (roster: workEmail, onboarding).
   4. On first sign-in the portal shows only the package: Archē email, email signature (they type only their name and
      direct phone), Standards of Conduct, meeting backgrounds. Confirming it opens the desk.
   Passwords are never part of the package: the email service sends the new mailbox's sign-in (address and temporary
   password) to the person's private email, set by the Director in GoDaddy "Send account info to" (a broker, 28 Nov 2026:
   "Where should the one time link appear?" - the package promised a set-up link that GoDaddy does not send).
   Confirmation is kept in train/<uid>/runs/onboarding (people see their own; owner and operations see everyone's). */
const OB_CONDUCT = [
  ["Act for Archē", ["Present yourself as Archē Executive, never under your own brand or another company's.",
    "Email clients, operators and suppliers only from your dedicated Archē address, with the Archē signature and disclaimer unchanged. Never use a personal email address for Archē business, and never send bulk or marketing emails without approval.",
    "Message clients only through the Archē company accounts you are given on WhatsApp, LINE and WeChat, never from a personal account or number.",
    "Talk with the Archē team only in the dedicated WhatsApp groups that Archē creates. Never discuss clients or trips in other groups or apps.",
    "Put Archē's reputation and the client's interest ahead of your own commission."]],
  ["Client first", ["The client's safety, time and comfort come first in every decision.",
    "Reply to a client within 1 hour during their working day, and within 15 minutes while their trip is under way.",
    "Anticipate needs before the client asks, and confirm every detail in writing.",
    "Never promise anything Archē has not confirmed. If something goes wrong, tell the client early and honestly, with a solution."]],
  ["How we speak and write", ["Always polite, calm and warm. Address clients formally until they invite otherwise.",
    "No slang, jokes at anyone's expense or emoji in client messages.",
    "Never argue with a client, and never criticise a competitor, an operator or a colleague.",
    "Short, clear, correct English, or the client's own language where you are fluent."]],
  ["Online meetings", ["Camera on, using the Archē meeting background.",
    "Business attire: a dark suit or jacket with a collared shirt or blouse, or equivalent formal business dress.",
    "A quiet, well-lit place, a good headset and a stable connection; join a few minutes early.",
    "Display name: First name Last name · Archē Executive. No eating, smoking or other tasks during the meeting.",
    "Host client meetings only on the Archē company Teams account. Never host them on a personal Zoom, Google Meet or other account; joining a link that a client or operator sends is fine.",
    "Never record a meeting without the client's clear consent."]],
  ["Discretion", ["Never disclose who our clients are, where they fly or with whom, to anyone outside Archē.",
    "Never post about clients, flights or aircraft on social media, and never take photos of clients.",
    "Never use a client relationship for your own benefit."]],
  ["Personal conduct", ["Never deal with a client or a live trip under the influence of alcohol or drugs.",
    "Do not accept a gift or hospitality worth more than USD 100 without Archē's written approval."]],
  ["Feedback and consequences", ["Every client is asked to rate their trip. A rating of 3 or less out of 5, or a complaint, starts service recovery led by Archē and a review with you.",
    "A first shortfall leads to a written warning and coaching.",
    "Two ratings of 3 or less within 6 months, one serious complaint that Archē upholds, or any breach of discretion may end your agreement at once."]]
];
const OB_WEBMAIL = /@(gmail|googlemail|yahoo|hotmail|outlook|live|icloud|me|aol|proton|protonmail|gmx|mail|yandex|qq|163)\./i;
const obMine = () => S.myRoster || S.roster[S.uid] || {};
const obNeeded = () => acting() === "broker" && !S.preview && !!obMine().onboarding && !(S.obAck && S.obAck.ackAt);
function obLoadAck(){
  if (S.obAckLoading || S.obAck !== undefined || !S.uid) return; S.obAckLoading = true;
  S.db.doc(`train/${S.uid}/runs/onboarding`).get().then(d => { S.obAck = d.exists ? d.data() : null; }, () => { S.obAck = null; }).finally(() => { S.obAckLoading = false; render(); });
}
/* Systems training lives in the academy (Morten, 7 Nov 2026: "include full systems training in the academy", replacing the
   portal course so it is asked once). Training shows where the person is and opens the step. */
function sysTrainingPanel(){
  if (S.uid) obLoadProg(S.uid);
  const pr = (S.obProg || {})[S.uid], mods = (pr && pr.mods) || {}, sys = mods.sys || {}, exam = mods.exam && mods.exam.passed;
  const n = ((HELP.guide || {}).features || []).filter(f => f.sys).length || 29;
  const status = pr === undefined ? "Loading your progress…" : sys.passed ? `<b>Passed</b>${sys.at || sys.date ? " on " + fmtD(sys.passedAt || sys.at) : ""}. Next: Avinode training (separate) and shadowing.`
    : exam ? (sys.attempts ? `Started · best check ${sys.best || 0}%. Every lesson check must be right.` : "Open now: you passed the written exam.")
    : "Opens after the written exam. You can read the screens in Help at any time.";
  if (!HELP.guide) loadGuide();
  return `<div class="panel stack"><h2 style="margin:0">Systems training: the Archē portal</h2>
    <p class="small">${n} lessons, one per screen a broker uses, in the order of a booking. Each has a Try it task in the test version and a short check. Every check must be right. Avinode is trained separately.</p>
    <p class="small" id="sysStatus">${status}</p>
    <div class="row"><a class="btn ${exam && !sys.passed ? "primary" : ""}" href="academy.html#sys" data-acad="go">${sys.passed ? "Review Systems training" : exam ? "Open Systems training" : "Open the Broker Academy"}</a><a class="btn" href="test.html?as=broker" target="_blank" rel="noopener">Open the test version</a></div></div>`;
}
function obLoadProg(id){
  S.obProg = S.obProg || {}; if (id in S.obProg) return; S.obProg[id] = undefined;
  S.db.doc("progress/" + id).get().then(d => { S.obProg[id] = d.exists ? d.data() : null; }, () => { S.obProg[id] = null; }).finally(() => render());
}
/* the academy steps in order, with the reading time the academy itself shows (tests/acadplantest.js keeps them in step
   with the academy build). Used for "continue where you left off" on the joining page and in reminders (Morten, 4 Nov 2026). */
const OB_ACAD = {
  paths: {broker: ["m0","m1","m2","lab","m3","m4","m5","m6","m7","m8","m9","m10","book","m11","m12","m13","m14","exam","sys"]},
  steps: {m0: ["Module 0 · Aviation for brokers", 21], m1: ["Module 1 · Archē Executive and the broker's role", 12], m2: ["Module 2 · Where we may and may not sell", 23],
    lab: ["Lab: the trip risk screen", 0], m3: ["Module 3 · Compliance: KYC, sanctions, fraud", 13], m4: ["Module 4 · Our clients", 5], m5: ["Module 5 · Enquiry intake and qualification", 8],
    m6: ["Module 6 · Flight feasibility and trip planning", 16], m7: ["Module 7 · Aircraft knowledge: long-range jets", 5], m8: ["Module 8 · Sourcing on Avinode and operator vetting", 15],
    m9: ["Module 9 · Pricing and quoting", 19], m10: ["Module 10 · Contract, payment and settlement", 16], book: ["Practical: the booking form", 0],
    m11: ["Module 11 · Trip operations and disruption", 12], m12: ["Module 12 · Selling and account management", 12], m13: ["Module 13 · Case studies", 9],
    m14: ["Module 14 · Assessment and certification", 18], exam: ["Written exam", 0], sys: ["Systems training: the Archē portal", 70]}
};
function obNext(p){
  const role = (p && p.role) || "broker", path = OB_ACAD.paths[role] || OB_ACAD.paths.broker, mods = (p && p.mods) || {};
  const passed = path.filter(k => mods[k] && mods[k].passed).length, id = path.find(k => !(mods[k] && mods[k].passed));
  if (!id) return {done: true, passed, of: path.length};
  const [title, min] = OB_ACAD.steps[id] || [id, 0], m = mods[id];
  return {id, title, min, tried: !!m, best: m ? m.best || 0 : 0, passed, of: path.length, left: path.slice(path.indexOf(id)).reduce((t, k) => t + ((OB_ACAD.steps[k] || [])[1] || 0), 0)};
}
const obNextText = n => `${n.title}${n.min ? ` · about ${n.min} min` : ""}`;
function obAcadBtn(p){
  const n = obNext(p);
  if (n.done) return `<a class="btn small" href="academy.html#cert" data-acad="go">View your completion record</a>`;
  return `<a class="btn small primary" href="${p ? "academy.html#" + n.id : "academy.html"}" data-acad="go">${!p ? "Start the academy" : n.tried ? "Try it again" : "Continue where you left off"}</a>`;
}
function obProgLine(p){
  if (p === undefined) return "Academy: loading…";
  if (!p) return "Academy: not started";
  const mods = Object.values(p.mods || {}), passed = mods.filter(m => m && m.passed).length;
  return `Academy: ${passed} module${passed === 1 ? "" : "s"} passed${p.completedAt ? ` · completed ${fmtD(p.completedAt)}` : " · not completed"}`;
}

/* the steps for people who are not approved yet: offer, academy, assessment, agreement, countersignature */
function vPending(){
  if (S.myRoster && S.myRoster.offboard && S.myRoster.active === false && typeof vLeaving === "function") return vLeaving();
  obLoadProg(S.uid);
  if (!S.subs["agr/" + S.uid]) watchDoc("agr/" + S.uid, snap => { S.myAgr = snap.exists ? snap.data() : null; render(); });
  if (S.agrOpen && S.myAgr) return vAgreementSign();
  const p = S.obProg[S.uid], done = !!(p && p.completedAt), a = S.myAgr;
  const step = (n, title, body, state) => `<div class="flag"><span class="sev ${state === "now" ? "med" : "low"}" aria-hidden="true"></span><div style="flex:1;min-width:0"><p><b>${n}. ${title}</b>${state === "done" ? ' <span class="chip c-flown">Done</span>' : ""}</p>${body}</div></div>`;
  // the offer is open on the first visit; once read here, or once the academy has started, it folds away so the next
  // step sits at the top (Morten, 4 Nov 2026: why invitees stop at step 2)
  let seenHere = false; try { seenHere = localStorage.getItem("arche.offerSeen." + S.uid) === "1"; } catch(e) {}
  if (S.offerOpen === undefined && p !== undefined) S.offerOpen = !S.myJoin && !a && !p && !seenHere;
  const offerOpen = !!S.offerOpen;
  if (offerOpen && S.uid && !S.preview && !S.offerSeen) {   // the Director sees when the offer was first read (Team > Invitations)
    S.offerSeen = true; try { localStorage.setItem("arche.offerSeen." + S.uid, "1"); } catch(e) {}
    S.db.doc(`train/${S.uid}/runs/offer`).get().then(d => { if (!d.exists) S.db.doc(`train/${S.uid}/runs/offer`).set({at: now()}); }).catch(() => {});
  }
  const n = obNext(p), nextLine = !done && p !== undefined ? `<p class="small"><b>${p ? "Next" : "First"}:</b> ${esc(obNextText(n))}</p>` : "";
  const s0 = step(1, "Your offer: up to 35% of every trip, no cap", `<div class="row" style="margin-top:6px"><button class="btn small" type="button" data-agr="offer">${offerOpen ? "Hide the offer" : "Read the offer"}</button></div>${offerOpen ? `<div class="agrdoc" style="margin-top:10px">${OFFER_HTML}</div>` : ""}`, "");
  const s1 = step(2, "Complete the Archē Broker Academy", `<p class="small">It opens with the login you are using now, so there is no second sign-in. Your progress is saved as you go, and you can stop and come back at any time.</p><p class="small muted">${esc(obProgLine(p))}</p>${nextLine}<div class="row" style="margin-top:6px">${obAcadBtn(p)}</div>`, done ? "done" : "now");
  // the next step at the top of the page, so nobody has to scroll past the offer to find it
  const top = !done && !S.myJoin && !a && p !== undefined ? `<div class="note info" id="obNext"><p><b>Your next step:</b> ${p ? "continue the Archē Broker Academy" : "start the Archē Broker Academy"}. ${esc(obNextText(n))}${p && n.passed ? ` · ${n.passed} of ${n.of} done` : ""}.</p><div class="row" style="margin-top:6px">${obAcadBtn(p)}</div></div>` : "";
  const s2 = S.myJoin
    ? step(3, "Assessment requested", `<p class="small">You asked for assessment as <b>${esc(S.myJoin.role === "ops" ? "mandated by the Director" : "broker")}</b> under the name <b>${esc(S.myJoin.contractName)}</b> on ${fmtD(S.myJoin.at)}.</p>`, "done")
    : step(3, "Ask for your assessment", `<p class="small">When the academy is complete, send your request with your academy completion code.</p>
    <form id="joinForm" class="stack" style="margin-top:8px">
      <div class="fgrid">
        <label class="f" for="j_name">Full legal name, as it will appear on your agreement<input id="j_name" required autocomplete="name"></label>
        <label class="f" for="j_role">Role<select id="j_role"><option value="broker">Broker (remote)</option></select></label>
        <label class="f" for="j_base">Country you work from<input id="j_base" required></label>
        <label class="f" for="j_cert">Academy completion code<input id="j_cert" placeholder="AE2.…"></label>
        <label class="f wide" for="j_orgs">Organisations you can reach: 10 to 20, one per line (companies, family offices, agencies; no private people)<textarea id="j_orgs" rows="6" placeholder="Example Holdings, Singapore&#10;Example Family Office, Bangkok"></textarea></label>
      </div>
      <label class="check" for="j_agree"><input type="checkbox" id="j_agree" required><span>I will make every enquiry, quote, booking and payment for Archē Executive in this portal, and nowhere else.</span></label>
      <div class="row"><button class="btn primary" type="submit">Ask for assessment</button></div>
    </form>`, done ? "now" : "");
  const s3 = step(4, "Assessment by the Director", a ? `<p class="small">Passed. Your agreement is ready.</p>` : `<p class="small">The Director assesses your training. If you pass, your agreement appears here to read and sign.</p>`, a ? "done" : S.myJoin ? "now" : "");
  const s4 = step(5, "Read and sign your agreement", a && a.status === "sent" ? `<p class="small">Read it in full, fill in your details and sign it here.</p><div class="row" style="margin-top:6px"><button class="btn small primary" type="button" data-agr="open">Read and sign</button></div>`
    : a && a.status !== "sent" ? `<p class="small">Signed on ${fmtT(a.signedAt)}.</p><div class="row" style="margin-top:6px"><button class="btn small" type="button" data-agr="open">View your agreement</button></div>` : `<p class="small muted">After your assessment.</p>`, a ? (a.status === "sent" ? "now" : "done") : "");
  const s5 = step(6, "Countersignature and onboarding package", `<p class="small">Archē countersigns, creates your Archē email address and issues your onboarding package. Your portal opens straight after. Before launch, bookings open only once Archē can take them; until then you work on your leads, training and set-up.</p>`, a && a.status === "signed" ? "now" : "");
  return `<div class="panel stack" style="max-width:720px"><h1>Join Archē Executive</h1><p class="muted">Everything happens here, from your first step to your first booking. Nothing is sent to you as a file by email.</p><div class="row"><button class="btn small" type="button" data-pr="open">My profile and password</button></div>${top}${s0}${s1}${s2}${s3}${s4}${s5}</div>`;
}

/* the Director's card in Team: assessment, agreement, countersignature */
function obJoinCard(id, j){
  obLoadProg(id); agrWatchOwner();
  return `<div class="flag"><span class="sev low" aria-hidden="true"></span><div style="flex:1;min-width:0"><p><b>${esc(j.contractName)}</b> · ${esc(j.role)} · ${esc(j.base || "")}</p>
    <p class="small muted">Academy code: ${j.cert ? `<span class="mono" style="word-break:break-all">${esc(String(j.cert).slice(0, 14))}…</span> (checked in the Archē record below)` : "none"} · Requested ${fmtD(j.at)}</p>
    <p class="small">${esc(obProgLine(S.obProg[id]))}</p>
    ${typeof intakeJoinExtras === "function" ? intakeJoinExtras(id, j) : ""}${agrOwnerBlock(id, j)}${S.agrView === id ? agrModal() : ""}</div></div>`;
}
async function obApprove(id){ return agrCountersign(id); }
function obTeamCell(id, p){
  if (!p.onboarding) return `<span class="small muted">Before the package</span>`;
  S.obAcks = S.obAcks || {};
  if (!(id in S.obAcks)) { S.obAcks[id] = undefined; S.db.doc(`train/${id}/runs/onboarding`).get().then(d => { S.obAcks[id] = d.exists ? d.data() : null; }, () => { S.obAcks[id] = null; }).finally(() => render()); }
  const a = S.obAcks[id];
  return `<span class="small">Issued ${fmtD(p.onboarding.issuedAt)}${a && a.ackAt ? ` · confirmed ${fmtD(a.ackAt)}` : a === undefined ? "" : " · <b>not confirmed yet</b>"}</span>`;
}

/* the package itself */
async function obSigEmbed(html){
  try { const r = await fetch("img/arche-email-logo.png"); if (!r.ok) return html; const blob = await r.blob();
    const url = await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = no; fr.readAsDataURL(blob); });
    return html.replace(/<img src="[^"]*"/, `<img src="${url}"`); } catch(e){ return html; }
}
// role: the line under the name, the same signature for everyone (Morten, 24 Nov 2026: "ensure all email signatures are equal in all design, layout and wording")
function obSigHtml(name, phone, mail, role = "INDEPENDENT BROKER"){
  const c = S.company || {}, e = s => esc(s || ""), web = (c.web || "archeaviation.com").replace(/^https?:\/\//, "").replace(/\/$/, "");
  const logo = c.sigLogo || "https://" + web + "/img/arche-email-logo.png";
  const p = "margin:0 0 6px 0";
  return `<table cellpadding="0" cellspacing="0" border="0" style="font-family:'Hanken Grotesk',Helvetica,Arial,sans-serif;color:#2b2e33;max-width:560px">
<tr><td style="padding:0 0 14px 0"><img src="${e(logo)}" width="120" alt="Archē Executive" style="display:block;border:0;width:120px;height:auto"></td></tr>
<tr><td style="font-family:Georgia,'Times New Roman',serif;font-size:16px;color:#2b2e33;padding:0 0 2px 0">${e(name) || "[Your name]"}</td></tr>
<tr><td style="font-size:12px;letter-spacing:.06em;color:#5a6068;padding:0 0 10px 0">${e(role)} &middot; ARCH&#274; EXECUTIVE</td></tr>
<tr><td style="border-top:1px solid #c9d1db;padding:10px 0 0 0;font-size:13px;line-height:20px;color:#2b2e33">M&nbsp; <a href="tel:${e((phone || "").replace(/[^+\d]/g, ""))}" style="color:#2b2e33;text-decoration:none">${e(phone) || "[Your direct phone]"}</a><br>E&nbsp; <a href="mailto:${e(mail)}" style="color:#2b2e33;text-decoration:none">${e(mail)}</a><br><a href="https://${e(web)}" style="color:#4d6a8c;text-decoration:none">${e(web)}</a><br><a href="${e(c.instagram || "https://www.instagram.com/archeexecutive/")}" style="color:#4d6a8c;text-decoration:none">Instagram</a>&nbsp;&middot;&nbsp;<a href="${e(c.facebook || "https://www.facebook.com/profile.php?id=61597481843249")}" style="color:#4d6a8c;text-decoration:none">Facebook</a>&nbsp;&middot;&nbsp;<a href="${e(c.linkedin || "https://www.linkedin.com/company/archeexecutive/")}" style="color:#4d6a8c;text-decoration:none">LinkedIn</a>&nbsp;&middot;&nbsp;<a href="${e(c.waChannel || "https://whatsapp.com/channel/0029VbEgjbQ7z4kiJ3ATRV2E")}" style="color:#4d6a8c;text-decoration:none">WhatsApp</a></td></tr>
<tr><td style="padding:16px 0 0 0;font-size:10px;line-height:14px;color:#5f646b">
<p style="${p}">${e(c.name || "Arche Aviation Pte. Ltd.")} is registered in Singapore, UEN ${e(c.reg || "202652508N")}, registered office ${e((c.address || "20 Collyer Quay, #09-01, Singapore 049319").replace(/\s*\n\s*/g, ", "))}.</p>
<p style="${p}"><b>Confidential:</b> this email and any attachments are intended only for the named recipient and may be confidential. If you received it in error, please tell the sender and delete it; do not copy, use or disclose it.</p>
<p style="${p}"><b>Payments:</b> Arch&#275; Executive never sends bank details by email and never asks you to change payment details. Pay only through the secure payment request issued by Arch&#275; Executive. If in doubt, call us on a number you already know.</p>
<p style="${p}"><b>Flights:</b> Arch&#275; Executive arranges charter flights as agent for its clients and is not an aircraft operator. Flights are operated by licensed air operators, which keep operational control. Nothing in this email is a binding offer or confirmation; a charter is confirmed only by a charter agreement and confirmation issued by Arch&#275; Executive.</p>
<p style="margin:0"><b>Privacy:</b> we handle personal data under Singapore&rsquo;s Personal Data Protection Act 2012 and, where they apply, the EU and UK General Data Protection Regulations. Read our <a href="https://${e(web)}/privacy.html" style="color:#4d6a8c">privacy notice</a> or contact our Data Protection Officer at ${e(c.privacy || "privacy@archeaviation.com")}. To stop receiving emails from us, reply &ldquo;unsubscribe&rdquo;.</p>
</td></tr></table>`;
}
function vWelcome(){
  if (!S.subs["agr/" + S.uid]) watchDoc("agr/" + S.uid, snap => { S.myAgr = snap.exists ? snap.data() : null; render(); });
  if (S.obAck === undefined) { obLoadAck(); return `<div class="panel"><p class="small muted">Loading your onboarding package…</p></div>`; }
  const me = obMine(), ack = S.obAck || {}, f = S.obForm || (S.obForm = {name: (ack.sig && ack.sig.name) || me.contractName || "", phone: (ack.sig && ack.sig.phone) || ""});
  const mail = me.workEmail || "";
  const conduct = OB_CONDUCT.map(([h, items]) => `<h3>${esc(h)}</h3><ul class="small" style="margin:4px 0 10px 18px">${items.map(i => `<li>${esc(i)}</li>`).join("")}</ul>`).join("");
  const confirmed = !!ack.ackAt;
  return `<div class="head"><div><h1>Welcome to Archē Executive${me.contractName ? ", " + esc(me.contractName.split(" ")[0]) : ""}</h1><p class="muted small">${confirmed ? `Your onboarding package. You confirmed it on ${fmtD(ack.ackAt)}; it stays here for reference.` : "You passed your assessment. Set up the items below and confirm at the end; your desk opens straight after."}</p></div></div>
  <div class="stack" style="max-width:760px">
  <div class="panel stack"><h2>1. Your Archē email</h2><p>Your address: <b class="mono">${esc(mail || "to be issued")}</b></p>
    <p class="small">Use only this address for Archē business. Your sign-in details come separately, from the email service (Microsoft 365 from GoDaddy), to your private email address: your Archē address and a temporary password. Sign in at outlook.office.com, choose your own password straight away and turn on two-step verification. Nothing arrived? Check your spam folder, then ask the Director to send it again. Passwords are never part of this package.</p>
    <p class="small"><b>Messaging:</b> you are added to the Archē company accounts on WhatsApp, LINE and WeChat for clients, and to the Archē team groups on WhatsApp for everything internal. Use only these.</p>
    <p class="small muted">Your portal and academy login stays the one you already use. Never share any login.</p></div>
  <div class="panel stack"><h2>2. Your email signature</h2><p class="small">Type only your name and direct phone number. Everything else is fixed and must not be changed.</p>
    <div class="fgrid"><label class="f" for="ob_n">Name as it should appear<input id="ob_n" value="${esc(f.name)}" autocomplete="name"></label><label class="f" for="ob_p">Direct phone, with country code<input id="ob_p" value="${esc(f.phone)}" inputmode="tel" autocomplete="tel" placeholder="+65 …"></label></div>
    <div id="obSig" style="background:#fff;border:1px solid var(--line, #d6dbe1);border-radius:8px;padding:16px;overflow-x:auto">${obSigHtml(f.name, f.phone, mail)}</div>
    <div class="row"><button class="btn primary" type="button" data-ob="copy">Copy signature</button><button class="btn" type="button" data-ob="dl">Download signature file</button></div>
    <p class="small muted">Paste it into your email app's signature setting (Gmail: Settings › See all settings › Signature; Outlook: Settings › Mail › Compose and reply).</p></div>
  <div class="panel stack"><h2>3. Standards of Conduct</h2><p class="small">We serve the top 0.1% of travellers, and we deliver that standard every time. These rules are part of your agreement.</p>${conduct}</div>
  <div class="panel stack"><h2>Your signed agreement</h2><p class="small">Signed by both sides in the portal. View it, print it or save it as a PDF whenever you need it.</p><div class="row"><button class="btn" type="button" data-agr="view|${S.uid}">View my agreement</button></div>${S.agrView === S.uid ? agrModal() : ""}</div>
  <div class="panel stack"><h2>4. Meeting background</h2><p class="small">Use the Archē background in every online meeting. Pick the one where the logo sits on the side your head does not cover. Your own view may look mirrored; clients see it the right way round.</p>
    <div class="row"><button class="btn" type="button" data-ob="bg|right">Download background, logo right</button><button class="btn" type="button" data-ob="bg|left">Download background, logo left</button></div>
    <p class="small muted">Set your display name to: ${esc((f.name || "First name Last name"))} · Archē Executive</p></div>
  ${confirmed ? "" : `<div class="panel stack"><h2>5. Confirm</h2>
    <label class="check" for="ob_c1"><input type="checkbox" id="ob_c1"><span>I have read the Standards of Conduct and will follow them.</span></label>
    <label class="check" for="ob_c2"><input type="checkbox" id="ob_c2"><span>I have set up my Archē email with the signature above, and the meeting background.</span></label>
    <div class="row"><button class="btn primary" type="button" data-ob="ack">Confirm and open my desk</button></div></div>`}
  </div>`;
}
async function obSave(filename, blob){   /* through the platform's download helper (inside claude.ai: the viewer's own) */
  try { const d = await claude.use("downloads"); if (d) { await d.save({filename, data: blob}); return; } } catch(e) { if (e && e.code === "declined") return; }
  const a = Object.assign(document.createElement("a"), {href: URL.createObjectURL(blob), download: filename}); document.body.appendChild(a); a.click(); a.remove();
}
function obReadForm(){ const n = $("ob_n"), p = $("ob_p"); if (n && p) S.obForm = {name: n.value.trim(), phone: p.value.trim()}; return S.obForm || {name:"", phone:""}; }
document.addEventListener("input", e => {
  if (e.target.id !== "ob_n" && e.target.id !== "ob_p") return;
  const f = obReadForm(), box = $("obSig"); if (box) box.innerHTML = obSigHtml(f.name, f.phone, obMine().workEmail || "");
});
document.addEventListener("click", async e => {
  const b = e.target.closest("[data-ob]"); if (!b) return; e.preventDefault();
  if (b.dataset.ob.startsWith("bg|")) { const side = b.dataset.ob.slice(3); try { const r = await fetch(`img/arche-meeting-bg-${side}.jpg`); await obSave(`Arche-meeting-background-logo-${side}.jpg`, await r.blob()); } catch(err){ toast("Could not download. Try again."); } return; }
  const f = obReadForm(); let html = obSigHtml(f.name, f.phone, obMine().workEmail || "");
  if (b.dataset.ob === "copy" || b.dataset.ob === "dl") {
    // the logo travels inside the signature, so it shows even where the email app blocks pictures from the web
    // (Morten, 24 Nov 2026: "I need the logo added to the signature off course")
    html = await obSigEmbed(html);
    if (!f.name || !f.phone) { toast("Type your name and direct phone first."); return; }
    if (b.dataset.ob === "dl") { await obSave("Arche-email-signature.html", new Blob([`<!doctype html><html><head><meta charset="utf-8"><title>Archē email signature</title></head><body>${html}</body></html>`], {type: "text/html"})); return; }
    try { await navigator.clipboard.write([new ClipboardItem({"text/html": new Blob([html], {type: "text/html"}), "text/plain": new Blob([$("obSig").innerText], {type: "text/plain"})})]); toast("Signature copied. Paste it into your email signature setting."); }
    catch(err){ const r = document.createRange(); r.selectNodeContents($("obSig")); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toast("Press Ctrl+C (or Cmd+C) to copy the selected signature."); }
    return;
  }
  if (b.dataset.ob === "ack") {
    if (!($("ob_c1") || {}).checked || !($("ob_c2") || {}).checked) { toast("Tick both boxes to confirm."); return; }
    if (!f.name || !f.phone) { toast("Type your name and direct phone for the signature first."); return; }
    const d = {kind: "onboarding", ackAt: now(), conduct: true, sig: {name: f.name, phone: f.phone}};
    try { await S.db.doc(`train/${S.uid}/runs/onboarding`).set(d); S.obAck = d; audit("Onboarding package confirmed", f.name); S.view = "today"; toast("Welcome aboard. Your desk is open."); render(); }
    catch(err){ toast("Could not save. Try again."); }
  }
});
