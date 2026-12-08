const fs=require('fs');
const {Header,Document,Packer,Paragraph,TextRun,Table,TableRow,TableCell,WidthType,ShadingType,BorderStyle,AlignmentType,LevelFormat,Footer,PageNumber,ImageRun,PageBreak,ExternalHyperlink}=require('docx');
const D=__dirname;
const LOGO=fs.readFileSync(D+'/../../shared/brand/logo_charcoal.png');
const FLOWPNG=fs.readFileSync(D+'/flow_portal.png');
const GUIDE=JSON.parse(fs.readFileSync(D+'/portal-guide.json','utf8'));
fs.writeFileSync(D+'/../portal/guide.json',JSON.stringify({version:GUIDE.version,features:GUIDE.features,faq:GUIDE.faq},null,1)+'\n'); // the portal's Help and FAQ come from the manual
const BLACK='34373D',ACC='4E6584',LINE='CDD3DC',TINT='EEF1F5',MUTED='6B6B6B';
const r=(t,o={})=>new TextRun({text:t,font:'Calibri',size:21,color:BLACK,...o});
const bo=t=>r(t,{bold:true});
const P=(runs,o={})=>new Paragraph({spacing:{after:120,line:290},...o,children:(Array.isArray(runs)?runs:[runs]).map(x=>typeof x==='string'?r(x):x)});
const note=t=>P([r(t,{italics:true,color:MUTED,size:18})],{spacing:{before:60,after:160}});
const H1=(t,pb=false)=>new Paragraph({pageBreakBefore:pb,keepNext:true,spacing:{before:120,after:160},border:{bottom:{style:BorderStyle.SINGLE,size:6,color:ACC,space:4}},children:[new TextRun({text:t,font:'Times New Roman',size:32,bold:true,color:BLACK})]});
const H2=t=>new Paragraph({keepNext:true,spacing:{before:220,after:100},children:[new TextRun({text:t,font:'Times New Roman',size:25,bold:true,color:ACC})]});
const H3=t=>new Paragraph({keepNext:true,spacing:{before:140,after:60},children:[new TextRun({text:t,font:'Calibri',size:21,bold:true,color:BLACK})]});
const B=(runs,lvl=0)=>new Paragraph({numbering:{reference:'bul',level:lvl},spacing:{after:60,line:276},children:(Array.isArray(runs)?runs:[runs]).map(x=>typeof x==='string'?r(x):x)});
const N=(runs,ref='num')=>new Paragraph({numbering:{reference:ref,level:0},spacing:{after:60,line:276},children:(Array.isArray(runs)?runs:[runs]).map(x=>typeof x==='string'?r(x):x)});
const link=(t,u)=>new ExternalHyperlink({link:u,children:[new TextRun({text:t,font:'Calibri',size:20,color:ACC,underline:{}})]});
const box=(title,lines)=>new Table({width:{size:9640,type:WidthType.DXA},columnWidths:[9640],rows:[new TableRow({children:[new TableCell({width:{size:9640,type:WidthType.DXA},shading:{type:ShadingType.CLEAR,color:'auto',fill:TINT},margins:{top:100,bottom:100,left:160,right:160},borders:{left:{style:BorderStyle.SINGLE,size:18,color:ACC},top:{style:BorderStyle.NONE,size:0,color:'FFFFFF'},bottom:{style:BorderStyle.NONE,size:0,color:'FFFFFF'},right:{style:BorderStyle.NONE,size:0,color:'FFFFFF'}},children:[new Paragraph({spacing:{after:60},children:[bo(title)]}),...lines.map(l=>new Paragraph({spacing:{after:50},children:[r(l,{size:20})]}))]})]})]});
function T(cols,rows,opts={}){
  const tot=cols.reduce((a,c)=>a+c[1],0);
  const cell=(t,w,head,shade,last)=>new TableCell({width:{size:w,type:WidthType.DXA},margins:{top:60,bottom:60,left:100,right:100},
    shading:{type:ShadingType.CLEAR,color:'auto',fill:head?BLACK:(shade?TINT:'FFFFFF')},
    borders:{top:{style:BorderStyle.SINGLE,size:4,color:LINE},bottom:{style:BorderStyle.SINGLE,size:4,color:LINE},left:{style:BorderStyle.NONE,size:0,color:'FFFFFF'},right:{style:BorderStyle.NONE,size:0,color:'FFFFFF'}},
    children:[new Paragraph({keepNext:!last,children:[new TextRun({text:String(t),font:'Calibri',size:opts.size||18,bold:head,color:head?'FFFFFF':BLACK})]})]});
  return new Table({width:{size:tot,type:WidthType.DXA},columnWidths:cols.map(c=>c[1]),rows:[
    new TableRow({tableHeader:true,cantSplit:true,children:cols.map(c=>cell(c[0],c[1],true,false,false))}),
    ...rows.map((row,i)=>new TableRow({cantSplit:true,children:row.map((v,j)=>cell(v,cols[j][1],false,i%2===1,i===rows.length-1||rows.length>14))}))]});
}
const sp=()=>new Paragraph({spacing:{after:80},children:[]});
const QZ=[];  // [module, question, options, answer]
function quiz(mod,items){
  const out=[H2(`Check your understanding: Module ${mod}`)];
  items.forEach((q,i)=>{QZ.push([mod,i+1,q[2]]);out.push(P([bo(`${mod}.${i+1}  `),r(q[0])],{spacing:{after:40},keepNext:true,keepLines:true}));q[1].forEach((o,k)=>out.push(P([r(`     ${'abcd'[k]})  ${o}`,{size:20})],{spacing:{after:20},keepNext:k<q[1].length-1})));out.push(sp());});
  return out;
}



let NREF=0;const NREFS=[];
const NL=list=>{const ref='nl'+(NREF++);NREFS.push(ref);return list.map(t=>N(t,ref));};
const BL=list=>list.map(t=>B(t));
const C=[];
const push=(...x)=>C.push(...x.flat());

// ================= COVER
push(new Paragraph({spacing:{before:1500,after:500},alignment:AlignmentType.CENTER,children:[new ImageRun({type:'png',data:LOGO,transformation:{width:380,height:200}})]}));
push(new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:120},children:[new TextRun({text:'Air Charter Brokerage',font:'Times New Roman',size:44,color:BLACK})]}));
push(new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:500},children:[new TextRun({text:'Master Training and Self-Study Manual',font:'Times New Roman',size:36,color:ACC})]}));
push(new Paragraph({alignment:AlignmentType.CENTER,border:{top:{style:BorderStyle.SINGLE,size:6,color:ACC,space:8}},spacing:{after:60},children:[r('Document reference ARC-MST-TRN-2026-007',{size:19})]}));
push(new Paragraph({alignment:AlignmentType.CENTER,children:[r('Internal training and certification curriculum. Confidential. All amounts in USD.',{size:19,color:MUTED})]}));

// ================= DOCUMENT CONTROL
push(H1('Document control',true));
push(T([['Item',3000],['Detail',6640]],[
 ['Responsible','The Director, Archē Executive (until a Director is appointed, the owner is the Director)'],
 ['Applies to','All brokers and the Director, or a person the Director has mandated, in every office and every market'],
 ['Effective','November 2026'],
 ['Version','3.61, 8 December 2026: call cheat sheets for sixteen situations, from a first call to a cancellation, a delay or a partner introduction (Appendix B.7, 12.2). 3.60, 8 December 2026: after the Avinode training: Avinode search prices are indicative, so operators are chosen by aircraft, record and fit and the client is quoted only from a firm written quote (8.1); the request to operators (Template B.2) opens with two lines introducing Archē and asks for the safety audit and insurance certificate (Appendix B, H.4). 3.59, 8 December 2026: member assessments: the Director can open an assessment card for someone already on the team, seen only by the Director and assessors (Appendix H.18). 3.58, 8 December 2026: the Director can pause new leads for one broker in Prospect rotation (Appendix H.14); the Website page (H.48) no longer asks for campaign tags on post and profile links; the email signature adds Archē\'s LinkedIn page. 3.57, 8 December 2026: the Website page (Appendix H.48) leaves out our own visits and data centres, compares each figure with the period before, lists gains and suggests improvements. 3.56, 7 December 2026: offering the partnership to prospects who fit (12.6); My clients, offers only to clients who agreed (12.4); the quote form asks for both email and phone, and its alerts tick puts the trip on Empty-leg alerts (9.5). 3.55, 7 December 2026: the weekly briefing (12.7) and empty-leg alerts worked request first, searched daily (9.5); Briefing and Empty-leg alerts in Appendix H. 3.54, 7 December 2026: partner introductions (12.6) and the partner page (Appendix H). 3.53, 7 December 2026: New enquiry in three screens, Client, Trip and Intake checklist (Appendix H). 3.52, 7 December 2026: phone menu on one screen (Appendix H); Today shows your progress and points. 3.51, 3 December 2026: sourcing on Avinode (8.1) without Avinode\'s insurance and safety filters, which show only what operators have entered, and a note of the operators asked on each trip. 3.50, 2 December 2026: the request for quote to operators (Template B.2) also asks for the operator\'s insurance certificate, as few operators show it before they are asked. 3.49, 1 December 2026: Archē never gives a client credit: every service is paid before it is provided; the estimate for costs expected during the trip covers everything the trip may need and is paid before the first departure; card payments are the priority to fix (Modules 9.2 and 10). 3.48, 1 December 2026: we say banking partner, never the name of a bank, as Archē may use more than one (Morten, 1 December 2026); costs expected during the trip go into the balance as the operator\'s or supplier\'s written estimate and the difference is refunded or charged after the trip (Modules 9.2 and 10, Part A, A7, client terms version 1.3); one payment request reference for each payment; flight times are typed in the airport\'s local time and a landing cannot be recorded before it happens (Module 11); a trip counts as paid only when the extra costs are paid too; the live Avinode sessions (Module 14.2). 3.47, 1 December 2026: clients pay through a payment request from our banking partner by bank transfer until a banking partner accepts cards; card payments and the card hold wait for it, and costs expected during the trip go into the balance as an estimate (Modules 9, 10 and 14.2); Avinode is live, with the first steps for your own user (Module 14.2). 3.46, 30 November 2026: the first financial year in Books also takes in the costs paid for the company before incorporation (Books in Appendix H). 3.45, 30 November 2026: Books imports the month\'s finance register (Excel): each line becomes a receipt in To do, posted with one press after checking (Books in Appendix H). 3.44, 30 November 2026: careers@ is live, so invitations go in Archē\'s name by default again (H.18). 3.43, 28 November 2026: the new broker\'s Archē email sign-in comes from the email service to their private email (GoDaddy Send account info to), not as a set-up link (H.18, onboarding package). 3.42, 28 November 2026: academy progress on two devices: a page left open no longer writes an older state over the record, and it reads the record again when you come back to it. 3.41, 27 November 2026: invitations are signed in your name by default until careers@ is confirmed (H.18); Onboarding shows whether a person has been emailed about their agreement, with an email to check and send ("ready to sign"); the review copy carries their name (H.18). 3.40, 26 November 2026: the insurance and operator-terms pre-issue ticks are saved whenever Operator terms and insurance is complete (they showed ticked but were not counted); the offer deadline\'s time zone is chosen from a list. 3.39, 26 November 2026: an invitation can go in Archē\'s name, signed Archē Executive with replies to careers@archeaviation.com (the default), or in the Director\'s name; reminders and Send again follow the invitation; the careers page on the website (H.18). 3.38, 25 November 2026 (independent review): only For the operators goes into the Avinode request, never the broker\'s notes; operator documents count only for their operator; after issue the money panel shows on the step due; the Steps list counts the broker\'s screen only when under 48 hours old and covering every name; stored files under the trip\'s broker (SQL 0028). 3.37, 25 November 2026 (Morten: "Need to update all prospects, operators, service partners and also the investors"): Checks and documents on every Prospects record and investor record, with a portal-numbered KYB/KYC reference and documents saved and confirmed under the record; adding a prospect shows duplicates at once and fills the region and source (H.12, H.13, H.34, H.42); stored files are opened only by those who need them (SQL 0028, H.7). 3.36, 25 November 2026 (Morten: "fix this now"): the trip file one step at a time with a step bar (H.4); one Authorise and issue screen in three parts (H.9); Request to Book and the hold recorded by the broker, the Director checks the contract (H.8, H.9); a pasted quote fills year, seats and AOC, and an option keeps its operator\'s safety record and terms (H.6); supplier requests fill from the trip and an award goes into the direct trip costs (H.35); the flight date fills from Route flown (H.11, H.23); a ? with a plain sentence on every booking field and on our own words. 3.35, 25 November 2026 (a broker\'s practice booking): the enquiry is Client and trip only, with the intake checklist of Template B.1 asked once and used later, and a ready-written Avinode request (Template B.2) to copy; the operator quote is entered when the operators reply (H.4, H.6); B.1 notes the KYC reference is set by the portal; Issue screens again unless the broker\'s screen is under 48 hours old and covers every name, and records nothing unless it issues (H.8-H.10); confirmation fields from the quote and records always follow them; Add leg adds a positioning leg; Module 3.1. 3.34, 25 November 2026 (workflow audit, "smarter, not harder"): every document is stored under its trip, checked in storage and shown in the trip\'s Documents table with Saved ✓ or Not found, confirmations and the signed contract included (H.7); the KYC/KYB reference is numbered by the portal; the confirmation takes aircraft year, seats, AOC, audit, KYC and itinerary from where they are recorded, and the broker saves the 24-hour contacts before sending (H.8); Issue takes over the broker\'s price, KYC, payment reference and screening, with no separate Save (H.9). 3.33, 25 November 2026 (test booking): confirmation details are needed before Send for authorisation, the KYC reference comes from the KYC record (H.8); at authorisation one Save records price, KYC, payment request and screening, and the Steps list shows Booking with the operator and the 24-hour contacts before Issue (H.9); every save starts from the newest copy of the trip, so no later change is undone. 3.32, 25 November 2026: a pre-issue check the portal sets says under it what is missing, with Go there; Confirmed with the operator now clears each amber trip check (H.8); the test version answers name screening itself so a practice booking runs to the end. 3.31, 25 November 2026: options for the client (up to three aircraft per trip, the main one checked and confirmed) and paste the operator\'s quote to fill the fields (H.6); written emails that open in the broker\'s own mailbox: the first message to a business contact with where we found the details and the opt-out, the options and a chase (H.6, H.12); nothing is sent by the portal. 3.30, 25 November 2026: the Director\'s menu in six headings (H.3); Client contacted on Open enquiries records the response time, and Reports shows response and conversion per broker to the Director (H.2, H.19a); the Home Screen app retries a stored sign-in on waking (H.29). 3.29, 25 November 2026 (full audit): commission counts only completed bookings, flown, client paid and operator paid, in the month the booking became complete (Appendix H.1 and I, as agreement 4.2); the Director may award supplier quotes he requested himself; ranks, other brokers\' points and the leaderboard are for the Director only (H.15); payment reminders and cancellation notices come from finance@. The database also refuses sending for authorisation, approval and issue before launch (SQL 0027, H.18); the four old notice drafts about the operations desk are set aside. 3.28, 25 November 2026: before launch a new broker signs and Archē countersigns at once, opening the portal, email, leads and clients; sending a trip for authorisation, approval and issue wait until company, bank, client payments and Avinode are ticked (Onboarding, Ready for bookings) (Appendix H.18); broker agreement signing version 2026-11-25.1: the consultant is self-employed on their own account and holds their own business, tax and social security registrations (2.2), Archē decides on clients and bookings in Singapore and has no office, staff or account in the territory (2.3), and no employer payments, with proof of self-employed registration before the first commission and an indemnity if an authority treats the consultant as an employee or as a taxable presence (4.8). 3.27, 25 November 2026: before launch a new broker can sign at once; Archē countersigns, which opens the portal, leads and clients, once company, bank, client payments and Avinode are in place (Appendix H.18). 3.26, 25 November 2026: the assessment card follows one meeting of about 90 minutes: Archē record, the booking flow as the full trial booking (each skill shown at its steps), interview, Q&A and launch (a new list of eight topics) and decision (Appendix H.18). 3.25, 24 November 2026: the research agent works twice a day, reads pages that refuse an automated request in a real browser (never past a robot check), accepts the organisation\'s own website as its source and adds contact routes to organisations already in the list, and gives an organisation turned away only because its page could not be read a second chance, up to three more tries (Appendix H.13); Books shows the company\'s registered facts from ACRA, with the first financial year from 16 November 2026 to 30 June 2027 (Appendix H.43). 3.24, 19 November 2026: Booking practice has a full trial booking that guides and scores every step after Avinode, from the Request to Book and the operator\'s contract to the charter confirmation, the client\'s signature and payment, the operator signed and paid from cleared client money, the flight to the last landing and the follow-up and rating (Appendix H.38). 3.23, 19 November 2026: the assessment card in Onboarding shows the person\'s Archē record, a portal skills check and an interview, each task and question with an (i) note for the assessor; the agreement waits for all three (Appendix H.18). 3.22, 17 November 2026: payment and conversion costs (currency conversion and card fees) are direct trip costs inside the price (9.3). 3.21, 16 November 2026: Archē fee: Archē charges a fixed 9% of the total booking value, the price the client pays (cost ÷ 0.91); the word margin is no longer used; supervisor reward of 3 points of the Archē fee on a broker\'s bookings in their first 6 months, then only on bookings the Director puts under supervision (training stage 6); KYC recorded on the trip (date, how, our reference, never an ID number) and refreshed every 12 months or at once on a change (3.1, H.8); adding prospects is a score, not a target (1.7, H.12); a different fee on a booking is the exception, at the Director\'s discretion with the reason recorded (Modules 3, 9, 10 and 12, Appendices F and H; the Thai summary and the objection answer on costs after the flight now follow A7). 3.20, 14 November 2026: Sign out in the portal header (under Menu on a phone) and on the password screen, for this device only (Appendix H.29). 3.19, 14 November 2026: route library (the broker records each leg\'s filed route, block times and any fuel stop after the flight; the journey map uses flown routes). 3.18, 12 November 2026: client terms version 1.2 (passenger names and passports with the signed confirmation; delays and diversions to the nearest suitable airport count as performance; every cost beyond the price charged like the price, cost ÷ 0.91, due when the operator wants payment and no later than 72 hours after the service, with a card held on every trip; only unforeseeable costs after departure on the B13 list at cost; no separate fuel re-pricing; broker commission on that margin too). 3.17, 10 November 2026: Reminders are always signed with the Director\'s name and carry the person\'s own link; a missing name is asked once (Appendix H.18). Books, the two owners\' own accounts for Arche Aviation Pte. Ltd., with a second unlock step; in Beta; To do first, a ? beside every field, bank lines (a banking partner\'s feed or statement file) matched or posted by the owners\' own rules, receipts added many at once and read for checking, the clear ones posted with one press, repeating entries, checks before every posting and undo for everything; reports, budget, Singapore tax estimates and suggestions that never decide (Appendix H.43). 3.16, 9 November 2026: operators come every morning from the ARGUS and WYVERN audit registries and the authorities\' official certificate lists (UK CAA first), with filters by region, country, list and audit level, and each marked with what to confirm before the first booking; service partners in their own sections (aviation services, hotels with crew hotels and hotels and resorts, ground transport, helicopters, yachts), one record per company (Appendix H.34); a Remind button on each invitee, showing that person\'s complete email, with their own sign-in link, before it is sent, and the December launch line (H.18). 3.15, 8 November 2026: the research agent also finds business-jet suppliers at business airports worldwide (141 airports, five a run) and, once a week, investors and partners for the Director-only list, with the same checks and no AI key (Appendix H.13, H.34, H.42); the AI spend in Settings is the portal AI only (H.19). 3.14, 8 November 2026: the research agent (Appendix H.13) is a scheduled task with no AI key: every organisation it finds is checked before it is added (source page, duplicates, excluded places, own-site contacts, opt-outs, sanctions pre-screen); the portal flow diagram (Appendix H) redrawn (research agent, the Director, nightly encrypted backup). 3.13, 8 November 2026: the Director: every role the manual gave to the owner is the Director\'s, and until a Director is appointed the owner is the Director; the broker owns the trip from the first enquiry to the last landing and the follow-up after it (1.4, 11.4), and the trip brief gives the broker\'s own number. 3.12, 8 November 2026: leads (Module 1) are prospects from research, with 48 hours for first contact; a client who asks directly is an enquiry, contacted within 15 minutes; aligned with the business plan, the agreement and the offer: 1.5 (the booking ramp) removed, as there are no targets or bonus for brokers; 11.4 (on-call rota) and the on-call handover log removed, later sections and templates renumbered; 12.1 response times as in the agreement (15 minutes, 1 hour, 5-day booking cycle); supervision never reduces the supervised broker\'s commission (Archē rewards supervisors separately, terms to be set); the owner decides everything the manual gave to the director until a director is appointed. 3.11, 8 November 2026: Appendix H.26 Roleplay lab: the other side answers in writing; the portal no longer reads replies aloud with the device voice. 3.10, 8 November 2026 (changes of 7 and 8 November): Systems training (14.2): the portal part is now an academy step; Appendix H and I are the single source of the portal Help, FAQ and Systems training, updated for brokers and the owner, with a Try it task per screen and 14 more screens (H.29 to H.42). Appendix H.13: the Research agent (owner) runs prospect research from the portal. No charter consultants or operations desk: brokers do every step and the owner, or a person the owner has mandated, does the four-eyes check. Module 1: an old fleet-hours rule and its check question removed. The portal AI (Module 3.7, Appendix H.16): run by an outside provider, sent trip facts only, never passport, ID or bank numbers, passenger names or private contact details. Earlier: 3.9, 31 October 2026: client handover when a broker leaves (Appendix H.18, agreement clause 8.5); background checks (Module 3.2, Appendix H): the portal screens every booking against the UN, Singapore, US, EU, UK, Australian, Japanese, Malaysian and Thai lists daily, flags the MAS Investor Alert List and the EU Air Safety List, checks US registrations against the FAA charter list and exchange rates against the ECB; six of the seven pre-issue checks are set by the portal from the records; operations reuses the broker\'s screening; Today replaces the Dashboard for brokers and operations; Reports with charts and downloads. 3.8, 29 October 2026: booking money and cancellation (Module 10): the client always pays the higher cancellation charge (ours or the operator\'s plus our fee), each confirmation prints its own payment schedule, the operator is paid only from cleared client money and its contract signed only when that money is held; deadline alerts, payment reminders and one-click cancellation (10.2); insurance is the operator\'s alone (8.5); margin 9% minimum, any other margin only by the director (10.5); the operator library. 3.8, 27 October 2026: operator safety standard (Module 8.2, 8.5): accepted audits, insurance and crew minimums, five-year history, suspension; Archē-approved operators, approved for twelve months by the director, and one safety line in every quote (8.3). 3.8, 25 October 2026: margin 9% of the client price (÷ 0.91); every worked example and question in Module 9 recomputed. 3.8, 19 October 2026: live negotiation lab and AI practice partner (14.4, 14.5), post-trip debrief (14.6), following every trip to the last leg with follow-up and client rating (11.5, A.4, B.10), ACA Essentials sponsorship (14.3) and Appendix J regional quick-reference cards. 3.7, 18 October 2026: Appendix H Portal guide (flow diagram, every feature with troubleshooting and tips) and Appendix I Portal FAQ. 3.6, 18 October 2026: client requests and operational extras, the operational rules behind them, the booking timeline, the portal, and prospect and lead rules'],
 ['Review','At least once a year, and at once after a change in law, an audit finding or a serious error'],
 ['Controlled copy','The current version is the copy in the Archē document folder. Printed or downloaded copies are for reference only.'],
 ['Questions','Raise with the Director. Nobody may change a rule in this manual on their own.'],
 ['Links','Every link in Appendices D and G is checked at each review; broken or outdated links are replaced'],
]));
push(sp());
push(H2('Contents'));
['How to use this manual','Module 0  Aviation for brokers','Module 1  Archē Executive and the broker\'s role','Module 2  Where we may and may not sell: the legal map','Module 3  Compliance: KYC, sanctions, fraud, bribery and data protection','Module 4  Our clients','Module 5  Enquiry intake and qualification','Module 6  Flight feasibility and trip planning','Module 7  Aircraft knowledge: long-range and heavy jets','Module 8  Sourcing on Avinode and operator vetting','Module 9  Pricing and quoting','Module 10  Contract, payment and settlement','Module 11  Trip operations and disruption','Module 12  Selling and account management','Module 13  Case studies','Module 14  Assessment, certification and external training','Appendix A  Checklists','Appendix B  Templates','Appendix C  Answer key','Appendix D  Self-study library','Appendix E  Glossary','Appendix F  สรุปกฎสำคัญ (Thai summary of the critical rules)','Appendix G  Watchlist (maintained by the Director)','Appendix H  Portal guide','Appendix I  Portal FAQ','Appendix J  Regional quick-reference cards'].forEach(m=>push(P(m,{spacing:{after:30}})));

// ================= HOW TO USE
push(H1('How to use this manual',true));
push(P('This manual is the single standard for every Archē Executive broker. It is written for people who have never worked in aviation. Start at Module 0 even if some of it seems simple: brokers who skip the basics make the expensive mistakes.'));
push(H2('Training path'));
push(T([['Path',1900],['Modules',3600],['You may start',4140]],[
 ['Broker','All modules 0 to 14','Quoting and contracting alone after full certification (below)'],
]));
push(sp());
push(H2('Stages and exit criteria'));
push(T([['Stage',1800],['What you do',4200],['To pass',3640]],[
 ['1. Self-study','Read the modules for your path; answer every module check','All module checks done; questions you got wrong reviewed with your mentor'],
 ['2. Written exam','Final exam from the question bank, set by the Director','80% or more; every critical-rule question correct'],
 ['3. Systems','Systems training (Module 14.2): the Archē portal in the academy, then Avinode and our banking partner, which are separate for now','Every portal lesson check right in the academy; Avinode and payment system access live; one practice quote and one practice payment request completed'],
 ['4. Shadowing','Follow an experienced broker on live trips from enquiry to closed file, including the follow-up after the flight; visit one FBO or handler and one operator; two live negotiation lab sessions with your supervisor (Module 14.4); practise with the AI practice partner (Module 14.5)','8 complete trips shadowed; both visits done; two lab sessions recorded'],
 ['5. Practical exam','Run a mock trip from enquiry to signed confirmation, with a role-played client and operator, and a scored live negotiation lab with the Director (Module 14.4)','No critical error; no more than 3 minor errors; lab score 70 or more with no rule broken'],
 ['6. Supervised','Run your own bookings; your supervisor checks every quote and contract before it is sent; a post-trip debrief after every booking (Module 14.6). Your commission is not reduced while you are supervised: Archē pays your supervisor separately, from its own share (3 points of the Archē fee on your bookings in your first 6 months; after that only on a booking the Director puts under supervision)','10 bookings with no critical error; 10 debriefs signed by trainee, mentor and the Director, or a person the Director has mandated'],
 ['7. Certified','Work alone','The Director, or the Director once appointed, signs the training record'],
],{size:17}));
push(sp());
push(box('Critical errors (any one stops certification and is reviewed by the Director)',[
 '1. Contract issued without KYC or sanctions screening.',
 '2. Operator used without a checked AOC, insurance and safety standard (or Director approval).',
 '3. Flight sold that we may not sell (Module 2.4), including any cabotage breach, or quoted without a trip risk screen (Module 2.9).',
 '4. Wrong price: an Archē fee other than 9% without the Director\'s decision, a number we cannot source, or a hidden fee.',
 '5. Missing client disclosures (Module 2.2).',
 '6. Payment taken outside a payment request, or bank details sent by email or chat.',
 '7. Personal data sent outside Avinode, the CRM or the operator.']));
push(sp());
push(H2('Training records and refresher training'));
push(P('The Director keeps a training record for each person: modules completed, exam scores, trips shadowed, practical exam result, supervised bookings and sign-off date. Records are kept for as long as the person works for Archē and for the period our record-keeping rule sets after they leave. Everyone repeats the written exam once a year, and attends a refresher when a rule in this manual changes.'));
push(H2('How long it takes'));
push(P('These are planning estimates for a full-time trainee with no aviation background. They depend on how many enquiries come in during shadowing and supervision, and are reviewed after the first trainees.'));
push(T([['Stage',5640],['Broker',4000]],[
 ['Self-study and written exam','2 to 3 weeks'],
 ['Systems training: the Archē portal (academy, about 2 hours), Avinode and payment system practice','2 to 3 days'],
 ['Shadowing','2 to 3 weeks'],
 ['Practical exam','1 day'],
 ['Supervised work','4 to 8 weeks'],
 ['Total to work alone','about 10 to 14 weeks'],
 ['Independent on complex long-range and multi-country trips','about 6 months'],
]));
push(sp());
push(box('Three rules that apply to every module',[
 '1. Never state a number, time or rule you cannot show a source for. If you do not know, say you will confirm, and confirm in writing.',
 '2. Nothing is promised to a client until the operator has confirmed it in writing.',
 '3. When in doubt, stop and escalate to the Director. A lost booking costs less than a wrong one.']));

// ================= MODULE 0
push(H1('Module 0  Aviation for brokers',true));
push(P('This module explains, in plain words, everything a broker needs before talking to a client or an operator. Each term is also in the glossary (Appendix E).'));
push(H2('0.1 Who does what'));
push(T([['Party',2200],['Role in a charter',7440]],[
 ['Client (charterer)','The person or company who hires the whole aircraft and pays for the trip.'],
 ['Broker (Archē)','Finds the aircraft, checks the operator, prices, contracts and looks after the client. We do not fly or own aircraft.'],
 ['Operator','The airline company that flies the aircraft and is responsible for safety. It holds an Air Operator Certificate (AOC) from its national aviation authority.'],
 ['Aircraft owner','Often a private person or company that places its aircraft with an operator, which flies it commercially.'],
 ['Crew','Captain and first officer (the pilots) and, on larger jets, one or more cabin attendants. They work for the operator.'],
 ['Handler and FBO','At each airport, a handler arranges fuel, parking, catering and paperwork. An FBO (fixed-base operator) is the private terminal where passengers check in, often run by the handler.'],
 ['Trip support','A company or the operator\'s own team that obtains permits, slots and flight plans.'],
 ['Aviation authority','Each country\'s regulator (for example the FAA in the US, EASA and national authorities in Europe, the UK CAA, the GCAA in the UAE, CAAS in Singapore). It licenses operators and approves foreign flights.'],
 ['Avinode','The online marketplace where operators list aircraft and brokers request and compare quotes. Archē books every trip through it.'],
 ['Payment request','A secure payment link from our banking partner. Until a banking partner accepts cards, the client pays by bank transfer on the banking partner\'s own secure page, which shows the account to pay; our documents carry none. Clients pay and operators are paid through our payment account.'],
]));
push(sp());
push(H2('0.2 Aircraft categories'));
push(P('Private jets are grouped by cabin size and range. Avinode shows each aircraft\'s category, seats and range; always use the figures for the actual aircraft, not a general rule.'));
push(T([['Category',2300],['In plain words',4100],['Typical use',3240]],[
 ['Turboprop','Propeller aircraft with jet engines driving the propellers; slower, can use short runways','Short regional trips, small airports'],
 ['Very light and light jet','Small cabin, usually no standing room','Short trips with few passengers'],
 ['Midsize and super-midsize jet','Standing or near-standing cabin, more seats and range','Medium trips, often across a region'],
 ['Heavy or large-cabin jet','Tall, long cabin, a lavatory and galley, often a cabin attendant and sleeping options','Long trips, larger groups, comfort'],
 ['Ultra-long-range jet','Large-cabin jets built to cross oceans and continents without a stop; crew rest area','Intercontinental trips (our focus)'],
 ['VIP airliner','Converted airliners such as the Boeing Business Jet and Airbus Corporate Jet','Large groups, heads of state, sports teams'],
]));
push(sp());
push(H2('0.3 Airports and their codes'));
push(P('Every airport has two codes. Airlines and clients use the three-letter IATA code; operators, pilots and Avinode often use the four-letter ICAO code. Use both in quotes to avoid errors, and always check: many cities have several airports, and business aviation often uses a different airport from the airlines.'));
push(T([['City',2400],['Airport',3640],['IATA',1800],['ICAO',1800]],[
 ['London','Luton','LTN','EGGW'],['New York','Teterboro','TEB','KTEB'],['Dubai','Dubai International','DXB','OMDB'],['Bangkok','Suvarnabhumi','BKK','VTBS'],['Singapore','Changi','SIN','WSSS'],['Geneva','Geneva','GVA','LSGG'],
]));
push(sp());
push(H2('0.4 Time'));
push(BL(['Aviation works in UTC (also called Zulu or Z), the same time everywhere. Clients think in local time.','Every quote and trip brief shows local times and states it clearly. Check arrival dates on long flights: crossing time zones or the date line can change the arrival date.','When a client says "tomorrow morning", confirm the date, the time and the time zone in writing.']));
push(H2('0.5 Flight time, block time and positioning'));
push(BL(['Flight time runs from take-off to landing. Block time runs from when the aircraft moves off its parking stand to when it stops at the destination. Operators may price on either; their quote says which.','A positioning leg (also called a ferry or empty leg) is a flight without passengers to bring the aircraft to the client, or back to its base. The client usually pays for it.','An empty leg is a positioning flight the operator sells cheaply. It can be cancelled or moved if the main trip changes.','A one-way trip can cost almost as much as a return if the aircraft must fly back empty.']));
push(H2('0.6 Permits, slots and border control'));
push(BL(['Permits: most countries require permission for a foreign commercial flight to land or fly over them.','Slots: busy airports allocate take-off and landing times. A permit may not be issued until a slot is confirmed.','PPR (prior permission required): some airports require advance approval for parking or for the flight.','Border control: passengers pass customs, immigration and health checks. Authorities may require passenger details in advance.','Lead times vary by country and by airport, and change. The operator and its trip support know the current rules; we ask them every time.']));
push(H2('0.7 Crew duty and why trips sometimes need an extra crew'));
push(P('Pilots and cabin crew may only work a limited number of hours in a duty period, set by their authority. A long flight, an early start after a late arrival, or several legs in one day can exceed those limits. The operator then adds a second crew, flies a fresh crew in, or plans a night stop. This changes the price and the schedule, so we ask early.'));
push(H2('0.8 Weather, air traffic and delays'));
push(P('Fog, storms, snow, strong winds and air-traffic restrictions can delay or divert a flight. Decisions about safety belong to the captain and the operator alone. Our job is to keep the client informed and to arrange what they need on the ground.'));
push(H2('0.9 Safety culture'));
push(P('Every person at Archē is expected to speak up about anything unsafe or illegal, and to report their own mistakes at once. Honest reports are never punished; hiding a mistake is. The Director keeps a log of errors and near misses and reviews it with the team so everyone learns.'));
const LKM=(t,u)=>P([link(t,u)],{spacing:{after:60}});
push(H2('0.10 The market in numbers'));
push(P(`Figures change every year. Use these only with their source and date, and never as a promise to a client.`));
push(T([['Figure',5600],['Source',4040]],[
 [`Global business jet flights in 2025: up 5% on 2024, the busiest year on record`,`WINGX, full-year 2025 (January 2026)`],
 [`Share of global business jet flights in 2025: North America about 72%, Latin America about 6%, Asia about 3%, Middle East about 2%, Africa about 1%`,`WINGX, full-year 2025`],
 [`Growth in 2025: Africa about 15%, Latin America 11%, Middle East 7%, Asia 4%, Europe about 1%`,`WINGX, full-year 2025`],
 [`North American charter (Part 135) flights in December 2025: up 1.6% on December 2024; fractional up 8.4%`,`ARGUS TRAQPak, December 2025`],
 [`People worth USD 30 million or more (UHNWIs): 713,626 in 2026, up from 551,435 in 2021`,`Knight Frank, The Wealth Report 2026`],
 [`US charter demand seen on Avinode: up 27% over the past year`,`Avinode, reported by AIN, October 2026`],
]));
push(sp());
push(P(`What it means for us: most flights happen in North America, but the fastest growth is in Africa, Latin America, the Middle East and Asia, where many of our clients live. Wealth keeps growing, and clients compare charter with other ways to fly (0.11).`));
push(LKM('ARGUS and WINGX activity reports for the end of 2025 (GlobalAir)','https://www.globalair.com/articles/argus-wingx-release-aircraft-activity-reports-for-the-end-of-2025/11807'),
 LKM('Knight Frank: The Wealth Report 2026','https://www.knightfrank.com/wealthreport'));
push(H2('0.11 Ways to fly privately'));
push(P(`Clients often compare charter with other products they own or have been offered. Know them so you can speak about them fairly.`));
push(T([['Product',2300],['How it works',4300],['When a client chooses it',3040]],[
 [`On-demand charter`,`The client hires a whole aircraft for one trip at a price quoted for that trip`,`Flexible trips, no commitment; what Archē sells`],
 [`Empty leg`,`A positioning flight sold at a lower price; it can be cancelled or moved if the main trip changes`,`Flexible clients who accept the risk; Archē sells these too (Module 9.5)`],
 [`Jet card`,`The client pays in advance for hours or a fund with one provider, at agreed rates and service terms`,`Regular flyers who want fixed rates and guaranteed availability`],
 [`Membership`,`An annual fee for access to a provider's fleet or prices`,`Frequent flyers loyal to one provider`],
 [`Fractional ownership`,`The client buys a share of an aircraft and a set number of hours a year`,`Very frequent flyers who want ownership without running an aircraft`],
 [`Whole ownership`,`The client owns the aircraft, usually managed by an operator`,`The heaviest users`],
]));
push(sp());
push(P(`Never criticise another product. Compare on what matters to the client: flexibility, total trip cost, aircraft choice and how often they fly.`));
push(H2('0.12 The freedoms of the air'));
push(P(`International agreements describe what an airline of one country may do in another country's airspace. They explain why some legs are allowed and others are not.`));
push(T([['Freedom',1300],['What it allows',8340]],[
 ['1st','Fly over another country without landing'],
 ['2nd','Land in another country for a technical reason, such as fuel, without picking up or setting down passengers'],
 ['3rd','Carry passengers from your own country to another country'],
 ['4th','Carry passengers from another country back to your own country'],
 ['5th','Carry passengers between two foreign countries on a flight that starts or ends in your own country'],
 ['6th','Carry passengers between two foreign countries via your own country'],
 ['7th','Carry passengers between two foreign countries without touching your own country'],
 ['8th','Carry passengers between two points inside a foreign country on a flight that starts or ends in your own country (cabotage)'],
 ['9th','Carry passengers inside a foreign country on a stand-alone domestic flight (cabotage)'],
]));
push(sp());
push(P(`The 8th and 9th freedoms are cabotage, which most countries refuse to foreign operators (Module 2.4). Which freedoms an operator may use depends on agreements between countries and on the permits for each flight, so the operator always confirms.`));
push(LKM('ICAO: Freedoms of the Air','https://www.icao.int/Pages/freedomsAir.aspx'));
push(quiz(0,[
 ['A client asks for a flight "from New York tomorrow at 9". What must you confirm?',['Only the aircraft size','Which New York airport, the date, and the time zone','Only the price','Nothing, it is clear'],'b'],
 ['Who decides whether it is safe to take off in bad weather?',['The client','The broker','The captain and the operator','The FBO'],'c'],
 ['Why might a one-way trip cost almost as much as a return?',['Tax rules','The aircraft may have to fly back empty','Crew bonuses','It never does'],'b'],
 ['Which code is the ICAO code for London Luton?',['LTN','EGGW','LON','LUT'],'b'],
 ['A Swiss operator wants to carry passengers from Bangkok to Phuket only. Which freedom of the air would that be?',['3rd freedom','5th freedom','9th freedom (cabotage)','1st freedom'],'c'],
 ['A client already owns a jet card with another company. What do you do?',['Tell him jet cards are a bad deal','Compare fairly on flexibility, total trip cost and aircraft choice','Refuse to quote','Ask for his card number'],'b']
]));

// ================= MODULE 1
push(H1('Module 1  Archē Executive and the broker\'s role',false));
push(H2('1.1 Who we are'));
push(P('Archē Executive is a charter brokerage registered in Singapore. We sell private flights to clients worldwide, in every region, from our base in Asia. We do not own or operate aircraft. Our value is finding the right aircraft and operator, pricing fairly, contracting safely and looking after the client from the first call to the last invoice.'));
push(P('Our name, Archē, is said ar-KAY. It comes from the Greek word archē, meaning origin or first principle: the point where every trip begins. Always say ar-KAY on the phone and in meetings.'));
push(H2('1.2 What we sell'));
push(BL(['Whole-aircraft charters for one client, on third-party aircraft of every size, with a focus on long-range and heavy jets.','Empty legs, on the conditions in Module 9.','Nothing on the "never sell" list in Module 2.4.']));
push(H2('1.3 How we earn'));
push(P('Archē charges a fixed fee of 9% of the price the client pays (Module 9). The operator receives the rest from our payment account. Only the Archē fee flows into Archē\'s own bank account.'));
push(H2('1.4 Roles'));
push(T([['Role',2200],['Does',7440]],[
 ['Broker','Owns the trip from the first enquiry to the last landing and the follow-up after it: sources, vets, prices, contracts and runs every step, including KYC, sanctions screening and the client\'s payment request, on the day and out of hours (Module 11)'],
 ['Director, or a person the Director has mandated','Does the four-eyes check on every trip: confirms the operator price, approves the booking, issues the confirmation and records payments'],
 ['Director','Approves exceptions, compliance decisions and disputes; signs off certification; owns this manual. Until a Director is appointed, the owner is the Director'],
]));
push(sp());
push(H2('1.5 Three ways a broker can work'));
push(T([['Model',2400],['What it means',4400],['Main duties',2840]],[
 [`Agent of the client`,`The broker acts for the client and contracts with the operator on the client's behalf`,`Written agency agreement; disclose any relationship with the operator`],
 [`Agent of the operator`,`The broker sells for one or more operators, usually for a commission`,`Use the operator's charter contract; cannot act for the client at the same time`],
 [`Principal (in the US an "indirect air carrier")`,`The broker buys the flight from the operator and resells it to the client in its own name`,`Takes on responsibility to the client; client terms at least as strict as the operator's terms`],
]));
push(sp());
push(P(`Archē's legal position is being settled with counsel (Module 2.3). Until then, never describe our role in your own words: use the wording in the approved Archē charter confirmation.`));
push(LKM('NBAA Best Practices for Air Charter Brokering (2024)','https://nbaa.org/wp-content/uploads/2024/07/NBAA-Best-Practices-for-Air-Charter-Brokering.pdf'));
push(H2('1.6 Professional standards'));
push(BL([`Never sell a flight before an operator has confirmed the aircraft, schedule and price in writing.`,`Tell the Director about any personal or commercial relationship with an operator, handler or supplier.`,`Advertise honestly (Module 2.11).`,`Keep learning: repeat the written exam once a year and attend every refresher.`,`Help the people you train: experienced brokers mentor new staff and model the standard.`]));
push(H2('1.7 The Archē portal: one place for everything'));
push(P(`Every enquiry, quote, document, booking, payment record and commission for Archē lives in the Archē broker portal. Nothing is quoted, sold or paid outside it, and work done outside it earns no commission. The portal opens on Today: your progress this month, your points and every outstanding task, most urgent first.`));
push(H3('Leads and prospects'));
push(BL([`The portal assigns organisations to brokers automatically and fairly: by country and region fit, follow-up record, conversions and fair share. Every active broker receives new leads every week.`,`These leads are prospects from research, not clients who have asked for a trip. Make first contact with every new prospect lead within 48 hours and follow up at least every 14 days. Log every contact in the portal. A lead with no contact in time moves to the next broker with its full history. After three brokers it goes to the Director.`,`A client who asks directly (website, phone, email or messaging) is an enquiry, not a lead: pick it up at once and contact the client within 15 minutes (Module 12.1).`,`"Not now" leads are offered again after 90 days, to a different broker with a fresh approach.`,`Add the organisations you find, each with the public source where you found it. This is a scoring measure, not a target: brokers who add ten or more a month score higher and get new leads a little sooner; nothing else depends on it. The first broker to add an organisation works it first. Duplicates are caught automatically.`,`Adding and updating prospects earns points and a bigger share of new leads; ranks and the leaderboard are for the Director only. No separate fee is paid: commission rewards the booking.`,`Prospects are organisations and their business contacts only: no private individuals, no bought lists, no scraping, and an opt-out in every message. Anyone who opts out is "Do not contact" for everyone, for good.`]));
push(P(`These are the current settings. The Director can change them in the portal; its Portal rules page always shows the ones in force.`));
push(H3('Authorisation and separate duties'));
push(BL([`The broker completes KYC and sanctions screening, creates the client's payment request and records its reference on the trip, then sends the complete trip for authorisation.`,`The Director, or a person the Director has mandated, confirms the operator price on Avinode, approves the booking and issues the confirmation. Nobody checks, prices, approves, issues or records payment on their own trip: another person the Director has mandated does it.`]));
push(quiz(1,[
 ['A trip billed at USD 135,000 counts as how many standard bookings for commission?',['1','2','3','4'],'c'],
 ['A client wants to buy four seats on someone else\'s flight. Which is right?',['We sell the seats','We sell whole-aircraft charters to one client only','We split the price four ways','We ask the operator to sell them'],'b'],
 ['A broker buys the flight from the operator and resells it in its own name. Which model is that?',['Agent of the client','Agent of the operator','Principal','None'],'c'],
 ['You have not contacted a new lead within 48 hours. What happens?',['Nothing','It moves to another broker with its history at the next assignment round','It is deleted','You lose commission on all trips'],'b'],
 ['A broker sells a trip. Who issues its confirmation?',['The same broker','The Director, or a person the Director has mandated','The client','The operator'],'b']
]));

// ================= MODULE 2
push(H1('Module 2  Where we may and may not sell: the legal map',false));
push(P('Archē sells worldwide, so we meet many sets of rules. This module gives the principles that apply everywhere, the list of flights we never sell, and a map by region. The law changes: the operator, its trip support and the official sources in Appendix D confirm what applies to each flight. When anything is unclear, the Director decides before a quote is sent.'));
push(H2('2.1 The broker\'s boundary'));
push(P('A broker arranges a flight; the operator performs it. Never describe Archē as the airline, never put our name forward as the carrier, and never let a client believe we fly or own the aircraft.'));
push(H2('2.2 What every client is told, worldwide'));
push(P('We apply the strictest common standard to every client. Before the contract is signed, the client receives in writing:'));
push(NL(['That Archē Executive acts as a charter broker and not as the operator.','The operator\'s full legal name as shown on its AOC, and any trading name it uses.','The aircraft type, registration and year of manufacture, or "type or similar" until the tail is fixed.','The total price, what it includes, and every item that may be charged after the flight and how (Module 9).','The passenger insurance the operator carries, as confirmed by the operator, and whether Archē itself holds liability insurance.']));
push(H2('2.3 Our contract position'));
push(P('All bookings run through Avinode, and all client and operator payments run through our payment account, so that only the Archē fee enters Archē\'s own account. The legal wording of our role towards the client is being settled with counsel and will be reflected in the Archē charter confirmation. Until then, use only the approved confirmation (Part A Key Booking Terms and Part B Standard Conditions), never your own wording, and never agree to change liability, cancellation or payment terms.'));
push(H2('2.4 Flights we never sell'));
push(T([['Never sell',3300],['Why',3600],['What to do',2740]],[
 ['A flight by an operator without a commercial AOC, or on an aircraft not listed on its AOC','Illegal charter: uninsured and unsafe','Reject; report to the Director'],
 ['A domestic leg (two airports in the same country) on an aircraft from a foreign operator, unless the operator confirms in writing that the country allows it','Cabotage: most countries reserve domestic flights for their own carriers','Use a local operator for the domestic leg, or redesign the trip'],
 ['United States domestic flights (both airports in the US) on any non-US operator','US law allows only US-citizen carriers to fly passengers within the US','Never quote'],
 ['Any United States domestic flight, even on a US operator, until US counsel has confirmed Archē\'s position','Archē policy while our US position is confirmed','Pass to the Director'],
 ['Flights between two EU countries, or inside one, on a non-EU operator, unless the operator confirms the permission','EU traffic is reserved for EU carriers; exceptions need specific permission','Use an EU operator'],
 ['Individual seats sold to different people on one flight','Selling seats needs public-charter or airline authority; we sell whole aircraft to one client','Never sell per seat'],
 ['Flights into, out of or over the EU for a client who is a Russian national (including dual nationals) or a company controlled by one, or on Russian-registered aircraft','EU sanctions deny landing, take-off and overflight to such aircraft, including private and chartered aircraft','Stop; report to the Director'],
 ['Flights for sanctioned persons or companies, or to destinations under embargo without the Director\'s clearance','Sanctions law (Module 3)','Stop; report to the Director'],
 ['Operators on the EU Air Safety List (banned or restricted operators)','Safety and EU law','Never use'],
 ['Medical flights with patients needing care on board','Air ambulance needs specific approvals and equipment','Refer to an air-ambulance operator through the Director'],
 ['Flights with accommodation or other travel sold as one package','Package-travel and travel-licence rules (for example ATOL in the UK)','Only with Director approval'],
 ['Any flight where the client asks to hide passenger names from the operator or the authorities','Illegal and a sanctions and security risk','Refuse; report to the Director'],
],{size:17}));
push(sp());
push(H2('2.5 The map by region'));
push(T([['Region',1600],['What applies to Archē',4000],['What applies to the flight',4040]],[
 ['United States','US rules for air charter brokers (14 CFR Part 295, in force since 14 February 2019) apply to anyone acting as an air charter broker: state clearly that we are a broker; name the operator; disclose our liability insurance or that we have none; give the full price with a good-faith estimate of known extra fees; never misrepresent aircraft, ratings, flight time or safety.','Only US-citizen carriers may fly passengers between US points. Foreign operators need US authority for international charters.'],
 ['Canada and Latin America','Consumer law of the client\'s country.','Domestic flights are generally reserved for local carriers; foreign operators need permits for each flight. Confirm with the operator.'],
 ['European Union, EEA and Switzerland','No broker licence; EU consumer and package-travel rules for consumer sales; EU sanctions (Module 3).','Non-EU operators need an EASA third-country operator (TCO) authorisation and each state\'s permits; the whole aircraft must be chartered; tickets may not be sold to the public. Traffic inside the EU is reserved for EU carriers.'],
 ['United Kingdom','The CAA treats flights for payment without an AOC as illegal (the Air Charter Association publishes guidance). Package sales to UK consumers can fall under ATOL.','Foreign operators need UK permission; UK domestic legs are reserved for UK carriers unless permitted.'],
 ['Middle East and Africa','No specific broker licence in most states.','Landing and overflight permits through the operator\'s handler; requirements, sponsor rules and lead times differ by state.'],
 ['Singapore (our home)','Singapore company, tax and data-protection law apply to Archē (Module 3).','Foreign operators need a CAAS Foreign Operator Operations Permit, an Air Transport Permit through flightSG for each non-scheduled flight, and a slot: Changi slot requests at least 72 hours before the flight; Seletar through its booking window.'],
 ['Thailand (our Asian hub)','Thai data-protection law for data handled in Thailand.','Overflight and landing permits from the Civil Aviation Authority of Thailand; slots and parking approval first at the main Bangkok airports and Phuket; full schedule, passenger and crew details and a specific purpose; cabotage closely enforced.'],
 ['Rest of Asia-Pacific (for example China, India, Japan, Australia)','Consumer and data law of the client\'s country.','Domestic flights are generally reserved for local carriers; permits and lead times vary widely. Confirm with the operator.'],
],{size:16}));
push(sp());
push(H2('2.6 Cabotage examples'));
push(T([['Trip',4400],['On a foreign-registered aircraft',5240]],[
 ['London – Paris – London','International legs; normally fine with permits and, for a non-EU operator, the EU and UK permissions'],
 ['Teterboro – Miami – Nassau','Teterboro – Miami is a US domestic leg: never on a non-US operator. Use a US operator for the whole trip, subject to the US policy in 2.4'],
 ['Dubai – Mumbai – Delhi – Dubai','Mumbai – Delhi is an Indian domestic leg: only if the operator confirms in writing that it is permitted'],
 ['Bangkok – Phuket – Singapore with the same passengers','Bangkok – Phuket is domestic: only as one continuous international journey declared on the permit, and only if the operator confirms'],
]));
push(sp());
push(H2('2.7 Spotting illegal charter'));
push(BL(['Get the operator\'s AOC and the operations specifications that list the aircraft, and check the aircraft is on them.','Get the insurance certificate and check it covers commercial passenger flights.','Watch for: privately registered aircraft offered for payment, "cost-sharing", dry leases sold as charter, prices far below the market, refusal to send documents.','Reject any aircraft offered without a commercial AOC and report it to the Director the same day.']));
push(H2('2.8 Other rules that follow the trip'));
push(P('Beyond the never-sell list, these rules apply in many countries. None of them is a reason to refuse a trip by itself; each is a reason to check before quoting.'));
push(T([['Area',1900],['What to spot',3700],['Typical trigger',1900],['Action',2140]],[
 ['Conflict zones and closed airspace','Routes over or near conflict areas; EASA publishes Conflict Zone Information Bulletins and the FAA issues security notices and prohibitions for US operators; insurers may exclude war-risk areas','A route crossing a region in the news; Appendix G','Operator confirms routing and insurance in writing; the Director approves'],
 ['Sanctions and embargoes','Countries under broad sanctions, sector sanctions, and US export rules for US-made aircraft','Destination, nationality, aircraft make; Appendix G','Stop; the Director decides'],
 ['Hidden domestic legs','Islands and territories that belong to another country, so a leg between them is domestic','Two stops that look like two places but are one country; Appendix G','Cabotage check with the operator'],
 ['Taxes that follow the trip','US federal excise tax on charters touching the US; EU VAT; UK Air Passenger Duty (a higher rate for aircraft of 20 tonnes or more with fewer than 19 seats, which covers most large private jets); Singapore GST. A broker acting as principal can have to collect US excise tax','Any US, EU or UK leg','Operator states taxes in its quote; the Director confirms our role with the accountant'],
 ['Packages and consumer rules','EU package-travel rules and UK ATOL when a flight is sold with a hotel or other travel','Client asks for hotel or event tickets','Director approval'],
 ['Politically exposed persons (PEPs)','Heads of state, ministers, senior officials, senior managers of state companies, and their families and close associates','Title, government email, state-owned payer','Enhanced KYC; Director approval'],
 ['Bribery laws that reach abroad','The US Foreign Corrupt Practices Act and the UK Bribery Act can apply outside those countries','Officials or handlers asking for cash to "speed up"','Refuse; report (Module 3.6)'],
 ['Children and vulnerable passengers','A child travelling without both parents may need a consent letter; unusual passenger patterns can signal trafficking','Children with one adult or with no relative','Ask for consent documents; escalate any doubt'],
 ['Animals','Rabies-free countries have strict import routes and approved arrival airports','Any pet; Appendix G','Check the authority\'s rules before quoting'],
 ['Weapons, cash and valuables','Firearms, large cash sums and precious metals need permits or declarations','Hunting trips, security teams, cash','Operator and authorities decide; the Director informed'],
 ['Airport restrictions','Night curfews, slot-controlled airports, military airfields, temporary restrictions during major events','Late arrivals, big events','Operator confirms'],
 ['Strict permit regimes','Some countries have long lead times and strict rules for foreign operators','Appendix G','Ask the operator for lead time before quoting'],
],{size:16}));
push(sp());
push(H2('2.9 The trip risk screen'));
push(P('Every enquiry passes this screen before sourcing, and the result is recorded on the intake form. Each answer gives a colour: green means proceed; amber means the operator or its trip support must confirm in writing before we quote; red means stop and escalate to the Director. The screen is only as good as the watchlist behind it (Appendix G), so always check the current watchlist, never your memory.'));
push(T([['Question',1500],['Check',4400],['Amber',1900],['Red',1840]],[
 ['1. Who flies and pays?','Nationalities, PEPs, sanctions, minors, third-party payer, payer\'s country','PEP; child with one adult; payer differs','Sanctions match; Russian national with an EU point; refuses KYC; payer or operator in a country we cannot take payments from or pay to (Appendix G.7)'],
 ['2. Where?','Country of every airport (including territories), domestic legs, conflict zones, embargoes, taxes','Domestic leg; conflict-zone routing; strict permit country','US domestic leg; embargoed destination'],
 ['3. What aircraft and operator?','AOC, banned lists, safety rating, where the aircraft was built','No rating; US-made aircraft to a sanctioned country','No AOC; banned operator'],
 ['4. What is carried?','Pets, weapons, cash, medical equipment, dangerous goods','Any of these','Patient needing care in flight'],
 ['5. How is it sold?','Whole aircraft to one client; hotel or package; seat sharing','Hotel or event added','Individual seats'],
 ['6. When?','Curfews, slots, major events, permit lead times, crew duty','Short notice into a strict permit country','Lead time impossible to meet'],
],{size:16}));
push(sp());
push(H2('2.10 Passenger liability: the Montreal Convention'));
push(P(`For international flights between countries that have joined it, the Montreal Convention of 1999 sets what the air carrier (the operator) owes passengers for death or injury, delay and baggage. The limits are in Special Drawing Rights (SDR), a currency unit of the International Monetary Fund, and are reviewed every five years.`));
push(T([['Claim',4800],['Limit from 28 December 2024',4840]],[
 ['Death or injury of a passenger','151,880 SDR per passenger without proof of fault; above that unless the carrier proves it was not at fault'],
 ['Delay','6,303 SDR per passenger'],
 ['Baggage','1,519 SDR per passenger, unless a higher value was declared'],
]));
push(sp());
push(BL([`Claims about the flight lie against the operator, not Archē.`,`Clients carrying valuable items should declare them to the operator or insure them.`,`If a client raises EU passenger-rights rules (Regulation 261/2004) or any other passenger-rights claim, pass it to the Director.`]));
push(LKM('Revised Montreal Convention limits, 2024 (CAAT notice)','https://www.caat.or.th/wp-content/uploads/2024/11/Revision-of-Limits-of-Liability-under-the-Montreal-Convention-of-1999-Year-2024.pdf'));
push(H2('2.11 Advertising and marketing'));
push(BL([`Never write "our fleet", "our jets" or "our aircraft". A disclaimer does not cure it. We arrange flights on aircraft operated by certified operators.`,`In the United States, an advertised price must be the full price the customer pays (14 CFR 399.84).`,`Claim a safety rating only for the operator and date we have checked.`,`Use client names, photos or testimonials only with written consent.`,`Social media, websites and brochures are approved by the Director before publication.`]));
push(LKM('US full-price advertising rule, 14 CFR 399.84','https://www.ecfr.gov/current/title-14/chapter-II/subchapter-F/part-399/subpart-G/section-399.84'));
push(quiz(2,[
 ['A client asks for Miami to San Juan, Puerto Rico, on a Canadian operator\'s jet. What is the issue?',['None, it is international','Puerto Rico is US territory, so this is a US domestic leg','Only a visa issue','Only a tax issue'],'b'],
 ['Your trip risk screen shows one amber and no red answers. What happens next?',['Quote at once','The operator or its trip support confirms the amber point in writing before we quote','The Director must refuse','Ignore it'],'b'],
 ['A client wants Teterboro – Miami – Nassau on a European operator\'s jet. What is right?',['Fine, it ends abroad','The Teterboro – Miami leg cannot be flown by a non-US operator','Only Nassau needs a permit','Ask the client to sign a waiver'],'b'],
 ['A client with Russian nationality wants to fly Dubai – Nice on a chartered jet. What do you do?',['Quote normally','Stop and report to the Director','Use a non-Russian aircraft','Fly to Geneva instead without telling anyone'],'b'],
 ['Which item is NOT part of the written disclosure to every client?',['Operator\'s legal name on the AOC','That we are a broker','The operator\'s purchase price for the aircraft','Total price and possible extra charges'],'c'],
 ['A non-EU operator flying into Europe needs which EASA approval?',['Part-NCC','TCO authorisation','ATOL','Part 295'],'b'],
 ['A passenger\'s bag is lost on a charter from Paris to Dubai. Who is the claim against?',['Archē','The operator, under the Montreal Convention','The FBO','Nobody'],'b'],
 ['Which advertising line is acceptable?',['"Fly on our fleet of Global jets"','"Archē Executive arranges flights on aircraft run by certified operators"','"Our jets, your schedule"','"Our aircraft are ARGUS Platinum"'],'b']
]));

// ================= MODULE 3
push(H1('Module 3  Compliance: KYC, sanctions, fraud, bribery and data protection',false));
push(P('Private aviation moves wealthy people and large sums across borders. Banks, payment providers and regulators expect us to know who we deal with. Every booking passes this module before a quote becomes a contract.'));
push(H2('3.1 Know your client (KYC)'));
push(T([['Client type',2400],['What we collect',4400],['Check',2840]],[
 ['Private individual','Full name, date of birth, nationality, passport copy, residential address, contact details','Name matches passport; address plausible'],
 ['Company','Registered name and number, country, registered address, directors, ultimate beneficial owners (25% or more, or control), authorised signatory and their ID','Company exists on its official register; signatory authorised'],
 ['Agent, assistant or family office booking for a principal','Agent\'s identity and authority; principal\'s identity as above','Who pays and who flies are known'],
 ['Payer different from client','Payer identity and the reason','Director approval before acceptance'],
]));
push(sp());
push(P('Record the check on the trip in the portal: the date and how it was done (never an ID, passport or bank number). The portal gives the check its own reference and prints it on the Archē charter confirmation. The portal reuses the check for the client\'s next trips until 12 months after it, and asks for it again at once when the payer, country or name changes or screening finds a possible match; a booking with an out-of-date check cannot be authorised or issued.'));
push(H2('3.2 Sanctions screening, step by step'));
push(NL(['List every name to screen: client, payer, ultimate beneficial owners, every passenger, the operator and the aircraft owner if known.','Check who owns and controls each company you screen (client, payer, operator). Under US rules, a company owned 50% or more in total by one or more blocked persons is itself blocked, even when its own name is on no list (OFAC FAQs 401 and 402). EU guidance treats owning 50% or more, or control such as the power to appoint most of the board, the same way (EU Council Best Practices, 3 July 2024). A company owned or controlled by a listed person counts as a match.','Search each name on the official lists in Appendix D: United Nations consolidated list; Singapore (Monetary Authority of Singapore, and the First Schedule of the Terrorism (Suppression of Financing) Act); United States (OFAC sanctions list search); European Union consolidated list; United Kingdom (UK Sanctions List, the single UK list since 28 January 2026); for Asia-Pacific trips also Australia (DFAT), Japan (Ministry of Finance), Malaysia (Ministry of Home Affairs) and Thailand (AMLO). The portal does this for you: it screens the client, company, payer and operator as you type and when you save the trip, against all these lists, refreshed every day, and shows the result in Trip checks with the list and the date. You add the passengers, owners and aircraft owner. A name on the MAS Investor Alert List (Singapore) is a warning to check, not a sanctions match; an operator on the EU Air Safety List is never used.','Search with full name and date of birth; also try common alternative spellings.','Check nationality and the route against Module 2.4 (for example the EU rules on Russian nationals and aircraft) and against countries under embargo.','Record the result: in the portal, the client, company, payer, lead passenger, signatory and operator are screened each time the broker saves the trip, and the broker lists everyone else (the other travellers, owners of 25% or more, controllers and the aircraft owner) in the intake checklist, screened the same way against the official UN, US, EU and UK lists; the Director, or a person the Director has mandated, checks and saves the record at authorisation (date, person, lists, outcome) and may add names there. A confirmation cannot be issued without it. Without the portal, use the official search pages and the sanctions screening record (Appendix B).','Screen again if any name, passenger or the route changes.']));
push(box('A possible match',['Stop. Do not tell the client why. Do not take payment. Report to the Director the same day, with the screening record. Only the Director decides whether to proceed.']));
push(sp());
push(H2('3.3 Export controls'));
push(P('Many business jets are made in the US or contain US parts. Flights with such aircraft to some countries need US export authorisation or are prohibited, whoever owns the aircraft. Any flight to a country under sanctions or embargo goes to the Director before any quote; the operator confirms its own authorisation in writing.'));
push(H2('3.4 Money-laundering warning signs'));
push(BL(['Payment from a third party or a country unrelated to the client','Pressure to accept cash, crypto-assets or split payments','Overpayment followed by a refund request to a different account','Urgency together with reluctance to give identity documents','Routings or passenger lists that make no business or personal sense','Requests to keep passenger names from the operator']));
push(P('Any of these: pause and escalate. Never accept cash.'));
push(H2('3.5 Payment fraud'));
push(BL(['Clients pay only through a payment request from our banking partner. We never send bank details by email or messaging apps.','If anyone, including an operator, asks to pay into or change to a new bank account, confirm it by telephone on a number you already hold, never one in the request.','Every Archē confirmation carries the bank-detail fraud warning. Never remove it.']));
push(H2('3.6 Gifts and bribery'));
push(P('Never offer, give or accept anything of value to win or keep business improperly. Bribery is a crime in Singapore and in most countries where our clients and operators are. Gifts and hospitality beyond small courtesies, from or to clients, operators, handlers or officials, need the Director\'s approval and are recorded. Never pay anyone to speed up a permit or a border check.'));
push(H2('3.7 Data protection'));
push(P('Passport copies, passenger lists and travel plans are personal data. Singapore\'s Personal Data Protection Act applies to Archē; local laws such as Thailand\'s Personal Data Protection Act, the EU and UK General Data Protection Regulation and US state laws can apply to clients and staff in those places. We follow the strictest common standard:'));
push(BL(['Collect only what the flight and the law need, and tell the client why.','Store client and passenger data only in Avinode and the Archē CRM. No personal phones, private email or messaging groups.','Share passenger data only with the operator and its handlers for the flight.','Delete or anonymise data when it is no longer needed under our retention rule.','Report any loss or wrong sending of data to the Director at once.','The portal\'s AI (Assistant, trip co-pilot, roleplay lab and briefing) is run by an outside AI provider. The portal sends it the trip facts it needs, never passenger names or contact details. Never type or paste passport, ID or bank numbers, passenger names or a client\'s private contact details into it or into a trip note: describe the trip, not the person. You remain responsible for anything the AI drafts.','Outbound calls and messages: respect national do-not-call rules (for example Singapore\'s Do Not Call Registry) and every opt-out (Module 12).']));
push(quiz(3,[
 ['A new client asks to pay through his cousin\'s company in another country. What do you do?',['Accept','Get the payer\'s identity and reason, and the Director\'s approval','Ask for cash instead','Send our bank details by email'],'b'],
 ['A passenger\'s name is a close match on the OFAC list. First step?',['Tell the client','Stop, take no payment, report to the Director with the record','Ask the operator','Change the spelling'],'b'],
 ['A handler offers to "speed up" a permit for a cash payment. You:',['Pay it','Refuse and report to the Director','Add it to the price','Ask the client to pay it'],'b'],
 ['Where may passport copies be stored?',['WhatsApp group','Avinode and the Archē CRM','Personal email','Any cloud drive'],'b'],
]));

// ================= MODULE 4
push(H1('Module 4  Our clients',false));
push(H2('4.1 Who they are'));
push(P('Our clients are mainly very wealthy individuals and their families, company leaders, and the assistants and family offices who book for them. They expect discretion, accuracy and speed, and they notice small mistakes.'));
push(H2('4.2 Working with assistants and family offices'));
push(BL(['Confirm in writing who may book, who may change a booking and who pays.','Send confirmations to the agreed people only.','Never contact the principal directly unless the assistant agrees.']));
push(H2('4.3 Discretion'));
push(BL(['Never mention a client\'s name, trip or habits to anyone outside the booking, including other clients and operators on other trips.','Never post or share photographs, names or flight details on social media.','Use the client\'s preferred name and form of address.']));
push(H2('4.4 Working across cultures'));
push(P('Our clients come from every region. Good practice that works everywhere: be formal until invited otherwise; confirm names and titles; respect religious holidays, prayer times and dietary rules when planning schedules and catering; ask rather than assume; keep the same standard of courtesy for clients, assistants, crew and handlers.'));
push(H2('4.5 Saying no'));
push(P('Sometimes the answer is no: the law, safety or our rules do not allow a request. Say so early, plainly and politely, give the reason in general terms, and offer an alternative where one exists ("That leg must be flown by a local operator; I can arrange that for you"). Never invent a reason and never blame the operator.'));
push(quiz(4,[
 ['An assistant asks you to send the final itinerary also to the principal\'s private email, which you found online. You:',['Send it','Send only to the people agreed in writing','Post it to the client\'s social media','Ask the operator'],'b'],
 ['How do you refuse a domestic leg the law does not allow?',['Blame the operator','Explain early and offer a legal alternative','Ignore the request','Book it anyway'],'b'],
]));

// ================= MODULE 5
push(H1('Module 5  Enquiry intake and qualification',false));
push(H2('5.1 The booking life cycle'));
push(T([['Stage',2300],['What happens',5040],['Output',2300]],[
 ['1. Enquiry','Capture the mission (5.2) with the intake checklist in the portal\'s New enquiry (Template B.1)','Enquiry in the portal'],
 ['2. Qualification','Confirm the client is real, able to pay and serious; KYC started','Qualified or closed'],
 ['3. Legal check','Check the trip against Module 2.4','Allowed, redesigned or refused'],
 ['4. Feasibility','Airports, permits, cabotage, crew duty, documents (Module 6)','Route feasible'],
 ['5. Sourcing','Copy the portal\'s ready-written request into Avinode; vet operators (Module 8); enter the chosen operator\'s quote on the trip','Shortlist'],
 ['6. Quote','Price at 9%; send through Avinode (Module 9)','Quote with expiry'],
 ['7. Contract and payment','KYC and sanctions done; confirmation signed; payment request (Module 10)','Confirmed booking'],
 ['8. Operations','Passenger details, permits, catering, ground transport, monitoring (Module 11)','Flight operated'],
 ['9. Close','Extras reconciled with receipts; feedback; file closed (Module 11)','Booking closed'],
]));
push(sp());
push(H2('5.2 What to capture'));
push(P('Use the intake form in Appendix B. It covers: lead passenger, booker and payer; dates, local times and flexibility; airports (city and preferred airport, with codes); passengers including children and infants; nationalities; luggage and special items; pets; purpose where a permit needs it; catering, ground transport and special requests; budget and payment method; and how the client heard of us.'));
push(H2('5.3 Qualification'));
push(P('Ask early, politely and directly: who will fly, who will pay, and when the decision will be made. We do not hold aircraft or run long searches for enquiries that are not qualified. A qualified client has a real trip, a decision-maker we can reach, and no obstacle to KYC.'));
push(H2('5.4 Mission types'));
push(T([['Mission',2400],['What is different',4300],['Watch for',2940]],[
 [`Executive and family trips`,`One client, one to a few legs, privacy matters most`,`Exact local times, documents, catering preferences`],
 [`Groups: sports teams, music tours, roadshows`,`Many legs in a few days, fixed event times, large baggage or equipment`,`Crew duty limits, slots, baggage weight and volume, back-up aircraft`],
 [`Corporate shuttles`,`Repeated flights on a schedule for one company`,`A framework contract approved by the Director; changes and cancellations`],
 [`Evacuation and repatriation`,`Urgent flights out of a crisis area`,`Director approval, security, war-risk insurance, permits, sanctions`],
 [`Medical flights`,`Patients needing care on board`,`Not a normal charter: refer through the Director`],
]));
push(sp());
push(H2('5.5 Client requests and operational needs'));
push(P(`Capture two separate lists at intake. They are handled and charged differently, and both can change the aircraft, the airport, the schedule or the price.`));
push(T([['List',1900],['What belongs in it',2900],['Examples',4840]],[
 ['Client requests','What the client asks for','Special or dietary catering; a car or helicopter transfer; flowers or a celebration; child seats; pets; sports equipment or oversized luggage; a language on board; help for a passenger with reduced mobility'],
 ['Operational needs','What the trip needs in order to operate, often charged to the client','Extra ground handling; de-icing; opening an airport outside its hours; crew hotel and allowances; aircraft parking or hangarage; a private terminal and customs; permits and slots; a technical stop or extra crew; Wi-Fi use'],
]));
push(sp());
push(P(`Ask about both on the first call. Confirm every item with the operator or the supplier in writing, with how it is charged (Module 9.8). Medical care on board is never a request: it is a medical flight (Module 5.4).`));
push(quiz(5,[
 ['At which stage do you check the trip against the "never sell" list?',['After payment','Before sourcing','After the flight','Never'],'b'],
 ['When does a booking become confirmed?',['When the client says yes','When KYC and sanctions are done, the confirmation is signed and payment is received as agreed','When the operator quotes','At take-off'],'b'],
 ['A music tour needs six cities in five days with heavy equipment. What do you check first with the operator?',['Paint colour','Crew duty limits, slots and baggage weight and volume','Only the price','Nothing'],'b'],
 ['A client asks for halal catering and a car at arrival. Where do they go?',['Operational needs','Client requests, each confirmed with its supplier and how it is charged','Nowhere: the crew handles it','Only in the trip notes'],'b']
]));

// ================= MODULE 6
push(H1('Module 6  Flight feasibility and trip planning',false));
push(P('The operator is responsible for the safe and legal conduct of the flight. Our job is to ask the right questions early. Every answer comes from the operator or its trip support in writing.'));
push(H2('6.1 What can stop or change a trip'));
push(T([['Topic',2000],['What can stop or change a trip',4140],['How we handle it',3500]],[
 ['Range and fuel stops','Range on paper falls with more passengers and luggage, headwinds and long runways at hot or high airports','Operator confirms in writing whether the trip is non-stop or needs a fuel stop, for that load and season'],
 ['Runway and airport','Long-range jets need longer runways when heavy; some airports have limited hours, fire cover or parking','Operator confirms the airport suits the aircraft and the time'],
 ['Crew duty','Long or multi-leg days can exceed crew limits','Operator confirms the crew plan; extra crew or night-stop costs are in the quote'],
 ['Permits and slots','Approvals and lead times differ by country and airport','Operator or trip support obtains them; we give complete details early; never promise an approval'],
 ['Cabotage','Domestic legs on foreign aircraft (Module 2)','Operator confirms in writing before quoting'],
 ['Passenger documents','Passports, visas, health entry rules; advance passenger information','Each passenger is responsible for their own documents; we say so in writing; the handler confirms requirements using official sources such as IATA Timatic'],
 ['Pets','Entry rules differ by country; some require permits and approved arrival airports','Check the destination authority\'s rules and the operator\'s acceptance before quoting'],
 ['Dangerous goods','Spare lithium batteries, weapons, ammunition, oxygen and some medicines are restricted','Ask the client; the operator decides'],
 ['Medical needs','Passengers needing care in flight','Not a normal charter: refer through the Director'],
 ['Catering, ground and security','Special catering, cars, helicopters, security teams','Ordered through the operator or confirmed suppliers; cost confirmed in writing before it is included'],
],{size:17}));
push(sp());
push(H2('6.2 Choosing the airport'));
push(BL([`Many cities have a business-aviation airport closer to the destination than the airline hub; ask where the client is actually going.`,`Opening hours and night curfews.`,`Customs and immigration: international flights must use an airport where they are available, sometimes only on request.`,`Rescue and firefighting cover: each airport has a fire category, and larger aircraft need a higher one. The operator confirms the airport suits the aircraft.`,`Runway length for the aircraft and its load, especially at hot or high airports.`,`Slots, parking and an FBO or handler.`]));
push(H2('6.3 Long flights over water or remote areas'));
push(P(`Twin-engine aircraft flying far from diversion airports, for example across oceans, can need specific approval (known as ETOPS or EDTO). It can lengthen the route or require a stop. The operator plans it and confirms the routing in writing.`));
push(H2('6.4 Weather basics for brokers'));
push(BL([`Pilots use a METAR (the current weather at an airport) and a TAF (the forecast). The crew and operator decide; we only watch for what may affect the client.`,`Fog and low cloud can delay or divert flights, often in the early morning.`,`Snow and ice mean de-icing, charged after the flight like the price, cost ÷ 0.91 (Part A, A7).`,`Thunderstorms, strong winds and tropical storm seasons can delay or reroute flights.`,`From 48 hours before departure, check the forecast and warn the client early if delays are likely.`]));
push(LKM('Aviation Weather Center (METAR and TAF)','https://aviationweather.gov/'));
push(H2('6.5 Operational requirements and the rules behind them'));
push(P(`The operator and the captain decide how each of these is handled. The rules below explain why they exist, so you ask the right questions early and tell the client what may be charged.`));
push(T([['Requirement',1700],['The rule behind it',3200],['When it applies',1900],['What we do',2840]],[
 ['De-icing and anti-icing',`No take-off with frost, ice or snow on the wings, control surfaces, engines or sensors: EU CAT.OP.MPA.250 and US 14 CFR 135.227. Ground procedures follow ICAO Doc 9640 and SAE AS6285.`,`Cold, wet weather: northern winter (about November to March), southern winter (about June to September), and high or cold airports at any time`,`List it as an operational need, charged after the flight like the price, cost ÷ 0.91; it is never a B13 cost, because the forecast shows it days ahead. Allow extra time; never promise a departure time in icing conditions.`],
 ['Airport hours and night restrictions',`Each airport publishes its hours and restrictions in its country's aeronautical information publication (AIP) and in NOTAMs. Many have night curfews or noise rules.`,`Late-night and early-morning departures or arrivals`,`Ask the operator whether the airport is open at that time. An out-of-hours opening may be possible at extra cost, or not at all: then change the time or the airport.`],
 ['Slots and prior permission (PPR)',`Busy airports are slot-coordinated (in the EU under Regulation (EEC) No 95/93, elsewhere under national rules and the worldwide airport slot guidelines). Business aviation needs a slot there too. Some airports require prior permission for the flight or for parking.`,`Major hubs, big events and peak seasons`,`The operator or its trip support requests slots and PPR as soon as the trip is booked. Never promise a time before the slot is confirmed.`],
 ['Customs, immigration and private terminals',`An international flight must land first at an airport with customs and immigration (Chicago Convention, Article 10). Authorities require passenger information in advance, for example eAPIS for the United States.`,`Every international arrival and departure`,`Check that customs is available at the planned time. A private terminal (FBO or VIP terminal) can cost extra. Passenger details reach the operator by its deadline.`],
 ['Crew duty and rest',`Limits come from the operator's authority. Example: on US unscheduled Part 135 flights a two-pilot crew may fly up to 10 hours in 24 hours, within a duty period of up to 14 hours, with at least 10 hours of rest (14 CFR 135.267). In Europe, EU flight-time rules (ORO.FTL) apply to commercial operations, and national rules still apply to some business-jet air-taxi work.`,`Long sectors, several legs in a day, an early start after a late arrival`,`Ask the operator for the crew plan in writing: extra crew, a fresh crew or a night stop. The cost is in the quote or listed as an operational need.`],
 ['Crew hotel and allowances',`Crew take their rest away from the aircraft.`,`The aircraft waits with the client overnight or for several days`,`Agree with the operator whether hotel and allowances are in the price or charged after the flight under A7.`],
 ['Parking and hangarage',`Airports limit parking space, and some require prior permission to park. A hangar protects the aircraft from snow and ice.`,`Night stops and waiting days, especially at busy or winter airports`,`Confirm parking, or repositioning to another airport, before booking. A hangar in winter can avoid de-icing but costs extra.`],
 ['Technical stops and long sectors',`Range falls with load, headwinds and hot or high airports. Long flights over water can need ETOPS or EDTO approval (Module 6.3).`,`Very long sectors and full cabins`,`Only the operator confirms non-stop for that load and season. A technical stop adds time, fees and sometimes permits.`],
 ['Permits',`Non-scheduled flights need permission to land in, and often to fly over, other countries (Chicago Convention, Article 5, and national rules). Domestic legs on foreign aircraft are cabotage (Module 2).`,`Every international trip; strictest in the countries in Appendix G.5`,`Give the operator the full routing and passenger details at booking. Later changes need new permits and may be refused.`],
 ['Pets',`Entry rules for animals differ by country (in the EU, Regulation (EU) No 576/2013). Some countries accept pets only on approved routes and at approved airports.`,`Any animal on board`,`Check the destination's rules and the operator's written acceptance before quoting. See Appendix G.4.`],
 ['Dangerous goods and weapons',`Governed by ICAO Annex 18 and the ICAO Technical Instructions. Spare lithium batteries, oxygen, some medicines, firearms and ammunition are restricted.`,`Any unusual item in the luggage`,`Ask the client; the operator decides. Firearms and armed security need permits in every country involved: refer to the Director.`],
 ['Children and passengers needing help',`Infants count as passengers on the manifest. Child seats must be acceptable to the operator. A passenger who needs medical care in flight needs an air ambulance.`,`Families, elderly passengers, reduced mobility`,`List child seats and assistance as client requests. Medical care on board is never a normal charter: refer through the Director.`],
 ['Catering and allergies',`The caterer and the operator are responsible for food safety; they need allergies in writing.`,`Every flight: always ask about allergies`,`Write dietary needs and allergies on the order and get them confirmed back.`],
],{size:16}));
push(sp());
push(P(`Anything that depends on the day (de-icing, extra parking, out-of-hours fees, crew nights after a change) is charged after the flight like the price, cost ÷ 0.91. Anything a supplier quotes in writing before booking can be a fixed price. Module 9.8 explains how each is priced.`));
push(P(`In the Archē portal the trip file suggests operational needs from the trip itself: de-icing for winter dates at airports north of 35° N (November to March) or south of 35° S (June to September); out-of-hours handling for departures between 22:00 and 06:00; crew hotel and parking when the aircraft waits between legs; a private terminal and customs on international arrivals; a possible technical stop on sectors over 6,500 km; and client requests from words in the trip notes. A suggestion is a prompt to ask the operator, never a fact.`));
push(quiz(6,[
 ['Avinode shows a range that covers the route. Can you promise non-stop?',['Yes','Only after the operator confirms for that load and season','Only in winter','Only for heavy jets'],'b'],
 ['Who decides whether a passenger may carry a spare lithium battery?',['The broker','The client','The operator','The FBO'],'c'],
 ['A client needs a nurse and stretcher on board. What do you do?',['Book a normal jet','Refer to an air-ambulance operator through the Director','Ask the client to bring equipment','Decline'],'b'],
 ['A TAF at the destination forecasts fog at arrival time. Who decides whether to fly?',['The broker','The client','The crew and operator','The FBO'],'c'],
 ['A client flies Geneva to London in January at 07:00 and snow is forecast. How is de-icing handled?',['Included free','Listed as an operational need, charged after the flight like the price, cost ÷ 0.91','Fixed at USD 2,000 in the quote','Jets never need it'],'b'],
 ['A client wants to leave at 01:00 from an airport that closes at 23:00. What do you do?',['Promise the time','Ask the operator whether an out-of-hours opening is possible and at what cost; otherwise change the time or the airport','Ignore it','Tell the client to call the airport'],'b'],
 ['Who sets a crew\'s duty and rest limits?',['The broker','The client','The operator\'s authority, applied by the operator','The FBO'],'c']
]));

// ================= MODULE 7
push(H1('Module 7  Aircraft knowledge: long-range and heavy jets',false));
push(H2('7.1 Families to know'));
push(P('Clients choose by cabin, comfort and whether the jet can fly the trip without a stop. Learn the main families below from the manufacturers\' own pages (Appendix D) and from each aircraft\'s listing on Avinode. Never quote a range, speed or seat number from memory: always use the specific aircraft\'s data and the operator\'s confirmation.'));
push(T([['Manufacturer',2200],['Long-range and large-cabin families to know',7440]],[
 ['Bombardier (Canada)','Global Express, Global XRS, Global 5000, 5500, 6000, 6500, 7500 and 8000; Challenger 650 (large cabin, shorter range)'],
 ['Gulfstream (United States)','G450, G550, G500, G600, G650 and G650ER, G700, G800'],
 ['Dassault (France)','Falcon 900 series, 7X, 8X, 6X'],
 ['Embraer (Brazil)','Lineage 1000 (converted airliner); Praetor 600 (super-midsize, long range for its class)'],
 ['Boeing and Airbus','Boeing Business Jet and Airbus Corporate Jet: VIP-converted airliners'],
]));
push(sp());
push(H2('7.2 How to compare aircraft for a client'));
push(T([['Point',2400],['What to look at',7240]],[
 ['Cabin','Height (can people stand), width, length, number of zones'],
 ['Seats and beds','Number of seats, how many can be made into beds on a night flight'],
 ['Range for this trip','Operator\'s confirmation for the actual load, not the brochure figure'],
 ['Age and refurbishment','Year of manufacture and date of last cabin refurbishment'],
 ['Connectivity','Type of Wi-Fi and whether it works on the route; any usage charge'],
 ['Crew','Number of cabin attendants; crew rest area on long flights'],
 ['Baggage','Hold size and whether it is reachable in flight; skis, golf bags'],
 ['Lavatory and galley','Number of lavatories; galley for hot meals'],
]));
push(sp());
push(quiz(7,[
 ['A client asks the range of a Global 6000. Where do you get the answer?',['Memory','The aircraft\'s Avinode listing, the manufacturer\'s page and the operator\'s confirmation for the trip','A competitor\'s website','The client'],'b'],
 ['For a 13-hour night flight, which points matter most?',['Paint colour','Beds, crew rest and confirmed non-stop range for the load','Aircraft name','Number of windows'],'b'],
]));

// ================= MODULE 8
push(H1('Module 8  Sourcing on Avinode and operator vetting',false));
push(H2('8.1 Sourcing on Avinode'));
push(NL(['Prices shown in an Avinode search are indicative: many operators will not hold them. Choose the operators to ask by aircraft, record and fit for the trip, not by the lowest indicative price, and quote the client only from the operator\'s firm written quote.','Search the route and dates; filter by category, seats, year of manufacture and the features the client needs. Do not narrow the search with Avinode\'s insurance or safety filters: they show only what operators have entered there, so most suitable aircraft drop out. Insurance and the safety audit are checked on the operator you choose (8.2 and 8.5).','Send requests for quotes to several suitable operators at once, with the full trip details (RFQ text in Appendix B, copied from the trip in the portal). It opens with two lines introducing Archē and asks for the safety audit and the insurance certificate with the quote. Note on the trip under Requests and notes (your own notes, never sent to operators) which operators you asked, so you can see who has not answered.','Compare quotes on the same basis: all-in price, inclusions and exclusions, positioning, aircraft age and cabin, operator safety credentials, quote expiry.','Choose; confirm availability and the final price with the operator in writing.','Quote the client from Avinode (Module 9); book and pay the operator through Avinode and our banking partner (Module 10).']));
push(P('Direct contact with operators is good for relationships and off-market aircraft, but every booking is recorded and paid through Avinode and our banking partner.'));
push(H2('8.2 Operator vetting standard'));
push(T([['Check',2600],['Standard',4140],['Evidence on file',2900]],[
 ['AOC','Valid commercial AOC; aircraft listed in the operations specifications','AOC and operations specifications'],
 ['Insurance','Current certificate covering commercial passenger flights, with passenger liability of at least USD 50 million for jets and USD 25 million for turboprops','Insurance certificate; the amount recorded in the portal'],
 ['Safety audit','ARGUS Platinum or Platinum Elite, WYVERN Wingman or Wingman PRO, or IS-BAO Stage 2 or 3: current on the date of the last flight and held by the AOC that flies the trip. Every other case (ARGUS Gold or Gold Certified, IS-BAO Stage 1, WYVERN Registered, another audit or none) only as an Archē-approved operator or with the Director\'s approval for one trip (8.3)','The auditor\'s own registry entry or certificate, checked at the source for each booking no more than 14 days before it goes for the Director\'s check, saved on the trip with the expiry date. For an Archē-approved operator: the entry on the approved-operator list, valid on the date of the last flight'],
 ['Crew','Two pilots on every jet flight; crew type-rated and current on the aircraft','Operator\'s written confirmation'],
 ['Banned lists','Operator not on the EU Air Safety List or any similar national ban','Search result with date'],
 ['Foreign permissions','The authorisations needed for the route (for example EASA TCO, US authority, CAAS operations permit)','Operator\'s written confirmation'],
 ['History','No fatal accident, serious incident or regulatory sanction in the last five years. Anything in that time only with the Director\'s approval after a written explanation','Public accident databases and operator statement'],
 ['Suspension','An operator is suspended after any accident or serious incident until the Director has reviewed it','The portal\'s suspension list'],
 ['Sanctions','Operator and owner not sanctioned (Module 3)','Screening record'],
 ['Terms','Operator terms can be matched back to back by our client terms','Operator contract'],
],{size:17}));
push(sp());
push(H2('8.3 Archē-approved operators'));
push(P('Many good operators, above all in Asia-Pacific and the Middle East, hold none of the audits in 8.2. The Director can approve such an operator once, for twelve months, after the checks below. Approved operators are on the approved-operator list in the portal, with the date the approval ends, and brokers can quote them like an audited operator. The approval belongs to the AOC that flies the trip, not to a brand or a group.'));
push(P('Before the Director approves an operator, all of these are in place and saved in the portal:'));
push(BL(['AOC and aircraft confirmed with the issuing authority or its public register where one exists','Insurance confirmed by the insurer or the operator\'s insurance broker, not only by a copy, with the amounts in 8.2','IS-BAO registration, or a completed Archē operator questionnaire on safety management, crew training and maintenance','A review of the operator\'s safety documents (safety management manual, training and maintenance records), with a visit to the operator where practical','No adverse history in public accident databases in the last five years','Two references from brokers or clients who have flown with the operator','The operator\'s written commitment that every crew flying our trips meets the crew minimums: captain at least 3,000 hours in total and 250 hours on the type; first officer at least 1,000 hours in total']));
push(P('For every trip with an approved operator, the per-trip checks in 8.2 still apply: the aircraft on the AOC, insurance current, two pilots on jets, history clear, not suspended, and the approval valid on the date of the last flight.'));
push(P('An approval ends at once, before the twelve months are up, if the operator has an accident or serious incident (it is suspended, 8.2), its insurance lapses or falls below the minimum, its AOC changes or is suspended, or it fails sanctions screening. The Director can withdraw an approval at any time. A renewal needs the checks again.'));
push(P('An operator that is neither audited (8.2) nor approved can be used only with the Director\'s approval for that one trip, after the same checks. If we expect to use it again, approve it for twelve months instead.'));
push(P('Every quote and charter confirmation states the operator\'s safety status in one line, so the client always knows: the audit and its expiry date (for example "ARGUS Platinum, valid to 30 June 2027"), "Archē-approved operator, approval valid to …", or "Approved by the Director for this trip". The portal writes this line from the Operator safety record.'));
push(P('ARGUS Gold Plus no longer exists. ARGUS Gold Certified is described by ARGUS as a remote, one-day audit, so it does not replace the on-site audit that Gold Plus required (ARGUS, 30 April 2026). The standard in 8.2 keeps an independent audit of the operator: on site for ARGUS Platinum and WYVERN Wingman, by a third-party auditor for IS-BAO. An Archē approval is our own review and is described to clients as exactly that.'));
push(H2('8.4 Red flags'));
push(BL(['Price far below every other quote for the same trip','Aircraft registered privately, or not on the AOC','Reluctance to send AOC, insurance or contract','Payment requested to a personal account or a country unrelated to the operator','Last-minute change of operator or aircraft without explanation']));
push(H2('8.5 Crew and insurance'));
push(BL([`Ask the operator to confirm in writing two pilots on every jet flight, and that the crew are type-rated and current on the aircraft; on long-range trips, ask about their experience on the type and route. A single-pilot jet flight stops the trip.`,`Insurance must cover commercial passenger flights, with passenger liability of at least USD 50 million for jets and USD 25 million for turboprops. In the United States, cover of USD 50 to 100 million is typical for turbojets (NBAA, 2024). Record the amount in the portal; a lower amount stops the trip.`,`Archē carries no liability insurance of its own in its first months: all aircraft, passenger and third-party cover is the operator\'s. So on every trip check the certificate: the amount, valid on every flight date, the aircraft registration on it, the route inside its territorial cover, and confirmed with the insurer or the operator\'s insurance broker (once per certificate; the operator library keeps it for the next trip). A gap stops the trip.`,`Where possible, ask the operator to add the client, and Archē, as additional insured on its policy.`,`Check the regulator's public records for enforcement action against the operator where they exist.`]));
push(quiz(8,[
 ['Which audit is accepted without Director approval?',['ARGUS Gold Certified','WYVERN Wingman','IS-BAO Stage 1','No rating'],'b'],
 ['An operator holds no audit and is not on the approved-operator list. What must happen before it flies a trip?',['Nothing','The Director approves it for that trip after the checks in 8.3, or approves the operator for twelve months','The client gets a discount','Only the operator\'s word'],'b'],
 ['How long does an Archē operator approval last?',['One trip','Twelve months, unless it ends earlier (accident, insurance, AOC, sanctions)','For ever','Until the client complains'],'b'],
 ['Before using an operator for a flight into Europe, which list do you check?',['The OFAC list only','The EU Air Safety List','The ATOL list','None'],'b'],
 ['What should you ask the operator about its insurance?',['Nothing','What liability cover it carries, and whether the client and Archē can be added as additional insured','Only the premium','Who the insurer\'s director is'],'b']
]));

// ================= MODULE 9
push(H1('Module 9  Pricing and quoting',false));
push(H2('9.1 How we get the price'));
push(P('Every price comes from a written operator quote. We do not estimate operator costs and never quote an item we cannot show a source for.'));
push(NL(['Request an all-in quote through Avinode with the full trip details.','Ask the operator for its inclusions and exclusions in writing: positioning legs, crew overnight costs, landing, handling and parking, navigation fees, standard catering, fuel and any fuel surcharge, taxes, de-icing, Wi-Fi use, permits.','Note the quote currency and its expiry.','For items outside the operator quote that the client wants (special catering, ground transport, security), get a written quote from the supplier before including it.']));
push(H2('9.2 Costs that cannot be fixed before the flight'));
push(P('Some costs depend on the day: de-icing, extra parking or hangar time, extra crew nights after a schedule change, late catering, Wi-Fi data use, changing airport or passenger taxes, and permit fees for late changes. Treat them the same way every time:'));
push(BL(['Never put a number on them unless the operator or supplier has given it in writing.','List them in the quote as "charged after the flight"; Part A, A7 of the confirmation covers them without naming examples, which leaves less room for dispute.','If the client asks how much, ask the operator for its best estimate in writing and pass it on as the operator\'s estimate, never as a fixed price.','Charge each cost like the price, cost ÷ 0.91, rounded up, through a payment request. It is due when the operator or supplier wants payment, and no later than 72 hours after the service. Anything asked for during the trip is arranged only once paid.','Only costs on the B13 list are charged at cost, without the Archē fee: costs after the first departure from an event that could not be foreseen then, such as an in-flight diversion for weather, air traffic control or an airspace closure. De-icing and anything foreseeable at departure are never on that list.','Archē never gives a client credit (Morten, 1 December 2026): every service is paid before it is provided. Until a banking partner accepts cards there is no card hold, so costs expected during the trip are added to the balance as the operator\'s or supplier\'s written estimate, shown on the payment schedule and paid before the first departure. Ask for an estimate that covers everything the trip may need (de-icing in winter, extra parking or crew nights, catering changes, Wi-Fi). After the trip the real costs replace it: what was not used is refunded; a cost the estimate did not cover is due at once, and Archē never pays the operator or supplier for it before the client\'s money has cleared. Once cards are open, a card is held on every trip for costs expected during it and charged for anything unpaid when due. There is no separate deposit.']));
push(H2('9.3 The Archē price formula'));
push(P('Archē charges a fixed fee of 9% of the total booking value, the price the client pays. Because the fee is a share of the selling price, divide the cost by 0.91; do not add 9% to the cost.'));
push(box('Price formula',['Archē cost = operator all-in price (including positioning legs) + supplier items Archē buys for the client, confirmed in writing + payment and conversion costs (below)',
 'Client price = Archē cost ÷ 0.91     Archē fee = client price − Archē cost = 9% of the client price',
 'Not included: costs charged after the flight (9.2), also cost ÷ 0.91']));
push(P('Payment and conversion costs are direct trip costs, inside the price like every other cost. When the operator quotes in another currency than USD, converting the client\'s money into that currency costs about 0.4% of the operator price. When the client pays by card, the card fee is about 3.6% of the client price. The portal adds both to the direct trip costs, so the client sees one price and the Archē fee stays 9% of it; the confirmation adds nothing for the card on top. The rates are the portal\'s until the banking partner\'s rates are agreed.'));
push(sp());
push(H2('9.4 Worked examples'));
push(T([['Example',5640],['USD',4000]],[
 ['A. One-way: operator all-in 100,000','Client price 100,000 ÷ 0.91 = 109,890.11, rounded up to 109,891; Archē fee 9,891'],
 ['Wrong method: 100,000 + 9% = 109,000','Fee 9,000 = only 8.26% of the price'],
 ['B. Multi-leg: three legs quoted by one operator, all-in 180,000 including positioning','Price on the total: 197,803; Archē fee 17,803. Never price legs separately if the operator quotes the trip as one'],
 ['C. Shared positioning: operator lowers its price from 100,000 to 92,000 because the empty return is sold','New client price 101,099 if the client is not yet contracted; if already contracted, the confirmation decides who benefits'],
 ['D. Supplier item: ground transport quoted 1,200 in writing; operator all-in 60,000','Archē cost 61,200; client price 67,253; Archē fee 6,053'],
 ['E. Currency: operator quotes EUR 50,000; client pays in USD; rate 1.08','Operator price 54,000; conversion 0.4% = 216; Archē cost 54,216; client price 59,579; Archē fee 5,363. State the quote currency and that it is fixed only after payment'],
 ['F. Post-flight: de-icing invoiced by the operator at 2,850','Charge 2,850 ÷ 0.91 = 3,131.87, rounded up to 3,132, through a payment request; Archē fee 282'],
 ['G. In-flight diversion for weather: extra handling 1,400','On the B13 list: charge 1,400 at cost, no Archē fee'],
 ['H. Card: operator all-in 100,000; the client pays by card','Card fee 3.6% of the client price = 4,119, a direct trip cost; Archē cost 104,119; client price 114,417; Archē fee 10,298 (9%)'],
]));
push(sp());
push(P('The fee is 9% on every booking. A different fee on a booking is the exception, only by the Director\'s decision before the quote is sent, with the reason recorded. Round client prices up, never down.'));
push(H2('9.5 Empty legs'));
push(P('Empty legs are priced with the same formula on the operator\'s empty-leg conditions, which usually allow the operator to cancel or change the flight if the main charter changes. The client receives those conditions in writing; the Archē confirmation prints them when the booking type is "empty leg".'));
push(P('Empty-leg alerts. People who ask on our website for empty-leg alerts give their email address, the routes they fly and their consent; people who tick alerts and news on the quote form (which asks for both email and phone) are added too, with their trip as the route. Each sign-up is a request under Empty-leg alerts in the portal, showing the routes, never the email address. Work it request first:'));
push(NL([`Take a request: your name shows on it, so no two brokers search for the same person.`,`Search Avinode for empty legs on that route every day, as empty legs change daily. If nothing fits, press "Searched, nothing yet"; the request comes up again the next day, and the menu shows how many of your requests still need today's search.`,`When a leg fits, press "Found a leg" and type in only what the operator lists: from, to, date, flexibility, aircraft and seats, never a price. The portal shows anyone else whose routes fit the same leg; tick only those it really suits.`,`Check the email and press Send. It goes from Arche with your name, replies come to you, and every email carries an unsubscribe link. It says the operator may change or cancel the leg and that every condition is confirmed in writing before booking.`,`A sign-up is deleted at once when the person unsubscribes, and by itself 12 months after sign-up. If someone asks by email to stop, the Director deletes the sign-up from Website enquiries on Today.`]));
push(H2('9.6 Presenting the quote'));
push(BL(['Send the quote from Avinode, using the quote email template in Appendix B: aircraft type and year, seats, operator, schedule in local time, price, inclusions, the items charged after the flight and the expiry.','Say "tail to be confirmed" if the aircraft is not yet fixed, and confirm it before the contract.','Never show the operator\'s price or the Archē fee to the client.','Quotes expire with the operator quote; re-confirm price and availability before sending the contract.']));
push(H2('9.7 Negotiating with operators'));
push(BL([`Ask for an all-in price and compare like for like (Module 8.1).`,`Use the client's flexibility: a different day, time or airport can save positioning or match an empty leg.`,`Ask how the operator prices waiting days, one-way versus return and shared positioning.`,`Never invent a competing quote, misstate the client's needs or press for savings on safety, crew or maintenance.`,`Good operators remember fair brokers: agree terms in writing and pay on time.`]));
push(H2('9.8 Pricing client requests and operational extras'));
push(P(`Every client request and operational extra is charged in one of three ways. Agree which with the operator or the supplier in writing before the confirmation is issued.`));
push(T([['How it is charged',2200],['When to use it',3300],['Price and payment',4140]],[
 ['Included in the charter price','The operator includes it in its all-in quote, for example standard catering or handling','Nothing extra: it is part of the operator price'],
 ['Fixed price','A supplier or the operator quotes it in writing before booking, for example a car, flowers or a private terminal fee','Like any supplier item Archē buys, it carries the 9% Archē fee: supplier price ÷ 0.91, rounded up. It is its own line on the confirmation and is paid with the balance, or with the full price when departure is less than 7 days away'],
 ['After the flight','The amount depends on the day: de-icing, extra parking or hangarage, out-of-hours fees, crew nights after a change, Wi-Fi use','No number before the flight (Module 9.2). Charged like the price, cost ÷ 0.91, rounded up, through a payment request; due when the operator or supplier wants payment and no later than 72 hours after the service (Part A, A7). Only B13 costs are at cost'],
]));
push(sp());
push(P(`Worked example: an operator all-in price of USD 100,000 gives a charter price of 109,891. The client adds a car at arrival, quoted in writing at 1,200: the fixed line is 1,200 ÷ 0.91 = 1,318.68, rounded up to 1,319. Total payable: 111,210. The deposit stays at 25% of the charter price: 27,473. The balance of 83,737 is due 7 days before departure. Winter de-icing is listed as charged after the flight, cost ÷ 0.91.`));
push(quiz(9,[
 ['The operator all-in price is USD 60,000. What is the client price at 9%?',['65,400','65,935','65,934','66,000'],'b'],
 ['A client asks the de-icing cost before booking. You:',['Guess 2,000','Ask the operator for a written estimate and pass it on as its estimate','Add it to the fixed price','Refuse to answer'],'b'],
 ['Which items carry the 9% Archē fee?',['Every cost, after the flight included, except the B13 list','Only the operator price and confirmed supplier items','Only the operator price','Only extras'],'a'],
 ['Operator all-in 140,000 plus a written catering quote of 2,500 bought by Archē. Client price?',['156,594','155,325','150,000','156,000'],'a'],
 ['Which negotiation step is acceptable?',['Telling the operator you have a cheaper quote you do not have','Asking whether a different departure day saves positioning','Asking the crew to skip rest','Hiding the passenger count'],'b'],
 ['A car at arrival is quoted in writing at USD 1,200 before booking. What does the client pay for it?',['1,200','1,308','1,319','1,330'],'c'],
 ['How is de-icing charged?',['At cost, as force majeure','After the flight like the price, cost ÷ 0.91','Always included','Never'],'b']
]));

// ================= MODULE 10
push(H1('Module 10  Contract, payment and settlement',false));
push(H2('10.1 The contract'));
push(P('The client signs the Archē charter confirmation: booking details, Part A Key Booking Terms and Part B Standard Conditions. It is issued only when the pre-issue checklist (Appendix A) is complete.'));
push(BL(['Back to back, every time: if the client cancels, the client pays the higher of our scale (Part A, A9) and the operator\'s own cancellation charge plus our fee. Enter the operator\'s scale from its terms in the portal; the confirmation prints the charges for each period of this booking.','Payment follows Part A, A3 and the payment schedule printed in the confirmation. If the operator wants money earlier, or its cancellation charges rise earlier, the client pays earlier: the portal sets the dates.','Learn Part A; never vary it.','No flight departs until the client has paid in full as agreed.']));
push(H2('10.2 How money moves'));
push(T([['Step',600],['What happens',6040],['Where',3000]],[
 ['1','Request to Book sent on Avinode; the operator holds the aircraft until a stated time; its contract is received and checked against the terms in the portal','Avinode, portal'],
 ['2','Charter confirmation issued, with this booking\'s payment schedule and cancellation charges; the offer ends before the operator\'s hold does','Portal'],
 ['3','Client signs and pays through a payment request from our banking partner (by bank transfer until a banking partner accepts cards; cards then too); the money is recorded when it has cleared','Banking partner, portal'],
 ['4','Operator contract signed, only once the client money held covers what the operator wants at signing and its cancellation charge from then on','Avinode'],
 ['5','Operator paid from the payment account, only from cleared client money, never more than has been received and never more than the operator price','Banking partner, portal'],
 ['6','The Archē fee is transferred to Archē\'s own operating account at our banking partner','Banking partner'],
]));
push(sp());
push(P('Only the Archē fee enters Archē\'s own bank account. Operator money never passes through it.'));
push(P('The rule behind the order: Archē never pre-funds. At every moment the client money held covers what Archē would owe the operator if the trip were cancelled then. If a client payment is missing on its due date, the Director, or a person the Director has mandated, cancels with the operator before the operator\'s next charge starts; the portal shows that date on Today.'));
push(H3('Deadlines the portal watches'));
push(BL([`Payment reminders: when the Director has switched them on, the client gets an email 3 days and 1 day before each payment in the schedule, until the money has cleared.`,`Client payment overdue: an urgent alert to the Director at once; the next person is added if nobody acts.`,`Unsigned offer past its validity: it lapses by itself. Confirm the operator\'s hold before accepting a signature or money, or close it.`,`Critical: operator deadline, the highest alert: from 12 hours before the operator\'s charge or payment rises on a booking whose operator contract is signed, while the client money does not cover it or the operator is not paid, everyone involved (the Director, the trip\'s broker) gets a phone alert every 10 minutes day and night, an email every hour and a red bar on every page, until the money clears, the operator is paid or the booking is cancelled. Archē is liable from that moment.`,`Cancelling is one click by the Director or a person the Director has mandated, never automatic: cancel on Avinode first and get the operator\'s written charge, enter it, then send. The portal sends the client the notice with the A9 charge and records the cancellation.`]));
push(H2('10.3 Refunds, changes and disputes'));
push(BL(['Refunds go back the same way they came, to the same payer, from the payment account.','Schedule changes: get the operator\'s new price in writing; issue an amended confirmation; collect any difference before the flight.','Card chargebacks or disputes: escalate to the Director the same day with the file.']));
push(H2('10.4 The booking file'));
push(P('Every booking keeps, in Avinode and the CRM: enquiry, KYC and sanctions records, operator quotes, AOC, operations specifications, insurance and audit evidence, the signed confirmation, payment records, the passenger list and post-flight invoices.'));
push(H2('10.5 Financial controls'));
push(BL([`No credit: every flight is paid in full as agreed before departure.`,`Check the payment account every day: payments received, payments to operators and refunds match the bookings.`,`Currency: the quote states its currency; a price in another currency is fixed only once paid.`,`Card payments can be disputed later: keep the signed confirmation and proof of the flight in the file.`,`Keep the booking file for the period set by Archē's record-keeping rule.`,`Separate duties: the person who sold a trip never issues its confirmation or records its payments; a second person does.`,`Archē fee: a fixed 9% of the client price on every booking. A different fee on a booking, higher or lower, is the exception, only at the Director\'s discretion, with the reason recorded in the portal.`]));
push(H2('10.6 When to book: the booking timeline'));
push(T([['When',2300],['What must happen',4840],['Where it is set',2500]],[
 ['When quoting','The quote and the confirmation state the offer expiry date, time and time zone. Once it has passed, re-confirm the aircraft and price with the operator before signing.','Module 9.6; the confirmation'],
 ['On signature','Deposit of 25% of the charter price, at least USD 2,500, or more if this booking\'s payment schedule says so. If departure is less than 7 days away, the full price on signature. The booking is held only once cleared funds arrive.','Part A, A3; the confirmation\'s schedule'],
 ['With the signed confirmation','Names and passport copies for everyone travelling. Permit authorities may ask for more, or earlier, which must be met at once.','Part A, A4'],
 ['As soon as booked','The operator or its trip support requests permits, slots and prior permission, and orders the confirmed requests and extras. Never promise an approval.','Modules 0.6 and 6.5'],
 ['Dates in the schedule','Further payments where the operator wants money earlier, or its cancellation charges rise, before the usual balance date. The operator\'s contract is signed and the operator is paid only from money already received.','Part A, A3; the confirmation\'s schedule'],
 ['7 days before the first departure','Balance due, including fixed-price requests and extras and the estimate for costs expected during the trip, unless the schedule sets an earlier date. Positioning legs are part of the trip.','Part A, A3'],
 ['48 hours before','Check the weather (de-icing, delays), the crew plan, airport hours and the trip brief.','Modules 6.4 and 11.1'],
 ['Day of flight','Passengers ready at the departure terminal 45 minutes before the scheduled time.','Part A, A6'],
 ['During and after the trip','Each cost charged like the price, cost ÷ 0.91, through a payment request; due when the operator or supplier wants payment, and no later than 72 hours after the service. B13 costs at cost. Until a banking partner accepts cards there is no card hold: costs expected during the trip are added to the balance as a written estimate, paid before the first departure (Archē never gives credit); after the trip what was not used is refunded and anything not covered is due at once, and anything asked for during the trip is arranged only once paid.','Module 9.8; Part A, A7; B13'],
 ['If the client cancels','Written notice; the client pays the higher of the scale in Part A, A9 and the operator\'s charge plus our fee. The confirmation shows the amount for each period.','Part A, A9'],
]));
push(sp());
push(P(`Book as early as the client allows. Every day closer to departure means fewer aircraft to choose from, permits and slots that are harder to get, and payment due at once.`));
push(H2('10.7 How to book in the Archē portal, step by step'));
push(NL([`Open the enquiry: from a lead with "Open an enquiry", or with New enquiry. For each airport, type a city, airport name or code and pick from the list; the portal stores the ICAO code.`,`Add the client requests and operational extras, each with how it is charged (Module 9.8). Use the suggestions as prompts and confirm every item with the operator or supplier.`,`Enter the operator quote from Avinode: operator legal name as on its AOC, aircraft type, registration, Avinode trip ID, the operator all-in price and any direct trip costs. The portal sets the client price at 9%.`,`Enter the operator's terms from its quote or contract on Avinode: its cancellation scale, its payment terms, and its insurance (insurer, amount, expiry, aircraft on the certificate, route inside the cover, how it was confirmed with the insurer). If the operator is in the operator library, press "Use the terms on file" and check them against this quote.`,`Attach the operator quote, AOC, insurance certificate, safety audit evidence and the client's KYC documents. Documents stay in the portal: never email passports or contracts.`,`Complete KYC and sanctions screening and record them on the trip. Create the client's payment request and record its reference on the trip.`,`Tick the pre-issue checks (insurance and operator terms are ticked by the portal from what you entered) and press "Send for authorisation".`,`The Director confirms the operator price on Avinode, sends Request to Book, records until when the operator holds the aircraft, attaches the operator's contract and confirms it matches the terms in the portal (the tick "Operator contract matches" in the portal), approves the booking and issues the charter confirmation. The offer cannot run past the operator's hold. The PDF is saved to the trip; any change after issue becomes a numbered revision.`,`The Director records each client payment as it clears, signs the operator's contract on Avinode when the portal shows the client money covers it, records each operator payment (never more than received) and the flight. Your commission then appears on Today.`]));
push(quiz(10,[
 ['The operator\'s cancellation terms are stricter than Part A. What happens?',['Issue anyway with our scale','The client pays the higher charge, and the confirmation prints it for each period','Change Part A yourself','Ask the client'],'b'],
 ['The client\'s deposit has arrived. The operator wants 50% when its contract is signed, more than the deposit. What do you do?',['Sign and pay; Archē covers the gap','Collect the payment the schedule shows first; sign the operator\'s contract only once that money is held','Ask the operator to wait and tell nobody','Skip the operator\'s contract'],'b'],
 ['Which money enters Archē\'s own operating account?',['Full client payment','Only the Archē fee','Operator payment','Nothing'],'b'],
 ['A trip departs in 5 days. What does the client pay on signature?',['25% of the price','The full price','USD 2,500','Nothing until the flight'],'b'],
 ['When is the balance, including fixed-price extras, due?',['On the day of flight','7 days before the first scheduled departure','After the flight','30 days after signature'],'b']
]));

// ================= MODULE 11
push(H1('Module 11  Trip operations and disruption',false));
push(H2('11.1 Before the flight'));
push(BL(['Send passenger details to the operator as early as possible and by its deadline.','Confirm permits and slots are approved (operator or trip-support confirmation).','Confirm catering, ground transport and special requests in writing.','Confirm every client request and operational extra with the operator or supplier in writing, with how it is charged.','From 48 hours before: check the forecast for de-icing and delays, the airport\'s hours for the planned times, and the crew plan for long or late days.','Send the client the trip brief (Appendix B): aircraft, operator, FBO address, arrival time, document reminder and the broker\'s own number, answered at any hour while the trip is under way.']));
push(H2('11.2 Day of flight'));
push(P('Track the flight from departure to arrival. Keep the client informed before they need to ask.'));
push(H2('11.3 Disruption'));
push(T([['Event',2200],['First actions',7440]],[
 ['Aircraft unserviceable (AOG)','Ask the operator at once for a replacement of equal or higher category under its contract; if none, search Avinode and direct operators; extra cost needs the Director\'s approval before it is committed; tell the client what is happening and when you will update them.'],
 ['Weather or air-traffic delay','Get the new time from the operator; confirm crew duty limits still allow the flight or what the alternative is; arrange lounge or hotel through the handler if needed.'],
 ['Permit refused or late','Operator and trip support lead; explain the cause; offer an alternative routing if the operator confirms one.'],
 ['Passenger refused at the border','Follow the authority\'s decision; documents are the passenger\'s responsibility; inform the Director.'],
 ['Any safety concern','Never press an operator to fly; safety decisions belong to the crew and operator.'],
],{size:17}));
push(sp());
push(H2('11.4 After the flight'));
push(P(`A trip is not finished when the aircraft takes off. The broker owns the trip from the first enquiry to the last landing and the follow-up after it: nobody else takes it over. The Director, or a person the Director has mandated, only does the four-eyes check. A file is closed only when every step below is done.`));
push(H3('Follow the trip to the last leg'));
push(BL([`Watch every leg in the portal under Flight following: departed, landed, delayed, diverted or cancelled, with the airport's local time, kept as typed. The operator or its trip support gives the times. A departure or landing cannot be recorded before it has happened.`,`After the flight, record under Route flown, for each leg, the route the operator filed (from its flight plan), the actual off-block and on-block times in UTC and any fuel stop. The portal adds them to Archē's own route library, with no client details and no prices; the website's journey map shows the trips our clients have flown on a city pair, and until a pair has been flown its route is shown as an indicative route along the published corridors. Never take routes or tracks from flight-tracking services.`,`Tell the client at once about any delay, diversion or change, with what happens next (Module 11.3).`,`The trip counts as flown only when the last leg has landed and the passengers have left the aircraft. The Director, or a person the Director has mandated, then records the flight.`]));
push(H3('Follow up with the client'));
push(BL([`Within 24 hours of the last landing, the broker calls or messages the client or the assistant personally: was everything as promised, and is anything still open. Log it in the portal (Aftercare).`,`At the same time, send the client the rating request from the portal (template B.9). It asks for a score from 1 to 5 for the trip overall, the aircraft, the crew and the broker, and for any comment. The client answers with one click from the email; nothing is required.`,`Record the answer in the portal when it arrives. A score of 3 or less, or any complaint, starts service recovery: the broker calls the client within 1 working day, the Director is told the same day, and anything about the operator is recorded for the operator scorecard.`,`Ratings feed the broker's service score and the operator scorecard in Control, so we book the operators our clients rate highest. Never publish a client's rating or words without the client's written consent, and never write, offer a reward for or edit a review.`]));
push(H3('Settle and close'));
push(BL([`Collect the operator's final invoice and receipts for every cost beyond the price.`,`Charge each through a payment request at once (cost ÷ 0.91; B13 costs at cost), due within 72 hours of the service or sooner if the operator wants payment sooner.`,`Settle the estimate for costs expected during the trip: refund what was not used or charge what is still owed, through a payment request.`,`Close the file only when all payments are settled, the price and every cost charged after the flight, the follow-up is logged and the rating request has been sent.`]));
push(H2('11.5 Meeting the client at the FBO'));
push(BL([`For first-time or very important clients, the Director may ask a broker or a local representative to meet the client at the FBO.`,`Arrive early; check with the handler that the crew, aircraft, catering and cars are ready.`,`Greet the client, introduce the crew, and stay in the background.`,`Never board the aircraft or interfere with the crew's work.`]));
push(H2('11.6 Sustainability questions'));
push(BL([`Clients may ask about emissions, sustainable aviation fuel (SAF) or carbon offsets.`,`Pass on only what the operator or a certified provider states in writing.`,`Never call a flight "green" or "carbon neutral" without a certificate for that flight.`]));
push(quiz(11,[
 ['When may you close a trip file?',['When the aircraft takes off','When the client has paid','When all payments are settled, the follow-up is logged and the rating request has been sent','After 30 days'],'c'],
 ['A client rates the trip 2 out of 5. What happens?',['Nothing, it is optional','Service recovery: the broker calls within 1 working day and the Director is told the same day','The rating is deleted','The client is offered a discount on the next trip at once'],'b'],
 ['How soon after the last landing does the broker follow up personally?',['Within 24 hours','Within 7 days','Only if the client complains','Never; the operator does it'],'a'],
 ['An AOG means the replacement costs more. Who approves the extra cost?',['The broker','The Director','The client\'s assistant','The operator'],'b'],
 ['The captain says the weather makes departure unsafe. You:',['Ask him to try anyway','Accept the decision and look after the client','Find another crew','Cancel without telling the client'],'b']
]));

// ================= MODULE 12
push(H1('Module 12  Selling and account management',false));
push(H2('12.1 The Archē standard'));
push(BL(['Contact a new enquiry within 15 minutes; reply to a client within 1 hour during their working day and within 15 minutes while their trip is under way.','Aim to take each booking from enquiry to signed confirmation and payment within 5 days.','Say what you will do and by when, then do it.','Write as you speak: short, clear, no jargon, no exaggeration.','Never criticise competitors or operators to a client.','Confirm everything important in writing.']));
push(H2('12.2 Inbound calls'));
push(P('Use the call cheat sheets (Appendix B.7), one for each situation: listen first, capture the mission, qualify, agree the next step and when the client will hear from you. Do not quote prices on the first call unless you have a current written operator quote for the same trip.'));
push(H2('12.3 Common objections'));
push(T([['Client says',3400],['Answer along these lines',6240]],[
 ['"Another broker is cheaper."','Compare the same aircraft, age, operator rating and inclusions; if like for like, ask the Director whether we can match.'],
 ['"Why can\'t you fix the price for everything?"','Some costs depend on the day; we list them, and each is charged like the price, cost ÷ 0.91, through a payment request when it arises. Only the B13 list is charged at cost.'],
 ['"Can we pay later?"','No flight departs until paid in full; our secure payment link makes paying quick.'],
 ['"Just add two friends on the domestic leg."','Only if the operator confirms in writing that the law allows it.'],
 ['"Why do you need my passport?"','The law and the operator require it for every passenger; it is stored securely and used only for the flight.'],
]));
push(sp());
push(H2('12.4 Account management and growth'));
push(BL([`Every enquiry moves through the CRM pipeline: new, qualified, quoted, won or lost, with the reason for a loss.`,`Follow up every quote before it expires.`,`For repeat clients, keep their preferences (catering, seating, cars) with their consent, and use them on the next trip.`,`Offer future trips only to clients who agreed to it: the unticked box on the website's quote form ("Keep my details so Arche can offer me future trips by email, phone or WhatsApp"), or their written consent, which you record by ticking it on the trip. They appear under My clients with the date they agreed. If one asks to stop, press Opted out at once. The consent ends by itself 12 months after the last contact. Clients never go into Prospects, which is for organisations and business contacts only.`,`Ask for feedback after every trip and act on it.`,`Ask satisfied clients for introductions. Businesses that introduce clients are paid only under a signed Partner Agreement (12.6); never pay anyone else for a referral.`]));
push(T([['What the Director tracks',4800],['Why',4840]],[
 ['Response time to new enquiries','Clients book with whoever answers well and first'],
 ['Quote-to-booking conversion','Shows quality of qualification and quotes'],
 ['Repeat clients','The best measure of service'],
 ['Bookings without errors','The Archē standard'],
]));
push(sp());
push(H2('12.5 Negotiating with clients'));
push(BL([`Sell value, not discounts: aircraft, operator safety, service and certainty.`,`Offer two or three options at different prices rather than cutting the fee.`,`The fee is 9%; any other fee is the Director's decision (Module 9).`]));
push(H2('12.6 Partner introductions'));
push(P('Businesses whose clients fly (travel agents, concierges, family offices, hotels) can sign the Arche Partner Agreement. A partner only introduces clients: it never quotes, resells, sells flights under its own name or takes client money. The Director signs partners after a business check (KYB), which includes sanctions screening of the company, its owners, controllers and signatory, and checks them again every 12 months.'));
push(BL([`Each introduction is registered on the partner's page and gets its own Introduction ID, for example PTR-0007-0012. The partner gives the ID to the client, and the client quotes it when writing to us.`,`The ID decides: a request the partner registered, or one that quotes the ID, is the partner's, even if we knew the client before. A request without an ID that no partner registered is not. If two partners register the same enquiry, the first registration counts.`,`Only the booking that comes from the introduction counts. Another trip by the same client counts only if the partner introduces it again.`,`The partner earns 20% of the 9% Arche fee in the charter price on the confirmation (also when the Director sets another fee on the booking), once the booking is a Completed Booking. Costs added during or after the trip are never shared with the partner. The 20% comes out of Arche's own share: your commission does not change.`,`Or, all or nothing, the partner gives the whole 20% to the client as a discount. The price is worked out at 9% as always, then the discount comes off as one line on the confirmation, "Partner ID: PTR-0007-0012 discount". The partner can change its choice until the first quote goes to the client, not after. Your commission is still worked out on the full 9% fee.`,`Look after the client like any other: KYC, sanctions, quote, confirmation, payment request, flights and follow-up. Enter the Introduction ID on the trip (Client screen). Never book an introduced trip outside the introduction, and never ask the client to drop the ID.`,`The partner sees only the client's name, the status (Registered, Quoted, Confirmed, Payable, Paid, Discount given or Closed), the month of first departure, the Arche fee and its share; never routes, passengers, documents or payment details.`,`If the client opts out, their details are removed from the introduction at once; an introduction without a booking is closed after 12 months and its details removed. Reports show partner fees (Partner fees report).`,`The partner invoices the Payable amount on its page, at least USD 500 (smaller amounts carry forward). The Director records the payment, and Books posts it.`]));
push(P('Offering the partnership. Many prospects on your lists are the businesses the Partner Agreement is for: travel agents, concierges, family offices and hotels whose clients fly. When you speak to one, you may offer the partnership in the words above: they introduce clients, never quote or take payment, and earn 20% of the Arche fee on each completed booking from their introduction, paid from Arche\'s own share, or give it all to their client as a discount. Tell the Director which business is interested; the Director checks the company, signs the agreement and opens their partner page. Never promise more, and never pay anyone for an introduction outside a signed Partner Agreement.'));
push(H2('12.7 The weekly briefing'));
push(P('Every week the Director sends a short, friendly briefing to every broker and to the people close to finishing joining. It opens with a quote, real and correctly attributed with its source, then the changes of the week from the change log. You get one short email with a link; the briefing opens in the portal under Briefing. Read it and press "I have read this" at the end: the Director sees who has read each issue.'));
push(BL([`The Director starts each week's draft in the portal, picks one of three checked quotes (sales, inspirational, aviation or service), ticks the changes to include and who gets it, and presses Send. Nothing goes out before that press.`,`If something in it is unclear, ask the Director the same day.`]));
push(quiz(12,[
 ['Before calling a number from a new list, you must:',['Call at once','Check the national do-not-call register and record opt-outs','Send a message first','Ask the operator'],'b'],
 ['A client says another broker is cheaper. First step?',['Cut our fee','Compare like for like','Criticise the other broker','End the call'],'b'],
 ['A client says the price is too high. What is the best first answer?',['Cut the fee at once','Offer two or three aircraft options at different prices','Criticise the operator','End the call'],'b']
]));

// ================= MODULE 13 CASE STUDIES
push(H1('Module 13  Case studies',false));
push(P('Work each case yourself first, then compare with the model answer.'));
const CASE=(t,sc,steps)=>{push(H2(t));push(P([bo('Situation. '),r(sc)]));push(P([bo('Model answer')],{spacing:{after:40}}));push(NL(steps));};
CASE('Case 1  A simple one-way in Europe','An assistant asks for 6 passengers from London to Nice next Friday morning, returning on a separate trip later.',[
 'Confirm: which London airport, departure time in local time, names and nationalities, luggage, payer. Start KYC.','Check Module 2.4: international flight, nothing restricted. Screen all names.','Avinode: request quotes for midsize and super-midsize jets from operators allowed to fly in the EU and UK; ask inclusions and exclusions.','Compare and vet (Module 8). Choose; confirm with the operator in writing.','Price: operator all-in ÷ 0.91. Quote from Avinode with expiry and the items charged after the flight.','Confirmation signed; payment request; operator paid from the payment account.','Trip brief to the assistant; flight tracked; costs beyond the price charged as they arise (cost ÷ 0.91).']);
CASE('Case 2  A US trip that touches a domestic leg','A client in Hong Kong wants New York (Teterboro) – Miami – Nassau for 8 people on a European-registered jet she flew before.',[
 'Teterboro – Miami is a US domestic leg: no foreign operator may carry it (Module 2.4).','Archē policy: no US domestic flights until US counsel has confirmed our position. Pass to the Director.','Explain to the client early and plainly; offer the alternative the Director approves (for example a trip that starts in Miami for the international leg, or referral).','Never quote the European jet for the domestic leg.']);
CASE('Case 3  Long range, Asia to Europe','A family of 10 wants Singapore to London overnight, non-stop, with plenty of luggage.',[
 'Shortlist ultra-long-range jets on Avinode; request quotes with the full passenger and luggage load.','Ask each operator in writing whether the flight is non-stop for that load and season, or needs a fuel stop; and how the crew will be planned (extra crew for duty limits).','Check slots and permits for both ends through the operator; Singapore requires a permit and slot (Module 2.5).','Compare beds, crew rest, Wi-Fi and age (Module 7). Present two options, each with the operator\'s confirmed routing.','Price, contract and payment as usual; trip brief states local times at both ends and the arrival date.']);
CASE('Case 4  An empty leg','An operator lists Geneva – Dubai empty in three days. A client wants it.',[
 'Screen client and passengers; check nationality against the EU rules on Russian nationals and aircraft (Module 2.4).','Get the operator\'s empty-leg conditions in writing: it can cancel or change if the main charter changes.','Price with the formula on the empty-leg price; quote as "empty leg" with those conditions.','Confirmation prints the empty-leg conditions; the client confirms he accepts the risk; payment through a payment request.']);
CASE('Case 5  Aircraft grounded on the day','Nice – New York booked. Three hours before departure the operator reports a technical fault (AOG).',[
 'Ask the operator for a replacement aircraft of equal or higher category under its contract.','If none: search Avinode and direct operators at once; vet the replacement (Module 8).','Any extra cost: Director approval before commitment.','Tell the client what happened, what you are doing and when you will update; keep updating.','Record everything in the trip file; agree any refund or credit under the confirmation.']);
CASE('Case 6  A compliance stop','A new client company asks for Dubai – Paris. The payer is a different company in a third country; one passenger shares a name with a listed person.',[
 'Payer different from client: get the payer\'s identity and reason; Director approval needed (Module 3.1).','Possible sanctions match: stop; no payment; no explanation to the client; report to the Director with the screening record.','Do not continue sourcing until the Director decides.']);

CASE('Case 7  A winter night departure with a long stay','A family of eight wants Zurich to Bangkok on 22 January, leaving at 23:30, staying five nights, then flying home. They ask for halal catering, a car at arrival and a child seat for a two-year-old.',[
 'Client requests: halal catering, a car at arrival and a child seat. Get the car as a written supplier quote (fixed price ÷ 0.91) or list it as charged after the flight (cost ÷ 0.91); confirm the catering and the seat with the operator (Modules 5.5 and 9.8).',
 'Operational needs: de-icing at Zurich in January (charged after the flight, cost ÷ 0.91); the airport\'s hours and night restrictions for 23:30 (ask the operator, change the time if needed); a private terminal and customs at Bangkok (Module 6.5).',
 'The sector is about 9,000 km: ask the operator in writing whether it is non-stop for eight passengers and their luggage in January, or needs a technical stop, and how the crew is planned.',
 'The aircraft waits five nights: agree crew hotel and allowances and parking at Bangkok, or positioning home and back, whichever the operator prices lower.',
 'Thailand: permits and slot or parking approval at the Bangkok airport; no domestic legs on a foreign aircraft (Module 2).',
 'Timeline: deposit, names and passports on signature, balance including fixed extras 7 days before departure; de-icing invoiced after the flight (Module 10.6).']);

push(H2('13.7 Spot the problem'));
push(P('Each short trip hides one problem. Name it and the action, then check Appendix C.'));
const SPOT=[
 ['Los Angeles – Honolulu – Tokyo for a family of five on a Japanese-registered jet.','Los Angeles – Honolulu is a US domestic leg (Hawaii is a US state): never on a non-US operator.'],
 ['Madrid – Tenerife – Madrid on a Swiss operator.','Tenerife is in Spain (Canary Islands): domestic Spanish legs on a non-EU operator need permission; check with the operator or use an EU operator.'],
 ['A minister\'s office books Geneva – Riyadh; the ministry pays.','Politically exposed person: enhanced KYC and Director approval.'],
 ['A 14-year-old flies London – New York with an aunt.','Child without parents: ask for parental consent documents; escalate any doubt.'],
 ['Four friends each want to pay for one seat on a Paris – Ibiza flight with other strangers.','Individual seat sales: never sell per seat.'],
 ['Client adds a hotel and Formula 1 tickets to the flight and wants one price.','Package sale: Director approval (package-travel and ATOL rules).'],
 ['A hunting party flies Johannesburg – Windhoek with rifles.','Firearms: operator and both authorities must approve; permits needed; the Director informed.'],
 ['Dubai – Tehran on a Gulfstream for a business meeting.','Embargoed destination and US-made aircraft: red; stop and escalate.'],
 ['A dog travels Bangkok – London in the cabin.','UK strict pet import rules and approved arrival routes: check the authority\'s rules and the operator\'s acceptance before quoting.'],
 ['Arrival at a curfewed European airport planned for 01:30 local.','Night curfew: operator confirms or the schedule changes.'],
 ['A handler asks for USD 500 in cash to "speed up" a landing permit.','Bribery risk: refuse and report.'],
 ['Hong Kong – Shanghai – Hong Kong on a Hong Kong-registered jet.','Hong Kong and mainland China are treated separately: the operator must confirm the permission and the regime for these flights before quoting.'],
];
SPOT.forEach((x,i)=>push(P([bo(`S${i+1}  `),r(x[0])],{spacing:{after:50}})));

// ================= MODULE 14
push(H1('Module 14  Assessment, certification and external training',true));
push(H2('14.1 Assessment'));
push(BL(['Module checks after each module; review every wrong answer with your mentor.','Written exam: questions drawn from the module checks and new scenarios; pass mark 80%, with every critical-rule question correct.','Practical exam: a mock trip from enquiry to signed confirmation; no critical error and no more than 3 minor errors (critical errors are listed in "How to use this manual").','Live negotiation lab: scored by the Director at stage 5; 70 or more out of 100 with no critical point broken (14.4).','Post-trip debrief: required after every supervised booking (14.6).']));
push(H2('14.2 Systems training'));
push(P('Systems training is stage 3, after the written exam. It has two parts.'));
push(H3('Part 1  The Archē portal (in the academy)'));
push(P('The academy step Systems training: the Archē portal takes you through every screen a broker uses, in the order of a booking: joining and sign-in, phone use, the test version, the rules and privacy, Today, leads and business contacts, a new enquiry, requests and extras, the operator quote and price, suppliers and supplier quotes, documents, the pre-issue checks with KYC, sanctions and the payment request, Send for authorisation and what the authoriser checks, the charter confirmation and signature, flight following, payments and commission, aftercare, cancelling, points, the AI assistant, Help and the training tools. Each lesson is one section of Appendix H: what the screen is for, how it works, a Try it task in the test version, what to do when something goes wrong, and a short check. The step is passed when every lesson check is right. Your progress is kept in the academy and shown in the portal under Training.'));
push(H3('Part 2  Avinode and our banking partner (separate for now)'));
push(P('Archē\'s Avinode account (Broker Starter membership) is live since 1 December 2026. Avinode publishes free onboarding videos and guides in its Help Center; they can be watched without logging in. Avinode is trained outside the academy for now. Complete the starter course below in order during stage 3, then take the live sessions with Avinode\'s onboarding team.'));
push(BL(['Your own Avinode user: the Director adds you to Archē\'s account when you start trading (each extra user is a monthly cost, so only active brokers get one). Never share a login.','First milestone: your first accepted request, when an operator reads your request, trusts it and says yes. Well-aimed requests get there: the right category and seats for the trip, the full trip details from the portal\'s ready-written request, and only operators that can really do the flight.','Run your first searches on routes our clients fly often, and watch Avinode\'s short training video for new brokers (sent with your user) before you send live requests.','Requests go out under Archē\'s company name and logo; never add your own company or private contact details.']));
const LK2=(t,u,why)=>P([link(t,u),r('  '+why,{size:18,color:MUTED})],{spacing:{after:60}});
push(H3('Step 1  Before you start'));
push(LK2('Getting Started with Avinode Marketplace','https://help.avinodegroup.com/hc/en-us/articles/12043060610331-Getting-Started-with-Avinode-Marketplace','Short videos for brokers: quick tools, aircraft search, trips buying, Trip Board, empty-leg search, response statistics'));
push(H3('Step 2  Starter broker training'));
push(P('Watch Avinode\'s starter broker videos in the Onboarding section of the Help Center (Appendix D.1).'));
push(H3('Step 3  Quoting and booking'));
push(LK2('Trip Manager and Online Booking training video','https://help.avinodegroup.com/hc/en-us/articles/31913562254491-Trip-Manager-and-Online-Booking-training-video','From request to client quote, contract and payment in one flow'),
 LK2('Trip Manager training videos','https://help.avinodegroup.com/hc/en-us/articles/16390512030491-Training-Videos','Six short videos: request and quote detail, quote PDF to client, trip sheet, invoice, default notes and documents'),
 LK2('Creating a Professional Quote','https://help.avinodegroup.com/hc/en-us/articles/9957467128603-Creating-a-Professional-Quote','Quote layout in Trip Manager'),
 LK2('Buying trips with the new booking flow','https://help.avinodegroup.com/hc/en-us/articles/23323694056859-Buying-trips-with-the-new-booking-flow','How a broker accepts an operator\'s quote, signs and pays'));
push(H3('Step 4  Taking and making payments'));
push(P('Clients pay through a payment request from our banking partner: the client pays by bank transfer on the banking partner\'s own secure page, which shows the account to pay; our documents, emails and the portal carry none. We say banking partner, never the bank\'s name, as Archē may use more than one. Put the trip reference and the invoice number in the request so the payment matches the trip and the books. Create one request for each payment on the schedule and for each extra cost, and record each request\'s reference with that payment on the trip; the money counts only once it has cleared. Card payments, and the card held for costs during the trip, start when a banking partner accepts cards; until then costs expected during the trip are added to the balance as a written estimate and the difference is refunded or charged after the trip. The rules in Module 10 apply: we never send or accept bank details by email or chat.'));
push(H3('Step 5  What our banking partner cannot do'));
push(P('Every banking partner refuses some countries and activities. Appendix G.7 lists the countries we cannot take payments from or pay to; check it before you quote.'));
push(H3('Step 6  Live sessions and practice'));
push(BL(['Avinode is live (1 December 2026): ask Avinode\'s onboarding team for a live broker session for every broker, using our own account and settings.','Ask our banking partner for a training session: payment requests, bank transfers (card payments once open), currency accounts, operator payouts, refunds, user rights and fraud controls.','Ask whether Avinode offers a practice or test environment for trainees.','Exit check for stage 3: one practice quote and one practice payment request completed, reviewed by the Director.']));
push(P('The Help Center has more articles under Getting Started and Scheduling and Quoting. Settings articles (logo, notification lists, trip statuses, user permissions) are for the Director, who sets up the account.'));
push(H2('14.3 External courses'));
push(P(`The Air Charter Association's Air Charter Essentials Certificate is a one-day introduction for new staff with limited or no aviation background: air charter roles, the commercial process, aviation geography, flight routing, time zones, airport operations and aircraft knowledge, with an assessment and a certificate for those who pass. It is open to non-members. As at October 2026 it runs in person at London Gatwick (next date 3 February 2027) and an online version is announced for January 2027. Published fees: USD 680 (GBP 495) for non-members; USD 405 (GBP 295) for staff of member companies and for people aged 18 to 25.`));
push(H3('Archē sponsorship (proposed)'));
push(BL([`Who: brokers who have passed the written exam (stage 2) and completed 3 supervised bookings, or earlier for a trainee the Director nominates.`,`What: Archē pays the course fee directly to the ACA. Book the online course when it opens (January 2027); the in-person course only when a trainee is in the UK anyway.`,`Repayment: if the broker's agreement ends within 12 months of the course, the broker repays 100% within 6 months and 50% between 6 and 12 months. This must be written into the broker agreement first; confirm the wording with counsel.`,`Record: the certificate goes into the training record. It is an external credential only: Archē's own rules, pricing and procedures stay in this manual and are not shared with outside courses.`,`Next step: when Archē joins the ACA, high-potential brokers can add the Broker Qualification Level 1, and member rates apply to Essentials.`]));
push(LK2('ACA: Air Charter Essentials Certificate','https://www.theaircharterassociation.aero/the-air-charter-essentials-certificate/','Dates, fees and booking'));
push(P('The UK Air Charter Association runs a three-level Broker Qualification (Level 1 foundation knowledge, Level 2 operations and flight management, Level 3 advanced broker skills; Level 1 also online). It is open only to staff of member companies, so Archē must join first. Published prices per level range from about USD 610 to USD 745, with member rates lower; check the current price before booking.'));
push(T([['ACA level',2600],['Archē modules that prepare for it',7040]],[
 ['Level 1: foundation','Modules 0, 1, 2, 3, 4, 5'],
 ['Level 2: operations and flight management','Modules 6, 7, 8, 11'],
 ['Level 3: advanced broker skills','Modules 9, 10, 12, 13'],
]));
push(sp());
push(note('The mapping is Archē\'s own guide to preparation; the ACA sets its own syllabus.'));

push(H2('14.4 Live negotiation and objection lab'));
push(P(`Knowing the rules is not enough: UHNW clients and their assistants test a broker's calm and judgement under pressure. The lab practises this out loud. Your supervisor or the Director plays the client, the assistant or the operator; the trainee does not see the script. Each session takes about 30 minutes and covers two or three scenarios.`));
push(BL([`Stage 4 (shadowing): two practice sessions, recorded on the scoring sheet but not graded.`,`Stage 5 (practical exam): one scored session with the Director. Pass: 70 or more out of 100, and neither critical point broken.`,`Annual refresher: one session for every certified broker.`]));
push(H3('Scenario bank'));
push(T([['Scenario',4300],['What a good answer does',5340]],[
 [`AOG: the booked aircraft is unserviceable 6 hours before departure`,`Calm, facts first; the operator's written replacement options; extra cost approved by the Director, never promised on the call (Module 11.3)`],
 [`The assistant refuses the 25% deposit and wants to pay after the flight`,`Explain the booking terms (Module 10.6) and why the operator must be secured; offer card or bank payment options; no exceptions without the Director`],
 [`The principal insists on a domestic leg on a foreign-registered aircraft`,`Explain cabotage in plain words; offer a local operator for that leg or a new routing; never sell it (Module 2.4)`],
 [`"Another broker quoted 15% less"`,`Compare like for like (aircraft, year, operator, rating, inclusions); offer two or three options; a fee other than 9% only by the Director's decision (Module 12.5)`],
 [`A passenger is added on the day`,`Names to the operator at once; permits, insurance and seats confirmed in writing before you agree`],
 [`The client wants to bring a dog to a strict-entry country`,`Destination rules and the operator's written acceptance first; offer a route and airport that work (Appendix G.4)`],
 [`De-icing delays departure and the client is angry about the charge`,`Safety is the crew's decision; it is charged like the price, cost ÷ 0.91, as the confirmation says (Module 9.2)`],
 [`The client asks to pay into a personal account or sends new bank details by chat`,`Stop: payment request only; treat as fraud until proven otherwise (Module 3.5)`],
 [`The client asks to leave a passenger's name off the manifest`,`Refuse politely; tell the Director (Module 2.4)`],
 [`Screening shows a possible sanctions match on the payer`,`Pause without accusing; say you need a short internal check; tell the Director (Module 3.2)`],
 [`The client demands a guaranteed departure time in winter`,`Promise only what the operator confirms in writing; explain de-icing and slots (Module 6.4)`],
 [`Complaint after the flight about catering and a late car`,`Listen, apologise for the experience, agree what happens and by when, record it; service recovery steps in Module 11.4`],
],{size:16}));
push(sp());
push(H3('Scoring sheet'));
push(T([['Criterion',5000],['Points',1700],['Critical',2940]],[
 [`Calm and courteous under pressure`,`20`,``],
 [`Correct rule, explained in plain words`,`30`,`Yes: a wrong rule fails the lab`],
 [`Options offered instead of a flat no`,`20`,``],
 [`No promise the operator has not confirmed in writing`,`pass / fail`,`Yes: any such promise fails the lab`],
 [`Escalates when the rules say so`,`15`,``],
 [`Written follow-up within 1 hour`,`15`,``],
]));
push(sp());
push(note(`Template B.10 is the printable scoring sheet. The Director may add new scenarios at any time; they go into the bank and into the AI practice partner.`));
push(H2('14.5 AI practice partner in the portal'));
push(P(`Under Training, Roleplay lab, the portal's AI plays any client, assistant, family-office manager or operator, at an easy, normal or hard level, for any scenario in the bank or one you describe yourself. You speak (where the browser supports it) or type. When you end the session, the AI scores it against the same sheet, quotes the moments that cost points and shows a model answer.`));
push(BL([`Use it as often as you like before stages 4 and 5; at least five sessions are recommended before the practical exam.`,`It is a practice partner, not an examiner: the AI can misjudge. Certification is decided only by the Director's scored lab, the practical exam and the supervised bookings.`,`Sessions are saved to your training record; the Director sees the number of sessions and the average score.`,`Never enter real client names or details: invent them, as in all training.`]));
push(H2('14.6 Post-trip debrief'));
push(P(`Every supervised booking (stage 6) ends with a short debrief between the trainee, the mentor and the Director, or a person the Director has mandated, within 3 working days of the last landing. It is recorded in the portal (template B.8). A supervised booking counts towards sign-off only when all three have completed their part.`));
push(T([['Measure',3400],['Scored 1 to 5 on',6240]],[
 [`Pre-issue checks`,`How completely and how quickly the pre-issue checklist (Appendix A.1) was done, with evidence on file`],
 [`Extras and changes`,`How clearly operational extras (de-icing, FBO and handling fees, parking) and any changes were explained to the client before and after the flight`],
 [`Client satisfaction`,`The client's rating and comments from the follow-up (Module 11.4)`],
]));
push(sp());
push(BL([`Errors: list any critical or minor error found (critical errors are defined in How to use this manual).`,`What went well, what to do differently, and one action, with who does it and by when.`,`The mentor and the Director sign; the trainee confirms they have read the result.`]));
push(quiz(14,[
 ['What does a trainee need to pass the live negotiation lab at stage 5?',['Any score','70 or more out of 100 with no critical point broken','A perfect score','The AI practice partner\'s approval'],'b'],
 ['Who decides certification?',['The AI practice partner','The Director, through the scored lab, the practical exam and the supervised bookings','The client','The operator'],'b'],
 ['When does a supervised booking count towards sign-off?',['When it is quoted','When the client pays','When the trainee, mentor and the Director have completed the post-trip debrief','After 30 days'],'c'],
]));

// ================= APPENDIX A
push(H1('Appendix A  Checklists',true));
push(H2('A.1 Pre-issue checklist'));
push(BL(['KYC complete and reference recorded','Sanctions screening record complete and clear','Trip checked against Module 2.4 (never-sell list, cabotage, US and EU rules)','Trip risk screen recorded; every amber point confirmed in writing; no red open','Operator AOC and operations specifications on file; aircraft listed','Operator insurance: certificate on file, at least the minimum, valid on every flight date, aircraft on it, route inside its cover, confirmed with the insurer or its broker','Safety audit standard met, or operator on the Archē-approved list (valid on the last flight date), or Director approval for this trip; operator not on a banned list','Route feasible: range, runway, crew duty, permits, slots, cabotage confirmed by the operator','Operator cancellation scale and payment terms entered from its contract; contract attached and checked; the confirmation prints this booking\'s payment schedule and cancellation charges','Request to Book sent; the operator holds the aircraft until after the offer expiry','Price with the 9% Archē fee (any other fee only by the Director\'s decision, reason recorded); items charged after the flight listed','Client requests and operational extras listed, each with how it is charged; fixed prices from a written supplier quote; costs expected during the trip as a written estimate in the balance','Airport hours, de-icing, crew plan, parking and customs checked with the operator for the planned times','Disclosures in Module 2.2 included','Payment set up as a payment request'].map(t=>'☐  '+t)));
push(H2('A.2 Operator vetting checklist'));
push(BL(['AOC','Operations specifications','Insurance','Audit evidence from the auditor\'s registry (Module 8.2), or the operator\'s Archē approval or the Director\'s approval for this trip (8.3)','EU Air Safety List and national bans','Foreign permissions for the route','Accident and enforcement history','Sanctions screening','Contract terms'].map(t=>'☐  '+t)));
push(H2('A.3 Pre-flight checklist'));
push(BL(['Passenger details sent to the operator','Permits and slots confirmed','Catering and ground transport confirmed','Every client request and operational extra confirmed in writing','De-icing, airport hours and crew plan rechecked against the forecast and final times','Trip brief sent to the client'].map(t=>'☐  '+t)));
push(H2('A.4 After-flight checklist'));
push(BL([`Every leg followed to landing in the portal; changes told to the client at once`,`Follow-up call or message within 24 hours of the last landing, logged`,`Rating request sent (B.9); answer recorded when it arrives`,`Score of 3 or less or a complaint: service recovery started, Director told`,`Operator invoice and receipts collected; every cost beyond the price charged through a payment request within 72 hours of the service`,`Supervised booking: debrief (B.8) completed by trainee, mentor and the Director, or a person the Director has mandated`,`All payments settled; file closed`].map(t=>'☐  '+t)));

// ================= APPENDIX B TEMPLATES
push(H1('Appendix B  Templates',true));
push(H2('B.1 Intake form'));
push(T([['Field',3600],['Entry',6040]],[
 ['Booker / lead passenger / payer (names, contacts)',''],['Dates and local times; flexibility',''],['From (city, airport, IATA / ICAO)',''],['To (city, airport, IATA / ICAO)',''],['Further legs',''],['Passengers (adults / children / infants)',''],['Nationalities',''],['Luggage and special items',''],['Pets',''],['Purpose of travel (if a permit needs it)',''],['Catering, ground transport, special requests',''],['Budget and payment method',''],['Source of enquiry',''],['KYC started (yes / no; the portal sets the reference)',''],['Trip risk screen (Module 2.9): colour for each of the six questions; Director decision if red',''],
]));
push(sp());
push(H2('B.2 Request for quote to operators (Avinode message)'));
push(box('Text',['Archē Executive is a private jet charter broker registered in Singapore, arranging flights worldwide as our clients\' agent. We present only operators that meet our safety and insurance standard.','With your quote, please send your safety audit (ARGUS, WYVERN or IS-BAO, with the level and expiry date) and your passenger liability insurance certificate (at least USD 50 million for a jet or USD 25 million for a turboprop, naming the aircraft, covering the route and valid on every flight date).','Please quote an all-in price for the trip below, firm until your stated expiry. Please list what is included and excluded (positioning, crew overnights, landing, handling and parking, navigation, catering, fuel and surcharges, taxes, de-icing, Wi-Fi, permits), the aircraft registration and year, and the quote expiry. Please also confirm whether the trip is non-stop for this load and season, and any crew-duty or permit constraints.','[Route, dates and local times, passengers, luggage, special items]']));
push(sp());
push(H2('B.3 Quote email to the client'));
push(box('Text',['Dear [name], thank you for your request. We are pleased to propose:','Aircraft: [type, year], [seats]; operated by [operator legal name as on its AOC].','Schedule (local times): [legs].','Price: USD [amount], including [inclusions]. The following are charged after the flight under Part A, A7 of our confirmation: [list].','This proposal is valid until [date and time]. Archē Executive acts as charter broker; the flight is operated by [operator].','To confirm, we will send our charter confirmation and a secure payment request. We never send bank details by email.']));
push(sp());
push(H2('B.4 Trip brief'));
push(box('Contents',['Trip reference; aircraft and registration; operator; departure and arrival in local time with dates; FBO name and address; arrival time at the FBO; passenger list; document reminder; catering; ground transport; the broker\'s own number, answered at any hour while the trip is under way.']));
push(sp());
push(H2('B.5 KYC record and B.6 Sanctions screening record'));
push(T([['Record',2400],['Fields',7240]],[
 ['KYC','Client type; names; identity documents seen; company details and owners; payer; date; staff member; reference'],
 ['Sanctions screening','Names screened; lists searched (UN, Singapore, US OFAC, EU, UK Sanctions List, and for Asia-Pacific trips Australia, Japan, Malaysia and Thailand; the portal records the lists and their date); date and time; result; match handling; staff member; Director decision if any'],
]));
push(sp());
push(H2('B.7 Call scripts and cheat sheets'));
push(P("Use the card for the call you are on. Every card follows the same order: what to say, what to ask, what never to say or do, and where it goes in the portal. Listen first, ask once, record it once, and tell the client what happens next and when. The cards follow the rules in this manual; if a card and a module ever differ, the module wins and the Director is told."));
push(H3("B.7.1 New enquiry by phone (first call)"));
push(T([['Part',1700],['What to do',7940]],[["Say","\"Archē Executive, [name] speaking. How can I help?\" Listen to the whole request first. Then: \"May I take a few details so I can find the right aircraft for you?\" End with: \"I will come back to you with options by [time].\""],["Ask","In the order of the portal's New enquiry: 1. Client: full name, best phone and email, country of residence; who books, who travels, who pays. 2. Trip: from and to (city or airport), date and local time of each leg, any return or further legs, passengers (adults, children, infants), how flexible they are. 3. Intake checklist: luggage and special items, pets, nationalities (countries only, for permits), purpose if a permit needs it, catering, cars and other requests for the operator, budget if they offer one, and how they found us."],["Never","Quote a price without a current written operator quote for the same trip. Call anything confirmed before the client has signed and the operator has accepted. Ask for card or bank details, or write down a passport number."],["In the portal","New enquiry: Client, Trip, Intake checklist. Press Client contacted on Open enquiries. The trip risk screen and KYC are on the trip once it is saved. Send the Avinode request (Template B.2) and reply within the hour."]],{size:17}));
push(H3("B.7.2 An assistant, travel manager or family office books for someone else"));
push(T([['Part',1700],['What to do',7940]],[["Say","\"Thank you. So I prepare the right documents: who will be travelling, who will sign the confirmation and who will pay?\""],["Ask","The traveller's name and the lead passenger; whether the booker may sign for them or someone else signs; whether a person or a company pays, and the company's name and country; where to send the options; the traveller's usual preferences (catering, seating, cars)."],["Never","Assume the booker may sign or pay for the principal without saying so. Send options to anyone the booker did not name."],["In the portal","Booker in the Intake checklist; lead passenger and other travellers for screening. A person who signs and pays gets KYC; a paying company gets KYB, with its owners of 25% or more, controllers and signatory screened."]],{size:17}));
push(H3("B.7.3 Urgent: today or tomorrow"));
push(T([['Part',1700],['What to do',7940]],[["Say","\"We can move quickly. To secure an aircraft at short notice we need the signed confirmation and full payment before departure, by bank transfer through our banking partner's secure payment page. Our safety and compliance checks take minutes, and we never skip them.\""],["Ask","The latest time they can leave and the earliest they must arrive; other airports that would work; passports ready and valid; the payer's name; everyone travelling, for screening."],["Never","Promise a slot, a permit or an aircraft before the operator confirms in writing. Agree to pay after the flight. Skip a check because it is late."],["In the portal","Departure under 7 days away means full payment on signature (the confirmation prints it). Enter the enquiry at once; screening runs as you save; send the Avinode request to several operators at the same time."]],{size:17}));
push(H3("B.7.4 \"Another broker is cheaper\""));
push(T([['Part',1700],['What to do',7940]],[["Say","\"Thank you for telling me. May I compare like for like, so you can see exactly what you are getting?\""],["Ask","The aircraft type and year, the operator, its safety audit and insurance, what is included (positioning, crew overnights, de-icing, catering, taxes) and when the other quote expires."],["Never","Criticise the other broker or the operator. Cut our fee. Promise to match before checking."],["In the portal","If the offers are truly like for like, ask the Director, who alone may set a different fee, with the reason recorded. If the client goes elsewhere, mark the trip lost with the reason."]],{size:17}));
push(H3("B.7.5 The client asks for a discount"));
push(T([['Part',1700],['What to do',7940]],[["Say","\"Our fee is a fixed 9% of the price, the same for every client. What I can do is find you a better price: a smaller cabin that still fits, a more flexible time, another airport nearby, or an empty leg.\""],["Ask","Which matters most: cabin size, time, airport or price; how flexible they really are."],["Never","Offer a discount yourself. Hint that the fee can be negotiated."],["In the portal","Only the Director may set another fee on a booking, with the reason. A client introduced by a partner may see a \"Partner ID\" discount line: that is the partner's choice, set on the partner page, not ours."]],{size:17}));
push(H3("B.7.6 Empty legs"));
push(T([['Part',1700],['What to do',7940]],[["Say","\"Empty legs can be very good value. They come with conditions: the operator may change or cancel the flight, the leg is only yours once confirmed in writing, and the price is on request.\""],["Ask","The route and the window of dates, passengers and luggage, how flexible they are, and whether they would like daily alerts for that route (with their consent)."],["Never","Present an empty leg as guaranteed, or sell individual seats."],["In the portal","With their consent, add the route under Empty-leg alerts; search Avinode for it every day and record Searched, nothing yet, or send a leg that fits."]],{size:17}));
push(H3("B.7.7 A different payer, a foreign payer or an unusual payment"));
push(T([['Part',1700],['What to do',7940]],[["Say","\"Of course. Before we send the payment request we verify the payer, as we do for every booking. Payments are made only by transfer to our banking partner's secure page.\""],["Ask","Who pays and how they are linked to the traveller; the payer's country; for a company, its name, registration and who owns and controls it."],["Never","Accept cash, crypto, payments split across several payers, or payment to any other account. Tell the client you suspect anything."],["In the portal","A third-party or foreign payer is a source-of-funds trigger: record it on the KYC record. A sanctions match, a refusal of KYC or a payer in a country we cannot take money from is red: stop and tell the Director at once. The Director decides on any report to the authorities."]],{size:17}));
push(H3("B.7.8 Pets, sports equipment, medical needs and other items"));
push(T([['Part',1700],['What to do',7940]],[["Say","\"Thank you for mentioning it. I will confirm it with the operator in writing before I quote.\""],["Ask","Pets: kind, weight, crate, and whether it travels in the cabin; the destination's import rules apply. Equipment: number, size and weight (golf bags, skis, oversize cases). Medical: any equipment carried. Anything else unusual on board."],["Never","Arrange a flight for a patient who needs care in flight: that is an air ambulance, not a charter. Accept weapons, cash or dangerous goods without the operator's written approval. Write health details in the request to operators."],["In the portal","Intake checklist: Luggage and special items, Pets, For the operators (no names or health details). Each one is amber on the trip risk screen until the operator confirms."]],{size:17}));
push(H3("B.7.9 Groups and sports teams"));
push(T([['Part',1700],['What to do',7940]],[["Say","\"We charter the whole aircraft for your group; for a large group we can arrange more than one aircraft.\""],["Ask","Exact number travelling, luggage and equipment volume, who signs and pays for the group, and the names of every traveller for screening."],["Never","Sell individual seats to different people: that is red on the trip risk screen."],["In the portal","One client and one payer per trip; every traveller's name in screening."]],{size:17}));
push(H3("B.7.10 The client wants to change a confirmed trip"));
push(T([['Part',1700],['What to do',7940]],[["Say","\"Let me check that with the operator. A change may change the price, and I will confirm it in writing before it applies.\""],["Ask","Exactly what changes: time, date, airport, passengers or services; and by when they need an answer."],["Never","Agree a change before the operator confirms it in writing. Arrange an extra service before it is paid."],["In the portal","A price change after approval sends the trip back for authorisation. Extra costs are charged like the price (cost ÷ 0.91) through their own payment request, due before the service."]],{size:17}));
push(H3("B.7.11 The client wants to cancel"));
push(T([['Part',1700],['What to do',7940]],[["Say","\"I am sorry to hear that. Please confirm the cancellation in writing, and I will confirm it back with the charge that applies under your charter confirmation.\""],["Ask","Written notice from the person who signed; whether a new date would work instead."],["Never","Promise a refund or an amount before checking the confirmation and the operator."],["In the portal","The charge is the higher of our scale (A9) and the operator's own charge plus our fee, as printed on the confirmation. Use the cancellation step on the trip; the notice goes from finance@archeaviation.com."]],{size:17}));
push(H3("B.7.12 During the trip: delay, diversion or aircraft change"));
push(T([['Part',1700],['What to do',7940]],[["Say","\"I am on it. I will come back to you within [time] and keep you updated until you land.\""],["Ask","Where the client is now, who is with them and what they need in the meantime (lounge, hotel, car)."],["Never","Guess the cause or the new time. Blame the operator or the crew."],["In the portal","Get the facts from the operator and record the leg status (Delayed, Diverted, Cancelled); the Director is alerted. A diversion to the nearest suitable airport counts as performance. Costs that arise after departure from an event no one could foresee are charged at cost (B13)."]],{size:17}));
push(H3("B.7.13 After the flight: follow-up and rating"));
push(T([['Part',1700],['What to do',7940]],[["Say","\"Welcome back. How was the journey? Could you give us one rating from 1 to 5?\""],["Ask","The rating and what we could do better; whether they agree to be offered future trips, and whether we may quote their rating publicly (only with written consent)."],["Never","Ask for, write or reward a review. Quote a rating without written consent."],["In the portal","Follow up within 24 hours of the last landing and record the rating. A score of 3 or less starts service recovery: tell the Director the same day. Consent to future offers is ticked on the trip (My clients)."]],{size:17}));
push(H3("B.7.14 First call to a business contact (prospect)"));
push(T([['Part',1700],['What to do',7940]],[["Say","\"Good morning, this is [name] from Archē Executive, a private jet charter broker. I found your details on [where you found them]. Is this a good moment for two minutes? If you would rather not hear from us, just say so and I will remove your details.\""],["Ask","Whether their organisation or its clients use private aviation, who arranges it today, and whether a short follow-up by email is welcome. If they are a travel agent, concierge, family office or hotel, whether a partnership is of interest."],["Never","Call a Singapore number without checking the Do Not Call registry. Use a guessed email, a personal number or anything taken from LinkedIn. Keep anyone's details after they say no."],["In the portal","Log the call on the lead. An opt-out is pressed at once and deletes the person everywhere. Tell the Director about any business interested in the partnership."]],{size:17}));
push(H3("B.7.15 A partner introduces a client"));
push(T([['Part',1700],['What to do',7940]],[["Say","\"Thank you for the introduction. May I have the Introduction ID, so it is recorded against your company?\""],["Ask","The Introduction ID, the client's name, work contact, what they need and confirmation that the client agreed to be introduced."],["Never","Take an introduced trip outside the partnership or ask the client to drop the ID. Ask the partner for passports or payment details."],["In the portal","Enter the Introduction ID on the Client screen; the server links it to the trip. Price at 9% as on any trip; a discount, if the partner chose it, is set by the partner on its page."]],{size:17}));
push(H3("B.7.16 \"Who flies us, and is it safe?\""));
push(T([['Part',1700],['What to do',7940]],[["Say","\"We are your agent, not an airline. Your flight is operated by the licensed operator named in your confirmation, under its own air operator certificate. Before we quote, we check its certificate, its independent safety audit and its insurance, at least USD 50 million for a jet, valid on every flight date.\""],["Ask","Whether they have a preferred operator or aircraft, or anything they want us to check."],["Never","Say \"our aircraft\" or \"our pilots\". Call any flight risk-free."],["In the portal","The operator safety record and insurance on the trip; the safety line on the confirmation."]],{size:17}));
push(sp());

// ================= APPENDIX C ANSWERS
push(H2('B.8 Post-trip debrief form'));
push(box('Debrief (supervised bookings)',[`Trip reference: [ref]   Last landing: [date]   Trainee: [name]   Mentor: [name]   Director: [name]`,`1. Pre-issue checks (A.1): score 1–5 [ ]  Evidence on file: yes / no  Comment: [ ]`,`2. Extras and changes explained to the client: score 1–5 [ ]  Comment: [ ]`,`3. Client satisfaction: client rating [ ] / 5  Comment from the follow-up: [ ]`,`Errors found: critical [list or none]  minor [list or none]`,`What went well: [ ]   What to do differently: [ ]`,`Action: [what] by [who] by [date]`,`Signed: mentor [ ]  Director [ ]  trainee has read [ ]`]));
push(H2('B.9 Follow-up message and rating request'));
push(box('Text',[`Subject: Your flight [route], [date] – how did we do?`,`Dear [name], welcome back. Thank you for flying with Archē Executive. I hope everything was as you expected.`,`If anything was not right, please reply to this email or call me on [number]; I will deal with it personally.`,`Would you rate your trip? One click is enough: 5 Excellent · 4 Good · 3 Fair · 2 Poor · 1 Very poor. You may add a comment for the aircraft, the crew or me.`,`We use ratings only to improve our service and choose our operators. We never publish your rating or words without your written permission.`,`Kind regards, [broker name], Archē Executive`]));
push(H2('B.10 Live negotiation lab scoring sheet'));
push(box('Scoring',[`Trainee: [ ]   Assessor: [ ]   Date: [ ]   Scenarios: [ ]`,`Calm and courteous under pressure: [ ] / 20`,`Correct rule, explained in plain words: [ ] / 30   (wrong rule = fail)`,`Options offered instead of a flat no: [ ] / 20`,`No unconfirmed promise: pass / fail   (any = fail)`,`Escalates when the rules say so: [ ] / 15`,`Written follow-up within 1 hour: [ ] / 15`,`Total: [ ] / 100   Result: pass (70+, no critical) / not yet`,`Best moment: [ ]   To practise: [ ]`]));
push(H1('Appendix C  Answer key',false));
const rows=QZ.map(([m,i,a])=>[`${m}.${i}`,a]);
const half=Math.ceil(rows.length/2);const tr=[];
for(let i=0;i<half;i++){const a=rows[i],b=rows[i+half]||['',''];tr.push([a[0],a[1],b[0],b[1]]);}
push(T([['Question',2400],['Answer',2420],['Question',2400],['Answer',2420]],tr));
push(H2('Spot the problem: model answers'));
push(T([['Trip',900],['Problem and action',8740]],SPOT.map((x,i)=>[`S${i+1}`,x[1]]),{size:17}));

// ================= APPENDIX D LIBRARY
push(H1('Appendix D  Self-study library',false));
const LK=(t,u,why)=>P(why?[link(t,u),r('  '+why,{size:18,color:MUTED})]:[link(t,u)],{spacing:{after:60}});
push(P('Every link below was checked in October 2026 and is chosen for air charter brokers (people who sell flights), not aircraft sales brokers (people who sell aircraft). Links are checked again at every review of this manual; report a broken link to the Director.'));
push(H2('D.1 Avinode and our banking partner'));
push(LK('Avinode for brokers','https://avinode.com/broker/','Search, TripManager quotes and contracts, empty legs; links to the Help Center'),
 LK('Avinode Help Center','https://help.avinodegroup.com/hc/en-us','Knowledge hub; free starter training videos (Module 14.2)'),
 LK('Avinode Help Center: Onboarding','https://help.avinodegroup.com/hc/en-us/sections/23935448207131-Onboarding','Starter broker videos, Trip Manager walkthroughs'));
push(H2('D.2 Charter broker training and best practice'));
push(LK('Air Charter Association: training','https://www.theaircharterassociation.aero/training/','Air Charter Essentials Certificate (one day, open to non-members) and Broker Qualification'),
 LK('Air Charter Association: Broker Qualification','https://www.theaircharterassociation.aero/the-broker-qualification/','Levels 1 to 3; member companies only'),
 LK('NBAA Best Practices for Air Charter Brokering (July 2024)','https://nbaa.org/wp-content/uploads/2024/07/NBAA-Best-Practices-for-Air-Charter-Brokering.pdf','Recommended broker practices and the US rules'),
 LK('NBAA Aircraft Charter Consumer Guide','https://nbaa.org/flight-department-administration/aircraft-operating-ownership-options/aircraft-charter/aircraft-charter-consumer-guide/','What informed clients are told to check'),
 LK('IABI Aircraft Charter Broker Course','https://www.iabi.aero/air-charter-broker-course','Commercial self-paced online course; optional, not an Archē requirement'));
push(H2('D.3 Aviation basics'));
push(LK('SKYbrary','https://skybrary.aero/','Plain explanations of aviation terms and safety topics'));
push(H2('D.4 Rules for brokers and charter flights'));
push(LK('US: 14 CFR Part 295, air charter brokers (eCFR)','https://www.ecfr.gov/current/title-14/chapter-II/subchapter-A/part-295'),
 LK('US: Increasing Charter Air Transportation Options, final rule (2018)','https://www.federalregister.gov/documents/2018/09/17/2018-18345/increasing-charter-air-transportation-options'),
 LK('US: public charters and selling seats (NATA)','https://nata.aero/advocacy/initiatives-and-issues/public-charter-operations/public-charter-faqs/'),
 LK('EU: EASA third-country operators (TCO)','https://www.easa.europa.eu/en/domains/air-operations/third-country-operators','Official site blocks automated checks; open in a browser'),
 LK('EU: charter flights by operators from outside the EU (Swedish Transport Agency)','https://www.transportstyrelsen.se/en/aviation/air-operators/traffic-permits/charter-flights-non-scheduled-air-service/'),
 LK('EU: Air Safety List (banned operators)','https://transport.ec.europa.eu/transport-themes/eu-air-safety-list_en'),
 LK('UK CAA: charters and air taxi flights','https://www.caa.co.uk/air-passengers/about-your-trip/charters-and-air-taxis-flights/','How to tell a legal charter'),
 LK('UK CAA: ATOL protection','https://www.caa.co.uk/atol-protection/','When packages need ATOL'),
 LK('Singapore: CAAS requirements for foreign air operators','https://www.caas.gov.sg/operations-safety/air-operations/foreign-air-operators'),
 LK('Thailand: CAAT eAIP (current edition)','https://aip.caat.or.th/','Open GEN 1.2 for entry, transit and departure'),
 LK('Thailand: permit planning (Universal Weather)','https://www.universalweather.com/blog/planning-bizav-operations-to-thailand-part-1-permit-planning/'),
 LK('EU sanctions and business aviation: Russia and Belarus (EBAA, 2023)','https://www.ebaa.org/app/uploads/2023/04/Impact-of-EU-Sanctions-against-Russia-and-Belarus-on-BizAv.pdf'));
push(H2('D.5 Operator safety and airspace'));
push(LK('ARGUS auditing services and ratings','https://argus.aero/auditing-services'),
 LK('WYVERN','https://www.wyvernltd.com/','Wingman standard and the public Wingman directory'),
 LK('IBAC IS-BAO','https://ibac.org/is-bao','IS-BAO stages and registration'),
 LK('IS-BAO (International Business Aviation Council)','https://www.ibac.org/is-bao'),
 LK('Air Charter Safety Foundation','https://www.acsf.aero/','Industry Audit Standard'),
 LK('EASA Conflict Zone Information Bulletins','https://www.easa.europa.eu/en/domains/air-operations/czibs'),
 LK('FAA prohibitions, restrictions and notices','https://www.faa.gov/air_traffic/publications/us_restrictions'),
 LK('Safe Airspace conflict-zone database (OPSGROUP)','https://safeairspace.net/'));
push(H2('D.6 Sanctions lists'));
push(LK('United Nations Security Council consolidated list','https://main.un.org/securitycouncil/en/content/un-sc-consolidated-list'),
 LK('US OFAC sanctions list search','https://sanctionssearch.ofac.treas.gov/'),
 LK('EU sanctions map','https://www.sanctionsmap.eu/'),
 LK('UK Sanctions List search','https://search-uk-sanctions-list.service.gov.uk'),
 LK('UK: moving to a single sanctions list (28 January 2026)','https://www.gov.uk/guidance/moving-to-a-single-list-for-uk-sanctions-designations-28-january-2026'),
 LK('Singapore: MAS targeted financial sanctions','https://www.mas.gov.sg/regulation/anti-money-laundering/targeted-financial-sanctions'));
push(H2('D.7 Passengers and taxes'));
push(LK('IATA Timatic','https://www.iata.org/en/publications/timatic/','The travel-document database handlers and operators use'),
 LK('IRS audit guide: air transportation excise tax','https://irs.gov/pub/irs-mssp/air_transportation.pdf'),
 LK('UK Air Passenger Duty rates','https://www.gov.uk/guidance/rates-and-allowances-for-air-passenger-duty'));
push(H2('D.8 Aircraft manufacturers'));
push(LK('Bombardier aircraft','https://businessaircraft.bombardier.com/','Site blocks automated checks; open in a browser'),
 LK('Gulfstream aircraft','https://www.gulfstream.com/en/aircraft/'),
 LK('Dassault Falcon','https://www.dassaultfalcon.com/'));

push(H2('D.9 Operational rules'));
push(LK('EU CAT.OP.MPA.250: ice and other contaminants, ground procedures (UK CAA regulatory library)','https://regulatorylibrary.caa.co.uk/air-operations-pre-30-october-2025/Content/Document%20Structure/04%20CAT/2%20Regs/07560_CATOPMPA250_Ice_and_other_contaminants_ground_procedures.htm'),
 LK('US 14 CFR 135.227: icing conditions, operating limitations','https://www.ecfr.gov/current/title-14/chapter-I/subchapter-G/part-135/subpart-D/section-135.227'),
 LK('US 14 CFR 135.267: flight time limits and rest, unscheduled one- and two-pilot crews','https://www.law.cornell.edu/cfr/text/14/135.267'),
 LK('ICAO Doc 9640: Manual of Aircraft Ground De-icing/Anti-icing Operations','https://store.icao.int/en/manual-of-aircraft-ground-de-icing-anti-icing-operations-doc-9640'),
 LK('SAE AS6285: aircraft ground deicing/anti-icing processes','https://saemobilus.sae.org/content/as6285'));

// ================= APPENDIX E GLOSSARY
push(H1('Appendix E  Glossary',false));
push(T([['Term',2400],['Meaning',7240]],[
 ['AOC','Air Operator Certificate: an authority\'s approval for an operator to fly commercially'],
 ['AOG','Aircraft on ground: the aircraft cannot fly because of a technical fault'],
 ['ARGUS / WYVERN / IS-BAO','Independent safety audits of charter operators; see Module 8.2 for the levels Archē accepts'],
 ['Avinode','The marketplace Archē uses to source, quote and book flights'],
 ['Back to back','Our terms to the client mirror the operator\'s terms to us'],
 ['Block time','From moving off the parking stand to stopping at the destination'],
 ['Cabotage','Flights between two points in one country, reserved for that country\'s carriers'],
 ['Empty leg','A flight without passengers, sold cheaply on special conditions'],
 ['FBO','Fixed-base operator: the private terminal and handling service at an airport'],
 ['Flight time','From take-off to landing'],
 ['Handler','The company at an airport that arranges fuel, parking, catering and paperwork'],
 ['IATA / ICAO code','Three-letter and four-letter airport codes'],
 ['IS-BAO','International Standard for Business Aircraft Operations, a safety management standard'],
 ['KYC','Know your client: confirming who the client and payer are'],
 ['Operations specifications','The document with an AOC listing the aircraft and operations approved'],
 ['Payment request','A secure payment link from our banking partner'],
 ['Permit','A country\'s permission for a foreign flight to land or overfly'],
 ['Positioning leg','A flight without passengers to bring the aircraft to the start or back to base'],
 ['PPR','Prior permission required, for example for parking at a busy airport'],
 ['PEP','Politically exposed person: a senior public official, or a family member or close associate'],
 ['NOTAM','Notice to air missions: official notice of airspace or airport restrictions'],
 ['CZIB','EASA Conflict Zone Information Bulletin'],
 ['FET','US federal excise tax on air transportation'],
 ['RFQ','Request for quote sent to operators'],
 ['Slot','An approved take-off or landing time at a busy airport'],
 ['TCO','EASA third-country operator authorisation for non-EU operators flying into the EU'],
 ['UTC (Zulu)','The single world time used in aviation'],
]));

// ================= APPENDIX F THAI
push(H1('Appendix F  สรุปกฎสำคัญ (Thai summary of the critical rules)',true));
push(P('ฉบับภาษาไทยนี้เป็นสรุปเพื่อช่วยความเข้าใจเท่านั้น หากมีข้อความใดไม่ตรงกัน ให้ยึดฉบับภาษาอังกฤษเป็นหลัก'));
push(NL(['อาร์เช่ เอ็กเซ็กคิวทีฟ เป็นนายหน้าเช่าเหมาลำ ไม่ใช่สายการบิน ต้องแจ้งลูกค้าเป็นลายลักษณ์อักษรทุกครั้ง พร้อมชื่อผู้ให้บริการการบินตามใบรับรองผู้ดำเนินการเดินอากาศ (AOC)',
 'ขายเฉพาะการเช่าเหมาลำทั้งลำให้ลูกค้ารายเดียว ห้ามขายเป็นรายที่นั่ง',
 'ห้ามขายเที่ยวบินภายในประเทศด้วยเครื่องบินของผู้ให้บริการต่างชาติ (คาโบทาจ) เว้นแต่ผู้ให้บริการยืนยันเป็นลายลักษณ์อักษรว่ากฎหมายอนุญาต และห้ามขายเที่ยวบินภายในสหรัฐอเมริกาทั้งหมดจนกว่าผู้อำนวยการจะอนุมัติ',
 'ต้องทำ KYC และตรวจสอบรายชื่อผู้ถูกคว่ำบาตรของลูกค้า ผู้ชำระเงิน และผู้โดยสารทุกคน ก่อนออกเอกสารยืนยันการจอง หากพบชื่อที่อาจตรงกัน ให้หยุดและรายงานผู้อำนวยการทันที',
 'ใช้เฉพาะผู้ให้บริการที่มี AOC ประกันภัย และมาตรฐานความปลอดภัยตามคู่มือ หรือได้รับอนุมัติจากผู้อำนวยการ',
 'ราคาต่อลูกค้า = ต้นทุน ÷ 0.91 (ค่าธรรมเนียม Archē คงที่ 9% ของราคาขาย) ห้ามใส่ตัวเลขที่ไม่มีแหล่งที่มา ค่าใช้จ่ายที่กำหนดล่วงหน้าไม่ได้ให้เรียกเก็บแบบเดียวกับราคา (ต้นทุน ÷ 0.91) เมื่อเกิดขึ้น และชำระภายใน 72 ชั่วโมงอย่างช้า ยกเว้นรายการตามข้อ B13 ที่เรียกเก็บตามต้นทุนจริง',
 'การจองทั้งหมดผ่าน Avinode และการชำระเงินทั้งหมดผ่านคำขอชำระเงิน ห้ามส่งรายละเอียดบัญชีธนาคารทางอีเมลหรือแอปแชต',
 'ข้อมูลส่วนบุคคลเก็บไว้ใน Avinode และ CRM ของอาร์เช่เท่านั้น',
 'ความปลอดภัยเป็นการตัดสินใจของกัปตันและผู้ให้บริการการบินเท่านั้น ห้ามกดดันให้บิน',
 'ทุกคำขอต้องผ่านการคัดกรองความเสี่ยงของเที่ยวบิน 6 ข้อ (Trip risk screen) และตรวจรายการเฝ้าระวัง (Watchlist) ฉบับปัจจุบันก่อนหาเครื่องบิน','เมื่อไม่แน่ใจ ให้หยุดและสอบถามผู้อำนวยการ'],
 'ติดตามทุกเที่ยวบินจนถึงขาสุดท้าย โทรหรือส่งข้อความติดตามลูกค้าภายใน 24 ชั่วโมงหลังลงจอด และส่งแบบประเมินความพึงพอใจ ปิดงานได้เมื่อทำครบทุกขั้นตอนแล้วเท่านั้น'));

// ================= APPENDIX G WATCHLIST
push(H1('Appendix G  Watchlist (maintained by the Director)',true));
push(P('This page lists places and topics that need extra checks. The Director updates it at least monthly from the official sources below and whenever a source changes. Always use the current version in the Archē document folder. A place on this list is not automatically refused: it tells you which check to run. A place not on the list is not automatically safe: the trip risk screen still applies.'));
push(T([['Item',2200],['Detail',7440]],[['Watchlist reviewed','October 2026, by the Director'],['Next review','November 2026']]));
push(sp());
push(H2('G.1 Territories where a leg may be domestic'));
push(T([['Country',2200],['Territories and islands to watch',7440]],[
 ['United States','Alaska, Hawaii, Puerto Rico, US Virgin Islands, Guam, Northern Mariana Islands, American Samoa'],
 ['Spain','Canary Islands, Balearic Islands, Ceuta, Melilla'],
 ['Portugal','Madeira, Azores'],
 ['France','Corsica; overseas departments Guadeloupe, Martinique, French Guiana, Réunion, Mayotte'],
 ['Italy','Sicily, Sardinia'],
 ['China','Hong Kong and Macau are treated separately from mainland China; the operator confirms the regime for every flight between them'],
]));
push(sp());
push(H2('G.2 Sanctions and embargoes'));
push(P('Always screen against the official lists in Appendix D; the summary below only tells you where to look harder.'));
push(BL(['Broad embargoes in force under one or more of the UN, US, EU or UK regimes include Iran and North Korea; the US also keeps a broad embargo on Cuba, which can affect flights with US-made aircraft.','Russia and Belarus: wide-ranging measures, including the EU ban on aircraft chartered or controlled by Russian nationals (Module 2.4); the Russian-occupied regions of Ukraine (Crimea, Donetsk, Luhansk) are under near-total restrictions.','Syria: sanctions programmes have changed; check the current status on each list before any quote.','Any other country with UN, US, EU, UK or Singapore measures: Director decision.']));
push(H2('G.3 Conflict zones and airspace notices'));
push(P('EASA publishes Conflict Zone Information Bulletins for European operators, and the FAA publishes prohibitions and security notices for US operators. As at October 2026 the FAA lists international security notices for: Afghanistan, Belarus, Central America, Colombia, Ecuador, Haiti, Iran, Iraq, North Korea, Libya, Mali, Mexico, the Pacific Ocean, Panama, the Persian Gulf and Gulf of Oman, the Russian Federation, Saudi Arabia, Somalia, Syria, Ukraine and Yemen. A notice can range from a full ban to advice for part of the airspace; it applies to the operator, not to the whole country. Any route touching these areas: amber at least; the operator confirms routing and insurance in writing.'));
push(H2('G.4 Pets'));
push(P('Rabies-free countries with strict import routes and approved arrival airports, for example the United Kingdom, Ireland, Australia, New Zealand, Japan, Singapore and the US state of Hawaii: check the official authority\'s rules before quoting any pet travel.'));
push(H2('G.5 Strict permit regimes for foreign operators'));
push(P('Examples where lead times and rules for foreign operators are known to be demanding: China, India and Russian airspace. Ask the operator for the lead time before quoting.'));
push(H2('G.6 Taxes'));
push(BL(['United States: federal excise tax on air transportation; generally collected by the person who receives payment, and a broker acting as principal can be required to collect it.','European Union: VAT rules differ by country and by type of trip.','United Kingdom: Air Passenger Duty, with a higher rate for aircraft of 20 tonnes or more equipped for fewer than 19 passengers.','Singapore: GST, as advised by our accountant.']));
push(H2('G.7 Countries we cannot take payments from or pay to'));
push(P('We do not take payments from or make payments to these jurisdictions (sanctions and banking-partner rules, checked October 2026; the list can change): Belarus; Crimea, Donetsk, Kherson, Luhansk and Zaporizhzhia regions of Ukraine; Cuba; Iran; Kazakhstan; Libya; Myanmar; North Korea; Russia; South Sudan; Sudan; Syria; Venezuela. Banking partners also refuse some activities, including cryptocurrency services and weapons and military items. Because every Archē payment runs through our payment account, a payer or operator in one of these places is a red answer on the trip risk screen: stop and tell the Director. Several are not under a broad sanctions embargo; the reason we stop is that we cannot take or make the payment.'));
push(H2('G.8 Sources the Director checks'));
push(LK('EASA Conflict Zone Information Bulletins','https://www.easa.europa.eu/en/domains/air-operations/czibs'),
 LK('FAA prohibitions, restrictions and notices','https://www.faa.gov/air_traffic/publications/us_restrictions'),
 LK('EU Air Safety List','https://transport.ec.europa.eu/transport-themes/eu-air-safety-list_en'),
 LK('UN Security Council consolidated list','https://main.un.org/securitycouncil/en/content/un-sc-consolidated-list'),
 LK('US OFAC sanctions list search','https://sanctionssearch.ofac.treas.gov/'),
 LK('EU sanctions map','https://www.sanctionsmap.eu/'),
 LK('UK Sanctions List search','https://search-uk-sanctions-list.service.gov.uk'),
 LK('Singapore: MAS targeted financial sanctions','https://www.mas.gov.sg/regulation/anti-money-laundering/targeted-financial-sanctions'),
 LK('IRS audit guide: air transportation excise tax','https://irs.gov/pub/irs-mssp/air_transportation.pdf'));

// ================= APPENDIX H PORTAL GUIDE and APPENDIX I FAQ (from portal-guide.json, the master for the portal's Help, FAQ and the academy's Systems training)
push(H1('Appendix H  Portal guide',true));
push(P(GUIDE.intro+' Guide version '+GUIDE.version+'.'));
push(H2('H.0 How a trip moves through the portal'));
push(typeof FLOWPNG!=='undefined'?new Paragraph({alignment:AlignmentType.CENTER,spacing:{after:120},children:[new ImageRun({type:'png',data:FLOWPNG,transformation:{width:640,height:240}})]}):null);
push(P("Read the diagram left to right. The research agent finds organisations every morning, each checked before it goes in, and the rotation assigns them to brokers. The broker turns a lead into an enquiry, adds requests and extras and the operator quote, completes the checks, KYC and the payment request, and sends the trip for authorisation. The Director, or a person the Director has mandated, checks it on Avinode, approves it and issues the confirmation. The client signs and pays through the payment request, the trip flies, the Director records payments and the flight, and commission follows. Dashed arrows loop back: a lead with no contact in time returns to the rotation, and a trip with a problem returns to the broker."));
push(new Paragraph({children:[new PageBreak()]}));
const GWHO={broker:'Test Broker',owner:'Test Director'};
GUIDE.features.forEach((f,i)=>{
 push(H2(f.n+' '+f.title));
 push(P([bo('Who uses it: '),r(f.who)]));
 push(P(f.purpose));
 push(H3('How it works'));
 push(NL(f.steps));
 if(f.try){push(H3('Try it in the test version'));push(P('As '+GWHO[f.try[0]]+': '+f.try[1]));}
 if(f.trouble.length){push(H3('Troubleshooting'));push(T([['If you see',3300],['Do this',6340]],f.trouble));push(sp());}
 if(f.tips.length){push(H3('Tips and tricks'));push(BL(f.tips));}
 if(i<GUIDE.features.length-1)push(new Paragraph({children:[new PageBreak()]}));
});
push(H1('Appendix I  Portal FAQ',true));
push(P(GUIDE.faqIntro));
GUIDE.faq.forEach(([q,a],i)=>{push(H3((i+1)+'. '+q));push(P(a));});

push(H1('Appendix J  Regional quick-reference cards',true));
push(P(`One card per region, for live enquiries: green means proceed, amber means the operator or its trip support confirms in writing before we quote, red means stop and tell the Director. The cards summarise Module 2, the trip risk screen (Module 2.9) and the watchlist (Appendix G); they never replace them, and the trip risk screen is still recorded for every enquiry.`));
push(T([['Item',2600],['Detail',7040]],[
 [`Cards version`,`1.0, October 2026`],
 [`Last verified`,`October 2026, by the Director, against the official sources in Appendix G.8 and D.4`],
 [`How the cards stay current`,`The portal's intelligence run checks the official sources and proposes changes; the AI never changes a card. The Director checks each proposal against the official source and approves it; only then does the card change, with the new date. In the portal, every card shows its sources and the date it was last verified.`],
]));
push(sp());
push(H2(`J.1 Europe: EU, EEA, Switzerland and the United Kingdom`));
push(T([['Colour',1300],['Triggers',8340]],[
 [`Green`,`Whole aircraft from an EU/EEA/UK operator with a checked AOC; international or same-carrier-country flights; clean screening`],
 [`Amber`,`Non-EU operator into or within Europe (needs an EASA third-country operator authorisation and each state's permits, confirmed in writing); any leg that may be domestic, including territories (G.1); package with hotel or event (ATOL in the UK); de-icing season`],
 [`Red`,`Leg inside the EU on a non-EU operator without written permission; Russian national (including dual) or company controlled by one with any EU point, or a Russian-registered aircraft; operator on the EU Air Safety List; seats sold individually; payer or operator in a G.7 country`],
],{size:16}));
push(note(`Source sections: Modules 2.4, 2.5, 2.9; Appendix G.1, G.2, G.7.`));
push(H2(`J.2 Middle East and Africa`));
push(T([['Colour',1300],['Triggers',8340]],[
 [`Green`,`Experienced operator with permits handled through its trip support; whole aircraft; clean screening`],
 [`Amber`,`Landing and overflight permits, sponsor rules and lead times vary by state: operator confirms in writing; routes near FAA or EASA conflict-zone notices (G.3); PEP clients; third-party payers`],
 [`Red`,`Embargoed destination or sanctions match; payer or operator in a G.7 country (for example Libya, South Sudan, Sudan, Syria); lead time impossible to meet`],
],{size:16}));
push(note(`Source sections: Modules 2.5, 2.9, 3.2; Appendix G.2, G.3, G.7.`));
push(H2(`J.3 Asia-Pacific: Singapore, Thailand and the region`));
push(T([['Colour',1300],['Triggers',8340]],[
 [`Green`,`International flight on an operator with the needed permits; Singapore slot and Air Transport Permit planned (Changi slot at least 72 hours ahead); clean screening`],
 [`Amber`,`Thailand: CAAT permits, slots and parking approval at the main Bangkok airports and Phuket, full passenger and crew details; China, India and Russian airspace (strict permit regimes, G.5); Hong Kong and Macau regime with mainland China (G.1); pets into Singapore, Japan, Australia or New Zealand (G.4)`],
 [`Red`,`Domestic leg on a foreign-registered aircraft (cabotage is closely enforced in Thailand); North Korea; payer or operator in a G.7 country (for example Myanmar, Kazakhstan); lead time impossible to meet`],
],{size:16}));
push(note(`Source sections: Modules 2.5, 2.6, 2.9; Appendix G.1, G.4, G.5, G.7.`));
push(H2(`J.4 Americas: United States, Canada and Latin America`));
push(T([['Colour',1300],['Triggers',8340]],[
 [`Green`,`International flight on a US or foreign operator holding the needed authority; whole aircraft; clean screening; US broker disclosures made (14 CFR Part 295)`],
 [`Amber`,`Foreign operator to or from the US (needs US authority); US federal excise tax when acting as principal (G.6); Canada and Latin America domestic legs reserved for local carriers; FAA security notices (for example Haiti, Central America, Colombia, Ecuador, Mexico, Panama)`],
 [`Red`,`Any US domestic leg (both airports in the US, including Alaska, Hawaii and territories): never on a non-US operator, and on any operator only after US counsel confirms Archē's position; Cuba with a US-made aircraft; Venezuela (no payments possible)`],
],{size:16}));
push(note(`Source sections: Modules 2.4, 2.5, 2.9; Appendix G.1, G.3, G.6, G.7.`));

const doc=new Document({creator:'Archē Executive',title:'Archē Executive Master Training Manual',
 styles:{default:{document:{run:{font:'Calibri',size:21,color:BLACK}}}},
 numbering:{config:[{reference:'bul',levels:[{level:0,format:LevelFormat.BULLET,text:'•',alignment:AlignmentType.LEFT,style:{paragraph:{indent:{left:360,hanging:260}},run:{color:ACC}}}]},
  ...NREFS.map(ref=>({reference:ref,levels:[{level:0,format:LevelFormat.DECIMAL,text:'%1.',alignment:AlignmentType.LEFT,style:{paragraph:{indent:{left:400,hanging:300}}}}]}))]},
 sections:[{properties:{titlePage:true,page:{margin:{top:1200,bottom:1200,left:1300,right:1300}}},
  headers:{first:new Header({children:[new Paragraph('')]}),default:new Header({children:[new Paragraph({alignment:AlignmentType.RIGHT,children:[new ImageRun({type:'png',data:LOGO,transformation:{width:95,height:53}})]})]})},
  footers:{first:new Footer({children:[new Paragraph('')]}),default:new Footer({children:[new Paragraph({alignment:AlignmentType.CENTER,children:[new TextRun({text:'Archē Executive  ·  Master Training Manual  ·  Internal  ·  ',font:'Calibri',size:16,color:MUTED}),new TextRun({children:[PageNumber.CURRENT],font:'Calibri',size:16,color:MUTED})]})]})},
  children:C}]});
Packer.toBuffer(doc).then(b=>{fs.writeFileSync(D+'/Arche_Executive_Master_Training_Manual_v3_8.docx',b);console.log('ok',QZ.length)});
