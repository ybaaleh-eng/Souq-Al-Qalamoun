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

      // Capacitor intercepts Android's hardware Back button.
      // Close an open app modal first; otherwise exit the Android app.
      await App.addListener("backButton", () => {
        try {
          const handled = typeof window.souqHandleNativeBack === "function"
            ? window.souqHandleNativeBack()
            : false;
          if (!handled) App.exitApp();
        } catch (error) {
          console.warn("Souq back navigation failed:", error);
          App.exitApp();
        }
      });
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

    // Souq Al Qalamoun production banner unit.
    await AdMob.showBanner({
      adId: "ca-app-pub-5562726453479424/2572471131",
      adSize: BannerAdSize.BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0
    });

    console.log("Souq AdMob banner request completed.");
  } catch (error) {
    console.error("Souq AdMob could not start:", error);
  }
})();
