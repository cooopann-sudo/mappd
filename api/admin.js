import { hasStore, pipeline, redis } from '../lib/store.js';
import { K, ADMIN_COOKIE, adminReady, adminLogin, isAdmin, envCodes, normalize, validCode, rateLimited, resetLimit, clientIp } from '../lib/access.js';
const json = (obj, status = 200, headers = {}) =>
  new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
const cookie = (v, age) => `${ADMIN_COOKIE}=${v}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Strict`;
const needStore = () => json({ ok: false, message: '저장소(Upstash Redis)가 아직 연결되지 않았어요.' }, 503);

export default {
  async fetch(request) {
    if (request.method !== 'POST') return json({ ok: false, message: 'POST only' }, 405);
    let b = {}; try { b = await request.json(); } catch {}
    const ip = clientIp(request);

    if (b.action === 'login') {
      if (!adminReady()) return json({ ok: false, message: '관리자 계정이 아직 설정되지 않았어요. (Vercel 환경변수 ADMIN_ID, ADMIN_PASSWORD)' }, 503);
      if (await rateLimited('admin', ip, 10)) return json({ ok: false, message: '너무 여러 번 틀렸어요. 10분 뒤에 다시 시도해 주세요.' }, 429);
      const v = await adminLogin(b.id, b.password);
      if (!v || typeof v === 'object') {
        await new Promise(r => setTimeout(r, 800));
        const why = v && v.fail === 'id' ? '아이디가 맞지 않아요.' : v && v.fail === 'pw' ? '아이디는 맞는데 비밀번호가 맞지 않아요.' : '아이디 또는 비밀번호가 맞지 않아요.';
        return json({ ok: false, message: why, got: { idLen: String(b.id || '').trim().length, pwLen: String(b.password || '').trim().length } }, 401);
      }
      await resetLimit('admin', ip);
      return json({ ok: true }, 200, { 'set-cookie': cookie(encodeURIComponent(v), 12 * 3600) });
    }
    if (b.action === 'logout') return json({ ok: true }, 200, { 'set-cookie': cookie('', 0) });
    if (!(await isAdmin(request))) return json({ ok: false, auth: false, message: '다시 로그인해 주세요.' }, 401);

    if (b.action === 'state') {
      const out = { ok: true, store: hasStore(), closed: false, codes: envCodes().map(code => ({ code, memo: '환경변수 코드', env: true, expires: 0 })), logins: [] };
      if (!hasStore()) return json(out);
      const [codes, uses, last, logins, closed] = await pipeline([['HGETALL', K.codes], ['HGETALL', K.uses], ['HGETALL', K.last], ['LRANGE', K.logins, 0, 49], ['GET', K.closed]]);
      const map = a => { const o = {}; for (let i = 0; i < (a || []).length; i += 2) o[a[i]] = a[i + 1]; return o; };
      const U = map(uses), L = map(last), C = map(codes);
      out.codes = out.codes.concat(Object.entries(C).map(([code, v]) => ({ code, ...JSON.parse(v) })))
        .map(c => ({ ...c, uses: +U[c.code] || 0, last: +L[c.code] || 0 }))
        .sort((a, b) => (b.created || 0) - (a.created || 0));
      out.logins = (logins || []).map(s => JSON.parse(s));
      out.closed = closed === '1';
      return json(out);
    }
    if (!hasStore()) return needStore();

    if (b.action === 'add') {
      let code = normalize(b.code);
      if (code) {
        if (!validCode(code)) return json({ ok: false, message: '코드는 숫자나 영문 4~12자로 정해 주세요.' }, 400);
        if (envCodes().includes(code) || await redis('HEXISTS', K.codes, code)) return json({ ok: false, message: '이미 있는 코드예요.' }, 409);
      } else {
        const digits = [4, 6, 8].includes(+b.digits) ? +b.digits : 6;
        for (let i = 0; i < 20 && !code; i++) {
          const n = crypto.getRandomValues(new Uint32Array(1))[0] % 10 ** digits;
          const c = String(n).padStart(digits, '0');
          if (!(await redis('HEXISTS', K.codes, c))) code = c;
        }
      }
      const days = [0, 1, 7, 30, 90].includes(+b.days) ? +b.days : 0;
      const rec = { memo: String(b.memo || '').slice(0, 30), created: Date.now(), expires: days ? Date.now() + days * 86400000 : 0 };
      await redis('HSET', K.codes, code, JSON.stringify(rec));
      return json({ ok: true, code });
    }
    if (b.action === 'remove') {
      const code = normalize(b.code);
      await pipeline([['HDEL', K.codes, code], ['HDEL', K.uses, code], ['HDEL', K.last, code]]);
      return json({ ok: true });
    }
    if (b.action === 'setClosed') { await redis('SET', K.closed, b.closed ? '1' : '0'); return json({ ok: true }); }
    if (b.action === 'logoutAll') { await redis('INCR', K.ver); return json({ ok: true }); }
    return json({ ok: false, message: 'unknown action' }, 400);
  }
};
