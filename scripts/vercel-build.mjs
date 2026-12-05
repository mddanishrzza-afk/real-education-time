import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export function resolveVercelBuildSteps(vercelEnv = process.env.VERCEL_ENV) {
  const isProduction = vercelEnv === "production";
  if (isProduction) {
    return [
      "npm run env:validate:production",
      "npm run db:generate:production",
      "npm run db:migrate:deploy",
      "node scripts/fail-if-migrate-pending.mjs",
      "node scripts/maybe-seed.mjs",
      "node scripts/promote-admin.mjs",
      "npx next build --webpack",
    ];
  }
  return [
    "npm run db:generate:production",
    "npx next build --webpack",
  ];
}

function run() {
  const vercelEnv = process.env.VERCEL_ENV || "preview";
  const steps = resolveVercelBuildSteps(vercelEnv);
  console.log(`[vercel-build] VERCEL_ENV=${vercelEnv} — running ${steps.length} step(s).`);

  for (const step of steps) {
    console.log(`[vercel-build] > ${step}`);
    const result = spawnSync(step, { stdio: "inherit", shell: true, env: process.env });
    if (result.status !== 0) {
      process.exit(result.status ?? 1);
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  run();
}
