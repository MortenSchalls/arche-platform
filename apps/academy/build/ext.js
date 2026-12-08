// Builds the external (sellable) edition of the course content from content.full.js:
// removes Arche-only parts, rewrites Arche policy wording as general practice, and fails if anything Arche-specific is left.
const fs = require('fs'), vm = require('vm');
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync('content.full.js','utf8') + ';this.o={L,COURSE,PATHS,PILOT_REQ,MODS,REF,ISSUES,LAB,BOOK};', ctx);
const O = JSON.parse(JSON.stringify(ctx.o));
const log = [];

/* ---- 1. parts removed in the external edition (each is listed in the edition map) ---- */
const PARTS = [
 {id:"who-we-are", t:"Module 1.1 Who we are (Arche company profile)", sec:["m1","1.1"]},
 {id:"units-q", t:"Standard-booking question (Module 1)", quiz:"A trip billed at USD 135,000"},
 {id:"us-policy", t:"Arche policy: no US domestic flights until US counsel confirms", row:"Any US domestic flight, even on a US operator", item:"Arche policy: no US domestic flights"},
 {id:"thai", t:"Appendix F Thai summary of Arche's critical rules", ref:"rthai"},
 {id:"portal", t:"Module 1.7 The Arche portal (leads, prospects, booking rights) and its questions", sec:["m1","1.7"], quiz:"You have not contacted a new lead", item:"First contact within 48 hours and follow-up every 14 days"},
 {id:"portal-q2", t:"Booking-rights question (Module 1)", quiz:"A broker with booking rights sells a trip"},
 {id:"portal-book", t:"Module 10.7 How to book in the Arche portal", sec:["m10","10.7"]},
 {id:"systems", t:"Systems training: the Arche portal (internal step after the written exam)", step:"sys"},
];
const dropSec = (m, num) => { const M = O.MODS[m]; const i = M.secs.findIndex(s => s.h.startsWith(num + " ")); if (i >= 0) { M.secs.splice(i, 1); log.push(`removed ${m} ${num}`); } };
for (const p of PARTS) {
  if (p.step) { delete O.MODS[p.step]; O.COURSE = O.COURSE.filter(c => c.id !== p.step); for (const k of Object.keys(O.PATHS)) O.PATHS[k] = O.PATHS[k].filter(id => id !== p.step); O.PILOT_REQ = O.PILOT_REQ.filter(id => id !== p.step); log.push('removed step ' + p.step); }
  if (p.sec) dropSec(p.sec[0], p.sec[1]);
  if (p.ref) { delete O.REF[p.ref]; log.push('removed reference ' + p.ref); }
  if (p.quiz) for (const M of Object.values(O.MODS)) { const n = M.quiz.length; M.quiz = M.quiz.filter(q => !q.q.startsWith(p.quiz)); if (M.quiz.length < n) log.push('removed question: ' + p.quiz); }
}
const itemDrops = PARTS.filter(p => p.item).map(p => p.item), rowDrops = PARTS.filter(p => p.row).map(p => p.row);
const prune = o => {
  if (Array.isArray(o)) return o;
  if (o && typeof o === 'object') {
    for (const k of Object.keys(o)) {
      const v = o[k];
      if ((k === 'list' || k === 'olist') && Array.isArray(v)) o[k] = v.filter(x => !(typeof x === 'string' && itemDrops.some(d => x.includes(d))));
      else if (k === 'table' && v && v.rows) v.rows = v.rows.filter(r => !rowDrops.some(d => String(r[0]).startsWith(d)));
      else if (k === 'take' && Array.isArray(v)) o[k] = v.filter(x => !itemDrops.some(d => x.includes(d)));
      else prune(v);
      if (Array.isArray(v)) v.forEach(prune);
    }
  }
  return o;
};
prune(O);
for (const M of Object.values(O.MODS)) for (const S of M.secs) { const i = S.b.findIndex(x => x && x.h3 && x.h3.startsWith("Arche sponsorship")); if (i >= 0) { let j = i + 1; while (j < S.b.length && !S.b[j].h3 && !S.b[j].links && !S.b[j].p) j++; S.b.splice(i, j - i); log.push('removed Arche sponsorship of external courses'); } }

// 14.2: Part 1 (the Arche portal in the academy) is internal; the external edition keeps Avinode and the payment platform
for (const M of Object.values(O.MODS)) for (const S of M.secs) { const i = S.b.findIndex(x => x && x.h3 && /^Part 1: The Arch.? portal/.test(x.h3)); if (i >= 0) { S.b.splice(i, 2); const k = S.b.findIndex(x => x && x.p === "Systems training is stage 3, after the written exam. It has two parts."); if (k >= 0) S.b[k] = {p: "Systems training is stage 3, after the written exam: your company's booking system, Avinode and the payment platform."}; const h = S.b.findIndex(x => x && x.h3 && /^Part 2: /.test(x.h3)); if (h >= 0) S.b[h] = {h3: "Avinode and the payment platform"}; log.push('removed 14.2 Part 1 (the internal portal step)'); } }

/* ---- 2. passages rewritten as general practice ---- */
const EXACT = {
 "Director": "Senior manager",
 "Director, or a person the Director has mandated": "Manager",
 "Approves exceptions, compliance decisions and disputes; signs off certification; owns this manual. Until a Director is appointed, the owner is the Director": "Approves exceptions, compliance decisions and disputes; signs off certification",
"Broker (Arche)":"Broker","Arche Executive":"The broker","Arche":"The broker"};
const PREFIX = [["In the Arche portal the trip file suggests", "Booking systems can suggest operational needs from the trip itself: de-icing for winter dates, out-of-hours handling for night departures, crew hotel and parking when the aircraft waits between legs, or a private terminal and customs on international arrivals. A suggestion is a prompt to ask the operator, never a fact."],["The client signs the Arche charter confirmation", "The client signs your company's charter confirmation with its booking terms and standard conditions. It is issued only when the pre-issue checklist (Appendix A) is complete."],["All bookings run through Avinode, and all client and operator payments run through a payment request", "Use only your company's approved charter confirmation and terms, never your own wording, and never agree to change liability, cancellation or payment terms. Many brokers run bookings through Avinode and payments through a secure payment platform, so that client and operator money never passes through the broker's own account. This course uses that set-up as its standard."]];
const OVR = [
 ["The portal's AI (Assistant, trip co-pilot, roleplay lab and briefing) is run by an outside AI provider. The portal sends it the trip facts it needs, never passenger names or contact details. Never type or paste passport, ID or bank numbers, passenger names or a client's private contact details into it or into a trip note: describe the trip, not the person. You remain responsible for anything the AI drafts.", "AI tools are run by outside providers. Never type or paste passport, ID or bank numbers, passenger names or a client's private contact details into an AI tool: describe the trip, not the person. You remain responsible for anything an AI drafts."],
 ["Watch every leg in the portal under Flight following:", "Watch every leg in your booking system or flight-tracking tool:"],
 ["Log it in the portal (Aftercare).", "Log it in the trip file."],
 ["send the client the rating request from the portal (template B.9)", "send the client the rating request (template B.9)"],
 ["The client answers with one click from the email; nothing is required.", "The client answers by reply; nothing is required."],
 ["Record the answer in the portal when it arrives.", "Record the answer in the trip file when it arrives."],
 ["From request to client quote; at Archē the client signs our charter confirmation and pays our banking partner, never through Avinode", "From request to client quote; follow your own company's rules on who signs contracts and how clients and operators are paid"],
 ["Archē Executive, [your name] speaking. How can I help?", "[Your company], [your name] speaking. How can I help?"],
 ["Good morning, this is [your name] from Archē Executive, a private jet charter broker.", "Good morning, this is [your name] from [your company], a private jet charter broker."],
 ["Archē Executive is a Singapore-based charter broker arranging flights worldwide for our clients.", "[Your company] is a charter broker arranging flights for our clients."],
 ["Kind regards, [broker name], Archē Executive", "Kind regards, [broker name], [your company]"],
 ["It opens with a short introduction of Archē and asks for", "It opens with a short introduction of your company and asks for"],
 ["14.5 AI practice partner in the portal", "14.5 AI practice partner"],
 ["Under Training, Roleplay lab, the portal's AI plays any client", "An AI roleplay tool can play any client"],
 ["It is recorded in the portal (template B.8).", "It is recorded on template B.8."],
 ["Every leg followed to landing in the portal;", "Every leg followed to landing;"],
 ["After the flight, record under Route flown, for each leg, the route the operator filed (from its flight plan), the actual off-block and on-block times in UTC and any fuel stop. The portal adds them to Archē's own route library, with no client details and no prices; the website's journey map shows the trips our clients have flown on a city pair, and until a pair has been flown its route is shown as an indicative route along the published corridors. Never take routes or tracks from flight-tracking services.", "After the flight, record for each leg the route the operator filed (from its flight plan), the actual off-block and on-block times in UTC and any fuel stop, so your company builds its own record of the routes and times its clients have flown, with no client details and no prices. Never take routes or tracks from flight-tracking services."],
 [" Your commission is not reduced while you are supervised: Archē pays your supervisor separately, from its own share (3 points of the Archē fee on your bookings in your first 6 months; after that only on a booking the Director puts under supervision)", ""],
 [" Your commission is not reduced while you are supervised: Arche pays your supervisor separately, from its own share (3 points of the Arche fee on your bookings in your first 6 months; after that only on a booking the Director puts under supervision)", ""],
 ["Sessions are saved to your training record; the Director sees the number of sessions and the average score.", "Keep a note of your sessions and scores for your manager."],
 ["Work in the Arche portal: leads, prospects and separate duties", "Keep selling and confirming as separate duties"],
 ["Separate duties: nobody confirms, prices or records payment on their own booking. Another operations member or the Director issues it.", "Separate duties: the person who sold a trip never issues its confirmation or records its payments."],
 ["optional, not an Arche requirement", "optional, not a requirement of this course"],
 ["Part A Key Booking Terms and Part B Standard Conditions", "booking terms and standard conditions"],
 ["the Arche charter confirmation", "your company's charter confirmation"], ["against the Arche standard", "against the course standard"],
 ["The online marketplace where operators list aircraft and brokers request and compare quotes. Arche books every trip through it.", "The online marketplace where operators list aircraft and brokers request and compare quotes. This course uses it as the standard sourcing tool."],
 ["Intercontinental trips (our focus)", "Intercontinental trips"],
 ["What it means for us: most flights happen in North America, but the fastest growth is in Africa, Latin America, the Middle East and Asia, where many of our clients live.", "What it means for brokers: most flights happen in North America, but the fastest growth is in Africa, Latin America, the Middle East and Asia."],
 ["Flexible trips, no commitment; what Arche sells", "Flexible trips, no commitment; what charter brokers sell"],
 ["Flexible clients who accept the risk; Arche sells these too (Module 9.5)", "Flexible clients who accept the risk; brokers sell these too (Module 9.5)"],
 ["Safety culture at Arche", "Safety culture"],
 ["Every person at Arche is expected", "Everyone in a brokerage is expected"],
 ["Arche sells worldwide, so we meet many sets of rules.", "Brokers who sell worldwide meet many sets of rules."],
 ["Singapore (our home)", "Singapore"], ["Thailand (our Asian hub)", "Thailand"],
 ["Singapore company, tax and data-protection law apply to Arche.", "Singapore company, tax and data-protection law apply to brokers established there."],
 ["Use a US operator for the whole trip, subject to Arche's US policy.", "Use a US operator for the whole trip."],
 ["payer or operator in a country we cannot take payments from or pay to", "payer or operator in a country your payment platform cannot serve"],
 ["Payment limits", "Payment platform limits"], ["We cannot take payments from or pay to some countries", "Payment platforms cannot pay to or from some countries"],
 ["1.3 How we earn", "1.3 How brokers earn"],
 ["Arche charges a fixed fee of 9% of the price the client pays (Module 9). The operator receives the rest from our payment account. Only the Arche fee flows into Arche's own bank account.", "A broker earns a fee or a commission on each charter. This course uses a fee of 9% of the client price as its example (Module 9); your company sets its own. Client and operator money should never pass through the broker's own bank account."],
 ["Arche's legal position is being settled with counsel (Module 2.3). Until then, never describe our role in your own words: use the wording in the approved Arche charter confirmation.", "Know which model your company uses, and never describe your role in your own words: use the wording in your company's approved charter confirmation."],
 ["Describe what Arche sells and how it earns", "Describe what a charter broker sells and how it earns"],
 ["Apply the booking ramp and the professional standards", "Apply the professional standards"],
 ["We sell whole-aircraft charters and empty legs with a fixed 9% Arche fee.", "Brokers sell whole-aircraft charters and empty legs, never individual seats."],
 ["Approves exceptions, compliance decisions and disputes; owns this manual", "Approves exceptions, compliance decisions and disputes; owns the company's procedures"],
 ["Singapore's Personal Data Protection Act applies to Arche; local laws such as Thailand's Personal Data Protection Act", "Laws such as Singapore's Personal Data Protection Act, Thailand's Personal Data Protection Act"],
 ["a completed Arche operator questionnaire", "a completed operator questionnaire"],
 ["9.3 The Arche price formula", "9.3 The price formula"],
 ["Arche charges a fixed fee of 9% of the total booking value, the price the client pays. Because the fee is a share of the selling price, divide the cost by 0.91; do not add 9% to the cost.", "This course uses a fee of 9% of the price the client pays; your company sets its own rate. Because the fee is a share of the selling price, divide the cost by 0.91 for 9%; do not add 9% to the cost."],
 ["The client signs the Arche charter confirmation: booking details, Part A Key Booking Terms and Part B Standard Conditions.", "The client signs your company's charter confirmation with its booking terms and standard conditions."],
 ["The Arche fee is transferred to Arche's own operating account at our banking partner", "The broker's fee is transferred to the broker's own operating account"], ["Banking partner", "Broker's bank"],
 ["Citi Singapore", "Broker's bank"],
 ["Which money enters Arche's own operating account?", "Which money enters the broker's own bank account?"],
 ["Months 1 to 8: brokers share an on-call rota set by the Director; the on-call broker answers the client line and operator calls out of office hours.", "Until a 24-hour desk is in place, brokers share an on-call rota set by your manager; the on-call broker answers the client line and operator calls out of office hours."],
 ["12.1 The Arche standard", "12.1 The service standard"], ["The Arche standard", "The service standard"],
 ["Meet the Arche service standard on every call", "Meet the service standard on every call"],
 ["After the exam: Avinode and payment system training, 8 shadowed trips, the practical exam with the Director, and 10 supervised bookings. The Director signs your training record when all stages are complete.", "After the exam, your employer completes your practical training: Avinode and payment-platform training, shadowing on live trips, a practical exam and supervised bookings."],
 ["Avinode's core broker course; this is the Arche set-up", "Avinode's core broker course; the set-up this course uses"],
 ["Record the result: in the portal, operations enters every name in the Sanctions screening box on the trip and presses Screen names now, which checks the official UN, US, EU and UK lists, then saves the record (date, person, lists, outcome). A confirmation cannot be issued without it. Without the portal, use the official search pages and the sanctions screening record (Appendix B).", "Record the result in your sanctions screening record, with the date, who screened, the lists searched and the outcome. No confirmation is issued without it."],
 ["The only way a client pays Arche", "How a client pays through a payment request"],
 ["Arche modules that prepare for it", "Modules that prepare for it"],
 ["The mapping is Arche's own guide to preparation; the ACA sets its own syllabus.", "The mapping is this course's own guide to preparation; the ACA sets its own syllabus."],
 ["This manual is the single standard for every Arche Executive broker.", "This course is a complete standard for charter brokers."],
 ["6. Payment taken outside a payment request, or bank details sent by email or chat.", "6. Payment taken outside the company's secure payment platform, or bank details sent by email or chat."],
 ["Because every Arche payment runs through our payment account, a payer", "Where payments run through a payment request, a payer"],
 ["The Director's watchlist (Appendix G)", "The watchlist (Appendix G)"],
 ["Arche Executive acts as charter broker", "[Company] acts as charter broker"],
 ["\"Arche Executive, [name] speaking.", "\"[Company], [name] speaking."],
 ["from Arche Executive, a private jet charter broker", "from [Company], a private jet charter broker"],
 ["Arche cost", "Broker cost"], ["an Arche fee other than 9%", "a fee other than 9%"], ["Arche fee", "broker's fee"],
 ["8.3 Arche-approved operators", "8.3 Operators your company has approved"], ["the operator's Arche approval", "the operator's company approval"], ["\"Arche-approved operator, approval valid to …\"", "\"Approved operator, approval valid to …\""], ["(an Arche-approved operator)", "(an operator your company has approved)"], ["an Arche-approved operator", "an operator your company has approved"], ["Arche-approved operators", "operators your company has approved"], ["Arche-approved", "company-approved"], ["An Arche approval", "A company approval"], ["Arche operator questionnaire", "operator questionnaire"],
 ["supplier items Arche buys", "supplier items the broker buys"], ["bought by Arche", "bought by the broker"],
 ["Arche's payment account", "the broker's client payment account"], ["Arche's own", "the broker's own"], ["Only the Arche fee", "Only the broker's fee"], ["only the Arche fee reaches Arche's account", "only the broker's fee reaches its own account"],
 ["Every Arche confirmation", "Every confirmation"], ["the Arche CRM", "the company CRM"], ["Arche CRM", "company CRM"],
 ["Arche's record-keeping rule", "your company's record-keeping rule"], ["Arche charter confirmation", "your company's charter confirmation"],
 ["Archē's Avinode account (Broker Starter membership) is live since 1 December 2026. ", "Your company's Avinode account must be live before you send requests. "], ["adds you to Archē's account", "adds you to the company's account"], ["Requests go out under Archē's company name and logo", "Requests go out under your company's name and logo"], ["Archē never gives a client credit (Morten, 1 December 2026): every service is paid before it is provided.", "Never give a client credit: every service is paid before it is provided."], ["paid before the first departure (Archē never gives credit);", "paid before the first departure (no credit is given);"], ["and Archē never pays the operator or supplier for it before the client\u2019s money has cleared.", "and the operator or supplier is never paid for it before the client\u2019s money has cleared."], ["and Archē never pays the operator or supplier for it before the client's money has cleared.", "and the operator or supplier is never paid for it before the client's money has cleared."], ["We say banking partner, never the bank\u2019s name, as Archē may use more than one.", "Say banking partner, never the bank\u2019s name, as a company may use more than one."], ["We say banking partner, never the bank's name, as Archē may use more than one.", "Say banking partner, never the bank's name, as a company may use more than one."],
];
/* ---- 3. general wording: the company and its manager ---- */
const RX = [
 [/\bArche Executive's\b/g, "your company's"], [/\bArche's\b/g, "your company's"], [/\bArche Executive\b/g, "your company"], [/\bArche\b/g, "your company"], [/\bThe your company\b/g, "Your company's"], [/\bthe your company\b/g, "your company's"], [/\ban your company\b/g, "a company"],
 [/\bPart A\b/g, "the booking terms"], [/\bPart B\b/g, "the standard conditions"],
 [/\bDirector, or a person the Director has mandated\b/g, "Manager"], [/\b[Tt]he Director, or a person the Director has mandated,?/g, m => m[0] === "T" ? "Your manager" : "your manager"], [/\ba person the Director has mandated\b/g, "a person your manager has mandated"], [/\bthe Director's\b/g, "your manager's"], [/\bThe Director's\b/g, "Your manager's"], [/\bthe Director\b/g, "your manager"], [/\bThe Director\b/g, "Your manager"], [/\bDirector approval\b/g, "manager approval"], [/\bDirector decision\b/g, "manager decision"], [/\bthe Director included\b/g, "managers included"], [/\bThe owner, or the director once appointed,?/g, "Your manager"], [/\bthe owner, or the director once appointed,?/g, "your manager"], [/\bYour supervisor or the owner\b/g, "Your supervisor or manager"], [/\bThe owner, or a person the owner has mandated,?/g, "Your manager"], [/\bthe owner, or a person the owner has mandated,?/g, "your manager"], [/\bOwner, or a person the owner has mandated\b/g, "Manager"], [/(?<!aircraft |beneficial )\bthe owner's\b/g, "your manager's"], [/(?<!aircraft |beneficial )\bThe owner's\b/g, "Your manager's"], [/(?<!aircraft |beneficial )\bthe owner\b(?! of)/g, "your manager"], [/(?<!aircraft |beneficial )\bThe owner\b(?! of)/g, "Your manager"], [/\bthe director once appointed\b/g, "your manager"], [/\bThe director's\b/g, "Your manager's"], [/\bthe director's\b/g, "your manager's"], [/\bThe director\b/g, "Your manager"], [/\bthe director\b/g, "your manager"],
 [/\bDirector(?!s)\b/g, "Manager"], [/(?<!['’]s )\bdirector(?!s)\b/g, "manager"],
 [/(^|[.!?:]\s+|^"|\(\s*)your (company|manager)/g, (m, a, b) => a + "Your " + b],
];
const fix = s => {
  if (/^https?:/.test(s)) return s;
  if (EXACT[s]) return EXACT[s];
  for (const [a, b] of PREFIX) if (s.startsWith(a)) return b;
  for (const [a, b] of OVR) if (s.includes(a)) s = s.split(a).join(b);
  for (const [r, b] of RX) s = s.replace(r, b);
  return s;
};
const walk = o => { if (Array.isArray(o)) return o.map(x => typeof x === 'string' ? fix(x) : walk(x)); if (o && typeof o === 'object') { for (const k of Object.keys(o)) o[k] = typeof o[k] === 'string' ? fix(o[k]) : walk(o[k]); } return o; };
walk(O.MODS); walk(O.REF); walk(O.BOOK); walk(O.LAB); walk(O.COURSE);

/* course and paths without the removed parts */
O.COURSE.forEach(c => { if (c.id === 'm1') c.t = "The broker's role"; });
if (O.PATHS.consultant) O.PATHS.consultant = O.PATHS.consultant.filter(id => O.MODS[id] || ['lab','book','exam'].includes(id));

/* ---- 3b. the missing topics take the place of the removed Arche material ---- */
{ const X = require('./ext_module.js')(O.L), M = X.mod;
  M.quiz.forEach(q => q.crit = false);
  M.min = Math.max(5, Math.round(JSON.stringify(M.secs).split(/\s+/).length/170 + M.quiz.length*0.7 + M.secs.length*0.5));
  O.MODS.m15 = M;
  O.COURSE.splice(O.COURSE.findIndex(c => c.id === 'exam'), 0, {id:'m15', n:'15', t:X.t, live:true});
  O.PATHS.broker.splice(O.PATHS.broker.indexOf('exam'), 0, 'm15');
  log.push('added Module 15 ' + X.t); }
/* ---- 4. nothing Arche-specific may remain ---- */
const left = []; const scan = (o, p) => { if (typeof o === 'string') { if ((/Arch[eē]|Navoryx|Citi\b/.test(o) || /\bdirector\b(?!s)/i.test(o)) && !/^https?:/.test(o)) left.push(p + ' :: ' + o.slice(0, 140)); } else if (Array.isArray(o)) o.forEach((x, i) => scan(x, p + '[' + i + ']')); else if (o && typeof o === 'object') Object.entries(o).forEach(([k, v]) => scan(v, p + '.' + k)); };
scan({MODS:O.MODS, REF:O.REF, BOOK:O.BOOK, LAB:O.LAB, COURSE:O.COURSE}, '');
const allowed = left.filter(x => /insurer['’]s (manager|director)/.test(x));
const bad = left.filter(x => !allowed.includes(x));
const J = JSON.stringify;
fs.writeFileSync('content.ext.full.js', `/* External edition: generated from the Arche course by ext.js */\n` + ['L','COURSE','PATHS','PILOT_REQ','MODS','REF','ISSUES','LAB','BOOK'].map(k => `const ${k} = ${J(k === 'PILOT_REQ' ? O.PATHS.broker : O[k])};`).join('\n'));
fs.writeFileSync('edition_map.json', J({removed: PARTS.map(p => p.t), rewritten: OVR.length, log}, null, 1));
let qn = 0; Object.values(O.MODS).forEach(m => qn += m.quiz.length);
console.log('external edition: questions', qn, '| removed parts', PARTS.length, '| Arche mentions left', bad.length);
bad.slice(0, 40).forEach(x => console.log('  LEFT', x));
if (bad.length) process.exit(1);
