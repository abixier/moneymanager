// ===== TOAST =====
function showToast(msg,type='success'){
  const t=document.getElementById('toast');
  // CSS ::before already injects the type icon (❌ ✅ ⚠️ ℹ️).
  // Strip any leading emoji that duplicates it so the icon never appears twice.
  const stripped=msg.replace(/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE00}-\u{FEFF}\u{1F004}-\u{1F0CF}❌✅⚠️ℹ️✔️🔴🟡🟢📷🎙️💡📤📥🗑️✏️🎯📅]+\s*/u,'');
  t.textContent=stripped;
  t.className='toast show '+type;
  // longer messages stay a bit longer
  const dur=msg.length>60?4500:3000;
  clearTimeout(t._toastTimer);
  t._toastTimer=setTimeout(()=>t.classList.remove('show'),dur);
}


// ===== PRIVACY TOAST (eye toggle) =====
function showPrivacyToast(isHidden) {
  const t = document.getElementById('toast');
  if (!t) return;

  const eyeHiddenSVG = `<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="#8B5CF6" stroke-linecap="round" stroke-linejoin="round"><path d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88"/></svg>`;

  const eyeVisibleSVG = `<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="#8B5CF6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"/><path d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"/></svg>`;

  t.innerHTML = `
    <div class="toast-icon">${isHidden ? eyeHiddenSVG : eyeVisibleSVG}</div>
    <div>
      <div class="toast-label">${isHidden ? 'Amounts hidden' : 'Amounts visible'}</div>
      <div class="toast-sub">${isHidden ? 'All balances are masked' : 'All balances are showing'}</div>
    </div>
  `;

  t.className = 'toast show privacy';
  clearTimeout(t._toastTimer);
  t._toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
}

// ===== MODALS =====
function closeModal(id){document.getElementById(id).classList.remove('open');}
function openModal(id){document.getElementById(id).classList.add('open');}
document.querySelectorAll('.modal-overlay').forEach(m=>m.addEventListener('click',e=>{
  // Don't close mic permission modal on backdrop click — user must make explicit choice
  if(m.id==='modal-mic-permission')return;
  if(e.target===m){
    // Pay/receive modals get smooth slide-down dismiss
    if((m.id==='modal-recur-pay'||m.id==='modal-recur-receive') && typeof _dismissPayModal==='function'){
      _dismissPayModal(m.id);
    } else {
      m.classList.remove('open');
    }
  }
}));
// Escape key closes topmost open modal (except mic permission — requires explicit choice)
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'){
    const open=[...document.querySelectorAll('.modal-overlay.open')].filter(m=>m.id!=='modal-mic-permission');
    if(open.length){ open[open.length-1].classList.remove('open'); e.preventDefault(); }
  }
});