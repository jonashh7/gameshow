"""Lyden, når føringen skifter: sus op til slaget, stød i d-mol, løb op og et klokkeslag, når kronen lander.
Kør: python3 scripts/make-lead-sound.py. Kræver numpy og ffmpeg.
HIT og CROWNED er de samme som i src/features/screen/LeadChange.tsx."""
import re
import subprocess

import numpy as np

SR = 44100
HIT, CROWNED, TOTAL = 1.0, 1.52, 3.4
rng = np.random.default_rng(2026)
mix = np.zeros((2, int(TOTAL * SR)))


def tt(s):
    return np.arange(int(s * SR)) / SR


def noise(s, low, high):
    f = np.fft.rfftfreq(int(s * SR), 1 / SR)
    n = np.fft.irfft(np.fft.rfft(rng.standard_normal(int(s * SR))) / (1 + (low / np.maximum(f, 1)) ** 4) / (1 + (f / high) ** 4), int(s * SR))
    return n / np.abs(n).max()


def synth(note, s, decay, detune=0.004, bright=8000):
    f, t = 440 * 2 ** ((note - 69) / 12), tt(s)
    chans = [sum(np.sin(2 * np.pi * f * d * k * t + note * k) / k for d in (1 - c * detune, 1 + detune / 2) for k in range(1, 16) if f * k < bright) for c in (1, 0.5)]
    return np.array(chans) * np.exp(-t / decay) * np.minimum(1, t / 0.003)


def bell(note, s):
    f, t = 440 * 2 ** ((note - 69) / 12), tt(s)
    return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / d) for r, a, d in ((1, 1, 0.7), (2, 0.5, 0.4), (3.01, 0.3, 0.2), (5.4, 0.15, 0.08)))


def put(sound, at, gain):
    i = int(at * SR)
    s = np.atleast_2d(sound)[:, : mix.shape[1] - i]
    mix[:, i : i + s.shape[1]] += s * gain


def loudness(x):
    log = subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=x.T.astype('<f4').tobytes(), capture_output=True).stderr.decode()
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', log)[-1])


# Suset: støj, der åbner sig, og en tone, der glider en oktav op
k = tt(HIT - 0.04) / (HIT - 0.04)
put(k**2.5 * noise(HIT - 0.04, 1200, 9000), 0, 0.45)
glide = np.cumsum(73.4 * 2 ** (2 * k**2)) / SR
put(k**1.5 * sum(np.sin(2 * np.pi * glide * h) / h for h in range(1, 9)), 0, 0.16)
# Slaget
t = tt(1.4)
put(np.sin(2 * np.pi * np.cumsum(38 + 130 * np.exp(-t / 0.05)) / SR) * np.exp(-t / 0.4) + 0.4 * noise(1.4, 80, 6000) * np.exp(-t / 0.1), HIT, 0.75)
for n in (38, 50, 57, 62, 65):
    put(synth(n, 0.6, 0.18), HIT, 0.09)
# Løbet op, mens kronen flyver
step = (CROWNED - HIT) / 5
for i, n in enumerate((69, 74, 77, 81)):
    put(synth(n, 0.3, 0.09), HIT + step * (i + 1), 0.09)
# Kronen lander
for n in (38, 50, 57, 62, 65, 69, 74):
    put(synth(n, 1.8, 0.55), CROWNED, 0.075)
for n in (86, 89, 93):
    put(bell(n, 1.8), CROWNED, 0.09)

ir = np.array([noise(1.2, 300, 8000) * np.exp(-tt(1.2) / 0.3) for _ in range(2)])
ir /= np.sqrt((ir**2).sum(1, keepdims=True))
n = mix.shape[1]
mix += 0.2 * np.fft.irfft(np.fft.rfft(mix, 2 * n) * np.fft.rfft(ir, 2 * n))[:, :n]
mix *= np.clip((TOTAL - np.arange(n) / SR) / 0.5, 0, 1)
for _ in range(3):  # samme lydstyrke som de andre effekter, med bløde toppe
    mix *= 10 ** ((-14 - loudness(mix)) / 20)
    mix = 0.8 * np.tanh(mix / 0.8)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '160k', 'public/audio/fx/foering.mp3'], input=mix.T.astype('<f4').tobytes(), check=True)
print(round(loudness(mix), 1), 'LUFS')
