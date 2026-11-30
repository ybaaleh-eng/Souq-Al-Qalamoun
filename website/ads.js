import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getFirestore, collection, query, where, onSnapshot } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

/* إعدادات Firebase العامة نفسها المستخدمة في التطبيق؛ هذا الملف للقراءة فقط. */
const firebaseConfig = {
  apiKey: "AIzaSyCul38-0jXq15lKFnRahBzZ6y43QvfRibI",
  authDomain: "souq-al-qalamoun.firebaseapp.com",
  projectId: "souq-al-qalamoun",
  storageBucket: "souq-al-qalamoun.firebasestorage.app",
  messagingSenderId: "374590507700",
  appId: "1:374590507700:web:e4531a6c1e7515cfd465e1",
  measurementId: "G-PR1ER5W8ED"
};

const app = initializeApp(firebaseConfig, "aswaq-syria-public-site");
const db = getFirestore(app);
const grid = document.getElementById("liveAdsGrid");
const status = document.getElementById("liveAdsStatus");
const appUrl = "https://github.com/ybaaleh-eng/Souq-Al-Qalamoun/releases/tag/v.1.0.0";

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}
function priceText(ad) {
  const amount = Number(ad.price || 0).toLocaleString("ar-SY");
  return amount + " " + (ad.currency === "USD" ? "$" : "ل.س");
}
function locationText(ad) {
  return [ad.governorate, ad.area].filter(Boolean).join(" • ") || "سوريا";
}
function safeImage(ad) {
  const first = Array.isArray(ad.images) ? ad.images.find(url => typeof url === "string" && /^https:\/\//i.test(url)) : "";
  return first ? '<img loading="lazy" src="' + escapeHtml(first) + '" alt="' + escapeHtml(ad.title || "صورة الإعلان") + '">' : "🛍️";
}
function timestamp(ad) {
  const value = ad.createdAt;
  if (value && typeof value.toMillis === "function") return value.toMillis();
  if (value && typeof value.seconds === "number") return value.seconds * 1000;
  return 0;
}
function renderAds(snapshot) {
  const ads = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
    .filter(ad => ad.status === "approved")
    .sort((a, b) => timestamp(b) - timestamp(a))
    .slice(0, 12);

  status.textContent = "● متصل — تحديث تلقائي";
  if (!ads.length) {
    grid.innerHTML = '<div class="live-empty">لسا ما في إعلانات منشورة. أول ما ينشر حدا إعلان بالتطبيق رح يظهر هون تلقائياً.</div>';
    return;
  }
  grid.innerHTML = ads.map(ad => {
    const title = escapeHtml(ad.title || "إعلان بدون عنوان");
    const category = escapeHtml(ad.category || "إعلان");
    const type = escapeHtml(ad.type || "");
    const location = escapeHtml(locationText(ad));
    return '<article class="live-ad">' +
      '<div class="live-ad-photo">' + safeImage(ad) + '</div>' +
      '<div class="live-ad-info">' +
      '<div class="live-ad-title">' + title + '</div>' +
      '<div class="live-ad-price">' + escapeHtml(priceText(ad)) + '</div>' +
      '<div class="live-ad-meta">' + category + (type ? " • " + type : "") + '<br>📍 ' + location + '</div>' +
      '<a class="live-ad-link" href="' + appUrl + '">افتح السوق لمشاهدة الإعلان</a>' +
      '</div></article>';
  }).join("");
}

const approvedAdsQuery = query(collection(db, "ads"), where("status", "==", "approved"));
onSnapshot(approvedAdsQuery, renderAds, error => {
  console.error("Aswaq Syria live ads read failed:", error);
  status.textContent = "تعذر الاتصال";
  grid.innerHTML = '<div class="live-empty">ما قدرنا نحمل الإعلانات حالياً. إذا استمرت المشكلة، لازم نراجع صلاحية القراءة العامة في Firestore بدون تغيير إعدادات التطبيق.</div>';
});
