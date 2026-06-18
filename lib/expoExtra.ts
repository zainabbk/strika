import Constants from 'expo-constants';

export type AppExtra = {
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  footballDataApiKey?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readString(extra: Record<string, unknown>, key: keyof AppExtra): string | undefined {
  const value = extra[key];

  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function getAppExtra(): AppExtra {
  const candidates: unknown[] = [
    Constants.expoConfig?.extra,
    Constants.expoGoConfig?.extra,
    Constants.manifest2?.extra?.expoClient?.extra,
    Constants.manifest?.extra,
  ];

  const merged: AppExtra = {};

  for (const candidate of candidates) {
    if (!isRecord(candidate)) {
      continue;
    }

    const supabaseUrl = readString(candidate, 'supabaseUrl');
    const supabaseAnonKey = readString(candidate, 'supabaseAnonKey');
    const footballDataApiKey = readString(candidate, 'footballDataApiKey');

    if (supabaseUrl) {
      merged.supabaseUrl = supabaseUrl;
    }

    if (supabaseAnonKey) {
      merged.supabaseAnonKey = supabaseAnonKey;
    }

    if (footballDataApiKey) {
      merged.footballDataApiKey = footballDataApiKey;
    }
  }

  return merged;
}
