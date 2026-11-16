#!/bin/sh
# 眠る前の音楽の動作確認用ダミー（無音 10 秒の AAC .m4a）を作る（D-47・設計書 60 C-3）。macOS の afconvert を使う。
#   sh scripts/make-sleep-audio-dummies.sh
# - 置き場所: ios/App/App/SleepAudio/sleep-01.m4a・sleep-02.m4a・sleep-03.m4a（iOS のアプリにだけ入る。Web には出ない）
# - すでにファイルがあれば上書きしない（本物の音源を消さないため）。
# - ダミーはコミットしない（.gitignore で SleepAudio/*.m4a を外してある。本物を入れるときはその行を消す）。
set -eu
DIR="$(cd "$(dirname "$0")/.." && pwd)/ios/App/App/SleepAudio"
SECONDS_OF_SILENCE=10
RATE=44100
mkdir -p "$DIR"
TMP="$(mktemp -d)"
WAV="$TMP/silence.wav"
node -e '
const [out, seconds, rate] = [process.argv[1], Number(process.argv[2]), Number(process.argv[3])];
const channels = 2, bytesPerSample = 2, dataSize = seconds * rate * channels * bytesPerSample;
const buf = Buffer.alloc(44 + dataSize);
buf.write("RIFF", 0); buf.writeUInt32LE(36 + dataSize, 4); buf.write("WAVE", 8);
buf.write("fmt ", 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(channels, 22);
buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * channels * bytesPerSample, 28); buf.writeUInt16LE(channels * bytesPerSample, 32); buf.writeUInt16LE(16, 34);
buf.write("data", 36); buf.writeUInt32LE(dataSize, 40);
require("node:fs").writeFileSync(out, buf);
' "$WAV" "$SECONDS_OF_SILENCE" "$RATE"
for id in sleep-01 sleep-02 sleep-03; do
  if [ -e "$DIR/$id.m4a" ]; then
    echo "[sleep-audio] $id.m4a はもうあるので、そのままにします"
    continue
  fi
  afconvert -f m4af -d aac -b 96000 "$WAV" "$DIR/$id.m4a"
  echo "[sleep-audio] ダミーを作りました: $DIR/$id.m4a"
done
rm "$WAV"
rmdir "$TMP"
