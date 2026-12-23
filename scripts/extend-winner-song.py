"""Forlænger vindersangen: public/audio/vinder.mp3 (17 s) -> public/audio/vinder-lang.mp3 (ca. 37 s).
Optakt med hjertebank og lilletromme, hele sangen, festen to gange til og "Godt nytår!" igen.
Kør fra repoets rod: python3 scripts/extend-winner-song.py (kræver numpy og ffmpeg).
Tiderne, scriptet skriver til sidst, hører til CUE i src/features/screen/WinnerScene.tsx."""
import subprocess
import numpy as np

SR = 48000
BEAT = 0.4655  # 129 BPM, målt i sangen
LEAD = 7.5  # optaktens længde
# Klippepunkter i originalen, alle lige før et slag
NEW_YEAR, DROP, FILL = 9.5, 10.427, 14.125
REPEATS = 2
XF = 0.008
rng = np.random.default_rng(2026)

raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'public/audio/vinder.mp3', '-ar', str(SR), '-ac', '2', '-f', 'f32le', '-'], capture_output=True, check=True).stdout
song = np.frombuffer(raw, '<f4').reshape(-1, 2).astype(float)
party = FILL - DROP
second = LEAD + FILL + REPEATS * party
out = np.zeros((round((second + len(song) / SR - NEW_YEAR) * SR), 2))


def tt(s):
    return np.arange(round(s * SR)) / SR


def put(sig, at, gain=1.0):
    i = round(at * SR)
    sig = sig[: len(out) - i]
    out[i : i + len(sig)] += gain * (sig if sig.ndim == 2 else sig[:, None])


def clip(a, b, at):
    """Et stykke af sangen med korte krydstoninger, så samlingerne ikke klikker."""
    n = round(XF * SR)
    i, j = max(0, round(a * SR) - n), min(len(song), round(b * SR))
    s = song[i:j].copy()
    s[:n] *= np.linspace(0, 1, n)[:, None]
    if j < len(song):
        s[-n:] *= np.linspace(1, 0, n)[:, None]
    put(s, at - (round(a * SR) - i) / SR)


def band(sig, low, high):
    f = np.fft.rfftfreq(len(sig), 1 / SR)
    keep = 1 / (1 + (low / np.maximum(f, 1)) ** 4) / (1 + (f / high) ** 4)
    return np.fft.irfft(np.fft.rfft(sig) * keep, len(sig))


def hz(midi):
    return 440 * 2 ** ((midi - 69) / 12)


t = tt(0.32)
kick = np.sin(2 * np.pi * np.cumsum(46 + 120 * np.exp(-t / 0.025)) / SR) * np.exp(-t / 0.1) * np.clip((0.32 - t) / 0.05, 0, 1)
t = tt(0.2)
snare = band(rng.standard_normal(len(t)), 700, 8000) * np.exp(-t / 0.05) + 0.5 * np.sin(2 * np.pi * 190 * t) * np.exp(-t / 0.04)
hat = band(rng.standard_normal(len(tt(0.08))), 7000, 16000) * np.exp(-tt(0.08) / 0.02)


def pluck(midi, bright):
    t = tt(0.3)
    return sum(np.sin(2 * np.pi * hz(midi) * k * t) / k * np.exp(-k * (1 - bright) * 0.5) for k in range(1, 9)) * np.exp(-t / 0.09) * np.minimum(1, t / 0.003)


# Optakten: hjertebank, mørk d-tone, arpeggio der åbner sig, og en trommehvirvel op mod "Og vinderen…"
stop = 16 * BEAT  # hvirvlen slutter her, og sangens egne to slag tager over
for beat in range(0, 16, 2):
    put(kick, beat * BEAT, 0.5)
    put(kick, (beat + 0.5) * BEAT, 0.32)
t = tt(stop)
drone = sum(np.sin(2 * np.pi * hz(m) * k * t + k) / k**1.5 for m in (38, 38.08, 45) for k in range(1, 7))
put(drone * np.minimum(1, t / 0.8) * np.clip((stop - t) / 0.05, 0, 1) * (0.5 + 0.5 * t / stop), 0, 0.045)
for i in range(16, 64):
    p = i / 64
    put(pluck((62, 65, 69, 74)[i % 4] + (12 if i >= 48 else 0), p), i * BEAT / 4, 0.03 + 0.06 * p)
for i in range(64):  # 1/8-dele, så 1/16-dele de sidste otte slag
    beat = 8 + i / 8
    if beat < 12 and i % 2:
        continue
    p = (beat - 8) / 8
    put(snare, beat * BEAT, 0.02 + 0.15 * p**1.7)
rise = tt(8 * BEAT)
put(band(rng.standard_normal(len(rise)), 1500, 9000) * (rise / rise[-1]) ** 2 * np.clip((rise[-1] - rise) / 0.03, 0, 1), 8 * BEAT, 0.06)

clip(0, FILL, LEAD)
for r in range(REPEATS):
    at = LEAD + FILL + r * party
    clip(DROP, FILL, at)
    step = party / 8
    for b in range(8):  # ekstra trommer og bas, så gentagelsen løfter i stedet for at stå stille
        put(kick, at + b * step, 0.3)
        put(hat, at + (b + 0.5) * step, 0.16)
        if b % 2:
            put(snare, at + b * step, 0.13)
        put(pluck(50 if b % 4 != 3 else 57, 0.5), at + (b + 0.5) * step, 0.09)
    if r == REPEATS - 1:
        for i in range(8):
            put(snare, at + party - (8 - i) * step / 4, 0.05 + 0.015 * i)
clip(NEW_YEAR, len(song) / SR, second)

out = np.where(np.abs(out) > 0.7, np.sign(out) * (0.7 + 0.27 * np.tanh((np.abs(out) - 0.7) / 0.27)), out)  # blød grænse
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '192k', 'public/audio/vinder-lang.mp3'], input=out.astype('<f4').tobytes(), check=True)
print(f'sangen begynder {LEAD}, festen gentages {LEAD + FILL:.2f}, "Godt nytår!" igen {second:.2f}, andet drop {second + DROP - NEW_YEAR:.2f}, slut {len(out) / SR:.2f}')
