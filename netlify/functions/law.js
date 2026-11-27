const L = require("./_lib");
const fail = (msg) => Object.assign(new Error("law"), { msg });
async function one(OC, word) {
  const u = `https://www.law.go.kr/DRF/lawSearch.do?OC=${encodeURIComponent(OC)}&target=law&type=JSON&display=8&query=${encodeURIComponent(word)}`;
  const r = await fetch(u, { signal: AbortSignal.timeout(8000) });
  const t = await r.text();
  let d; try { d = JSON.parse(t); } catch { throw fail("법제처가 JSON이 아닌 응답을 보냈습니다. OC 값 또는 서버 IP 등록(접근 허용)을 확인하세요."); }
  if (!d.LawSearch) throw fail("법제처 오류: " + String(d.result || d.msg || "사용자 정보 검증 실패(OC·IP 확인)").slice(0, 120));
  let rows = d.LawSearch.law || [];
  if (!Array.isArray(rows)) rows = [rows];
  return rows.map((x) => ({
    title: String(x["법령명한글"] || ""), dept: String(x["소관부처명"] || ""), date: String(x["시행일자"] || ""),
    url: x["법령상세링크"] ? "https://www.law.go.kr" + String(x["법령상세링크"]).replace(/^(?!\/)/, "/") : ""
  })).filter((x) => x.title);
}
exports.handler = async (e) => {
  if (e.httpMethod !== "GET" || !L.sameOrigin(e)) return L.json(403, { error: "forbidden", kind: "client" });
  if (!L.limit("law:" + L.ip(e), 20, 60000)) return L.json(429, { error: "요청이 너무 많습니다. 잠시 후 다시 시도하세요.", kind: "rate" });
  const q = L.cleanQ(e.queryStringParameters?.q);
  if (!q) return L.json(400, { error: "검색어가 비어 있습니다.", kind: "client" });
  const OC = String(process.env.LAW_OC || "").trim().split("@")[0];
  if (!OC) return L.json(503, { error: "법령 API 키(LAW_OC)가 서버에 설정되지 않았습니다.", kind: "config" });
  try {
    const items = await L.cached("law2:" + q, 3600e3, async () => {
      const words = [q, ...q.split(/\s+/).filter((w) => w.length > 1 && w !== q)].slice(0, 3);
      const seen = new Set(), out = [];
      for (const w of words) { for (const i of await one(OC, w)) if (!seen.has(i.title)) { seen.add(i.title); out.push(i); } if (out.length >= 8) break; }
      return out.slice(0, 8);
    });
    return L.json(200, { items, source: "법제처 국가법령정보센터", fetchedAt: new Date().toISOString() });
  } catch (err) {
    return L.json(502, { error: err.msg || "법령 서버에 연결하지 못했습니다.", kind: "upstream" });
  }
};
