// ===== ACCOUNTS =====

// ── Account type pill switcher (mirrors setTxType) ────────────────
function setAccType(type, btn){
  const sel = document.getElementById('acc-type');
  if(sel){ sel.value = type; toggleAccFields(); }
  document.querySelectorAll('#acc-type-pills .tx-type-pill').forEach(p => p.classList.remove('active'));
  if(btn) btn.classList.add('active');
  const modal = document.getElementById('modal-account');
  if(modal) modal.setAttribute('data-acc-type', type);
}
function _syncAccTypePills(type){
  document.querySelectorAll('#acc-type-pills .tx-type-pill').forEach(p => {
    p.classList.toggle('active', p.dataset.type === type);
  });
  const modal = document.getElementById('modal-account');
  if(modal) modal.setAttribute('data-acc-type', type || 'bank');
}

function toggleAccFields(){
  const type=document.getElementById('acc-type').value;
  const show=type==='bank'||type==='ewallet';
  document.getElementById('acc-num-group').style.display=show?'':'none';
  document.getElementById('acc-holder-group').style.display=show?'':'none';
}
// ── Named colour labels for live preview ─────────────────────────
const ACC_COLOR_NAMES = {
  '#3B82F6':'Ocean Blue','#10B981':'Emerald','#F59E0B':'Amber',
  '#E11D48':'Rose Red','#14B8A6':'Teal','#8B5CF6':'Violet',
  '#06B6D4':'Cyan','#84CC16':'Lime','#F97316':'Orange',
  '#6366F1':'Indigo','#EC4899':'Pink','#A855F7':'Purple',
  '#22C55E':'Green','#0EA5E9':'Sky Blue','#D946EF':'Fuchsia',
  '#FB923C':'Peach','#FBBF24':'Gold','#34D399':'Mint',
};

function buildColorGrid(selected){
  const grid = document.getElementById('color-grid');
  if(!grid) return;
  grid.className = 'acc-color-grid';
  grid.innerHTML = COLOR_PALETTE.map(c =>
    `<div class="acc-color-swatch${c===selected?' selected':''}"
       style="background:${c};color:${c}"
       onclick="selectColor('${c}',this)"
       title="${ACC_COLOR_NAMES[c]||c}"></div>`
  ).join('');
  _updateColorPreview(selected);
}
function selectColor(c, el){
  selectedAccColor = c;
  document.querySelectorAll('.acc-color-swatch').forEach(s => s.classList.remove('selected'));
  el.classList.add('selected');
  _updateColorPreview(c);
}
function _updateColorPreview(c){
  const bar   = document.getElementById('acc-color-preview-bar');
  const label = document.getElementById('acc-color-preview-label');
  if(bar)   bar.style.background = c || '#3B82F6';
  if(label) label.textContent = ACC_COLOR_NAMES[c] || 'Custom';
}

// ===== V5 MORE DRAWER =====
function openMoreDrawer(){
  const salaryItem=document.getElementById('more-salary-item');
  if(salaryItem){
    const cur=(db&&db.settings&&db.settings.currency)?db.settings.currency:'₱|PHP';
    salaryItem.style.display=(cur==='₱|PHP')?'':'none';
  }
  document.getElementById('more-drawer').classList.add('open');
  document.getElementById('more-drawer-overlay').classList.add('open');
}
function closeMoreDrawer(){
  document.getElementById('more-drawer').classList.remove('open');
  document.getElementById('more-drawer-overlay').classList.remove('open');
}
// ===== V5 CONTACTS SHEET =====
function openContactsSheet(){
  const sheet=document.getElementById('v5-contacts-sheet');
  const overlay=document.getElementById('v5-sheet-overlay');
  const list=document.getElementById('v5-contacts-list');
  if(!db.qrContacts||!db.qrContacts.length){
    list.innerHTML='<div style="text-align:center;padding:24px;color:var(--text3);font-size:13px">No contacts yet.<br>Add contacts in Accounts → QR Payments → Contacts</div>';
  } else {
    list.innerHTML=db.qrContacts.map(c=>`
      <div style="display:flex;align-items:center;gap:12px;padding:12px;border-radius:14px;background:var(--bg3);margin-bottom:8px;cursor:pointer" onclick="closeContactsSheet();showScreen('accounts');currentAccountsTab='qr';currentQRSubTab='contacts';renderAccountsScreen()">
        <div style="width:40px;height:40px;border-radius:50%;background:var(--card2);display:flex;align-items:center;justify-content:center;font-size:18px;overflow:hidden;flex-shrink:0">${c.profileImage?`<img src="${c.profileImage}" style="width:100%;height:100%;object-fit:cover">`:c.name.charAt(0).toUpperCase()}</div>
        <div><div style="font-size:13px;font-weight:600;color:var(--text)">${esc(c.name)}</div><div style="font-size:11px;color:var(--text3)">${c.type||'Contact'}</div></div>
      </div>`).join('');
  }
  sheet.classList.add('open');
  overlay.classList.add('open');
}
function closeContactsSheet(){
  document.getElementById('v5-contacts-sheet').classList.remove('open');
  document.getElementById('v5-sheet-overlay').classList.remove('open');
}
// ===== V5 QUICK ACTIONS =====
function openQARequest(){ showScreen('qr'); }
function openQAPay(){ showToast('Select a contact to pay via QR','info'); openContactsSheet(); }
