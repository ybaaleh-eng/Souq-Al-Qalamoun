import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getFirestore, collection, query, where, onSnapshot } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";

/* قراءة عامة فقط من نفس قاعدة بيانات التطبيق. */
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
const modal = document.getElementById("adDetailModal");
const detail = document.getElementById("adDetailContent");
const searchInput = document.getElementById("siteAdSearch");
let allAds = [];
let activeCategory = new URLSearchParams(window.location.search).get("category") || "";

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
function safeImages(ad) {
  return Array.isArray(ad.images) ? ad.images.filter(url => typeof url === "string" && /^https:\/\//i.test(url)) : [];
}
function timestamp(ad) {
  const value = ad.createdAt;
  if (value && typeof value.toMillis === "function") return value.toMillis();
  if (value && typeof value.seconds === "number") return value.seconds * 1000;
  return 0;
}
function normalize(value) {
  return String(value || "").toLocaleLowerCase("ar").replace(/[أإآ]/g,"ا").replace(/ة/g,"ه").trim();
}
function renderAds() {
  const search = normalize(searchInput?.value || "");
  const ads = allAds.filter(ad => {
    const matchesCategory = !activeCategory || ad.category === activeCategory;
    const haystack = normalize([ad.title,ad.description,ad.category,ad.type,ad.area,ad.governorate].join(" "));
    return matchesCategory && (!search || haystack.includes(search));
  }).slice(0, 40);

  status.textContent = "● متصل — تحديث تلقائي";
  if (!ads.length) {
    grid.innerHTML = '<div class="live-empty">ما لقينا إعلانات بهالقسم أو بهالكلمة. جرّب قسم تاني أو غيّر البحث.</div>';
    return;
  }
  grid.innerHTML = ads.map(ad => {
    const title = escapeHtml(ad.title || "إعلان بدون عنوان");
    const category = escapeHtml(ad.category || "إعلان");
    const type = escapeHtml(ad.type || "");
    const location = escapeHtml(locationText(ad));
    const images = safeImages(ad);
    const photo = images.length
      ? '<img loading="lazy" src="' + escapeHtml(images[0]) + '" alt="' + title + '">'
      : "🛍️";
    return '<article class="live-ad" data-ad-id="' + escapeHtml(ad.id) + '" tabindex="0" role="button" aria-label="مشاهدة تفاصيل ' + title + '">' +
      '<div class="live-ad-photo">' + photo + '</div>' +
      '<div class="live-ad-info">' +
      '<div class="live-ad-title">' + title + '</div>' +
      '<div class="live-ad-price">' + escapeHtml(priceText(ad)) + '</div>' +
      '<div class="live-ad-meta">' + category + (type ? " • " + type : "") + '<br>📍 ' + location + '</div>' +
      '<a class="live-ad-link" data-ad-url href="/ad/' + encodeURIComponent(ad.id) + '">صفحة الإعلان الكاملة</a>' +
      '</div></article>';
  }).join("");
}
function openAd(ad) {
  const images = safeImages(ad);
  const phone = String(ad.phone || "").replace(/[^0-9+]/g,"");
  const whatsapp = phone.replace(/^00/,"").replace(/^0/,"963");
  const firstImage = images[0] || "";
  const title = escapeHtml(ad.title || "إعلان");
  const thumbs = images.map((url,i) => '<img src="' + escapeHtml(url) + '" data-image="' + escapeHtml(url) + '" alt="صورة ' + (i+1) + '">').join("");
  const call = phone ? '<a href="tel:' + escapeHtml(phone) + '">اتصال بصاحب الإعلان</a>' : "";
  const wa = whatsapp ? '<a href="https://wa.me/' + escapeHtml(whatsapp) + '" target="_blank" rel="noopener">مراسلة واتساب</a>' : "";
  detail.innerHTML =
    (firstImage ? '<img class="ad-detail-main" id="adDetailMainImage" src="' + escapeHtml(firstImage) + '" alt="' + title + '">' : '<div class="live-ad-photo" style="height:190px;border-radius:13px">🛍️</div>') +
    (thumbs ? '<div class="ad-detail-thumbs">' + thumbs + '</div>' : "") +
    '<h2 class="ad-detail-title" id="adDetailTitle">' + title + '</h2>' +
    '<div class="ad-detail-price">' + escapeHtml(priceText(ad)) + '</div>' +
    '<p><b>القسم:</b> ' + escapeHtml(ad.category || "—") + (ad.type ? ' • ' + escapeHtml(ad.type) : '') + '</p>' +
    '<p><b>الموقع:</b> ' + escapeHtml(locationText(ad)) + '</p>' +
    '<div class="ad-detail-description">' + escapeHtml(ad.description || "لا يوجد وصف إضافي لهذا الإعلان.") + '</div>' +
    (call || wa ? '<div class="ad-detail-actions">' + call + wa + '</div>' : '<p>لا يوجد رقم تواصل مضاف.</p>');
  detail.querySelectorAll("[data-image]").forEach(img => img.addEventListener("click", () => {
    const main = document.getElementById("adDetailMainImage");
    if (main) main.src = img.dataset.image;
  }));
  modal.classList.add("open");
  modal.setAttribute("aria-hidden","false");
  document.body.style.overflow = "hidden";
}
function closeAd() {
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden","true");
  document.body.style.overflow = "";
}
document.getElementById("closeAdDetail")?.addEventListener("click", closeAd);
modal?.addEventListener("click", event => { if (event.target === modal) closeAd(); });
document.addEventListener("keydown", event => { if (event.key === "Escape") closeAd(); });
grid?.addEventListener("click", event => {
  if (event.target.closest("a[data-ad-url]")) return;
  const card = event.target.closest("[data-ad-id]");
  if (!card) return;
  const ad = allAds.find(item => item.id === card.dataset.adId);
  if (ad) openAd(ad);
});
grid?.addEventListener("keydown", event => {
  if (event.key !== "Enter" && event.key !== " ") return;
  const card = event.target.closest("[data-ad-id]");
  if (!card) return;
  event.preventDefault();
  const ad = allAds.find(item => item.id === card.dataset.adId);
  if (ad) openAd(ad);
});
searchInput?.addEventListener("input", renderAds);
document.querySelectorAll("[data-filter]").forEach(button => button.addEventListener("click", () => {
  activeCategory = button.dataset.filter || "";
  document.querySelectorAll("[data-filter]").forEach(item => item.classList.toggle("active", item === button));
  renderAds();
}));
document.querySelectorAll(".category[data-category]").forEach(link => link.addEventListener("click", () => {
  activeCategory = link.dataset.category || "";
  document.querySelectorAll("[data-filter]").forEach(item => item.classList.toggle("active", item.dataset.filter === activeCategory));
  if (!document.querySelector('[data-filter="' + CSS.escape(activeCategory) + '"]')) {
    document.querySelectorAll("[data-filter]").forEach(item => item.classList.toggle("active", !activeCategory && !item.dataset.filter));
  }
  setTimeout(renderAds, 0);
}));

const approvedAdsQuery = query(collection(db, "ads"), where("status", "==", "approved"));
onSnapshot(approvedAdsQuery, snapshot => {
  allAds = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }))
    .filter(ad => ad.status === "approved")
    .sort((a,b) => timestamp(b)-timestamp(a));
  renderAds();
}, error => {
  console.error("Aswaq Syria public ads read failed:", error);
  status.textContent = "تعذر الاتصال";
  grid.innerHTML = '<div class="live-empty">ما قدرنا نحمل الإعلانات حالياً. إذا استمرت المشكلة، لازم نراجع صلاحية القراءة العامة في Firestore.</div>';
});
