#!/usr/bin/env python3
"""Builds the published copy of Kaze chat: web/ copied to an output folder, its root paths given the site's folder.

GitHub Pages serves this project under https://tastybebe.github.io/kaze-chat/, while the app (and Kaze's own files,
taken unchanged from the phone app) name their files from the site's root ('/static/...'). This copies web/ and puts
the folder in front of every such path, then checks two things before anything is published:
  - no root path is left over (a file that would not load on the site), and
  - nothing that looks like a Claude API key is in the copy. The key is never part of the site: each person types
    their own into the app's Settings, and it stays in that device's browser.

  python3 tools/build_site.py --base /kaze-chat/ --out _site
"""
import argparse
import json
import os
import pathlib
import re
import shutil
import sys
import time
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
WEB = ROOT / 'web'
KEY = re.compile(r'sk-ant-[A-Za-z0-9_-]{16,}')
LEFT = re.compile(r'''["'`(]/static/''')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--base', required=True, help="the site's folder, e.g. /kaze-chat/ (or / for a site at the root)")
    ap.add_argument('--out', required=True)
    a = ap.parse_args()
    base = '/' + a.base.strip('/') + '/' if a.base.strip('/') else '/'
    out = pathlib.Path(a.out).resolve()
    if out == WEB or WEB in out.parents:
        sys.exit('the output folder must not be inside web/')
    if out.exists():
        shutil.rmtree(out)
    shutil.copytree(WEB, out, ignore=shutil.ignore_patterns('.DS_Store'))

    # One versioned script contains the whole school handbook. Installed copies therefore
    # never have to fetch a separate file before sending a question, even on a slow link.
    book = (out / 'skola' / 'Postupy.txt').read_text(encoding='utf-8')
    school = out / 'static' / 'school.js'
    source = school.read_text(encoding='utf-8')
    headings = re.findall(r'^(\d\d\. .+)$', book, re.M)
    if len(headings) != 43 or any(f'"{title} — ' not in source for title in headings):
        sys.exit('School handbook and index do not match')
    check_school_files(out / 'skola', book, headings)
    school.write_text(need(source, 'const embedded = null;', 'const embedded = ' +
                           json.dumps(book, ensure_ascii=False) + ';', school), encoding='utf-8')

    if base != '/':
        # (the files that name root paths: the page, its manifest and cache, the app's scripts and sheets, her body's)
        files = [out / 'index.html', out / 'manifest.json', out / 'sw.js']
        files += sorted((out / 'static').glob('*.js')) + sorted((out / 'static').glob('*.css'))
        files += sorted((out / 'static' / 'avatar').glob('*.js'))
        for f in files:
            s = f.read_text(encoding='utf-8')
            t = s.replace('/static/', base + 'static/')
            if f.name == 'index.html':
                t = need(t, 'href="/manifest.json"', f'href="{base}manifest.json"', f)
            elif f.name == 'manifest.json':
                t = need(t, '"start_url": "/"', f'"start_url": "{base}"', f)
                t = need(t, '"scope": "/"', f'"scope": "{base}"', f)
            elif f.name == 'sw.js':
                t = need(t, "['/', '/manifest.json',", f"['{base}', '{base}manifest.json',", f)
            elif f.name == 'app.js' and f.parent.name == 'static':
                t = need(t, "register('/sw.js')", f"register('{base}sw.js')", f)
            if t != s:
                f.write_text(t, encoding='utf-8')
        for f in files:
            for n, line in enumerate(f.read_text(encoding='utf-8').splitlines(), 1):
                if LEFT.search(line):
                    sys.exit(f'a root path is left in {f.relative_to(out)}:{n}')

    # (each publish names its own scripts and sheets: a browser that still holds the last version's files, which GitHub
    # Pages lets it keep ten minutes, never mixes them with this one's. Her body's modules are left as they are: one
    # module under two addresses would be loaded twice)
    ver = (os.environ.get('GITHUB_SHA') or str(int(time.time())))[:10]
    page = out / 'index.html'
    html, n = re.subn(r'((?:src|href)="[^"?]*/static/[a-z-]+\.(?:js|css))"', r'\1?v=' + ver + '"', page.read_text(encoding='utf-8'))
    if n < 10:
        sys.exit(f'index.html: expected the page\'s scripts and sheets to stamp, found {n}')
    page.write_text(html, encoding='utf-8')

    bad = []
    for f in out.rglob('*'):
        if f.is_file() and f.suffix in {'.html', '.js', '.mjs', '.css', '.json', '.txt', '.md'}:
            if KEY.search(f.read_text(encoding='utf-8', errors='ignore')):
                bad.append(str(f.relative_to(out)))
    if bad:
        shutil.rmtree(out)
        sys.exit('STOPPED: something that looks like a Claude API key is in ' + ', '.join(bad) + '. Nothing was built.')
    print(f'built {out} for {base}')


def check_school_files(folder, book, headings):
    """Keep the public installer limited to the reviewed guide and instructions."""
    bundle = 'skolni-asistent.zip'
    allowed = {'index.html', 'setup.css', 'setup.js', 'Claude-Code.txt', 'Pravidla.txt',
               'Strucna-pravidla.txt', 'ChatGPT-43.txt', 'Projekt.txt', 'Postupy.txt', bundle}
    if {p.name for p in folder.iterdir()} != allowed or not all((folder / f).is_file() for f in allowed):
        sys.exit('Unexpected or missing school setup files')
    summary = (folder / 'ChatGPT-43.txt').read_text(encoding='utf-8')
    if len(summary) > 5000 or re.findall(r'^(\d\d) ', summary, re.M) != [h[:2] for h in headings]:
        sys.exit('Check the length or numbering of the ChatGPT instructions')
    if len((folder / 'Strucna-pravidla.txt').read_text(encoding='utf-8')) > 1500:
        sys.exit('Short instructions exceed 1,500 characters')
    with zipfile.ZipFile(folder / bundle) as z:
        names = z.namelist()
        master = 'skolni-asistent/SKILL.md'
        if len(set(names)) != 44 or len(names) != 44 or master not in names:
            sys.exit('Expected one school skill with 43 references')
        index = z.read(master).decode()
        if KEY.search(index) or 'name: skolni-asistent\n' not in index:
            sys.exit('Check school skill metadata')
        titles = set()
        for path in names:
            if path == master:
                continue
            ref = re.fullmatch(r'skolni-asistent/(references/[a-z-]+[.]md)', path)
            if not ref or f'({ref[1]})' not in index:
                sys.exit('Unexpected school skill attachment')
            content = z.read(path).decode().removeprefix('# ').strip()
            if not content or content not in book:
                sys.exit('School skill and handbook differ')
            titles.add(content.splitlines()[0])
        if titles != {title[4:] for title in headings}:
            sys.exit('Inconsistent school procedure titles')


def need(text, old, new, f):
    if old not in text:
        sys.exit(f'{f.name}: expected {old!r} to give the site folder to')
    return text.replace(old, new)


if __name__ == '__main__':
    main()
