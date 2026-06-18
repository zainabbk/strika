# Strika — Project Rules

## Stack
- React Native + Expo (TypeScript)
- Supabase (auth, database, realtime)
- football-data.org (match data)
- Expo Router (file-based navigation)

## Rules
- Always use TypeScript, never plain JS
- Use Expo Router for all navigation (app/ directory structure)
- Use Supabase client from lib/supabase.ts for all DB calls
- Never hardcode credentials — always use environment variables via app.config.js
- Use StyleSheet.create() for all styles, no inline styles
- Keep components in components/, screens in app/, types in types/, helpers in lib/
- All Supabase calls go through service files in lib/services/
- Always handle loading and error states in UI

## Scoring Logic
- Correct winner only: 3 points
- Correct draw: 4 points
- Exact score: 5 points
- Wrong prediction: 0 points

## Database Tables
- profiles, groups, group_members, matches, predictions

## Design Vibe
- Dark theme, football-focused
- Primary color: #00C853 (green)
- Background: #0A0A0A
- Card background: #1A1A1A
- Clean, modern, minimal