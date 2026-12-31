#!/usr/bin/env python3
"""Build Shrikant Hindi Paste Converter translations.

    python3 bin/i18n/build.py

1. Extracts strings with xgettext into languages/shrikant-hindi-paste-converter.pot
   (shipped in the plugin).
2. For each bin/i18n/<locale>.py (a dict T of msgid -> msgstr), writes
   bin/i18n/build/shrikant-hindi-paste-converter-<locale>.po and .mo (PHP
   strings), and one ...-<locale>-<md5>.json per script (JS strings), named
   the way WordPress looks them up: md5 of the script path relative to the
   plugin folder. These are NOT shipped: on WordPress.org translations come
   from translate.wordpress.org; the .po is what gets imported there. For a
   local test, copy them to wp-content/languages/plugins/.
3. Fails if a string is untranslated or a placeholder doesn't match.
"""
import hashlib
import importlib.util
import io
import json
import os
import re
import subprocess
import sys
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LANG = os.path.join(ROOT, 'languages')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build')
DOMAIN = 'shrikant-hindi-paste-converter'
PHP = ['shrikant-hindi-paste-converter.php', 'uninstall.php'] + sorted('includes/' + f for f in os.listdir(os.path.join(ROOT, 'includes')) if f.endswith('.php') and f != 'index.php')
JS = sorted('assets/js/' + f for f in os.listdir(os.path.join(ROOT, 'assets/js')) if f.endswith('.js'))
HEADER_STRINGS = ['Shrikant Hindi Paste Converter', 'Paste Kruti Dev text from Word into WordPress and it becomes Unicode Hindi. Converts both ways, right in your browser.']
with open(os.path.join(ROOT, 'shrikant-hindi-paste-converter.php'), encoding='utf-8') as f:
    VERSION = re.search(r'^ \* Version: *(\S+)', f.read(), re.M).group(1)
PLURALS = {'hi_IN': 'nplurals=2; plural=(n != 1);'}
PH = re.compile(r'%(?:\d+\$)?[sd]|%%')


DATES = re.compile(r'(POT-Creation-Date|PO-Revision-Date): [^\\"]*|"translation-revision-date":"[^"]*"')


def write_if_changed(path, text):
    """Write text unless the file only differs in its dates. Returns True if written."""
    if os.path.exists(path):
        with open(path, encoding='utf-8') as f:
            if DATES.sub('', f.read()) == DATES.sub('', text):
                return False
    with open(path, 'w', encoding='utf-8') as f:
        f.write(text)
    return True


def run(args):
    subprocess.run(args, cwd=ROOT, check=True)


def unq(s):
    return json.loads('"' + s + '"') if s else ''


def q(s):
    return json.dumps(s, ensure_ascii=False)


def parse(path):
    out, cur, field = [], None, None
    for line in open(path, encoding='utf-8'):
        line = line.rstrip('\n')
        if not line.strip():
            if cur and cur.get('id'):
                out.append(cur)
            cur, field = None, None
            continue
        cur = cur or {'refs': [], 'comments': [], 'id': None, 'plural': None, 'ctx': None}
        if line.startswith('#:'):
            cur['refs'] += line[2:].split()
        elif line.startswith('#.'):
            cur['comments'].append(line[2:].strip())
        elif line.startswith('#'):
            continue
        else:
            m = re.match(r'^(msgctxt|msgid_plural|msgid|msgstr(?:\[\d\])?) "(.*)"$', line)
            if m:
                field = {'msgctxt': 'ctx', 'msgid': 'id', 'msgid_plural': 'plural'}.get(m.group(1))
                if field:
                    cur[field] = unq(m.group(2))
            elif line.startswith('"') and field:
                cur[field] = (cur[field] or '') + unq(line[1:-1])
    if cur and cur.get('id'):
        out.append(cur)
    return out


def extract():
    php_pot, js_pot = os.path.join(LANG, 'php.tmp.pot'), os.path.join(LANG, 'js.tmp.pot')
    common = ['xgettext', '--from-code=UTF-8', '--add-comments=translators:', '--no-wrap', '--sort-by-file']
    run(common + ['--language=PHP', '--keyword=__', '--keyword=_e', '--keyword=esc_html__', '--keyword=esc_html_e', '--keyword=esc_attr__', '--keyword=esc_attr_e', '--keyword=_n:1,2', '--keyword=_x:1,2c', '-o', php_pot] + PHP)
    run(common + ['--language=JavaScript', '--keyword=__', '--keyword=_n:1,2', '--keyword=_x:1,2c', '-o', js_pot] + JS)
    entries = parse(php_pot) + parse(js_pot)
    os.remove(php_pot)
    os.remove(js_pot)
    for s in HEADER_STRINGS:
        entries.append({'refs': ['shrikant-hindi-paste-converter.php'], 'comments': ['Plugin name.' if s == HEADER_STRINGS[0] else 'Plugin description.'], 'id': s, 'plural': None, 'ctx': None})
    merged = {}
    for e in entries:
        key = (e['ctx'], e['id'])
        if key in merged:
            merged[key]['refs'] += e['refs']
            merged[key]['comments'] = merged[key]['comments'] or e['comments']
        else:
            merged[key] = e
    return list(merged.values())


def header(locale=None):
    now = datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M+0000')
    h = [
        'Project-Id-Version: Shrikant Hindi Paste Converter ' + VERSION,
        'Report-Msgid-Bugs-To: https://wordpress.org/support/plugin/shrikant-hindi-paste-converter/',
        'POT-Creation-Date: ' + now,
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: 8bit',
        'X-Domain: ' + DOMAIN,
    ]
    if locale:
        h += ['PO-Revision-Date: ' + now, 'Last-Translator: Shri Kant Gaur', 'Language-Team: ' + locale, 'Language: ' + locale, 'Plural-Forms: ' + PLURALS.get(locale, 'nplurals=2; plural=(n != 1);')]
    return 'msgid ""\nmsgstr ""\n' + ''.join(q(x + '\n') + '\n' for x in h)


def write_po(path, entries, tr=None, locale=None):
    f = io.StringIO()
    f.write('# Shrikant Hindi Paste Converter. Copyright (C) Shri Kant Gaur. GPLv2 or later.\n')
    f.write(header(locale) + '\n')
    for e in entries:
        for c in e['comments']:
            f.write('#. ' + c + '\n')
        f.write('#: ' + ' '.join(e['refs']) + '\n')
        if e['ctx']:
            f.write('msgctxt ' + q(e['ctx']) + '\n')
        f.write('msgid ' + q(e['id']) + '\n')
        t = tr.get(e['id']) if tr else None
        if e['plural']:
            f.write('msgid_plural ' + q(e['plural']) + '\n')
            forms = t if isinstance(t, list) else ['', '']
            for i, form in enumerate(forms):
                f.write('msgstr[%d] %s\n' % (i, q(form)))
        else:
            f.write('msgstr ' + q(t if isinstance(t, str) else '') + '\n')
        f.write('\n')
    return write_if_changed(path, f.getvalue())


def check(entries, tr, locale):
    problems = []
    for e in entries:
        t = tr.get(e['id'])
        if t is None:
            problems.append('untranslated: ' + e['id'])
            continue
        forms = t if isinstance(t, list) else [t]
        if bool(e['plural']) != isinstance(t, list):
            problems.append('plural mismatch: ' + e['id'])
        for form in forms:
            if sorted(PH.findall(form)) != sorted(PH.findall(e['id'])):
                problems.append('placeholders differ: %r -> %r' % (e['id'], form))
    unused = set(tr) - {e['id'] for e in entries}
    problems += ['unused: ' + u for u in sorted(unused)]
    if problems:
        sys.exit(locale + ':\n  ' + '\n  '.join(problems))


def write_json(entries, tr, locale):
    for script in JS:
        messages = {'': {'domain': 'messages', 'lang': locale, 'plural-forms': PLURALS.get(locale, 'nplurals=2; plural=(n != 1);')}}
        for e in entries:
            if any(r.split(':')[0] == script for r in e['refs']):
                t = tr[e['id']]
                messages[(e['ctx'] + '\u0004' if e['ctx'] else '') + e['id']] = t if isinstance(t, list) else [t]
        data = {'translation-revision-date': datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M+0000'), 'generator': 'bin/i18n/build.py', 'domain': 'messages', 'locale_data': {'messages': messages}}
        name = '%s-%s-%s.json' % (DOMAIN, locale, hashlib.md5(script.encode()).hexdigest())
        write_if_changed(os.path.join(OUT, name), json.dumps(data, ensure_ascii=False, separators=(',', ':')))
        print('  ', name, '<-', script, '(%d strings)' % (len(messages) - 1))


def main():
    entries = extract()
    write_po(os.path.join(LANG, DOMAIN + '.pot'), entries)
    print('languages/%s.pot: %d strings' % (DOMAIN, len(entries)))
    here = os.path.dirname(os.path.abspath(__file__))
    if '--list' in sys.argv:
        for e in entries:
            print(json.dumps([e['id'], e['plural']], ensure_ascii=False))
        return
    for f in sorted(os.listdir(here)):
        if not re.match(r'^[a-z]{2,3}(_[A-Z]{2})?\.py$', f):
            continue
        locale = f[:-3]
        spec = importlib.util.spec_from_file_location(locale, os.path.join(here, f))
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        check(entries, mod.T, locale)
        os.makedirs(OUT, exist_ok=True)
        po = os.path.join(OUT, '%s-%s.po' % (DOMAIN, locale))
        if write_po(po, entries, mod.T, locale) or not os.path.exists(po[:-3] + '.mo'):
            run(['msgfmt', '--check', '-o', po[:-3] + '.mo', po])
        print(locale + ': .po, .mo')
        write_json(entries, mod.T, locale)


if __name__ == '__main__':
    main()
