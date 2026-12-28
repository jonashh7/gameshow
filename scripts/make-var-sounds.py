"""Lydene til VAR-tjekket: dommerfløjte og spændingsmusik, der kan gentages, og de to afgørelser.
Kør: python3 scripts/make-var-sounds.py. Kræver numpy og ffmpeg.
LOOP_AT og LOOP er de samme som VAR_LOOP_AT og VAR_LOOP_SECONDS i src/features/screen/sound.ts."""
import re
import subprocess

import numpy as np

SR = 44100
LOOP_AT, LOOP = 2.5, 8.0
BEAT = 0.5  # 120 BPM
rng = np.random.default_rng(2026)


def tt(s):
    return np.arange(int(s * SR)) / SR


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


def noise(s, low, high):
    n = int(s * SR)
    f = np.fft.rfftfreq(n, 1 / SR)
    x = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) / (1 + (low / np.maximum(f, 1)) ** 4) / (1 + (f / high) ** 4), n)
    return x / np.abs(x).max()


def synth(note, s, decay, bright=6000, detune=0.004):
    f, t = hz(note), tt(s)
    chans = [sum(np.sin(2 * np.pi * f * d * k * t + note * k) / k for d in (1 - c * detune, 1 + detune / 2) for k in range(1, 16) if f * k < bright) for c in (1, 0.5)]
    return np.array(chans) * np.exp(-t / decay) * np.minimum(1, t / 0.004) * np.minimum(1, (s - t) / 0.02)


def boom(s=1.4):
    t = tt(s)
    return np.sin(2 * np.pi * np.cumsum(38 + 120 * np.exp(-t / 0.05)) / SR) * np.exp(-t / 0.4) + 0.3 * noise(s, 80, 5000) * np.exp(-t / 0.08)


def whistle(s):
    """Dommerfløjte: to toner tæt på hinanden og en ært, der ruller."""
    t = tt(s)
    pea = 0.65 + 0.35 * np.sin(2 * np.pi * 38 * t)
    wobble = 2 * np.pi * np.cumsum(1 + 0.012 * np.sin(2 * np.pi * 38 * t)) / SR
    tone = np.sin(2700 * wobble) + 0.7 * np.sin(2950 * wobble) + 0.25 * noise(s, 2000, 5000)
    return tone * pea * np.minimum(1, t / 0.015) * np.minimum(1, (s - t) / 0.04)


class Mix:
    def __init__(self, seconds):
        self.x = np.zeros((2, int(seconds * SR)))

    def put(self, sound, at, gain):
        i = int(round(at * SR))
        s = np.atleast_2d(sound)[:, : self.x.shape[1] - i]
        self.x[:, i : i + s.shape[1]] += s * gain

    def room(self, amount=0.18):
        ir = np.array([noise(1.2, 300, 7000) * np.exp(-tt(1.2) / 0.3) for _ in range(2)])
        ir /= np.sqrt((ir**2).sum(1, keepdims=True))
        n = self.x.shape[1]
        self.x += amount * np.fft.irfft(np.fft.rfft(self.x, 2 * n) * np.fft.rfft(ir, 2 * n))[:, :n]


def loudness(x):
    log = subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=x.T.astype('<f4').tobytes(), capture_output=True).stderr.decode()
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', log)[-1])


def save(x, name, lufs):
    for _ in range(3):
        x = x * 10 ** ((lufs - loudness(x)) / 20)
        x = 0.8 * np.tanh(x / 0.8)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '160k', f'public/audio/fx/{name}.mp3'], input=x.T.astype('<f4').tobytes(), check=True)
    print(name, x.shape[1] / SR, 's', round(loudness(x), 1), 'LUFS')


def fade_end(x, s=0.5):
    n = x.shape[1]
    return x * np.clip((n - np.arange(n)) / SR / s, 0, 1)


# --- Tjekket: fløjt og slag, derefter hjertebank, tikkende ur og en bas, der kryber et halvt trin op og ned.
# Musikken spilles fra 0,5 s og hele vejen, så stykket fra LOOP_AT gentager sig selv præcist.
START = 0.5
TOTAL = LOOP_AT + LOOP + 1
m = Mix(TOTAL + 2)
for bar in range(6):
    at = START + bar * 4 * BEAT
    root = (38, 38, 39, 37)[bar % 4]
    for i in range(8):
        t = at + i * BEAT / 2
        m.put(synth(root + (12 if i % 4 == 3 else 0), 0.24, 0.11, 1800), t, 0.13)
        m.put(noise(0.03, 3000, 9000) * np.exp(-tt(0.03) / 0.006), t, 0.10 if i % 2 else 0.2)
    for b in (0, 2):  # hjertet: bum-bum
        m.put(boom(0.6), at + b * BEAT, 0.42)
        m.put(boom(0.6), at + b * BEAT + 0.17, 0.26)
    t = tt(4 * BEAT)
    swell = np.sin(np.pi * t / (4 * BEAT)) ** 2 * (0.7 + 0.3 * np.sin(2 * np.pi * 8 * t))
    for n in (root + 36, root + 43):
        m.put(sum(np.sin(2 * np.pi * hz(n) * d * t) for d in (0.997, 1, 1.004)) * swell, at, 0.022)
m.room()
bed = m.x[:, : int(TOTAL * SR)]
opening = Mix(TOTAL)
opening.put(whistle(0.16), 0, 0.16)
opening.put(whistle(0.55), 0.24, 0.18)
opening.put(boom(1.6), START, 0.6)
for n in (26, 38, 45, 50, 51):
    opening.put(synth(n, 1.6, 0.5), START, 0.07)
bed[:, : int(LOOP_AT * SR)] += fade_end(opening.x[:, : int(LOOP_AT * SR)], 0.3)
save(bed, 'var-tjek', -17)

def suspense(m, start, hit):
    """Hjertebank og en hvirvel, der vokser, mens stemmen læser op. Et kort hul lige før ordet falder."""
    end = hit - 0.12
    t = tt(end - start)
    k = t / t[-1]
    m.put(noise(end - start, 150, 1400) * (0.6 + 0.4 * np.sin(2 * np.pi * 16 * t)) * k**2, start, 0.05)
    at = end - BEAT
    while at > start:
        m.put(boom(0.4), at, 0.13)
        m.put(boom(0.4), at + 0.17, 0.08)
        at -= 2 * BEAT


# Afgørelserne følger stemmen: tiderne er de samme som i RULINGS i src/features/screen/VarScene.tsx.
# --- Medhold: to korte fløjt, spænding, et slag på "godkendt" og derefter en jublende fanfare i dur med publikum
HIT, WORD = 3.92, 0.66
m = Mix(9)
m.put(whistle(0.13), 0, 0.15)
m.put(whistle(0.3), 0.2, 0.17)
suspense(m, 0.6, HIT)
m.put(boom(), HIT, 0.3)
go = HIT + WORD
for i, chord in enumerate(((62, 66, 69), (62, 66, 69), (67, 71, 74), (69, 73, 76))):
    for n in chord:
        m.put(synth(n, 0.3, 0.14), go + i * 0.16, 0.07)
for n in (38, 50, 57, 62, 66, 69, 74, 78):
    m.put(synth(n, 2.6, 0.8), go + 0.68, 0.07)
m.put(boom(), go + 0.68, 0.5)
t = tt(3.4)
crowd = np.array([noise(3.4, 500, 2600) for _ in range(2)]) * np.minimum(1, t / 0.35) * np.exp(-np.maximum(0, t - 1.2) / 0.8) * (0.8 + 0.2 * np.sin(2 * np.pi * 5 * t))
m.put(crowd, go, 0.2)
m.room()
save(fade_end(m.x), 'var-medhold', -15.5)

# --- Afvist: ét langt fløjt, spænding, et tungt slag på "afvist" og, når stemmen er færdig, en basun, der synker sammen
HIT, SPOKEN = 4.17, 8.85
m = Mix(12.2)
m.put(whistle(0.75), 0, 0.17)
suspense(m, 0.8, HIT)
m.put(boom(1.8), HIT, 0.2)
for n in (26, 38, 41, 44, 50):
    m.put(synth(n, 1.4, 0.35), HIT, 0.025)
for i, n in enumerate((50, 49, 48, 47)):
    s = 1.6 if i == 3 else 0.36
    t = tt(s)
    f = hz(n) * (1 + 0.02 * np.sin(2 * np.pi * 5.5 * t) * (i == 3)) * (1 - 0.06 * (t / s) * (i == 3))
    p = 2 * np.pi * np.cumsum(f) / SR
    wah = sum(np.sin(p * k) / k**1.1 for k in range(1, 12)) * np.minimum(1, t / 0.03) * np.minimum(1, (s - t) / (0.7 if i == 3 else 0.06))
    m.put(wah, SPOKEN + i * 0.38, 0.14)
m.room()
save(fade_end(m.x), 'var-afvist', -17)
