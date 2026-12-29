"""Lydene til holdenes billeder: neonræset, indslagene i breaking news, efterlyst-plakaterne og forbryderfotoet.
Kør: python3 scripts/make-team-sounds.py. Kræver numpy og ffmpeg. Alt er lavet her, intet er lånt.
Tiderne i ræset er de samme som COUNT, GO, TURBO og DONE i src/features/screen/RaceScene.tsx, og længden som RACE_SECONDS i src/core/music.ts."""
import re
import subprocess

import numpy as np

SR = 44100
rng = np.random.default_rng(2026)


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


def boom(s=0.5, low=45):
    t = tt(s)
    return np.sin(2 * np.pi * np.cumsum(low + 110 * np.exp(-t / 0.035)) / SR) * np.exp(-t / (s / 3))


def metal(s, base):
    t = tt(s)
    return sum(np.sin(2 * np.pi * base * r * t + r) * np.exp(-t / (s / (2 + r))) / r**0.5 for r in (1, 1.48, 2.17, 2.93, 4.1, 5.43))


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
        if n >= SR:  # korte lyde kan ikke måles i LUFS
            for _ in range(3):
                self.x *= 10 ** ((lufs - self.loudness()) / 20)
                self.x = 0.8 * np.tanh(self.x / 0.8)
        else:
            self.x *= 0.6 / np.abs(self.x).max()
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '160k', f'public/audio/fx/{name}.mp3'], input=self.x.T.astype('<f4').tobytes(), check=True)
        print(name, round(n / SR, 2), 's, top', round(float(np.abs(self.x).max()), 2))


# ---------- Neonræset ----------
LIGHTS, TURBO, DONE, RACE = (0.8, 1.6, 2.4), 8.0, 9.6, 13.0
GO = LIGHTS[2]
STEP = 0.1  # sekstendedele ved 150 BPM, så både GO, TURBO og DONE falder på slag
m = Mix(RACE)
for at in (0.02, *LIGHTS[:2]):
    m.put(synth(62, 0.35, 0.2), at, 0.25)
m.put(synth(74, 0.9, 0.45), GO, 0.3)


def engine(s, f0, f1, wobble):
    k = tt(s) / s
    f = f0 + (f1 - f0) * k**0.6 + wobble * np.sin(2 * np.pi * 1.7 * tt(s))
    p = 2 * np.pi * np.cumsum(f) / SR
    return sum(np.sin(p * h + h) / h**0.8 for h in range(1, 12)) * np.minimum(1, np.minimum(tt(s), s - tt(s)) / 0.06)


for at in (0.1, 0.9, 1.7):  # der gasses op på startlinjen
    m.put(engine(0.6, 60, 130, 0), at, 0.05)
m.put(engine(TURBO - GO, 80, 170, 8), GO, 0.035)
m.put(engine(DONE - TURBO, 150, 330, 0), TURBO, 0.05)
m.put(noise(0.7, 1800, 4200) * np.exp(-tt(0.7) / 0.3), GO, 0.22)  # hjulspin
bars = (38, 38, 34, 36)
arp = (0, 12, 7, 12, 3, 12, 7, 15)
for i in range(int(round((DONE - GO) / STEP))):
    at, root = GO + i * STEP, bars[i // 16 % 4]
    if i % 2 == 0:
        m.put(synth(root + (12 if i % 4 == 2 else 0), 0.2, 0.09, 1800), at, 0.16)
    m.put(synth(root + 24 + arp[i % 8], 0.16, 0.06), at, 0.06)
    if i % 4 == 0:
        m.put(boom(0.3), at, 0.5)
    if i % 8 == 4:
        m.put(noise(0.2, 500, 7000) * np.exp(-tt(0.2) / 0.06), at, 0.3)
    if i % 2 == 1:
        m.put(noise(0.05, 6000, 14000) * np.exp(-tt(0.05) / 0.015), at, 0.1)
k = tt(DONE - TURBO) / (DONE - TURBO)
m.put(k**2 * noise(DONE - TURBO, 900, 8000), TURBO, 0.2)
m.put(boom(1.2, 38), DONE, 0.9)
m.put(noise(0.12, 300, 5000) * np.exp(-tt(0.12) / 0.02), DONE, 0.7)  # proppen
m.put(noise(2.2, 3000, 11000) * np.exp(-tt(2.2) / 0.7), DONE + 0.05, 0.12)
for i, chord in enumerate(((50, 62, 66, 69), (50, 62, 66, 69), (50, 62, 69, 74))):  # fanfare i D-dur
    at = DONE + (0, 0.3, 0.6)[i]
    for n in chord:
        m.put(synth(n, 2.4 if i == 2 else 0.3, 0.9 if i == 2 else 0.14), at, 0.1)
for i in range(2):  # trehjulerens klokke får det sidste ord
    m.put(metal(0.6, 2100), DONE + 1.9 + i * 0.22, 0.05)
m.save('raes', fade=0.6)

# ---------- Breaking news: et indslag om hvert hold ----------
m = Mix(6)
for at, n in ((0, 62), (0.375, 62), (0.5, 69), (1.0, 74)):
    for note, g in ((n, 0.1), (n + 12, 0.05), (n - 12, 0.09)):
        m.put(synth(note, 1.2 if at == 1 else 0.4, 0.4 if at == 1 else 0.14), at, g)
m.put(boom(0.9), 0, 0.5)
m.put(boom(0.9), 1.0, 0.5)
for i in range(int((6 - 1.5) / 0.125)):  # svagt nok til, at værten kan læse op hen over det
    if (1, 0, 0.6, 0.6, 1, 0, 0.6, 0)[i % 8]:
        m.put(np.sin(2 * np.pi * 1568 * tt(0.045)) * np.exp(-tt(0.045) / 0.012), 1.5 + i * 0.125, 0.035)
    if i % 4 == 0:
        m.put(synth(38, 0.3, 0.12, 1200), 1.5 + i * 0.125, 0.045)
m.save('nyhed', lufs=-18)


# ---------- Efterlyst ----------
def whistle(note, s):
    t = tt(s)
    f = 440 * 2 ** ((note - 69 + 0.25 * np.sin(2 * np.pi * 5.5 * t) * np.clip(t / 0.3, 0, 1)) / 12)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.05 * noise(s, 1500, 5000)) * np.minimum(1, np.minimum(t / 0.03, (s - t) / 0.08))


m = Mix(5)
for at, n, s in ((0.1, 81, 0.16), (0.27, 86, 0.16), (0.44, 81, 0.85)):  # et fløjt over prærien, vores eget
    m.put(whistle(n, s), at, 0.22)
for n in (38, 45, 50, 53, 57):
    m.put(synth(n, 3.6, 1.1, 3000), 1.45, 0.07)
m.put(boom(1.4, 36), 1.45, 0.4)
for i, n in enumerate((62, 57, 53, 50)):
    m.put(synth(n, 1.2, 0.35, 4000), 2.6 + i * 0.24, 0.07)
m.save('efterlyst', lufs=-17, room=0.3, fade=1)

m = Mix(0.5)  # et søm gennem papiret
m.put(boom(0.2, 120), 0.0, 0.8)
m.put(metal(0.25, 1900), 0.0, 0.12)
m.put(noise(0.12, 200, 3500) * np.exp(-tt(0.12) / 0.025), 0, 0.6)
m.save('soem')

# ---------- Forbryderfoto ----------
m = Mix(1.6)
for at in (0, 0.09, 0.27, 0.36):  # lukkeren, to gange
    m.put(noise(0.05, 1500, 9000) * np.exp(-tt(0.05) / 0.01), at, 0.7)
t = tt(1.2)
m.put(np.sin(2 * np.pi * np.cumsum(2500 + 4200 * t) / SR) * np.exp(-t / 0.6), 0.36, 0.03)  # blitzen lader op
m.save('foto', lufs=-20, room=0.05)
m = Mix(1.8)
m.put(metal(1.7, 210), 0, 0.3)
m.put(metal(1.5, 340), 0.1, 0.18)
m.put(boom(0.8, 50), 0, 0.8)
m.put(noise(0.3, 300, 5000) * np.exp(-tt(0.3) / 0.05), 0, 0.5)
m.save('tremmer', lufs=-16)
