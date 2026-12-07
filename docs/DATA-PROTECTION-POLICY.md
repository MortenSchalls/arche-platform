# Archē Executive: Data Protection Policy and compliance register

Version 1, 9 November 2026; approved by Morten as Director on 4 December 2026 (counsel review to follow after launch). Revised 7 December 2026 (Morten: "YES to all"): empty-leg alert sign-ups are kept at most 12 months after sign-up, and brokers see their routes, never the email address. Internal; not published. This is the written policy that
PDPA s.12 requires: policies and practices, a complaints process, and information for the people who work with us.
It matches the public Privacy notice ("Last updated 12 November 2026": Australia added to where data is kept, fonts served from our own site) and follows the same standard as the Navoryx
policy (Morten, 9 Nov 2026: "ensure we follow same GDPR rules as Navoryx").

Owner: the Data Protection Officer, Morten Schalls Jørgensen (appointed 9 November 2026). On the website the DPO
appears by role and address only: privacy@archeaviation.com (an alias on contact@archeaviation.com, 26 Oct 2026). Review this
policy at least once a year, and whenever a new form, processor, country or purpose is added.

Company: Arche Aviation Pte. Ltd. (UEN 202652508N, registered 16 November 2026), trading as Archē Executive. The website stays unlaunched (`company.LAUNCHED = False`) until the
launch blockers are closed, and the portal holds only the team's own and test data until then.

---

## Part A: Policy

### A1. What we hold, why, where and for how long

| Data | Collected by | Purpose | Kept in | Retention |
|---|---|---|---|---|
| Quote request: route, dates, passengers, name, how to reach, reply channel, flown before (optional), news opt-in | Website quote form, with consent tick | Answer the request; prepare quotes | Portal (Supabase), Today and Leads | 12 months after last contact, unless it becomes a booking |
| Call-back request: phone | Website call-back form, with consent tick | Call back | Portal | 12 months after last contact |
| Empty-leg alerts: email, routes (or the trip of a quote request whose sender ticked alerts and news) | Website alert form, or the quote form's separate tick, each with its own consent tick | Send the alerts the person asked for (brokers see the routes, never the email address; each alert is sent by the portal with an unsubscribe link) | Portal | Until they unsubscribe (deleted at once), and at most 12 months after sign-up (deleted by the contacts sweep) |
| Clients kept for future trip offers: name, email, phone, the trip | The quote form's separate unticked box, or the client's written consent recorded by the broker (Morten, 7 Dec 2026) | Offer future trips by email, phone or WhatsApp; the consent with its date is the evidence the Do Not Call rules ask for | Portal (the trip; My clients, own trips only) | Until they opt out (removed at once), and at most 12 months after the last contact (removed by the contacts sweep) |
| Website statistics: page, referrer or campaign, country and city (from the network address, not stored), device type, sections reached, organisation link code | Our own script, no cookies; nothing when Do Not Track or Global Privacy Control is on | Improve the site; follow up our own outreach to organisations | Portal | 13 months |
| Bookings: client, payer and travellers (names, contact, travel document details the operator and authorities need), trip details, confirmation, payments recorded (no bank numbers) | Brokers in the portal | Arrange and look after the trip; contract; accounts | Portal; shared with the operator, handlers and authorities for that flight; banking partner | 5 years after the trip (accounting records, Companies Act s.199; also covers AML record-keeping) |
| KYC/KYB and sanctions screening results | Portal booking step; screening against official lists | Legal duties (CDSA, TSOFA; sanctions) | Portal, with the booking: results only (date of the check, how it was done, our own reference, and the name, country and payer it covers); no ID, passport or bank numbers and no copies of identity documents stored by Archē; reused for 12 months unless the payer, country or name changes or screening finds a possible match | 5 years after the relationship ends |
| Business contacts (prospects): name, role, work email or phone, where found | Research from the organisation's own pages or a licensed database | Introduce our services to organisations | Portal (opening is logged; brokers see only their own leads) | Deleted at once on opt-out (one-way code kept); after 12 months without contact |
| Brokers: application, identity checks, agreement, academy progress and assessments, commission and payouts | Join flow, portal, academy | Contract, training, pay | Portal | Agreement term plus 5 years |
| Broker applications by email (careers@, from the careers page): what the applicant sends, such as background and CV | The applicant, by email | Consider the application | Company mailbox; the portal once invited | 12 months after the last contact if no agreement follows, or sooner on request |
| Navoryx investor-relations records (Director only) | Navoryx investor page via `/api/ir` | Held for the Navoryx company as its data intermediary (Part D) | Portal | As Navoryx instructs (its policy: 12 months without contact) |
| Backups | Nightly job | Restore after loss | Encrypted pack in GitHub Actions | 90 days |

No cookies, advertising, tracking pixels or outside analytics on the website. **Adding any of these needs Morten's
decision first, a consent banner, and an updated Privacy notice before it goes live.**

### A2. Consent and purpose (PDPA s.13-20)
- Every website form needs a tick before it sends (quote, call-back, alerts; built 9 Nov 2026); the server refuses an
  enquiry without it. Alerts and news always have their own separate tick, never pre-ticked.
- Data is used only for the purposes in A1. A new purpose needs new consent, or a legal basis checked first.
- Withdrawal (s.16): act within 10 working days; tell the person what it means (we may no longer be able to answer or
  arrange a trip); stop using or delete the data in the portal and the mailbox, except records the law requires.

### A3. Access and correction (s.21-22)
1. A request comes to privacy@ (forward any received elsewhere).
2. Confirm identity from the address on our record; do not ask for ID documents unless there is real doubt, and keep
   no copy.
3. Search the portal (Today, Leads, trips, prospects, alerts), the mailbox and the backups' latest state.
4. Reply within **30 days** with the data and its uses and disclosures in the past year; if longer is needed, say so
   within the 30 days. **No charge.**
5. Correct without delay and tell anyone it was disclosed to in the past year (s.22(2)).
6. Log it (B3). EU, UK, Swiss and Thai visitors also have erasure, restriction, objection and portability: same steps,
   answered within one month.

### A4. Retention and deletion (s.25)
- **Monthly** (first working day): delete enquiries and call-backs 12 months after last contact, prospects' contacts
  not reached in 12 months (the portal's rotation job already does this), broker applications by email with no agreement
  12 months after last contact (careers@ in the company mailbox), statistics older than 13 months; keep
  bookings and checks for 5 years. Note the run in the log.
- **Before the website launches**: delete all test enquiries and test records (launch blocker 10).

### A5. Protection (s.24): security baseline
| Account | Requirement | Status 9 Nov 2026 |
|---|---|---|
| Vercel | Pro team (DPA, commercial use) with 2FA | Done 17 Nov 2026 (Pro and 2FA); DPA copy to save (launch blocker 6) |
| Supabase | 2FA; row-level security; secret key only in Vercel and GitHub secrets | As built; 2FA to check |
| GitHub | 2FA; repository private; backups encrypted | Check 2FA |
| Resend, Anthropic, mail provider | 2FA; keys only in Vercel variables | Check |
| Portal | Every member signs in; brokers see only their own leads and trips; opening contacts logged; four-eyes on money | As built |
| Stored files | A broker opens only their own uploads and the files of their own trips (stored under the trip's broker, so a copied trip id or path opens nothing); record files for the Director and mandated staff; investor files for the Director alone; every file stored under its trip or record and checked before the portal says Saved | **Open**: SQL 0028 to run (found 25 Nov 2026: until then every member can open every stored file) |
| Laptop / phone | Disk encryption, screen lock | Check |

Secrets never go into repositories, chats or emails. No passport, ID or bank numbers in AI tools.

### A6. Processors and transfers (s.4(2), s.26; PDPR 2021 reg. 10-11; GDPR Art. 28, 46)
| Processor | Role | Country | Contract | Status |
|---|---|---|---|---|
| Vercel Inc. | Website and portal hosting, functions (portal functions run in Sydney, syd1, next to the database, since 11 Nov 2026), logs | USA (company); functions in Australia | Vercel DPA, Pro/Enterprise only | Saved 6 Dec 2026 (Final versions/DPAs) |
| Supabase | Portal database and files | Australia (AWS Sydney, ap-southeast-2; found 11 Nov 2026 by the speed check) | Supabase DPA on acceptance | Saved 6 Dec 2026 (Final versions/DPAs) |
| Resend | Email delivery | USA | Resend DPA with SCCs | Saved 6 Dec 2026 (Final versions/DPAs) |
| Anthropic | AI tools used by the team and the portal; reading receipts in Books (the receipt image only, when a Books user adds one) | USA | Commercial terms and DPA (no training on our data) | Saved 6 Dec 2026 (Final versions/DPAs) |
| Mail provider for archeaviation.com (Microsoft 365) | Mailbox | Per provider | Microsoft Products and Services DPA | Saved 6 Dec 2026 (Final versions/DPAs) |
| GitHub | Code and encrypted backups | USA | GitHub DPA | Saved 6 Dec 2026 (Final versions/DPAs) |
| Wise Asia-Pacific Pte. Ltd. (payment requests) | Client payment requests: Wise receives the payer's name, the amount and the reference we put in the request, and the payer's own bank details when they pay (our banking partner for client payment requests, chosen 1 Dec 2026; named here because the law requires processors to be listed) | Singapore (MAS Major Payment Institution, licence 01412) and Wise group | Wise business terms and Wise privacy notice; save a copy | Save copy (with launch blocker 6) |
| Sanctions list publishers | Lists downloaded only; no personal data sent | — | None needed | OK |
| Wise (bank) | Books reads our own Wise statements with a read-only token; nothing is sent to Wise | — | Wise business terms | OK |
| European Central Bank | Exchange rates downloaded only; nothing sent | — | None needed | OK |

Keep a PDF of every DPA with the date accepted in the company folder.

### A7. Data breach management (s.26A-26E)
1. **Contain** at once: revoke keys, rotate secrets, lock accounts.
2. **Assess** within 30 days of becoming aware (sooner if possible): what, whose, how many, likely harm.
3. **Notifiable** if likely to cause significant harm (identity, financial, KYC or travel-document data, or anything
   combined with them) or 500 or more people.
4. Notify the **PDPC within 3 calendar days** of deciding it is notifiable, and the people affected as soon as
   practicable unless the PDPC or the law says not to. Where GDPR applies, the lead authority within 72 hours.
5. Log every incident, notifiable or not. Processors must tell us without undue delay (check each DPA).

### A8. Messages and calls (Spam Control Act; PDPA Part 9)
- Write only about what the person asked for; alerts and news only to those who ticked for them; every message says
  how to stop; act on an unsubscribe within 10 working days.
- First message to a business contact: where we found their details and an opt-out; an opt-out deletes them at once
  in every list.
- Before any marketing call, SMS or WhatsApp to a Singapore number: check the DNC Registry (valid 30 days) unless we
  hold clear recorded consent; keep the result.

### A9. KYC, sanctions and reports
Screening of client, payer and travellers on every trip; results used only for the booking decision and kept with the
booking. Identity checks are recorded as results only (date, how, our reference) and refreshed 12 months after the check,
or at once when the payer, country or name changes or screening finds a possible match (portal KYC record, 16 Nov 2026). A possible match is held for the Director, never answered differently (no tipping off). Suspicious
transactions to the STRO (CDSA s.45); terrorism-financing information to the Police (TSOFA).

### A10. Complaints
To privacy@; acknowledge within 2 working days, full answer within 30 days; log it. If not satisfied, point the person
to the PDPC (Singapore), Thailand's PDPC, or their EU/UK authority.

### A11. People who work with us
Every broker and team member reads this policy before getting portal access (the broker agreement already binds them
to the PDPA and to report any loss or misuse within 24 hours). Access ends the day they leave.

---

## Part B: Compliance register

| # | Topic | Requirement | What we have | Still needed | Who | Risk after action |
|---|---|---|---|---|---|---|
| 1 | Company | Notice names the organisation | Arche Aviation Pte. Ltd., UEN 202652508N, registered office 20 Collyer Quay, #09-01, Singapore 049319, in the notice (16 Nov 2026) | — | — | Low |
| 2 | DPO | PDPA s.11(3)-(5) | Morten appointed 9 Nov 2026; privacy@ live; role on the Privacy page | — | — | Low |
| 3 | DPO on BizFile+ | ACRA | Filed with the incorporation: CorporateServices.com company information lists Morten as DPO from 16 Nov 2026 (seen 17 Nov 2026; ACRA confirmation asked from Ottavia) | — | — | Low |
| 4 | Written policy | s.12 | This document | Approve; annual review | Morten | Low |
| 5 | Public notice | s.20; GDPR Art. 13 | Privacy notice, 16 sections (9 Nov 2026); approved by Morten 17 Nov 2026 | — | — | Low |
| 6 | Consent | s.14 | Tick on every form; server refuses without it | — | — | Low |
| 7 | Access/correction | s.21-22 | A3 | Start the log | DPO | Low |
| 8 | Retention | s.25 | A4; prospect deletion automated | Monthly routine after launch | DPO | Low |
| 9 | Security | s.24 | A5 | **Vercel Pro + 2FA**; 2FA everywhere | Morten | Medium → Low |
| 10 | Processors | s.4(2), s.24 | DPAs available | Accept and save (A6) | Morten | Medium → Low |
| 11 | Transfers | s.26 | Notice states it; DPAs with SCCs | Covered by 10 | — | Low |
| 12 | Breach plan | s.26A-E | A7 | Start the log | DPO | Low |
| 13 | DNC / spam | Part 9 | A8 | DNC check before calls | DPO | Low |
| 14 | GDPR / UK GDPR reach | Art. 3(2), Art. 27 | Notice covers bases and rights | Representatives or a recorded decision (Part C) | Morten | Medium → Low |
| 15 | Thai PDPA | Thai visitors (Thai-language site) | Rights and Thai PDPC named | — | — | Low |
| 16 | Cookies | ePrivacy | None | Banner before any analytics | — | Low |
| 17 | Children | — | 18+; travel booked by a parent | — | — | Low |
| 18 | Navoryx IR records | s.4(2) data intermediary | Director-only in the portal | **Agreement (Part D)** | Morten | Medium → Low |
| 19 | Terms of business | Contract | Part B of the charter confirmation | Approve | Morten | Low |
| 20 | Website terms | UCTA s.2(1) carve-out; Singapore law | Website terms of use; approved by Morten 17 Nov 2026 | — | — | Low |

### B1. BizFile+ DPO filing (done: filed with the incorporation, DPO from 16 Nov 2026; checked 17 Nov 2026)
For a later change of DPO:
1. bizfile.gov.sg, log in with Singpass, select Arche Aviation Pte. Ltd.
2. e-Services → Update Company Information → Update Data Protection Officer information (ACRA passes it to the PDPC).
3. Enter the DPO's business contact privacy@archeaviation.com; the name is filed there, not on the website.
4. No fee. Keep the acknowledgement in the company folder.

### B3. Logs (one spreadsheet, Director only)
Request log (access, correction, withdrawal, complaint, monthly deletion) and breach log (date, what, assessment,
notifiable, notifications sent).

---

## Part C: EU and UK representatives (decision for Morten)
The site offers private flights to and from European and UK cities and has city guides for them, so GDPR and UK GDPR
probably apply (Art. 3(2)). Options: (a) appoint an EU and a UK representative (service providers, roughly EUR 420-850
a year each; check current prices) and name them in the Privacy notice; or (b) record here a reasoned decision not to,
signed off by Morten. Recommendation: (a), the same as for Navoryx; one provider can often serve both companies.

4 Dec 2026: Morten chose (b) for launch ("EU/UK representative decision"): the reasoned decision relying on Article 27(2)(a) is drafted (Arche_EU_UK_Representative_Decision_2026-12-04.docx, sent to Morten) for his signature; review six months after launch or sooner if EU/UK bookings become regular. Signed by Morten as Director and DPO on 6 Dec 2026 (Final versions: Arche_EU_UK_Representative_Decision_signed_2026-12-06.pdf); launch blocker 8 closed.

## Part D: Data intermediary agreement with the Navoryx company (draft heads of terms)
Signed 6 Dec 2026 by Morten for Novaryx Global Pte. Ltd. (UEN 202516776Z) and Arche Aviation Pte. Ltd. (Final versions: Arche_Data_Intermediary_Agreement_Navoryx_signed_2026-12-06.pdf); launch blocker 7 closed. The heads of terms below are the summary.
- Arche Aviation Pte. Ltd. keeps the Navoryx investor-relations records only on Navoryx's instructions and for its
  stated purposes (access decisions, sanctions screening, access log).
- Protection to the PDPA s.24 standard; access for the Director only; no investor names in shared logs.
- Retention as Navoryx instructs; on request or when the agreement ends, the records are exported whole to Navoryx
  and then deleted (`docs/SEVERANCE.md`).
- Breaches reported to Navoryx without undue delay, at the latest within 24 hours.
- Sub-processors named (Supabase, Vercel, Resend, and GitHub for the encrypted nightly backups kept 90 days); Navoryx told before any change.
- Help with access and correction requests.
- Arche is not named on the Navoryx website or in its emails (`docs/IR-PORTAL-CONTRACT.md`).
