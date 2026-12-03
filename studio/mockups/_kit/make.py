#!/usr/bin/env python3
# Altamar Digital Studio — sample & mockup kit
# Copyright (c) 2026 Anndy Johnson, operating as Altamar Digital Studio. All rights reserved.
# Proprietary. Not for redistribution.
"""Builds the sample websites and personalised free mockups from a data file and a template.

  python3 make.py samples                 rebuild every public sample in studio/templates/<slug>/
  python3 make.py sample cafe             rebuild one sample
  python3 make.py mockup cafe data.json   build a personalised mockup in studio/mockups/<business-slug>/
  python3 make.py list                    list personalised mockups and their age
  python3 make.py delete <business-slug>  delete a personalised mockup

No dependencies: Python 3.8+ only. See README.md in this folder.
"""
import datetime, html, json, os, re, shutil, sys

KIT = os.path.dirname(os.path.abspath(__file__))
STUDIO = os.path.dirname(os.path.dirname(KIT))          # .../studio
SAMPLES = os.path.join(STUDIO, 'templates')
MOCKUPS = os.path.join(STUDIO, 'mockups')
TZ = 'America/Vancouver'
DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
SCHEMA_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
STUDIO_PHONE = '250-879-5043'
# the sample's identity: a mockup always gets these from the business's own data or not at all
ALWAYS_STRIP = ['logo', 'map_query', 'meta_description', 'email', 'rating', 'reviews', 'badges', 'parking', 'hours_note']
REQUIRED = ['name', 'phone', 'address', 'hours', 'services', 'headline', 'intro']

# ---------------------------------------------------------------- a small Mustache-style engine
# {{x}} escaped · {{{x}}} raw · {{#x}}..{{/x}} list or if · {{^x}}..{{/x}} if not · {{>name}} partial · {{.}} current item
TOKEN = re.compile(r'\{\{(\{|#|\^|/|>|!)?\s*([\w.\-]+)?\s*\}?\}\}')

def lookup(stack, name):
    if name == '.':
        return stack[-1]
    for ctx in reversed(stack):
        cur, ok = ctx, True
        for part in name.split('.'):
            if isinstance(cur, dict) and part in cur:
                cur = cur[part]
            elif isinstance(cur, list) and part.isdigit() and int(part) < len(cur):
                cur = cur[int(part)]
            else:
                ok = False
                break
        if ok:
            return cur
    return None

def parse(tpl):
    root, stack, pos = [], [], 0
    cur = root
    for m in TOKEN.finditer(tpl):
        if m.start() > pos:
            cur.append(('text', tpl[pos:m.start()]))
        kind, name = m.group(1) or '', m.group(2) or ''
        pos = m.end()
        if kind in ('#', '^'):
            node = ('sec' if kind == '#' else 'inv', name, [])
            cur.append(node); stack.append((cur, name)); cur = node[2]
        elif kind == '/':
            cur, open_name = stack.pop()
            assert open_name == name, 'closed {{/%s}} but {{#%s}} is open' % (name, open_name)
        elif kind == '!':
            continue
        else:
            cur.append(({'{': 'raw', '>': 'partial', '': 'var'}[kind], name))
    if pos < len(tpl):
        cur.append(('text', tpl[pos:]))
    assert not stack, 'unclosed section {{#%s}}' % stack[-1][1]
    return root

def render_nodes(nodes, stack, partials):
    out = []
    for n in nodes:
        k = n[0]
        if k == 'text':
            out.append(n[1])
        elif k in ('var', 'raw'):
            v = lookup(stack, n[1])
            v = '' if v is None or v is False else str(v)
            out.append(v if k == 'raw' else html.escape(v, quote=True))
        elif k == 'partial':
            out.append(render(partials[n[1]], stack, partials))
        elif k == 'sec':
            v = lookup(stack, n[1])
            if isinstance(v, list):
                for i, item in enumerate(v):
                    extra = {'_first': i == 0, '_last': i == len(v) - 1, '_index': i, '_n': i + 1}
                    out.append(render_nodes(n[2], stack + [extra, item], partials))
            elif v:
                out.append(render_nodes(n[2], stack + ([v] if isinstance(v, dict) else []), partials))
        elif k == 'inv':
            v = lookup(stack, n[1])
            if not v:
                out.append(render_nodes(n[2], stack, partials))
    return ''.join(out)

def render(tpl, stack, partials):
    return render_nodes(parse(tpl), stack, partials)

# ---------------------------------------------------------------- facts derived from the data file
def ampm(hhmm):
    h, m = map(int, hhmm.split(':'))
    s = '%d%s' % (h % 12 or 12, (':%02d' % m) if m else '')
    return s + (' am' if h < 12 else ' pm')

def span(o):
    return '%s – %s' % (ampm(o[0]), ampm(o[1])) if o else 'Closed'

def derive(d, mode, slug):
    d = dict(d)
    d['mode_sample'] = mode == 'sample'
    d['mode_mockup'] = mode == 'mockup'
    d['root'] = '../../'                      # /studio/ from either /studio/templates/x/ or /studio/mockups/x/
    d['site'] = '../../../'                   # the site root
    d['img'] = 'img/' if mode == 'sample' else '../../templates/%s/img/' % slug
    d['studio_phone'] = STUDIO_PHONE
    d['year'] = datetime.date.today().year
    d.setdefault('free_quote', mode == 'sample')   # mockups say "free" only if the business does
    if not d.get('logo'):                     # two-line wordmark from the business name
        w = d.get('name', '').split()
        h = max(1, (len(w) + 1) // 2)
        d['logo'] = {'a': ' '.join(w[:h]), 'b': ' '.join(w[h:])}
    if isinstance(d.get('team'), list):
        d['team'] = [dict(t, initial=(t.get('initial') or t.get('name', '?')[:1]).upper()) if isinstance(t, dict) else t for t in d['team']]
    # phone
    p = re.sub(r'\D', '', d.get('phone', ''))
    if len(p) == 10:
        p = '1' + p
    d['tel'] = '+' + p if p else ''
    # address & map link (a plain search link, no API key)
    a = d.get('address', {})
    one = ', '.join(x for x in [a.get('street'), a.get('city'), a.get('region')] if x)
    d['address_line'] = one
    q = d.get('map_query') or ' '.join(x for x in [d.get('name') if mode == 'mockup' else '', a.get('street'), a.get('city'), a.get('region')] if x)
    d['map_url'] = 'https://www.google.com/maps/search/?api=1&query=' + re.sub(r'\s+', '+', q.strip())
    # hours
    hrs = d.get('hours', {})
    rows, js = [], {}
    for i, k in enumerate(DAYS):
        o = hrs.get(k)
        rows.append({'day': DAY_NAMES[i], 'short': DAY_SHORT[i], 'js': (i + 1) % 7, 'text': span(o), 'closed': not o})
        js[(i + 1) % 7] = [o[0], o[1]] if o else None
    d['hours_rows'] = rows
    groups = []
    for i, k in enumerate(DAYS):
        t = span(hrs.get(k))
        if groups and groups[-1]['text'] == t:
            groups[-1]['to'] = DAY_SHORT[i]
        else:
            groups.append({'from': DAY_SHORT[i], 'to': None, 'text': t})
    for g in groups:
        g['days'] = g['from'] + ('–' + g['to'] if g['to'] else '')
    d['hours_groups'] = groups
    d['biz_json'] = json.dumps({'hours': js, 'tz': TZ, 'by_appt': bool(d.get('by_appointment'))})
    # schema.org LocalBusiness
    if mode == 'sample':
        ld = {'@context': 'https://schema.org', '@type': d.get('schema_type', 'LocalBusiness'),
              'name': d['name'] + ' (sample)', 'description': d.get('tagline', ''),
              'telephone': d['tel'], 'priceRange': d.get('price_range', '$$'),
              'address': {'@type': 'PostalAddress', 'streetAddress': a.get('street', ''), 'addressLocality': a.get('city', ''),
                          'addressRegion': a.get('region', ''), 'postalCode': a.get('postal', ''), 'addressCountry': 'CA'},
              'openingHoursSpecification': [{'@type': 'OpeningHoursSpecification', 'dayOfWeek': SCHEMA_DAYS[i],
                                             'opens': hrs[k][0], 'closes': hrs[k][1]} for i, k in enumerate(DAYS) if hrs.get(k)]}
        if d.get('area_served'):
            ld['areaServed'] = [{'@type': 'City', 'name': c} for c in d['area_served']]
        if d.get('cuisine'):
            ld['servesCuisine'] = d['cuisine']
        if d.get('menu_anchor'):
            ld['hasMenu'] = d['menu_anchor']
        offers = []
        for g in d.get('services', []):
            for it in g.get('items', []):
                pr = re.sub(r'[^\d.]', '', str(it.get('price', '')).split('–')[0].split('-')[0])
                if pr:
                    offers.append({'@type': 'Offer', 'name': it['name'], 'price': pr, 'priceCurrency': 'CAD'})
        if offers:
            ld['makesOffer'] = offers[:30]
        d['ld_json'] = json.dumps(ld, ensure_ascii=False).replace('</', '<\\/')
    d['area_text'] = ', '.join(d.get('area_served', []))
    return d

def partials():
    out = {}
    for f in os.listdir(os.path.join(KIT, 'templates')):
        if f.startswith('_') and f.endswith('.html'):
            out[f[1:-5]] = open(os.path.join(KIT, 'templates', f), encoding='utf-8').read()
    return out

def build(slug, data, mode):
    tpl = open(os.path.join(KIT, 'templates', slug + '.html'), encoding='utf-8').read()
    d = derive(data, mode, slug)
    return render(tpl, [d], partials())

def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w', encoding='utf-8').write(text)

def load(path):
    return json.load(open(path, encoding='utf-8'))

def slugify(s):
    s = re.sub(r'[^a-z0-9]+', '-', s.lower().replace('&', 'and')).strip('-')
    return s[:60] or 'mockup'

def all_templates():
    return sorted(f[:-5] for f in os.listdir(os.path.join(KIT, 'templates')) if f.endswith('.html') and not f.startswith('_'))

def cmd_sample(slug):
    data = load(os.path.join(KIT, slug + '.json'))
    write(os.path.join(SAMPLES, slug, 'index.html'), build(slug, data, 'sample'))
    print('sample  studio/templates/%s/index.html' % slug)

def cmd_mockup(slug, path):
    base = load(os.path.join(KIT, slug + '.json'))
    mine = load(path)
    missing = [k for k in REQUIRED if not mine.get(k)]
    if missing:
        sys.exit('The mockup data is missing: %s. Use only facts the business publishes itself.' % ', '.join(missing))
    data = dict(base)
    for k in base.get('sample_only', []) + ALWAYS_STRIP:     # never carry the sample's invented facts into a real business
        data.pop(k, None)
    data.update(mine)                                          # the business's own facts win
    data['reviews'] = []                                       # mockups never show reviews we wrote
    bslug = mine.get('slug') or slugify(mine['name'])
    out = os.path.join(MOCKUPS, bslug)
    if bslug.startswith('_'):
        sys.exit('A mockup slug cannot start with "_".')
    write(os.path.join(out, 'index.html'), build(slug, data, 'mockup'))
    meta = {'template': slug, 'business': mine['name'], 'created': datetime.date.today().isoformat(),
            'delete_after': (datetime.date.today() + datetime.timedelta(days=30)).isoformat(), 'source': os.path.basename(path)}
    write(os.path.join(out, 'mockup.json'), json.dumps(meta, indent=2))
    shutil.copyfile(path, os.path.join(out, 'data.json'))
    print('mockup  studio/mockups/%s/index.html  (delete after %s unless accepted)' % (bslug, meta['delete_after']))

def cmd_list():
    today = datetime.date.today()
    found = False
    for f in sorted(os.listdir(MOCKUPS)):
        m = os.path.join(MOCKUPS, f, 'mockup.json')
        if f.startswith('_') or not os.path.exists(m):
            continue
        found = True
        meta = load(m)
        age = (today - datetime.date.fromisoformat(meta['created'])).days
        flag = '  <- older than 30 days: delete unless accepted' if age > 30 and not meta.get('accepted') else ''
        print('%-40s %-8s %3d days  %s%s' % (f, meta['template'], age, meta['business'], flag))
    if not found:
        print('No personalised mockups.')

def cmd_delete(bslug):
    p = os.path.join(MOCKUPS, bslug)
    if bslug.startswith('_') or not os.path.exists(os.path.join(p, 'mockup.json')):
        sys.exit('No mockup called %s.' % bslug)
    shutil.rmtree(p)
    print('deleted studio/mockups/%s/ — commit and push to take it off the web' % bslug)

if __name__ == '__main__':
    a = sys.argv[1:]
    if not a:
        print(__doc__); sys.exit(0)
    if a[0] == 'samples':
        for s in all_templates(): cmd_sample(s)
    elif a[0] == 'sample' and len(a) == 2:
        cmd_sample(a[1])
    elif a[0] == 'mockup' and len(a) == 3:
        cmd_mockup(a[1], a[2])
    elif a[0] == 'list':
        cmd_list()
    elif a[0] == 'delete' and len(a) == 2:
        cmd_delete(a[1])
    else:
        print(__doc__); sys.exit(1)
