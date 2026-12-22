"""Laver baggrundsloopet public/audio/baggrund.mp3: 80'er-Miami quizshow, d-mol, 118 BPM.
Kør: python3 scripts/make-bed.py (kræver numpy og ffmpeg)."""
import subprocess
import numpy as np

SR = 44100
BPM = 118
BEAT = 60 / BPM
BARS = 16
N = round(BARS * 4 * BEAT * SR)  # loopets længde
rng = np.random.default_rng(1985)


def stereo():
    return np.zeros((2, N))


drums, bass, pad, brass, lead = stereo(), stereo(), stereo(), stereo(), stereo()


def hz(midi):
    return 440 * 2 ** ((midi - 69) / 12)


def add(bus, sig, at, gain=1.0, pan=0.0):
    """Lægger en lyd ind på slag `at`; haler ud over slutningen fortsætter i starten (sømløst loop)."""
    idx = (np.arange(len(sig)) + round(at * BEAT * SR)) % N
    np.add.at(bus[0], idx, sig * gain * np.sqrt((1 - pan) / 2))
    np.add.at(bus[1], idx, sig * gain * np.sqrt((1 + pan) / 2))


def tt(seconds):
    return np.arange(int(seconds * SR)) / SR


def noise(seconds):
    return rng.standard_normal(int(seconds * SR))


def fft_filter(sig, low=0, high=SR / 2):
    f = np.fft.rfftfreq(sig.shape[-1], 1 / SR)
    keep = 1 / (1 + (low / np.maximum(f, 1)) ** 4) / (1 + (f / high) ** 4)
    return np.fft.irfft(np.fft.rfft(sig) * keep, sig.shape[-1])


def saw(f, seconds, top=7000, rolloff=1.0):
    t = tt(seconds)
    return sum(np.sin(2 * np.pi * f * k * t) / k**rolloff for k in range(1, int(top / f) + 1))


def env(n, attack, release):
    t = np.arange(n) / SR
    return np.minimum(1, t / attack) * np.clip((n / SR - t) / release, 0, 1)


# Trommer: firetaktsstortromme, stor "gated" lilletromme på 2 og 4, hihats, koklokke og tam-fill
t = tt(0.3)
kick = np.sin(2 * np.pi * np.cumsum(48 + 110 * np.exp(-t / 0.025)) / SR) * np.exp(-t / 0.12)
snare = fft_filter(noise(0.26), 900, 7000) * env(int(0.26 * SR), 0.001, 0.03) * np.exp(-tt(0.26) / 0.3)
snare += 0.9 * np.sin(2 * np.pi * 190 * tt(0.26)) * np.exp(-tt(0.26) / 0.05)
hat = fft_filter(noise(0.05), 7000) * np.exp(-tt(0.05) / 0.012)
openhat = fft_filter(noise(0.2), 6500) * np.exp(-tt(0.2) / 0.07)
cowbell = (np.sign(np.sin(2 * np.pi * 562 * tt(0.12))) + np.sign(np.sin(2 * np.pi * 845 * tt(0.12)))) * np.exp(-tt(0.12) / 0.04)
cowbell = fft_filter(cowbell, 500, 4000)


def tom(f):
    t = tt(0.3)
    return np.sin(2 * np.pi * np.cumsum(f * (1 + 0.5 * np.exp(-t / 0.04))) / SR) * np.exp(-t / 0.13)


for bar in range(BARS):
    b = bar * 4
    for beat in range(4):
        add(drums, kick, b + beat, 0.55)
        add(drums, openhat, b + beat + 0.5, 0.05, 0.3)
        for i in range(4):
            add(drums, hat, b + beat + i / 4, 0.05 if i % 2 == 0 else 0.028, -0.3)
    for beat in (1, 3):
        add(drums, snare, b + beat, 0.27)
    for at in (0.75, 2.5, 3.25):
        add(drums, cowbell, b + at, 0.035, 0.5)
    if bar % 8 == 7:  # fill: tammer hen over stereobilledet
        for i, (f, pan) in enumerate(((220, -0.7), (180, -0.4), (150, -0.1), (125, 0.2), (105, 0.45), (90, 0.7))):
            add(drums, tom(f), b + 2.5 + i / 4, 0.3, pan)

# Akkorder, en pr. takt: 8 takter groove (Dm7 - G) og 8 takter løft (Bbmaj7 - C - Dm - A)
DM7, G, BB, C, DM, A = (38, [62, 65, 69, 72]), (43, [62, 67, 71, 74]), (34, [62, 65, 69, 70]), (36, [64, 67, 72, 74]), (38, [62, 65, 69, 74]), (33, [61, 64, 69, 73])
CHORDS = [DM7, DM7, G, G] * 2 + [BB, C, DM, DM, BB, C, A, A]

for bar, (root, notes) in enumerate(CHORDS):
    b = bar * 4
    # Løbende oktavbas i sekstendedele
    for i, octave in enumerate([0, 0, 12, 0, 0, 12, 0, 12] * 2):
        s = saw(hz(root + octave), BEAT / 4 * 0.8, 2500)
        add(bass, s * np.exp(-tt(BEAT / 4 * 0.8) / 0.09) * env(len(s), 0.003, 0.02), b + i / 4, 0.17)
    # Brede, forstemte pads
    for note in notes[:3]:
        for detune, pan in ((-0.11, -0.8), (0.11, 0.8)):
            s = saw(hz(note + detune), 4 * BEAT + 0.3, 4000, 1.25)
            add(pad, s * env(len(s), 0.08, 0.35), b, 0.035, pan)
    # Synth-messing: korte synkoperede stød
    for at, length in ((0, 0.45), (1.5, 0.25), (2.75, 0.6)) if bar % 2 == 0 else ((0.5, 0.25), (1.5, 0.7)):
        for note in notes:
            s = saw(hz(note), length * BEAT, 6000, 0.9) + saw(hz(note + 0.12), length * BEAT, 6000, 0.9)
            add(brass, s * env(len(s), 0.02, 0.06) * (0.55 + 0.45 * np.exp(-tt(length * BEAT) / 0.12)), b + at, 0.022, (note % 3 - 1) * 0.3)

# Melodien: et lille quizshow-motiv på glasagtig FM-synth, svar i anden halvdel (slag i takten, tone, længde)
MOTIF = {
    0: [(0, 74, .5), (.75, 77, .25), (1, 81, .75), (2, 79, .5), (2.75, 77, .25), (3, 74, .75)],
    1: [(0, 72, .5), (.75, 74, 1.25)],
    2: [(0, 74, .5), (.75, 79, .25), (1, 83, .75), (2, 81, .5), (2.75, 79, .25), (3, 74, .75)],
    3: [(0, 77, .5), (.75, 79, 1.0), (2.5, 81, .5), (3, 84, .75)],
    8: [(0, 86, 1.5), (1.5, 84, .5), (2, 81, 1.5)],
    9: [(0, 84, 1.5), (1.5, 79, .5), (2, 76, 1.5)],
    10: [(0, 81, .5), (.5, 84, .5), (1, 86, 2.5)],
    12: [(0, 86, 1.5), (1.5, 89, .5), (2, 86, 1.5)],
    13: [(0, 88, 1.5), (1.5, 84, .5), (2, 79, 1.5)],
    14: [(0, 85, .75), (.75, 81, .75), (1.5, 85, .5), (2, 88, 1.5)],
}
for bar, line in MOTIF.items():
    for at, note, length in line:
        t = tt(length * BEAT + 0.15)
        f = hz(note)
        s = np.sin(2 * np.pi * f * t + 2.2 * np.exp(-t / 0.18) * np.sin(2 * np.pi * f * 2 * t))
        s *= np.exp(-t / 0.55) * env(len(s), 0.004, 0.12)
        for echo, (gain, pan) in enumerate(((0.11, 0), (0.045, -0.7), (0.022, 0.7))):
            add(lead, s, bar * 4 + at + echo * 0.75, gain, pan)


def reverb(bus, seconds, decay):
    """Rumklang som cirkulær foldning, så halen også looper."""
    out = []
    for ch in bus:
        ir = noise(seconds) * np.exp(-tt(seconds) / decay)
        ir = fft_filter(ir, 300, 7000)
        ir /= np.sqrt((ir**2).sum())
        out.append(np.fft.irfft(np.fft.rfft(ch) * np.fft.rfft(ir, N), N))
    return np.array(out)


# Sidechain: bas og pads dukker sig for stortrommen
phase = (np.arange(N) / SR / BEAT) % 1
duck = 1 - 0.55 * np.exp(-phase * 6)
out = drums + bass * duck + pad * duck + brass + lead + 0.16 * reverb(brass + lead + pad, 1.8, 0.45) + 0.05 * reverb(drums * 0.6, 0.35, 0.3)
out = np.array([fft_filter(ch, 35, 14000) for ch in out])

# Ens lydniveau som før (ca. -18 dB) og bløde toppe
out *= 0.125 / np.sqrt((out**2).mean())
out = 0.7 * np.tanh(out / 0.7)

# Afkodere lægger lidt stilhed forrest i en mp3. Derfor gemmes loopet med et halvt sekund ekstra i hver ende,
# og afspilleren looper præcis én periode midt i filen.
pad_n = SR // 2
full = np.concatenate([out[:, -pad_n:], out, out[:, :pad_n]], axis=1)
pcm = (full.T * 32767).astype('<i2').tobytes()
subprocess.run(
    ['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '128k', 'public/audio/baggrund.mp3'],
    input=pcm,
    check=True,
)
print('loop', N / SR, 's')
