"""Company details on the website (Morten, 26 Oct 2026). Change them here only; build.py applies them on every build.
Registered 16 Nov 2026 as Arche Aviation Pte. Ltd., UEN 202652508N (Morten: "we are LIVE"); trading as Archē Executive."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
NAME = "Arche Aviation Pte. Ltd."
ADDRESS = "20 Collyer Quay, #09-01, Singapore 049319"
UEN = "202652508N"   # ACRA registration, incorporated 16 Nov 2026 (statutory registers from the corporate secretary)
EMAIL = "contact@archeaviation.com"   # public enquiry address (Morten, 26 Oct 2026; was charter@archeexecutive.com)
INSTAGRAM = "https://www.instagram.com/archeexecutive/"   # Archē's own profiles, linked in every footer (Morten, 7 Dec 2026: "Ad fb and insta to the footer")
FACEBOOK = "https://www.facebook.com/profile.php?id=61597481843249"
LINKEDIN = "https://www.linkedin.com/company/archeexecutive/"   # added to every footer (Morten, 8 Dec 2026: "still dont see LinkedIn link on the website")
WHATSAPP_CHANNEL = "https://whatsapp.com/channel/0029VbEgjbQ7z4kiJ3ATRV2E"   # Archē's WhatsApp Channel (empty legs, events, news), created 9 Dec 2026; in every footer and the email signature
PRIVACY = "privacy@archeaviation.com"   # data protection requests (alias on contact@, 26 Oct 2026)
PHONE = "+65 6817 7923"       # Singapore business number, e.g. "+65 6123 4567"; also used for WhatsApp. Until set, the preview shows no phone or WhatsApp (email only) and launch blocker 2 stays open; check_site.py checks the format
DESK_24_7 = False     # Morten, 6 Dec 2026: "lets start with normal office hours, soften the wording now and keep item open"; True only once SipTel forwarding and outgoing calls work and someone answers at any hour (office_hours.py)
OFFICE_HOURS = "every day, 09:00 to 18:00 Singapore time"   # Morten, 9 Dec 2026: "keep open Saturday and Sundays" (same as WhatsApp Business hours); phone and WhatsApp hours shown while DESK_24_7 is False
OFFICE_HOURS_SHORT = "Daily 09:00–18:00 SGT"   # the same hours, short form for labels
LINE_ID = ""     # e.g. "@archeexecutive" once the LINE Official Account exists; until then the LINE card is left out
WECHAT_ID = ""   # e.g. "ArcheExecutive" once the WeChat account exists; until then the WeChat card is left out
# The website switch (Morten, 27 Oct 2026: "ensure nothing is live before we switch the website on").
# False (test website, behind Vercel Authentication): with PREVIEW = False every page and draft is built and linked so
#   Morten can use the whole site (with PREVIEW = True drafts are left out, see PUBLIC); every page also says "noindex, nofollow" and robots.txt shuts search engines out, in case the
#   login is ever off. True (launch day): search engines welcome; only approved pages are built and linked; drafts
#   are not published at all.
LAUNCHED = True
# Public preview before the launch (Morten, 17 Nov 2026: "ok for me, do it and show me"): the banks and Avinode need a
#   website now. True: preview.py adds the "Remove before flight" tag and the opening line, and turns every form into
#   the email address (no personal data collected); drafts are left out as at launch; search engines stay shut out
#   (LAUNCHED = False). Public only once Morten turns off the Vercel login after the preview gate
#   (launch_blockers.preview_blockers). At launch: PREVIEW = False, LAUNCHED = True.
PREVIEW = False
# Languages (Morten, 17 Nov 2026: "switch off all languages except English until we have had it checked with a
#   translator"): False publishes English only (english_only.py); the Thai, Chinese and Japanese texts are kept for later.
LANGUAGES_ON = False
PUBLIC = LAUNCHED or PREVIEW   # drafts are not published (launched or preview)
# Ties with the other public website (docs/SEVERANCE.md, Morten 9 Nov 2026): False on severance; nothing else changes.
SHARED_SITE = True
# Launch blockers: launch_blockers.py (record in docs/LAUNCH-BLOCKERS.md). build.py refuses to launch while any is open.
def pairs():
    line = " · ".join(x for x in (NAME, ("UEN " + UEN) if UEN else "", ADDRESS) if x)
    return [
        ("[Legal entity name · registration no. · registered address]", line),
        ("[Legal entity, Pte. Ltd.]", NAME),
        ("[Office address, Singapore]", ADDRESS),
        ('font-size:11.5px">Singapore</span><span>[Office address]</span>', 'font-size:11.5px">Singapore</span><span>' + ADDRESS + '</span>'),
        ("[registered address, Singapore]", ADDRESS),
        ("charter@archeexecutive.com", EMAIL), ("[privacy contact email]", PRIVACY),
        # the translated placeholders: a legal name and address stay as written in every language
        ("[ชื่อนิติบุคคล, Pte. Ltd.]", NAME), ("[法人名称, Pte. Ltd.]", NAME), ("[法人名, Pte. Ltd.]", NAME),
        ("[ที่อยู่สำนักงาน สิงคโปร์]", ADDRESS), ("[办公地址，新加坡]", ADDRESS), ("[オフィス所在地（シンガポール）]", ADDRESS),
        ("[ชื่อนิติบุคคล · เลขทะเบียน · ที่อยู่จดทะเบียน]", line), ("[法人名称 · 注册号 · 注册地址]", line), ("[法人名 · 登録番号 · 登記住所]", line),
    ] + ([("[registration number]", "UEN " + UEN)] if UEN else [])
def run():
    out, changed = os.path.join(HERE, "site"), []
    for f in os.listdir(out):
        p = os.path.join(out, f)
        if not f.endswith((".html", ".js")) or not os.path.isfile(p): continue
        t = open(p, encoding="utf-8").read(); n = t
        for a, b in pairs(): n = n.replace(a, b)
        if n != t: open(p, "w", encoding="utf-8").write(n); changed.append(f)
    return changed
if __name__ == "__main__":
    print("changed:", run())
