# Deployment Guide

## Vercel (Recommended)

1. Push the repository to GitHub and import it in Vercel.
2. Create or link a **PostgreSQL** database (e.g. Neon) and copy the pooled connection string to `DATABASE_URL`.
3. Create a **Vercel Blob** store in the project's **Storage** tab — Vercel automatically injects `BLOB_READ_WRITE_TOKEN`.
4. Add the remaining environment variables in **Settings → Environment Variables**:
   - `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`
   - `GEMINI_API_KEY` (recommended for universal AI parsing)
   - `JINA_API_KEY` (optional; improves Jina Reader rate limits on shared Vercel IPs)
   - `ADMIN_SECRET` (recommended in production)
   - `NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID` (optional)
   - `NEXT_PUBLIC_MAP_CENTER` / `NEXT_PUBLIC_MAP_ZOOM` (optional)
5. Apply the database schema to your production database:

   ```bash
   # If using Prisma migrations:
   npx prisma migrate deploy

   # Or for a quick initial push without migrations:
   npx prisma db push
   ```

6. Deploy — `npm run build` runs `prisma generate && next build`.

## Other Node.js Hosts (Railway, Render, Fly.io, Docker)

- Build command: `npm run build`
- Start command: `npm start` (reads `PORT` from the environment automatically)
- Make sure `BLOB_READ_WRITE_TOKEN` is set if the container filesystem is ephemeral.
