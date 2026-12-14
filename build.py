#!/usr/bin/env python3
"""Build the site: python3 build.py

Edit the files in src/, then run this. It writes every page (index.html, concertina.html, ...)
next to this script. Don't edit those built pages by hand: the next build overwrites them.

  src/pages/<page>.html   one file per page: settings between the --- lines, then the page's content
  src/components/*.html   pieces shared by every page; a page pulls one in with {{> name}}
  src/photos.json         the Photograph page's tiles, one photo per line, in display order

Template rules:
  {{> name}}     insert src/components/name.html
  {{name}}       insert the page's setting called name (from its --- block)
  {{photo-grid}} the Photograph page's tile grid, built from src/photos.json
  A line whose {{setting}} is empty is left out (so pages without a sub-heading get no empty line).
Stdlib only. Safe to rerun.
"""
import hashlib, html, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "src")
EAGER = 0                     # Photograph page: first N tiles load straight away (0: all lazy, as the tiles are shuffled on load)
MAX_BYTES = 24_000_000        # no image the site uses may be this big or bigger
TILE_WIDTHS = [("(min-width: 1650px) ", 413, "px"), ("(min-width: 900px) ", 25, "vw"),
               ("(min-width: 600px) ", 34, "vw"), ("", 50, "vw")]   # tile width at each breakpoint (css/photograph.css)

TOKEN = re.compile(r"\{\{\s*(>\s*)?([\w-]+)\s*\}\}")


def read_page(path):
    text = open(path, encoding="utf-8").read()
    m = re.match(r"---\n(.*?)\n---\n", text, re.S)
    if not m:
        sys.exit("%s: needs a --- settings block at the top" % path)
    settings = {}
    for line in m.group(1).splitlines():
        if line.strip():
            key, colon, value = line.partition(":")
            if not colon or " " in key.strip():
                sys.exit("%s: settings line needs 'name: value' (keep each setting on one line): %r" % (path, line))
            settings[key.strip()] = value.strip()
    return settings, text[m.end():]


def component(name):
    path = os.path.join(SRC, "components", name + ".html")
    if not os.path.isfile(path):
        sys.exit("unknown component {{> %s}} (no %s)" % (name, os.path.relpath(path, HERE)))
    return open(path, encoding="utf-8").read().rstrip("\n")


def render(text, settings, page, depth=0):
    if depth > 10:
        sys.exit("components include each other in a loop")
    out = []
    for line in text.split("\n"):
        keys = [m.group(2) for m in TOKEN.finditer(line) if not m.group(1) and m.group(2) != "photo-grid"]
        if keys and any(not settings.get(k) for k in keys):
            continue                                      # empty setting: drop the whole line
        def fill(m):
            if m.group(1):
                return render(component(m.group(2)), settings, page, depth + 1)
            if m.group(2) == "photo-grid":
                return photo_grid()
            return html.escape(settings[m.group(2)])
        out.append(TOKEN.sub(fill, line))
    return "\n".join(out)


def photo_grid():
    tiles = json.load(open(os.path.join(SRC, "photos.json"), encoding="utf-8"))
    rows = ['<ul class="ph-grid" role="list">']
    for i, t in enumerate(tiles):
        ratio = max(1.0, t["w"] / t["h"])                 # the square crop shows the short side
        sizes = ", ".join("%s%g%s" % (q, round(n * ratio, 1), u) for q, n, u in TILE_WIDTHS)
        a = '<a class="ph-tile" href="%s"%s>' % (t["href"], ' data-srcset="%s"' % t["full_srcset"] if t.get("full_srcset") else "")
        img = '<img src="%s"%s width="%d" height="%d" alt="%s"%s decoding="async">' % (
            t["src"], ' srcset="%s" sizes="%s"' % (t["srcset"], sizes) if t.get("srcset") else "",
            t["w"], t["h"], html.escape(t["alt"]), ' loading="lazy"' if i >= EAGER else "")
        rows.append("        <li>%s%s</a></li>" % (a, img))
    rows.append("      </ul>")
    return "\n".join(rows)


def cover_labels(page_html, titles):
    """Give every project cover a data-label ("Title - Sub") for the label that follows the mouse,
    and a data-title ("Title") for the home page heading (cover-title.js)."""
    def add(m):
        label, title = titles.get(m.group(2), ("", ""))
        return (m.group(1) + (' data-label="%s"' % html.escape(label) if label else "")
                + (' data-title="%s"' % html.escape(title) if title else ""))
    return re.sub(r'(<a class="project-cover[^"]*" href="([^"]+)")', add, page_html)


def stamp_versions(page_html):
    """Add ?v=<fingerprint> to the site's own CSS and JS links. A browser keeps those files for a while
    (GitHub Pages says 10 minutes); the fingerprint changes when a file changes, so it fetches the new one."""
    def add(m):
        p = os.path.join(HERE, m.group(2))
        if not os.path.isfile(p):
            return m.group(0)
        with open(p, "rb") as fh:
            v = hashlib.sha1(fh.read()).hexdigest()[:8]
        return '%s="%s?v=%s"' % (m.group(1), m.group(2), v)
    return re.sub(r'(href|src)="((?!https?:)[^"?#]+\.(?:css|js))"', add, page_html)


def check_files(name, page_html):
    """Every local file the page points at exists, and images are under 24 MB."""
    refs = set(re.findall(r'(?:src|href|data-src)="([^"#:?]+)"', page_html))
    for s in re.findall(r'(?:srcset|data-srcset)="([^"]+)"', page_html):
        refs.update(p.split()[0] for p in s.split(",") if p.strip())
    problems = []
    for ref in sorted(refs):
        p = os.path.join(HERE, ref)
        if ref.startswith(("http", "mailto", "data")):
            continue
        if not os.path.isfile(p):
            problems.append("missing " + ref)
        elif re.search(r"\.(jpe?g|png|gif|webp)$", ref, re.I) and os.path.getsize(p) >= MAX_BYTES:
            problems.append("over 24 MB " + ref)
    for p in problems:
        print("  %s: %s" % (name, p))
    return len(problems)


def main():
    pages = {}
    for f in sorted(os.listdir(os.path.join(SRC, "pages"))):
        if f.endswith(".html"):
            pages[f] = read_page(os.path.join(SRC, "pages", f))
    titles = {f: (" - ".join(x for x in (s.get("title"), s.get("sub")) if x), s.get("title", "")) for f, (s, _) in pages.items()}
    errors = 0
    for f, (settings, body) in pages.items():
        page = "\n".join([
            render(component("head"), settings, f),
            '  <body class="transition-enabled">',
            render(component("site-header"), settings, f),
            render(body.rstrip("\n"), settings, f),
            render(component("site-footer"), settings, f),
        ]) + "\n"
        page = page.replace("<!DOCTYPE HTML>\n", "<!DOCTYPE HTML>\n<!-- Built by build.py from src/pages/%s. Edit that file, then run: python3 build.py -->\n" % f, 1)
        page = cover_labels(page, titles)
        errors += check_files(f, page)
        page = stamp_versions(page)
        with open(os.path.join(HERE, f), "w", encoding="utf-8") as out:
            out.write(page)
    print("built %d pages%s" % (len(pages), ", %d problem(s) listed above" % errors if errors else ", all files found"))
    if errors:
        sys.exit(1)


if __name__ == "__main__":
    main()
