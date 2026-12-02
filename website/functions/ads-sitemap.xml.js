const PROJECT = "souq-al-qalamoun";
const BASE = "https://aswaq-syria.pages.dev";
function value(v) {
  if (!v || typeof v !== "object") return v ?? "";
  if ("stringValue" in v) return v.stringValue;
  if ("timestampValue" in v) return v.timestampValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return Number(v.doubleValue);
  return "";
}
export async function onRequestGet() {
  const endpoint = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents:runQuery`;
  const query = {structuredQuery:{
    from:[{collectionId:"ads"}],
    where:{fieldFilter:{field:{fieldPath:"status"},op:"EQUAL",value:{stringValue:"approved"}}},
    orderBy:[{field:{fieldPath:"createdAt"},direction:"DESCENDING"}],
    limit:1000
  }};
  let response;
  try { response = await fetch(endpoint,{method:"POST",headers:{"content-type":"application/json",Accept:"application/json"},body:JSON.stringify(query)}); }
  catch { return new Response("Sitemap temporarily unavailable",{status:503}); }
  if (!response.ok) return new Response("Sitemap temporarily unavailable",{status:503});
  const rows = await response.json();
  const urls = [];
  for (const row of rows) {
    const doc = row.document;
    if (!doc) continue;
    const f = doc.fields || {};
    if (value(f.status) !== "approved" || !String(value(f.title) || "").trim()) continue;
    const id = doc.name.split("/").pop();
    if (!/^[A-Za-z0-9_-]{5,150}$/.test(id)) continue;
    const stamp = value(f.updatedAt) || value(f.createdAt);
    const lastmod = stamp && !Number.isNaN(Date.parse(stamp)) ? `<lastmod>${new Date(stamp).toISOString().slice(0,10)}</lastmod>` : "";
    urls.push(`<url><loc>${BASE}/ad/${encodeURIComponent(id)}</loc>${lastmod}<changefreq>weekly</changefreq><priority>0.7</priority></url>`);
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>`;
  return new Response(xml,{headers:{"content-type":"application/xml; charset=utf-8","cache-control":"public, max-age=300, s-maxage=600","x-content-type-options":"nosniff"}});
}
