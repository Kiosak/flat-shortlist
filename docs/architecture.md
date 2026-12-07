# Architecture

## Project Structure

```text
src/
├── app/                  # Next.js App Router pages & API routes
│   ├── page.tsx          # Apartment table & stats overview
│   ├── map/              # Interactive map & day viewing route (?date=YYYY-MM-DD)
│   ├── calendar/         # Admin viewing planner & .ics import/export
│   ├── add/              # Add apartment page
│   ├── apartments/[id]/  # Apartment detail, edit sheet & viewings
│   └── api/
│       ├── apartments/   # Apartment REST API (CRUD + /scrape)
│       └── events/       # Calendar events REST API (admin-only)
├── components/           # Shared UI components (shadcn/ui, header, route tabs, theme)
├── config/               # Env validation, geo defaults, scraper config
├── domain/               # Core Apartment & CalendarEvent types, pure helpers
├── features/
│   ├── apartments/       # Table, details, edit sheet, viewings card, status actions
│   ├── calendar/         # Calendar planner & events API client
│   └── map/              # Google Maps view, markers, detail sheet, day route overlay
├── i18n/                 # next-intl setup (en, pl)
├── lib/                  # Shared utilities (http client, ICS parser/builder, geo)
└── server/
    ├── auth/             # Admin auth & HMAC-signed expiring session tokens
    ├── db/               # Prisma client, apartment & calendar repositories
    ├── http/             # Zod validation, SSRF/DNS guard, rate limiter, error handler
    ├── scraper/          # Jina + direct HTML scraper, AI/DOM extractors, image cache
    │   ├── image-cache.ts
    │   └── image-store/
    │       ├── blob.store.ts   # Vercel Blob storage
    │       └── local.store.ts  # Local public/uploads fallback
    └── services/         # Business logic (apartmentService, scrape-sync)
```

## Image Storage

`src/server/scraper/image-cache.ts` delegates storage based on environment:

1. **Vercel Blob (`blob.store.ts`)** — Used automatically when `BLOB_READ_WRITE_TOKEN` is set. Uploads to `apartments/<md5>.<ext>` with `access: "public"` and deletes obsolete URLs via `@vercel/blob` `del()`.
2. **Local Disk (`local.store.ts`)** — Used when `BLOB_READ_WRITE_TOKEN` is not set. Writes to `public/uploads/<md5>.<ext>` (gitignored).

`next.config.ts` allows `*.public.blob.vercel-storage.com` in `images.remotePatterns` so `next/image` can optimize Blob images.
