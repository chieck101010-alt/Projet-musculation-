// Couverture TikTok (composition « Cover », sans sous-titres) : node scripts/cover.mjs <image> <sortie.png>
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import path from "node:path";
const root = path.resolve(".");
const browserExecutable = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const chromiumOptions = { gl: "swangle" };
const serveUrl = await bundle({ entryPoint: path.join(root, "src/index.ts"), publicDir: path.join(root, "public") });
const inputProps = { clean: true, frame: Number(process.argv[2] ?? 1684) };
const composition = await selectComposition({ serveUrl, id: "Cover", browserExecutable, chromiumOptions, inputProps });
await renderStill({ composition, serveUrl, frame: 0, output: process.argv[3], imageFormat: "png", inputProps, browserExecutable, chromiumOptions, timeoutInMilliseconds: 240000 });
console.log("ok", process.argv[3]);
