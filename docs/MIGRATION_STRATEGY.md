# Database Migration & Deployment Strategy (Expand–Migrate–Contract)

1. **Expand (Backward-Compatible Schema):** Add new nullable columns, tables, or enum values in `prisma/schema.prisma` and `prisma/migrations/`. Never drop or rename columns in use by the running application.
2. **Migrate (Controlled CI Workflow):** Run `.github/workflows/production-migrate.yml` (protected by GitHub `production` environment manual approval + concurrency lock) **before** releasing the new Vercel Production build.
3. **Contract (Cleanup):** Only after the new application version is live and old instances are retired, remove deprecated columns/tables in a separate migration.

## Vercel Build Isolation
- `scripts/vercel-build.mjs` is strictly **build-only** (`npm run db:generate:production` + `npx next build --webpack`) for both Preview and Production.
- Preview environments must never receive `PRODUCTION_DATABASE_URL` or `DIRECT_URL`.
