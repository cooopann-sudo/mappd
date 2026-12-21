// 이용자 화면 왼쪽 위 '관리자' 버튼 + 로그인 창 (입장 화면과 앱이 함께 씀)
export const ADMIN_UI = `
<style>
  .adm-btn{width:auto!important;margin:0!important;position:absolute;left:calc(14px + env(safe-area-inset-left));top:calc(14px + env(safe-area-inset-top));z-index:40;display:flex;align-items:center;gap:6px;padding:8px 12px 8px 10px;border-radius:999px;background:rgba(255,255,255,.95);border:1px solid #e7e9ee;box-shadow:0 4px 14px rgba(20,22,28,.08);font:inherit;font-size:13px;font-weight:700;color:#3a3f4b;cursor:pointer}
  .adm-btn svg{width:16px;height:16px}
  .adm-modal{position:fixed;inset:0;z-index:200;background:rgba(20,22,28,.4);display:flex;align-items:flex-end;justify-content:center}
  .adm-modal.hidden{display:none}
  .adm-card{width:100%;max-width:480px;background:#fff;border-radius:22px 22px 0 0;padding:20px 18px calc(22px + env(safe-area-inset-bottom));font-family:inherit}
  @media(min-width:600px){.adm-modal{align-items:center}.adm-card{border-radius:22px;max-width:380px}}
  .adm-card h3{margin:0 0 4px;font-size:19px;letter-spacing:-.4px;color:#14161c}
  .adm-card p{margin:0 0 14px;font-size:13px;color:#8a90a0}
  .adm-card label{display:block;font-size:13px;font-weight:600;color:#3a3f4b;margin:10px 0 6px}
  .adm-card input{width:100%;box-sizing:border-box;padding:14px;border:1.5px solid #e7e9ee;border-radius:13px;font:inherit;font-size:16px;outline:none;color:#14161c;background:#fff;letter-spacing:normal;text-align:left;font-weight:400}
  .adm-card input:focus{border-color:#14161c}
  .adm-row{display:grid;grid-template-columns:1fr 2fr;gap:8px;margin-top:16px}
  .adm-row button{padding:15px;border-radius:13px;font:inherit;font-weight:700;font-size:15px;cursor:pointer;border:0;margin:0}
  .adm-cancel{background:#f1f2f5;color:#3a3f4b}
  .adm-go{background:#14161c;color:#fff}
  .adm-go:disabled{background:#c5c9d2}
  .adm-err{min-height:20px;margin-top:10px;color:#d63d32;font-size:13.5px}
</style>
<button class="adm-btn" id="admOpen" type="button" aria-label="관리자 로그인">
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>관리자
</button>
<div class="adm-modal hidden" id="admModal" role="dialog" aria-modal="true" aria-labelledby="admTitle">
  <form class="adm-card" id="admForm" autocomplete="on">
    <h3 id="admTitle">관리자 로그인</h3>
    <p>입장 코드와 서비스를 관리해요.</p>
    <label for="admId">아이디</label>
    <input id="admId" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required>
    <label for="admPw">비밀번호</label>
    <div style="position:relative"><input id="admPw" name="password" type="password" autocomplete="current-password" autocapitalize="none" spellcheck="false" required style="padding-right:64px"><button type="button" id="admEye" style="position:absolute;right:6px;top:50%;transform:translateY(-50%);padding:8px 10px;border:0;border-radius:9px;background:#f1f2f5;font:inherit;font-size:12.5px;font-weight:700;color:#3a3f4b;cursor:pointer;width:auto;margin:0">보기</button></div>
    <div class="adm-err" id="admErr" role="alert"></div>
    <div class="adm-row"><button type="button" class="adm-cancel" id="admCancel">취소</button><button type="submit" class="adm-go" id="admGo">로그인</button></div>
  </form>
</div>
<script>
(function(){
  var m=document.getElementById('admModal'), f=document.getElementById('admForm'), err=document.getElementById('admErr'), go=document.getElementById('admGo');
  function open(){ fetch('/api/admin',{method:'POST',headers:{'content-type':'application/json'},body:'{"action":"state"}'}).then(function(r){return r.json()}).then(function(j){ if(j.ok){ location.href='/admin'; } else { m.classList.remove('hidden'); setTimeout(function(){document.getElementById('admId').focus()},50); } }).catch(function(){ m.classList.remove('hidden'); }); }
  document.getElementById('admOpen').onclick=open; window.openAdmin=open;
  document.getElementById('admEye').onclick=function(){ var i=document.getElementById('admPw'); var show=i.type==='password'; i.type=show?'text':'password'; this.textContent=show?'숨기기':'보기'; };
  document.getElementById('admCancel').onclick=function(){ m.classList.add('hidden'); err.textContent=''; };
  m.addEventListener('click',function(e){ if(e.target===m){ m.classList.add('hidden'); } });
  f.addEventListener('submit',function(e){
    e.preventDefault(); err.textContent=''; go.disabled=true; go.textContent='확인 중…';
    fetch('/api/admin',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'login',id:document.getElementById('admId').value,password:document.getElementById('admPw').value})})
      .then(function(r){return r.json()}).then(function(j){
        if(j.ok){ location.href='/admin'; return; }
        err.textContent=j.message||'로그인하지 못했어요.'; go.disabled=false; go.textContent='로그인';
      }).catch(function(){ err.textContent='네트워크 오류예요.'; go.disabled=false; go.textContent='로그인'; });
  });
})();
</script>`;
