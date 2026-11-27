// DealHound entry program (Node 22, standard library only).
//
// Hands the static site in: copies this repository's app/ and
// screenshots/ into the output directory and writes dossier.json there
// with the vendored make.fun library, so the sealed scorer can check the
// files and a reader can use to check the site.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output; without
// it the program writes to /output. The run is deterministic: the same
// input files always produce the same output bytes.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

function countFiles(dir) {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    total += entry.isDirectory() ? countFiles(full) : 1;
  }
  return total;
}

function main() {
  const appDir = join(repoRoot, "app");
  const shotsDir = join(repoRoot, "screenshots");
  if (!existsSync(join(appDir, "index.html"))) {
    throw new Error("app/index.html is missing — nothing to hand in");
  }

  mkdirSync(outputDir, { recursive: true });
  cpSync(appDir, join(outputDir, "app"), { recursive: true });

  const outShots = join(outputDir, "screenshots");
  mkdirSync(outShots, { recursive: true });
  if (existsSync(shotsDir)) {
    cpSync(shotsDir, outShots, { recursive: true });
  }

  // The gate refuses screenshots over 256 KiB and more than 4 of them:
  // fail here, loudly, instead of handing in an entry the scorer rejects.
  const shotFiles = existsSync(outShots) ? readdirSync(outShots) : [];
  if (shotFiles.length < 3 || shotFiles.length > 4) {
    throw new Error(`expected 3 or 4 screenshots, found ${shotFiles.length}`);
  }
  for (const file of shotFiles) {
    const size = statSync(join(outShots, file)).size;
    if (size > 262144) {
      throw new Error(`screenshot ${file} is ${size} bytes, over the 256 KiB cap`);
    }
  }

  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  });
  writeFileSync(join(outputDir, "dossier.json"), dossier);

  const shotCount = existsSync(outShots) ? countFiles(outShots) : 0;
  const dossierBytes = statSync(join(outputDir, "dossier.json")).size;
  console.log(
    `handed in ${countFiles(join(outputDir, "app"))} app files and ${shotCount} screenshots; dossier.json is ${dossierBytes} bytes`,
  );
}

main();
