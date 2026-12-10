/* ---------- Owner to-do and trust / performance matrix on Today (Morten, 26 Oct 2026) ----------
   The portal is the Director's true source. Every step only the Director can do (SQL to run in Supabase, settings in
   Vercel or GoDaddy, details to fill in) is listed here. Steps the portal can check are ticked by themselves;
   the rest the Director ticks when done (kept in config/setup). New steps are added to OWNER_TODO with each release.
   The matrix places every member by house-rule trust (vertical) and actual results (horizontal), recalculated
   from live data on every visit, with a weekly snapshot in intel/matrix so movement over time shows. */
const OWNER_SQL = /*SQL*/{};
const OWNER_TODO = [
  {id:"uen", sev:"high", title:"Company registered: registration number (UEN) received", due:"2026-11-16",
    why:"Everything else waits for it: bank, payments, Avinode, agreements.", how:"Done 16 Nov 2026: Arche Aviation Pte. Ltd., UEN 202652508N, registered office 20 Collyer Quay, #09-01, Singapore 049319. Now do the next three steps.", check: () => true},
  {id:"apply-bank", sev:"high", title:"Apply for the business bank account (same day as the UEN)", due:"2026-11-17",
    why:"The bank's business check (KYB) can take 1 to 4 weeks; start at once.", check: () => true, how:"Done: the banking partner's business account was approved on 18 Nov 2026 and is live. Before: Apply with the UEN, company documents and director ID. Tick Ready for bookings > bank in Onboarding when the account is open."},
  {id:"card-payments", sev:"high", title:"Card payments: find a banking partner that accepts cards (priority)", due:"2026-12-08",
    why:"Morten, 1 Dec 2026: \"Credit cards are an important issues to be fixed.\" Archē never gives a client credit, so until cards work every cost must be paid in advance by bank transfer, including the estimate for costs during the trip; a card hold would cover those costs instead. Card payments were refused on 19 Nov and the other banking partner's card acceptance is on a waitlist. Card schemes and processors treat private charter as high risk (large amounts, card not present); one large processor's restricted-business list names international charter.",
    how:"Shortlist of 1 Dec 2026 (project note arche/card-acquirers-2026-12-01.md); enquiry drafts for the five first choices are in your Outlook Drafts, with the same questions so the answers can be compared. 1) Send the two drafts to the Singapore banks: card acceptance with payment links (3D Secure), and at one bank card payments by phone; that bank wants its business account with it and may ask for a security deposit. 2) At the same time send the draft to the charge card company for a direct merchant account (some premium clients pay with it). 3) Send the draft to the travel merchant account specialist; the same text fits the contact forms of the other travel acquirers on the shortlist. 4) Send the draft to the business aviation payment specialist, which first has to confirm it takes a company registered in Singapore. 5) Keep every answer in writing in the Finance folder (Agreements) and compare: charter broker as agent accepted, fees, settlement days, reserve or rolling hold, chargeback rules, card hold up to 72 hours after the trip, USD settlement. 6) When one says yes: the portal switch PAY_CARDS is turned on, the card fee (3.6% today) is checked against its price, and manual, Help and terms are updated together."},
  {id:"apply-payments", sev:"high", title:"Client payments: banking partner confirms the model (payment request chosen 1 Dec 2026)", due:"2026-12-03",
    why:"Decided by Morten on 1 Dec 2026: clients pay by bank transfer through a payment request from our banking partner; cards and the card hold wait until a banking partner accepts cards. Launch blocker 9.",
    how:"Done (Morten's confirmation, 3 Dec 2026): our banking partner accepted the model as described in the application (private jet charter broker acting as agent: clients pay the charter price in, we pay the operator out) and the account is live. Counsel's view on the payment licence is in the Counsel step.", check: () => true},
  {id:"bp2-docs", sev:"high", title:"Second banking partner: send the account opening email with the documents", due:"2026-12-04",
    why:"The second banking partner takes a month or more to open the account, and its merchant services team assesses card acceptance only after that (its account manager, 1 Dec 2026). A second banking partner and the long-term card route.", how:"The reply to its account manager is in your Outlook Drafts. Attach the five files in the Final versions folder for this account opening (3 Dec 2026) and your specimen signature (sign a blank sheet, photo as JPEG), then send."},
  {id:"twofa", sev:"high", title:"Two-step sign-in on Supabase, GitHub, Resend, Anthropic and the mailboxes", due:"2026-12-05",
    why:"Was launch blocker 5, closed 6 Dec 2026.", check: () => true, how:"Done 6 Dec 2026: GitHub, Supabase, Resend, Vercel and Microsoft 365 (security defaults on). Anthropic follows in its own step (anthropic-login). Before: Turn on two-step sign-in (authenticator app or passkey) in each account's security settings; for the mailboxes in Microsoft 365 for every user. Tell Claude when done to close the blocker."},
  {id:"bp-sourcing", sev:"med", title:"Business plan: add the operator sourcing line", due:"2026-12-05",
    why:"Agreed 2 Dec 2026: operators are found on Avinode and checked against the audit registries and our standard before every booking.", how:"Open this chat in the desktop app on your Mac (the plan is only in Final versions there) and ask Claude to add the line; the old copy goes to Archive."},
  {id:"dpa", sev:"high", title:"Processor agreements accepted and a copy saved", due:"2026-12-08",
    why:"Was launch blocker 6, closed 6 Dec 2026: Vercel (Pro), Supabase (region ap-southeast-2), Resend, Anthropic, GitHub and Microsoft 365 (policy A6).", check: () => true, how:"Done 6 Dec 2026: all six agreements saved in Final versions/DPAs. Before: Accept each provider's data processing agreement in its settings or download the signed copy; save all in the Finance folder (Agreements)."},
  {id:"eu-uk-rep", sev:"med", title:"EU and UK representatives: appoint, or record the decision not to", due:"2026-12-08",
    why:"Was launch blocker 8, closed 6 Dec 2026 (policy Part C).", check: () => true, how:"Done 6 Dec 2026: decision not to appoint signed (Final versions/Arche_EU_UK_Representative_Decision_signed_2026-12-06.pdf). Before: Read policy Part C with Claude; either appoint a representative service and name it in the Privacy notice, or sign off the recorded decision."},
  {id:"avinode-training", sev:"med", title:"Avinode training with Avinode (you, the other owner and the first broker)", due:"2026-12-08",
    why:"Tuesday 8 Dec. Answers decide what we build next for quotes (operators asked, missing items, the API).", how:"Ask: does an aircraft with no insurance entered fall out of the insurance filter; can operators be asked to keep insurance and audit fields current; is there a message length limit; can a search open from a link with the route filled in; what the API costs and from which plan; the Request to Book and hold."},
  {id:"counsel", sev:"med", title:"Counsel review after launch: terms of business, Data Protection Policy and the payment licence question", due:"2026-12-31",
    why:"Launch blockers 4 and 9 were closed on the Director's approval on 4 Dec 2026 (\"I approve them myself now\"); counsel's review follows after launch, as a check on the terms, the policy and whether passing client money to operators needs a Singapore payment licence.", how:"Send counsel the terms of business (charter confirmation Part B), docs/DATA-PROTECTION-POLICY.md and the payment question; save the answers in the Finance folder (Agreements) and tell Claude what changes, if any."},
  {id:"di-agreement", sev:"med", title:"Data intermediary agreement with the Navoryx company signed", due:"2026-12-10",
    why:"Was launch blocker 7, closed 6 Dec 2026 (policy Part D).", check: () => true, how:"Done 6 Dec 2026: signed for both sides (Final versions/Arche_Data_Intermediary_Agreement_Navoryx_signed_2026-12-06.pdf). Before: Ask Claude to draft it from Part D; sign for both sides."},
  {id:"live-test", sev:"high", title:"Full test booking on the live portal", due:"2026-12-11",
    why:"Rehearsal of the real flow before the first client.", how:"A broker on the team, you as Director: enquiry, Avinode request and quote, authorisation, confirmation, payment request (test payment), flight followed to the last landing and follow-up. Delete the test trip afterwards (Remove example data)."},
  {id:"launch-go", sev:"high", title:"Launch go or no-go", due:"2026-12-06",
    why:"Launch target was 15 December 2026; launched early.", check: () => true, how:"Done 6 Dec 2026: every launch blocker closed, last full audit run with an independent reviewer, launch rehearsal READY with the real phone number; Morten said \"release\". Before: Every launch blocker closed (check_site), Ready for bookings all ticked in Onboarding, launch rehearsal READY with the real phone number."},
  {id:"launch-day", sev:"high", title:"Launch day: switch the website on", due:"2026-12-06",
    why:"The steps in docs/LAUNCH-BLOCKERS.md (launch-day order).", check: () => true, how:"Done 6 Dec 2026: released (3d93418); the website is open to search engines; archeaviation.com is the main address (www goes to it); GoDaddy records updated to Vercel's new values; sitemap submitted in Google Search Console (Success, 78 pages) and indexing asked for the home, contact and services pages. Before: Delete test enquiries and records (blocker 10), set PREVIEW off and LAUNCHED on with Claude, release, check the live site and the portal; submit the sitemap in Google Search Console."},
  {id:"ready-bookings", sev:"high", title:"Ready for bookings: all four ticks in Onboarding", due:"2026-12-08",
    why:"The website is live (6 Dec 2026). No trip can be sent for authorisation, approved or issued until company, bank, client payments and Avinode are ticked in Onboarding > Ready for bookings (the launch gate, also checked by the database).", check: () => typeof intakeReady === "function" ? intakeReady() : null,
    how:"Onboarding > Ready for bookings: tick each of the four once it is true. The step ticks itself when all four are ticked. Do it before the first real quote."},
  {id:"citi-call", sev:"high", title:"Citi call: card acceptance", due:"2026-12-09",
    why:"Card payments are the open priority (card-payments step). Wednesday 9 Dec, 10:30 to 11:30 Singapore time (03:30 to 04:30 Danish time); placeholder in your Outlook calendar.",
    how:"Ask: card acceptance for private jet charter as the client's agent; payment links with 3D Secure; card hold (pre-authorisation) for costs during the trip; settlement currency (USD); fees and reserve; how long onboarding takes and what they need. Tell Claude the answers; the card-payments step and the shortlist are updated from them."},
  {id:"search-console", sev:"med", title:"Google Search Console: check the pages are indexed", due:"2026-12-20",
    why:"The sitemap was submitted on 6 Dec 2026 (78 pages). Google reads the pages over one to three weeks.",
    how:"search.google.com/search-console > archeaviation.com > Indexing > Pages: the number indexed should rise from 1 towards 78. Send Claude a screenshot of any page listed as not indexed with its reason. Then add the site to Bing Webmaster Tools (it can import from Search Console)."},
  {id:"avinode-seats", sev:"low", title:"Avinode users: decide before a fourth broker starts", due:"2026-12-15", later:true,
    why:"The Starter plan allows three users (you, the other owner and the first broker); each extra user is USD 118 a month.", how:"Add a user or move to a higher plan when the next broker is signed."},
  {id:"apply-avinode", sev:"high", title:"Join Avinode (registration, agreement, KYB about 2 weeks)", due:"2026-11-17", check: () => true,
    why:"No access until every step is done: registration form, membership agreement, company check (KYB, about 2 weeks after submitting), invoice, payment. Submitting the KYB on 17 Nov gives access around 1 Dec, the launch date: do not wait. Offer from Avinode (Brenton Melville, APAC, 26 Oct 2026): Starter Broker USD 740 a month with 1 user, USD 118 a month per extra user, white-label web app USD 500 a month; 6 months prepaid (USD 4,440 for one user, USD 5,148 with a second).",
    how:"1) Fill in avinode.com/registration-new-company and tell Brenton it is done. 2) Sign the membership agreement. 3) Submit the KYB with the documents on Avinode's KYB list (company registration, directors, shareholders, IDs, proof of address) as soon as the UEN and company papers arrive. 4) Pay the invoice. 5) Onboarding and training. Tell Brenton you aim for access before 1 Dec (he plans to follow up mid-December). Decide later on the white-label web app. Tick Ready for bookings > Avinode in Onboarding when active."},
  {id:"dpo-bizfile", sev:"high", title:"Data Protection Officer filed on BizFile+", due:"2026-11-18",
    why:"Singapore's PDPA requires the DPO's business contact on ACRA's register; it was website launch blocker 3 (docs/LAUNCH-BLOCKERS.md).",
    how:"Done: the company information on the CorporateServices.com dashboard lists Morten Schalls Joergensen as DPO from 16 Nov 2026 (filed by the corporate secretary with the incorporation; seen 17 Nov 2026; ACRA confirmation asked from the corporate secretary). Launch blocker 3 is closed.", check: () => true},
  {id:"acra-ar", sev:"med", title:"ACRA annual return for the year ending 30 June 2027", due:"2028-01-31", later:true,
    why:"Every Singapore company files an annual return with ACRA within 7 months after its financial year end, even if dormant (ACRA welcome letter, 9 Dec 2026). Our first year ends 30 June 2027, so the deadline is 31 January 2028. It is separate from the corporate tax return to IRAS.", how:"1. Close the year in Books and have the accountant prepare the financial statements. 2. As a foreign director you cannot file on BizFile yourself: the corporate secretary (CorporateServices.com) files it; the first-year fee already includes the ACRA annual return fee. 3. Keep the filing confirmation in Drive, Year end (for the accountant)."},
  {id:"acra-changes", sev:"low", title:"ACRA: file every change on time (through the corporate secretary)", later:true,
    why:"ACRA requires: a change of registrable controllers, or of the nominee director or a nominee shareholder, filed within 2 business days; a new registered office within 14 calendar days (ACRA welcome letter, 9 Dec 2026). Today Morten holds 100% and the corporate secretary provides the nominee director.", how:"Before any change (shares to another person or company, a new nominee director, a new office address), tell the corporate secretary the same day so they file it on BizFile in time. Keep the company bank accounts and the phone line for Archē only, never for other people or companies."},
  {id:"acra-dtp", sev:"low", title:"Optional: ACRA's free Directors Training Programme", later:true,
    why:"ACRA recommends it to new directors: the duties of a director in short case studies and quizzes.", how:"Take the free online course on ACRA's website when there is an hour to spare; tick here when done."},
  {id:"anthropic-login", sev:"med", title:"Anthropic console: sign in with msj@archeaviation.com, then remove the Gmail login", due:"2026-12-13",
    why:"The console that runs the portal's AI checks is in the name of Arche Aviation Pte. Ltd. but is still reached with a Gmail login that has no two-step sign-in. An invitation to msj@archeaviation.com is pending (6 Dec 2026); Morten launched before it arrived.", how:"1. Accept the invitation from Anthropic in the msj@archeaviation.com inbox (check Junk). 2. Sign in at platform.claude.com with that address. 3. Settings, Members: remove mortenschalls@gmail.com or set it to the lowest role. The API key in Vercel stays as it is."},
  {id:"24-7-desk", sev:"med", title:"Singapore number answered at any hour (24/7 desk)", due:"2026-12-31",
    why:"The number +65 6817 7923 works for calls in and WhatsApp Business (tested 6 Dec 2026). Until someone answers at any hour, the website shows phone hours every day, 09:00 to 18:00 Singapore time (Morten, 9 Dec 2026, the same as WhatsApp Business) and no \"24/7\" (Morten, 6 Dec 2026). Not a launch blocker.", how:"1. SipTel: get calls out working and call forwarding set (asked the phone provider 4 Dec). 2. Decide who answers outside office hours: forwarding to a second phone, or a second SipTel user. 3. Test a call at night. 4. Tell Claude: set DESK_24_7 = True in apps/website/company.py, which brings back the 24/7 wording, and update the intro deck's last slide."},
  {id:"insurance-quote", sev:"med", title:"Ask for a broker insurance quote", due:"2026-11-21",
    why:"Insurance follows 1 to 3 months after launch; knowing the price and conditions now avoids surprises.", how:"Ask a broker for professional liability and non-owned aircraft liability. When bound, tick it in Onboarding and tell signed brokers in writing (the agreement's Insurance clause)."},
  {id:"payments-live", sev:"high", title:"Client payments working: one test payment end to end", due:"2026-12-05",
    why:"The first client must be able to pay on day one.", how:"With the banking partner that said yes, create a payment request for SGD 1 with the reference TEST-PAY and pay it from your private account; check it arrives, that the request page shows no card option, and that the reference reaches Books. Refund it. Then tick client payments in Onboarding > Ready for bookings."},
  {id:"group1", sev:"med", title:"Sign group 1: 3 to 5 brokers (two brokers are on the team)", due:"2026-12-15",
    why:"Launch target 15 December 2026. Candidates can finish the academy and assessment before the company is ready.", how:"Onboarding: complete the checklists, send agreements, countersign, issue the packages; bookings open when Ready for bookings is all ticked."},
  {id:"aca", sev:"low", title:"Apply for Air Charter Association membership", due:"2026-12-15", later:true,
    why:"Its Seal of Accreditation is what peers show clients.", how:"Apply after launch with the company documents and references."},
  {id:"op-ratings", sev:"low", title:"Subscribe to operator safety ratings (Wyvern or ARGUS)", due:"2026-12-15", later:true,
    why:"Peers check every operator against these ratings.", how:"Choose one; record the rating on each trip."},
  {id:"company", sev:"high", due:"2026-12-04", title:"Fill in the company details",
    why:"The agreement, email signature, confirmations and privacy notice use them. Agreements cannot be sent until they are in.",
    how:"Settings > Company details: legal name, registered address, bookings email (contact@archeaviation.com) and privacy email (privacy@archeaviation.com) are filled in already; add the UEN (202652508N), signatory name (Morten Schalls Joergensen) and title (Director), then press Save company details. The step ticks itself when all six fields are filled.", view:"settings",
    check: () => { const c = S.company || {}; return ["reg","address","email","privacy","signName","signTitle"].every(k => String(c[k] || "").trim()); }},
  {id:"sql-0006", sev:"high", title:"Run SQL: supplier quotes (0006)", sql:"0006", table:"rfqs",
    why:"Brokers request, compare and award quotes from FBOs, caterers and hotels in Supplier quotes (someone else awards their own request).", how:"Supabase > SQL Editor > New query > paste > Run. Safe to run twice."},
  {id:"sql-0007", sev:"high", title:"Run SQL: academy progress (0007)", sql:"0007", table:"academy_progress",
    why:"Saves each person's academy progress on their portal login, which you see when you assess them.", how:"Supabase > SQL Editor > New query > paste > Run. Safe to run twice."},
  {id:"sql-0008", sev:"high", title:"Run SQL: enquiry pool (0008)", sql:"0008", table:"enquiry_pool",
    why:"Charter enquiries reach you first, then go to brokers first come, first served.", how:"Supabase > SQL Editor > New query > paste > Run. Safe to run twice."},
  {id:"sql-0009", sev:"high", title:"Run SQL: agreements signed in the portal (0009)", sql:"0009", table:"agreements",
    why:"Brokers sign their agreement in the portal; you countersign there.", how:"Supabase > SQL Editor > New query > paste > Run. Safe to run twice."},
  {id:"sql-0010", sev:"high", title:"Run SQL: trust and performance history (0010)", sql:"0010", table:"member_scores",
    why:"Keeps every weekly snapshot of the matrix for good, readable by the Director only. Until it runs, weeks are held safely and move across by themselves.", how:"Supabase > SQL Editor > New query > paste > Run. Safe to run twice."},
  {id:"sql-0011", sev:"high", title:"Run SQL: supervised steps (0011)", sql:"0011", table:"step_requests",
    why:"Lets supervised members ask for your OK on each step, and you approve or send back on Today. Until it runs, nothing is held back.", how:"Supabase > SQL Editor > New query > paste > Run. Safe to run twice."},
  {id:"sql-0012", sev:"med", title:"Run SQL: supervisor rights (0012), after 0011", sql:"0012", after:"sql-0011", rpc:"has_right",
    why:"Lets the members you choose supervise steps, assess new people or approve bookings. Before it runs, ticking a right has no effect.", how:"Supabase > SQL Editor > New query > paste > Run. Safe to run twice. The portal ticks this by itself once it has run."},
  {id:"sql-0013", sev:"high", title:"Run SQL: alerts (0013)", sql:"0013", table:"alert_settings",
    why:"Keeps who receives alerts, on which number, for what. Director only.", how:"Supabase > SQL Editor > New query > paste > Run. Then add yourself in Team > Alerts."},
  {id:"sql-0014", sev:"high", title:"Run SQL: alerts on phones and the 2-minute check (0014)", sql:"0014", table:"push_subs",
    why:"Stores which phones receive alerts, and makes Supabase run the alert check every 2 minutes so alerts repeat until someone acts.", how:"Supabase > SQL Editor > New query > paste > Run. Safe to run twice."},
  {id:"alerts-server", sev:"high", title:"Give the alert sender its keys in Vercel",
    why:"The alert check runs on the portal's server and needs the Supabase server key to see what is waiting.",
    how:"Supabase > Project Settings > API keys: copy the secret (server) key. Vercel > portal project > Settings > Environment Variables: add SUPABASE_SECRET_KEY with it, and SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY if they are not there. Redeploy. Never paste the key in chat.",
    check: async () => { try { const r = await fetch("/api/alerts?status=1"); if (!r.ok) return null; return !!(await r.json()).ready; } catch(e){ return null; } }},
  {id:"alerts-email", sev:"med", title:"Free email alerts: Resend account",
    why:"Email copies of alerts, free up to 100 a day. Without it, alerts still come as phone push.",
    how:"Sign up at resend.com with msj@archeaviation.com (free plan). API Keys > Create API key. Vercel > portal project > Environment Variables: RESEND_API_KEY. Redeploy. Until the archeaviation.com domain is added in Resend, alerts can only go to the email you signed up with.",
    check: async () => { try { const r = await fetch("/api/alerts?status=1"); if (!r.ok) return null; const j = await r.json(); return j.ready ? !!j.email : null; } catch(e){ return null; } }},
  {id:"alerts-phone", sev:"med", title:"Turn on alerts on your phone",
    why:"Phone alerts are free and arrive even when the portal is closed.",
    how:"iPhone: open portal.archeaviation.com in Safari, tap Share > Add to Home Screen, open Archē from the Home Screen and sign in. Then Team > Alerts > Turn on alerts on this device, and Send a test alert. Add yourself in Alerts with msj@archeaviation.com as email and your SMS number for later."},
  {id:"sql-0015", sev:"high", title:"Run SQL: assessments (0015)", sql:"0015", table:"assessments",
    why:"Keeps the qualification checklist for each candidate, seen only by the Director and assessors. Agreements wait for a complete checklist.", how:"Supabase > SQL Editor > New query > paste > Run. Safe to run twice."},
  {id:"sql-0016", sev:"med", title:"Run SQL: supervisor reward (0016)", sql:"0016",
    why:"Lets a supervisor see the bookings that pay them a supervision share on their commission page.", how:"Supabase > SQL Editor > New query > paste > Run. Safe to run twice. Mark as done once it has run."},
  {id:"sql-0017", sev:"high", title:"Run SQL: website statistics (0017)", sql:"0017", table:"site_events",
    why:"Counts website visits without cookies, shows where enquiries come from, and lets brokers see when an organisation opens its website link. Needed for the Website page.", how:"Supabase > SQL Editor > New query > paste > Run. Safe to run twice."},
  {id:"sql-0018", sev:"high", title:"Run SQL: sanctions screening log (0018)", sql:"0018", table:"screen_log",
    why:"Keeps a record of every sanctions screening of a trip (who, when, which lists, the result) that nobody can change afterwards, and makes the private storage for the sanctions lists. Trip checks and the screening work without it, but the record is not kept until it runs.", how:"Supabase > SQL Editor > New query > paste > Run. Safe to run twice."},
  {id:"sql-0020", sev:"high", title:"Run SQL: live training (0020)", sql:"0020",
    check: async () => { try { const {error} = await window.__sb.rpc("live_allowed", {p_topic: "train:none"}); if (!error) return true; return /PGRST202|not find the function|does not exist|42883/i.test((error.code || "") + " " + (error.message || "")) ? false : null; } catch(e){ return null; } },
    why:"Lets you share your screen live with members you choose (Training → Live training). Only you and the chosen members can join, and only until the session ends. Without it, sharing cannot connect. This step ticks itself once the SQL has run.", how:"Supabase > SQL Editor > New query > paste > Run. Safe to run twice."},
  {id:"sql-0031", sev:"high", title:"Run SQL: weekly briefing and empty-leg alerts (0031)", sql:"0031",
    check: async () => { try { const {error} = await window.__sb.rpc("briefing_ready"); if (!error) return true; return /PGRST202|not find the function|does not exist|42883/i.test((error.code || "") + " " + (error.message || "")) ? false : null; } catch(e){ return null; } },
    why:"Opens the weekly briefing (7 Dec 2026): your draft each week from the change log, with three checked quotes to pick from, sent only when you press Send, and the read log of who has read it. Also keeps the record of every empty-leg alert email a broker sends (the leg and who sent it, never email addresses). This step ticks itself once the SQL has run.", how:"Supabase > SQL Editor > New query > paste > Run. Safe to run twice."},
  {id:"sql-0030", sev:"high", title:"Run SQL: partners and their introductions (0030)", sql:"0030",
    check: async () => { try { const {error} = await window.__sb.rpc("partners_ready"); if (!error) return true; return /PGRST202|not find the function|does not exist|42883/i.test((error.code || "") + " " + (error.message || "")) ? false : null; } catch(e){ return null; } },
    why:"Opens Partners (7 Dec 2026): partner companies, their users, every introduction with its own Introduction ID, and the payments you record. Partners never get a portal profile, so they see nothing of the portal. In Books, a share that becomes payable posts by itself to Introducer and partner fees, and a payment you record clears it. This step ticks itself once the SQL has run.", how:"Supabase > SQL Editor > New query > paste > Run. Safe to run twice."},
  {id:"sql-0029", sev:"high", title:"Run SQL: refunds and the trip estimate in Books (0029)", sql:"0029",
    why:"Clients now pay costs expected during the trip as an estimate in the balance, settled after the trip with a refund or a further payment (1 Dec 2026). After this, each refund posts in Books by itself, and the Archē fee is not booked while an estimate or its refund is still open.", how:"Supabase > SQL Editor > New query > paste > Run. Safe to run twice. Mark as done once it has run."},
  {id:"sql-0028", sev:"high", title:"Run SQL: stored files seen only by those who need them (0028)", sql:"0028",
    check: async () => { try { const {data, error} = await window.__sb.rpc("files_private"); if (!error) return data === true; return /PGRST202|not find the function|does not exist|42883/i.test((error.code || "") + " " + (error.message || "")) ? false : null; } catch(e){ return null; } },
    why:"Today every portal member can open every stored file. After this a broker opens only their own uploads and the files of their own trips; record files are for you and mandated staff; investor files for you alone (review of 25 Nov 2026). This step ticks itself once the SQL has run.", how:"Supabase > SQL Editor > New query > paste > Run. Safe to run twice."},
  {id:"sql-0027", sev:"high", title:"Run SQL: launch gate in the database (0027)", sql:"0027",
    check: async () => { try { const {error} = await window.__sb.rpc("intake_ready"); if (!error) return true; return /PGRST202|not find the function|does not exist|42883/i.test((error.code || "") + " " + (error.message || "")) ? false : null; } catch(e){ return null; } },
    why:"Makes the database itself refuse sending a trip for authorisation, approving and issuing until company, bank, client payments and Avinode are ticked in Onboarding > Ready for bookings (Morten, 25 Nov 2026). The portal already stops these steps on screen. This step ticks itself once the SQL has run.", how:"Supabase > SQL Editor > New query > paste > Run. Safe to run twice."},
  {id:"sql-0022", sev:"med", title:"Run SQL: academy recorded voices (0022)", sql:"0022",
    why:"Lets everyone signed in listen to the academy's recorded narration (Isabella and Fable) and keeps it private: no public links. Without it the academy falls back to the device's own voice.", how:"Supabase > SQL Editor > New query > paste > Run. Safe to run twice. Then mark this done."},
  {id:"sql-0021", sev:"med", title:"Run SQL: joining history (0021)", sql:"0021",
    why:"Adds each person's full sign-in history to their joining log (Team > Invite someone to join > Log): when the account was created, when they opened the invitation and set a password, and every day they signed in. Only the portal's server can read it. Without it the log shows the other records only.", how:"Supabase > SQL Editor > New query > paste > Run. Safe to run twice. Then mark this done."},
  {id:"sql-0019", sev:"med", title:"Run SQL: empty-leg alert sign-ups (0019)", sql:"0019",
    why:"The home page now has an empty-leg alert sign-up and the quote form asks two optional questions. Until this runs, alert sign-ups are refused by the database (quotes and call-backs still arrive). It also lets staff delete a sign-up at once when someone unsubscribes.", how:"Supabase > SQL Editor > New query > paste > Run. Safe to run twice. Then mark this done."},
  {id:"screen-job", sev:"high", title:"Load the sanctions lists: run the screen job once",
    why:"The name check in trips and Operations reads the UN, US, EU and UK lists that this job loads. Until it has run, screening says the lists are not loaded. After the first run it repeats every morning at 06:41 Bangkok by itself.", how:"GitHub > MortenSchalls/arche-platform > Actions > Portal jobs > Run workflow > Job: screen > Run workflow. It takes a few minutes and uses no AI.",
    check: async () => { try { const {data, error} = await window.__sb.from("intel").select("value").eq("key", "screen").maybeSingle(); if (error) return null; return !!(data && data.value && data.value.lastRun); } catch(e){ return null; } }},
  {id:"regimes-job", sev:"med", title:"Start the sanctions programme watch: run the regimes job once",
    why:"Watches the official lists each Monday and asks you to review the list of excluded places when a sanctions programme starts or ends. Team > Sanctions watch shows it.", how:"GitHub > Actions > Portal jobs > Run workflow > Job: regimes > Run workflow. Uses no AI.",
    check: async () => { try { const {data, error} = await window.__sb.from("intel").select("value").eq("key", "sanctions-regimes").maybeSingle(); if (error) return null; return !!(data && data.value && data.value.baseline); } catch(e){ return null; } }},
  {id:"search-console", sev:"med", due:"2026-11-28", title:"Google Search Console for archeaviation.com",
    why:"Free, no cookies. Shows which Google searches show the site, how often people click, your position, and any errors Google finds.",
    how:"Verified 26 Oct 2026 (keep the google-site-verification TXT record in GoDaddy). If Google ever offers to connect GoDaddy automatically with \"Gmail Setup\", press Cancel: it can remove Microsoft 365 email. Original steps: search.google.com/search-console > Add property > Domain > archeaviation.com, Instructions for: Any DNS provider. Google shows a TXT record: GoDaddy > DNS > Add > TXT, name @, paste the value, save; then press Verify (can take an hour). After launch day: Sitemaps > add sitemap.xml. Use your msj@archeaviation.com Google login or create one for it."},
  {id:"bing", sev:"low", due:"2026-12-08", later:true, title:"Bing Webmaster Tools (feeds Bing, Copilot and ChatGPT search)",
    why:"A second search engine and the AI assistants that use it, with no extra work.",
    how:"bing.com/webmasters > Sign in > Import from Google Search Console. Done once Search Console is verified and the site is public."},
  {id:"email-dns", sev:"med", due:"2026-12-05", title:"Email safety records for archeaviation.com (SPF, DKIM, DMARC)",
    why:"Without them, emails from @archeaviation.com addresses land in spam or are refused.",
    how:"Microsoft 365 from GoDaddy sets the mail records itself for a domain at GoDaddy; check GoDaddy > DNS has one SPF record (TXT starting v=spf1) and that DKIM is on in Email & Office. Then add DMARC: TXT, name _dmarc, value v=DMARC1; p=none; rua=mailto:operations@archeaviation.com (move to p=quarantine after a month of clean reports). Leave the Resend records under send. untouched. If this is already done, press Mark as done."},
  {id:"smtp", sev:"low", due:"2026-12-05", title:"Sign-in emails sent from archeaviation.com",
    why:"Supabase's built-in mail sends only a few emails an hour and comes from a Supabase address.",
    how:"Supabase > Authentication > Emails > SMTP settings: enter your email provider's SMTP details. Do it after the email safety records. Invitations and password links already go out from archeaviation.com through the portal; this covers the rest of Supabase's own sign-in emails. If this is already done, press Mark as done."},
  {id:"sandy", sev:"low", title:"Remove the old portal address from Supabase",
    why:"portal.archeaviation.com is now the only address brokers use.",
    how:"Supabase > Authentication > URL Configuration > Redirect URLs: delete https://arche-platform-sandy.vercel.app/**."},
  {id:"ai", sev:"low", title:"Switch on the portal AI (when you decide)", later:true,
    why:"The Assistant, trip co-pilot, roleplay lab and briefing need it. Until then they say the AI is not switched on.",
    how:"console.anthropic.com: add credit with a monthly limit and create a key. Vercel > portal project > Settings > Environment Variables: ANTHROPIC_API_KEY (and SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY if missing), then redeploy.",
    check: async () => { try { const r = await fetch("/api/ai", {method:"GET"}); if (!r.ok) return null; return !!(await r.json()).configured; } catch(e){ return null; } }},
  {id:"sms-service", sev:"med", title:"SMS service for alerts",
    why:"Alerts reach you by SMS. The portal needs an SMS service account to send them; a few US cents or baht per message.",
    how:"Choose an SMS service that delivers to Thai numbers (for example Twilio, or a Thai provider such as ThaiBulkSMS) and register a sender name. Enter its key yourself in Supabase, then ask Claude to connect sending. Never send the key in chat."},
  {id:"wa-official", sev:"low", title:"Official WhatsApp number for alerts", later:true,
    why:"Alerts by WhatsApp go out from the company's official number, which Meta must verify first.",
    how:"Now that the company is registered (16 Nov 2026): Meta Business verification, a WhatsApp Business Platform number, and an approved alert message template. Then enter the number in Team > Alerts and ask Claude to connect sending."},
  {id:"accounts", sev:"low", title:"Company WhatsApp Business, LINE and WeChat accounts", later:true,
    why:"Brokers use only company accounts with clients (Standards of Conduct).",
    how:"Now that the company is registered (16 Nov 2026): open the three business accounts, then add the numbers and IDs in Settings so they show in signatures and on the website."},
  {id:"ext-academy-pay", sev:"low", title:"External broker academy: paid access by credit card before it opens", later:true,
    why:"The external academy is sold to outside brokers; nobody gets in until they have paid by card (Morten, 26 Oct 2026).",
    how:"Decide the price and the card checkout (a banking partner or card service, to be agreed). Claude then builds sign-up, card payment and access that opens only after payment, with receipts and refunds handled by the provider; no card details ever touch the portal."},
  {id:"research", sev:"low", title:"Switch on the research agent (when you want new prospects)", later:true,
    why:"New prospects come from the research agent: a Claude scheduled task twice a day, morning and afternoon, no AI key and no AI bill; every finding is checked before it goes in.",
    how:"Prospects > Research agent: tick Agent on, choose how often and the focus areas, and press Save settings."},
  {id:"launch", sev:"low", due:"2026-12-01", title:"Launch day: make the website public", later:true,
    why:"archeaviation.com stays behind Vercel's login until you switch it on.",
    how:"First ask Claude to set the Singapore phone number and the UEN on the website and run the website check (apps/website/check_site.py); it must say \"no placeholders left\". Then Vercel > website project > Settings > Deployment Protection: turn off Vercel Authentication for production. Then Google Search Console (already verified 26 Oct) > Sitemaps > enter sitemap.xml > Submit."},
  {id:"testpage", sev:"low", title:"Decide whether to keep the test page online", later:true,
    why:"portal.archeaviation.com/test.html runs the portal with example data only; useful to show people.",
    how:"Keep it, or ask Claude to remove it."}
];
const TODO_SEV = {high:"high", med:"med", low:"low"};

async function todoProbe(){
  if (S.todoProbing || (S.todoAuto && Date.now() - S.todoAuto.at < 10 * 60e3)) return;
  S.todoProbing = true; const res = {};
  for (const x of OWNER_TODO) {
    try {
      if (x.rpc && window.__sb) {
        // a function created by the SQL step: it exists if calling it does not say "not found"
        const {error} = await window.__sb.rpc(x.rpc, {r: "supervise"});
        res[x.id] = !error ? true : /PGRST202|not find the function|does not exist|42883/i.test((error.code || "") + " " + (error.message || "")) ? false : null;
      } else if (x.table && window.__sb) {
        // a normal read (not a head request): a head request gets no error text, which made missing tables look present (26 Oct 2026)
        const {error, status} = await window.__sb.from(x.table).select("*").limit(1);
        res[x.id] = !error && status >= 200 && status < 300 ? true : (status === 404 || /does not exist|PGRST205|42P01|schema cache/i.test(((error || {}).code || "") + " " + ((error || {}).message || ""))) ? false : null;
      } else if (x.check) res[x.id] = await x.check();
    } catch(e){ res[x.id] = null; }
  }
  // the first probe can run before the portal's data and database link are in, which showed finished steps as open for
  // ten minutes (found 10 Dec 2026): while any step reads as not done, look again after 20 seconds, up to five times
  S.todoProbeN = (S.todoProbeN || 0) + 1;
  const again = S.todoProbeN < 6 && (!window.__sb || Object.values(res).some(v => v === false));
  S.todoAuto = {at: again ? Date.now() - 10 * 60e3 + 20e3 : Date.now(), res}; S.todoProbing = false; render();
  if (again) setTimeout(todoProbe, 21e3);
}
function todoState(x){
  const auto = S.todoAuto && S.todoAuto.res ? S.todoAuto.res[x.id] : undefined, man = ((S.setup || {}).done || {})[x.id];
  if (auto === true) return {done:true, how:"checked by the portal"};
  if (auto === false) return {done:false};
  if (man) return {done:true, how:"ticked " + fmtT(man.at)};
  return {done:false, manual: !x.table && !x.check || auto === null};
}
// open database steps first: they take a minute and other features wait for them (27 Oct 2026)
const todoKey = x => x.sql ? "0000-" + x.sql : (x.due || "9999");
function ownerTodoPanel(){
  if (!S.isOwner || S.preview) return "";
  setTimeout(todoProbe, 0);
  const byDue = (a, b) => todoKey(a.x) < todoKey(b.x) ? -1 : todoKey(a.x) > todoKey(b.x) ? 1 : 0;
  const rows = OWNER_TODO.map(x => ({x, s: todoState(x)})).sort(byDue), open = rows.filter(r => !r.s.done), now_ = open.filter(r => !r.x.later), later = open.filter(r => r.x.later), done = rows.filter(r => r.s.done);
  const item = ({x, s}) => `<div class="flag"><span class="sev ${todoLate(x) ? "high" : TODO_SEV[x.sev]}" aria-hidden="true"></span><div style="flex:1;min-width:0"><p><b>${esc(x.title)}</b>${todoDue(x)}</p><p class="small muted">${esc(x.why)}</p><p class="small">${esc(x.how)}</p>
    ${x.sql && OWNER_SQL[x.sql] ? `<details class="small"><summary>Show the SQL</summary><pre class="mono" style="white-space:pre-wrap;overflow-wrap:anywhere;max-height:220px;overflow:auto">${esc(OWNER_SQL[x.sql])}</pre></details>` : ""}
    <div class="row" style="margin-top:6px">${x.after && !todoState(OWNER_TODO.find(y => y.id === x.after) || {}).done ? `<span class="small" style="color:var(--warn)">Run ${esc((OWNER_TODO.find(y => y.id === x.after) || {}).title || "the step before")} first.</span>` : x.sql && OWNER_SQL[x.sql] ? `<button class="btn small primary" type="button" data-todo="copy" data-id="${x.id}">Copy SQL</button>` : ""}${x.view ? `<button class="btn small" type="button" data-view="${x.view}">Open ${esc(x.view === "settings" ? "Settings" : x.view)}</button>` : ""}${s.manual ? `<button class="btn small" type="button" data-todo="done" data-id="${x.id}">Mark as done</button>` : `<span class="small muted">The portal ticks this by itself once done.</span>`}</div></div></div>`;
  return `<div class="panel" style="margin-bottom:16px" id="ownerTodo"><div class="row" style="justify-content:space-between"><h2 style="margin:0">To do for you</h2><span class="small muted">${now_.length} now · ${later.length} later · ${done.length} done</span></div>
    <p class="small muted">Steps only you can do: SQL to run, settings outside the portal, details to fill in. Run the SQL steps in number order. New steps appear here with each update.</p>
    ${now_.map(item).join("") || `<div class="empty"><p><b>Nothing to do right now.</b></p></div>`}
    ${later.length ? `<details style="margin-top:8px"${S.todoLater ? " open" : ""} data-todo-det="later"><summary class="small"><b>Later (${later.length})</b></summary>${later.map(item).join("")}</details>` : ""}
    ${done.length ? `<details style="margin-top:8px"><summary class="small muted">Done (${done.length})</summary><ul class="small" style="margin:6px 0 0;padding-left:18px">${done.map(({x, s}) => `<li>${esc(x.title)} · <span class="muted">${esc(s.how)}</span>${((S.setup || {}).done || {})[x.id] ? ` <a href="#" data-todo="undo" data-id="${x.id}">undo</a>` : ""}</li>`).join("")}</ul></details>` : ""}</div>`;
}
const todoLate = x => !!x.due && Date.parse(x.due + "T23:59:00") < Date.now();
const todoDue = x => x.due ? ` <span class="chip ${todoLate(x) ? "c-returned" : "c-review"}">${todoLate(x) ? "Overdue: " : "Due "}${esc(fmtD(x.due))}</span>` : "";
/* Today shows only a prompt; the list itself is kept in Team (Morten, 26 Oct 2026) */
function ownerTodoPrompt(){
  if (!S.isOwner || S.preview) return "";
  setTimeout(todoProbe, 0);
  const open = OWNER_TODO.filter(x => !todoState(x).done && !x.later).sort((a, b) => todoKey(a) < todoKey(b) ? -1 : 1); if (!open.length) return "";
  return `<div class="panel" style="margin-bottom:16px"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Your tasks: ${open.length} need${open.length === 1 ? "s" : ""} you</h2><button class="btn small primary" type="button" data-view="team">Open in Team</button></div>
    ${open.slice(0, 8).map(x => `<div class="flag"><span class="sev ${todoLate(x) ? "high" : TODO_SEV[x.sev]}" aria-hidden="true"></span><div><p>${esc(x.title)}${todoDue(x)}</p></div></div>`).join("")}${open.length > 8 ? `<p class="small muted">and ${open.length - 8} more in Team.</p>` : ""}</div>`;
}
async function todoAct(a, id){
  const x = OWNER_TODO.find(t => t.id === id); if (!x) return;
  if (a === "copy") { try { await navigator.clipboard.writeText(OWNER_SQL[x.sql]); toast("SQL copied. Paste it in Supabase > SQL Editor and press Run."); } catch(e){ toast("Could not copy: open Show the SQL and copy it from there."); } return; }
  const done = {...((S.setup || {}).done || {})};
  if (a === "done") done[id] = {at: now(), by: S.uid}; else if (a === "undo") delete done[id];
  try { await S.db.doc("config/setup").set({...(S.setup || {}), done}); S.setup = {...(S.setup || {}), done}; render(); } catch(e){ toast("Could not save. Try again."); }
}

/* ---------- trust / performance matrix ---------- */
const DAY = 864e5;
function mxMembers(){
  return Object.entries(S.roster || {}).filter(([id, r]) => r && r.active !== false && r.role !== "owner" && (r.role === "broker" || r.role === "ops" || r.book)).map(([id, r]) => ({id, r}));
}
const share = (ok, n) => n ? ok / n : null;
function mxScore(id){
  const t0 = Date.now(), since = t0 - 180 * DAY, trips = allTrips().filter(t => t.bid === id && Date.parse(t.d.enquiryAt || t.d.created || t.st?.updatedAt || 0) >= since);
  const conf = trips.filter(t => ["issued","clientPaid","flown"].includes(t.stage)), quoted = trips.filter(t => num(t.d.quote && t.d.quote.opPrice) || conf.includes(t) || t.stage === "cancelled");
  const conf90 = conf.filter(t => Date.parse((t.st && t.st.issuedAt) || 0) >= t0 - 90 * DAY), thr = num((S.terms || {}).threshold) || 8;
  const cyc = (typeof cycleDays === "function" ? cycleDays() : 5) * DAY;
  const fast = conf.filter(t => { const a = Date.parse(t.d.enquiryAt || t.d.created || 0), b = Date.parse((t.st && t.st.issuedAt) || 0); return a && b && b - a <= cyc; });
  const rated = trips.filter(t => t.d.rating && num(t.d.rating.broker || t.d.rating.overall) > 0);
  const P = [
    ["Win rate", 0.3, quoted.length >= 2 ? share(conf.length, quoted.length) : null, `${conf.length} of ${quoted.length} quotes booked`],
    ["Booking cycle", 0.2, conf.length ? share(fast.length, conf.length) : null, `${fast.length} of ${conf.length} booked within the cycle target`],
    ["Client rating", 0.2, rated.length ? rated.reduce((a, t) => a + num(t.d.rating.broker || t.d.rating.overall), 0) / rated.length / 5 : null, `${rated.length} rated`]
  ];
  const flown = trips.filter(t => t.stage === "flown"), ac = flown.map(t => ({t, a: (typeof acStatus === "function" ? acStatus(t) : null)})).filter(x => x.a);
  const fuOn = ac.filter(x => x.a.fu && (!x.a.due || Date.parse(x.a.fu.at) <= Date.parse(x.a.due))), due = ac.filter(x => x.a.fu || x.a.overdue);
  const low = ac.filter(x => x.a.low), sent = trips.filter(t => ["review","issued","clientPaid","flown","returned"].includes(t.stage) || (t.st && t.st.state));
  const returned = sent.filter(t => t.stage === "returned" || ((t.st && t.st.history) || []).some(h => /return/i.test(h.a || "")));
  const issued = trips.filter(t => t.st && t.st.confIssued), unsignedLate = issued.filter(t => !t.st.signed && t0 - Date.parse(t.st.confIssued.at || t.st.issuedAt || 0) > 2 * DAY);
  const m = ((S.assignRun || {}).metrics || {})[id] || {}, r = (S.roster || {})[id] || {};
  const T = [
    ["Follow-up within 24 h", 0.25, due.length ? share(fuOn.length, due.length) : null, `${fuOn.length} of ${due.length} flights followed up on time`],
    ["Rating requested", 0.15, ac.length ? share(ac.filter(x => x.a.rq).length, ac.length) : null, `${ac.filter(x => x.a.rq).length} of ${ac.length} flights`],
    ["Service recovery", 0.15, low.length ? share(low.filter(x => x.a.rec).length, low.length) : null, `${low.filter(x => x.a.rec).length} of ${low.length} low scores recovered`],
    ["Files right first time", 0.2, sent.length ? 1 - share(returned.length, sent.length) : null, `${returned.length} of ${sent.length} returned at authorisation`],
    ["Contracts signed on time", 0.1, issued.length ? 1 - share(unsignedLate.length, issued.length) : null, `${unsignedLate.length} unsigned after 48 h`],
    ["Notices confirmed", 0.1, typeof noticeScore === "function" ? noticeScore(id).v : null, typeof noticeScore === "function" ? noticeScore(id).txt : ""],
    ["Lead follow-up", 0.15, num(m.recv30) >= 3 ? 1 - Math.min(1, num(m.breaches30) / num(m.recv30)) : null, `${num(m.breaches30)} of ${num(m.recv30)} leads went cold in 30 days`]
  ];
  const agg = L => { const have = L.filter(c => c[2] !== null); const w = have.reduce((a, c) => a + c[1], 0); return {v: w ? Math.round(have.reduce((a, c) => a + c[1] * c[2], 0) / w * 100) : null, n: have.length}; };
  const p = agg(P), tr = agg(T), onb = !!r.onboarding;
  return {id, name: nm(id), role: r.role || "broker", P, T, perf: p.v, trust: tr.v, early: p.n < 2 || tr.n < 2, trips: trips.length, onb};
}
function mxQuad(x){ if (x.perf === null || x.trust === null) return "Too early to place"; return x.trust >= 60 ? (x.perf >= 60 ? "Trusted performer" : "Reliable: build volume") : (x.perf >= 60 ? "Results, rules at risk: coach" : "Review with the Director"); }
/* weekly history: one row per week in member_scores (owner only, kept for good). Until SQL 0010 has run,
   weeks wait in intel/matrix and move across by themselves once the table exists. */
async function mxLoad(){
  if (S.mxLoading || S.mxHist) return; S.mxLoading = true;
  let weeks = [], table = false;
  try { const q = await S.db.collection("scores").get(); weeks = q.docs.map(d => d.data()); table = true; } catch(e){}
  let pend = []; try { const d = await S.db.doc("intel/matrix").get(); pend = d.exists ? (d.data().weeks || []) : []; } catch(e){}
  if (table && pend.length) { try { for (const w of pend) if (!weeks.some(x => x.at === w.at)) { await S.db.doc("scores/" + w.at).set(w); weeks.push(w); } await S.db.doc("intel/matrix").set({weeks: [], movedAt: now()}); pend = []; } catch(e){} }
  S.mxTable = table; S.mxHist = {weeks: [...weeks, ...pend.filter(w => !weeks.some(x => x.at === w.at))].sort((a, b) => a.at < b.at ? -1 : 1)}; S.mxLoading = false; render();
}
const MX_BOOT = Date.now();
async function mxSnapshot(rows){
  // wait until every member's trips have loaded (15 s after opening), and never store an empty week
  if (!S.isOwner || S.preview || S.mxSaved || !S.mxHist || Date.now() - MX_BOOT < 15000) return;
  if (!rows.some(x => x.perf !== null && x.trust !== null)) return;
  S.mxSaved = true;
  const wk = new Date().toISOString().slice(0, 10), hist = S.mxHist.weeks || [];
  if (hist.length && Date.now() - Date.parse(hist[hist.length - 1].at) < 7 * DAY) return;
  const w = {at: wk, pts: rows.filter(x => x.perf !== null && x.trust !== null).map(x => ({id: x.id, n: x.name, p: x.perf, t: x.trust}))};
  try {
    if (S.mxTable) await S.db.doc("scores/" + wk).set(w);
    else { let pend = []; try { const d = await S.db.doc("intel/matrix").get(); pend = d.exists ? (d.data().weeks || []) : []; } catch(e){} await S.db.doc("intel/matrix").set({weeks: [...pend, w]}); }
    S.mxHist = {weeks: [...hist, w]};
  } catch(e){}
}
function trustMatrix(){
  if (!S.isOwner || S.preview) return "";
  const rows = mxMembers().map(({id}) => mxScore(id));
  setTimeout(() => S.mxHist ? mxSnapshot(rows) : mxLoad(), 0);
  const old = ((S.mxHist && S.mxHist.weeks) || []).filter(w => Date.now() - Date.parse(w.at) >= 25 * DAY).pop();
  const narrow = (window.innerWidth || 1000) < 600, W = narrow ? 360 : 640, H = narrow ? 360 : 440, L = 40, R = 12, T = 12, B = 40, pw = W - L - R, ph = H - T - B;
  const X = v => L + pw * v / 100, Y = v => T + ph * (1 - v / 100);
  const placed = rows.map(x => ({...x, px: x.perf === null ? 50 : x.perf, py: x.trust === null ? 50 : x.trust}));
  const quads = [[60, 100, 60, 100, "Trusted performers"], [0, 60, 60, 100, "Reliable: build volume"], [60, 100, 0, 60, "Results, rules at risk"], [0, 60, 0, 60, "Review with the Director"]];
  const svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Trust and performance matrix of ${rows.length} members" style="width:100%;max-width:720px;height:auto;display:block;margin:8px auto 0">
    ${quads.map(([x0, x1, y0, y1, l], i) => `<rect x="${X(x0)}" y="${Y(y1)}" width="${X(x1) - X(x0)}" height="${Y(y0) - Y(y1)}" fill="var(--${i === 0 ? "ok" : i === 3 ? "bad" : "line"})" opacity="${i === 0 || i === 3 ? 0.08 : 0.25}"/><text x="${i % 2 === 0 ? X(x1) - 6 : X(x0) + 6}" y="${Y(y1) + 16}" text-anchor="${i % 2 === 0 ? "end" : "start"}" font-size="${narrow ? 10 : 12}" fill="var(--muted)">${l}</text>`).join("")}
    <line x1="${X(60)}" y1="${T}" x2="${X(60)}" y2="${T + ph}" stroke="var(--line)" stroke-dasharray="4 4"/><line x1="${L}" y1="${Y(60)}" x2="${L + pw}" y2="${Y(60)}" stroke="var(--line)" stroke-dasharray="4 4"/>
    <rect x="${L}" y="${T}" width="${pw}" height="${ph}" fill="none" stroke="var(--line)"/>
    ${(narrow ? [0, 100] : [0, 50, 100]).map(v => `<text x="${X(v)}" y="${T + ph + 16}" text-anchor="middle" font-size="11" fill="var(--muted)">${v}</text><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="var(--muted)">${v}</text>`).join("")}
    <text x="${L + pw / 2}" y="${H - 6}" text-anchor="middle" font-size="12" fill="var(--text)">Performance: actual results →</text>
    <text transform="translate(14 ${T + ph / 2}) rotate(-90)" text-anchor="middle" font-size="12" fill="var(--text)">Trust: house rules kept →</text>
    ${placed.map(x => { const o = old && old.pts.find(p => p.id === x.id); return o ? `<line x1="${X(o.p)}" y1="${Y(o.t)}" x2="${X(x.px)}" y2="${Y(x.py)}" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="3 3"/><circle cx="${X(o.p)}" cy="${Y(o.t)}" r="3" fill="var(--muted)"/>` : ""; }).join("")}
    ${placed.map(x => `<g><title>${esc(x.name)}: performance ${x.perf ?? "–"}, trust ${x.trust ?? "–"}${x.early ? " (little data yet)" : ""}</title><circle cx="${X(x.px)}" cy="${Y(x.py)}" r="7" fill="${x.early ? "var(--surface)" : "var(--steel)"}" stroke="var(--steel)" stroke-width="2"/><text x="${x.px > 70 ? X(x.px) - 10 : X(x.px) + 10}" y="${Y(x.py) + 4}" text-anchor="${x.px > 70 ? "end" : "start"}" font-size="12" fill="var(--text)">${esc(String(x.name).length > 16 ? String(x.name).slice(0, 15) + "…" : x.name)}</text></g>`).join("")}
  </svg>`;
  const pct = v => v === null ? `<span class="muted">–</span>` : Math.round(v * 100);
  const table = rows.length ? `<div class="tbl" style="margin-top:10px"><table class="small"><thead><tr><th scope=col>Member</th><th scope=col class="n">Trust</th><th scope=col class="n">Performance</th><th scope=col>Where</th><th scope=col>Weakest point</th></tr></thead><tbody>${rows.sort((a, b) => (b.trust ?? -1) - (a.trust ?? -1)).map(x => {
      const weak = [...x.T, ...x.P].filter(c => c[2] !== null).sort((a, b) => a[2] - b[2])[0];
      return `<tr><td>${esc(x.name)}${x.onb ? "" : ` <span class="chip c-review">Onboarding</span>`}</td><td class="n">${x.trust ?? "–"}</td><td class="n">${x.perf ?? "–"}</td><td>${esc(mxQuad(x))}</td><td>${weak ? `${esc(weak[0])} ${pct(weak[2])}%: <span class="muted">${esc(weak[3])}</span>` : `<span class="muted">No data yet</span>`}</td></tr>`; }).join("")}</tbody></table></div>
    <details class="small" style="margin-top:8px"><summary>Each member's measures</summary>${rows.map(x => `<p style="margin:8px 0 2px"><b>${esc(x.name)}</b> · ${x.trips} trips in 180 days</p><p class="muted" style="margin:0">Trust: ${x.T.map(c => `${esc(c[0])} ${pct(c[2])}`).join(" · ")}<br>Performance: ${x.P.map(c => `${esc(c[0])} ${pct(c[2])}`).join(" · ")}</p>`).join("")}</details>` : "";
  return `<div class="panel" style="margin-top:16px" id="trustMatrix"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Trust and performance</h2><span class="small muted">${rows.length} member${rows.length === 1 ? "" : "s"} · last 180 days</span></div>
    <p class="small muted">Trust (up) measures the house rules each member keeps: follow-up within 24 hours of landing, rating requests, service recovery for scores of 3 or less, files right first time, contracts signed on time, notices confirmed within 3 days and lead follow-up. Performance (right) measures results: quotes booked, the booking-cycle target and client ratings. Recalculated from live data on every visit; the dotted line shows where each member stood a month ago. A snapshot is kept every week, for good${S.mxHist && S.mxHist.weeks.length ? ` (${S.mxHist.weeks.length} week${S.mxHist.weeks.length === 1 ? "" : "s"} since ${fmtD(S.mxHist.weeks[0].at)})` : ""}. Hollow dots have little data yet.</p>
    ${rows.length ? svg : `<div class="empty"><p><b>No active members yet.</b> Members appear here once their agreement is countersigned.</p></div>`}${table}</div>`;
}

(function(){
  const _vToday = vToday;
  vToday = function(){ const h = _vToday(), i = h.indexOf('<div class="kpis">'), top = (typeof awayBlock === "function" ? awayBlock() : "") + (typeof leaveTodayFlags === "function" && leaveTodayFlags().length ? `<div class="panel" style="margin-bottom:16px"><h2>Leaving files</h2>${leaveTodayFlags().map(x => `<div class="flag"><span class="sev high" aria-hidden="true"></span><div><p>${esc(x)}</p></div></div>`).join("")}</div>` : "") + ownerTodoPrompt() + (typeof noticePrompt === "function" ? noticePrompt() : "") + (typeof reqTodayPanel === "function" ? reqTodayPanel() : ""); const out = i < 0 ? top + h : h.slice(0, i) + top + h.slice(i); return out + trustMatrix(); };
  const _vTeam = vTeam;
  vTeam = function(){ const h = _vTeam(); if (!S.isOwner || S.preview) return h; const add = ownerTodoPanel() + (typeof supervisionPanel === "function" ? supervisionPanel() : "") + (typeof noticeTeamPanel === "function" ? noticeTeamPanel() : "") + (typeof alertsPanel === "function" ? alertsPanel() : ""), k = h.trimStart().startsWith('<div class="head">') ? h.indexOf('</div></div>') + 12 : 0; return h.slice(0, k) + add + h.slice(k); };
  document.addEventListener("click", e => { const b = e.target.closest("[data-todo]"); if (!b) return; e.preventDefault(); todoAct(b.dataset.todo, b.dataset.id); });
  document.addEventListener("toggle", e => { if (e.target.dataset && e.target.dataset.todoDet === "later") S.todoLater = e.target.open; }, true);
})();
