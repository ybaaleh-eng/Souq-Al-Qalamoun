// Native Android AdMob banner for the Capacitor APK.
// Browsers and the Cloudflare website do not load native ads.
(async function startSouqAdMob() {
  const capacitor = window.Capacitor;
  if (!capacitor || typeof capacitor.isNativePlatform !== "function" ||
      !capacitor.isNativePlatform() || capacitor.getPlatform?.() !== "android") {
    return;
  }

  try {
    const { AdMob, BannerAdSize, BannerAdPosition } = await import(
      "https://cdn.jsdelivr.net/npm/@capacitor-community/admob@7.2.0/+esm"
    );

    await AdMob.initialize();

    // Google's official Android test banner. Replace with the Souq Banner
    // production unit only after confirming that test ads display correctly.
    await AdMob.showBanner({
      adId: "ca-app-pub-3940256099942544/6300978111",
      adSize: BannerAdSize.BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0
    });
    console.log("Souq AdMob test banner requested.");
  } catch (error) {
    console.error("Souq AdMob could not start:", error);
  }
})();
