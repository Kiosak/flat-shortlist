# Configuration & Environment Variables

Copy `.env.example` to `.env` for local development.

## Required

| Variable                          | Description                                                                                                                      |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                    | PostgreSQL connection string (e.g. local Postgres or Neon pooled URL). For `pg` SSL compatibility, prefer `sslmode=verify-full`. |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Google Maps JavaScript API key (with Maps JS API & Places API enabled).                                                          |

## Optional

| Variable                         | Default                 | Description                                                                                                         |
| -------------------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` | —                       | Google Maps Map ID (required for Advanced Markers).                                                                 |
| `NEXT_PUBLIC_MAP_CENTER`         | `0,0`                   | Default map center as `"lat,lng"`. Example for Warsaw: `"52.2297,21.0122"`.                                         |
| `NEXT_PUBLIC_MAP_ZOOM`           | `12`                    | Default map zoom level.                                                                                             |
| `GEMINI_API_KEY`                 | —                       | Google AI Studio API key for universal AI listing parsing (`r.jina.ai` + Gemini).                                   |
| `GEMINI_MODEL`                   | `gemini-3.5-flash-lite` | Gemini model ID used for listing extraction.                                                                        |
| `JINA_API_KEY`                   | —                       | Jina Reader API key (improves rate limits on shared/serverless IPs).                                                |
| `ADMIN_SECRET`                   | —                       | Admin password for mutations. Leave empty for local dev without login; set a strong secret in production.           |
| `BLOB_READ_WRITE_TOKEN`          | —                       | Vercel Blob read/write token. When set, scraped images are stored in Vercel Blob instead of local `public/uploads`. |
| `ALLOWED_DEV_ORIGINS`            | —                       | Comma-separated allowed origins for Next.js dev server.                                                             |
| `PORT`                           | `3000`                  | Port used by `npm start` in production.                                                                             |
