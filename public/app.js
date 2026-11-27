"use strict";
const $ = (s) => document.querySelector(s);
const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
const KIND = { rate: "요청이 너무 많습니다.", config: "서버 설정 미완료(관리자 확인 필요).", upstream: "외부 기관 서버 오류.", budget: "일일 한도 도달.", client: "입력 오류." };
async function call(url, opt) {
  try {
    const r = await fetch(url, opt); const d = await r.json().catch(() => ({}));
    if (!r.ok) return { fail: (d.error || "요청 실패") + " [" + (KIND[d.kind] || "오류 " + r.status) + "]" };
    return d;
  } catch { return { fail: "네트워크 연결 실패. 인터넷 상태를 확인하세요." }; }
}
function show(id, node) { const s = $(id); s.hidden = false; const b = s.querySelector(".body"); b.replaceChildren(node); }
function list(d, wf) {
  if (d.fail) return el("p", "err", d.fail);
  if (!d.items.length) return el("p", "meta", "검색 결과가 없습니다. 다른 단어로 다시 찾아보세요.");
  const ul = el("ul", "res");
  d.items.forEach((i) => {
    const li = el("li");
    if (i.url) { const a = el("a", "", i.title); a.href = i.url; a.target = "_blank"; a.rel = "noopener noreferrer"; li.append(a); } else li.append(el("strong", "", i.title));
    const m = [i.dept, i.date && "시행 " + i.date].filter(Boolean).join(" / ");
    if (m) li.append(el("p", "meta", m));
    if (wf && i.summary) li.append(el("p", "", i.summary));
    ul.append(li);
  });
  const w = el("div"); w.append(ul, el("p", "meta", "출처: " + d.source + " · 조회 " + new Date(d.fetchedAt).toLocaleString("ko-KR")));
  return w;
}
const TOPICS = [
 { k: /전세|월세|보증금|임대|집주인|계약갱신|세입자/, n: "주거·임대차", steps: ["계약서·확정일자·전입신고 여부를 먼저 확인하세요.", "집주인과 주고받은 문자·내용증명 등 증거를 모으세요.", "보증금 반환 문제는 임대차분쟁조정위원회·법률구조공단 상담을 받아보세요."], who: "대한법률구조공단 132 · 정부민원안내 110" },
 { k: /임금|월급|체불|퇴직금|해고|근로|알바|최저임금/, n: "근로·임금", steps: ["근로계약서, 급여 내역, 출퇴근 기록을 모으세요.", "사업주에게 서면(문자·내용증명)으로 지급을 요청하세요.", "해결이 안 되면 노동청 진정을 접수할 수 있습니다."], who: "고용노동부 상담 1350" },
 { k: /출산|육아|아동|양육|임신|보육|돌봄/, n: "출산·육아", steps: ["거주지 기준 지원금(지자체별 상이)을 확인하세요.", "복지로·정부24에서 신청 가능한 서비스를 조회하세요."], who: "보건복지상담센터 129 · 정부민원안내 110" },
 { k: /연금|기초연금|노령|노인|국민연금/, n: "연금·노후", steps: ["연령·소득 기준에 해당하는지 확인하세요.", "신청 창구(주민센터·국민연금공단)를 확인하세요."], who: "국민연금 1355 · 보건복지상담센터 129" },
 { k: /사기|대출|보이스피싱|금융|카드|보험/, n: "금융·사기 피해", steps: ["즉시 해당 금융회사에 지급정지를 요청하세요.", "경찰(112) 신고 후 피해 증빙을 보관하세요."], who: "금융감독원 1332 · 경찰 112" },
 { k: /환불|소비자|AS|배송|구매|쇼핑/, n: "소비자 분쟁", steps: ["주문·결제·대화 내역을 캡처해 보관하세요.", "판매자에게 환불 요청 후 거부되면 상담을 받으세요."], who: "한국소비자원 1372" }
];
function guide(q) {
  const t = TOPICS.find((x) => x.k.test(q));
  const w = el("div");
  if (!t) { w.append(el("p", "", "분류할 수 있는 주제를 찾지 못했습니다. 아래 법령·복지 검색 결과를 확인하거나 정부민원안내 110에 문의하세요.")); return w; }
  w.append(el("p", "", "분야: " + t.n));
  const ol = el("ol"); t.steps.forEach((x) => ol.append(el("li", "", x))); w.append(ol);
  w.append(el("p", "meta", "문의처: " + t.who));
  w.append(el("p", "meta", "일반 안내이며 개인 사정에 맞는 판단이 아닙니다. 중요한 사항은 담당 기관에 확인하세요."));
  return w;
}
function aiBox(q, law, wf) {
  const lines = [...(law.items || []).map((i) => "- 법령: " + i.title), ...(wf.items || []).map((i) => "- 복지: " + i.title)].join("\n");
  const prompt = "한국 거주자입니다. 아래 상황을 쉽게 설명하고, 해야 할 일과 문의 기관을 단계별로 알려주세요. 확실하지 않은 내용은 모른다고 말해주세요.\n\n상황: " + q + "\n\n참고 검색 결과:\n" + (lines || "(없음)");
  const w = el("div");
  w.append(el("p", "meta", "개인 질문을 서버에 보내지 않고, 사용 중인 AI에 붙여넣을 질문문을 만들어 드립니다."));
  const ta = el("textarea"); ta.readOnly = true; ta.rows = 7; ta.value = prompt; ta.setAttribute("aria-label", "AI에 붙여넣을 질문문"); w.append(ta);
  const r = el("div", "chips");
  const cp = el("button", "btn", "질문문 복사"); cp.type = "button";
  cp.addEventListener("click", async () => { try { await navigator.clipboard.writeText(prompt); } catch { ta.select(); document.execCommand("copy"); } $("#live").textContent = "복사했습니다."; cp.textContent = "복사됨"; });
  r.append(cp);
  [["ChatGPT", "https://chatgpt.com/"], ["Gemini", "https://gemini.google.com/"], ["Claude", "https://claude.ai/"]].forEach(([n, u]) => { const a = el("a", "chip", n + " 열기"); a.href = u; a.target = "_blank"; a.rel = "noopener noreferrer"; r.append(a); });
  w.append(r); return w;
}
function lawView(d, q) {
  if (!d.fail && d.items && d.items.length) return list(d, false);
  const w = el("div");
  w.append(el("p", "", d.fail ? "법령 자동 조회를 지금은 쓸 수 없습니다. 아래에서 직접 찾아보세요." : "자동 검색 결과가 없습니다. 아래에서 직접 찾아보세요."));
  const r = el("div", "chips");
  [["국가법령정보센터에서 찾기", "https://www.google.com/search?q=" + encodeURIComponent("site:law.go.kr " + q)],
   ["쉬운 생활법령 찾기", "https://www.google.com/search?q=" + encodeURIComponent("site:easylaw.go.kr " + q)]].forEach(([n, u]) => { const a = el("a", "chip", n); a.href = u; a.target = "_blank"; a.rel = "noopener noreferrer"; r.append(a); });
  w.append(r);
  if (d.fail) w.append(el("p", "meta", "(사유: " + d.fail + ")"));
  return w;
}
async function run(q) {
  q = q.trim(); if (!q) return;
  $("#live").textContent = "검색 중입니다.";
  show("#ai", guide(q));
  ["#law", "#wf"].forEach((i) => show(i, el("p", "loading", "불러오는 중…")));
  const enc = encodeURIComponent(q);
  const [law, wf] = await Promise.all([call("/.netlify/functions/law?q=" + enc), call("/.netlify/functions/welfare?q=" + enc)]);
  show("#law", lawView(law, q)); show("#wf", list(wf, true));
  $("#ai").querySelector(".body").append(aiBox(q, law, wf));
  $("#live").textContent = "검색이 끝났습니다.";
}
$("#f").addEventListener("submit", (e) => { e.preventDefault(); run($("#q").value); });
document.querySelectorAll(".tile").forEach((c) => c.addEventListener("click", () => { $("#q").value = c.dataset.q; run(c.dataset.q); $("#ai").scrollIntoView({ behavior: "smooth", block: "start" }); }));
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
