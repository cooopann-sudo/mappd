// 설정 상태 확인용 (비밀값은 내보내지 않음)
import { adminReady, envCodes } from '../lib/access.js';
import { hasStore } from '../lib/store.js';
export default {
  fetch() {
    return new Response(JSON.stringify({ admin: adminReady(), store: hasStore(), envCodes: envCodes().length > 0 }), {
      headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }
    });
  }
};
