#!/usr/bin/env python3
"""眠る前の音楽のブチッ（短い衝撃音）を探す（D-47）。
使い方: python3 scripts/check-sleep-audio-clicks.py 音源 [音源...]
見つかった時刻を表示し、1つでもあれば終了コード 1。
考え方: 2026-11-17 Lamplight_Hours の 5:00.4 と 5:02.1 のブチッ（ひとみうさが耳で確認）は、
20〜80Hz だけが一瞬で +23dB はね上がる低い「ボツッ」だった。楽器の立ち上がりは中高域が主なので、
120Hz より下のはね上がりで見分ける。全体の急なはね上がり（音切れ）も見る。曲の頭 0.5 秒は除く。
曲の頭と終わりの音の大きさ（ループのつなぎ目）も表示する。
"""
import subprocess, sys
import numpy as np

SR = 44100
LOW_RISE_DB = 30     # 120Hz より下が 30ms で 30dB 以上はね上がったら「ボツッ」（ふつうのベースの音は 15〜28dB。仕上げ後に残る飛び抜けたものだけ拾う）
LOW_LOUD_DB = -45    # はね上がった先がこれより小さければ聞こえないので無視
GLITCH_RISE_DB = 24  # 全体が 30ms で 24dB 以上はね上がったら音切れ・傷

def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)

def lowband(x):
    # 120Hz より下だけを取り出す（ffmpeg で 4 次の低域通過）
    raw = subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-",
                          "-af", "lowpass=f=120:p=2,lowpass=f=120:p=2", "-f", "f32le", "-"],
                         input=x.tobytes(), capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)

def rises(sig, rise_db, loud_db):
    F = SR // 100
    n = len(sig) // F
    db = 20 * np.log10(np.sqrt((sig[: n * F].reshape(n, F) ** 2).mean(axis=1)) + 1e-9)
    hits = []
    i = 1
    while i < n - 2:
        rise = db[i + 2] - db[i - 1]
        if rise >= rise_db and db[i + 2] > loud_db and i * F / SR > 0.5:
            hits.append((i * F / SR, rise))
            i += 20
        else:
            i += 1
    return hits

def scan(x):
    # 1) 低い「ボツッ」: 120Hz より下が 30ms で LOW_RISE_DB 以上はね上がる所
    # 2) 全体のはね上がりが GLITCH_RISE_DB 以上（音切れ・つなぎ目の傷）
    hits = [(t, r, "低いボツッ") for t, r in rises(lowband(x), LOW_RISE_DB, LOW_LOUD_DB)]
    hits += [(t, r, "急な音") for t, r in rises(x, GLITCH_RISE_DB, -45)]
    return sorted(hits)

def edge_db(x, sec):
    seg = x[: int(SR * sec)] if sec > 0 else x[int(SR * sec):]
    return 20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-9)

bad = 0
for p in sys.argv[1:]:
    x = load(p)
    hits = scan(x)
    dur = len(x) / SR
    print(f"{p}\n  長さ {int(dur//60)}分{dur%60:04.1f}秒・頭0.3秒 {edge_db(x,0.3):.0f}dB・終わり0.3秒 {edge_db(x,-0.3):.0f}dB・ブチッ候補 {len(hits)}")
    for t, j, kind in hits:
        print(f"    {int(t//60)}:{t%60:05.2f}  +{j:.0f}dB  {kind}")
    bad += len(hits)
sys.exit(1 if bad else 0)
