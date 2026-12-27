"""Laver public/audio/finale-loop.mp3: finalesangens instrumentale slutning (4 takter efter sidste sungne ord) som et sømløst loop.
Kør fra repoets rod: python3 scripts/make-finale-loop.py (kræver numpy og ffmpeg).
Tiderne hører sammen med src/features/screen/finaleLoop.ts."""
import base64
import re
import subprocess
import numpy as np

SR = 48000
# Klippepunkter i sangen, begge lige før stortrommen på 1-slaget
START, END = 33.923, 40.669
XF = 0.008
PAD = 0.5  # lidt ekstra af loopet i hver ende, så mp3-formatets kanter ikke høres

page = open('public/finale/index.html', encoding='utf8').read()
mp3 = base64.b64decode(re.search(r'data:audio/[^;]+;base64,([^"]+)', page)[1])
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-ar', str(SR), '-ac', '2', '-f', 'f32le', '-'], input=mp3, capture_output=True, check=True).stdout
song = np.frombuffer(raw, '<f4').reshape(-1, 2)
a, b, n, pad = (round(x * SR) for x in (START, END, XF, PAD))
loop = song[a:b].copy()
# Slutningen tones over i det, der ligger lige før starten.
fade = np.linspace(0, 1, n)[:, None]
loop[-n:] = loop[-n:] * (1 - fade) + song[a - n : a] * fade
out = np.concatenate([loop[-pad:], loop, loop[:pad]])
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '192k', 'public/audio/finale-loop.mp3'], input=out.astype('<f4').tobytes(), check=True)
print('loop', len(loop) / SR, 's')
