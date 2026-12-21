import { configured, login, rateLimited, resetLimit, clientIp, COOKIE } from '../lib/access.js';
const json = (obj, status = 200, headers = {}) =>
  new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });

export default {
  async fetch(request) {
    if (request.method !== 'POST') return json({ ok: false, message: 'POST only' }, 405);
    if (!configured()) return json({ ok: false, message: '아직 관리자 설정이 끝나지 않았어요.' }, 503);
    const ip = clientIp(request);
    if (await rateLimited('gate', ip, 15)) return json({ ok: false, message: '너무 여러 번 틀렸어요. 10분 뒤에 다시 시도해 주세요.' }, 429);
    let body = {};
    try { body = await request.json(); } catch {}
    const r = await login(body.code, request);
    if (!r.ok) {
      await new Promise(res => setTimeout(res, 700));
      return json({ ok: false, message: r.reason === 'expired' ? '사용 기간이 끝난 코드예요. 관리자에게 새 코드를 받아 주세요.' : '코드가 맞지 않아요. 관리자에게 받은 코드를 다시 확인해 주세요.' }, 401);
    }
    await resetLimit('gate', ip);
    return json({ ok: true }, 200, { 'set-cookie': `${COOKIE}=${encodeURIComponent(r.cookie)}; Path=/; Max-Age=${r.maxAge}; HttpOnly; Secure; SameSite=Lax` });
  }
};
