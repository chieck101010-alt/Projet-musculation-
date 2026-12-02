#!/bin/bash
# Joins the rendered chunks, muxes the final mix and runs the delivery checks.
# usage: bash scripts/assemble.sh   (from short-melasse-boston/remotion)
set -euo pipefail
OUT=../renders
mkdir -p "$OUT" out/qa
printf "file 'final_0.mp4'\nfile 'final_1.mp4'\nfile 'final_2.mp4'\n" > out/chunks.txt
ffmpeg -v error -y -f concat -safe 0 -i out/chunks.txt -c copy out/video_silent.mp4
# Remotion writes no audio here (muted): take video 0:v and our mix 1:a, exact 60.000 s
ffmpeg -v error -y -i out/video_silent.mp4 -i ../audio/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 320k -ar 48000 \
  -t 60 -movflags +faststart "$OUT/molasses_wave_short_1080x1920.mp4"
F="$OUT/molasses_wave_short_1080x1920.mp4"
echo "== ffprobe"; ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,sample_rate,channels:format=duration -of compact "$F"
echo "== frames"; ffprobe -v error -count_frames -select_streams v:0 -show_entries stream=nb_read_frames -of csv=p=0 "$F"
echo "== loudness"; ffmpeg -v info -i "$F" -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|LRA|Peak):" | tail -3
echo "== black frames (>0.1 s)"; ffmpeg -v info -i "$F" -vf blackdetect=d=0.1:pix_th=0.06 -an -f null - 2>&1 | grep -c black_start || true
echo "== frozen spans (>0.5 s)"; ffmpeg -v info -i "$F" -vf freezedetect=n=0.002:d=0.5 -an -f null - 2>&1 | grep -E "freeze_start|freeze_duration" | head -10 || true
# contact sheet: one frame every 2 s
ffmpeg -v error -y -i "$F" -vf "fps=0.5,scale=216:384,tile=10x3" -frames:v 1 out/qa/contact.jpg
echo "ok -> $F"
