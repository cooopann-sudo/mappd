// Upstash Redis (Vercel Marketplace) REST 호출. 연결되면 KV_REST_API_URL / KV_REST_API_TOKEN 이 자동으로 생깁니다.
const env = k => globalThis.process?.env?.[k];
const base = () => env('KV_REST_API_URL') || env('UPSTASH_REDIS_REST_URL');
const token = () => env('KV_REST_API_TOKEN') || env('UPSTASH_REDIS_REST_TOKEN');
export const hasStore = () => !!(base() && token());

export async function pipeline(cmds) {
  const r = await fetch(base().replace(/\/$/, '') + '/pipeline', {
    method: 'POST', headers: { Authorization: `Bearer ${token()}`, 'content-type': 'application/json' }, body: JSON.stringify(cmds)
  });
  if (!r.ok) throw new Error('store ' + r.status);
  const j = await r.json();
  return j.map(x => { if (x.error) throw new Error(x.error); return x.result; });
}
export const redis = async (...cmd) => (await pipeline([cmd]))[0];
