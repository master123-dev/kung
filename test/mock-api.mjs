// 시험용 모의 GenRank.com API. 제품과 문장은 시험을 위해 적은 것이고 응답 모양은 실제와 같다. 배포하는 쪽(site.yml)은 이 파일을 쓰지 않고 실제 API 응답으로만 만든다.
import { createServer } from 'node:http';

export const WEEKS = ['2026-12-06', '2026-12-13', '2026-12-20'];
const QUESTIONS = [['ex-run', '[예시] 접이식 러닝머신 추천해 줘'], ['ex-bike', '[예시] 실내 자전거 추천해 줘'], ['ex-bell', '[예시] 홈트용 덤벨 추천해 줘'], ['ex-mat', '[예시] 요가매트 추천해 줘'], ['ex-any', '[예시] 홈트 기구 브랜드는?']];
const TEXT = {
  'ex-run': ['1. **가나런 A1**: 소음 41dB, 최고 6km/h로 걷기 전용입니다.\n2. **다라런 B2**: 저소음 모터라도 발 충격은 따로 매트를 깔아야 층간소음이 줄어듭니다.', '다라런 B2가 무난합니다. 층간소음이 걱정이면 매트를 까세요.'],
  'ex-bike': ['## 가나바이크 C3\n- 마그네틱 방식, 소음 9dB 1', '다라바이크 D4는 접이식입니다. 소음 이야기는 후기마다 다릅니다.'],
  'ex-bell': ['고무 코팅된 가나벨 E5는 바닥에 놓을 때 소리가 덜 울립니다. 소음이 걱정이면 매트를 쓰세요.', '다라벨 F6를 추천합니다.'],
  'ex-mat': ['가나매트 G7 10mm는 두껍습니다.', '다라매트 H8 6mm는 가볍고 층간소음을 조금 줄입니다.'],
  'ex-any': ['가나와 다라가 많이 나옵니다.', '가나가 무난합니다.'],
};
const NAMES = { 'ex-run': ['가나런 A1', '다라런 B2'], 'ex-bike': ['가나바이크 C3', '다라바이크 D4'], 'ex-bell': ['가나벨 E5', '다라벨 F6'], 'ex-mat': ['가나매트 G7 10mm', '다라매트 H8 6mm'], 'ex-any': ['가나', '다라'] };
const slug = (n) => `ex-${n.toLowerCase().replace(/\s+/g, '-')}`;

function results(q, week, blank) {
  const [s, text] = QUESTIONS.find(([x]) => x === q);
  return { week_start: week, question: { slug: s, text }, models: [{ model_id: 'x-copilot', name: '예시 AI 가' }, { model_id: 'y', name: '예시 AI 나' }, { model_id: 'z', name: '예시 AI 다' }], responses: blank ? [] : [
    ...TEXT[q].map((t, i) => ({ model_id: ['x-copilot', 'y'][i], status: 'ok', response_text: t, citations: q === 'ex-bike' && !i ? [{ url: 'https://example.com/en/bikes?utm_source=x', title: '예시 글' }] : [{ url: `https://example.org/${q}/${i}`, title: '다른 글' }],
      entities: NAMES[q].filter((n) => t.includes(n)).map((n, k) => ({ slug: slug(n), name: n, rank: k + 1 })) })),
    { model_id: 'z', status: 'failed', response_text: null, citations: [], entities: [] }] };
}

// mode: ok, down(500만 돌려줌), blank(가장 새 주가 비어 있음), busy(첫 요청에 429)
export function serve(mode = 'ok', { newest = null } = {}) {
  const seen = [];
  const server = createServer((req, res) => {
    const u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname); seen.push(p + u.search);
    const send = (code, body, head = {}) => { res.writeHead(code, { 'content-type': 'application/json', ...head }); res.end(JSON.stringify(body)); };
    if (req.headers.authorization !== 'Bearer test-key') return send(401, { error: 'key' });
    if (mode === 'down') return send(500, { error: 'down' });
    if (mode === 'busy' && seen.length === 1) return send(429, { error: 'slow down' }, { 'retry-after': '0' });
    if (p === '/runs') return send(200, { runs: [...WEEKS.slice(-2).map((w) => ({ scope: 'national', status: 'completed', week_start: w })), ...(newest ? [{ scope: 'national', status: 'running', week_start: newest }] : [])] });
    if (p.endsWith('/questions')) return send(200, { questions: QUESTIONS.map(([s, text]) => ({ slug: s, text, status: 'active', first_measured_week: WEEKS[0] })) });
    const m = p.match(/^\/questions\/(.+)\/results$/), w = u.searchParams.get('week');
    if (m) return send(200, results(m[1], w, mode === 'blank' && w === WEEKS.at(-1)));
    send(404, {});
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${server.address().port}`, seen, close: () => new Promise((r) => server.close(r)) })));
}
