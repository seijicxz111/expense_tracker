# Expense Tracker

Expo React Native + TypeScript expense tracker with offline-first SQLite storage, receipt scanning, AI parsing, Supabase sync, category budgets, history search, and monthly charts.

## Stack

- Expo Router, React Native Paper, NativeWind
- Expo SQLite + Drizzle ORM for local storage
- Supabase Auth/Postgres/Storage/Edge Functions for cloud sync
- Expo Camera + Google ML Kit text recognition for receipt OCR
- Gemini structured output for receipt parsing
- Zod validation, Zustand state, react-native-gifted-charts
- EAS Build config in `eas.json`

## Run

```bash
npm install
npm run start
```

For ML Kit OCR, use a development/EAS build. It will not run inside Expo Go because it requires a native module.

## Environment

Set these values in `app.json` under `expo.extra` or as public Expo env vars:

```bash
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
EXPO_PUBLIC_GEMINI_API_KEY=
```

If Supabase keys are empty, the app falls back to offline mode so expenses still save locally.

## Supabase

Run `supabase/schema.sql` in your Supabase SQL editor. Deploy the optional Gemini parser with:

```bash
supabase functions deploy parse-receipt
supabase secrets set GEMINI_API_KEY=your_key
```

The current app parses directly on-device via the Gemini client when `EXPO_PUBLIC_GEMINI_API_KEY` is present; the Edge Function is included as the production-ready place to move parser calls so mobile clients do not hold the Gemini secret.
