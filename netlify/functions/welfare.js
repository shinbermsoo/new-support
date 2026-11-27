const L = require("./_lib");
const tag = (s, t) => { const m = s.match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`)); return m ? m[1].replace(/<!\[CDATA\[|\]\]>/g, "").trim() : ""; };
exports.handler = async (e) => {
  if (e.httpMethod !== "GET" || !L.sameOrigin(e)) return L.json(403, { error: "forbidden", kind: "client" });
  if (!L.limit("wf:" + L.ip(e), 20, 60000)) return L.json(429, { error: "요청이 너무 많습니다. 잠시 후 다시 시도하세요.", kind: "rate" });
  const q = L.cleanQ(e.queryStringParameters?.q);
  if (!q) return L.json(400, { error: "검색어가 비어 있습니다.", kind: "client" });
  const KEY = process.env.DATA_GO_KR_KEY;
  if (!KEY) return L.json(503, { error: "공공데이터포털 키(DATA_GO_KR_KEY)가 서버에 설정되지 않았습니다.", kind: "config" });
  try {
    const xml = await L.cached("wf:" + q, 3600e3, async () => {
      const u = `https://apis.data.go.kr/B554287/NationalWelfareInformationsV001/NationalWelfarelistV001?serviceKey=${encodeURIComponent(KEY)}&callTp=L&pageNo=1&numOfRows=8&srchKeyCode=003&searchWrd=${encodeURIComponent(q)}`;
      const r = await fetch(u, { signal: AbortSignal.timeout(8000) });
      if (!r.ok) throw new Error("upstream " + r.status);
      return r.text();
    });
    const items = (xml.match(/<servList>[\s\S]*?<\/servList>/g) || []).map((b) => ({
      title: tag(b, "servNm"), dept: tag(b, "jurMnofNm"), summary: tag(b, "servDgst"), url: tag(b, "servDtlLink")
    })).filter((x) => x.title && (!x.url || /^https:\/\//.test(x.url)));
    return L.json(200, { items, source: "복지로 중앙부처복지서비스", fetchedAt: new Date().toISOString() });
  } catch (err) {
    return L.json(502, { error: "복지 서버 응답 실패(외부 API 오류)", kind: "upstream" });
  }
};
