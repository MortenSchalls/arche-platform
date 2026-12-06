"""A page for addresses that do not exist (launch audit, 6 Dec 2026): Vercel serves site/404.html for any unknown
address, so a visitor who follows an old or mistyped link stays with Archē Executive and finds the way back. Plain
static page in the site's colours and fonts, no scripts, not in the sitemap, closed to search engines."""
import os
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "site")

PAGE = """<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Page not found · Archē Executive</title><meta name="robots" content="noindex">
<link rel="icon" type="image/png" sizes="32x32" href="/assets/icon-32.png">
<link href="/fonts/fonts.css" rel="stylesheet">
<style>
html,body{margin:0;background:#2b2e33;color:#e9ecef;font-family:'Hanken Grotesk',system-ui,sans-serif}
main{position:relative;z-index:1;min-height:100vh;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;padding:48px 24px;max-width:640px;margin:0 auto}
main>a>img{width:160px;height:auto;margin-bottom:40px}
h1{font-family:'Prata',Georgia,serif;font-weight:400;font-size:clamp(30px,6vw,44px);line-height:1.2;margin:0 0 18px;color:#fff}
p{font-size:17px;line-height:1.7;margin:0 0 14px;color:#cfd6de}
a{color:#fff;text-underline-offset:3px}
a:focus-visible{outline:2px solid #fff;outline-offset:3px}
nav{display:flex;flex-wrap:wrap;gap:12px 28px;margin:20px 0 36px;font-size:16px}
small{font-size:13px;color:#b9c2cc}
.wm{position:fixed;inset:0;z-index:0;pointer-events:none;display:flex;align-items:center;justify-content:center}
.wm img{position:absolute;margin:0;width:min(900px,120vw)}
.wm .c{opacity:.11;width:min(620px,90vw)}.wm .j{opacity:.15}
</style></head>
<body><div class="wm" aria-hidden="true"><img class="c" src="/assets/compass-rose.svg" alt=""><img class="j" src="/assets/jet-line-watermark-wide.webp" alt=""></div><main>
<a href="/"><img src="/assets/arche-executive-logo.png" alt="Archē Executive"></a>
<h1>This page is not here</h1>
<p>The address may be old or mistyped. Everything else is where you left it.</p>
<nav aria-label="Main pages"><a href="/">Home</a><a href="/destinations/">Destinations</a><a href="/aircraft/">Aircraft</a><a href="/contact/">Contact us</a></nav>
<p>Or write to <a href="mailto:contact@archeaviation.com">contact@archeaviation.com</a>: we reply within the hour.</p>
<p><small>Any aircraft, any route, upon availability.</small></p>
</main></body></html>
"""

def run():
    open(os.path.join(OUT, "404.html"), "w", encoding="utf-8").write(PAGE)
    print("  404 page written")

if __name__ == "__main__":
    run()
