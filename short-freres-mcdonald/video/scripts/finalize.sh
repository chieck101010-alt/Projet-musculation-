#!/bin/sh
# Assemble la vidéo finale : image Remotion (muette) + mix audio, H.264 yuv420p plage TV, AAC 320k, puis contrôle qualité.
# usage : sh scripts/finalize.sh   (depuis short-lamborghini-ferrari/video)
set -e
cd "$(dirname "$0")/.."
OUT=../renders/lamborghini-contre-ferrari.mp4
mkdir -p ../renders
ffmpeg -v error -y -i out/lambo_video.mp4 -i ../audio/mix.wav -map 0:v:0 -map 1:a:0 \
  -vf "scale=in_range=full:out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf 17 -profile:v high -level 4.2 \
  -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:a aac -b:a 320k -ar 48000 -shortest -movflags +faststart "$OUT"
rm -rf out/qa
python3 -I ../../.claude/skills/shorts-anime/templates/scripts/short_qa.py "$OUT" out/qa qa_shots.json | head -12
