"""Builds index.html, ar/index.html and de/index.html from template.html and strings.py.
Run: python3 src/build.py"""
import json, pathlib, re, sys
from strings import S, JS
here = pathlib.Path(__file__).parent
tpl = (here / "template.html").read_text()
def page(i, ix=""):
    lang = ("en", "ar", "de")[i]
    v = {k: t[i] for k, t in S.items()}
    v |= {"lang": lang, "dir": "rtl" if lang == "ar" else "ltr", "base": "" if i == 0 else "../", "ix": ix,
          "url": "https://sharaf-sec.github.io/" + ("" if i == 0 else lang + "/"),
          "arfont": '<link rel="preload" href="../fonts/readex-ar.woff2" as="font" type="font/woff2" crossorigin>\n' if lang == "ar" else "",
          "js": json.dumps({k: t[i] for k, t in JS.items()}, ensure_ascii=False).replace("<", "\\u003c")}
    for n, l in enumerate(("en", "ar", "de")):
        v["c_" + l] = ' aria-current="true"' if n == i else ""
    out = re.sub(r"\{\{(\w+)\}\}", lambda m: v[m[1]], tpl)
    # the English home link must not be an empty href
    return out.replace('href="" lang="en"', 'href="./" lang="en"')
if __name__ == "__main__":
    root = here.parent
    for i, d in enumerate(("", "ar", "de")):
        (root / d).mkdir(exist_ok=True)
        (root / d / "index.html").write_text(page(i))
