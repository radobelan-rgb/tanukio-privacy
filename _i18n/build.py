"""Builds the language versions of the Tanukio landing page.

    python _i18n/build.py                 # pages only
    python _i18n/build.py --shots DIR     # pages + screenshots from DIR/<lang>/NN-*.png

English is the default and lives at /. Every other language lives at /<lang>/.
The old /app/ addresses (GitHub Pages) are kept as small redirect pages, see LEGACY_APP.
Texts are in _i18n/strings/<lang>.json; the page layout is _i18n/template.html.
Jekyll skips folders that start with "_", so this folder is not published.
"""
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT
SITE = "https://tanukio.app/"
LEGACY_HOST = "radobelan-rgb.github.io"
LANGS = ["en", "sk", "cs", "de", "es", "fr", "hu", "it", "pl", "tr"]
DEFAULT = "en"
SHOTS = ["01-dnes", "02-pridat", "03-blocek", "04-historia", "05-prehlady", "06-rozpocet", "07-doklady", "08-nastavenia"]

PLAY_SVG = ('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 3.5 15 12 4.5 20.5V3.5Zm11.8 7.4 2.9-1.8c.9-.6 1.6-.2 1.6.9v4c0 '
            '1.1-.7 1.5-1.6.9l-2.9-1.8L17.7 12l-1.4-1.1ZM6.1 2.8l9 7.3 2.4-1.5-10-5.7c-.5-.3-1-.3-1.4-.1Zm0 18.4c.4.2.9.2 1.4-.1l10-5.7-2.4-1.5-9 7.3Z"/></svg>')

# Sends a first-time visitor of /app/ to their phone's language. A choice made in the
# language switcher is remembered and wins. Query string (utm_*) and #hash are kept.
REDIRECT = """  <script>
  (function () {
    var langs = %s;
    var pick = null;
    try { pick = localStorage.getItem('tanukio_lang'); } catch (e) {}
    if (!pick) {
      var prefs = navigator.languages || [navigator.language || ''];
      for (var i = 0; i < prefs.length && !pick; i++) {
        var l = String(prefs[i]).toLowerCase().split('-')[0];
        if (l === 'en') pick = 'en';
        else if (langs.indexOf(l) >= 0) pick = l;
      }
    }
    if (pick && pick !== 'en' && langs.indexOf(pick) >= 0) {
      location.replace(pick + '/' + location.search + location.hash);
    }
  })();
  </script>
"""


# Old GitHub Pages addresses move to tanukio.app with the same query string (utm_*) and #hash.
# On the old host the English page sits where the privacy policy used to be (/tanukio-privacy/),
# so that address goes to the privacy policy.
LEGACY = """  <script>
  if (location.hostname === '%s') location.replace('%s' + location.search + location.hash);
  </script>
"""

# /app/ and /app/<lang>/ were the landing page on GitHub Pages (Instagram ad, bio links).
LEGACY_APP = """<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<title>Tanukio</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="{target}">
<script>location.replace('{target}' + location.search + location.hash);</script>
<meta http-equiv="refresh" content="0; url={target}">
</head>
<body><p><a href="{target}">Tanukio</a></p></body>
</html>
"""


def build_legacy_app():
    for lang in LANGS:
        out = ROOT / "app" / ("" if lang == DEFAULT else lang) / "index.html"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(LEGACY_APP.format(lang=lang, target=url(lang)), encoding="utf-8", newline="\n")


def url(lang):
    return SITE if lang == DEFAULT else f"{SITE}{lang}/"


def play_button(s):
    return (f'<a class="button button-dark button-large play-button js-play" href="https://play.google.com/store/apps/details?id=com.tanukio.app">'
            f'{PLAY_SVG}<span><small>{s["play_small"]}</small><b>Google Play</b></span></a>')


def build_page(lang, s, names):
    base = "" if lang == DEFAULT else "../"
    shots = "".join(
        f'          <li><figure class="phone"><img src="{base}shots/{lang}/{SHOTS[i]}.webp" width="540" height="960" '
        f'alt="{html.escape(s["shot_alt"] + " " + re.sub("<[^>]+>", "", t), quote=True)}" loading="lazy"></figure>'
        f'<h3>{t}</h3><p>{d}</p></li>\n'
        for i, (t, d) in enumerate(s["shots"]))
    faq = "".join(f'      <details><summary>{q}<span>+</span></summary><p>{a}</p></details>\n' for q, a in s["faq"])
    alternates = "".join(f'  <link rel="alternate" hreflang="{l}" href="{url(l)}">\n' for l in LANGS)
    alternates += f'  <link rel="alternate" hreflang="x-default" href="{url(DEFAULT)}">\n'
    switcher = "".join(
        f'<a href="{"" if l == lang else ("../" if lang != DEFAULT else "") + ("" if l == DEFAULT else l + "/")}"'
        f' hreflang="{l}" lang="{l}" data-lang="{l}"{" aria-current=\"true\"" if l == lang else ""}>{names[l]}</a>'
        for l in LANGS)
    values = dict(s)
    values.update(
        lang=lang, base=base, url=url(lang), alternates=alternates, shots=shots, faq=faq,
        switcher=switcher, play_button=play_button(s),
        redirect=(LEGACY % (LEGACY_HOST, SITE + "privacy/") + REDIRECT % json.dumps([l for l in LANGS if l != DEFAULT]))
        if lang == DEFAULT else "",
    )
    page = (ROOT / "_i18n" / "template.html").read_text(encoding="utf-8")

    def fill(m):
        key = m.group(1)
        if key not in values:
            raise KeyError(f"{lang}: missing text '{key}'")
        return str(values[key])

    page = re.sub(r"\{\{(\w+)\}\}", fill, page)
    out = APP / ("" if lang == DEFAULT else lang) / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(page, encoding="utf-8", newline="\n")
    return out


def build_shots(src):
    from PIL import Image
    for lang in LANGS:
        dst = APP / "shots" / lang
        dst.mkdir(parents=True, exist_ok=True)
        for name in SHOTS:
            img = Image.open(Path(src) / lang / f"{name}.png").convert("RGB")
            img.resize((540, 960), Image.LANCZOS).save(dst / f"{name}.webp", "WEBP", quality=82, method=6)


def build_sitemap():
    lines = ['<?xml version="1.0" encoding="UTF-8"?>',
             '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    links = "".join(f'<xhtml:link rel="alternate" hreflang="{l}" href="{url(l)}"/>' for l in LANGS)
    for l in LANGS:
        lines.append(f'  <url><loc>{url(l)}</loc>{links}</url>')
    lines.append(f'  <url><loc>{SITE}privacy/</loc></url>')
    lines.append(f'  <url><loc>{SITE}delete-data/</loc></url>')
    lines.append('</urlset>')
    (ROOT / "sitemap.xml").write_text("\n".join(lines) + "\n", encoding="utf-8", newline="\n")


def main():
    if "--shots" in sys.argv:
        build_shots(sys.argv[sys.argv.index("--shots") + 1])
    strings = {l: json.loads((ROOT / "_i18n" / "strings" / f"{l}.json").read_text(encoding="utf-8")) for l in LANGS}
    names = {l: strings[l]["lang_name"] for l in LANGS}
    ref = set(strings[DEFAULT])
    for l in LANGS:
        if set(strings[l]) != ref:
            raise SystemExit(f"{l}: keys differ from en: {sorted(ref ^ set(strings[l]))}")
        if len(strings[l]["shots"]) != len(SHOTS):
            raise SystemExit(f"{l}: needs {len(SHOTS)} shot captions")
        print(build_page(l, strings[l], names).relative_to(ROOT))
    build_legacy_app()
    build_sitemap()


if __name__ == "__main__":
    main()
