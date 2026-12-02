const PROJECT = "souq-al-qalamoun";
const BASE = "https://aswaq-syria.pages.dev";

function value(v) {
  if (!v || typeof v !== "object") return v ?? "";
  if ("stringValue" in v) return v.stringValue;
  if ("timestampValue" in v) return v.timestampValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return Number(v.doubleValue);
  if ("booleanValue" in v) return v.booleanValue;
  return "";
}

function xmlEscape(input) {
  return String(input).replace(/[&<>"']/g, ch => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&apos;"
  }[ch]));
}

export async function onRequestGet() {
  const base = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/ads`;
  const docs = [];
  let pageToken = "";

  // Use the standard listDocuments endpoint instead of runQuery. This avoids
  // composite-index/orderBy failures and filters approved ads in this function.
  try {
    for (let page = 0; page < 10; page++) {
      const url = new URL(base);
      url.searchParams.set("pageSize", "1000");
      if (pageToken) url.searchParams.set("pageToken", pageToken);
      const response = await fetch(url.toString(), {headers:{Accept:"application/json"}});
      if (!response.ok) {
        return new Response(`Sitemap unavailable (Firestore HTTP ${response.status})`, {
          status:503,
          headers:{"content-type":"text/plain; charset=utf-8","X-Sitemap-Firestore-Status":String(response.status)}
        });
      }
      const payload = await response.json();
      docs.push(...(payload.documents || []));
      pageToken = payload.nextPageToken || "";
      if (!pageToken) break;
    }
  } catch {
    return new Response("Sitemap unavailable (Firestore connection error)", {
      status:503,
      headers:{"content-type":"text/plain; charset=utf-8"}
    });
  }

  const urls = [];
  for (const doc of docs) {
    const f = doc.fields || {};
    if (value(f.status) !== "approved" || !String(value(f.title) || "").trim()) continue;
    const id = (doc.name || "").split("/").pop();
    if (!/^[A-Za-z0-9_-]{5,150}$/.test(id)) continue;
    const stamp = value(f.updatedAt) || value(f.createdAt);
    const parsed = stamp ? Date.parse(stamp) : NaN;
    const lastmod = Number.isNaN(parsed) ? "" : `<lastmod>${new Date(parsed).toISOString().slice(0,10)}</lastmod>`;
    urls.push(`<url><loc>${BASE}/ad/${encodeURIComponent(id)}</loc>${lastmod}<changefreq>weekly</changefreq><priority>0.7</priority></url>`);
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>`;
  return new Response(xml, {
    headers:{
      "content-type":"application/xml; charset=utf-8",
      "cache-control":"public, max-age=300, s-maxage=600",
      "x-content-type-options":"nosniff"
    }
  });
}
