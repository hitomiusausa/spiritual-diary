"""Kiri 特別サイト（kiri.html）の日本語に、語のまとまりの区切り <wbr> を入れる（何度走らせても同じ）。
文を直したら: python kiri-site-wrap.py <kuga-site-kiri の場所>/kiri.html　（要 pip install budoux）"""
import re, sys, budoux
P = budoux.load_default_japanese_parser()
f = sys.argv[1]; t = open(f).read()
a, b = t.index('<main class="kiri-world">'), t.index('</main>')
JA = re.compile(r'[ぁ-んァ-ヶ一-龠]')
def phrases(s):
    out = []
    for c in P.parse(s):
        # 「先の｜ことを」「、」だけの切れ端などは前につなぐ
        if out and (out[-1].endswith('手が') and c.startswith('かり') or out[-1].endswith('手がかりと') or len(c) < 2 or c[0] in '、。）」・：→' or out[-1][-1] in '「（' or
                    (re.match('こと|もの|よう', c) and len(out[-1] + c) <= 10)):
            out[-1] += c
        else: out.append(c)
    while len(out) > 1 and len(out[-1]) < 5: out[-2:] = [out[-2] + out[-1]]
    return out
def block(html):
    html = re.sub(r'<span class="w">([^<]*)</span>', r'\1', html.replace('<wbr>', ''))
    res = []
    for seg in re.split(r'(<br>|<span class="k-ln">|<!--x-->)', html):
        toks = re.split(r'(<[^>]+>)', seg)
        text = ''.join(x for x in toks if not x.startswith('<'))
        if not JA.search(text): res.append(seg); continue
        cut, n = set(), 0
        for c in phrases(text)[:-1]: n += len(c); cut.add(n)
        pos, o = 0, ''
        for x in toks:
            if x.startswith('<'): o += x; continue
            for ch in x:
                if pos in cut: o += '<wbr>'; cut.discard(pos)
                o += ch; pos += 1
        # 短い言葉（4字まで）と段落の最後の4字は、途中で折れないよう包む
        parts = o.split('<wbr>')
        for i, x in enumerate(parts):
            m = re.fullmatch(r'([^<]*)((?:</[a-z]+>)*)', x)
            if not m or len(m[1]) < 2 or m[1].isspace(): continue
            k = len(m[1]) - 4 if i == len(parts) - 1 and len(m[1]) > 4 else 0
            if len(m[1]) - k <= 4: parts[i] = f'{m[1][:k]}<span class="w">{m[1][k:]}</span>{m[2]}'
        res.append('<wbr>'.join(parts))
    return ''.join(res)
def one(m):
    if re.search(r'class="(k-voice|n|lbl|kicker|k-name)[ "]', m[1]): return m[0]
    return m[1] + block(m[3]) + m[4]
body = re.sub(r'(<(p|h3|dd|figcaption)(?: [^>]*)?>)(.*?)(</\2>)', one, t[a:b], flags=re.S)
open(f, 'w').write(t[:a] + body + t[b:])
