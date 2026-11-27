// 공통: 요청 제한, 캐시, 응답 헬퍼. 주의: 서버리스 인스턴스별 메모리 기반(완전한 전역 제한 아님)
const buckets = new Map();
const cache = new Map();
const H = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" };
exports.json = (code, obj) => ({ statusCode: code, headers: H, body: JSON.stringify(obj) });
exports.ip = (e) => e.headers["x-nf-client-connection-ip"] || (e.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
exports.limit = (key, max, windowMs) => {
  const now = Date.now(); const b = (buckets.get(key) || []).filter((t) => now - t < windowMs);
  if (b.length >= max) { buckets.set(key, b); return false; }
  b.push(now); buckets.set(key, b);
  if (buckets.size > 5000) buckets.clear();
  return true;
};
exports.cached = async (key, ttlMs, fn) => {
  const c = cache.get(key); if (c && Date.now() - c.t < ttlMs) return c.v;
  const v = await fn(); cache.set(key, { t: Date.now(), v });
  if (cache.size > 500) cache.clear();
  return v;
};
exports.cleanQ = (q) => String(q || "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, 200);
exports.sameOrigin = (e) => { const o = e.headers.origin; if (!o) return true; try { return new URL(o).host === e.headers.host; } catch { return false; } };
