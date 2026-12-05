import { describe, expect, it } from "vitest";
import { resolveVercelBuildSteps } from "../../scripts/vercel-build.mjs";

describe("Vercel Build Environment Branching", () => {
  it("runs full validation, migrations, seed, and admin promotion in production", () => {
    const steps = resolveVercelBuildSteps("production");
    expect(steps).toContain("npm run env:validate:production");
    expect(steps).toContain("npm run db:migrate:deploy");
    expect(steps).toContain("node scripts/fail-if-migrate-pending.mjs");
    expect(steps).toContain("node scripts/maybe-seed.mjs");
    expect(steps).toContain("node scripts/promote-admin.mjs");
    expect(steps).toContain("npm run db:generate:production");
    expect(steps).toContain("npx next build --webpack");
  });

  it("skips production env validation and migrations in preview builds", () => {
    const steps = resolveVercelBuildSteps("preview");
    expect(steps).toEqual([
      "npm run db:generate:production",
      "npx next build --webpack",
    ]);
  });

  it("skips production env validation and migrations when VERCEL_ENV is unset", () => {
    const steps = resolveVercelBuildSteps(undefined);
    expect(steps).toEqual([
      "npm run db:generate:production",
      "npx next build --webpack",
    ]);
  });
});
