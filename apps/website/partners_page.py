"""Our partners page (Morten, 11 Dec 2026: "a partnership section on the website"; Partner Agreement clause 9.3). Built only
when content/partners.json lists a partner: then /partners.html is written in the careers page's style and the footer menu
gets "Partners". With an empty list there is no page and no link, so a partner goes live by adding its entry, the simple
switch. An entry comes from the portal's Partners screen ("On our website"): an Active partner whose signed agreement has
clause 9 and who approved the listing in writing. Name, one line, its own website, country; never a client, a booking or a
figure. check_site.py checks every entry and the page."""
import os, json, re, html, datetime
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "content", "partners.json")
DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

def load():
    if not os.path.exists(SRC): return []
    return json.load(open(SRC, encoding="utf-8")).get("partners", [])

def problems():
    out, today = [], datetime.date.today().isoformat()
    for i, p in enumerate(load()):
        k = f"content/partners.json entry {i + 1}"
        for f in ("name", "line", "url", "country", "since", "approved"):
            if not str(p.get(f, "")).strip(): out.append(f"{k}: missing {f}")
        if p.get("url") and not re.match(r"^https://[^\s<>\"]+$", p["url"]): out.append(f"{k}: url must start with https://")
        for f in ("since", "approved"):
            if p.get(f) and (not DATE.match(p[f]) or p[f] > today): out.append(f"{k}: {f} must be a date, not in the future")
        if p.get("since") and p.get("approved") and p["approved"] < p["since"] and False: pass
        if re.search(r"\d+\s*%|USD|\$|S\$|fee|commission|share", " ".join(str(p.get(f, "")) for f in ("name", "line")), re.I): out.append(f"{k}: no figures, fees or shares on the website")
    built = os.path.join(HERE, "site", "partners.html")
    if load() and not os.path.exists(built): out.append("partners.html missing although content/partners.json lists partners: run build.py")
    if not load() and os.path.exists(built): out.append("site/partners.html exists although no partner is listed")
    return out

PAGE = """<!doctype html>
<!-- Our partners (Morten, 11 Dec 2026; Partner Agreement clause 9.3). Built by partners_page.py from content/partners.json. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Our partners · Archē Executive</title>
<link rel="icon" href="/assets/arche-executive-logo.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@600&family=Prata&family=Hanken+Grotesk:wght@300;400;600&display=swap" rel="stylesheet">
<style>
:root { --bg:#34373d; --text:#c6cbd2; --ink:#f3f5f8; --muted:#a3a9b1; --line:rgba(243,245,248,0.14); --accent:#a9bdd4; }
body { margin:0; background:var(--bg); color:var(--text); font:300 16px/1.7 'Hanken Grotesk', system-ui, sans-serif; -webkit-font-smoothing:antialiased; }
main { max-width:760px; margin:0 auto; padding:48px 16px 80px; }
a { color:var(--accent); }
.brand { display:block; text-align:center; text-decoration:none; color:var(--ink); font:600 30px/1 Cinzel, serif; letter-spacing:.22em; margin-bottom:40px; }
h1 { font:400 clamp(30px,5vw,42px)/1.2 Prata, serif; color:var(--ink); margin:0 0 8px; }
h2 { font:400 21px/1.3 Prata, serif; color:var(--ink); margin:36px 0 8px; padding-top:20px; border-top:1px solid var(--line); }
.muted { color:var(--muted); font-size:14px; }
.pt { padding:14px 0; border-top:1px solid var(--line); }
.pt h3 { font:400 19px/1.3 Prata, serif; color:var(--ink); margin:0 0 2px; }
.pt p { margin:0; }
</style>
</head>
<body>
<main>
<a class="brand" href="/">ARCHĒ</a>
<h1>Our partners</h1>
<p class="muted">Businesses whose clients fly privately and who introduce them to Archē Executive. Our partners introduce; we arrange every flight, check every operator and handle every payment ourselves.</p>
{items}
<h2>Becoming a partner</h2>
<p>Travel agents, concierge services, family offices, private banks and hotels can introduce their clients to us. Write to <a href="mailto:contact@archeaviation.com">contact@archeaviation.com</a>.</p>
<p class="rule" style="margin:48px 0 0;text-align:center;font-size:13px;font-weight:500;letter-spacing:0.18em;text-transform:uppercase;color:#a9bdd4">Any aircraft, any route, upon availability.</p>
<p class="muted" style="text-align:center"><a href="/privacy.html">Privacy notice</a> · <a href="/website-terms.html">Website terms of use</a> · <a href="/">Back to Archē Executive</a></p>
</main>
</body>
</html>
"""

def write(out_dir):
    dest, ps = os.path.join(out_dir, "partners.html"), load()
    if not ps:
        if os.path.exists(dest): os.remove(dest)
        return False
    e = html.escape
    items = "\n".join(f'<div class="pt"><h3><a href="{e(p["url"])}" target="_blank" rel="noopener">{e(p["name"])}</a></h3><p>{e(p["line"])}</p><p class="muted">{e(p["country"])}</p></div>' for p in sorted(ps, key=lambda p: p["since"]))
    open(dest, "w", encoding="utf-8").write(PAGE.replace("{items}", items))
    return True
