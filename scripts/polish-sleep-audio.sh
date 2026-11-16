#!/bin/sh
# 眠る前の音楽の仕上げ（D-47・2026-11-17 ひとみうさがイヤホンで聴き比べて決めた「H＋I」）。
# 使い方: sh scripts/polish-sleep-audio.sh 入力.wav 出力.m4a
#   例: sh scripts/polish-sleep-audio.sh ~/Downloads/lullaby.wav ios/App/App/SleepAudio/sleep-01.m4a
# 中身: ブチッを取る → ノイズをなめらかに減らす（afftdn nr20・tr）→ 50Hz より下を落とす
#       → 220Hz -4dB・120Hz -2dB（こもり取り）→ -18 LUFS・ピーク -1.5dBTP → AAC 192kbps
# 必要: ffmpeg（Homebrew）と macOS の afconvert。元は WAV から（MP3 から仕上げない）。
set -eu
[ $# -eq 2 ] || { echo "使い方: sh $0 入力.wav 出力.m4a" >&2; exit 1; }
IN=$1; OUT=$2
TMP=$(mktemp -t kiri-sleep).wav
trap 'rm -f "$TMP"' EXIT
ffmpeg -v error -y -i "$IN" -af "adeclick=t=1.5,adeclip,afftdn=nr=20:nf=-40:tr=1,highpass=f=50:p=2,equalizer=f=220:t=q:w=0.8:g=-4,equalizer=f=120:t=q:w=1:g=-2,loudnorm=I=-18:TP=-1.5:LRA=11" -ar 44100 -c:a pcm_s24le "$TMP"
afconvert -f m4af -d aac -b 192000 "$TMP" "$OUT"
echo "できた: $OUT"
