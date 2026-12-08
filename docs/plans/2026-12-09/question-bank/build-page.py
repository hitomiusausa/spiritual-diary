# 問いのストックの確認ページ（question-bank.html）を master-vN.md から作る。
#   python3 build-page.py master-v3.md
# 採用・不採用・コメントはブラウザの localStorage に Q 番号ごとに残る（版を作り直しても消えない）。
# 「書き出す」で JSON をダウンロードできる（く！ちゃんが読む用）。
import html
import json
import re
import sys

SRC = sys.argv[1] if len(sys.argv) > 1 else "master-v3.md"
VERSION = re.search(r"v\d+", SRC).group(0) if re.search(r"v\d+", SRC) else SRC

rows = []
for line in open(SRC, encoding="utf-8"):
    if re.match(r"^\| Q-\d{3} ", line):
        c = [x.strip() for x in line.strip().strip("|").split("|")]
        rows.append({"id": c[0], "q": c[1], "m": c[2], "t": c[3], "a": c[4]})
by_id = {r["id"]: r for r in rows}

DECISIONS = [
    ("重い気分の日（C）の問いが「聞かせて」ばかりに見えない？", "C の問いは、聞かせて 35・短い問い 31・教えて 3。「教えて」だと報告させられている感じがするので減らした。下の「C 重め」ボタンで並べて見てね。", ["Q-015", "Q-018", "Q-019", "Q-012"]),
    ("「〜を教えてね」をもっと使う？", "いまは明るい日の軽い問い 6 個だけ。「ね」がつくとやわらかいけど、続くと甘く聞こえるかも。", ["Q-029"]),
]
GROUPS = {"A": "A 明るい", "B": "B 静か", "C": "C 重め", "D": "D どの気分でも"}


def esc(s):
    return html.escape(s, quote=True)


def mini(qid):
    r = by_id.get(qid)
    if not r:
        return f'<div class="mini"><span class="qid">{qid}</span>（この版にはない）</div>'
    return f'<div class="mini"><span class="qid">{qid}</span> {esc(r["q"])} <span class="tags">{r["m"]}</span><span class="ans">例：{esc(r["a"])}</span></div>'


def review_controls(key):
    return (
        f'<div class="rv" data-key="{key}">'
        '<div class="seg" role="group" aria-label="判定">'
        '<button type="button" data-v="yes">採用</button>'
        '<button type="button" data-v="no">不採用</button>'
        '<button type="button" data-v="">未定</button>'
        "</div>"
        f'<textarea rows="1" placeholder="コメント（任意）" aria-label="{key} のコメント"></textarea>'
        "</div>"
    )


dec_html = "".join(
    f'<li class="dec"><p class="dq"><b>{n}.</b> {esc(t)}</p><p class="dd">{esc(d)}</p>{"".join(mini(i) for i in ids)}'
    f'<div class="rv" data-key="決定{n}"><textarea rows="2" placeholder="答え・コメント" aria-label="決めてほしいこと {n} の答え"></textarea></div></li>'
    for n, (t, d, ids) in enumerate(DECISIONS, 1)
)
cards = "".join(
    f'<div class="q" data-id="{r["id"]}" data-m="{r["m"]}"><div class="qt">{esc(r["q"])}</div>'
    f'<div class="meta"><span class="ans">例：{esc(r["a"])}</span><span class="tags">{r["t"]}・{r["m"]}</span><span class="qid">{r["id"]}</span></div>'
    f'{review_controls(r["id"])}</div>'
    for r in rows
)
count = {g: sum(g in r["m"].split(",") for r in rows) for g in "ABCD"}
heavy = sum(("C" in r["m"] or "D" in r["m"]) for r in rows)
mood_buttons = (
    f'<button data-f="all" class="on">すべて（{len(rows)}）</button>'
    + "".join(f'<button data-f="{g}">{GROUPS[g]}（{count[g]}）</button>' for g in "ABCD")
    + f'<button data-f="CD">重い日に出る（C か D・{heavy}）</button>'
)
questions_json = json.dumps({r["id"]: r["q"] for r in rows}, ensure_ascii=False)

page = f"""<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Kiri 今日の問い ストック {VERSION}</title>
<style>
body{{background:#171522;color:#e8e4f0;font-family:-apple-system,"Hiragino Sans",sans-serif;margin:0;padding:24px 16px 96px;line-height:1.7}}
.wrap{{max-width:980px;margin:0 auto}} h1{{font-size:22px;margin:0 0 6px}} h2{{font-size:18px;color:#e8c98e;margin:36px 0 8px}}
.lead{{color:#b8b0cc;font-size:14px}} ol{{padding-left:0;list-style:none}}
.dec{{background:#221f31;border-radius:14px;padding:14px 16px;margin:12px 0}} .dq{{margin:0;font-size:15px}} .dd{{margin:4px 0 8px;color:#b8b0cc;font-size:13px}}
.mini{{font-size:14px;padding:6px 0;border-top:1px solid #2f2b42}} .qid{{color:#8a83a3;font-size:12px}}
.tags{{color:#e8c98e;font-size:12px;margin-left:6px}} .ans{{color:#b8b0cc;font-size:12px;margin-left:8px}}
.bar{{position:sticky;top:0;background:#171522;padding:10px 0 8px;z-index:2;border-bottom:1px solid #2f2b42}}
.filters{{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px}}
.filters button,.tools button{{background:#221f31;color:#e8e4f0;border:1px solid #3a3550;border-radius:999px;padding:8px 14px;font-size:13px;min-height:44px}}
.filters button.on{{background:#e8c98e;color:#171522;border-color:#e8c98e;font-weight:700}}
.tools{{display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-size:13px;color:#b8b0cc}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px;margin-top:12px}}
.q{{background:#221f31;border-radius:12px;padding:12px 14px;border:1px solid transparent}} .qt{{font-size:15px}}
.q.yes{{border-color:#7fb38a}} .q.no{{opacity:.55;border-color:#a35d6a}}
.meta{{margin-top:4px;display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline}} .meta .ans,.meta .tags{{margin:0}}
.rv{{margin-top:8px;display:flex;flex-direction:column;gap:6px}}
.seg{{display:flex;gap:6px}}
.seg button{{flex:1;min-height:40px;border-radius:10px;border:1px solid #3a3550;background:#2a2640;color:#e8e4f0;font-size:13px}}
.seg button.on[data-v=yes]{{background:#7fb38a;color:#10131a;border-color:#7fb38a;font-weight:700}}
.seg button.on[data-v=no]{{background:#a35d6a;color:#fff;border-color:#a35d6a;font-weight:700}}
.seg button.on[data-v=""]{{background:#3a3550}}
textarea{{width:100%;box-sizing:border-box;background:#1b1828;color:#e8e4f0;border:1px solid #3a3550;border-radius:10px;padding:8px 10px;font:inherit;font-size:14px;resize:vertical;min-height:40px}}
.saved{{color:#7fb38a}}
@media (max-width:699px){{
  .bar{{position:static;border-bottom:0}}
  .tools{{position:fixed;left:0;right:0;bottom:0;background:#171522;border-top:1px solid #3a3550;padding:8px 16px calc(8px + env(safe-area-inset-bottom));z-index:3}}
  #msg{{flex-basis:100%;font-size:12px}}
}}
</style></head><body><div class="wrap">
<h1>Kiri「今日の問い」ストック {VERSION}（{len(rows)}個）</h1>
<p class="lead">それぞれの問いで「採用・不採用・未定」を選んで、気になったらコメントを書いてね。選んだ内容はこのブラウザに自動で残るよ（ページを閉じても消えない）。終わったら下の「書き出す」を押すと、ファイルがダウンロードフォルダに保存されるので、く！ちゃんに「書き出した」と伝えてね。A〜D は出す気分、「例」は答えの例です。</p>
<h2>ひとみうさに決めてほしいこと（{len(DECISIONS)}つ）</h2><ol>{dec_html}</ol>
<h2>ぜんぶの問い</h2>
<div class="bar">
<div class="filters" id="moods">{mood_buttons}</div>
<div class="filters" id="states"><button data-s="all" class="on">判定：すべて</button><button data-s="">未定だけ</button><button data-s="yes">採用だけ</button><button data-s="no">不採用だけ</button></div>
<div class="tools"><span id="tally"></span><button type="button" id="export">書き出す</button><span id="msg" class="saved" aria-live="polite"></span></div>
</div>
<div class="grid" id="grid">{cards}</div>
</div>
<script>
const KEY = 'kiri-qbank-review';
const QUESTIONS = {questions_json};
const VERSION = '{VERSION}';
const load = () => {{ try {{ return JSON.parse(localStorage.getItem(KEY) || '{{}}'); }} catch {{ return {{}}; }} }};
let state = load();
const save = () => {{ localStorage.setItem(KEY, JSON.stringify(state)); tally(); }};
let mood = 'all', judge = 'all';

function paint(rv) {{
  const k = rv.dataset.key, s = state[k] || {{}};
  rv.querySelectorAll('.seg button').forEach(b => b.classList.toggle('on', (s.v || '') === b.dataset.v));
  const ta = rv.querySelector('textarea'); if (document.activeElement !== ta) ta.value = s.c || '';
  const card = rv.closest('.q'); if (card) {{ card.classList.toggle('yes', s.v === 'yes'); card.classList.toggle('no', s.v === 'no'); }}
}}
function filter() {{
  document.querySelectorAll('.q').forEach(q => {{
    const m = q.dataset.m.split(','), v = (state[q.dataset.id] || {{}}).v || '';
    const okM = mood === 'all' || (mood === 'CD' ? (m.includes('C') || m.includes('D')) : m.includes(mood));
    const okS = judge === 'all' || v === judge;
    q.style.display = okM && okS ? '' : 'none';
  }});
}}
function tally() {{
  const ids = Object.keys(QUESTIONS); let y = 0, n = 0;
  ids.forEach(i => {{ const v = (state[i] || {{}}).v; if (v === 'yes') y++; if (v === 'no') n++; }});
  document.getElementById('tally').textContent = `採用 ${{y}}・不採用 ${{n}}・未定 ${{ids.length - y - n}}`;
}}
document.querySelectorAll('.rv').forEach(rv => {{
  const k = rv.dataset.key;
  rv.querySelectorAll('.seg button').forEach(b => b.onclick = () => {{ state[k] = {{ ...(state[k] || {{}}), v: b.dataset.v }}; save(); paint(rv); filter(); }});
  rv.querySelector('textarea').addEventListener('input', e => {{ state[k] = {{ ...(state[k] || {{}}), c: e.target.value }}; save(); }});
  paint(rv);
}});
document.querySelectorAll('#moods button').forEach(b => b.onclick = () => {{ document.querySelectorAll('#moods button').forEach(x => x.classList.toggle('on', x === b)); mood = b.dataset.f; filter(); }});
document.querySelectorAll('#states button').forEach(b => b.onclick = () => {{ document.querySelectorAll('#states button').forEach(x => x.classList.toggle('on', x === b)); judge = b.dataset.s; filter(); }});
document.getElementById('export').onclick = () => {{
  const out = {{ version: VERSION, exportedAt: new Date().toISOString(), decisions: {{}}, questions: {{}} }};
  Object.entries(state).forEach(([k, s]) => {{
    if (k.startsWith('決定')) {{ if (s.c) out.decisions[k] = s.c; }}
    else if (s.v || s.c) out.questions[k] = {{ text: QUESTIONS[k] || '', judge: s.v || '', comment: s.c || '' }};
  }});
  const d = new Date(), stamp = `${{d.getFullYear()}}${{String(d.getMonth()+1).padStart(2,'0')}}${{String(d.getDate()).padStart(2,'0')}}-${{String(d.getHours()).padStart(2,'0')}}${{String(d.getMinutes()).padStart(2,'0')}}`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], {{ type: 'application/json' }}));
  a.download = `kiri-question-review-${{stamp}}.json`; a.click();
  document.getElementById('msg').textContent = `ダウンロードに保存しました（${{a.download}}）`;
}};
tally(); filter();
</script></body></html>"""

open("question-bank.html", "w", encoding="utf-8").write(page)
print(f"{SRC}: {len(rows)} questions -> question-bank.html")
