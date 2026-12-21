// 모든 페이지 요청 앞에서 입장 코드 확인. 통과한 기기만 앱(index.html)을 받습니다.
import { next } from '@vercel/functions';
import { checkAccess, isAdmin } from './lib/access.js';
import { gateHtml } from './lib/gate.js';

export const config = {
  matcher: ['/((?!api/|admin|manifest\\.webmanifest|icon\\.svg|favicon).*)']
};

export default async function middleware(request) {
  let state;
  try { state = await checkAccess(request); } catch (e) { state = 'error'; }
  if (state === 'ok') return next();
  try { if (await isAdmin(request)) return next(); } catch (e) {}   // 관리자는 코드 없이 통과(서비스를 닫아도)
  return new Response(gateHtml(state), {
    status: state === 'code' ? 401 : 503,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }
  });
}
