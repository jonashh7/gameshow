# Nytårs Gameshow 2026

Webbaseret gameshow: kontrolpanel til hosten og en deltagerskærm til TV'et, synkroniseret i realtid.

- `/host/nytaar-2026` – kontrolpanel (virker på laptop, telefon og iPad)
- `/screen/nytaar-2026` – deltagerskærm (16:9, skaleres til ethvert TV)

## Sådan hænger det sammen

- **Samme computer:** host og skærm snakker direkte sammen i browseren (BroadcastChannel). Virker også uden internet.
- **Supabase:** gemmer alt og synker til andre enheder (telefon/iPad). Point gemmes som hændelser, så alt kan fortrydes, og et afbrudt show kan genoptages.
- Uden Supabase-nøgler kører appen i lokal tilstand (kun samme browser).

## Opsætning (én gang)

1. Supabase → SQL Editor → kør `supabase/migrations/0001_core.sql`.
2. Supabase → Authentication → Users → Add user (din e-mail + adgangskode, "Auto Confirm User").
3. Netlify → Add new site → Import from GitHub → vælg dette repo. Build-indstillingerne læses fra `netlify.toml`.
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
