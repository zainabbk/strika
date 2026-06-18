# sync-scores Edge Function

Automatically syncs finished World Cup match scores from [football-data.org](https://www.football-data.org/) into the Supabase `matches` table. This mirrors the app's `updateFinishedMatchScores()` logic.

## What it does

1. Fetches finished matches from football-data.org (`status=FINISHED`)
2. Tries `/competitions/WC/matches` first, then falls back to `?season=2026`
3. Filters out matches with missing team names
4. Upserts scores, status, and kickoff data into `matches` on `api_match_id`
5. Returns JSON: `{ "updatedCount": 12, "message": "12 finished match(es) synced." }`

## Environment variables

Set these in the **Supabase Dashboard → Edge Functions → Secrets** (or via CLI):

| Variable | Description |
|----------|-------------|
| `FOOTBALL_DATA_API_KEY` | Your football-data.org API token |
| `SUPABASE_URL` | Auto-injected when deployed; set manually for local testing |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key (bypasses RLS for upserts) |

### Set secrets via CLI

```bash
npx supabase secrets set FOOTBALL_DATA_API_KEY=your_football_data_key
```

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided automatically in production. For local `supabase functions serve`, export them in your shell or use a `.env` file.

## Deploy

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase functions deploy sync-scores
```

## Test manually

```bash
curl -i --request POST \
  'https://YOUR_PROJECT_REF.supabase.co/functions/v1/sync-scores' \
  --header 'Authorization: Bearer YOUR_SERVICE_ROLE_KEY' \
  --header 'Content-Type: application/json' \
  --data '{}'
```

Expected success response:

```json
{
  "updatedCount": 5,
  "message": "5 finished match(es) synced."
}
```

## Hourly cron (Supabase Dashboard)

1. Open **Supabase Dashboard → Edge Functions → sync-scores**
2. Go to **Schedules** (or **Cron Jobs** depending on dashboard version)
3. Create a new schedule:
   - **Name:** `sync-scores-hourly`
   - **Cron expression:** `0 * * * *` (every hour at minute 0)
   - **HTTP method:** `POST`
   - **Authorization:** Service role key

## pg_cron alternative (SQL)

Enable the `pg_cron` and `pg_net` extensions in **Database → Extensions**, then run in the SQL Editor:

```sql
-- Schedule sync-scores to run every hour
SELECT cron.schedule(
  'sync-scores',
  '0 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://YOUR_PROJECT_REF.supabase.co/functions/v1/sync-scores',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer YOUR_SERVICE_ROLE_KEY'
    ),
    body := '{}'::jsonb
  ) AS request_id;
  $$
);
```

Replace `YOUR_PROJECT_REF` and `YOUR_SERVICE_ROLE_KEY` with your project values.

To remove the job later:

```sql
SELECT cron.unschedule('sync-scores');
```

## Notes

- football-data.org free tier has rate limits; hourly sync is usually safe.
- Prediction points are scored separately via the `score_predictions_for_match` trigger when match scores change in the database.
- The function uses the service role key server-side only — never expose it in the mobile app.
