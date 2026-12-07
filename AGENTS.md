<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

Read CONSTRAINTS.md before writing code. Do not weaken it to make a change pass.

## Project Quick Reference

- **Docs**: `docs/architecture.md` (layout & layers), `docs/configuration.md` (env & auth), `docs/deployment.md`.
- **Checks**: `npm run check:fast` (`typecheck` + `lint`) after edits; `npm run check:task` (includes `test:coverage`, must stay ≥ 80%) before finishing a task.
- **Database**: Prisma schema in `prisma/schema.prisma`; create migrations with `npm run db:migrate:dev`.
- **Boundaries**: Keep pure domain/utility logic in `src/domain/` or `src/lib/` with `*.test.ts` unit tests; mark server-only modules with `import 'server-only'`; guard all mutating or admin API routes with `adminAuthService.requireAdmin()`.
