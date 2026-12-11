// Builds the Archē Partner Agreement (introductions only) as a Word file.
// Run: node docs/drafts/partner_agreement.js <out.docx>
// Rules: CLAUDE.md "Partners" (Morten, 7 Dec 2026). Replaces Arche-Introducer-Agreement-DRAFT-0.1 (15% of gross profit).
const fs = require("fs");
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType,
  BorderStyle, ShadingType, LevelFormat, PageBreak, Footer, PageNumber, TabStopType } = require("docx");

const INK = "24262A", MUTED = "5B6067", ACCENT = "9A3412";
const HEAD = "Cinzel", BODY = "Hanken Grotesk";
// --final builds the copy for signature (no review notes); --partner <file.json> fills Schedule 1 from a file kept outside
// the repository (real partner details never go into it). Without them: the review draft. (Morten, 11 Dec 2026)
const FINAL = process.argv.includes("--final");
const pi = process.argv.indexOf("--partner"), PD = pi > 0 ? JSON.parse(fs.readFileSync(process.argv[pi + 1], "utf8")) : {};
const VERSION = FINAL ? "Version 2026-12-11.1" : "DRAFT 0.4 · 11 December 2026 · for legal review · not for signature";

const P = (text, o = {}) => new Paragraph({ spacing: { after: 120, line: 288 }, ...o,
  children: (Array.isArray(text) ? text : [text]).map(t => typeof t === "string" ? new TextRun(t) : t) });
const B = t => new TextRun({ text: t, bold: true });
const H = t => new Paragraph({ heading: "Heading1", children: [new TextRun(t)] });
const C = (num, ...parts) => new Paragraph({ spacing: { after: 110, line: 288 }, indent: { left: 567, hanging: 567 },
  tabStops: [{ type: TabStopType.LEFT, position: 567 }],
  children: [new TextRun(num + "\t"), ...parts.map(t => typeof t === "string" ? new TextRun(t) : t)] });
const L = t => new Paragraph({ numbering: { reference: "dash", level: 0 }, spacing: { after: 80, line: 288 },
  children: (Array.isArray(t) ? t : [t]).map(x => typeof x === "string" ? new TextRun(x) : x) });

const W = 9026, border = { style: BorderStyle.SINGLE, size: 4, color: "C9CCD1" };
const cell = (t, w, o = {}) => new TableCell({ width: { size: w, type: WidthType.DXA },
  borders: { top: border, bottom: border, left: border, right: border },
  margins: { top: 80, bottom: 80, left: 120, right: 120 },
  shading: o.head ? { type: ShadingType.CLEAR, fill: "EEF0F2", color: "auto" } : undefined,
  children: [new Paragraph({ alignment: o.right ? AlignmentType.RIGHT : AlignmentType.LEFT,
    children: [new TextRun({ text: t, bold: !!o.bold })] })] });
const table = (rows, widths, o = {}) => new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: widths,
  rows: rows.map((r, i) => new TableRow({ children: r.map((t, j) => cell(t, widths[j],
    { head: o.head && i === 0, bold: (o.head && i === 0) || (o.boldLast && i === rows.length - 1), right: o.rightCols && o.rightCols.includes(j) && !(o.head && i === 0) })) })) });

const body = [
  new Paragraph({ alignment: AlignmentType.LEFT, spacing: { after: 60 }, children: [new TextRun({ text: "ARCHĒ EXECUTIVE", font: HEAD, size: 22, color: MUTED, characterSpacing: 40 })] }),
  new Paragraph({ heading: "Title", children: [new TextRun("Partner Agreement")] }),
  P(new TextRun({ text: "Introductions of clients · " + VERSION, color: ACCENT, size: 18 }), { spacing: { after: 240 } }),

  P("This agreement is between:"),
  C("(1)", B("Arche Aviation Pte. Ltd."), ", a company incorporated in Singapore (UEN 202652508N), whose registered office is at 20 Collyer Quay, #09-01, Singapore 049319, trading as “Archē Executive” (“Archē”); and"),
  C("(2)", "the company named in Schedule 1 (the “Partner”)."),
  P("Archē Executive is a private jet charter broker. The Partner is a business whose clients sometimes need private flights. The Partner introduces those clients to Archē and earns 20% of Archē’s fee on each completed booking that comes from its introductions, or gives that 20% to its client as a discount. Archē arranges and looks after the flights, and the Partner follows every introduction live on its own page. Words that begin with a capital letter are explained in clause 13."),

  H("1. What the Partner earns"),
  C("1.1", "Archē pays the Partner 20% of the Archē fee on each Introduced Booking that becomes a Completed Booking. The rate is the same for every Introduced Booking and does not change with volume."),
  C("1.2", "The Partner Share comes out of Archē’s own fee. It is never added to the Client’s price: a Client introduced by the Partner pays the same price as any other client, unless the Partner chooses a client discount under clause 1.3."),
  C("1.3", B("Client discount instead of a Partner Share."), " For each Introduction, the Partner may choose in the Partner Portal to give the whole Partner Share to the Client as a discount instead of receiving it. The Partner may change its choice until Archē sends the Client the first quote for that Introduction, and not after. With a discount, the price is worked out as for any other client and 20% of the Archē fee is then deducted from it; the charter confirmation shows the deduction as one line, “Partner ID: [Introduction ID] discount”, and nothing is payable to the Partner for that Introduction; once the Introduced Booking is a Completed Booking, the Partner Portal shows the status Discount given and the amount passed to the Client."),
  C("1.4", B("The Partner Portal is the source of truth."), " For each Introduction, the Partner Portal shows the Introduction ID, the status (Registered, Quoted, Confirmed, Payable, Paid, Discount given or Closed), the month of the first departure, the Archē fee and the Partner Share. The amount shown as Payable is the amount the Partner invoices. If the Partner believes an amount is wrong or missing, it tells Archē in writing within 30 days of the amount first appearing in the Partner Portal, or of when the Partner could reasonably have known; Archē checks it and corrects the Partner Portal if it is wrong. The amount as checked is final, except for an obvious error and subject to clause 12.8."),
  C("1.5", "The Partner Share on an Introduced Booking becomes Payable when it is a Completed Booking. The Partner then sends Archē an invoice in USD for the Payable amounts shown in the Partner Portal, and Archē pays it within 30 days of receiving a correct invoice. An invoice is for at least USD 500; smaller amounts carry forward to the next invoice. Any amount below USD 500 when this agreement ends is paid against the Partner’s invoice after the end, subject to clauses 6.4 and 10.4."),
  C("1.6", "Archē pays the Partner Share only to the Partner company named in Schedule 1, by transfer through Archē’s banking partner to an account in the Partner company’s own name that the Partner registers directly with Archē’s banking partner. The Partner does not put bank details on its invoice or send them to Archē. Archē never pays an individual, a third party or in cash. A person at Archē releases each payment; nothing is paid automatically. Each party bears its own bank’s charges."),
  C("1.7", "It is kept simple: there is no escrow and no advance. Archē holds no money for the Partner, pays no Partner Share before a Booking is a Completed Booking, and the Partner never receives or holds Client money."),
  C("1.8", "The Partner Share is stated before GST or VAT. If the Partner is registered for GST or VAT and must charge it, it shows the tax on its invoice and Archē pays it on top. Each party pays its own income taxes. If Singapore law requires Archē to withhold tax from a payment, for example for work the Partner does in Singapore, Archē pays the Partner Share less that tax and gives the Partner the tax receipt."),
  C("1.9", "No Partner Share is payable on a cancelled Booking or a cancelled flight (including the Archē fee on cancellation charges), on any part of a price that Archē refunds, or on costs Archē charges at cost under clause B13 of its charter confirmation. If, within 180 days after the last flight of a Booking on which a Partner Share was paid, a payment is reversed or reclaimed by a bank or an authority, or Archē refunds part of the price, Archē deducts 20% of the Archē fee contained in the amount lost from the Partner’s next payments. If no payment falls due within 6 months of the loss, the Partner repays that amount within 30 days of Archē’s request. No deduction is made where the loss was caused by Archē or the operator."),
  C("1.10", "The Partner Share is the Partner’s only payment under this agreement. Archē pays no expenses unless it has agreed to them in writing in advance."),
  P(new TextRun({ text: "A worked example is in Schedule 2.", italics: true, color: MUTED })),

  H("2. Introducing a Client"),
  C("2.1", "The Partner registers an Introduction by entering the enquiry and the details in Schedule 3 in the Partner Portal, and only with the Client’s consent set out there. If the Partner Portal cannot be reached, the Partner emails the details to the Archē contact in Schedule 1, and Archē records them in the Partner Portal with the time of the email."),
  C("2.2", "The Partner Portal gives each Introduction its own Introduction ID and shows its status (clause 1.4) from registration until it is Paid or Closed, so the Partner can see whether the Client booked and whether its Partner Share is payable. The Partner gives the Introduction ID to the Client."),
  C("2.3", "The Introduction ID decides. A request for a Booking that the Partner registered, or that the Client sends to Archē quoting the Introduction ID, is the Partner’s Introduction, whether or not the Client has been in contact with Archē before. A request the Client sends to Archē without an Introduction ID, and that the Partner has not registered, is not an Introduction. If two partners register the same enquiry, the one registered first in the Partner Portal counts (for a registration sent by email under clause 2.1, the time of the email)."),
  C("2.4", "Only the Introduced Booking counts. Another Booking by the same Client counts only if the Partner registers it as a new Introduction under clause 2.1."),
  C("2.5", "If the Client does not book, Archē closes the Introduction in the Partner Portal with a short status (for example, no booking or client declined), without giving reasons (clause 7.1)."),
  C("2.6", "Archē may remove an Introduction if the Client tells Archē that it did not agree to be introduced by the Partner."),

  H("3. What Archē does for the Partner’s Clients"),
  C("3.1", "Archē handles everything with the Client: quotes, the charter confirmation, client checks (including identity, ownership and sanctions checks), the choice of operator and aircraft, payment requests, the flights and the follow-up after the flights."),
  C("3.2", "Archē does not take an Introduction outside the Partner. Archē does not book the trip of an Introduction for the Client, or for anyone acting for the Client, in any way that leaves out the Partner Share, and does not ask the Client to drop the Introduction ID."),
  C("3.3", "The Client’s contract is with Archē alone, under Archē’s charter confirmation and terms of business. Archē decides whether to accept a Client and a Booking, and may decline any of them, including for safety, compliance or payment reasons, without giving a reason."),

  H("4. The relationship"),
  C("4.1", "Archē appoints the Partner as a non-exclusive partner for introductions. Archē may work with other partners, and the Partner may introduce clients to others."),
  C("4.2", "The Partner is an independent business. Nothing in this agreement makes the Partner an employee, agent or representative of Archē. The Partner has no authority to quote, accept, sign or promise anything on Archē’s behalf."),
  C("4.3", "The Partner only introduces Clients. The Partner does not buy flights from Archē to resell them, and Archē does not offer the Partner wholesale prices or flights in the Partner’s own name."),
  C("4.4", "The Partner is not, and is not owned or controlled by, a broker, employee or director of Archē, unless Archē agrees in writing."),

  H("5. What the Partner does not do, and the law"),
  C("5.1", "The Partner introduces Clients and may tell them about Archē in general terms. To keep every Client’s trip safe and lawful, the Partner does not:"),
  L("quote prices, availability or aircraft, or promise anything about a flight;"),
  L("take, hold or pass on any money from a Client for a Booking. Clients pay Archē only, through a secure payment request from Archē’s banking partner;"),
  L("make statements about safety, operators or aircraft beyond what Archē has given the Partner in writing;"),
  L("use Archē’s name or logo except as clause 9 allows or Archē approves in writing."),
  C("5.2", "Each party complies with the laws that apply to its business, including on sanctions, anti-money-laundering, anti-bribery and data protection."),

  H("6. Anti-bribery and fair dealing"),
  C("6.1", "Neither party offers, gives, asks for or accepts any bribe, kickback or improper payment or benefit in connection with this agreement. Both parties comply with Singapore’s Prevention of Corruption Act 1960 and the anti-bribery laws of the countries where they work."),
  C("6.2", "The Partner confirms that no part of the Partner Share is passed to anyone who works for a Client, or who acts for a Client in choosing a supplier."),
  C("6.3", "Where the Partner acts for the Client in arranging travel or choosing suppliers (for example as its travel manager, concierge or family office), the Partner tells the Client in writing, before the Booking, that it receives a share of Archē’s fee, and confirms this in the Partner Portal when it registers the Introduction."),
  C("6.4", "Archē may stop paying Partner Shares, and may end this agreement at once, if it reasonably believes the Partner has broken this clause 6."),

  H("7. Checks and sanctions"),
  C("7.1", "Archē checks every Client before a Booking, including who owns or controls a company Client, and checks the payer and the travellers on every Booking, against the sanctions lists of the United Nations, Singapore, the United States, the European Union and the United Kingdom. Archē does not accept Clients who fail these checks, and no Partner Share is payable for them. Archē need not give the Partner reasons for declining a Client."),
  C("7.2", "The Partner does not introduce anyone it knows or suspects to be subject to sanctions, or to be acting for someone who is."),
  C("7.3", "Before this agreement starts, and every 12 months after, Archē carries out a business check on the Partner: its registration, its owners of 25% or more, its controllers and its signatory, including checks against the same lists. The Partner gives Archē what it reasonably needs for this and tells Archē at once of any change in its ownership, control or signatory."),

  H("8. Personal data and Partner users"),
  C("8.1", "Each party handles personal data in line with Singapore’s Personal Data Protection Act 2012 and the data protection law that applies to it."),
  C("8.2", "The Partner shares a Client’s details with Archē only with the Client’s consent in Schedule 3, and only the details listed there. Once Archē receives them, Archē is responsible for them under its privacy notice."),
  C("8.3", "Archē’s first message to a Client names the Partner as the source of the Client’s details and offers an opt-out. If the Client opts out, Archē deletes the Client’s details at once. When an Introduction is closed without a Booking, or 12 months after it was registered without a Booking, Archē closes it, deletes the Client’s contact details from it and keeps only the Introduction ID and status."),
  C("8.4", "For its own Introductions, the Partner Portal shows the Partner only the Client’s name and the details in clause 1.4. Archē does not share routes, passenger names, travel documents or the Client’s payment details with the Partner."),
  C("8.5", "Each person who uses the Partner Portal for the Partner has their own sign-in. The Partner keeps its list of users up to date, removes anyone who leaves at once, and is responsible for what its users do in the Partner Portal."),

  H("9. Confidentiality and announcing the partnership"),
  C("9.1", "Each party keeps the other’s business information confidential, including prices, the Archē fee, Partner Shares, Client details and the terms of this agreement, and uses it only for this agreement. This does not apply to information that is already public, to what clause 6.3 requires, to what clauses 9.2 to 9.5 allow, or to what a party discloses to its professional advisers, auditors, banking partner or an authority, or must disclose by law."),
  C("9.2", B("Announcing the partnership."), " Each party may say publicly that the Partner is a partner of Archē Executive for private aviation, in the ways set out in clauses 9.3 and 9.4. Neither party names a Client or a Booking, or gives any figure (prices, the Archē fee, Partner Shares) or the terms of this agreement."),
  C("9.3", "Archē may list the Partner on a partners page of its website, with the Partner’s name, its logo, one line on what it does and a link to its website, and may announce and feature the partnership on Archē’s own social media pages (such as Facebook, Instagram, LinkedIn and its WhatsApp Channel) and in its newsletters."),
  C("9.4", "The Partner may name Archē Executive as its private aviation partner on its own website, social media and materials for its clients, with Archē’s logo and a link to archeaviation.com, within clause 5.1."),
  C("9.5", "Before the first listing or announcement, each party sends the other the wording and the logo it will use, and the other approves it by email or asks for changes within 5 business days; approval is not unreasonably withheld. Each party uses the other’s logo only as supplied. Later posts that use wording and a logo already approved need no new approval."),
  C("9.6", "Either party may withdraw its permission under clauses 9.3 or 9.4 by email at any time. Within 10 business days after a withdrawal, or after this agreement ends, each party takes the other’s name and logo off its website and makes no new posts about the partnership. Posts published before then may stay, unless the other party asks for a particular post to be removed for a good reason."),

  H("10. Term and ending the agreement"),
  C("10.1", "This agreement starts on the date of the last signature and continues until either party ends it under this clause 10."),
  C("10.2", "Either party may end this agreement at any time with 30 days’ written notice, by email."),
  C("10.3", "Either party may end it at once if the other party seriously breaks it, including clauses 5.1, 6, 7 or 8, or becomes insolvent."),
  C("10.4", "When the agreement ends, Introductions without a confirmed Booking close. The Partner Share remains payable on Introduced Bookings confirmed before the end date that become Completed Bookings within 6 months after it, unless Archē ended the agreement under clause 6.4 or 10.3. No Partner Share is payable on any other Booking."),
  C("10.5", "Clauses 1.4 to 1.9, 6, 8, 9.1, 9.6, 10.4, 11 and 12 continue after this agreement ends."),

  H("11. Liability"),
  C("11.1", "Archē is responsible to the Client for its own services under its own terms with the Client. The Partner is not responsible for the flights, and Archē is not responsible for the Partner’s own services to its clients."),
  C("11.2", "Neither party is liable to the other for loss of profit, loss of business or indirect loss. Archē’s total liability to the Partner under this agreement is limited to the Partner Shares paid and payable in the 12 months before the claim."),
  C("11.3", "The Partner is responsible to Archē for any loss, fine and reasonable legal cost Archē suffers because the Partner broke clauses 5.1, 6, 7 or 8."),
  C("11.4", "Clause 11.2 does not limit Partner Shares due, clause 11.3, liability for fraud, or anything the law does not allow to be limited."),

  H("12. General"),
  C("12.1", "This agreement is the whole agreement between the parties on its subject. Changes are valid only in writing signed by both parties, except a change to the Archē fee under clause 13.5."),
  C("12.2", "The Partner may not transfer this agreement. Archē may transfer it to a company in its group or to a buyer of its business, on notice."),
  C("12.3", "Notices are given by email to the addresses in Schedule 1 and take effect on the next business day in Singapore."),
  C("12.4", "No person other than the parties has any right under the Contracts (Rights of Third Parties) Act 2001 to enforce any term of this agreement."),
  C("12.5", "If any term is invalid or unenforceable in any place, it is limited to the extent needed there and the rest of the agreement continues."),
  C("12.6", "This agreement may be signed in counterparts and by electronic signature, each of which is an original. It is in English; any translation is for convenience only."),
  C("12.7", "This agreement and any dispute arising from it are governed by the laws of Singapore."),
  C("12.8", "The parties first try to settle any dispute by discussion for 30 days. Any dispute arising out of or in connection with this agreement, including any question about its existence, validity or termination, that is not settled in that time shall be referred to and finally resolved by arbitration administered by the Singapore International Arbitration Centre (SIAC) under the Arbitration Rules of the SIAC for the time being in force. The seat of arbitration is Singapore, the tribunal consists of one arbitrator, and the language is English. Either party may still seek urgent interim relief from any competent court."),

  H("13. Words used in this agreement"),
  C("13.1", B("Booking"), ": a charter flight, or a set of flights on one charter confirmation, for which Archē has issued a charter confirmation to a Client."),
  C("13.2", B("Client"), ": a person or company the Partner introduces under clause 2, and any company that books or pays for that person’s Booking."),
  C("13.3", B("Introduction"), ": one enquiry from a Client that the Partner registers under clause 2. Each Introduction has its own Introduction ID."),
  C("13.4", B("Introduced Booking"), ": the Booking or Bookings Archē confirms for an Introduction, which may include several flights."),
  C("13.5", B("Archē fee"), ": the fee of 9% in the charter price on Archē’s charter confirmation for a Booking, as recorded in the Partner Portal. If Archē sets a different fee on a Booking, the Partner Share and any client discount are still worked out on the fee of 9%. The Archē fee does not include the fee on costs added to the Booking during or after the trip, or costs Archē charges at cost under clause B13 of its charter confirmation; those are not shared with the Partner. Archē sets the fee it charges alone; a change to it needs no consent from the Partner and does not change the Partner Share."),
  C("13.6", B("Completed Booking"), ": a Booking in which every flight has been operated and landed, the Client has paid in full and the payment has cleared in Archē’s account, all costs beyond the price have been charged and settled, and the operator and suppliers have been paid."),
  C("13.7", B("Partner Portal"), ": the Partner’s page in Archē’s online portal, where the Partner registers Introductions and sees what clause 1.4 describes."),
  C("13.8", B("Partner Share"), ": the amount payable to the Partner under clause 1."),

  H("Signatures"),
  table([["For Arche Aviation Pte. Ltd.", "For the Partner"], ["Name:", "Name:"], ["Title: Director", "Title:"], ["Signature:", "Signature:"], ["Date:", "Date:"]], [4513, 4513], { head: true }),

  new Paragraph({ children: [new PageBreak()] }),
  H("Schedule 1: The parties’ details"),
  P(new TextRun({ text: "To be completed for each Partner.", italics: true, color: MUTED })),
  table([["Detail", "Partner"], ["Company name", PD.company || ""], ["Registration number", PD.reg || ""], ["Registered address", PD.address || ""], ["Country", PD.country || ""], ["Signatory and title", PD.signatory || ""],
    ["Email for notices and invoices", PD.email || ""], ["Tax registration (if any)", PD.tax || ""],
    ["Name, one line and website for Archē’s partners page (clause 9.3)", PD.listing || ""]], [3600, 5426], { head: true }),
  P("", { spacing: { after: 120 } }),
  table([["Detail", "Archē"], ["Contact for introductions", "contact@archeaviation.com"], ["Email for notices and invoices", "finance@archeaviation.com"]], [3600, 5426], { head: true }),

  H("Schedule 2: Example of the Partner Share"),
  P("A Client the Partner introduced books a return flight (the Introduced Booking). The price the Client pays is USD 45,000, the same price as for any other client."),
  table([["", "USD"], ["Price the Client pays", "45,000"], ["Archē fee (9% of the price)", "4,050"], ["Partner Share: 20% of the Archē fee", "810"]], [6426, 2600], { head: true, boldLast: true, rightCols: [1] }),
  P("If the Partner chose a client discount under clause 1.3, the Client pays USD 44,190 (USD 45,000 less USD 810), the charter confirmation shows “Partner ID: [Introduction ID] discount: USD 810”, and nothing is payable to the Partner.", { spacing: { before: 160, after: 120, line: 288 } }),
  P("The Partner Share becomes Payable once the Booking is a Completed Booking, and the Partner Portal then shows USD 810 as Payable. The figures are an example only; the Partner Share on each Booking is worked out from that Booking’s actual Archē fee, as shown in the Partner Portal.", { spacing: { before: 160, after: 120, line: 288 } }),

  H("Schedule 3: Registering an Introduction"),
  P("The Partner registers these details in the Partner Portal:"),
  L("the Client’s name, or the company’s name and the contact person’s name and role;"),
  L("the Client’s work email address and telephone number;"),
  L("in a few words, what the Client is looking for (for example, the route, the dates and the number of passengers), if known;"),
  L("confirmation that the Client agreed to be contacted by Archē, and that Archē may tell the Partner whether the Client books, the status and month of first departure of the Booking, and the Archē fee;"),
  L("where clause 6.3 applies, confirmation that the Partner has told the Client in writing that it receives a share of Archē’s fee."),
  P("The Partner does not send passport copies, payment details or other documents. Archē asks the Client directly for what it needs."),

  ...(FINAL ? [] : [new Paragraph({ children: [new PageBreak()] }),
  new Paragraph({ heading: "Heading1", children: [new TextRun({ text: "Notes for review (remove before sending)", color: ACCENT })] }),
  P("Decided by Morten on 7 December 2026: introductions only (no resale or white label); a flat 20% of the Archē fee, no tiers; for every client a partner introduces, with no check against clients Archē already knew; no escrow; payment against the partner company’s invoice, with the portal amount as the source of truth. The Partner Share comes out of Archē’s own share; the client price and the broker’s commission do not change."),
  P("To confirm before use:"),
  L("Confirmed by Morten on 7 December 2026 (10:15 Bangkok): only the Introduced Booking counts, with no protection period for later bookings (clause 2.4); each Introduction has its own ID so the Partner can see whether the Client booked (clause 2.2); the USD 500 minimum, smaller amounts carried forward (clause 1.5)."),
  L("Decided by Morten on 7 December 2026 (10:24 and 10:27 Bangkok): the Partner may give its share to the Client as a discount instead (clause 1.3), all of it or none, deducted from the price worked out at 9%; costs added during or after the trip are for Archē and its brokers only, never shared with the Partner (clause 13.5)."),
  L("Decided by Morten on 7 December 2026 (06:16 Copenhagen): the Partner Share and the client discount are always 20% of the fee of 9%, also when Archē sets a different fee on a Booking (clause 13.5)."),
  L("Decided by Morten on 7 December 2026 (10:21 Bangkok): the Introduction ID decides which requests are the Partner’s (clause 2.3), and Archē never takes an Introduction outside the Partner (clause 3.2)."),
  L("Payment within 30 days of a correct invoice (clause 1.5), as in draft 0.1; Partner Share on Bookings completing up to 6 months after the end (clause 10.4), as for brokers."),
  L("Partners outside Singapore (for example Thailand, Japan or Hong Kong): any local tax, withholding or registration rules (clause 1.8)."),
  L("Clauses 6.2 and 6.3 with the lawyer for partners who act for their clients (concierges, travel managers, family offices): written disclosure before the Booking is required to avoid a secret commission under the Prevention of Corruption Act 1960."),
  L("Showing the Archē fee to Partners (clause 1.4) is what makes the portal the source of truth; the client’s consent to it is in Schedule 3."),
  L("Decided by Morten on 11 December 2026: both parties may announce the partnership; Archē lists the Partner on a partners page of its website and features it on its own social media, after the Partner approves the wording and logo once (clause 9). Neither names a client, a booking or any figure."),
  L("Draft 0.1 (15% of gross profit, 29 October 2026) is replaced by this draft."),
  ]),
];

const doc = new Document({
  creator: "Arche Aviation Pte. Ltd.", title: FINAL ? "Archē Executive Partner Agreement" : "Archē Executive Partner Agreement (draft 0.4)",
  styles: {
    default: { document: { run: { font: BODY, size: 21, color: INK } } },
    paragraphStyles: [
      { id: "Title", name: "Title", basedOn: "Normal", run: { font: HEAD, size: 44, color: INK }, paragraph: { spacing: { before: 0, after: 80 }, keepNext: true } },
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true, run: { font: HEAD, size: 26, bold: true, color: INK }, paragraph: { spacing: { before: 280, after: 120 }, keepNext: true, outlineLevel: 0 } },
    ],
  },
  numbering: { config: [{ reference: "dash", levels: [{ level: 0, format: LevelFormat.BULLET, text: "–", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 1000, hanging: 360 } } } }] }] },
  sections: [{
    properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1300, bottom: 1300, left: 1440, right: 1440 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [
      new TextRun({ text: "Archē Executive · Partner Agreement · " + VERSION + " · page ", size: 16, color: MUTED }),
      new TextRun({ children: [PageNumber.CURRENT], size: 16, color: MUTED })] })] }) },
    children: body,
  }],
});
Packer.toBuffer(doc).then(b => fs.writeFileSync(process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : FINAL ? "Arche-Partner-Agreement.docx" : "Arche-Partner-Agreement-DRAFT-0.4.docx", b));
