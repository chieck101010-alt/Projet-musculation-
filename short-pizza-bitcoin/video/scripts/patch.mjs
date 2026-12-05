// Re-rend seulement des plages d'images et les remonte dans out/eiffel_video.mp4 (un seul bundle).
// usage : node scripts/patch.mjs '[[330,349],[405,421]]'
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const ranges = JSON.parse(process.argv[2]);
const browserExecutable = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const chromiumOptions = { gl: "swangle" };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts"), publicDir: path.resolve("public") });
const composition = await selectComposition({ serveUrl, id: "PizzaBitcoin", browserExecutable, chromiumOptions });
fs.mkdirSync("out/patch", { recursive: true });
const pieces = [];
for (const [a, b] of ranges) {
  const out = `out/patch/p_${a}_${b}.mp4`;
  await renderMedia({ composition, serveUrl, codec: "h264", crf: 16, muted: true, frameRange: [a, b], outputLocation: out,
    browserExecutable, chromiumOptions, concurrency: 3, timeoutInMilliseconds: 240000 });
  pieces.push([a, b, out]);
  console.log("plage", a, b, "ok");
}
// montage : original découpé + morceaux re-rendus, dans l'ordre
const inputs = ["-i", "out/eiffel_video_base.mp4"], parts = [];
let cur = 0, fc = "";
pieces.forEach(([a, b, out], i) => {
  inputs.push("-i", out);
  if (a > cur) { fc += `[0:v]trim=start_frame=${cur}:end_frame=${a},setpts=PTS-STARTPTS[o${i}];`; parts.push(`[o${i}]`); }
  fc += `[${i + 1}:v]setpts=PTS-STARTPTS[n${i}];`; parts.push(`[n${i}]`);
  cur = b + 1;
});
fc += `[0:v]trim=start_frame=${cur},setpts=PTS-STARTPTS[tail];`; parts.push("[tail]");
fc += `${parts.join("")}concat=n=${parts.length}:v=1:a=0[v]`;
if (!fs.existsSync("out/eiffel_video_base.mp4")) fs.renameSync("out/eiffel_video.mp4", "out/eiffel_video_base.mp4");
execFileSync("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex", fc, "-map", "[v]", "-c:v", "libx264", "-crf", "14", "-preset", "medium", "-pix_fmt", "yuvj420p", "out/eiffel_video.mp4"], { stdio: "inherit" });
console.log("montage ok");
