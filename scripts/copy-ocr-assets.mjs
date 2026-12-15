// Copies Tesseract.js runtime assets from node_modules into public/tesseract/
// so OCR never touches a CDN. Runs automatically before `pnpm dev` / `pnpm build`.
//
//   public/tesseract/worker.min.js                 <- tesseract.js/dist
//   public/tesseract/tesseract-core-*.wasm.js      <- tesseract.js-core (WASM embedded as base64)
//   public/tesseract/lang/eng.traineddata.gz       <- @tesseract.js-data/eng/4.0.0_best_int
//
// Only the `*.wasm.js` core builds are copied: the worker always loads those,
// and they embed the WASM binary, so the standalone `.wasm` files are never requested.
import { createRequire } from "node:module";
import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(join(root, "package.json"));

const tesseractDir = dirname(require.resolve("tesseract.js/package.json"));
// tesseract.js-core is a dependency of tesseract.js (not hoisted under pnpm).
const coreDir = dirname(
  createRequire(join(tesseractDir, "package.json")).resolve("tesseract.js-core/package.json")
);
const langDir = join(dirname(require.resolve("@tesseract.js-data/eng/package.json")), "4.0.0_best_int");

const outDir = join(root, "public", "tesseract");
const outLangDir = join(outDir, "lang");
mkdirSync(outLangDir, { recursive: true });

const copies = [
  [join(tesseractDir, "dist", "worker.min.js"), join(outDir, "worker.min.js")],
  ...readdirSync(coreDir)
    .filter((f) => /^tesseract-core.*\.wasm\.js$/.test(f))
    .map((f) => [join(coreDir, f), join(outDir, f)]),
  [join(langDir, "eng.traineddata.gz"), join(outLangDir, "eng.traineddata.gz")],
];

let copied = 0;
for (const [src, dest] of copies) {
  if (!existsSync(src)) {
    console.error(`[copy-ocr-assets] Missing ${src}. Run \`pnpm install\`.`);
    process.exit(1);
  }
  const s = statSync(src);
  if (existsSync(dest)) {
    const d = statSync(dest);
    if (d.size === s.size && d.mtimeMs >= s.mtimeMs) continue;
  }
  copyFileSync(src, dest);
  copied++;
}

console.log(`[copy-ocr-assets] ${copied} copied, ${copies.length - copied} up to date -> public/tesseract`);
