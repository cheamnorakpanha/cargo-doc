import type { NextConfig } from "next";
import withPWAInit from "@ducanh2912/next-pwa";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const PUBLIC_DIR = path.join(process.cwd(), "public");

// Never precache: the service worker's own files (regenerated each build) and the
// legacy-engine OCR cores, which the app never loads (it uses OEM.LSTM_ONLY).
const PRECACHE_EXCLUDE = [
  /^sw\.js(\.map)?$/,
  /^(workbox|fallback|swe-worker|worker)-.*\.js(\.map)?$/,
  /^noprecache\//,
  /^tesseract\/tesseract-core(-simd|-relaxedsimd)?\.wasm\.js$/,
];

/** Every file in public/ that should be available offline, with a content hash. */
function publicPrecacheEntries() {
  const files = readdirSync(PUBLIC_DIR, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      path.relative(PUBLIC_DIR, path.join(entry.parentPath, entry.name)).split(path.sep).join("/")
    )
    .filter((file) => !PRECACHE_EXCLUDE.some((re) => re.test(file)));

  return files.map((file) => ({
    url: `/${file}`,
    revision: createHash("md5").update(readFileSync(path.join(PUBLIC_DIR, file))).digest("hex"),
  }));
}

// Changes on every build so precached pages are refreshed after a deploy.
const buildRevision = Date.now().toString(36);
const isDev = process.env.NODE_ENV === "development";

const withPWA = withPWAInit({
  dest: "public",
  disable: isDev,
  // Pages are fully static, so precache the start URL instead of fetching it dynamically.
  dynamicStartUrl: false,
  workboxOptions: {
    // OCR cores (~3.8 MB) and eng.traineddata.gz (~2.9 MB) exceed Workbox's 2 MB default,
    // which would silently drop them from the offline cache.
    maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
    // Setting this replaces next-pwa's own public/ scan, so it lists public files
    // (including the local OCR engine in public/tesseract) plus every page route,
    // making the whole app usable offline as soon as the service worker installs.
    additionalManifestEntries: isDev
      ? []
      : [
          ...publicPrecacheEntries(),
          ...["/import", "/export", "/settings"].map((url) => ({ url, revision: buildRevision })),
        ],
  },
});

const nextConfig: NextConfig = {
  // Fully static build in `out/`: no Node server needed, everything runs in the browser.
  output: "export",
  images: {
    // next/image optimization needs a server; serve images as-is.
    unoptimized: true,
  },
};

export default withPWA(nextConfig);
