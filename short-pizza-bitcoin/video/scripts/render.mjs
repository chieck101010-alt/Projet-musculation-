// Rendu complet de l'image (muette) : out/eiffel_video.mp4, H.264 crf 16, 1080x1920, 30 i/s.
// usage : node scripts/render.mjs
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import path from "node:path";
const browserExecutable = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const chromiumOptions = { gl: "swangle" };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id: "PizzaBitcoin", browserExecutable, chromiumOptions });
const t0 = Date.now();
await renderMedia({ composition, serveUrl, codec: "h264", crf: 16, muted: true, outputLocation: path.resolve("out/eiffel_video.mp4"),
  browserExecutable, chromiumOptions, concurrency: 3, timeoutInMilliseconds: 240000,
  onProgress: ({ renderedFrames }) => { if (renderedFrames % 60 === 0) console.log("frames", renderedFrames, ((Date.now() - t0) / 60000).toFixed(1) + " min"); } });
console.log("rendu ok", ((Date.now() - t0) / 60000).toFixed(1), "min");
