"""Laver baggrundsloopet public/audio/baggrund.mp3: d-mol, 142 BPM, som introsangen.
Kør: python3 scripts/make-bed.py (kræver numpy og ffmpeg)."""
import subprocess
import numpy as np

SR = 44100
BEAT = 60 / 142
BARS = 16
N = round(BARS * 4 * BEAT * SR)  # loopets længde
out = np.zeros((2, N))
rng = np.random.default_rng(2026)


def hz(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def add(sig, at, gain=1.0, pan=0.0):
    """Lægger en lyd ind; halen, der går ud over slutningen, fortsætter i starten (sømløst loop)."""
    idx = (np.arange(len(sig)) + round(at * BEAT * SR)) % N
    np.add.at(out[0], idx, sig * gain * np.sqrt((1 - pan) / 2))
    np.add.at(out[1], idx, sig * gain * np.sqrt((1 + pan) / 2))


def tt(seconds):
    return np.arange(int(seconds * SR)) / SR


def tone(f, seconds, harmonics, rolloff):
    t = tt(seconds)
    return sum(np.sin(2 * np.pi * f * k * t) / k**rolloff for k in range(1, harmonics + 1) if f * k < 9000)


def env(n, attack, release):
    t = np.arange(n) / SR
    return np.minimum(1, t / attack) * np.minimum(1, np.maximum(0, (n / SR - t) / release))


# Akkorder, 4 takter hver: Dm - Bb - F - C
CHORDS = [(38, [62, 65, 69]), (34, [58, 62, 65]), (41, [60, 65, 69]), (36, [60, 64, 67])]
ARP = [0, 1, 2, 1, 3, 2, 1, 2]

for c, (root, notes) in enumerate(CHORDS):
    start = c * 16
    # Varm pad med let forstemning
    for note in notes:
        for detune, pan in ((-0.09, -0.6), (0.09, 0.6)):
            s = tone(hz(note + detune), 16 * BEAT + 1.2, 7, 1.7)
            add(s * env(len(s), 1.0, 1.4), start, 0.10, pan)
    # Bas i ottendedele, dæmpet
    for i in range(32):
        s = tone(hz(root), BEAT * 0.45, 4, 1.8)
        add(s * env(len(s), 0.005, 0.08), start + i / 2, 0.20 if i % 2 == 0 else 0.12)
    # Arpeggio med ekko
    scale = notes + [notes[0] + 12]
    for i in range(32):
        s = tone(hz(scale[ARP[i % 8]] + 12), 0.3, 5, 1.5)
        s *= np.exp(-tt(0.3) / 0.07) * env(len(s), 0.004, 0.03)
        for echo, (gain, pan) in enumerate(((0.10, -0.25), (0.045, 0.5), (0.02, -0.5))):
            add(s, start + i / 2 + echo * 0.75, gain, pan)

# Blød halvtakts-rytme: stortromme på 1, klap på 3, stille hihats
for bar in range(BARS):
    t = tt(0.35)
    kick = np.sin(2 * np.pi * np.cumsum(45 + 75 * np.exp(-t / 0.03)) / SR) * np.exp(-t / 0.11)
    add(kick, bar * 4, 0.35)
    if bar % 2:
        add(kick, bar * 4 + 2.5, 0.22)
    n = int(0.18 * SR)
    clap = np.diff(rng.standard_normal(n + 1)) * np.exp(-tt(0.18) / 0.045)
    add(clap, bar * 4 + 2, 0.05)
    for i in range(8):
        h = np.diff(rng.standard_normal(int(0.05 * SR) + 2), 2) * np.exp(-tt(0.05) / 0.01)
        add(h, bar * 4 + i / 2, 0.012 if i % 2 else 0.006, 0.3)

out *= 0.6 / np.abs(out).max()
# Afkodere lægger lidt stilhed forrest i en mp3. Derfor gemmes loopet med et halvt sekund ekstra i hver ende,
# og afspilleren looper præcis én periode midt i filen.
pad = SR // 2
full = np.concatenate([out[:, -pad:], out, out[:, :pad]], axis=1)
pcm = (full.T * 32767).astype('<i2').tobytes()
subprocess.run(
    ['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '128k', 'public/audio/baggrund.mp3'],
    input=pcm,
    check=True,
)
print('loop', N / SR, 's')
