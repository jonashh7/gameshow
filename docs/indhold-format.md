# Indholdsformat (JSON-import)

Kontrolpanel → **Redigér indhold** → **Importér JSON** erstatter alt indhold med filens.
**Eksportér JSON** giver en fil i samme format, så det nemmeste er at eksportere, rette og importere igen.

```json
{
  "rounds": [
    {
      "id": "r1",
      "sort": 0,
      "kind": "sequence",
      "title": "Var det 2026?",
      "subtitle": "Hold JA eller NEJ op!",
      "enabled": true,
      "defaultPoints": 1,
      "powerupsAllowed": true,
      "config": {}
    }
  ],
  "questions": [
    {
      "id": "q1",
      "roundId": "r1",
      "sort": 0,
      "category": "",
      "prompt": "Danmark vandt Eurovision",
      "media": { "kind": "image", "url": "https://…/billede.jpg" },
      "clues": [],
      "zoom": null,
      "answer": "NEJ",
      "notes": "Det var i 2013",
      "points": null
    }
  ]
}
```

- `kind` for runder: `sequence` (spørgsmål med trin), `timer` (fysisk runde, `config.timerSeconds`), `board` (kategoriplade med op til 8 felter).
- `config.matches`: `true` laver runden til Body Slam-udgavens: hvert spørgsmål hedder en kamp, det sidste er hovedkampen, og skærmen viser, hvem der har mesterbæltet. Spørgsmål med `clues` læser hosten selv op, og de giver 3, 2 eller 1 point efter første, anden eller tredje ledetråd. Andre spørgsmål giver point som normalt.
- Står der `body-slam` i quizzens adresse (`id`), får hele skærmen wrestling-grafik, mens titlen er den samme: BODYSLAM EDITION til sidst i introen, mesterbæltet hos førerholdet gennem hele quizzen, stillingen i ringen, duellen i Hvad tænker jeg på? med wrestlere, maske på nyhedsværten og body slam ved ny føring. Lydene laves af `scripts/make-wrestling-sounds.py`.
- `config.introVideo`: `"finale"` spiller musikvideoen i `public/finale/` som rundeintro. `"mixtape"`, `"var-det"`, `"fri-kategori"`, `"kort-sagt"` og `"aftraekker"` er de tegnede introer med musik (`mixtape` også med sang). Jinglerne til de fire sidste ligger i `public/audio/runder/` og kan skiftes ud; ret så længden i `src/core/music.ts` og tiderne i sangens egen fil i `src/features/screen/roundIntros/` (`varDet.ts`, `friKategori.ts`, `kortSagt.ts` og `aftraekker.ts`, som hører til Hvad tænker jeg på?).
- `config.breakingNews`: `true` lader breaking news afbryde rundens intro. Virker sammen med de fire jingle-introer. Tekst og tider står i `src/core/news.json`; lyden laves med `python3 scripts/make-news.py stemme.mp3`.
- `config.maxPoints` (2-4): hosten giver fra 1 til så mange point efter, hvor godt svaret er. Gælder ikke spørgsmål med egne `points` eller `snippets`.
- `config.penalty`: hvad et forkert svar koster. Et tal (`1`) eller `"less1"` for spørgsmålets point minus 1, dog mindst 1. Gælder ikke opgaver og spørgsmål med `phoneAnswer`.
- `config.readAloud`: `true` skjuler spørgsmålsteksten på skærmen, indtil svaret afsløres, fordi værten læser op. Skærmen viser pointene og vejen mod det sidste spørgsmål. Overgangen til hvert spørgsmål bliver vildere og vildere (`FinaleQuestion.tsx`).
- `config.tiebreak`: `true` gør runden til omkampen. Den er ikke på spillepladen. Hosten trykker selv rundens første spørgsmål frem med knappen Omkamp.
- `config.guessHint`: et hint, som holdene gætter rundens emne ud fra, før introen afslører det. Holdene kan skrive gættet på telefonen, medmindre `config.phoneQr` er `false`. Udelad det for at springe gættelynen over.
- `media.kind`: `image`, `video`, `audio` eller `youtube`. Lyd, video og YouTube kan have `start`/`end` i sekunder.
- `media.snippets` (musikquiz): op til 4 bidder, der spilles i loop fra `start`, f.eks. `[{ "seconds": 1, "points": 3 }, { "seconds": null, "points": 2 }]`. `null` = hele sangen. Bidens point gælder i stedet for spørgsmålets.
  `"audioOnly": true` skjuler billedet af en video, indtil svaret afsløres (musikquiz).
- `media.credit`: tekst med småt på et billede, f.eks. fotograf og licens.
- På kategoripladen står spørgsmålet aldrig på skærmen, kun `category` og bagefter svaret. Et billede uden `zoom` vises først sammen med svaret.
- `category`: feltets navn på kategoripladen. Bruges kun i `board`-runder, hvor hvert spørgsmål er ét felt. Hold det kort.
- `clues`: ledetråde, der afsløres én ad gangen, før svaret.
- `zoom`: `{ "start": 6, "x": 50, "y": 40 }` gør et billede til "zoom ud" (x/y er fokuspunkt i %).
- `points`: `null` = rundens `defaultPoints`.
- `phoneAnswer`: `true` viser en QR-kode ved spørgsmålet, så holdene kan svare på telefonen (`/svar`) og holde den op: JA/NEJ-knapper, hvis `answer` begynder med ja eller nej, ellers et skrivefelt. Svaret sendes ikke. Er `answer` et tal med højst ét ord efter (`5 dage`, `74 millioner`, `74.123.456`), vinder det nærmeste hold, og et forkert svar koster ikke noget. `config.phoneQr: false` på runden slår QR-koden fra. Gælder kun spørgsmål uden `media` eller med `media.audioOnly`.
- `id`'er skal bare være unikke i filen og bruges til at koble spørgsmål til runder (`roundId`). De udskiftes automatisk ved import, så korte navne som `r1`, `q1` er fine.
- Felter, der udelades, får standardværdier (`subtitle`, `enabled`, `clues`, `notes` osv.).
- `notes` kan deles op i afsnit: en linje med `# Overskrift` og punkter under den (`- tekst`). Panelet viser så ét afsnit ad gangen som faner, og det sidste åbner, når svaret er vist. Noterne sendes aldrig til skærmen.
