import { readFile, mkdir } from "node:fs/promises";
import sharp from "sharp";

const svg = await readFile("brand-icon.svg");
const res = "android/app/src/main/res";
const densities = {
  mdpi: 48,
  hdpi: 72,
  xhdpi: 96,
  xxhdpi: 144,
  xxxhdpi: 192
};

for (const [density, size] of Object.entries(densities)) {
  const dir = `${res}/mipmap-${density}`;
  await mkdir(dir, { recursive: true });
  const png = await sharp(svg).resize(size, size).png().toBuffer();
  await sharp(png).toFile(`${dir}/ic_launcher.png`);
  await sharp(png).toFile(`${dir}/ic_launcher_round.png`);
  const fg = await sharp(svg).resize(size, size).png().toBuffer();
  await sharp(fg).toFile(`${dir}/ic_launcher_foreground.png`);
}

const adaptiveDir = `${res}/mipmap-anydpi-v26`;
await mkdir(adaptiveDir, { recursive: true });
await readFile("brand-icon.svg");
await import("node:fs/promises").then(({writeFile}) =>
  writeFile(`${adaptiveDir}/ic_launcher.xml`,
`<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
`)
);

const valuesDir = `${res}/values`;
await mkdir(valuesDir, { recursive: true });
await import("node:fs/promises").then(({writeFile}) =>
  writeFile(`${valuesDir}/ic_launcher_background.xml`,
`<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#075B40</color>
</resources>
`)
);
console.log("Souq Al Qalamoun Android launcher icons generated.");
