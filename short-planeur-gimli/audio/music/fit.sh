#!/bin/sh
# Cale le coup d'orchestre de la piste Scenario (35,35 s) sur l'impact du crash (38,2 s) : -7,4 % de tempo avant le coup, hauteur conservée.
cd "$(dirname "$0")" && ffmpeg -v error -y -i score_scenario.mp3 -filter_complex "[0]atrim=0:35.35,asetpts=PTS-STARTPTS,atempo=0.9261[a];[0]atrim=35.35,asetpts=PTS-STARTPTS[b];[a][b]acrossfade=d=0.012:c1=tri:c2=tri" -ar 44100 score_fit.wav
