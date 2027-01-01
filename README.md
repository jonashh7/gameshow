# Nytårs Gameshow 2026

Webbaseret gameshow: kontrolpanel til hosten og en deltagerskærm til TV'et, synkroniseret i realtid.

- `/` – vælg TV eller kontrolpanel
- `/tv` – deltagerskærm uden login (16:9, skaleres til ethvert TV). Viser den aktive quiz og skifter selv
- `/vaert` – kontrolpanel til den aktive quiz (laptop, telefon og iPad). Skift, kopiér og lås quizzer nederst under "Skift quiz"
- `/screen/<quiz>` – en bestemt quiz på skærmen, også selvom den ikke er den aktive
- `/svar` – svarskilt på gæsternes telefoner (QR-kode ved spørgsmål med `phoneAnswer`); intet sendes

## Sådan hænger det sammen

- **Samme computer:** host og skærm snakker direkte sammen i browseren (BroadcastChannel). Virker også uden internet.
- **Supabase:** gemmer alt og synker til andre enheder (telefon/iPad). Point gemmes som hændelser, så alt kan fortrydes, og et afbrudt show kan genoptages.
- Uden Supabase-nøgler kører appen i lokal tilstand (kun samme browser).

## Opsætning (én gang)

1. Supabase → SQL Editor → kør `supabase/migrations/0001_core.sql`.
2. Supabase → Authentication → Users → Add user (din e-mail + adgangskode, "Auto Confirm User").
3. GitHub → Settings → Pages → Source: "GitHub Actions". Siden udgives af `.github/workflows/pages.yml`, hver gang `main` ændres, og ligger på `https://jonashh7.github.io/gameshow/`.
   (Netlify virker også via `netlify.toml`, men gratisplanen rækker kun til ca. 20 udgivelser om måneden. Skriv `[skip netlify]` i commit-beskeden for at spare dem.)
4. Åbn `/host/nytaar-2026`, log ind og tryk "Opret show".

`.env` indeholder kun offentlige værdier (URL og publishable key). Secret/service-nøglen må aldrig ligge i repoet.

## Udvikling

```bash
npm install
npm run dev     # http://localhost:5173
npm test
npm run build
```

## Struktur

```
src/core/        typer, reducer, point-logik, synk (lokal + Supabase), store
src/features/    host/ (kontrolpanel), screen/ (deltagerskærm), home/
supabase/        SQL-migrationer
```
