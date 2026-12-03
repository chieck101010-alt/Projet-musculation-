#!/usr/bin/env python3
"""Split a reference short's soundtrack into VOICE and BED (music + SFX) with an MDX-Net ONNX vocal model.

No torch needed: numpy STFT matching torch.stft(center=True, reflect pad, periodic Hann) + onnxruntime.
Model: Kim_Vocal_2.onnx (UVR MDX-Net) from huggingface.co/ModernMube/HTDemucs_onnx (dl.fbaipublicfiles.com is often blocked).

Usage:  python -I separate_voice.py <model.onnx> <in_44k_stereo.wav> <out_prefix> [n_fft]
Writes  <out_prefix>_voice.wav and <out_prefix>_bed.wav (bed = mix - voice).
"""
import sys
import numpy as np
import soundfile as sf
import onnxruntime as ort

HOP, DIM_T = 1024, 256


def hann(n):
    return 0.5 - 0.5 * np.cos(2 * np.pi * np.arange(n) / n)       # periodic, like torch.hann_window


def stft(x, n_fft, win):
    p = n_fft // 2
    xp = np.pad(x, ((0, 0), (p, p)), mode='reflect')
    nfr = 1 + (xp.shape[1] - n_fft) // HOP
    idx = np.arange(n_fft)[None, :] + HOP * np.arange(nfr)[:, None]
    return np.fft.rfft(xp[:, idx] * win, axis=-1).transpose(0, 2, 1)          # (C, F, T)


def istft(S, n_fft, win, length):
    fr = np.fft.irfft(S.transpose(0, 2, 1), n=n_fft, axis=-1) * win            # (C, T, n_fft)
    C, T, _ = fr.shape
    N = n_fft + HOP * (T - 1)
    y = np.zeros((C, N)); ws = np.zeros(N)
    for t in range(T):
        y[:, t * HOP:t * HOP + n_fft] += fr[:, t]
        ws[t * HOP:t * HOP + n_fft] += win ** 2
    y /= np.maximum(ws, 1e-8)
    p = n_fft // 2
    return y[:, p:p + length]


def main(model, wav, out, n_fft=7680, compensate=1.009):
    sess = ort.InferenceSession(model, providers=['CPUExecutionProvider'])
    inp = sess.get_inputs()[0]
    dim_f = inp.shape[2]
    mix, sr = sf.read(wav, dtype='float32', always_2d=True)
    assert sr == 44100, 'resample to 44.1 kHz stereo first (ffmpeg -ar 44100 -ac 2)'
    mix = mix.T
    n = mix.shape[1]
    win = hann(n_fft)
    chunk = HOP * (DIM_T - 1)
    trim = n_fft // 2
    gen = chunk - 2 * trim
    pad = gen - n % gen
    mp = np.concatenate([np.zeros((2, trim)), mix, np.zeros((2, pad)), np.zeros((2, trim))], 1)
    outs = []
    for i in range(0, n + pad, gen):
        w = mp[:, i:i + chunk]
        S = stft(w, n_fft, win)[:, :dim_f]                                       # (2, dim_f, T)
        x = np.stack([S[0].real, S[0].imag, S[1].real, S[1].imag])[None].astype(np.float32)
        y = sess.run(None, {inp.name: x})[0][0]
        y = 0.5 * y - 0.5 * sess.run(None, {inp.name: -x})[0][0]                  # UVR "denoise" pass
        Y = np.zeros((2, n_fft // 2 + 1, DIM_T), np.complex128)
        Y[0, :dim_f] = y[0] + 1j * y[1]
        Y[1, :dim_f] = y[2] + 1j * y[3]
        outs.append(istft(Y, n_fft, win, chunk)[:, trim:-trim])
    voice = np.concatenate(outs, 1)[:, :n] * compensate
    sf.write(f'{out}_voice.wav', voice.T, sr, subtype='FLOAT')
    sf.write(f'{out}_bed.wav', (mix - voice).T, sr, subtype='FLOAT')
    print('ok', out, 'dim_f', dim_f, 'n_fft', n_fft)


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]) if len(sys.argv) > 4 else 7680)
