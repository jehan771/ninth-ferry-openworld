// The Ninth Ferry — entry builder. Copies game/ and screenshots/ into the output
// directory in sorted order (so two runs are byte-identical), clears any stale
// copies first, asserts the bounty's caps before writing, and emits dossier.json
// through the vendored make.fun game library. Node 22, standard library only.
import { copyFileSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
} as const;
const INDEX_HTML_MAX_BYTES = 1024 * 1024;

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Every file under `dir`, as repo-relative paths in code-unit (sorted) order. */
function listFilesSorted(dir: string): string[] {
  const found: string[] = [];
  const walk = (current: string): void => {
    const entries = readdirSync(current, { withFileTypes: true })
      .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const entry of entries) {
      const full = join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) found.push(relative(dir, full));
      else throw new Error(`refusing non-file entry in entry tree: ${full}`);
    }
  };
  walk(dir);
  return found;
}

/** Copy one tree file-by-file in sorted order; returns { files, bytes }. */
function copyTreeSorted(sourceDir: string, targetDir: string): { files: number; bytes: number } {
  let bytes = 0;
  const files = listFilesSorted(sourceDir);
  for (const rel of files) {
    const target = join(targetDir, rel);
    mkdirSync(dirname(target), { recursive: true });
    copyFileSync(join(sourceDir, rel), target);
    bytes += statSync(target).size;
  }
  return { files: files.length, bytes };
}

function assertCaps(game: { files: number; bytes: number }, shots: string[]): void {
  if (game.files > CAPS.game_max_files) throw new Error(`game/ holds ${game.files} files, over ${CAPS.game_max_files}`);
  if (game.bytes > CAPS.game_max_bytes) throw new Error(`game/ is ${game.bytes} bytes, over ${CAPS.game_max_bytes}`);
  const indexBytes = statSync(join(repoRoot, 'game', 'index.html')).size;
  if (indexBytes > INDEX_HTML_MAX_BYTES) throw new Error(`game/index.html is ${indexBytes} bytes, over 1 MiB`);
  if (shots.length < 3 || shots.length > CAPS.screenshots.max)
    throw new Error(`screenshots/ holds ${shots.length} images, need 3-${CAPS.screenshots.max}`);
  for (const shot of shots) {
    const size = statSync(join(repoRoot, 'screenshots', shot)).size;
    if (!/\.(png|jpe?g)$/i.test(shot)) throw new Error(`screenshot ${shot} is not PNG/JPEG`);
    if (size > CAPS.screenshots.max_bytes) throw new Error(`screenshot ${shot} is ${size} bytes, over ${CAPS.screenshots.max_bytes}`);
  }
}

mkdirSync(outputDir, { recursive: true });
// Remove stale outputs so a renamed/removed file never lingers into the dossier.
for (const stale of ['game', 'screenshots', 'dossier.json'])
  rmSync(join(outputDir, stale), { recursive: true, force: true });

const game = copyTreeSorted(join(repoRoot, 'game'), join(outputDir, 'game'));
const shotNames = listFilesSorted(join(repoRoot, 'screenshots'));
copyTreeSorted(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));
assertCaps(game, shotNames);

const dossier = buildDossier(outputDir, { ...CAPS, screenshots: { ...CAPS.screenshots } });
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(
  `The Ninth Ferry: game ${game.files} files/${game.bytes} bytes, ` +
    `${shotNames.length} screenshots (${shotNames.join(', ')}), ` +
    `dossier.json ${dossier.length} bytes -> ${outputDir}`,
);
