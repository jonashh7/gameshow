"""Lyden til breaking news: skærmstøj, nyhedsjingle, tæppe under oplæseren og et slutslag. Alt er lavet her, intet er lånt fra en rigtig kanal.
Uden stemme:  python3 scripts/make-news.py
Med stemme:   python3 scripts/make-news.py stemme.mp3
Længden følger stemmen. Teksten står i src/core/news.json, og scriptet skriver tiderne til skærmen samme sted.
Nyhedsværtens mund følger stemmen: bogstaverne i teksten lægges på lyden, og mundstillingerne skrives i src/core/newsMouth.json. Kræver numpy og ffmpeg."""
import json
import re
import subprocess
import sys

import numpy as np

SR = 44100
BEAT = 0.5  # 120 slag i minuttet
STATIC = 0.5  # støjen, før jinglen slår ind. Samme tal som STING i BreakingNews.tsx
VOICE = STATIC + 6 * BEAT  # her begynder oplæseren
SONGS = 3  # sætningen om introsangene. Når den er sagt, brager de gennem skalaen
HOLD = 1.1  # ekstra pause i stemmen, så braget kan høres
CUES = 'src/core/news.json'
MOUTH = 'src/core/newsMouth.json'
OUT = 'public/audio/breaking.mp3'
rng = np.random.default_rng(2026)


def tt(s):
    return np.arange(int(s * SR)) / SR


def noise(s, low, high):
    n = int(s * SR)
    f = np.fft.rfftfreq(n, 1 / SR)
    x = np.fft.irfft(np.fft.rfft(rng.standard_normal(n)) / (1 + (low / np.maximum(f, 1)) ** 4) / (1 + (f / high) ** 4), n)
    return x / np.abs(x).max()


def synth(note, s, decay, bright=5000):
    f, t = 440 * 2 ** ((note - 69) / 12), tt(s)
    chans = [sum(np.sin(2 * np.pi * f * d * k * t + note * k) / k for d in (1 - c * 0.004, 1.002) for k in range(1, 24) if f * k < bright) for c in (1, 0.5)]
    return np.array(chans) * np.exp(-t / decay) * np.minimum(1, t / 0.004)


def drum():
    t = tt(0.9)
    return np.sin(2 * np.pi * np.cumsum(70 + 90 * np.exp(-t / 0.04)) / SR) * np.exp(-t / 0.28) + 0.3 * noise(0.9, 80, 3000) * np.exp(-t / 0.05)


def ffmpeg(args, data=None):
    return subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *args], input=data, capture_output=True, check=True)


def pcm(x):
    return np.atleast_2d(x).T.astype('<f4').tobytes()


def loudness(x):
    log = ffmpeg(['-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], pcm(x)).stderr.decode()
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', log)[-1])


def load_voice(path):
    """Stemmen i mono uden stilhed i enderne, og pauserne i den: (begynder, slutter)."""
    raw = ffmpeg(['-i', path, '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-']).stdout
    x = np.frombuffer(raw, '<f4').astype(float)
    hop = SR // 100
    level = np.sqrt((x[: len(x) // hop * hop].reshape(-1, hop) ** 2).mean(1))
    loud = np.flatnonzero(level > 0.04 * np.percentile(level, 95))
    first, last = loud[0], loud[-1] + 1
    # Pauserne måles på stemmens dybe klang, så et suk eller et åndedrag hører til pausen
    f = np.fft.rfftfreq(len(x), 1 / SR)
    deep = np.fft.irfft(np.fft.rfft(x) * ((f > 120) & (f < 1000)), len(x))
    level = np.sqrt((deep[: len(x) // hop * hop].reshape(-1, hop) ** 2).mean(1))
    loud = np.flatnonzero(level > 0.04 * np.percentile(level, 95))
    gaps = [((a + 1 - first) / 100, (b - first) / 100) for a, b in zip(loud, loud[1:]) if b - a > 12]
    x = x[max(0, first * hop - SR // 50) : last * hop + SR // 10]
    return x * 10 ** ((-16 - loudness(np.array([x, x]))) / 20), gaps


def line_starts(texts, seconds, gaps):
    """Hver sætning begynder efter den pause, der ligger tættest på det forventede sted. Pauserne bruges i rækkefølge, og lange foretrækkes."""
    lengths = np.cumsum([0] + [len(t) + 6 for t in texts])
    guess = lengths[:-1] / lengths[-1] * seconds
    n, m = len(texts) - 1, len(gaps)
    if m < n:
        return list(guess)
    cost = np.full((n + 1, m + 1), np.inf)
    cost[0] = 0
    for i in range(1, n + 1):
        for j in range(i, m + 1):
            a, b = gaps[j - 1]
            cost[i, j] = min(cost[i, j - 1], cost[i - 1, j - 1] + abs(b - guess[i]) - 1.5 * min(b - a, 1))
    starts, j = [], m
    for i in range(n, 0, -1):
        while cost[i, j] == cost[i, j - 1]:
            j -= 1
        starts.append(gaps[j - 1][1])
        j -= 1
    return [0.0, *reversed(starts)]


# Mundstillinger: M lukket (m, b, p), F tænder på læben (f, v), S smal (s), L let åben, A åben, E bred, O rund. '-' er hvile.
SHAPES = {**dict.fromkeys('mbp', 'M'), **dict.fromkeys('fvw', 'F'), **dict.fromkeys('szc', 'S'), **dict.fromkeys('aæ', 'A'), **dict.fromkeys('eiyé', 'E'), **dict.fromkeys('oåuø', 'O')}


def shapes_of(text):
    out = []
    for c in text.lower():
        if c.isalpha():
            shape = SHAPES.get(c, 'L')
            if not out or out[-1] != shape:
                out.append(shape)
    return ['-', *out, '-']


def features(x):
    """Pr. 10 ms: styrke, hvæsen, lys (e, i) mod mørk (o, u) klang og hvor åben vokalen er. Alt cirka 0-1."""
    hop, win = SR // 100, SR // 40
    pad = np.pad(x, (win // 2, win))
    frames = np.array([pad[i * hop : i * hop + win] for i in range(len(x) // hop)]) * np.hanning(win)
    power = np.abs(np.fft.rfft(frames, 2048)) ** 2
    f = np.fft.rfftfreq(2048, 1 / SR)

    def band(a, b):
        return 10 * np.log10(power[:, (f >= a) & (f < b)].sum(1) + 1e-9)

    def scale(v, a, b):
        return np.clip((v - a) / (b - a), 0, 1)

    total = band(100, 8000)
    top = np.percentile(total, 95)
    loud = scale(total, top - 35, top)
    upper = band(900, 4000)
    return loud, scale(band(4500, 9000) - band(150, 3000), -14, 4), scale(band(1700, 3200) - band(300, 1200), -28, -6), scale(upper, np.percentile(upper, 95) - 28, np.percentile(upper, 95))


def mouth_track(x, texts, starts, spoken):
    """Finder den billigste vej gennem hver sætnings mundstillinger, så lukkede læber, s-lyde og vokaler rammer lyden."""
    loud, hiss, bright, clear = features(x)
    vowel = 0.9 * (1 - loud) + 0.7 * (1 - clear) + 0.8 * hiss
    cost = {
        '-': 1.6 * loud,
        'M': 1.5 * clear + 0.9 * hiss,
        'F': 0.35 + 0.8 * clear + 0.3 * loud,
        'S': 1.3 * (1 - hiss) + 0.2,
        'L': 0.45 + 0.4 * hiss + 0.15 * clear,
        'A': vowel + 0.9 * np.abs(bright - 0.45),
        'E': vowel + 0.8 * (1 - bright),
        'O': vowel + 0.8 * bright,
    }
    track = []
    for k, text in enumerate(texts):
        a = int(starts[k] * 100)
        b = min(len(loud), int((starts[k + 1] if k + 1 < len(texts) else spoken) * 100))
        shapes = shapes_of(text)
        # Hver stilling varer mindst 3 rammer. L-lyde er tit stumme og må springes over.
        states = [(i, j) for i in range(len(shapes)) for j in range(3)]
        n = b - a
        best = np.full((n, len(states)), np.inf)
        back = np.zeros((n, len(states)), int)
        best[0, 0] = 0
        best[0, 3] = 0
        for t in range(1, n):
            for q, (i, j) in enumerate(states):
                options = [q - 1] if j else ([q - 1] if i else [])
                if j == 2:
                    options.append(q)
                if not j and i > 1 and shapes[i - 1] == 'L':
                    options.append(q - 4)
                if not options:
                    continue
                prev = min(options, key=lambda o: best[t - 1, o])
                best[t, q] = best[t - 1, prev] + cost[shapes[i]][a + t]
                back[t, q] = prev
        q = len(states) - 1 if best[-1, -1] < best[-1, -4] else len(states) - 4
        path = []
        for t in range(n - 1, -1, -1):
            path.append(states[q][0])
            q = back[t, q]
        path.reverse()
        at = 0
        for t in range(1, n + 1):
            if t == n or path[t] != path[at]:
                size = float(loud[a + at : a + t].max())
                track.append([round((a + at) / 100, 2), shapes[path[at]], round(size, 2)])
                at = t
    return track


with open(CUES, encoding='utf-8') as f:
    news = json.load(f)
texts = [line['text'] for line in news['lines']]
voice = None
if len(sys.argv) > 1:
    voice, gaps = load_voice(sys.argv[1])
    spoken = len(voice) / SR
    starts = line_starts(texts, spoken, gaps)
    burst = max([a for a, b in gaps if b <= starts[SONGS + 1] + 0.01], default=starts[SONGS + 1]) + 0.12
    cut = int((starts[SONGS + 1] - 0.06) * SR)
    voice = np.concatenate([voice[:cut], np.zeros(int(HOLD * SR)), voice[cut:]])
    starts = [s + HOLD * (i > SONGS) for i, s in enumerate(starts)]
    spoken += HOLD
else:
    # Roligt læsetempo, så hosten selv kan læse op
    pace = [len(t) / 14 + 0.6 for t in texts]
    spoken = sum(pace)
    starts = list(np.cumsum([0, *pace[:-1]]))
    burst = starts[SONGS] + 1.2

finish = STATIC + np.ceil((VOICE + spoken + 0.35 - STATIC) / BEAT) * BEAT  # slutslaget lander på et slag
total = finish + 2.2
mix = np.zeros((2, int(total * SR)))


def put(sound, at, gain):
    i = int(at * SR)
    s = np.atleast_2d(sound)[:, : mix.shape[1] - i]
    mix[:, i : i + s.shape[1]] += s * gain


# Sendingen brydes: støj, der hakker
t = tt(STATIC)
put(noise(STATIC, 900, 9000) * (0.45 + 0.55 * (np.sin(2 * np.pi * 17 * t) > -0.3)), 0, 0.3)
put(np.sin(2 * np.pi * 1000 * tt(0.16)), 0.14, 0.12)

# Jinglen: korte, alvorlige stød i d-mol
BOOM = drum()
melody = [(0, 62), (0.75, 62), (1, 65), (1.5, 62), (2, 69), (2.75, 69), (3, 70), (3.5, 69), (4, 74)]
for at, note in melody:
    s = 1.8 if at == 4 else 0.45
    for n, g in ((note, 0.1), (note + 12, 0.05), (note - 12, 0.08)):
        put(synth(n, s, s / 3), STATIC + at * BEAT, g)
for at in (0, 2, 4):
    put(BOOM, STATIC + at * BEAT, 0.5)
for n in (38, 45, 50, 57):
    put(synth(n, 2.4, 0.9), STATIC + 4 * BEAT, 0.07)

# Tæppet: telegraf-agtige tik og en dyb puls
bed = STATIC + 4 * BEAT
steps = int(round((finish - bed) / (BEAT / 4)))
rhythm = (1, 0, 0.6, 0.6, 1, 0, 0.6, 0, 1, 0.6, 0, 0.6, 1, 0, 0.6, 0.6)
for i in range(steps):
    at = bed + i * BEAT / 4
    if rhythm[i % 16]:
        put(np.sin(2 * np.pi * 1568 * tt(0.045)) * np.exp(-tt(0.045) / 0.012), at, 0.06 * rhythm[i % 16])
    if i % 2 == 0:
        root = (38, 38, 34, 36)[i // 32 % 4]
        put(synth(root + (12 if i % 8 == 6 else 0), 0.24, 0.1, 1400), at, 0.07)

# Introsangene sprænger skalaen: et sus op, et brag og splinter
crash = VOICE + burst
k = tt(0.9) / 0.9
put(k**2.5 * noise(0.9, 700, 6000), crash - 0.9, 0.2)
put(BOOM, crash, 0.9)
put(noise(0.8, 200, 9000) * np.exp(-tt(0.8) / 0.14), crash, 0.5)
for i in range(9):
    put(np.sin(2 * np.pi * (2300 + 370 * (i * 5 % 9)) * tt(0.25)) * np.exp(-tt(0.25) / 0.05), crash + 0.05 + 0.06 * i, 0.07)

# Slutslaget
for n in (38, 50, 57, 62, 65, 69):
    put(synth(n, 2.2, 0.6), finish, 0.08)
put(BOOM, finish, 0.6)

n = mix.shape[1]
ir = np.array([noise(1.2, 300, 7000) * np.exp(-tt(1.2) / 0.25) for _ in range(2)])
ir /= np.sqrt((ir**2).sum(1, keepdims=True))
mix += 0.15 * np.fft.irfft(np.fft.rfft(mix, 2 * n) * np.fft.rfft(ir, 2 * n))[:, :n]
if voice is not None:
    # Musikken dæmpes under stemmen
    k = np.arange(n) / SR
    crashing = np.clip((k - crash + 0.03) / 0.03, 0, 1) * np.clip((VOICE + starts[SONGS + 1] - 0.05 - k) / 0.3, 0, 1)
    mix *= 1 - 0.45 * (1 - crashing) * np.clip((k - VOICE + 0.3) / 0.3, 0, 1) * np.clip((VOICE + spoken + 0.3 - k) / 0.3, 0, 1)
    mix *= 10 ** ((-16 - loudness(mix)) / 20)
    put(np.array([voice, voice]), VOICE, 1.25)
mix *= np.clip((total - np.arange(n) / SR) / 0.8, 0, 1)
for _ in range(3):  # samme lydstyrke som de andre introer, med bløde toppe
    mix *= 10 ** ((-14 - loudness(mix)) / 20)
    mix = 0.85 * np.tanh(mix / 0.85)
ffmpeg(['-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '160k', OUT], pcm(mix))

news['voice'] = voice is not None
news['seconds'] = round(float(total), 2)
news['burst'] = round(float(VOICE + burst), 2)
rows = [json.dumps({'text': text, 'at': round(float(VOICE + s), 2)}, ensure_ascii=False) for text, s in zip(texts, starts)]
with open(CUES, 'w', encoding='utf-8') as f:
    f.write('{\n  "voice": %s,\n  "seconds": %s,\n  "burst": %s,\n  "lines": [\n    %s\n  ]\n}\n' % (json.dumps(news['voice']), news['seconds'], news['burst'], ',\n    '.join(rows)))
print(open(CUES, encoding='utf-8').read(), round(loudness(mix), 1), 'LUFS')

track = mouth_track(voice, texts, starts, spoken) if voice is not None else []
with open(MOUTH, 'w', encoding='utf-8') as f:
    f.write('[\n  ' + ',\n  '.join(json.dumps([round(float(VOICE + t), 2), shape, size]) for t, shape, size in track) + '\n]\n' if track else '[]\n')
