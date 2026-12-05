// Exporte des planches (composition « Sheet ») en PNG : node scripts/sheet.mjs cast,journal,... [dossier]
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";
const names = process.argv[2].split(",");
const dir = process.argv[3] ?? "out/sheet";
const browserExecutable = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const chromiumOptions = { gl: "swangle" };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
fs.mkdirSync(dir, { recursive: true });
for (const name of names) {
  const inputProps = { name };
  const composition = await selectComposition({ serveUrl, id: "Sheet", inputProps, browserExecutable, chromiumOptions });
  await renderStill({ composition, serveUrl, output: `${dir}/${name}.png`, inputProps, imageFormat: "png", browserExecutable, chromiumOptions, timeoutInMilliseconds: 240000,
    onBrowserLog: (l) => { if (l.type === "error") console.log("[err]", l.text.slice(0, 300)); } });
  console.log("ok", name);
}
