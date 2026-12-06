"""Phone and WhatsApp in office hours until the desk is answered at any hour (Morten, 6 Dec 2026: "lets start with
normal office hours, soften the wording now and keep item open on our list so that it will change once we have this
issues solved").

With company.DESK_24_7 = False, after every other step of the build, the English pages promise no round-the-clock phone:
the "24/7" labels go, the contact desk shows company.OFFICE_HOURS, and "any hour" is taken out where it means calling us.
Replies "within the hour" to written requests stay (CLAUDE.md, 13 Nov 2026). The slogan "Any aircraft. Any hour. One
advisor." and airport facts ("open at any hour") are not touched. The Thai, Chinese and Japanese texts are switched off
(english_only.py) and are revised with the translator's check. Set DESK_24_7 = True when SipTel forwarding and outgoing
calls work and the number is answered at any hour; then the original wording comes back unchanged.
"""
import os, re
import company

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(HERE, "site")
SKIP = ("portal-preview",)


def pairs():
    h = company.OFFICE_HOURS
    return [
        ("24/7 · " + company.PHONE, company.PHONE),
        ("24/7 charter desk", "Charter desk"),
        ("Reach an advisor, any hour.", "Reach an advisor directly."),
        ("Call or message at any hour.", "Call us in office hours, or write at any time: we reply within the hour."),
        ("Call or message directly, at any hour.", "Call or message us directly."),
        ("Replies within the hour, 24/7.", "Replies within the hour."),
        ("One call. Any hour.", "One call. Every detail arranged."),
        ("For departures in the next 24 hours.", company.OFFICE_HOURS_SHORT + ". Outside these hours, email us: we reply within the hour."),
        ("An advisor calls back within the hour.", "An advisor calls you back in office hours."),
        ("shortly.</span></sc-if>", "in office hours (" + company.OFFICE_HOURS_SHORT + ").</span></sc-if>"),
        ("For departures in the next 24 hours, please call.", "For departures in the next 24 hours, call us in office hours (" + company.OFFICE_HOURS_SHORT + ") or email us."),
        ("Call, message or write to our private client desk, day or night, wherever you are.",
         f"Call or message our private client desk, {h}, or write at any time, wherever you are."),
        ('"t3": "Any hour, any day"', '"t3": "Wherever you are"'),
        (">Any hour, any day<", ">Wherever you are<"),
        ('aria-label="Any hour, any day"', 'aria-label="Wherever you are"'),
        ("One team that answers at any hour, wherever you are.", "One team that knows your trip, your people and your preferences."),
        ("At your service, at any hour.", "At your service."),
        # the hidden Thai, Chinese and Japanese texts (audit, 6 Dec 2026); the translator checks them before languages come back
        ("ทีมงานพร้อมดูแล 24/7", "ไม่ว่าคุณจะอยู่ที่ใด"), ("ทีมเดียวที่พร้อมตอบทุกเวลา ไม่ว่าคุณจะอยู่ที่ใด", "ทีมเดียวที่รู้จักการเดินทาง ผู้ร่วมเดินทาง และความต้องการของคุณ"),
        ("โทรครั้งเดียว ได้ทุกเวลา", "โทรครั้งเดียว ทุกรายละเอียดพร้อม"),
        ("全天候服务", "无论您身在何处"), ("无论您身在何处，同一团队随时为您回应。", "同一团队了解您的行程、同行人员和需求。"),
        ("一个电话，随时待命。", "一个电话，细节全安排。"),
        ("24時間対応", "どこにいても"), ("どこにいても、いつでも同じチームが対応します。", "旅程、ご同行の方、ご希望を把握した同じチームが対応します。"),
        ("一本の電話で、いつでも。", "一本の電話で、すべて手配。"),
        ("Reach Archē Executive's private client desk at any hour by phone, WhatsApp or email, or ask for a call back.",
         f"Reach Archē Executive's private client desk by phone or WhatsApp, {h}, or by email at any time."),
    ]


EXTRA = ("day or night", "24/7 ·", "answered at any hour")   # other wording that promises the phone round the clock


def run(verbose=True):
    if getattr(company, "DESK_24_7", True): return
    n = files = 0
    for root, dirs, fs in os.walk(SITE):
        if os.path.relpath(root, SITE).split(os.sep)[0] in SKIP: continue
        for fn in fs:
            if not fn.endswith((".html", ".js", ".json", ".xml", ".txt")): continue
            p = os.path.join(root, fn); t = open(p, encoding="utf-8").read(); o = t
            for a, b in pairs():
                c = t.count(a)
                if c: t = t.replace(a, b); n += c
            if t != o:
                open(p, "w", encoding="utf-8").write(t); files += 1
    if verbose: print(f"office hours: {n} phrases softened in {files} files ({company.OFFICE_HOURS})")


def leftovers():
    """English phrases that still promise the phone at any hour (check_site.py fails on them)."""
    out = []
    if getattr(company, "DESK_24_7", True): return out
    for root, dirs, fs in os.walk(SITE):
        if os.path.relpath(root, SITE).split(os.sep)[0] in SKIP: continue
        for fn in fs:
            if not fn.endswith(".html"): continue
            p = os.path.join(root, fn); t = open(p, encoding="utf-8").read()
            vis = re.sub(r"<script.*?</script>", " ", t, flags=re.S)   # visible English text, not the switched-off translations
            for a in [x for x, y in pairs() if x not in y and not x.startswith(("\"t3\"", "aria-"))] + list(EXTRA):
                if a in vis and a != company.PHONE: out.append(f"{os.path.relpath(p, SITE)}: \"{a[:50]}\" (office hours, office_hours.py)")
    return out
