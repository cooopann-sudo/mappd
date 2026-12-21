// 입장 코드·세션·관리자 인증 (서버 전용)
// 코드 저장: Upstash Redis (관리자 페이지에서 관리) + 선택: 환경변수 ACCESS_CODE (쉼표 구분, 관리자 페이지에서 못 지움)
import { hasStore, pipeline, redis } from './store.js';
export { hasStore };
const enc = new TextEncoder();
const env = k => (globalThis.process?.env?.[k] || '').trim();
export const COOKIE = 'eodiya_access';
export const ADMIN_COOKIE = 'eodiya_admin';
export const SESSION_DAYS = 90;
export const K = { codes: 'eodiya:codes', uses: 'eodiya:uses', last: 'eodiya:last', logins: 'eodiya:logins', ver: 'eodiya:ver', closed: 'eodiya:closed' };

export const normalize = c => String(c || '').trim().replace(/[\s-]/g, '').toUpperCase();
export const validCode = c => /^[0-9A-Z]{4,12}$/.test(c);
export const envCodes = () => env('ACCESS_CODE').split(',').map(normalize).filter(validCode);
export const adminPassword = () => { const p = env('ADMIN_PASSWORD'); return p.length >= 6 ? p : null; };
export const adminId = () => { const i = env('ADMIN_ID'); return i.length >= 2 ? i : null; };
export const adminReady = () => !!(adminId() && adminPassword());
export const configured = () => adminReady() || envCodes().length > 0;

async function sha(m) { return new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(m))); }
async function hmac(m) {
  const k = await crypto.subtle.importKey('raw', await sha('eodiya-v3|' + (adminPassword() || '') + '|' + envCodes().join(',')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(m)));
}
function eq(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; }
const b64u = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), c => c.charCodeAt(0)); };
async function sign(kind, obj) { const p = b64u(enc.encode(JSON.stringify(obj))); return `${p}.${b64u(await hmac(kind + '|' + p))}`; }
async function unsign(kind, v) {
  if (!v || !v.includes('.')) return null;
  const [p, s] = v.split('.');
  try { if (!eq(unb64u(s), await hmac(kind + '|' + p))) return null; return JSON.parse(new TextDecoder().decode(unb64u(p))); } catch { return null; }
}
export function readCookie(req, name) {
  const h = req.headers.get('cookie') || '';
  for (const part of h.split(/;\s*/)) { const i = part.indexOf('='); if (i > 0 && part.slice(0, i) === name) return decodeURIComponent(part.slice(i + 1)); }
  return null;
}
export const clientIp = req => (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown';

/* 시도 횟수 제한 (저장소가 있을 때만) */
export async function rateLimited(kind, ip, max, windowSec = 600) {
  if (!hasStore()) return false;
  const key = `eodiya:rl:${kind}:${ip}`;
  const [n] = await pipeline([['INCR', key], ['EXPIRE', key, windowSec, 'NX']]);
  return n > max;
}
export async function resetLimit(kind, ip) { if (hasStore()) await redis('DEL', `eodiya:rl:${kind}:${ip}`); }

/* 코드 조회: { code, memo, expires, env } | null */
export async function getCode(code) {
  if (!validCode(code)) return null;
  if (envCodes().includes(code)) return { code, memo: '환경변수 코드', expires: 0, env: true };
  if (!hasStore()) return null;
  const raw = await redis('HGET', K.codes, code);
  return raw ? { code, ...JSON.parse(raw) } : null;
}
const alive = c => c && (!c.expires || Date.now() < c.expires);

/* 입장: 성공하면 쿠키 값 */
export async function login(input, req) {
  const code = normalize(input);
  const c = await getCode(code);
  if (!alive(c)) return { ok: false, reason: c ? 'expired' : 'wrong' };
  let ver = 0;
  if (hasStore()) {
    const ua = req.headers.get('user-agent') || '';
    const device = /iPhone|iPad/.test(ua) ? '아이폰' : /Android/.test(ua) ? '안드로이드' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : '기타';
    const res = await pipeline([
      ['HINCRBY', K.uses, code, 1], ['HSET', K.last, code, Date.now()],
      ['LPUSH', K.logins, JSON.stringify({ code, memo: c.memo || '', at: Date.now(), device })], ['LTRIM', K.logins, 0, 99],
      ['GET', K.ver]
    ]);
    ver = +res[4] || 0;
  }
  const e = Date.now() + SESSION_DAYS * 86400000;
  return { ok: true, cookie: await sign('s', { c: code, v: ver, e }), maxAge: SESSION_DAYS * 86400 };
}

/* 페이지 요청마다: 'ok' | 'code' | 'closed' | 'unconfigured' */
export async function checkAccess(req) {
  if (!configured()) return 'unconfigured';
  let closed = false, ver = 0, stored = null;
  const s = await unsign('s', readCookie(req, COOKIE));
  if (hasStore()) {
    const res = await pipeline([['GET', K.closed], ['GET', K.ver], ['HGET', K.codes, s ? s.c : '_']]);
    closed = res[0] === '1'; ver = +res[1] || 0; stored = res[2];
  }
  if (closed) return 'closed';
  if (!s || Date.now() > s.e || (s.v || 0) !== ver) return 'code';
  const c = envCodes().includes(s.c) ? { expires: 0 } : stored ? JSON.parse(stored) : null;
  return alive(c) ? 'ok' : 'code';
}

/* 관리자 */
export async function adminLogin(id, pw) {
  const p = adminPassword(), i = adminId();
  if (!p || !i || typeof pw !== 'string' || typeof id !== 'string') return null;
  const okId = eq(await sha('cmp|' + i.toLowerCase()), await sha('cmp|' + id.trim().toLowerCase()));
  const okPw = eq(await sha('cmp|' + p), await sha('cmp|' + pw.trim()));
  if (!okId || !okPw) return { fail: !okId ? 'id' : 'pw' };   // 임시: 원인 확인용
  return sign('a', { a: 1, e: Date.now() + 12 * 3600000 });
}
export async function isAdmin(req) {
  if (!adminReady()) return false;
  const a = await unsign('a', readCookie(req, ADMIN_COOKIE));
  return !!(a && a.a === 1 && Date.now() < a.e);
}
