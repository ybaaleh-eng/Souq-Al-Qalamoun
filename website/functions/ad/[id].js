const PROJECT = "souq-al-qalamoun";
const BASE = "https://aswaq-syria.pages.dev";

function value(v) {
  if (!v || typeof v !== "object") return v ?? "";
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return Number(v.doubleValue);
  if ("booleanValue" in v) return v.booleanValue;
  if ("timestampValue" in v) return v.timestampValue;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(value);
  if ("mapValue" in v) return Object.fromEntries(Object.entries(v.mapValue.fields || {}).map(([k,x]) => [k,value(x)]));
  return "";
}
function fields(doc) {
  return Object.fromEntries(Object.entries(doc.fields || {}).map(([k,v]) => [k,value(v)]));
}
function esc(x) {
  return String(x ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function jsonLd(x) {
  return JSON.stringify(x).replace(/</g,"\\u003c");
}
function dateIso(v) {
  if (!v) return "";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "" : d.toISOString();
}
function price(ad) {
  const n = Number(ad.price || 0);
  if (!Number.isFinite(n) || n <= 0) return "السعر عند التواصل";
  return n.toLocaleString("ar-SY") + (ad.currency === "USD" ? " دولار أمريكي" : " ليرة سورية");
}

export async function onRequestGet({ params }) {
  const id = String(params.id || "");
  if (!/^[A-Za-z0-9_-]{5,150}$/.test(id)) {
    return new Response("إعلان غير موجود", {status:404,headers:{"X-Robots-Tag":"noindex, nofollow"}});
  }

  const endpoint = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/ads/${encodeURIComponent(id)}`;
  let response;
  try {
    response = await fetch(endpoint, {headers:{Accept:"application/json"}});
  } catch {
    return new Response("تعذر تحميل الإعلان حالياً", {status:503,headers:{"Retry-After":"60"}});
  }
  if (!response.ok) {
    return new Response("الإعلان غير موجود أو لم يعد منشوراً", {status:404,headers:{"X-Robots-Tag":"noindex, nofollow"}});
  }

  const doc = await response.json();
  const ad = fields(doc);
  if (ad.status !== "approved" || !String(ad.title || "").trim()) {
    return new Response("الإعلان غير متاح", {status:404,headers:{"X-Robots-Tag":"noindex, nofollow"}});
  }

  const title = String(ad.title).trim().slice(0,160);
  const category = String(ad.category || "إعلانات مبوبة");
  const area = [ad.governorate,ad.area].filter(Boolean).join("، ") || "سوريا";
  const description = String(ad.description || ("إعلان " + category + " في " + area + " على منصة أسواق سوريا للبيع والشراء."))
    .replace(/\\s+/g," ").trim().slice(0,5000);
  const meta = description.length > 160 ? description.slice(0,157) + "..." : description;
  const images = Array.isArray(ad.images)
    ? ad.images.filter(x => typeof x === "string" && /^https:\\/\\//i.test(x)).slice(0,8)
    : [];
  const image = images[0] || "";
  const canonical = `${BASE}/ad/${encodeURIComponent(id)}`;
  const phone = String(ad.phone || "").replace(/[^0-9+]/g,"");
  const whatsapp = phone.replace(/^00/,"").replace(/^0/,"963");
  const published = dateIso(ad.createdAt);
  const modified = dateIso(ad.updatedAt);
  const amount = Number(ad.price || 0);
  const currency = ad.currency === "USD" ? "USD" : "SYP";

  const product = {
    "@type":"Product",
    "@id":canonical + "#product",
    "name":title,
    "description":description,
    "category":category,
    ...(images.length ? {"image":images} : {}),
    "url":canonical,
    ...(published ? {"releaseDate":published} : {}),
    ...(amount > 0 && Number.isFinite(amount) ? {
      "offers":{
        "@type":"Offer",
        "price":String(amount),
        "priceCurrency":currency,
        "availability":"https://schema.org/InStock",
        "url":canonical,
        "itemCondition":"https://schema.org/UsedCondition"
      }
    } : {})
  };
  const schema = {
    "@context":"https://schema.org",
    "@graph":[
      product,
      {
        "@type":"WebPage",
        "@id":canonical + "#webpage",
        "url":canonical,
        "name":title + " | أسواق سوريا",
        "description":meta,
        "inLanguage":"ar-SY",
        "isPartOf":{"@id":BASE + "/#website"},
        "mainEntity":{"@id":canonical + "#product"},
        ...(published ? {"datePublished":published} : {}),
        ...(modified ? {"dateModified":modified} : {})
      },
      {
        "@type":"BreadcrumbList",
        "itemListElement":[
          {"@type":"ListItem","position":1,"name":"الرئيسية","item":BASE + "/"},
          {"@type":"ListItem","position":2,"name":category,"item":BASE + "/#categories"},
          {"@type":"ListItem","position":3,"name":title,"item":canonical}
        ]
      }
    ]
  };

  const gallery = images.map((src,i)=>`<img src="${esc(src)}" alt="${esc(title)} - صورة ${i+1}" loading="lazy" decoding="async">`).join("");
  const contact = (phone ? `<a href="tel:${esc(phone)}">اتصال بصاحب الإعلان</a>` : "") +
    (whatsapp ? `<a href="https://wa.me/${esc(whatsapp)}" target="_blank" rel="noopener noreferrer">مراسلة واتساب</a>` : "");
  const html = `<!doctype html><html lang="ar" dir="rtl"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | ${esc(category)} في ${esc(area)} - أسواق سوريا</title>
<meta name="description" content="${esc(meta)}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="product"><meta property="og:locale" content="ar_SY"><meta property="og:site_name" content="أسواق سوريا">
<meta property="og:url" content="${esc(canonical)}"><meta property="og:title" content="${esc(title)} | أسواق سوريا">
<meta property="og:description" content="${esc(meta)}">
${image ? `<meta property="og:image" content="${esc(image)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${esc(image)}">` : '<meta name="twitter:card" content="summary">'}
<meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(meta)}">
<script type="application/ld+json">${jsonLd(schema)}</script>
<style>
*{box-sizing:border-box}body{margin:0;background:#f6faf7;color:#173b30;font-family:Tahoma,Arial,sans-serif;line-height:1.8}
.wrap{width:min(900px,calc(100% - 28px));margin:auto}header{padding:20px 0;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}
a{color:#075b43;text-decoration:none;font-weight:bold}.panel{background:#fff;border:1px solid #e3eee6;border-radius:22px;padding:clamp(16px,4vw,30px);margin:18px 0;box-shadow:0 8px 26px #173b300b}
h1{font-size:clamp(24px,5vw,36px);line-height:1.4;margin:8px 0 12px}.price{font-size:24px;color:#078263;font-weight:900;margin:12px 0}
.meta{color:#63796d;font-size:14px}.description{white-space:pre-wrap;overflow-wrap:anywhere;background:#f6faf7;padding:15px;border-radius:14px}
.gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:9px}.gallery img{width:100%;height:220px;object-fit:cover;border-radius:14px;background:#edf4ef}
.actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}.actions a,.back{display:inline-block;background:#075b43;color:#fff;padding:12px 16px;border-radius:12px}.actions a+a{background:#e8f5ed;color:#075b43}
footer{padding:24px 0;color:#71847b;font-size:13px}
</style></head><body><div class="wrap">
<header><a href="/">🛍️ أسواق سوريا</a><a href="/#latestAds">العودة إلى السوق ←</a></header>
<main class="panel">
<nav aria-label="مسار التنقل"><a href="/">الرئيسية</a> ← <a href="/#categories">${esc(category)}</a></nav>
<div class="meta">📍 ${esc(area)}${ad.type ? " • " + esc(ad.type) : ""}</div>
<h1>${esc(title)}</h1><div class="price">${esc(price(ad))}</div>
${images.length ? `<div class="gallery" aria-label="صور الإعلان">${gallery}</div>` : ""}
<h2>تفاصيل الإعلان</h2><div class="description">${esc(description || "لا يوجد وصف إضافي.")}</div>
<div class="actions">${contact || "<span>لا يوجد رقم تواصل مضاف.</span>"}</div>
</main>
<footer>© 2026 أسواق سوريا للبيع والشراء — <a href="/">تصفّح المزيد من الإعلانات</a></footer>
</div></body></html>`;

  return new Response(html,{headers:{
    "content-type":"text/html; charset=utf-8",
    "cache-control":"public, max-age=120, s-maxage=300, stale-while-revalidate=600",
    "x-content-type-options":"nosniff"
  }});
}
