const L = require("./_lib");
const tag = (s, t) => { const m = s.match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`)); return m ? m[1].replace(/<!\[CDATA\[|\]\]>/g, "").trim() : ""; };
const ERR = { "20": "복지 API 활용신청이 승인되지 않았거나 권한이 없습니다.", "30": "인증키가 등록되지 않았거나 틀렸습니다(Decoding 키인지 확인).", "31": "인증키 사용 기한이 만료되었습니다.", "22": "일일 호출 한도를 초과했습니다.", "23": "짧은 시간에 호출이 많았습니다. 잠시 후 다시 시도하세요.", "29": "차단된 IP입니다.", "10": "요청 값이 올바르지 않습니다.", "12": "API 주소가 폐기되었거나 틀립니다." };
const fail = (msg) => Object.assign(new Error("wf"), { msg });
async function one(KEY, word, code) {
  const u = `https://apis.data.go.kr/B554287/NationalWelfareInformationsV001/NationalWelfarelistV001?serviceKey=${encodeURIComponent(KEY)}&callTp=L&pageNo=1&numOfRows=8&srchKeyCode=${code}&searchWrd=${encodeURIComponent(word)}`;
  const r = await fetch(u, { signal: AbortSignal.timeout(8000) });
  const xml = await r.text();
  const gw = tag(xml, "returnReasonCode");
  if (gw && gw !== "00") throw fail(ERR[gw] || "공공데이터포털 오류코드 " + gw);
  const rc = tag(xml, "resultCode");
  const rm = tag(xml, "resultMessage");
  if (/NO DATA/i.test(rm)) return [];
  if (rc && rc !== "0" && rc !== "00") throw fail("복지 서버 오류: " + (rm || rc));
  if (!r.ok) throw fail("복지 서버 응답 실패(HTTP " + r.status + ")");
  if (!/<servList>|<wantedList>|<totalCount>/.test(xml)) throw fail("복지 서버 응답 형식이 예상과 다릅니다(필드 확인 필요).");
  return (xml.match(/<servList>[\s\S]*?<\/servList>/g) || []).map((b) => ({
    title: tag(b, "servNm"), dept: tag(b, "jurMnofNm"), summary: tag(b, "servDgst"), url: tag(b, "servDtlLink")
  })).filter((x) => x.title && (!x.url || /^https:\/\//.test(x.url)));
}
exports.handler = async (e) => {
  if (e.httpMethod !== "GET" || !L.sameOrigin(e)) return L.json(403, { error: "forbidden", kind: "client" });
  if (!L.limit("wf:" + L.ip(e), 20, 60000)) return L.json(429, { error: "요청이 너무 많습니다. 잠시 후 다시 시도하세요.", kind: "rate" });
  const q = L.cleanQ(e.queryStringParameters?.q);
  if (!q) return L.json(400, { error: "검색어가 비어 있습니다.", kind: "client" });
  const KEY = process.env.DATA_GO_KR_KEY;
  if (!KEY) return L.json(503, { error: "공공데이터포털 키(DATA_GO_KR_KEY)가 서버에 설정되지 않았습니다.", kind: "config" });
  try {
    const items = await L.cached("wf2:" + q, 3600e3, async () => {
      const words = [q, ...q.split(/\s+/).filter((w) => w.length > 1 && w !== q)].slice(0, 3);
      for (const code of ["003", "001"]) for (const w of words) { const r = await one(KEY, w, code); if (r.length) return r; }
      return [];
    });
    return L.json(200, { items, source: "복지로 중앙부처복지서비스", fetchedAt: new Date().toISOString() });
  } catch (err) {
    return L.json(502, { error: err.msg || "복지 서버에 연결하지 못했습니다.", kind: "upstream" });
  }
};
