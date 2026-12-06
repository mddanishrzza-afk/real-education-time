import { describe, expect, it } from "vitest";
import { resolveVercelBuildSteps } from "../../scripts/vercel-build.mjs";

describe("Vercel Build Environment Branching", () => {
  it("runs build-only steps (Prisma Client generate + Next.js build) in production", () => {
    const steps = resolveVercelBuildSteps("production");
    expect(steps).toEqual([
      "npm run db:generate:production",
      "npx next build --webpack",
    ]);
  });

  it("runs build-only steps in preview builds", () => {
    const steps = resolveVercelBuildSteps("preview");
    expect(steps).toEqual([
      "npm run db:generate:production",
      "npx next build --webpack",
    ]);
  });

  it("runs build-only steps when VERCEL_ENV is unset", () => {
    const steps = resolveVercelBuildSteps(undefined);
    expect(steps).toEqual([
      "npm run db:generate:production",
      "npx next build --webpack",
    ]);
  });
});
