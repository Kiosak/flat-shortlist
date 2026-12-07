import 'server-only';

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing required env variable: ${name}`);
  return value;
}

function optional(name: string): string | undefined {
  return process.env[name]?.trim() || undefined;
}

/** Server-side env. Read once, validated on first import. */
export const env = {
  databaseUrl: required('DATABASE_URL'),
  googleMapsApiKey: required('NEXT_PUBLIC_GOOGLE_MAPS_API_KEY'),
  googleMapsMapId: optional('NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID'),
  blobReadWriteToken: optional('BLOB_READ_WRITE_TOKEN'),
  geminiApiKey: optional('GEMINI_API_KEY'),
  geminiModel: optional('GEMINI_MODEL') ?? 'gemini-3.5-flash-lite',
  jinaApiKey: optional('JINA_API_KEY'),
  adminSecret: optional('ADMIN_SECRET'),
  isProduction: process.env.NODE_ENV === 'production',
} as const;
