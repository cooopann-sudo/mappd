import { COOKIE } from '../lib/access.js';
export default {
  fetch() {
    return new Response(JSON.stringify({ ok: true }), { headers: {
      'content-type': 'application/json', 'cache-control': 'no-store',
      'set-cookie': `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`
    } });
  }
};
