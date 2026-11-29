// Souq Al Qalamoun native AdMob banner for Capacitor 7.
// This file is bundled by esbuild during the Codemagic Android build.
import { App } from "@capacitor/app";
import {
  AdMob,
  AdmobConsentStatus,
  BannerAdSize,
  BannerAdPosition
} from "@capacitor-community/admob";

(async function startSouqAdMob() {
  const capacitor = window.Capacitor;
  if (
    capacitor &&
    typeof capacitor.isNativePlatform === "function" &&
    capacitor.isNativePlatform()
  ) {
    try {
      window.souqNativeAppInfo = await App.getInfo();
      window.dispatchEvent(new Event("souqNativeAppInfoReady"));
    } catch (error) {
      console.warn("Souq app version could not be read:", error);
    }
  }

  if (
    !capacitor ||
    typeof capacitor.isNativePlatform !== "function" ||
    !capacitor.isNativePlatform() ||
    capacitor.getPlatform?.() !== "android"
  ) {
    return;
  }

  try {
    // Obtain consent information before requesting ads.
    let consent = await AdMob.requestConsentInfo();

    if (
      consent.isConsentFormAvailable &&
      consent.status === AdmobConsentStatus.REQUIRED
    ) {
      consent = await AdMob.showConsentForm();
    }

    if (!consent.canRequestAds) {
      console.log("Souq AdMob: consent does not currently allow ad requests.");
      return;
    }

    await AdMob.initialize();

    // Official Google Android test banner. Keep this during verification.
    await AdMob.showBanner({
      adId: "ca-app-pub-3940256099942544/6300978111",
      adSize: BannerAdSize.BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0
    });

    console.log("Souq AdMob test banner request completed.");
  } catch (error) {
    console.error("Souq AdMob could not start:", error);
  }
})();
