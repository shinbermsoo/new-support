const L = require("./_lib");
exports.handler = async (e) => {
  if (e.httpMethod !== "GET" || !L.sameOrigin(e)) return L.json(403, { error: "forbidden", kind: "client" });
  if (!L.limit("law:" + L.ip(e), 20, 60000)) return L.json(429, { error: "요청이 너무 많습니다. 잠시 후 다시 시도하세요.", kind: "rate" });
  const q = L.cleanQ(e.queryStringParameters?.q);
  if (!q) return L.json(400, { error: "검색어가 비어 있습니다.", kind: "client" });
  const OC = process.env.LAW_OC;
  if (!OC) return L.json(503, { error: "법령 API 키(LAW_OC)가 서버에 설정되지 않았습니다.", kind: "config" });
  try {
    const data = await L.cached("law:" + q, 3600e3, async () => {
      const u = `https://www.law.go.kr/DRF/lawSearch.do?OC=${encodeURIComponent(OC)}&target=law&type=JSON&display=8&query=${encodeURIComponent(q)}`;
      const r = await fetch(u, { signal: AbortSignal.timeout(8000) });
      if (!r.ok) throw new Error("upstream " + r.status);
      return r.json();
    });
    let rows = data?.LawSearch?.law || [];
    if (!Array.isArray(rows)) rows = [rows];
    const items = rows.map((x) => ({
      title: String(x["법령명한글"] || ""), dept: String(x["소관부처명"] || ""), date: String(x["시행일자"] || ""),
      url: x["법령상세링크"] ? "https://www.law.go.kr" + String(x["법령상세링크"]).replace(/^(?!\/)/, "/") : ""
    })).filter((x) => x.title);
    return L.json(200, { items, source: "법제처 국가법령정보센터", fetchedAt: new Date().toISOString() });
  } catch (err) {
    return L.json(502, { error: "법령 서버 응답 실패(외부 API 오류)", kind: "upstream" });
  }
};
