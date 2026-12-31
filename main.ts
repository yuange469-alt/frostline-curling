// Frostline Curling — make.fun entry builder (Node 22, standard library only).
// Copies game/ and screenshots/ into the output directory and writes dossier.json.
// NOTE: vendor kit integration is pending; this is the simple standalone version.
import { cp, mkdir, readdir, stat, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.argv[2] ?? join(root, "dist"));

async function listFiles(dir: string, prefix = ""): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];
  for (const e of entries) {
    const rel = prefix ? `${prefix}/${e.name}` : e.name;
    if (e.isDirectory()) files.push(...(await listFiles(join(dir, e.name), rel)));
    else files.push(rel);
  }
  return files.sort();
}

async function main(): Promise<void> {
  await mkdir(outDir, { recursive: true });
  await cp(join(root, "game"), join(outDir, "game"), { recursive: true });
  await cp(join(root, "screenshots"), join(outDir, "screenshots"), { recursive: true });
  await cp(join(root, "LICENSE"), join(outDir, "LICENSE"));

  const gameFiles = await listFiles(join(outDir, "game"), "game");
  const shots = await listFiles(join(outDir, "screenshots"), "screenshots");
  const sizes: Record<string, number> = {};
  for (const f of [...gameFiles, ...shots]) {
    sizes[f] = (await stat(join(outDir, f))).size;
  }

  const dossier = {
    title: "Frostline Curling",
    description:
      "Original top-down curling game for desktop browsers. Aim with the mouse, charge power, set curl, sweep the ice to hold your line, use takeouts and guards, and out-score the AI over 4 ends. Hammer, ends and scoreboard always visible.",
    entry: "game/index.html",
    screenshots: shots,
    files: [...gameFiles, ...shots, "LICENSE"],
    sizes,
    offline: true,
    externalResources: false,
    controls: [
      "Mouse: aim",
      "Hold/release LMB or Space: charge and throw",
      "Q/E or A/D: curl spin",
      "Hold mouse/Shift and scrub: sweep",
      "M: mute, R: restart",
    ],
    generatedAt: new Date().toISOString(),
  };
  await writeFile(join(outDir, "dossier.json"), JSON.stringify(dossier, null, 2) + "\n");
  console.log(`Wrote ${join(outDir, "dossier.json")}`);
  console.log(`Game: ${gameFiles.join(", ")}`);
  console.log(`Screenshots: ${shots.join(", ")}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
