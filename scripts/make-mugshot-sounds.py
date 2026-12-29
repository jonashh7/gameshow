"""Lydene til forbryderfotoet i VAR-tjekket: kameraet og tremmerne.
Kør: python3 scripts/make-mugshot-sounds.py. Kræver numpy og ffmpeg. Alt er lavet her, intet er lånt."""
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
