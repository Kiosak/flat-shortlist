# Constraints

Last reviewed: 2026-12-07

## Floor (always enforced, block on failure)

- No new suppression comments: `@ts-ignore`, `@ts-expect-error`, `eslint-disable`
- No unimplemented stubs: `throw new Error("Not implemented")`, empty `catch {}`
- No skipped or deleted tests without a reason in the commit message
- No secrets in source (`.env` stays gitignored; `.env.example` holds placeholders only)
- This file does not get weakened to make a change pass

## Enforced with numbers

| Dimension              | Rule                                                               | Checked by                     | Runs at                             | Rationale                                              |
| ---------------------- | ------------------------------------------------------------------ | ------------------------------ | ----------------------------------- | ------------------------------------------------------ |
| Types                  | Zero type errors                                                   | `npm run typecheck`            | every edit (`check:fast`)           | Prevents runtime shape mismatches across server/client |
| Lint                   | Zero ESLint errors                                                 | `npm run lint`                 | every edit (`check:fast`)           | Enforces Next.js, React, and TS rules                  |
| Unit tests & coverage  | All tests pass; ≥ 80% line coverage on tested pure/service modules | `npm run test:coverage`        | task end (`check:task`)             | Guards business logic, SSRF, auth, and sync invariants |
| Security: dependencies | Zero high or critical advisories                                   | `npm audit --audit-level=high` | CI / pre-release (network required) | External vulnerability check beyond our own tests      |

## Measured, not yet enforced

| Metric                     | Today (2026-12-07)                      | Direction               | Notes                                                     |
| -------------------------- | --------------------------------------- | ----------------------- | --------------------------------------------------------- |
| Tested suite line coverage | 97.29% (branch 83.23%, funcs 90.00%)    | must not fall below 80% | Measured via `node --experimental-test-coverage`          |
| Performance: LCP / CLS     | Not yet measured (requires running URL) | LCP ≤ 2500ms, CLS ≤ 0.1 | Run Lighthouse against preview deploy when UI stages ship |

## Exceptions

| ID  | Rule | Path | Reason               | Owner | Expires |
| --- | ---- | ---- | -------------------- | ----- | ------- |
| —   | —    | —    | No active exceptions | —     | —       |
