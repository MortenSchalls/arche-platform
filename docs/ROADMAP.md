# Archē Executive platform roadmap

The single list of what is done and what is still needed for the website, the portal and the academy. Claude updates it with every change; Morten decides the order. Replaces PRELAUNCH.md.

Status: ☐ to do · ◐ waiting on someone · ☑ done

## 1. Before go-live (must be done)
| | Item | Waiting on | Notes |
|---|---|---|---|
| ◐ | Phone and WhatsApp numbers | Morten (package) | Thai number: AIS SME business mobile plan in mind; maybe AIS Cloud BizCall or Teams Phone for one 24/7 number ringing several phones. The +65 charter desk number needs a Singapore provider. |
| ☑ | Legal entity, registration number, office addresses | Morten (package) | Arche Aviation Pte. Ltd., UEN 202652508N, 20 Collyer Quay, #09-01, Singapore 049319 (16 Nov 2026): footer, contact section, privacy notice, terms pages, agreement and signature. |
| ☑ | Contact email on archeaviation.com | Morten | contact@archeaviation.com on every page, the privacy notice and as bookings and privacy email in Settings (26 Oct 2026). msj@ is only for what concerns Morten himself. |
| ◐ | Native-speaker check of Thai, Chinese and Japanese (website English only until then: `company.LANGUAGES_ON = False`, Morten 17 Nov 2026) | Morten | All text, including rows added 20 Oct (`apps/website/text_fixes.py`) and the photo-break lines and "What every trip includes" row added 21 Oct (`apps/website/sections.py`). |
| ☐ | **Card payments (priority, Morten 1 Dec 2026)**: a banking partner or card acquirer that accepts a private charter broker, with payment links and a card hold for costs during the trip; until then every cost is paid in advance (no credit to clients) | Morten (Today task "Card payments") | Then PAY_CARDS on; manual, Help and terms together. |
| ◐ | Choose the banking partner (Paynode removed everywhere 26 Oct 2026; not available to Asian companies): fast client collection and same-day operator payment, never paying operators before client money arrives | Morten (24 Oct: Archē stays standalone, so its own account after incorporation; not Novaryx's account. 1 Dec 2026: clients pay through a payment request from our banking partner; open until each banking partner that receives client money confirms it in writing, launch blocker 9) | Project doc payment-flow-replacing-paynode-2026-10-23. Rule, contract B5, terms page and portal change together. |
| ☐ | Counsel review: privacy notice, terms of business, broker disclosure, CAAS/CAAT notices | Counsel | Terms page is built from Part B of the charter confirmation. |
| ◐ | Liability insurance: broker's professional liability and non-owned aircraft liability, stated in the terms | Morten (broker) | Peers state cover (FXAIR USD 100m per occurrence; JetSmarter USD 50m non-owned). Our terms say nothing. See terms comparison 20 Oct. |
| ☐ | Counsel to confirm: liability cap at the brokerage fee (B14) holds under Singapore law; SIAC arbitration also suits small claims (B16) | Counsel | Peers cap at the price paid. |
| ◐ | Run `supabase/migrations/0007_academy.sql` in Supabase (academy progress on the portal sign-in) | Morten | One paste in the SQL Editor. |
| ◐ | Run `supabase/migrations/0006_rfqs.sql` in Supabase (supplier quotes) | Morten | One paste in the SQL Editor. |
| ☐ | Counsel check of named business contacts: Singapore PDPA business-contact exemption, Thai PDPA (no such exemption), GDPR notice within one month for EU contacts | Counsel | Rule approved 20 Oct 2026. |
| ☐ | Staff sign-in by Microsoft 365; sign-in emails from archeaviation.com (custom SMTP) | Claude + Morten | |
| ☐ | Full run-through on desktop and phone, every language | Claude, then Morten | Every section, link, form; quote and call-back reach Today. |
| ☐ | Automated KYC / KYB in the portal (Morten, 31 Oct 2026: "new customer/operators it will be sent to them from the portal as part of the steps we need to conclude for a booking, the same automation goes anywhere else the KYB/KYC is needed") | Claude, then Morten approves | Rule in CLAUDE.md (Bookings, KYC / KYB). Build: (1) one question on the trip, "who signs and pays: a person or a company", picks KYC or KYB; (2) for a new or expired client, payer or operator the portal sends a secure link (email/WhatsApp text, person confirms sending) to a short form asking only what that branch needs, and fills the rest from the trip, manifest and operator library; (3) owners 25%+, controllers, signatory and travellers screened automatically (api/screen.mjs), result on Trip checks; (4) source of funds asked only when a trigger applies; (5) status on the trip: sent, received, approved, refresh due; issuing and operator signing blocked until approved; Today reminds after 24 h and 30 days before the 12-month refresh; (6) reused everywhere KYC/KYB is needed: broker joining, operator library (Archē-approved operators), investors list, supplier quotes; (7) ID documents verified through the banking partner where possible, nothing stored as numbers; (8) manual Module 3.2, academies and help updated (manual first). Model: project doc claude/company-formation-kyc-2026-10-31.md. Counsel to confirm Archē is not a designated AML business in Singapore. |

## 2. Go-live
Started 25 Oct 2026: onboarding, enquiry pool, in-portal agreements and the 9% margin merged to main and live. Morten runs Arche_go_live.sql (migrations 0008, 0009, margin 9%), adds portal.archeaviation.com in Vercel and GoDaddy, protects the website with Vercel Authentication, updates Supabase URL settings, then adds his wife as second owner (Arche_add_owner.sql).
Done 25 Oct 2026: SQL 0008/0009 and margin 9% run; DNS switched; second owner Chayanun Chimmod active.
Plan agreed 24 Oct 2026 (to do when Morten says): portal and academy live on portal.archeaviation.com behind their own login; website on archeaviation.com behind Vercel Authentication (free on every plan since 9 Sep 2026) until launch day; sign-in emails from archeaviation.com at the same time. Old vercel.app addresses keep working during the switch.

| | Item | Notes |
|---|---|---|
| ☑ | GoDaddy DNS: archeaviation.com and www → website; portal.archeaviation.com → portal | Done 25 Oct 2026 (A @ 76.76.21.21, www CNAME cname.vercel-dns.com, portal CNAME to Vercel). Website behind Vercel Authentication. |
| ☑ | Broker login link → portal.archeaviation.com | `apps/website/build.py`, PORTAL (25 Oct 2026) |
| ☐ | Email safety records SPF, DKIM, DMARC | |
| ☑ | Supabase sign-in addresses updated | Done 25 Oct 2026. Remove the old arche-platform-sandy.vercel.app redirect later. |
| ☐ | Google Search Console: verify the domain, submit the sitemap | Free; shows which searches bring visitors. |
| ☐ | Decide whether to keep `/test.html` online after go-live (it holds no real data) | Remove the file to take it down. |
| ☐ | Switch on the portal AI (Assistant, trip co-pilot, roleplay lab, briefing). Morten 25 Oct 2026: later | Anthropic console: add credit with a monthly limit and create a key; Vercel portal project: ANTHROPIC_API_KEY (plus SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY if missing), redeploy. Until then the Assistant says the AI is not switched on. |
| ☐ | External broker academy: paid access by credit card before it opens (Morten, 26 Oct 2026) | Needs the price and a card checkout; then sign-up, card checkout and access opening only after payment. Card details stay with the provider. On the portal task list. |
| ☐ | Turn daily prospect research back on (paused 21 Oct 2026 to save AI credit) | Restore the cron line in `.github/workflows/jobs.yml`. Superseded 8 Nov 2026: the research agent covers suppliers worldwide, five airports a run. |

## 3. Right after go-live
| | Item | Notes |
|---|---|---|
| ☐ | Google Business Profile (Singapore; Bangkok if it is a real office) | Needs real address and phone. |
| ☐ | Website enquiry alert to the 24/7 desk | So no request is missed. |
| ◐ | Academy on the same sign-in | Internal academy now at portal address /academy.html (23 Oct); external academy and academy.archeaviation.com later. Morten runs migration 0007. |
| ☐ | Retire the claude.ai portal after two weeks of parallel running | |
| ☐ | Listings in genuine aviation directories and associations (for example AsBAA, if Archē joins) | Links from trusted sites help ranking. |

## 4. Ideas to decide later
| | Item | Notes |
|---|---|---|
| ☐ | Small collapsed FAQ at the bottom of the page | Uses the 23 approved FAQ answers; often shown directly in Google. Morten likes the simple one-page site, so optional. |
| ☐ | Separate pages (charter, advisory, fleet, Singapore, Bangkok, routes) | Morten prefers one page; on hold. |
| ☐ | Accreditations strip | Hidden until Archē holds real accreditations (`SHOW_ACCREDITATIONS` in build.py). |
| ☐ | Rotation of website enquiries to the broker on duty | |
| ☑ | Margin 9% as the rule | Morten, 25 Oct 2026: 9% of the client price (÷ 0.91) everywhere, replacing 7%. Owner sets 9% in portal Settings. |
| ☐ | Replacement aircraft B11: let the client refuse a replacement and get a refund (less costs) when it differs materially, instead of counting refusal as cancellation | FXAIR refunds in that case. |
| ☐ | Service partners step 2: limousine and VIP ground transport at the same airports | Small step; same checks. |
| ☐ | Service partners step 3: helicopter transfers (city to airport, resort and island hops) | Check AOC and safety record as for operators. |
| ☐ | Service partners step 4: yacht charter partners (Phuket, Côte d'Azur, Mediterranean) | Fits jet-plus-yacht trips. |
| ☐ | AeroBridge spin-out: separate company and data once Supplier quotes is proven on real trips; Archē stays a client | Shared engine, not a merger (project doc aerobridge-arche-supplier-quotes-2026-10-21). |
| ☐ | Live crew-hotel rates and availability from a licensed source: a crew-accommodation partner (for example get-e, Croowy, Hotels Worldwide) or a hotel-distribution contract; Amadeus closed its free self-service APIs in July 2026 | Decide once Supplier quotes is in use. |
| ☐ | Gulfstream source for the G650 cabin figures | Now from GlobalSecurity.org. |

## Done
**23 Oct 2026**
- ☑ Portal course in Training: 43 lessons covering every screen and the business rules, by role (broker 23, operations, owner all), each with a Try it task in the test version and up to 3 checks, then a final check (80% to pass); progress per person, team progress for owner and operations. Troubleshooting guide updated to the new platform (v2.0) with supplier quotes, operators and service partners, business contacts, investors and the test version.
- ☑ Portal: sign in with email and password (owner creates the login in Supabase; the person must choose their own password on first sign-in). Interim until sign-in emails from our own domain work.
- ☑ Website: shorter copy, larger headlines and more space on desktop, metallic labels and dividers, in all four languages.

**21 Oct 2026**
- ☑ Website: three full-width photo breaks with one line each, a "What every trip includes" row (vetted operators, one fixed price, 24/7 desk), background one tone lighter (#3b3f46, muted text lifted to keep 4.5:1), new How-it-works step 1 photo; every photo used once; in all four languages (6 new iStock photos, 21 Oct).
- ☑ Test version of the portal (`/test.html`): no sign-in, switch between Test Owner, Test Operations and Test Broker; example data in the browser only; never touches the real database.
- ☑ Daily prospect research paused until go-live; the current lists are the base. Rotation and backups keep running.
- ☑ AI spend control: every research call metered in USD; USD 1.50 per scheduled run and USD 40 a month in total, then research pauses; manual runs have their own limit (default USD 3); 6 searches per question instead of 12; the cheaper model for service partners and crew hotels; investor research one area a day; spend shown on Today.
- ☑ Crew hotels as their own service: researched at the airports of the supplier list (30 at first; worldwide since 8 Nov 2026, 141 airports): hotels at most 15 minutes by road with a dedicated airport shuttle (both mandatory, with sources), and crew-accommodation companies; from hotels' own sites, never booking or review sites; own progress record; in Supplier quotes with rooms and nights. Removed "Hotel for crew" from trip support.
- ☑ Supplier quotes (owner and operations): request quotes from checked service partners at an airport, compare them with an explained score, award with four-eyes; nothing sent from the portal; all in USD. First piece of the AeroBridge idea.

**20 Oct 2026**
- ☑ Portal on Supabase and Vercel; prospects, settings and FAQ moved; background jobs on GitHub Actions.
- ☑ Website on Vercel: hero aircraft (Global 7500 proportions), compass rose, heading option A, phone layout, forms to the portal.
- ☑ SEO basics: titles, descriptions, link previews, business description, sitemap, test address kept out of Google.
- ☑ All website pictures cleared: our own cabin cross-section drawings in the aircraft finder; 11 licensed iStock photos; advisor portrait removed.
- ☑ Terms of business page from the contract (Part B), linked in the footer.
- ☑ Contract clause B5: payment only through a secure payment request (no provider named), in the charter confirmation, the portal and the terms page.
- ☑ Archē spelling, typo fixes, translations completed for all changed text.
- ☑ No "who is behind Archē" content on the site (Morten's choice).
- ☑ One address per language (/th, /zh, /ja) and a ready-made page copy that search engines can read straight away.
- ☑ Service partners (business-jet suppliers): FBOs and ground handlers, trip support and in-flight catering at 30 key airports; IS-BAH evidence, sanctions pre-screen, business contacts from their own sites; never assigned to brokers; a monthly refresh once all airports are covered.
- ☑ Opt-out table (0005) set up in Supabase.
- ☑ Named business contacts in all prospect lists (rule approved 20 Oct): work details from the organisation's own site or a licensed database only; brokers see them only on their own leads; opening is logged; opt-out deletes everywhere and blocks re-adding; 12-month deletion; first message says where we found them.
- ☑ Investor profiles and fit score: portfolio size (sourced only), ticket size, interests, industries, aviation exposure, geography; High/Medium/Low potential with reasons; filters on all of them.
- ☑ Investors › Import list (owner only): paste organisations, one per line; duplicates and personal names skipped; the profile run researches and scores them.
- ☑ Investors and partners (owner only): own table protected by a database rule, own tab in Prospects, daily research across three areas (up to 45 organisations a day; a manual run covers all nine areas) with evidence and sanctions pre-screen; a prospect can be moved there (for example JET8). Nothing appears in shared logs or summaries.
- ☑ Operator research strengthened: EU Air Safety List refused, business-jet fleet, owning companies, regulator actions, insurance, and a daily automatic sanctions pre-screen (OFAC, UN, EU, UK) of every operator; a person still confirms before the first booking.
- ☑ Languages decided: English, Thai, Chinese and Japanese all stay; own translations, not machine translation (Morten). Switched off until a translator has checked them (Morten, 17 Nov 2026).
- ☑ Translated pages checked in every state (all aircraft, all five steps, quote form, thank-you): no English left except names and placeholders. Cabin drawings now carry no words; a translated line under the finder explains them.
- ☑ Cancellation scale kept; client pays the higher of our scale or the operator's charge plus our brokerage fee (A9, in contract, portal and terms page).
- ☑ Terms of business compared with five peers (project doc terms-vs-peers-2026-10-20).
- ☑ Owner can change a prospect's type and undo Do not contact.
- ☑ Portal Day theme neutral grey.
