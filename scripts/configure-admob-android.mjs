import { readFile, writeFile } from "node:fs/promises";

const appId = "ca-app-pub-5562726453479424~8866737540";
const manifestPath = "android/app/src/main/AndroidManifest.xml";
let manifest = await readFile(manifestPath, "utf8");
const marker = "android:name=\"com.google.android.gms.ads.APPLICATION_ID\"";
const metaData = "<meta-data android:name=\"com.google.android.gms.ads.APPLICATION_ID\" android:value=\"" + appId + "\" />";
if (manifest.includes(marker)) {
  const start = manifest.lastIndexOf("<meta-data", manifest.indexOf(marker));
  const end = manifest.indexOf("/>", manifest.indexOf(marker));
  if (start < 0 || end < 0) throw new Error("Could not update existing AdMob metadata");
  manifest = manifest.slice(0, start) + metaData + manifest.slice(end + 2);
} else {
  const appStart = manifest.indexOf("<application");
  const appEnd = manifest.indexOf(">", appStart);
  if (appStart < 0 || appEnd < 0) throw new Error("Could not find application tag in AndroidManifest.xml");
  manifest = manifest.slice(0, appEnd + 1) + "\n        " + metaData + manifest.slice(appEnd + 1);
}
await writeFile(manifestPath, manifest, "utf8");
console.log("AdMob App ID configured in AndroidManifest.xml.");
