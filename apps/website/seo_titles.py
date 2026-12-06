"""Search titles that fit (launch SEO, 6 Dec 2026): search results show about 60 characters of a page title. Where a
title with " · Archē Executive" runs past 65 characters, the brand is left out of the <title> only (the brand stays in
the page, its link previews and its structured data), so the words that say what the page is about are not cut off."""
import os, re, glob
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "site")
BRAND = " · Archē Executive"

def social(s):
    """Link previews: every page carries its own title, description and picture (legal pages had none; the twitter
    lines on some pages repeated the home page's)."""
    t = re.search(r"<title>(.*?)</title>", s, re.S); d = re.search(r'<meta name="description" content="([^"]*)"', s)
    c = re.search(r'<link rel="canonical" href="([^"]*)"', s)
    if not (t and d and c): return s
    og_t = re.search(r'<meta property="og:title" content="([^"]*)"', s)
    title = og_t.group(1) if og_t else t.group(1).strip()
    og_d = re.search(r'<meta property="og:description" content="([^"]*)"', s)
    desc = og_d.group(1) if og_d else d.group(1)
    if not og_t:
        tags = ('<meta property="og:type" content="website">\n<meta property="og:site_name" content="Archē Executive">\n'
                f'<meta property="og:title" content="{title}">\n<meta property="og:description" content="{desc}">\n'
                f'<meta property="og:url" content="{c.group(1)}">\n<meta property="og:image" content="https://archeaviation.com/og-image.jpg">\n'
                '<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta property="og:locale" content="en_GB">\n')
        s = s.replace("</title>", "</title>\n" + tags, 1)
    s = re.sub(r'<meta name="twitter:(card|title|description|image)" content="[^"]*">\s*', "", s)
    tw = (f'<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:title" content="{title}">\n'
          f'<meta name="twitter:description" content="{desc}">\n<meta name="twitter:image" content="https://archeaviation.com/og-image.jpg">\n')
    return s.replace('<meta property="og:locale"', tw + '<meta property="og:locale"', 1) if '<meta property="og:locale"' in s else s.replace("</title>", "</title>\n" + tw, 1)

def run():
    n = 0
    for p in glob.glob(os.path.join(OUT, "**", "*.html"), recursive=True):
        if os.sep + "portal" in p or p.endswith(os.sep + "404.html"): continue
        s0 = open(p, encoding="utf-8").read()
        s = social(s0)
        m = re.search(r"<title>(.*?)</title>", s, re.S)
        if m and m.group(1).endswith(BRAND) and len(m.group(1)) > 65:
            s = s[:m.start(1)] + m.group(1)[:-len(BRAND)] + s[m.end(1):]; n += 1
        if s != s0: open(p, "w", encoding="utf-8").write(s)
    print("  search titles shortened on", n, "pages; link previews on every page")

if __name__ == "__main__":
    run()
