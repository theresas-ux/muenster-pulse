# Münster Pulse

Demo dashboard: pedestrian footfall on Ludgeristraße, Münster (10 Nov 2025 – 19 Jan 2026) compared with online interest and media mentions.

- Real data: pedestrian counts (sensor CSV), Google Trends ("Münster", DE, daily, incl. related queries), weather (Open-Meteo).
- Simulated: News, Instagram, Facebook, X, TikTok, YouTube, Reddit, review portals.
- All data lives in `src/data/data.json`. No API calls at runtime.

## Develop
```
npm install
npm run dev
```

## Refresh data
```
node scripts/fetch-real.mjs "../04 Ludgeristr..csv"   # aggregates CSV, fetches weather + Google Trends into scripts/raw/
node scripts/build-data.mjs                           # adds events + simulated channels, writes src/data/data.json
```

## Deploy
Push to `main` of the GitHub repo `muenster-pulse`. In the repo settings set *Pages → Source* to **GitHub Actions**. The workflow in `.github/workflows/deploy.yml` builds and deploys to `https://<user>.github.io/muenster-pulse/`.
