// 입장 코드 화면 (모바일 우선)
import { ADMIN_UI } from './adminLogin.js';
const NOTICE = {
  unconfigured: ['아직 준비 중이에요.', '관리자가 서비스 설정을 마치면 이용할 수 있어요.'],
  closed: ['지금은 잠시 문을 닫았어요.', '관리자가 서비스를 다시 열면 이용할 수 있어요.'],
  error: ['잠시 연결이 원활하지 않아요.', '조금 뒤에 새로고침해 주세요.']
};
export function gateHtml(state) {
  const notice = NOTICE[state];
  const notConfigured = !!notice;
  return `<!DOCTYPE html>
<html lang="ko"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#ffffff">
<meta name="robots" content="noindex">
<title>어디야 — 입장 코드</title>
<script>
/* 카카오톡·라인 안 브라우저면 휴대폰 기본 브라우저로 다시 열기 (위치 권한이 잘 되도록) */
(function(){
  var ua=navigator.userAgent||'', done=false;
  try{ done=sessionStorage.getItem('eodiya.ext')==='1'; sessionStorage.setItem('eodiya.ext','1'); }catch(e){}
  if(done) return;
  if(/KAKAOTALK/i.test(ua)){ location.href='kakaotalk://web/openExternal?url='+encodeURIComponent(location.href); }
  else if(ua.indexOf('Line/')>-1 && location.search.indexOf('openExternalBrowser=1')<0){
    var u=new URL(location.href); u.searchParams.set('openExternalBrowser','1'); location.replace(u.toString());
  }
})();
</script>
<link rel="icon" href="/icon.svg"><link rel="manifest" href="/manifest.webmanifest">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<style>
  *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
  html,body{margin:0;height:100%;font-family:"Pretendard Variable",Pretendard,-apple-system,system-ui,sans-serif;color:#14161c}
  body{background:radial-gradient(120% 70% at 100% 0%,#ffe3df 0%,transparent 60%),radial-gradient(90% 60% at 0% 100%,#e5ecff 0%,transparent 60%),#fff;display:flex;min-height:100%}
  @media(min-width:600px){body{background:#dfe3ea;align-items:center;justify-content:center}main{width:420px;min-height:0!important;height:min(880px,calc(100vh - 40px));border-radius:32px;box-shadow:0 30px 80px rgba(20,22,28,.25);background:radial-gradient(120% 70% at 100% 0%,#ffe3df 0%,transparent 60%),radial-gradient(90% 60% at 0% 100%,#e5ecff 0%,transparent 60%),#fff}}
  main{position:relative;width:100%;min-height:100%;display:flex;flex-direction:column;justify-content:center;padding:72px 24px calc(28px + env(safe-area-inset-bottom))}
  .logo{display:flex;align-items:center;gap:10px;font-weight:800;font-size:15px;color:#3a3f4b}
  .dot{width:28px;height:28px;border-radius:50% 50% 50% 4px;background:#ff5a4e;transform:rotate(-45deg);box-shadow:0 6px 14px rgba(255,90,78,.35);position:relative}
  .dot::after{content:"";position:absolute;inset:9px;background:#fff;border-radius:50%}
  h1{font-size:30px;line-height:1.25;letter-spacing:-1px;margin:22px 0 10px;font-weight:800}
  p{color:#3a3f4b;font-size:15px;line-height:1.6;margin:0 0 24px}
  label{display:block;font-size:13px;font-weight:600;color:#3a3f4b;margin-bottom:6px}
  input{width:100%;padding:18px 16px;border:1.5px solid #e7e9ee;border-radius:16px;background:#fff;font:inherit;font-size:30px;font-weight:800;letter-spacing:12px;text-align:center;font-variant-numeric:tabular-nums;outline:none}
  input::placeholder{color:#d5d8df;letter-spacing:12px}
  input:focus{border-color:#14161c}
  button{margin-top:12px;width:100%;padding:17px;border:0;border-radius:14px;background:#14161c;color:#fff;font:inherit;font-weight:700;font-size:16px;cursor:pointer}
  button:disabled{background:#c5c9d2}
  .err{min-height:22px;margin-top:10px;color:#e2463b;font-size:14px;line-height:1.5}
  .fine{font-size:12.5px;color:#8a90a0;line-height:1.6;margin-top:18px}
  .warn{background:#fff8ec;border:1px solid #f6dfb5;color:#6b5320;border-radius:14px;padding:14px;font-size:14px;line-height:1.6}
</style></head>
<body><main>
${ADMIN_UI}
  <div class="logo"><div class="dot"></div>어디야</div>
  <h1>${state==='closed'?'잠시 쉬어가요':'입장 코드를<br>입력해 주세요'}</h1>
  ${notConfigured
    ? `<div class="warn"><b>${notice[0]}</b><br>${notice[1]}</div>`
    : `<p>관리자에게 받은 코드가 있어야 이용할 수 있어요.</p>
  <form id="f" autocomplete="off">
    <label for="code">입장 코드</label>
    <input id="code" type="text" inputmode="numeric" autocomplete="one-time-code" spellcheck="false" placeholder="••••" maxlength="12" required>
    <button id="go" type="submit">입장하기</button>
    <div class="err" id="err" role="alert"></div>
  </form>
  <div class="fine">한 번 입장하면 이 기기에서는 90일 동안 다시 입력하지 않아도 돼요.</div>`}
</main>
${notConfigured ? '' : `<script>
const inp=document.getElementById('code'), err=document.getElementById('err'), go=document.getElementById('go');
function fmt(v){ return v.toUpperCase().replace(/[^0-9A-Z]/g,'').slice(0,12); }
inp.addEventListener('input',()=>{ inp.value=fmt(inp.value); err.textContent=''; });
setTimeout(()=>inp.focus(),300);
const q=new URLSearchParams(location.search).get('code'); if(q) inp.value=fmt(q);
document.getElementById('f').addEventListener('submit', async e=>{
  e.preventDefault(); go.disabled=true; go.textContent='확인 중…'; err.textContent='';
  try{
    const r=await fetch('/api/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({code:inp.value})});
    const j=await r.json();
    if(j.ok){ const u=new URL(location.href); u.searchParams.delete('code'); history.replaceState(null,'',u.pathname+u.search+u.hash); location.reload(); return; }
    err.textContent=j.message||'코드를 확인하지 못했어요.'; inp.select();
  }catch(x){ err.textContent='네트워크 오류예요. 다시 시도해 주세요.'; }
  go.disabled=false; go.textContent='입장하기';
});
if(q) document.getElementById('f').requestSubmit();
</script>`}
</body></html>`;
}
