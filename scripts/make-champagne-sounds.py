"""Lydene til stillingen: flaskerne rystes, og propperne ryger af.
Kør: python3 scripts/make-champagne-sounds.py. Kræver numpy og ffmpeg. Alt er lavet her, intet er lånt.
Tiderne er de samme som i src/core/champagne.ts: der rystes fra 0,7 til 4,2, og førerholdets prop lander efter cirka 1,2 sekund."""
import re
import subprocess

import numpy as np

SR = 44100
rng = np.random.default_rng(2026)
SHAKE_FROM, SHAKE_END = 0.7, 4.2


def tt(s):
    return np.arange(int(s * SR)) / SR


def noise(s, low, high):
    n = int(s * SR)
    f = np.fft.rfftfreq(n, 1 / SR)
    x = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) / (1 + (low / np.maximum(f, 1)) ** 4) / (1 + (f / high) ** 4), n)
    return x / np.abs(x).max()


def synth(note, s, decay, bright=6000):
    f, t = 440 * 2 ** ((note - 69) / 12), tt(s)
    chans = [sum(np.sin(2 * np.pi * f * d * k * t + note * k) / k for d in (1 - c * 0.004, 1.002) for k in range(1, 18) if f * k < bright) for c in (1, 0.5)]
    return np.array(chans) * np.exp(-t / decay) * np.minimum(1, t / 0.004)


def sweep(f0, f1, s, shape=1.0):
    t = tt(s)
    return np.sin(2 * np.pi * np.cumsum(f0 + (f1 - f0) * (t / s) ** shape) / SR)


def boom(s=0.5, low=45):
    t = tt(s)
    return np.sin(2 * np.pi * np.cumsum(low + 110 * np.exp(-t / 0.035)) / SR) * np.exp(-t / (s / 3))


def pop(size=1.0):
    """Proppen: et kort, hult smæld."""
    t = tt(0.16)
    body = np.sin(2 * np.pi * np.cumsum(520 / size + 700 * np.exp(-t / 0.012)) / SR) * np.exp(-t / 0.03)
    return body + 0.7 * noise(0.16, 300, 5000) * np.exp(-t / 0.012)


class Mix:
    def __init__(self, seconds):
        self.x = np.zeros((2, int(seconds * SR)))

    def put(self, sound, at, gain):
        i = int(at * SR)
        s = np.atleast_2d(sound)[:, : self.x.shape[1] - i]
        self.x[:, i : i + s.shape[1]] += s * gain

    def loudness(self):
        log = subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=self.x.T.astype('<f4').tobytes(), capture_output=True).stderr.decode()
        return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', log)[-1])

    def save(self, name, lufs=-14, room=0.12, fade=0.3):
        n = self.x.shape[1]
        ir = np.array([noise(1.0, 300, 7000) * np.exp(-tt(1.0) / 0.22) for _ in range(2)])
        ir /= np.sqrt((ir**2).sum(1, keepdims=True))
        self.x += room * np.fft.irfft(np.fft.rfft(self.x, 2 * n) * np.fft.rfft(ir, 2 * n))[:, :n]
        self.x *= np.clip((n - np.arange(n)) / SR / fade, 0, 1)
        for _ in range(3):
            self.x *= 10 ** ((lufs - self.loudness()) / 20)
            self.x = 0.8 * np.tanh(self.x / 0.8)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '160k', f'public/audio/fx/champagne-{name}.mp3'], input=self.x.T.astype('<f4').tobytes(), check=True)
        print(name, round(n / SR, 2), 's, top', round(float(np.abs(self.x).max()), 2), 'LUFS', round(self.loudness(), 1))


# ---------- Der rystes, hurtigere og hurtigere, og så bliver der helt stille ----------
m = Mix(4.9)
for at in (0.05, 0.13):  # flaskerne sættes på bordet
    m.put(boom(0.3, 90), at, 0.4)
    m.put(sweep(2300, 2280, 0.4) * np.exp(-tt(0.4) / 0.08), at, 0.12)
at, i = SHAKE_FROM, 0
while at < SHAKE_END - 0.05:
    k = (at - SHAKE_FROM) / (SHAKE_END - SHAKE_FROM)
    m.put(noise(0.12, 2500, 9000) * np.sin(np.pi * tt(0.12) / 0.12) ** 2, at, 0.16 + 0.24 * k)
    m.put(sweep(260 + 160 * k + 60 * (i % 2), 520 + 300 * k, 0.09) * np.sin(np.pi * tt(0.09) / 0.09), at + 0.03, 0.14)  # væsken klukker
    if i % 2 == 0:
        m.put(synth(38 + (i // 8) * 1, 0.2, 0.08, 1800), at, 0.2)
        m.put(boom(0.22), at, 0.45)
    m.put(synth(62 + i // 2, 0.12, 0.05), at, 0.03 + 0.05 * k)
    at += 0.16 - 0.055 * k
    i += 1
rise = SHAKE_END - SHAKE_FROM
m.put(noise(rise, 1500, 9000) * (tt(rise) / rise) ** 3, SHAKE_FROM, 0.18)
for at in (4.45, 4.62, 4.74):  # en enkelt boble eller tre i stilheden
    m.put(sweep(700, 1300, 0.05) * np.sin(np.pi * tt(0.05) / 0.05), at, 0.05)
m.save('ryst', fade=0.05, room=0.06)

# ---------- Sidstepladsen: pfft, og en trist lille fløjte ----------
m = Mix(2.2)
m.put(pop(0.7), 0, 0.12)
m.put(noise(0.55, 1200, 7000) * np.exp(-tt(0.55) / 0.13), 0.02, 0.6)
f = 620 - 300 * (tt(0.75) / 0.75) + 14 * np.sin(2 * np.pi * 7 * tt(0.75))
m.put(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, np.minimum(tt(0.75), 0.75 - tt(0.75)) / 0.06), 0.35, 0.16)
for i in range(9):  # det drypper op på plads
    m.put(sweep(380 + i * 30, 700 + i * 40, 0.05) * np.sin(np.pi * tt(0.05) / 0.05), 1.15 + i * 0.1, 0.07)
m.save('pfft', lufs=-17)

# ---------- Holdene i midten ----------
m = Mix(1.6)
m.put(pop(), 0, 0.9)
m.put(boom(0.3, 70), 0, 0.4)
m.put(noise(1.4, 3000, 11000) * np.exp(-tt(1.4) / 0.4), 0.02, 0.25)
m.save('prop', lufs=-16)

# ---------- Førerholdet ----------
m = Mix(5)
m.put(pop(1.3), 0, 1.3)
m.put(boom(1.4, 38), 0, 1.0)
m.put(noise(0.5, 200, 7000) * np.exp(-tt(0.5) / 0.08), 0, 0.6)
m.put(noise(4.2, 2500, 11000) * np.exp(-tt(4.2) / 1.1), 0.03, 0.3)
m.put(sweep(700, 2400, 0.55, 0.6) * np.sin(np.pi * tt(0.55) / 0.55), 0.08, 0.05)  # proppen op
m.put(sweep(2400, 800, 0.55, 1.6) * np.sin(np.pi * tt(0.55) / 0.55), 0.68, 0.05)  # og ned
for at, chord, s in ((0.45, (62, 66, 69), 0.25), (0.65, (62, 66, 69), 0.25), (0.85, (64, 67, 73), 0.35), (1.25, (50, 62, 66, 69, 74), 3.0)):  # fanfare i D-dur, landet er på 1,25
    for n in chord:
        m.put(synth(n, s, s / 2.6), at, 0.12)
m.put(boom(0.8), 1.25, 0.6)
for i in range(14):  # bobler
    m.put(sweep(900 + 90 * (i * 5 % 9), 1500 + 90 * (i * 5 % 9), 0.05) * np.sin(np.pi * tt(0.05) / 0.05), 2.2 + i * 0.16, 0.05)
m.save('bang', lufs=-13, fade=1)
