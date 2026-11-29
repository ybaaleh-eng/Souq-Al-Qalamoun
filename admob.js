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
      // Register the Android system Back handler independently of app-info lookup.
      // This must be active even if getInfo() is temporarily unavailable.
      await App.addListener("backButton", async () => {
        try {
          // Prefer the page-level handler, but keep a native fallback in case
          // the main page module has not finished loading yet.
          let handled = false;
          if (typeof window.souqHandleNativeBack === "function") {
            handled = window.souqHandleNativeBack();
          } else {
            const modalIds = [
              "authModal", "adModal", "detailModal", "myAdsModal",
              "accountModal", "profileModal", "notificationsModal",
              "adminModal", "wantedModal"
            ];
            const visible = modalIds.filter((id) => {
              const element = document.getElementById(id);
              return element && getComputedStyle(element).display !== "none";
            });
            if (visible.length) {
              const element = document.getElementById(visible[visible.length - 1]);
              if (element) element.style.display = "none";
              handled = true;
            }
          }

          // If no in-app dialog/detail page consumed Back, exit the Android app.
          if (!handled) {
            await App.exitApp();
          }
        } catch (error) {
          console.warn("Souq back navigation failed:", error);
          try { await App.exitApp(); } catch (exitError) {
            console.error("Souq app could not exit:", exitError);
          }
        }
      });

      try {
        window.souqNativeAppInfo = await App.getInfo();
        window.dispatchEvent(new Event("souqNativeAppInfoReady"));
      } catch (infoError) {
        console.warn("Souq app version could not be read:", infoError);
      }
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
