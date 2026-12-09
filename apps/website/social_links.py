"""Archē's own Facebook, Instagram and LinkedIn profiles in the bottom line of every footer (Morten, 7 Dec 2026: "Ad fb and insta
to the footer"; LinkedIn 8 Dec 2026; the WhatsApp Channel 9 Dec 2026). Plain links, no scripts, no embedded feeds or trackers; they open in a new tab. Run by build.py after
the footers exist; check_site.py lists any page whose footer lacks them."""
import os, re
import company
HERE = os.path.dirname(os.path.abspath(__file__)); SITE = os.path.join(HERE, "site")
MARK = "<!--ae:social-->"
A = 'style="color:inherit;text-decoration:none" target="_blank" rel="noopener"'
LINKS = (f'{MARK}<span class="ae-social" style="display:inline-flex;gap:18px;letter-spacing:.1em">'
         f'<a href="{company.INSTAGRAM}" {A}>Instagram</a><a href="{company.FACEBOOK}" {A}>Facebook</a><a href="{company.LINKEDIN}" {A}>LinkedIn</a><a href="{company.WHATSAPP_CHANNEL}" {A}>WhatsApp</a></span>')
ANCHOR = re.compile(r'(©\s*2026 Archē Executive</span>)')

def pages():
    for root, _d, files in os.walk(SITE):
        if "portal-preview" in root: continue
        for f in files:
            if f.endswith(".html"): yield os.path.join(root, f)

def run():
    n = 0
    for p in pages():
        t = open(p, encoding="utf-8").read()
        if "<footer" not in t: continue
        t2 = re.sub(re.escape(MARK) + r'<span class="ae-social".*?</span>', "", t, flags=re.S)
        i = t2.rfind("<footer")
        head, foot = t2[:i], t2[i:]
        foot, k = ANCHOR.subn(r"\1" + LINKS, foot, count=1)
        if k:
            t2 = head + foot
            if t2 != t: open(p, "w", encoding="utf-8").write(t2)
            n += 1
    print("  social links: Facebook, Instagram, LinkedIn and the WhatsApp Channel in the footer of", n, "pages")

def problems():
    out = []
    for p in pages():
        t = open(p, encoding="utf-8").read()
        if "<footer" in t and ANCHOR.search(t[t.rfind("<footer"):]) and (company.INSTAGRAM not in t or company.FACEBOOK not in t or company.LINKEDIN not in t or company.WHATSAPP_CHANNEL not in t):
            out.append(f"{os.path.relpath(p, SITE)}: footer without the Facebook, Instagram, LinkedIn and WhatsApp Channel links (social_links.py)")
    return out

if __name__ == "__main__":
    run()
