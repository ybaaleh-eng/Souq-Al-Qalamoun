import { mkdir, copyFile, cp, rm } from "node:fs/promises";
import { build } from "esbuild";

await rm("www", { recursive: true, force: true });
await mkdir("www", { recursive: true });

for (const file of ["index.html", "manifest.json", "sw.js", "update.html", "update.json", "brand-icon.svg", "ads.txt", "robots.txt", "sitemap.xml", "googlec2cdf2758065aa7a.html"]) {
  await copyFile(file, `www/${file}`);
}

await cp("website/categories", "www/categories", { recursive: true });

await build({
  entryPoints: ["admob.js"],
  outfile: "www/admob.bundle.js",
  bundle: true,
  format: "esm",
  platform: "browser",
  target: ["es2020"]
});

console.log("Web files, ads.txt, robots.txt, sitemap.xml and AdMob bundle are ready in www/.");
