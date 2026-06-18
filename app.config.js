const path = require('path');

require('dotenv').config({ path: path.resolve(__dirname, '.env') });

const appJson = require('./app.json');

const supabaseUrl = process.env.SUPABASE_URL?.trim();
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY?.trim();
const footballDataApiKey = process.env.FOOTBALL_DATA_API_KEY?.trim();

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    'Missing SUPABASE_URL and/or SUPABASE_ANON_KEY in .env. Supabase will not work until these are set.',
  );
}

/** @type {import('expo/config').ExpoConfig} */
module.exports = {
  expo: {
    ...appJson.expo,
    extra: {
      ...appJson.expo.extra,
      supabaseUrl,
      supabaseAnonKey,
      footballDataApiKey,
    },
  },
};
