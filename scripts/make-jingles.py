"""Gør rundernes jingler færdige: optakt, effekter og slutning lægges på de rå sange, og de får samme lydstyrke.
Kør: python3 scripts/make-jingles.py <mappe med var-det.flac, fri-kategori.flac, kort-sagt.flac og aftraekker.flac>
Kræver numpy og ffmpeg. De rå sange er lavet med ACE-Step 1.5 (MIT-licens) og ligger i projektets filer under jingler/raa.
Ændres tiderne her, skal CUE i src/features/screen/roundIntros/ og VIDEO_SECONDS i src/core/music.ts følge med."""
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

SR = 44100
rng = np.random.default_rng(2026)
OUT = Path('public/audio/runder')


def tt(s):
    return np.arange(int(s * SR)) / SR


def band(sig, low, high):
    f = np.fft.rfftfreq(len(sig), 1 / SR)
    return np.fft.irfft(np.fft.rfft(sig) / (1 + (low / np.maximum(f, 1)) ** 4) / (1 + (f / high) ** 4), len(sig))


def noise(s, low, high):
    n = band(rng.standard_normal(int(s * SR)), low, high)
    return n / np.abs(n).max()


def riser(s):
    t = tt(s)
    k = t / s
    tone = sum(np.sign(np.sin(2 * np.pi * np.cumsum(146.8 * m * 2 ** (k * 1.0)) / SR)) for m in (1, 1.006, 1.5))
    return k**2 * (0.5 * noise(s, 1500, 9000) + 0.1 * band(tone, 200, 3500))


def boom():
    t = tt(1.4)
    return np.sin(2 * np.pi * np.cumsum(38 + 120 * np.exp(-t / 0.05)) / SR) * np.exp(-t / 0.35) + 0.4 * noise(1.4, 80, 5000) * np.exp(-t / 0.12)


def stab(s, notes=(38, 50, 57, 62, 65, 69)):
    """Synth-stød i d-mol."""
    t = tt(s)
    out = np.zeros(len(t))
    for n in notes:
        f = 440 * 2 ** ((n - 69) / 12)
        for d in (0.997, 1.003):
            out += sum(np.sin(2 * np.pi * f * d * k * t) / k for k in range(1, 14) if f * k < 7000)
    snare = noise(s, 700, 8000) * np.exp(-t / 0.07)
    return (out / 14) * np.exp(-t / (s / 3)) * np.minimum(1, t / 0.004) + 0.5 * snare


def snip():
    out = np.zeros(int(0.35 * SR))
    for at, f in ((0, 3200), (0.11, 4600)):
        t = tt(0.2)
        s = noise(0.2, 2500, 14000) * np.exp(-t / 0.018) + 0.4 * np.sin(2 * np.pi * f * t) * np.exp(-t / 0.05)
        i = int(at * SR)
        out[i : i + len(s)] += s
    return out


def pop():
    """Prop, der springer, og skum."""
    t = tt(0.9)
    cork = np.sin(2 * np.pi * np.cumsum(420 + 900 * np.exp(-t / 0.012)) / SR) * np.exp(-t / 0.035)
    return cork + 0.7 * noise(0.9, 300, 6000) * np.exp(-t / 0.02) + 0.13 * noise(0.9, 4000, 14000) * np.exp(-t / 0.3)


def horn(f, s):
    """Dyt!"""
    t = tt(s)
    h = sum(np.sign(np.sin(2 * np.pi * f * m * t)) for m in (1, 1.26))
    return band(h, 250, 3200) / 2 * np.minimum(1, t / 0.01) * np.minimum(1, (s - t) / 0.03)


def wind(s):
    t = tt(s)
    return noise(s, 200, 900) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * t)) * np.minimum(1, t / 0.3) * np.clip((s - t) / 0.8, 0, 1)


# navn: (stilhed før sangen, samlet længde, hvor sangen toner ud, [(tid, lyd, styrke)]). Tiderne er i den færdige fil.
JINGLES = {
    'var-det': (1.0, 11.0, 9.6, [(0, riser(1.0), 0.5), (4.1, riser(1.0), 0.45), (5.1, boom(), 0.7), (8.45, boom(), 0.5)]),
    'fri-kategori': (0.8, 12.6, 11.65, [(0, riser(0.8), 0.45), (1.0, boom(), 0.7), (3.9, boom(), 0.6), (11.7, stab(0.9), 0.5), (11.7, boom(), 0.5)]),
    'kort-sagt': (0.0, 12.2, 10.6, [(8.2, snip(), 0.8), (9.45, stab(0.3), 0.4), (9.45, boom(), 0.6), (10.0, stab(0.3), 0.4), (10.0, boom(), 0.6), (10.7, stab(1.4), 0.55), (10.7, boom(), 0.6)]),
    'aftraekker': (0.8, 14.2, 12.5, [(0, wind(3), 0.25), (10.72, pop(), 0.9), (10.86, boom(), 0.7), (12.65, horn(370, 0.16), 0.35), (12.9, horn(294, 0.4), 0.35), (12.65, boom(), 0.4)]),
}


def loudness(pcm):
    log = subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=pcm, capture_output=True).stderr.decode()
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', log)[-1])


for name, (lead, total, fade, effects) in JINGLES.items():
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(Path(sys.argv[1]) / f'{name}.flac'), '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-'], capture_output=True, check=True).stdout
    song = np.frombuffer(raw, '<f4').reshape(-1, 2).T
    song = song / np.abs(song).max() * 0.8
    n = int(total * SR)
    mix = np.zeros((2, n))
    a = int(lead * SR)
    part = song[:, : n - a]
    mix[:, a : a + part.shape[1]] = part
    t = np.arange(n) / SR
    mix *= np.clip((min(total, fade + 0.5) - t) / 0.5, 0, 1)
    fx = np.zeros(n)
    for at, sound, gain in effects:
        i = int(at * SR)
        s = sound[: n - i]
        fx[i : i + len(s)] += s * gain
    # Lidt rum om effekterne, så de ligger i samme lydbillede som sangen
    for ch in range(2):
        ir = noise(1.0, 300, 7000) * np.exp(-tt(1.0) / 0.22)
        ir /= np.sqrt((ir**2).sum())
        wet = np.fft.irfft(np.fft.rfft(fx, 2 * n) * np.fft.rfft(ir, 2 * n))[:n]
        mix[ch] += fx + 0.22 * wet
    mix *= np.clip((total - t) / 0.4, 0, 1)
    for _ in range(3):  # ca. -15 LUFS som de andre sange, med bløde toppe
        mix *= 10 ** ((-15 - loudness(mix.T.astype('<f4').tobytes())) / 20)
        mix = 0.95 * np.tanh(mix / 0.95)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '192k', str(OUT / f'{name}.mp3')], input=mix.T.astype('<f4').tobytes(), check=True)
    print(name, total, 's', round(loudness(mix.T.astype('<f4').tobytes()), 1), 'LUFS')
