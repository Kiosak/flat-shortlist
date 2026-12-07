# Flat Shortlist

A personal apartment shortlist & map tracker for comparing rental listings (OLX, Otodom, etc.) in one place without the clutter of listing portals.

Add apartments via quick notes or a structured form, scrape listing details and photos, track viewing statuses and owner contact notes, and visualize everything on Google Maps.

## Features

- **Interactive Map View** — Google Maps with custom markers, search box, and detail sheet.
- **Quick Note & Structured Input** — Paste a raw note with a listing URL or fill in structured fields.
- **Listing Scraper** — Extracts title, description, photos, coordinates, area, rooms, floor, admin fee, and deposit with configurable fallback providers.
- **Image Caching** — Stores scraped photos in Vercel Blob (`BLOB_READ_WRITE_TOKEN`) or falls back to local `public/uploads` in development.
- **Viewing & Contact Tracking** — Track apartment status, questions for the owner, and personal notes.
- **City-Agnostic** — Configure map center and zoom for any city via environment variables.
- **Localization & Theme** — English / Polish UI (`next-intl`) with light/dark mode.

## Tech Stack

- **Framework:** Next.js 16 (App Router, Turbopack) + React 19 + TypeScript
- **Database:** PostgreSQL + Prisma 7 (`@prisma/adapter-pg`)
- **Maps:** `@vis.gl/react-google-maps`
- **Storage:** `@vercel/blob` (optional, falls back to local disk)
- **UI:** Tailwind CSS 4 + shadcn/ui + Base UI + Lucide icons

## Quick Start

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment**

   ```bash
   cp .env.example .env
   ```

   Fill in `DATABASE_URL` and `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` (see [docs/configuration.md](docs/configuration.md)).

3. **Initialize the database**

   ```bash
   npm run db:push
   # or, if using migrations:
   npm run db:migrate
   ```

4. **Start the dev server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command              | Description                                               |
| -------------------- | --------------------------------------------------------- |
| `npm run dev`        | Start development server on port `3000`                   |
| `npm run build`      | Generate Prisma client and build for production           |
| `npm start`          | Start production server (uses `PORT` env, default `3000`) |
| `npm run typecheck`  | Run TypeScript type check (`tsc --noEmit`)                |
| `npm run lint`       | Run ESLint                                                |
| `npm test`           | Run unit tests                                            |
| `npm run db:push`    | Push Prisma schema directly to the database               |
| `npm run db:migrate` | Apply pending Prisma migrations (`migrate deploy`)        |
| `npm run db:studio`  | Open Prisma Studio                                        |

## Documentation

- [Configuration & Environment Variables](docs/configuration.md)
- [Architecture & Scraper](docs/architecture.md)
- [Deployment Guide](docs/deployment.md)
