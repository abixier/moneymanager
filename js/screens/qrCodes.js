// ===== QR CODES =====
function renderQRScreen(){
  const screen=document.getElementById('accounts-list-screen');

  // Sub-tab header
  const subTabsHTML=`<div class="qr-subtabs">
    <button class="qr-subtab${currentQRSubTab==='received'?' active':''}" onclick="switchQRSubTab('received',this)">📲 Received</button>
    <button class="qr-subtab${currentQRSubTab==='contacts'?' active':''}" onclick="switchQRSubTab('contacts',this)">👥 Contacts</button>
  </div>`;

  if(currentQRSubTab==='received'){
    if(!db.qrCodes.length){
      screen.innerHTML=subTabsHTML+`<div class="empty"><div class="empty-icon"><svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" fill="none" viewBox="0 0 24 24" stroke-width="1.3" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" style="color:var(--text3);opacity:.4"><path d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 3.75 9.375v-4.5ZM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 0 1-1.125-1.125v-4.5ZM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 13.5 9.375v-4.5Z"/><path d="M6.75 6.75h.75v.75h-.75v-.75ZM6.75 16.5h.75v.75h-.75V16.5ZM16.5 6.75h.75v.75h-.75v-.75ZM13.5 13.5h.75v.75h-.75V13.5ZM13.5 19.5h.75v.75h-.75v-.75ZM19.5 13.5h.75v.75h-.75V13.5ZM19.5 19.5h.75v.75h-.75v-.75ZM16.5 16.5h.75v.75h-.75V16.5Z"/></svg></div><p>No QR codes yet.<br>Tap <strong>＋</strong> to add your GCash,<br>Maya, or bank QR code.</p></div>`;
      return;
    }
    screen.innerHTML=subTabsHTML+db.qrCodes.map(qr=>{
      const acc=qr.linkedAccount?db.accounts.find(a=>a.id===qr.linkedAccount):null;
      const iconBg=acc?acc.color+'22':'var(--bg3)';
      const iconChar=acc?ACC_ICONS[acc.type]:'📲';
      return `<div class="qr-card">
        <div class="qr-header">
          <div class="qr-icon" style="background:${iconBg}">${iconChar}</div>
          <div class="qr-info">
            <div class="qr-name">${esc(qr.label)}</div>
            <div class="qr-sub">${[qr.owner,acc?acc.name:''].filter(Boolean).join(' · ')}</div>
          </div>
        </div>
        <div class="qr-img-wrap"><img src="${qr.image}" alt="QR Code for ${esc(qr.label)}" loading="lazy"></div>
        <div class="qr-actions">
          <button type="button" class="qr-btn present" onclick="presentQR('${qr.id}')"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 3.75 9.375v-4.5ZM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 0 1-1.125-1.125v-4.5ZM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 13.5 9.375v-4.5Z"/><path d="M6.75 6.75h.75v.75h-.75v-.75ZM6.75 16.5h.75v.75h-.75V16.5ZM16.5 6.75h.75v.75h-.75v-.75ZM13.5 13.5h.75v.75h-.75V13.5ZM13.5 19.5h.75v.75h-.75v-.75ZM19.5 13.5h.75v.75h-.75V13.5ZM19.5 19.5h.75v.75h-.75v-.75ZM16.5 16.5h.75v.75h-.75V16.5Z"/></svg> Present</button>
          <button type="button" class="qr-btn download" onclick="downloadQR('${qr.id}')"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3"/></svg> Save</button>
          <button type="button" class="qr-btn delete" onclick="openEditQR('${qr.id}')"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125"/></svg> Edit</button>
        </div>
      </div>`;
    }).join('');
  } else {
    // Contacts tab — clean row list layout with search + sort + pagination
    if(!db.qrContacts.length){
      screen.innerHTML=subTabsHTML+`<div class="empty"><div class="empty-icon"><svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" fill="none" viewBox="0 0 24 24" stroke-width="1.3" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" style="color:var(--text3);opacity:.4"><path d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z"/></svg></div><p>No QR contacts yet.<br>Tap <strong>＋</strong> to save the QR code<br>of a person or merchant.</p></div>`;
      return;
    }

    // Persist search+sort state
    if(!window._qrcSearch) window._qrcSearch='';
    if(!window._qrcSort) window._qrcSort='az';

    const PAGE_SIZE=20;
    if(window._qrcPage===undefined) window._qrcPage=0;

    const typeLabel={'friend':'Friend','family':'Family','colleague':'Colleague','person':'Person','merchant':'Merchant','supplier':'Supplier','business':'Business','other':'Other'};
    const typeIconSvg = (type) => {
      const t = QRC_TYPES.find(x=>x.value===type);
      return t ? `<span style="display:inline-flex;width:12px;height:12px;vertical-align:middle;margin-right:3px;color:var(--text3)">${t.svg}</span>` : '';
    };

    // Filter + sort
    const q=window._qrcSearch.toLowerCase();
    let list=[...db.qrContacts].filter(c=>!q||c.name.toLowerCase().includes(q)||(c.accountInfo||'').toLowerCase().includes(q));
    if(window._qrcSort==='az') list.sort((a,b)=>a.name.localeCompare(b.name));
    else list.sort((a,b)=>b.name.localeCompare(a.name));

    const totalPages=Math.max(1,Math.ceil(list.length/PAGE_SIZE));
    window._qrcPage=Math.min(window._qrcPage,totalPages-1);
    const paginated=list.slice(window._qrcPage*PAGE_SIZE,(window._qrcPage+1)*PAGE_SIZE);

    // Last paid helper
    const lastPaid=(c)=>{
      const prefix='qr: '+c.name.toLowerCase();
      const tx=db.transactions.filter(t=>{
        const ref=(t.ref||'').toLowerCase();
        const desc=(t.desc||'').toLowerCase();
        return (ref.startsWith(prefix)||desc.startsWith(prefix))&&t.type==='expense';
      }).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0))[0];
      if(!tx) return '';
      const dl=tx.date===today()?'Today':new Date(tx.date+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'});
      return `<div style="text-align:right;flex-shrink:0;max-width:100px"><div style="font-size:12px;font-weight:700;color:var(--rose)">−${fmt(tx.amount)}</div><div style="font-size:10px;color:var(--text3);margin-top:1px">${dl}</div></div>`;
    };

    // Search + sort bar
    const searchBar=`<div style="display:flex;gap:8px;padding:10px 14px 6px;align-items:center">
      <div style="flex:1;display:flex;align-items:center;gap:8px;background:var(--bg3);border:1px solid var(--border);border-radius:10px;padding:0 10px;height:36px">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" style="color:var(--text3);flex-shrink:0"><path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"/></svg>
        <input id="qrc-search-input" type="text" placeholder="Search contacts…" value="${esc(window._qrcSearch)}"
          style="flex:1;background:none;border:none;outline:none;font-size:13px;color:var(--text);font-family:var(--font)"
          oninput="window._qrcSearch=this.value;window._qrcPage=0;renderQRScreen()">
      </div>
      <button onclick="window._qrcSort=window._qrcSort==='az'?'za':'az';window._qrcPage=0;renderQRScreen()"
        style="background:var(--bg3);border:1px solid var(--border);border-radius:10px;padding:0 12px;height:36px;font-size:11px;font-weight:700;color:var(--text2);cursor:pointer;white-space:nowrap;font-family:var(--font)">
        ${window._qrcSort==='az'?'A → Z':'Z → A'}
      </button>
    </div>`;

    const rows=paginated.map(c=>{
      const initials=c.name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
      const avatarInner=c.profileImage
        ?`<img src="${c.profileImage}" alt="${esc(c.name)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`
        :`<span style="font-size:15px;font-weight:700;color:var(--blue-l)">${initials}</span>`;
      const typeIc=typeIconSvg(c.type);
      const label=typeLabel[c.type]||'Person';
      const sub=[typeIc+label, c.accountInfo].filter(Boolean).join(' · ');
      const lp=lastPaid(c);
      return `<div onclick="openQRDetail('${c.id}','contact')" style="display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid var(--border);cursor:pointer;transition:background .12s;-webkit-tap-highlight-color:transparent" onmousedown="this.style.background='var(--bg3)'" onmouseup="this.style.background=''" ontouchstart="this.style.background='var(--bg3)'" ontouchend="this.style.background=''">
        <div style="width:44px;height:44px;border-radius:50%;background:${c.profileImage?'transparent':'var(--blue-bg)'};display:flex;align-items:center;justify-content:center;flex-shrink:0;overflow:hidden">${avatarInner}</div>
        <div style="flex:1;min-width:0">
          <div style="font-size:14px;font-weight:700;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(c.name)}</div>
          <div style="font-size:11px;color:var(--text3);margin-top:2px;display:flex;align-items:center">${sub}</div>
        </div>
        ${lp||`<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" style="color:var(--text3);flex-shrink:0"><path d="m8.25 4.5 7.5 7.5-7.5 7.5"/></svg>`}
      </div>`;
    }).join('');

    // Pagination controls
    let pager='';
    if(totalPages>1){
      const s=window._qrcPage*PAGE_SIZE+1, e=Math.min((window._qrcPage+1)*PAGE_SIZE,list.length);
      pager=`<div class="acctx-pager" style="margin:6px 14px 10px">
        <button class="acctx-pg-btn" ${window._qrcPage===0?'disabled':''} onclick="window._qrcPage--;renderQRScreen()">← Prev</button>
        <span class="acctx-pg-info">${s}–${e} of ${list.length}</span>
        <button class="acctx-pg-btn" ${window._qrcPage>=totalPages-1?'disabled':''} onclick="window._qrcPage++;renderQRScreen()">Next →</button>
      </div>`;
    }

    screen.innerHTML=subTabsHTML+searchBar+`<div style="padding:4px 0">`+rows+`</div>`+pager;
    // Restore focus to search if was focused
    const inp=document.getElementById('qrc-search-input');
    if(inp&&window._qrcSearch) inp.focus();
  }
}

function switchQRSubTab(tab){
  currentQRSubTab=tab;
  renderQRScreen();
  if(document.getElementById('screen-qr')&&document.getElementById('screen-qr').classList.contains('active'))renderQRScreenStandalone();
}


function openAddQRSelector(){
  // Show the type selection modal — user picks My QR or Contact QR
  openModal('modal-qr-selector');
  _initModalSwipe('modal-qr-selector');
}

function openAddQR(){
  editingQRId=null;qrUploadData=null;
  document.getElementById('modal-qr-title').textContent='Add QR Code';
  document.getElementById('qr-label').value='';
  document.getElementById('qr-owner').value='';
  document.getElementById('qr-delete-btn').style.display='none';
  document.getElementById('qr-save-btn').textContent='Save QR Code';
  // Reset upload zone
  document.getElementById('qr-upload-label-default').style.display='';
  document.getElementById('qr-upload-preview').style.display='none';
  document.getElementById('qr-remove-btn').style.display='none';
  document.getElementById('qr-file-input').value='';
  document.getElementById('qr-upload-zone').classList.remove('has-file');
  // Account card swiper — no selection by default
  document.getElementById('qr-account').value='';
  _renderQRAccScroller(null);
  openModal('modal-qr');
  _initModalSwipe('modal-qr');
}
function openEditQR(id){
  const qr=db.qrCodes.find(q=>q.id===id);if(!qr)return;
  editingQRId=id;qrUploadData=qr.image;
  document.getElementById('modal-qr-title').textContent='Edit QR Code';
  document.getElementById('qr-label').value=qr.label;
  document.getElementById('qr-owner').value=qr.owner||'';
  document.getElementById('qr-delete-btn').style.display='';
  document.getElementById('qr-save-btn').textContent='Update QR Code';
  document.getElementById('qr-upload-label-default').style.display='none';
  document.getElementById('qr-upload-preview').style.display='block';
  document.getElementById('qr-preview-img').src=qr.image;
  document.getElementById('qr-preview-fname').textContent='📷 QR image saved';
  document.getElementById('qr-remove-btn').style.display='block';
  document.getElementById('qr-upload-zone').classList.add('has-file');
  // Account card swiper — pre-select linked account
  document.getElementById('qr-account').value=qr.linkedAccount||'';
  _renderQRAccScroller(qr.linkedAccount||null);
  openModal('modal-qr');
  _initModalSwipe('modal-qr');
}
function handleQRUpload(e){
  const file=e.target.files[0];if(!file)return;
  if(file.size>5*1024*1024){showToast('File too large! Max 5MB','error');return;}
  const reader=new FileReader();
  reader.onload=ev=>{
    qrUploadData=ev.target.result;
    document.getElementById('qr-upload-label-default').style.display='none';
    document.getElementById('qr-upload-preview').style.display='block';
    document.getElementById('qr-preview-img').src=qrUploadData;
    document.getElementById('qr-preview-fname').textContent='📷 '+file.name;
    document.getElementById('qr-remove-btn').style.display='block';
    document.getElementById('qr-upload-zone').classList.add('has-file');
  };
  reader.readAsDataURL(file);
}
function removeQRUpload(){
  qrUploadData=null;
  document.getElementById('qr-upload-label-default').style.display='';
  document.getElementById('qr-upload-preview').style.display='none';
  document.getElementById('qr-preview-img').src='';
  document.getElementById('qr-remove-btn').style.display='none';
  document.getElementById('qr-upload-zone').classList.remove('has-file');
  document.getElementById('qr-file-input').value='';
}
function saveQR(){
  const label=document.getElementById('qr-label').value.trim();
  const owner=document.getElementById('qr-owner').value.trim();
  const linkedAccount=document.getElementById('qr-account').value||null;
  if(!label){showToast('Please enter a label','error');return;}
  if(!qrUploadData){showToast('Please upload a QR code image','error');return;}
  if(editingQRId){
    const qr=db.qrCodes.find(q=>q.id===editingQRId);
    if(qr)Object.assign(qr,{label,owner,linkedAccount,image:qrUploadData});
  }else{
    db.qrCodes.push({id:uid(),label,owner,linkedAccount,image:qrUploadData,createdAt:Date.now()});
  }
  saveDB(); _dismissPayModal('modal-qr');
  showToast(editingQRId?'QR code updated!':'QR code saved! 📲');
  editingQRId=null;renderQRScreen();if(document.getElementById("screen-qr").classList.contains("active"))renderQRScreenStandalone();
}
function _renderQRAccScroller(selectedId){
  const wrap=document.getElementById('qr-acc-scroller');
  if(!wrap)return;
  // Keep hidden select in sync with options so .value assignment works in saveQR()
  const sel=document.getElementById('qr-account');
  if(sel){
    sel.innerHTML='<option value=""></option>'+db.accounts.map(a=>`<option value="${a.id}">${esc(a.name)}</option>`).join('');
    sel.value=selectedId||'';
  }
  const noAccCard=`<div class="tx-acc-mini-card${!selectedId?' selected':''}"
    style="background:var(--bg3);border:1.5px ${!selectedId?'solid var(--blue)':'dashed var(--border)'};--card-color:var(--text3)"
    onclick="_qrSelectAcc(null,this.closest('.tx-acc-scroller'))"
    data-acc-id="">
    <div class="tx-acc-mini-card-check">
      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.75 6 6 9-13.5"/></svg>
    </div>
    <div style="display:flex;align-items:center;justify-content:space-between;gap:4px">
      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="var(--text3)" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M9 9h.01M15 9h.01M9.5 15a4 4 0 0 0 5 0"/></svg>
      <span class="tx-acc-mini-type" style="color:var(--text3)">None</span>
    </div>
    <div>
      <div class="tx-acc-mini-name" style="color:var(--text2)">No Account</div>
      <div class="tx-acc-mini-bal" style="color:var(--text3)">—</div>
    </div>
    <div class="tx-acc-mini-bar" style="background:var(--border)"></div>
  </div>`;
  const accCards=db.accounts.map(a=>{
    const grad=getCardGradient(a.color||'#7c83fd');
    const accentColor=a.color||'#7c83fd';
    const logoHtml=`<span style="opacity:.75">${accIconSvg(a.type,'rgba(255,255,255,.8)',16)}</span>`;
    const typeLabel=a.type==='ewallet'?'E-Wallet':a.type==='bank'?'Bank':'Cash';
    return`<div class="tx-acc-mini-card${a.id===selectedId?' selected':''}"
      style="background:linear-gradient(${grad});--card-color:${accentColor}"
      onclick="_qrSelectAcc('${a.id}',this.closest('.tx-acc-scroller'))"
      data-acc-id="${a.id}">
      <div class="tx-acc-mini-card-check">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.75 6 6 9-13.5"/></svg>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:4px">
        ${logoHtml}
        <span class="tx-acc-mini-type">${typeLabel}</span>
      </div>
      <div>
        <div class="tx-acc-mini-name">${esc(a.name)}</div>
        <div class="tx-acc-mini-bal">${fmt(a.balance)}</div>
      </div>
      <div class="tx-acc-mini-bar"></div>
    </div>`;
  }).join('');
  wrap.innerHTML=noAccCard+accCards;
}
function _qrSelectAcc(accId, scroller){
  if(navigator.vibrate) navigator.vibrate(6);
  const sel=document.getElementById('qr-account');
  if(sel) sel.value=accId||'';
  if(scroller) scroller.querySelectorAll('.tx-acc-mini-card').forEach(c=>{
    c.classList.toggle('selected',c.dataset.accId===(accId||''));
  });
}
function _renderQRTxAccScroller(selectedId){
  const wrap=document.getElementById('qr-tx-acc-scroller');
  if(!wrap||!db.accounts.length) return;
  // Sort: linked account first, then rest
  const sorted=[...db.accounts].sort((a,b)=>a.id===selectedId?-1:b.id===selectedId?1:0);
  const selId = selectedId || sorted[0]?.id || null;
  // Populate hidden select WITH options so .value assignment works in confirmQRTransaction()
  const sel = document.getElementById('qr-tx-account');
  if(sel){
    sel.innerHTML = sorted.map(a=>`<option value="${a.id}">${esc(a.name)}</option>`).join('');
    sel.value = selId||'';
  }
  wrap.innerHTML = sorted.map(a=>{
    const grad=getCardGradient(a.color||'#7c83fd');
    const accentColor=a.color||'#7c83fd';
    const logoHtml=`<span style="opacity:.75">${accIconSvg(a.type,'rgba(255,255,255,.8)',16)}</span>`;
    const typeLabel=a.type==='ewallet'?'E-Wallet':a.type==='bank'?'Bank':'Cash';
    return`<div class="tx-acc-mini-card${a.id===selId?' selected':''}"
      style="background:linear-gradient(${grad});--card-color:${accentColor}"
      onclick="_qrTxSelectAcc('${a.id}',this.closest('.tx-acc-scroller'))"
      data-acc-id="${a.id}">
      <div class="tx-acc-mini-card-check">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.75 6 6 9-13.5"/></svg>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:4px">
        ${logoHtml}
        <span class="tx-acc-mini-type">${typeLabel}</span>
      </div>
      <div>
        <div class="tx-acc-mini-name">${esc(a.name)}</div>
        <div class="tx-acc-mini-bal">${fmt(a.balance)}</div>
      </div>
      <div class="tx-acc-mini-bar"></div>
    </div>`;
  }).join('');
}
function _qrTxSelectAcc(accId, scroller){
  if(navigator.vibrate) navigator.vibrate(6);
  const sel=document.getElementById('qr-tx-account');
  if(sel) sel.value=accId||'';
  if(scroller) scroller.querySelectorAll('.tx-acc-mini-card').forEach(c=>{
    c.classList.toggle('selected',c.dataset.accId===accId);
  });
}
function deleteQR(){
  showConfirm('Delete QR Code?','',()=>{
    db.qrCodes=db.qrCodes.filter(q=>q.id!==editingQRId);
    saveDB(); _dismissPayModal('modal-qr'); showToast('QR code deleted','error');
    editingQRId=null;renderQRScreen();if(document.getElementById("screen-qr").classList.contains("active"))renderQRScreenStandalone();
  });
}
function presentQR(id){
  const qr=db.qrCodes.find(q=>q.id===id);if(!qr)return;
  const acc=qr.linkedAccount?db.accounts.find(a=>a.id===qr.linkedAccount):null;
  qrFSData=qr;
  _openQRFullscreen(qr.image, qr.label, `${qr.owner||''}${acc?' · '+acc.name:''}`);
}
function presentQRContact(id){
  const c=db.qrContacts.find(q=>q.id===id);if(!c)return;
  qrFSData=c;
  _openQRFullscreen(c.image, c.name, c.accountInfo||'');
}
function _openQRFullscreen(img,name,sub){
  _qrZoomLevel=1;
  document.getElementById('qr-fs-name').textContent=name;
  document.getElementById('qr-fs-sub').textContent=sub;
  const fsImg=document.getElementById('qr-fs-img');
  fsImg.src=img;
  fsImg.style.transform='scale(1)';
  document.getElementById('qr-fs-zoom-label').textContent='100%';
  document.getElementById('qr-fullscreen').classList.add('open');
}
let _qrZoomLevel=1;
function qrZoom(dir){
  const steps=[0.6,0.8,1,1.3,1.6,2.0,2.5,3.2];
  const img=document.getElementById('qr-fs-img');
  const label=document.getElementById('qr-fs-zoom-label');
  let idx=steps.findIndex(s=>Math.abs(s-_qrZoomLevel)<0.05);
  if(idx<0)idx=2;
  idx=Math.max(0,Math.min(steps.length-1,idx+dir));
  _qrZoomLevel=steps[idx];
  img.style.transform=`scale(${_qrZoomLevel})`;
  label.textContent=Math.round(_qrZoomLevel*100)+'%';
}
function closeQRFullscreen(){
  const img=document.getElementById('qr-fs-img');
  if(img){img.style.transform='scale(1)';}
  document.getElementById('qr-fullscreen').classList.remove('open');
  _qrZoomLevel=1;
}
function downloadQRFullscreen(){if(qrFSData)downloadQRById(qrFSData.id);}
function downloadQR(id){downloadQRById(id);}
function downloadQRById(id){
  const qr=db.qrCodes.find(q=>q.id===id);if(!qr)return;
  const a=document.createElement('a');
  a.href=qr.image;
  a.download=`${qr.label.replace(/\s+/g,'-')}-QR.png`;
  a.click();
  showToast('QR code downloaded! ⬇️');
}
function downloadQRContact(id){
  const c=db.qrContacts.find(q=>q.id===id);if(!c)return;
  const a=document.createElement('a');
  a.href=c.image;
  a.download=`${c.name.replace(/\s+/g,'-')}-QR.png`;
  a.click();
  showToast('QR downloaded! ⬇️');
}

// ── QR Contact CRUD ──
function _resetQRCProfileUI(){
  qrcProfileData=null;
  const circle=document.getElementById('qrc-profile-circle');
  const ph=document.getElementById('qrc-profile-placeholder');
  const img=document.getElementById('qrc-profile-img');
  const lbl=document.getElementById('qrc-profile-lbl');
  const rmv=document.getElementById('qrc-profile-remove');
  if(circle)circle.classList.remove('has-img');
  if(ph)ph.style.display='';
  if(img){img.style.display='none';img.src='';}
  if(lbl)lbl.textContent='Tap to add photo';
  if(rmv)rmv.style.display='none';
}
function _setQRCProfileUI(dataUrl){
  qrcProfileData=dataUrl;
  const circle=document.getElementById('qrc-profile-circle');
  const ph=document.getElementById('qrc-profile-placeholder');
  const img=document.getElementById('qrc-profile-img');
  const lbl=document.getElementById('qrc-profile-lbl');
  const rmv=document.getElementById('qrc-profile-remove');
  if(circle)circle.classList.add('has-img');
  if(ph)ph.style.display='none';
  if(img){img.src=dataUrl;img.style.display='block';}
  if(lbl)lbl.textContent='Tap to change photo';
  if(rmv)rmv.style.display='block';
}
function handleQRCProfileUpload(e){
  const file=e.target.files[0];if(!file)return;
  if(file.size>3*1024*1024){showToast('Photo too large! Max 3MB','error');return;}
  const reader=new FileReader();
  reader.onload=ev=>_setQRCProfileUI(ev.target.result);
  reader.readAsDataURL(file);
}
function removeQRCProfile(){
  _resetQRCProfileUI();
  document.getElementById('qrc-profile-file').value='';
}
function openAddQRContact(){
  editingQRContactId=null;qrcUploadData=null;
  _resetQRCProfileUI();
  document.getElementById('modal-qrc-title').textContent='Add QR Contact';
  document.getElementById('qrc-name').value='';
  document.getElementById('qrc-account-info').value='';
  document.getElementById('qrc-delete-btn').style.display='none';
  document.getElementById('qrc-save-btn').textContent='Save Contact';
  document.getElementById('qrc-upload-label-default').style.display='';
  document.getElementById('qrc-upload-preview').style.display='none';
  document.getElementById('qrc-remove-btn').style.display='none';
  document.getElementById('qrc-file-input').value='';
  document.getElementById('qrc-upload-zone').classList.remove('has-file');
  _syncQrcTypePills('person');
  openModal('modal-qr-contact');
  _initModalSwipe('modal-qr-contact');
}
function openEditQRContact(id){
  const c=db.qrContacts.find(q=>q.id===id);if(!c)return;
  editingQRContactId=id;qrcUploadData=c.image;
  document.getElementById('modal-qrc-title').textContent='Edit Contact';
  document.getElementById('qrc-name').value=c.name;
  document.getElementById('qrc-type').value=c.type||'person';
  document.getElementById('qrc-account-info').value=c.accountInfo||'';
  document.getElementById('qrc-delete-btn').style.display='';
  document.getElementById('qrc-save-btn').textContent='Update Contact';
  document.getElementById('qrc-upload-label-default').style.display='none';
  document.getElementById('qrc-upload-preview').style.display='block';
  document.getElementById('qrc-preview-img').src=c.image;
  document.getElementById('qrc-preview-fname').textContent='📷 QR image saved';
  document.getElementById('qrc-remove-btn').style.display='block';
  document.getElementById('qrc-upload-zone').classList.add('has-file');
  // Profile photo
  if(c.profileImage){_setQRCProfileUI(c.profileImage);}else{_resetQRCProfileUI();}
  _syncQrcTypePills(c.type||'person');
  openModal('modal-qr-contact');
  _initModalSwipe('modal-qr-contact');
}
function _setQrcType(type){
  document.getElementById('qrc-type').value = type;
  _renderQrcTypeQuick(type);
  closeModal('modal-qrc-type-picker');
}
function _syncQrcTypePills(type){
  _renderQrcTypeQuick(type);
}

const QRC_TYPES = [
  { value:'friend',   label:'Friend',    svg:`<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M15.182 15.182a4.5 4.5 0 0 1-6.364 0M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM9.75 9.75c0 .414-.168.75-.375.75S9 10.164 9 9.75 9.168 9 9.375 9s.375.336.375.75Zm-.375 0h.008v.015h-.008V9.75Zm5.625 0c0 .414-.168.75-.375.75s-.375-.336-.375-.75.168-.75.375-.75.375.336.375.75Zm-.375 0h.008v.015h-.008V9.75Z"/></svg>` },
  { value:'family',   label:'Family',    svg:`<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M18 18.72a9.094 9.094 0 0 0 3.741-.479 3 3 0 0 0-4.682-2.72m.94 3.198.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0 1 12 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 0 1 6 18.719m12 0a5.971 5.971 0 0 0-.941-3.197m0 0A5.995 5.995 0 0 0 12 12.75a5.995 5.995 0 0 0-5.058 2.772m0 0a3 3 0 0 0-4.681 2.72 8.986 8.986 0 0 0 3.74.477m.94-3.197a5.971 5.971 0 0 0-.94 3.197M15 6.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm6 3a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Zm-13.5 0a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Z"/></svg>` },
  { value:'colleague',label:'Colleague', svg:`<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 0 0 .75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 0 0-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0 1 12 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 0 1-.673-.38m0 0A2.18 2.18 0 0 1 3 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 0 1 3.413-.387m7.5 0V5.25A2.25 2.25 0 0 0 13.5 3h-3a2.25 2.25 0 0 0-2.25 2.25v.894m7.5 0a48.667 48.667 0 0 0-7.5 0M12 12.75h.008v.008H12v-.008Z"/></svg>` },
  { value:'person',   label:'Person',    svg:`<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"/></svg>` },
  { value:'merchant', label:'Merchant',  svg:`<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 21v-7.5a.75.75 0 0 1 .75-.75h3a.75.75 0 0 1 .75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349M3.75 21V9.349m0 0a3.001 3.001 0 0 0 3.75-.615A2.993 2.993 0 0 0 9.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 0 0 2.25 1.016 2.993 2.993 0 0 0 2.25-1.016 3.001 3.001 0 0 0 3.75.614m-16.5 0a3.004 3.004 0 0 1-.621-4.72l1.189-1.19A1.5 1.5 0 0 1 5.378 3h13.243a1.5 1.5 0 0 1 1.06.44l1.19 1.189a3 3 0 0 1-.621 4.72M6.75 18h3.75a.75.75 0 0 0 .75-.75V13.5a.75.75 0 0 0-.75-.75H6.75a.75.75 0 0 0-.75.75v3.75c0 .414.336.75.75.75Z"/></svg>` },
  { value:'supplier', label:'Supplier',  svg:`<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="m21 7.5-9-5.25L3 7.5m18 0-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9"/></svg>` },
  { value:'business', label:'Business',  svg:`<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21"/></svg>` },
  { value:'other',    label:'Other',     svg:`<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M6.75 12a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM12.75 12a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0ZM18.75 12a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"/></svg>` },
];

function _renderQrcTypeQuick(selectedType){
  const wrap = document.getElementById('qrc-type-quick');
  if(!wrap) return;
  // Show first 3 + selected + More card (like category quick row)
  const primary = QRC_TYPES.slice(0,3);
  const sel = QRC_TYPES.find(t => t.value === selectedType) || QRC_TYPES[3];
  const shown = [...new Map([...primary, sel].map(t => [t.value, t])).values()];
  wrap.innerHTML = shown.map(t => `
    <div class="cat-card${t.value === selectedType ? ' selected' : ''}"
      onclick="_setQrcType('${t.value}')"
      data-type="${t.value}">
      <div class="cat-card-ico" style="width:22px;height:22px;display:flex;align-items:center;justify-content:center">${t.svg}</div>
      <div class="cat-card-lbl">${t.label}</div>
    </div>`).join('') +
    `<div class="cat-card more-card" onclick="_openQrcTypePicker()">
      <div class="cat-card-ico">···</div>
      <div class="cat-card-lbl">More</div>
    </div>`;
}
function _openQrcTypePicker(){
  if(navigator.vibrate) navigator.vibrate(4);
  const curType = document.getElementById('qrc-type').value || 'person';
  const grid = document.getElementById('qrc-type-modal-grid');
  if(grid){
    grid.innerHTML = QRC_TYPES.map(t => `
      <div class="cat-card${t.value === curType ? ' selected' : ''}"
        onclick="_setQrcType('${t.value}')"
        data-type="${t.value}">
        <div class="cat-card-ico" style="width:22px;height:22px;display:flex;align-items:center;justify-content:center">${t.svg}</div>
        <div class="cat-card-lbl">${t.label}</div>
      </div>`).join('');
  }
  openModal('modal-qrc-type-picker');
  _initModalSwipe('modal-qrc-type-picker');
}
function handleQRContactUpload(e){
  const file=e.target.files[0];if(!file)return;
  if(file.size>5*1024*1024){showToast('File too large! Max 5MB','error');return;}
  const reader=new FileReader();
  reader.onload=ev=>{
    qrcUploadData=ev.target.result;
    document.getElementById('qrc-upload-label-default').style.display='none';
    document.getElementById('qrc-upload-preview').style.display='block';
    document.getElementById('qrc-preview-img').src=qrcUploadData;
    document.getElementById('qrc-preview-fname').textContent='📷 '+file.name;
    document.getElementById('qrc-remove-btn').style.display='block';
    document.getElementById('qrc-upload-zone').classList.add('has-file');
  };
  reader.readAsDataURL(file);
}
function removeQRContactUpload(){
  qrcUploadData=null;
  document.getElementById('qrc-upload-label-default').style.display='';
  document.getElementById('qrc-upload-preview').style.display='none';
  document.getElementById('qrc-preview-img').src='';
  document.getElementById('qrc-remove-btn').style.display='none';
  document.getElementById('qrc-upload-zone').classList.remove('has-file');
  document.getElementById('qrc-file-input').value='';
}
function saveQRContact(){
  const name=document.getElementById('qrc-name').value.trim();
  const type=document.getElementById('qrc-type').value;
  const accountInfo=document.getElementById('qrc-account-info').value.trim();
  if(!name){showToast('Please enter a name','error');return;}
  if(!qrcUploadData){showToast('Please upload their QR code image','error');return;}
  const profileImage=qrcProfileData||null;
  if(editingQRContactId){
    const c=db.qrContacts.find(q=>q.id===editingQRContactId);
    if(c)Object.assign(c,{name,type,accountInfo,image:qrcUploadData,profileImage});
  }else{
    db.qrContacts.push({id:uid(),name,type,accountInfo,image:qrcUploadData,profileImage,createdAt:Date.now()});
  }
  saveDB(); _dismissPayModal('modal-qr-contact');
  showToast(editingQRContactId?'Contact updated!':'Contact saved! 👥');
  editingQRContactId=null;renderQRScreen();if(document.getElementById("screen-qr").classList.contains("active"))renderQRScreenStandalone();
}
function deleteQRContact(){
  showConfirm('Delete QR Contact?','',()=>{
    db.qrContacts=db.qrContacts.filter(q=>q.id!==editingQRContactId);
    saveDB(); _dismissPayModal('modal-qr-contact'); showToast('Contact deleted','error');
    editingQRContactId=null;renderQRScreen();if(document.getElementById("screen-qr").classList.contains("active"))renderQRScreenStandalone();
  });
}
function checkDuePlanned(){
  const t=today();
  const due=db.planned.filter(p=>p.status==='pending'&&p.date<=t);
  if(due.length){const ov=due.filter(p=>p.date<t).length;const td=due.filter(p=>p.date===t).length;let m='';if(ov)m+=`⚠️ ${ov} overdue! `;if(td)m+=`📅 ${td} due today!`;if(m)setTimeout(()=>showToast(m.trim(),'warn'),1200);}
}


// ══════════════════════════════════════════════════════════════
// QR DETAIL SCREEN — new flow
// ══════════════════════════════════════════════════════════════

let _qrDetailId   = null; // id of the currently open QR record
let _qrDetailType = null; // 'my' | 'contact'

function openQRDetail(id, type){
  _qrDetailId   = id;
  _qrDetailType = type;

  const record = type === 'my'
    ? db.qrCodes.find(q => q.id === id)
    : db.qrContacts.find(c => c.id === id);
  if(!record) return;

  // ── Header title ──
  const title = type === 'my' ? record.label : record.name;
  document.getElementById('qrd-header-title').textContent = title;

  // ── Avatar / icon ──
  const avatarEl = document.getElementById('qrd-avatar');
  if(type === 'my'){
    const acc = record.linkedAccount ? db.accounts.find(a => a.id === record.linkedAccount) : null;
    const color = acc ? (acc.color || '#3B82F6') : '#3B82F6';
    avatarEl.style.background = color + '22';
    avatarEl.style.border = '1px solid ' + color + '44';
    avatarEl.innerHTML = acc ? accIconSvg(acc.type, color, 22) :
      '<svg width="22" height="22" fill="none" stroke="'+color+'" stroke-width="1.8" viewBox="0 0 24 24"><path d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 3.75 9.375v-4.5ZM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 0 1-1.125-1.125v-4.5ZM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 13.5 9.375v-4.5Z"/></svg>';
  } else {
    const initials = record.name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
    if(record.profileImage){
      avatarEl.style.borderRadius = '50%';
      avatarEl.style.background = 'transparent';
      avatarEl.style.border = 'none';
      avatarEl.innerHTML = '<img src="'+record.profileImage+'" style="width:52px;height:52px;border-radius:50%;object-fit:cover">';
    } else {
      avatarEl.style.borderRadius = '50%';
      avatarEl.style.background = 'var(--blue-bg)';
      avatarEl.style.border = '1px solid rgba(59,130,246,.25)';
      avatarEl.innerHTML = '<span style="font-size:17px;font-weight:700;color:var(--blue-l)">'+initials+'</span>';
    }
  }

  // ── Name + sub ──
  document.getElementById('qrd-name').textContent = title;
  if(type === 'my'){
    const acc = record.linkedAccount ? db.accounts.find(a => a.id === record.linkedAccount) : null;
    document.getElementById('qrd-sub').textContent = [record.owner, acc ? acc.name : ''].filter(Boolean).join(' · ');
  } else {
    const typeLabel = { person:'Person', merchant:'Merchant', business:'Business', other:'Other' };
    document.getElementById('qrd-sub').textContent =
      (typeLabel[record.type] || 'Contact') + (record.accountInfo ? ' · ' + record.accountInfo : '');
  }

  // ── QR image ──
  document.getElementById('qrd-img').src = record.image || '';

  // ── Show/hide buttons: contacts = Pay only; My QR = Receive only ──
  const receiveBtn = document.getElementById('qrd-receive-btn');
  const payBtn = document.getElementById('qrd-pay-btn');
  if(receiveBtn) receiveBtn.style.display = type === 'contact' ? 'none' : '';
  if(payBtn) payBtn.style.display = type === 'contact' ? '' : 'none';

  showScreen('qr-detail');
  // Reset history page and load
  window._qrdTxPage = 0;
  setTimeout(() => renderQRDetailHistory(0), 60);
}

function closeQRDetail(){
  showScreen('qr');
  setTimeout(() => renderQRScreenStandalone(), 80);
}

function openQRDetailPresent(){
  if(!_qrDetailId) return;
  if(_qrDetailType === 'my') presentQR(_qrDetailId);
  else presentQRContact(_qrDetailId);
}

function openQRDetailSave(){
  if(!_qrDetailId) return;
  if(_qrDetailType === 'my') downloadQR(_qrDetailId);
  else downloadQRContact(_qrDetailId);
}

function openQRDetailEdit(){
  if(!_qrDetailId) return;
  if(_qrDetailType === 'my') openEditQR(_qrDetailId);
  else openEditQRContact(_qrDetailId);
}

// ── Open transaction modal from detail screen ──
function openQRTxModal(mode){
  // mode = 'receive' | 'pay'
  const record = _qrDetailType === 'my'
    ? db.qrCodes.find(q => q.id === _qrDetailId)
    : db.qrContacts.find(c => c.id === _qrDetailId);
  if(!record) return;

  const isReceive = mode === 'receive';
  const contactName = _qrDetailType === 'my' ? record.label : record.name;

  // Modal title
  document.getElementById('qr-tx-modal-title').textContent =
    isReceive ? 'Log Received Payment' : 'Log Payment / Expense';

  // Contact name
  document.getElementById('qr-tx-contact-name').textContent = contactName;

  // Avatar inside modal
  const avEl = document.getElementById('qr-tx-contact-avatar');
  if(_qrDetailType === 'my'){
    const acc = record.linkedAccount ? db.accounts.find(a=>a.id===record.linkedAccount) : null;
    const color = acc ? (acc.color||'#3B82F6') : '#3B82F6';
    avEl.style.background = color + '22';
    avEl.style.border = '1px solid ' + color + '44';
    avEl.innerHTML = acc ? accIconSvg(acc.type, color, 16) : '';
  } else {
    const initials = record.name.split(' ').map(w=>w[0]).join('').toUpperCase().slice(0,2);
    avEl.style.background = 'var(--blue-bg)';
    avEl.style.border = '1px solid rgba(59,130,246,.25)';
    avEl.style.borderRadius = '50%';
    avEl.innerHTML = record.profileImage
      ? '<img src="'+record.profileImage+'" style="width:36px;height:36px;border-radius:50%;object-fit:cover">'
      : '<span style="font-size:12px;font-weight:700;color:var(--blue-l)">'+initials+'</span>';
  }

  // Type badge
  const badge = document.getElementById('qr-tx-type-badge');
  badge.textContent  = isReceive ? 'Income · Received' : 'Expense · Paid out';
  badge.className    = 'qr-tx-type-badge ' + (isReceive ? 'receive' : 'pay');

  // Amount input border colour
  const wrap = document.getElementById('qr-tx-amount-wrap');
  wrap.className = 'qr-tx-amount-wrap mode-' + mode;

  // Confirm button colour
  const btn = document.getElementById('qr-tx-confirm-btn');
  btn.className = btn.className.replace(/mode-\S+/g,'').trim();
  btn.classList.add('mode-' + mode);
  btn.textContent = isReceive ? 'Log as Income' : 'Log as Expense';

  // Fix: populate currency symbol dynamically (avoids doubling when fmt() already includes it)
  const curSym = document.getElementById('qr-tx-currency-sym');
  if(curSym) curSym.textContent = typeof getCurrency === 'function' ? getCurrency() : '₱';

  // Reset amount
  document.getElementById('qr-tx-amount').value = '';

  // Populate account card scroller — pre-select linked account if My QR
  const linkedAccId = (_qrDetailType === 'my' && record.linkedAccount) ? record.linkedAccount : null;
  _renderQRTxAccScroller(linkedAccId);

  // Populate category dropdown — filter by type
  const cats = db.categories
    ? db.categories.filter(c => c.type === (isReceive ? 'income' : 'expense'))
    : [];
  const catSel = document.getElementById('qr-tx-category');
  const defaultCat = isReceive ? 'QR Income' : 'QR Payment';
  catSel.innerHTML = '<option value="'+defaultCat+'">'+defaultCat+'</option>' +
    cats.map(c => '<option value="'+esc(c.name)+'">'+esc(c.name)+'</option>').join('');

  // Clear note
  document.getElementById('qr-tx-note').value = '';

  // Reset fee
  const feeInput = document.getElementById('qr-tx-fee');
  const totalPreview = document.getElementById('qr-tx-total-preview');
  if(feeInput) feeInput.value = '';
  if(totalPreview) totalPreview.style.display = 'none';

  // Wire fee + amount → total preview
  const updateTotal = () => {
    const amt = parseFloat(document.getElementById('qr-tx-amount').value)||0;
    const fee = parseFloat(feeInput.value)||0;
    if(amt > 0 && fee > 0){
      totalPreview.textContent = `Amount ${fmt(amt)} + Fee ${fmt(fee)} = Total deducted: ${fmt(amt+fee)}`;
      totalPreview.style.display = 'block';
    } else {
      totalPreview.style.display = 'none';
    }
  };
  if(feeInput){ feeInput.oninput = updateTotal; }
  document.getElementById('qr-tx-amount').oninput = updateTotal;

  // Store mode for confirmQRTransaction
  document.getElementById('modal-qr-tx').dataset.mode = mode;
  document.getElementById('modal-qr-tx').dataset.contact = contactName;

  openModal('modal-qr-tx');
  _initModalSwipe('modal-qr-tx');
  setTimeout(() => document.getElementById('qr-tx-amount').focus(), 120);
}

// ── Confirm and save the transaction ──
function confirmQRTransaction(){
  const modal     = document.getElementById('modal-qr-tx');
  const mode      = modal.dataset.mode;
  const contact   = modal.dataset.contact || '';
  const isReceive = mode === 'receive';

  // Validation: must be a real positive number
  const rawAmt = parseFloat(document.getElementById('qr-tx-amount').value);
  if(!rawAmt || isNaN(rawAmt) || rawAmt <= 0){
    showToast('Please enter a valid amount greater than zero', 'error');
    return;
  }

  const feeAmt = parseFloat(document.getElementById('qr-tx-fee')?.value)||0;
  const totalDeducted = rawAmt + (isReceive ? 0 : feeAmt); // fee only on expense

  const accountId = document.getElementById('qr-tx-account').value;
  if(!accountId){ showToast('Please select an account', 'error'); return; }

  const acc = db.accounts.find(a => a.id === accountId);

  // Validation: block expense that would overdraw (amount + fee)
  if(!isReceive && acc){
    if(totalDeducted > acc.balance){
      const shortage = totalDeducted - acc.balance;
      showToast(
        'Insufficient balance! ' + esc(acc.name) +
        ' only has ' + fmt(acc.balance) + '. Short by ' + fmt(shortage) +
        (feeAmt > 0 ? ' (includes ' + fmt(feeAmt) + ' fee)' : ''),
        'error'
      );
      if(typeof _shakeEl === 'function') _shakeEl(document.getElementById('qr-tx-amount-wrap'));
      return;
    }
  }

  const category  = document.getElementById('qr-tx-category').value || (isReceive ? 'QR Income' : 'QR Payment');
  const note      = document.getElementById('qr-tx-note').value.trim();
  const txType    = isReceive ? 'income' : 'expense';
  const now       = Date.now();

  // Main transaction
  const tx = {
    id:          uid(),
    type:        txType,
    amount:      rawAmt,
    category:    category,
    accountId:   accountId,
    date:        today(),
    desc:        note || ('QR: ' + contact),
    ref:         'QR: ' + contact,
    recurringId: null,
    createdAt:   now
  };
  db.transactions.unshift(tx);
  if(acc){
    if(txType === 'income')  acc.balance += rawAmt;
    if(txType === 'expense') acc.balance -= rawAmt;
  }

  // Fee as separate expense transaction
  if(!isReceive && feeAmt > 0){
    const feeTx = {
      id:          uid(),
      type:        'expense',
      amount:      feeAmt,
      category:    'Bank Fees',
      accountId:   accountId,
      date:        today(),
      desc:        'Transaction fee · QR: ' + contact,
      ref:         'QR: ' + contact,
      recurringId: null,
      createdAt:   now + 1
    };
    db.transactions.unshift(feeTx);
    if(acc) acc.balance -= feeAmt;
  }

  saveDB();
  _dismissPayModal('modal-qr-tx');

  const sign = isReceive ? '+' : '-';
  const feeNote = (!isReceive && feeAmt > 0) ? ' + ' + fmt(feeAmt) + ' fee' : '';
  showToast(
    isReceive
      ? sign + fmt(rawAmt) + ' received and logged!'
      : sign + fmt(rawAmt) + feeNote + ' logged!',
    isReceive ? 'success' : 'error'
  );

  if(typeof renderHome       === 'function') renderHome();
  if(typeof renderTransactions === 'function') renderTransactions();

  // Refresh transaction history panel on detail screen
  renderQRDetailHistory();
}

// Transaction history list for the current QR detail screen
function renderQRDetailHistory(page){
  const el = document.getElementById('qrd-tx-history');
  if(!el) return;

  const record = _qrDetailType === 'my'
    ? db.qrCodes.find(q => q.id === _qrDetailId)
    : db.qrContacts.find(c => c.id === _qrDetailId);
  if(!record){ el.innerHTML = ''; return; }

  const contactName = (_qrDetailType === 'my' ? record.label : record.name).toLowerCase();
  const prefix = 'qr: ' + contactName;
  const allTxs = db.transactions
    .filter(t => {
      const ref  = (t.ref  || '').toLowerCase();
      const desc = (t.desc || '').toLowerCase();
      return ref === prefix || desc === prefix || desc.startsWith(prefix) || ref.startsWith(prefix);
    })
    .sort((a,b) => (b.createdAt||0) - (a.createdAt||0));

  if(!allTxs.length){
    el.innerHTML =
      '<div style="text-align:center;padding:28px 20px;color:var(--text3);font-size:13px">' +
      'No transactions recorded for this QR code yet.</div>';
    return;
  }

  const PAGE_SIZE = 20;
  const totalPages = Math.max(1, Math.ceil(allTxs.length / PAGE_SIZE));
  if(window._qrdTxPage === undefined || page !== undefined) window._qrdTxPage = page || 0;
  window._qrdTxPage = Math.min(window._qrdTxPage, totalPages - 1);
  const txs = allTxs.slice(window._qrdTxPage * PAGE_SIZE, (window._qrdTxPage + 1) * PAGE_SIZE);

  const todayStr = today();

  // Totals summary (always from ALL txs)
  const totalInc = allTxs.filter(t => t.type === 'income').reduce((s,t) => s + t.amount, 0);
  const totalExp = allTxs.filter(t => t.type === 'expense').reduce((s,t) => s + t.amount, 0);
  const summaryParts = [];
  if(totalInc > 0) summaryParts.push(`<span style="color:var(--emerald);font-weight:700">+${fmt(totalInc)}</span> received`);
  if(totalExp > 0) summaryParts.push(`<span style="color:var(--rose);font-weight:700">−${fmt(totalExp)}</span> paid`);

  let html =
    '<div style="padding:14px 16px 4px;font-size:10px;font-weight:700;' +
    'color:var(--text3);text-transform:uppercase;letter-spacing:.8px;' +
    'border-top:1px solid var(--border);margin-top:4px;display:flex;align-items:center;justify-content:space-between">'+
    '<span>Transaction History (' + allTxs.length + ')</span>' +
    (summaryParts.length ? '<span style="font-size:11px;font-weight:500;text-transform:none;letter-spacing:0;color:var(--text2)">' + summaryParts.join(' · ') + '</span>' : '') +
    '</div>';

  txs.forEach(function(tx){
    const isInc   = tx.type === 'income';
    const sign    = isInc ? '+' : '-';
    const amtCls  = isInc ? 'income' : 'expense';
    const acc     = db.accounts.find(function(a){ return a.id === tx.accountId; });
    const catName = (tx.category || '').replace(/^\S+\s/, '');
    const heroIc  = typeof getHeroIcon === 'function' ? getHeroIcon(tx.category, tx.type) : '';
    const metaLine = [catName, acc ? acc.name : ''].filter(Boolean).join(' · ');
    const dl      = tx.date === todayStr ? 'Today'
      : new Date(tx.date + 'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});

    html +=
      '<div class="tx-card ' + tx.type + '" onclick="viewTx(\'' + tx.id + '\')">' +
        '<div class="tx-hero-icon ' + tx.type + '">' + heroIc + '</div>' +
        '<div class="tx-card-body">' +
          '<div class="tx-card-title">' + esc(tx.desc || catName) + '</div>' +
          '<div class="tx-card-sub">' + metaLine + '</div>' +
        '</div>' +
        '<div class="tx-card-right">' +
          '<div class="tx-card-amount ' + amtCls + '">' + sign + fmt(tx.amount) + '</div>' +
          '<div class="tx-card-date">' + dl + '</div>' +
        '</div>' +
      '</div>';
  });

  // Pagination controls
  if(totalPages > 1){
    const s = window._qrdTxPage * PAGE_SIZE + 1;
    const e = Math.min((window._qrdTxPage + 1) * PAGE_SIZE, allTxs.length);
    html += '<div class="acctx-pager" style="margin:4px 10px 12px">' +
      '<button class="acctx-pg-btn" ' + (window._qrdTxPage===0?'disabled':'') + ' onclick="window._qrdTxPage--;renderQRDetailHistory()">← Prev</button>' +
      '<span class="acctx-pg-info">' + s + '–' + e + ' of ' + allTxs.length + '</span>' +
      '<button class="acctx-pg-btn" ' + (window._qrdTxPage>=totalPages-1?'disabled':'') + ' onclick="window._qrdTxPage++;renderQRDetailHistory()">Next →</button>' +
      '</div>';
  }

  el.innerHTML = html;
}