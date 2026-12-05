// Rend des variantes de la miniature (composition « Thumb ») en un seul bundle.
// usage : node scripts/thumb.mjs '{"a":{...props}, "b":{...}}' [dossier]   -> out/thumb/<nom>.png
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";
const variants = JSON.parse(process.argv[2]);
const dir = process.argv[3] ?? "out/thumb";
const browserExecutable = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const chromiumOptions = { gl: "swangle" };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
fs.mkdirSync(dir, { recursive: true });
for (const [name, props] of Object.entries(variants)) {
  const composition = await selectComposition({ serveUrl, id: "Thumb", inputProps: props, browserExecutable, chromiumOptions });
  const output = `${dir}/${name}.png`;
  await renderStill({ composition, serveUrl, output, inputProps: props, browserExecutable, chromiumOptions, timeoutInMilliseconds: 240000 });
  console.log("ok", output);
}
