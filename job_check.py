"""求人の確認。公開されている求人ページを読むだけで、応募や送信はしない。
結果は data/ の updates.json（変更）と auto.json（新着）に書く。人の判断は入らないので、応募の前に元の求人票を確かめる。"""
import concurrent.futures as cf, datetime, html, json, os, re, sys, unicodedata, urllib.request
sys.stdout.reconfigure(encoding='utf8')
D = os.path.dirname(os.path.abspath(__file__)); SF = os.path.join(D, 'data', 'state.json'); W = lambda f, o: json.dump(o, open(os.path.join(D, 'data', f), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
AF = os.path.join(D, 'data', 'auto.json')
TODAY = datetime.date.today().isoformat()
RECENT = (datetime.date.today() - datetime.timedelta(days=9)).isoformat()
CM = 'https://www.co-medical.com'
AREAS = {'上尾市': 556, '桶川市': 567, '蓮田市': 573, '西区': 531, '北区': 532, '大宮区': 533, '見沼区': 534, '中央区': 535, '浦和区': 537, '南区': 538}
JOBS = json.load(open(os.path.join(D, 'jobs.json'), encoding='utf8'))
ST = json.load(open(SF, encoding='utf8')) if os.path.exists(SF) else {'jobs': {}, 'base': {}, 'seen': {}, 'changes': []}
AUTO = json.load(open(AF, encoding='utf8')) if os.path.exists(AF) else {}
TRACK = JOBS + [{**v, 'id': k} for k, v in AUTO.items()]

def get(u):
    for _ in range(2):
        try:
            q = urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 (job-check script)', 'Accept-Language': 'ja'})
            with urllib.request.urlopen(q, timeout=20) as r: return r.read().decode('utf8', 'replace')
        except Exception as e: err = str(e)
    return 'ERR ' + err
def text(h):
    h = re.sub(r'(?s)<(script|style).*?</\1>', ' ', h)
    return re.sub(r'\s+', ' ', unicodedata.normalize('NFKC', html.unescape(re.sub(r'<[^>]+>', ' ', h)))).replace('〜', '~')
def date(m): return '%s-%02d-%02d' % (m[1], int(m[2]), int(m[3])) if m else ''
def pick(p, t):
    m = re.search(p, t); return m[1].strip()[:160] if m else ''
def posted(u, h):   # 求人の日付。ハローワークは受付日、ほかは更新日
    return date(re.search(r'(?:受付年月日|更新日 ?:|最終更新) ?(\d{4})[年/](\d+)[月/](\d+)', text(h)))
def parse(u, h):
    if h.startswith('ERR'): return 'unknown', {}
    t = text(h)
    if 'hellowork' in u:
        if '求人番号' not in t or '紹介期限日' not in t:
            return ('closed' if re.search(r'見つかりません|公開されていません|取り消|存在しません|ありません', t) else 'unknown'), {}
        return 'open', {'期限': date(re.search(r'紹介期限日 (\d+)年(\d+)月(\d+)日', t)), '月給': pick(r'([\d,]+円~[\d,]+円) ※フルタイム', t),
            '賞与': pick(r'賞与金額 (.*?)\(前年度', t), '年間休日': pick(r'年間休日数 (\d+)日', t), '残業': pick(r'月平均時間外労働時間 ([\d.]+)時間', t), '固定残業': pick(r'固定残業代\(c\) (.*?) その他の手当', t)}
    if 'co-medical' in u:
        main = t.split('基本情報 事業所名')[0]
        if re.search(r'募集(を|は)?(現在)?(休止|停止|終了)|掲載(を)?(終了|停止)|ページが見つかりません', main): return 'closed', {}
        if not re.search(r'応募画面に進む|会員登録に進む', t) or '求人情報 求人職種' not in t: return 'unknown', {}
        return 'open', {'期限': date(re.search(r'掲載期限は(\d+)年(\d+)月(\d+)日', t)), '月給': pick(r'(月給:? ?[\d.,万]+円?(?: ?~ ?[\d.,万]+円?)?)', t),
            '賞与': pick(r'(賞与[^。]{0,40})', t), '年間休日': pick(r'年間休日:?数? ?(\d+)日', t)}
    if re.search(r'(募集|掲載)(は|を|が)?終了(し|いた)', t): return 'closed', {}
    if '医療事務' not in t or not re.search(r'応募', t): return 'unknown', {}
    return 'open', {'月給': pick(r'(月給:? ?[\d.,万]+円?(?: ?~ ?[\d.,万]+円?)?)', t)}

def listing(h):
    out = {}
    for b in re.split(r'<div class="recruitment">', h)[1:]:
        m = re.search(r'href="(/mc/h?job\d+/)"[^>]*>(.*?)</a>', b, re.S)
        if not m: continue
        t = text(b); w = re.search(r'月給 ?:? ?([\d.]+)万円(?: ?~ ?([\d.]+)万円)?', t)
        out[CM + m[1]] = {'name': text(m[2]).strip(), 'addr': pick(r'勤務地 (埼玉県\S+)', t), 'lo': float(w[1]) if w else 0, 'hi': float(w[2]) if w and w[2] else 0, 'full': '常勤' in t}
    return out
key = lambda s: re.sub(r'[\s・()（）]|医療法人|社団|クリニック|新規開院|レセプト専任', '', unicodedata.normalize('NFKC', s))
KNOWN = [key(j['name']) for j in TRACK]; URLS = {j.get('url') for j in TRACK}
def fits(u, c):
    n = c['name']
    return (c['full'] and u not in URLS and not re.search(r'薬局|歯科|パート|アルバイト|日直|夜勤|派遣|事務長|リーダー|介護|看護助手|管理者|診療情報管理士|訪問看護|ニチイ|ソラスト', n)
            and (c['hi'] >= 25 or c['lo'] >= 23) and not any(k and k in key(n) for k in KNOWN))

urls = [j['url'] for j in TRACK if j.get('url')]; au = {a: f'{CM}/mc/saitama/city{n}/' for a, n in AREAS.items()}
with cf.ThreadPoolExecutor(5) as x: P = dict(zip(urls + list(au.values()), x.map(get, urls + list(au.values()))))
res = {}; 
for j in TRACK:
    u = j.get('url')
    if not u: continue
    s, f = parse(u, P[u]); old = ST['jobs'].get(j['id'])
    if s == 'open' and f.get('期限') and f['期限'] < TODAY: s = 'closed'
    if old and s != 'unknown':
        d = [f'{k}: {old["f"].get(k) or "なし"} → {v or "なし"}' for k, v in f.items() if old['f'].get(k) != v] if s == 'open' and old['s'] == 'open' else []
        if s != old['s']: d.append(f'状態: {old["s"]} → {s}')
        if d: ST['changes'].append({'date': TODAY, 'id': j['id'], 'd': d})
    if s != 'unknown': ST['jobs'][j['id']] = {'s': s, 'f': f if s == 'open' else (old or {}).get('f', {})}
    res[j['id']] = s, f
    if s == 'open' and posted(u, P[u]): ST.setdefault('up', {})[j['id']] = posted(u, P[u])

live = {}; badarea = []
for a, u in au.items():
    l = listing(P[u]); live.update(l)
    if not l: badarea.append(a)
cand = {u: c for u, c in live.items() if fits(u, c)}
for u, c in cand.items(): ST['seen'].setdefault(u, {'name': c['name'], 'first': TODAY})
gone = [] if badarea else [(u, v['name']) for u, v in ST['seen'].items() if u not in live and not v.get('gone')]
for u, _ in gone: ST['seen'][u]['gone'] = TODAY
man = lambda t: [round(float(a.replace(',', '')) / (1 if b == '万' else 1e4), 2) for a, b in re.findall(r'([\d.,]*\d)(万?)円?', t or '') if b or len(a) > 5][:2]
mon = lambda t: next((float(x) for x in re.findall(r'([\d.]+) ?[ヶかカケヵ箇]月', t or '')), None)
def money(lo, hi, bo):
    k = 12 + (bo or 0); return {'lo': lo, 'hi': hi, 'alo': round(lo * k), 'ahi': round(hi * k), 'nobonus': bo is None}

ups = {}
for j in TRACK:
    if j['id'] not in res: continue
    s, f = res[j['id']]; b = ST['base'].setdefault(j['id'], f) if s == 'open' else ST['base'].get(j['id'], {}); o = {}
    if s == 'open':
        if f.get('期限') and f['期限'] != j.get('lim'): o['lim'] = f['期限']
        w = man(f.get('月給')); bo = mon(f.get('賞与')) if f.get('賞与') != b.get('賞与') else j.get('bo')
        if w and (f.get('月給') != b.get('月給') or bo != j.get('bo')):
            n = bo if isinstance(bo, (int, float)) else None; o.update(money(w[0], w[-1], n)); o['bo'] = n if n is not None else '不明'
        if f.get('年間休日') and f['年間休日'] != b.get('年間休日'): o['hol'] = int(f['年間休日'])
        if f.get('残業') and f['残業'] != b.get('残業'): o['ot'] = float(f['残業'])
    if ST.get('up', {}).get(j['id']): o['up'] = ST['up'][j['id']]
    c = [c for c in ST['changes'] if c['id'] == j['id']]
    if c: o['news'] = ' / '.join(c[-1]['d']).replace('open', '募集中').replace('closed', '募集終了'); o['newsAt'] = c[-1]['date']
    if s != 'open' or o: ups[j['id']] = {'state': s, 'checked': TODAY, **o}

want = sorted((u for u in cand if not ST['seen'][u].get('done')), key=lambda u: -max(cand[u]['hi'], cand[u]['lo']))[:12]
with cf.ThreadPoolExecutor(4) as x: N = dict(zip(want, x.map(get, want)))
added = 0; used = set()
for u in want:
    c = cand[u]; t = text(N[u]); s, f = parse(u, N[u])
    if s != 'open' or added >= 3: continue
    ST['seen'][u]['done'] = TODAY; w = man(f.get('月給')) or [x for x in (c['lo'], c['hi']) if x]
    place = pick(r'基本情報 事業所名 (.{2,60}?) (?:施設形態|所在地)', t); body = t.split('基本情報 事業所名')[0]
    m = money(w[0], w[-1], mon(f.get('賞与')) or mon(pick(r'(賞与月数 .{0,20})', t))) if w else {}
    if not m or m['ahi'] < 350 or place in used or re.search(r'管理士 ?(資格)?(必須|をお持ち)|薬局|歯科医院', body): continue
    used.add(place); added += 1; h = f.get('年間休日') or pick(r'年間休日 ?(\d+)日', t); bo = mon(f.get('賞与')) or mon(pick(r'(賞与月数 .{0,20})', t))
    r = {'name': re.sub(r' ?の医療事務求人.*', '', c['name']), 'addr': re.sub(r'^埼玉県 ?', '', c['addr']), 'dept': pick(r'診療科目 (.{2,80}?) (?:病床数|外来患者|受動喫煙|応募画面|認定|関連施設)', t) or '求人ページで確認',
         'sta': pick(r'最寄駅 (.{2,40}?) (?:交通アクセス|設立|職員数|診療科目|受動喫煙)', t), 'kind': '病院' if '病院' in c['name'] + place or '医療センター' in place else 'クリニック', 'g': 'B 検討', **m, 'bo': bo if bo else '不明',
         'lim': f.get('期限', ''), 'url': u, 'job': pick(r'仕事内容 (.{10,160})', t), 'need': pick(r'(?:必須経験・スキル|【応募要件】) (.{2,80}?) (?:シフト|【)', t), 'good': '', 'bad': '自動で見つけた求人です。条件は求人ページで確かめてください', 'isNew': True, 'found': TODAY, 'up': posted(u, N[u])}
    if h: r['hol'] = int(h)
    AUTO['a%s%d' % (TODAY.replace('-', ''), added)] = r

op = [i for i, (s, _) in res.items() if s == 'open']; cnt = lambda x: sum(s == x for s, _ in res.values())
old = json.load(open(os.path.join(D, 'data', 'updates.json'), encoding='utf8')) if os.path.exists(os.path.join(D, 'data', 'updates.json')) else {}
if cnt('unknown') * 2 >= len(res):   # 半分以上読めない日は、前回の結果を残す
    old['meta'] = {**old.get('meta', {'checked': '2026-12-29', 'open': []}), 'summary': '今日は確認できませんでした'}; ups = old
else:
    ch = len({c['id'] for c in ST['changes'] if c['date'] == TODAY})
    ups['meta'] = {'checked': TODAY, 'open': op, 'summary': f'{len(op)}件が募集中、変更{ch}件、新着{added}件' + (f'、確認できず{cnt("unknown")}件' if cnt('unknown') else '')}
    ST['changes'] = [c for c in ST['changes'] if c['date'] >= RECENT]; W('state.json', ST); W('auto.json', AUTO)
W('updates.json', ups)
print(ups['meta']['summary'], '| closed', [i for i, (s, _) in res.items() if s == 'closed'], '| unknown', [i for i, (s, _) in res.items() if s == 'unknown'], '| 地域エラー', badarea)
print(json.dumps({k: v for k, v in ups.items() if k != 'meta'}, ensure_ascii=False)); print(json.dumps(AUTO, ensure_ascii=False, indent=1)[:6000])
