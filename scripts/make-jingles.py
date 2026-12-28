"""Klipper rundernes jingler til: to takter optakt, det store slag, hvor navnet kommer, to takter mere og et slutslag.
Kør: python3 scripts/make-jingles.py <mappe med den rå musik>
Kræver numpy og ffmpeg. Den rå musik er lavet med ACE-Step 1.5 (MIT-licens) og ligger i projektets filer under jingler/raa-musik.
Fri kategori har sin egen sang (fri-kategori.mp3 fra Jonas) og laves ikke her.
De tre følger samme takt som BEAT, NAME og END i src/features/screen/roundIntros/stage.ts."""
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

SR = 44100
BPM = 143.5
BEAT = 60 / BPM
NAME, END, TOTAL = 8 * BEAT, 16 * BEAT, 16 * BEAT + 1.8
OUT = Path('public/audio/runder')
rng = np.random.default_rng(2026)

# navn: (tempo i den rå musik, hvor udsnittet begynder, om musikken selv bygger op til slaget, forstærkning efter slaget)
SONGS = {
    'var-det': (140, 0.0, False, 1),
    'kort-sagt': (140, 0.0, False, 1),
    'aftraekker': (140, 3.43, True, 1.7),
}


def tt(s):
    return np.arange(int(s * SR)) / SR


def band(sig, low, high):
    f = np.fft.rfftfreq(sig.shape[-1], 1 / SR)
    return np.fft.irfft(np.fft.rfft(sig) / (1 + (low / np.maximum(f, 1)) ** 4) / (1 + (f / high) ** 4), sig.shape[-1])


def noise(s, low, high):
    n = band(rng.standard_normal(int(s * SR)), low, high)
    return n / np.abs(n).max()


def riser(s):
    k = tt(s) / s
    return k**2.5 * noise(s, 1500, 10000)


def boom():
    t = tt(1.6)
    return np.sin(2 * np.pi * np.cumsum(37 + 120 * np.exp(-t / 0.05)) / SR) * np.exp(-t / 0.4) + 0.35 * noise(1.6, 80, 6000) * np.exp(-t / 0.1)


def stab(s, notes=(38, 50, 57, 62, 65, 69, 74)):
    """Synth-stød i d-mol, fælles slutning for alle runder."""
    t = tt(s)
    out = np.zeros((2, len(t)))
    for n in notes:
        f = 440 * 2 ** ((n - 69) / 12)
        for ch, d in ((0, 0.996), (0, 1.002), (1, 0.998), (1, 1.004)):
            out[ch] += sum(np.sin(2 * np.pi * f * d * k * t + n * k) / k for k in range(1, 16) if f * k < 8000)
    return out / 12 * np.exp(-t / (s / 3.5)) * np.minimum(1, t / 0.004)


def put(mix, sound, at, gain):
    i = round(at * SR)
    s = np.atleast_2d(sound)[:, : mix.shape[1] - i]
    mix[:, i : i + s.shape[1]] += s * gain


def loudness(x):
    log = subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=x.T.astype('<f4').tobytes(), capture_output=True).stderr.decode()
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', log)[-1])


for name, (bpm, start, builds, lift) in SONGS.items():
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(start), '-i', str(Path(sys.argv[1]) / f'{name}.flac'), '-af', f'atempo={BPM / bpm:.5f}', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-'], capture_output=True, check=True).stdout
    song = np.frombuffer(raw, '<f4').reshape(-1, 2).T
    n, e = round(TOTAL * SR), round(END * SR)
    song = song[:, :e] / np.abs(song[:, :e]).max() * 0.8
    assert song.shape[1] == e, f'{name}: musikken er for kort'
    t = np.arange(e) / SR
    if not builds:  # optakten er dæmpet og åbner sig, så slaget ved navnet føles stort
        k = np.clip(t / NAME, 0, 1)
        dull = np.array([band(ch, 30, 900) for ch in song])
        song = np.where(t < NAME, (dull * (1 - k**1.5) + song * k**1.5) * (0.75 + 0.1 * k), song)
    song = np.where(t < NAME, song, song * lift)
    song *= 1 - 0.85 * np.exp(-(((t - NAME + 0.09) / 0.05) ** 2))  # kort hul lige før slaget
    song *= np.clip((END - t) / 0.02, 0, 1)
    mix = np.zeros((2, n))
    put(mix, song, 0, 1)
    fx = np.zeros((2, n))
    put(fx, riser(4 * BEAT), NAME - 4 * BEAT, 0.3)
    put(fx, boom(), NAME, 0.55)
    put(fx, stab(1.8), END, 0.42)
    put(fx, boom(), END, 0.6)
    ir = np.array([noise(1.4, 300, 8000) * np.exp(-tt(1.4) / 0.35) for _ in range(2)])
    ir /= np.sqrt((ir**2).sum(1, keepdims=True))
    tail = mix * (np.arange(n) / SR > END - 2 * BEAT)  # lad musikken klinge ud i rummet
    wet = np.fft.irfft(np.fft.rfft(fx + 0.5 * tail, 2 * n) * np.fft.rfft(ir, 2 * n))[:, :n]
    mix += fx + 0.2 * wet
    mix *= np.clip((TOTAL - np.arange(n) / SR) / 0.5, 0, 1)
    for _ in range(3):  # samme lydstyrke som de andre sange, med bløde toppe
        mix *= 10 ** ((-15 - loudness(mix)) / 20)
        mix = 0.95 * np.tanh(mix / 0.95)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '192k', str(OUT / f'{name}.mp3')], input=mix.T.astype('<f4').tobytes(), check=True)
    print(name, round(TOTAL, 2), 's', round(loudness(mix), 1), 'LUFS')
