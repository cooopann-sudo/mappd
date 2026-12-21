// 설정 상태 확인용 (비밀값은 내보내지 않음)
import { adminReady, envCodes, adminId, adminPassword } from '../lib/access.js';
import { hasStore } from '../lib/store.js';
export default {
  fetch() {
    const rawId = (globalThis.process?.env?.ADMIN_ID || ''), rawPw = (globalThis.process?.env?.ADMIN_PASSWORD || '');
    // 임시: 원인 확인용 (글자 수만)
    return new Response(JSON.stringify({ admin: adminReady(), store: hasStore(), envCodes: envCodes().length > 0, idLen: rawId.trim().length, pwLen: rawPw.trim().length, idQuoted: /^["'].*["']$/.test(rawId.trim()), pwQuoted: /^["'].*["']$/.test(rawPw.trim()) }), {
      headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }
    });
  }
};
