#!/usr/bin/env python3
"""No design-tool text around the photos on the public site (8 Dec 2026).

The photos on the site sit in the design tool's <image-slot>. Even with its photo filled, the slot kept its editing
layer: the size note it shows when empty ("Aviation Advisory · 4:5 portrait · min 1600 × 2000 px"), "or browse
files", "This photo needs attribution" and Replace / Edit buttons. A browser hides that layer, but screen readers,
search engines, AI page readers and link previews read it out, and a slow phone could show the empty frame before
the photo arrived (reported 8 Dec 2026 as "exposed CMS placeholder text on the live homepage").

This step, run near the end of build.py:
  - takes the size and framing notes out of every placeholder in the served pages (HTML and the page's own data),
    so each photo keeps only a plain description ("Aviation Advisory", "Singapore", "Gulfstream G650ER");
  - makes the served slot script read-only: no upload words, no attribution tile text, no Replace / Edit buttons,
    no upload icon, nothing shown while the photo loads; the description becomes the photo's text for screen readers.
check_site.py fails if any of the old words come back in a served file.
"""
import os, re

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(HERE, "site")

NOTES = [
    (re.compile(r" · cabin interior or crew detail"), ""),
    (re.compile(r" · \d+:\d+(?: portrait| landscape)? · min \d+ × \d+ px(?: · [^\"'<>{}]*)?"), ""),
    (re.compile(r"Office photo · "), ""),
    (re.compile(re.escape(" + (st.photo ? ' · ' + st.photo : '')")), ""),   # the step photos' shot notes ("ADVISOR ON CALL")
    (re.compile(r", photo: '[A-Z][A-Z ]+'"), ""),   # ... and the notes themselves in the steps' data
]
LEFT = re.compile(r"min \d+ × \d+ px|browse files|needs attribution|Office photo · |Drop an image|st\.photo \?")

SLOT_PATCH = [
    ("'  <div class=\"empty\" part=\"empty\">' + icon +", "'  <div class=\"empty\" part=\"empty\" aria-hidden=\"true\">' +"),
    ("'    <div class=\"sub\">or <u>browse files</u></div></div>' +", "'    <div class=\"sub\"></div></div>' +"),
    ("'  <div class=\"attr-error\" part=\"attribution-error\">' + warnIcon +", "'  <div class=\"attr-error\" part=\"attribution-error\" aria-hidden=\"true\">' +"),
    ("'    <div class=\"cap\">This photo needs attribution</div></div>' +", "'    <div class=\"cap\"></div></div>' +"),
    ("'<div class=\"ctl\" popover=\"manual\" data-dc-edit-transparent><button data-act=\"replace\" title=\"Replace image\">Replace</button>' +",
     "'<div class=\"ctl\" popover=\"manual\" aria-hidden=\"true\" data-dc-edit-transparent><button data-act=\"replace\" tabindex=\"-1\"></button>' +"),
    ("'  <button data-act=\"edit\" title=\"Reframe image\">Edit</button></div>' +", "'  <button data-act=\"edit\" tabindex=\"-1\"></button></div>' +"),
    ("this._cap.textContent = this.getAttribute('placeholder') || 'Drop an image';",
     "this._cap.textContent = ''; { const d = (this.getAttribute('placeholder') || '').trim(); if (d) { this.setAttribute('role', 'img'); this.setAttribute('aria-label', d); } }"),
]


def clean(t):
    for rx, rep in NOTES:
        t = rx.sub(rep, t)
    return t


def run():
    p = os.path.join(SITE, "image-slot.js")
    t = open(p, encoding="utf-8").read()
    t = re.sub(r"/\* BEGIN USAGE \*/.*?/\* END USAGE \*/\n?", "", t, flags=re.S)   # the design tool's usage notes
    for a, b in SLOT_PATCH:
        if b in t:
            continue
        assert t.count(a) == 1, "image-slot.js changed, cannot patch: " + a[:60]
        t = t.replace(a, b)
    open(p, "w", encoding="utf-8").write(t)
    n = 0
    for root, _, files in os.walk(SITE):
        for f in files:
            if not f.endswith((".html", ".js")) or f == "image-slot.js":
                continue
            fp = os.path.join(root, f)
            s = open(fp, encoding="utf-8").read()
            c = clean(s)
            if c != s:
                open(fp, "w", encoding="utf-8").write(c); n += 1
    print(f"  photo text: design notes removed in {n} files, slot script read-only")


def leftovers(site=SITE):
    out = []
    for root, _, files in os.walk(site):
        for f in files:
            if f.endswith((".html", ".js")):
                fp = os.path.join(root, f)
                m = LEFT.findall(open(fp, encoding="utf-8", errors="replace").read())
                if m:
                    out.append(f"{os.path.relpath(fp, HERE)}: design-tool photo text left ({', '.join(sorted(set(m)))})")
    return out


if __name__ == "__main__":
    run()
    print("\n".join(leftovers()) or "no design-tool photo text left")
