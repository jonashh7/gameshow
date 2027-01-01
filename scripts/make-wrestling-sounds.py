"""Body Slam-udgavens lyde: ringklokken og musikken til "Kampen om bæltet".
Kør: python3 scripts/make-wrestling-sounds.py. Kræver numpy og ffmpeg.
Tiderne er de samme som i src/features/screen/roundIntros/baelte.ts."""
import re
import subprocess

import numpy as np

SR = 44100
rng = np.random.default_rng(2027)


def tt(s):
    return np.arange(int(s * SR)) / SR


def noise(s, low, high):
    n = int(s * SR)
    f = np.fft.rfftfreq(n, 1 / SR)
    x = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) / (1 + (low / np.maximum(f, 1)) ** 4) / (1 + (f / high) ** 4), n)
    return x / np.abs(x).max()


def put(mix, sound, at, gain):
    i = int(at * SR)
    s = np.atleast_2d(sound)[:, : mix.shape[1] - i]
    mix[:, i : i + s.shape[1]] += s * gain


def ding(s=1.6):
    """Et slag på en ringklokke: skæve overtoner og et hårdt anslag."""
    t = tt(s)
    return sum(a * np.sin(2 * np.pi * 1180 * r * t) * np.exp(-t / d) for r, a, d in ((1, 1, 0.55), (1.006, 0.6, 0.5), (0.5, 0.35, 0.5), (2.74, 0.5, 0.22), (4.1, 0.3, 0.1), (5.9, 0.2, 0.05))) + 0.5 * noise(s, 2500, 12000) * np.exp(-t / 0.008)


def boom(s=1.5):
    t = tt(s)
    return np.sin(2 * np.pi * np.cumsum(36 + 140 * np.exp(-t / 0.05)) / SR) * np.exp(-t / 0.42) + 0.5 * noise(s, 80, 5000) * np.exp(-t / 0.09)


def kick():
    t = tt(0.3)
    return np.sin(2 * np.pi * np.cumsum(45 + 110 * np.exp(-t / 0.03)) / SR) * np.exp(-t / 0.12)


def snare():
    t = tt(0.25)
    return 0.7 * noise(0.25, 700, 9000) * np.exp(-t / 0.07) + 0.5 * np.sin(2 * np.pi * 190 * t) * np.exp(-t / 0.05)


def guitar(note, s, decay=0.5):
    """Kraftakkord gennem en forvrænger, lidt forskudt i hver side."""
    t = tt(s)
    out = []
    for d in (0.997, 1.003):
        x = sum(np.sin(2 * np.pi * 440 * 2 ** ((note + i - 69) / 12) * d * k * t + k) / k for i in (0, 7, 12) for k in range(1, 12))
        x = np.tanh(2.2 * x)
        f = np.fft.rfftfreq(len(x), 1 / SR)
        out.append(np.fft.irfft(np.fft.rfft(x) / (1 + (f / 3800) ** 4), len(x)))
    return np.array(out) * np.exp(-t / decay) * np.minimum(1, t / 0.004) * np.minimum(1, (s - t) / 0.02)


def crowd(s):
    """Publikum: mange lag støj, der bølger hver for sig."""
    t = tt(s)
    return np.array([sum(noise(s, f, f * 2.2) * (0.6 + 0.4 * np.sin(2 * np.pi * r * t + p + c)) for f, r, p in ((350, 0.7, 0), (700, 1.1, 2), (1200, 1.7, 4))) for c in (0, 1.5)]) / 3


def loudness(x):
    log = subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=x.T.astype('<f4').tobytes(), capture_output=True).stderr.decode()
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', log)[-1])


def save(mix, path, fade=0.5, room=0.18):
    n = mix.shape[1]
    ir = np.array([noise(1.4, 250, 7000) * np.exp(-tt(1.4) / 0.35) for _ in range(2)])
    ir /= np.sqrt((ir**2).sum(1, keepdims=True))
    mix = mix + room * np.fft.irfft(np.fft.rfft(mix, 2 * n) * np.fft.rfft(ir, 2 * n))[:, :n]
    mix *= np.clip((n - np.arange(n)) / SR / fade, 0, 1)
    for _ in range(3):
        mix *= 10 ** ((-14 - loudness(mix)) / 20)
        mix = 0.8 * np.tanh(mix / 0.8)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '160k', path], input=mix.T.astype('<f4').tobytes(), check=True)
    print(path, round(n / SR, 1), 'sek.', round(loudness(mix), 1), 'LUFS')


# Ringklokken: ding-ding-ding
bell = np.zeros((2, int(2.4 * SR)))
for i in range(3):
    put(bell, ding(), 0.02 + i * 0.24, 0.4)
save(bell, 'public/audio/fx/ringklokke.mp3')

# Musikken: klokke, riff, trommer der bygger op, stilhed, body slam og navnet
BEAT = 60 / 142
START, SLAM, NAME, BELT, END = 1.3, 5.1, 5.95, 6.79, 8.0
song = np.zeros((2, int(9.9 * SR)))
t = tt(9.9)
roar = np.interp(t, [0, 0.5, 1.3, 4.2, 4.7, 5.0, 5.1, 5.4, 7.5, 9.9], [0, 0.5, 0.3, 0.45, 0.9, 0.5, 0.5, 1.3, 1, 0.5])
put(song, crowd(9.9) * roar, 0, 0.3)
for i in range(3):
    put(song, ding(), 0.1 + i * 0.24, 0.22)
RIFF = [38, 38, 41, 38, 43, 41, 38, 36]
for i in range(8):
    at = START + i * BEAT
    put(song, guitar(RIFF[i], BEAT * 0.9), at, 0.1)
    put(song, kick(), at, 0.5)
    if i % 2:
        put(song, snare(), at, 0.3)
    put(song, kick(), at + BEAT / 2, 0.3)
for k in range(8):  # hvirvlen, mens den ene bliver løftet
    put(song, snare(), START + 7 * BEAT + k * BEAT / 8 + 0.1, 0.1 + 0.03 * k)
put(song, boom(), SLAM, 0.95)
for at, note in ((NAME, 38), (BELT, 41), (BELT + BEAT, 43), (END, 38)):
    last = at == END
    put(song, guitar(note, 1.8 if last else BEAT * 1.6, 0.9 if last else 0.5), at, 0.13)
    put(song, kick(), at, 0.6)
    put(song, snare(), at, 0.3)
for i in range(3):
    put(song, ding(), END + i * 0.24, 0.16)
save(song, 'public/audio/runder/baelte.mp3', fade=1.0)
