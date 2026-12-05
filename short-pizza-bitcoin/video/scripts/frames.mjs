// usage : node scripts/frames.mjs <dossier> <début> <fin> [tous les N] [échelle]  -> <dossier>/element-<f>.jpeg
import { bundle } from "@remotion/bundler";
import { renderFrames, selectComposition } from "@remotion/renderer";
import path from "node:path";
const [dir, a, b, nth = "1", scale = "0.5"] = process.argv.slice(2);
const browserExecutable = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const chromiumOptions = { gl: process.env.GL || "swangle" };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const inputProps = JSON.parse(process.env.PROPS || "{}");
const composition = await selectComposition({ serveUrl, id: "PizzaBitcoin", browserExecutable, chromiumOptions, inputProps });
const t0 = Date.now();
await renderFrames({ composition, serveUrl, outputDir: path.resolve(dir), frameRange: [Number(a), Number(b)], everyNthFrame: Number(nth), imageFormat: "jpeg", jpegQuality: 85,
  scale: Number(scale), browserExecutable, chromiumOptions, inputProps, concurrency: Number(process.env.CONC || 1), timeoutInMilliseconds: 240000,
  onStart: () => {}, onFrameUpdate: (n) => { if (n % 10 === 0) console.log("frames", n, ((Date.now() - t0) / 1000).toFixed(1) + "s"); },
  onBrowserLog: (l) => { if (l.type === "error") console.log("[error]", l.text.slice(0, 200)); } });
console.log("done", ((Date.now() - t0) / 1000).toFixed(1) + "s");
