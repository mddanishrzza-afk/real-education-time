import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

export function resolveVercelBuildSteps(vercelEnv = process.env.VERCEL_ENV) {
  void vercelEnv;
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
