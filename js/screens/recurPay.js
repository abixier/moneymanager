function _renderRecurPayAccScroller(scrollerId, selectId, selectedId){
  const wrap = document.getElementById(scrollerId);
  const sel  = document.getElementById(selectId);
  if(!wrap || !db.accounts.length) return;
  const sorted = [...db.accounts].sort((a,b) => a.id===selectedId?-1:b.id===selectedId?1:0);
  const selId = selectedId || sorted[0]?.id || null;
  if(sel){ sel.innerHTML = sorted.map(a=>`<option value="${a.id}">${esc(a.name)}</option>`).join(''); sel.value = selId||''; }
  wrap.innerHTML = sorted.map(a=>{
    const grad=getCardGradient(a.color||'#7c83fd');
    const color=a.color||'#7c83fd';
    const typeLabel=a.type==='ewallet'?'E-Wallet':a.type==='bank'?'Bank':'Cash';
    return `<div class="tx-acc-mini-card${a.id===selId?' selected':''}"
      style="background:linear-gradient(${grad});--card-color:${color}"
      onclick="_recurPaySelectAcc('${scrollerId}','${selectId}','${a.id}')"
      data-acc-id="${a.id}">
      <div class="tx-acc-mini-card-check"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.75 6 6 9-13.5"/></svg></div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:4px">
        <span style="opacity:.75">${accIconSvg(a.type,'rgba(255,255,255,.8)',16)}</span>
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
function _recurPaySelectAcc(scrollerId, selectId, accId){
  if(navigator.vibrate) navigator.vibrate(6);
  const sel = document.getElementById(selectId);
  if(sel) sel.value = accId;
  document.querySelectorAll(`#${scrollerId} .tx-acc-mini-card`).forEach(c=>
    c.classList.toggle('selected', c.dataset.accId===accId)
  );
  window._rcPayInteracted = true;
  checkRecurPayWarning();
}

const _IC_WARN = `<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"/></svg>`;
const _IC_CAL  = `<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5"/></svg>`;

// ─── COMPACT HERO STRIP ───────────────────────────────────────────────────────
function _buildPayHeroStrip(r) {
  const tc         = r.type;
  const amtColor   = tc==='income'  ? 'var(--income)'     : tc==='transfer' ? 'var(--violet)' : 'var(--expense)';
  const accentBg   = tc==='expense' ? 'var(--rose-bg)'    : tc==='income'   ? 'var(--emerald-bg)' : 'var(--amber-bg)';
  const accentColor= tc==='expense' ? 'var(--rose)'       : tc==='income'   ? 'var(--emerald)'    : 'var(--amber)';
  const amtSign    = tc==='income'  ? '+' : tc==='transfer' ? '' : '-';
  const amtPrefix  = tc==='transfer' ? '&#8596;&thinsp;' : '';
  const catName    = r.category ? r.category.replace(/^\S+\s/, '') : '';
  const freqLabel  = RECUR_FREQ_LABELS[r.frequency] || r.frequency;
  const heroIcRaw  = typeof getHeroIcon === 'function' ? getHeroIcon(r.category, tc) : '';
  const heroIc     = heroIcRaw.replace('<svg ', '<svg width="18" height="18" ');
  return `<div style="display:flex;align-items:center;gap:12px;background:var(--bg3);border:1px solid var(--border);border-radius:12px;padding:12px 14px;margin-bottom:16px">
    <div style="width:38px;height:38px;border-radius:10px;background:${accentBg};border:1px solid ${accentColor}22;display:flex;align-items:center;justify-content:center;flex-shrink:0;color:${accentColor}">${heroIc}</div>
    <div style="flex:1;min-width:0">
      <div style="font-size:13px;font-weight:700;color:var(--text1);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(catName)}</div>
      <div style="font-size:11px;color:var(--text3);margin-top:2px">${freqLabel}</div>
    </div>
    <div style="font-family:var(--font);font-size:20px;font-weight:800;color:${amtColor};flex-shrink:0">${amtSign}${amtPrefix}${fmt(r.amount)}</div>
  </div>`;
}

// ─── SINGLE CHIP (no status label — tab context makes it clear) ───────────────
function _buildPayChip(s, group, idx, amtColor, amtSign, amount, checked, inputType) {
  const isMissed  = s.status === 'missed';
  const isCurrent = s.status === 'current';
  const chipColor = isMissed ? 'var(--rose)' : isCurrent ? 'var(--amber)' : 'var(--blue)';
  const chipTint  = isMissed ? 'rgba(225,29,72,.07)' : isCurrent ? 'rgba(245,158,11,.07)' : 'rgba(59,130,246,.07)';
  const isRadio   = inputType === 'radio';
  const bg        = checked ? chipTint : 'var(--bg3)';
  const border    = checked ? chipColor : 'var(--border)';
  const inputAttrs= isRadio
    ? `type="radio" name="recur-recv-occ" value="${s.date}" ${checked?'checked':''} onchange="highlightRecurRecvChip()" style="accent-color:${chipColor}"`
    : `type="checkbox" name="recur-pay-occ-${group}" value="${s.date}" ${checked?'checked':''} onchange="${group==='rv'?'_toggleRecvCheck':'_togglePayCheck'}('${s.date}')" style="accent-color:${chipColor};width:16px;height:16px;flex-shrink:0"`;
  return `<label style="display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:10px;background:${bg};border:1.5px solid ${border};cursor:pointer;transition:background .15s,border .15s" id="recur-pay-chip-${group}-${idx}" data-date="${s.date}" data-chip-color="${chipColor}" data-chip-tint="${chipTint}">
    <input ${inputAttrs}>
    <div style="flex:1;min-width:0">
      <div style="font-size:13px;font-weight:700">${fmtDate(s.date)}</div>
    </div>
    <div style="font-family:var(--mono);font-size:13px;font-weight:700;color:${amtColor};flex-shrink:0">${amtSign}${fmt(amount)}</div>
  </label>`;
}

// Persist checkbox state across page turns using a Set of selected dates
function _togglePayCheck(date) {
  if (!window._rcPayChecked) window._rcPayChecked = new Set();
  if (window._rcPayChecked.has(date)) {
    window._rcPayChecked.delete(date);
  } else {
    window._rcPayChecked.add(date);
  }
  window._rcPayInteracted = true;
  updateRecurPayAmount();
}

// ─── PAGINATION ───────────────────────────────────────────────────────────────
const _PAY_PAGE_SIZE = 5;

function _renderOccPage(group, list, amtColor, amtSign, amount, inputType) {
  const pageKey   = group === 'od' ? '_rcPayPageOD' : '_rcPayPageUP';
  const page      = window[pageKey] || 0;
  const total     = list.length;
  const pages     = Math.ceil(total / _PAY_PAGE_SIZE);
  const start     = page * _PAY_PAGE_SIZE;
  const slice     = list.slice(start, start + _PAY_PAGE_SIZE);
  const checked   = window._rcPayChecked || new Set();
  // Auto-select first item only on initial load (Set empty)
  const isInit    = checked.size === 0;

  let html = `<div id="recur-pay-occ-${group}-items" style="display:flex;flex-direction:column;gap:6px">`;
  html += slice.map((s, i) => {
    const absIdx   = start + i;
    const isChecked = inputType === 'checkbox'
      ? (checked.has(s.date) || (isInit && absIdx === 0))
      : (absIdx === 0);
    // Seed the Set on first render
    if (inputType === 'checkbox' && isInit && absIdx === 0) checked.add(s.date);
    return _buildPayChip(s, group, absIdx, amtColor, amtSign, amount, isChecked, inputType);
  }).join('');
  html += `</div>`;

  if (pages > 1) {
    const from = start + 1;
    const to   = Math.min(start + _PAY_PAGE_SIZE, total);
    html += `<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 2px 2px">
      <button onclick="_setPayOccPage('${group}',${page-1})" ${page===0?'disabled':''} style="width:30px;height:30px;border-radius:8px;border:1px solid var(--border);background:var(--bg3);color:${page===0?'var(--text3)':'var(--text)'};cursor:${page===0?'default':'pointer'};display:flex;align-items:center;justify-content:center">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 19-7-7 7-7"/></svg>
      </button>
      <div style="display:flex;flex-direction:column;align-items:center;gap:2px">
        <span style="font-size:11px;color:var(--text3);font-weight:600">${from}–${to} of ${total}</span>
        <span class="rc-page-sel-note" style="font-size:11px;font-weight:600;display:block;text-align:center"></span>
      </div>
      <button onclick="_setPayOccPage('${group}',${page+1})" ${page>=pages-1?'disabled':''} style="width:30px;height:30px;border-radius:8px;border:1px solid var(--border);background:var(--bg3);color:${page>=pages-1?'var(--text3)':'var(--text)'};cursor:${page>=pages-1?'default':'pointer'};display:flex;align-items:center;justify-content:center">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>
      </button>
    </div>`;
  }
  return html;
}

function _setPayOccPage(group, page) {
  const pageKey   = group === 'od' ? '_rcPayPageOD' : '_rcPayPageUP';
  const listKey   = group === 'od' ? '_rcPayListOD' : '_rcPayListUP';
  const ctxKey    = group === 'od' ? '_rcPayCtxOD'  : '_rcPayCtxUP';
  const panelId   = group === 'od' ? 'recur-pay-occ-overdue' : 'recur-pay-occ-upcoming';
  const list  = window[listKey] || [];
  const pages = Math.ceil(list.length / _PAY_PAGE_SIZE);
  window[pageKey] = Math.max(0, Math.min(page, pages - 1));
  const ctx   = window[ctxKey] || {};
  const panel = document.getElementById(panelId);
  if (panel) panel.innerHTML = _renderOccPage(group, list, ctx.amtColor, ctx.amtSign, ctx.amount, ctx.inputType);
  updateRecurPayAmount();
}

// ─── TABBED OCCURRENCES ───────────────────────────────────────────────────────
// Tab order: Upcoming first, Overdue second
function _buildPayOccTabs(overdueList, upcomingList, amtColor, amtSign, amount) {
  const hasOD  = overdueList.length > 0;
  const hasUP  = upcomingList.length > 0;
  // Default to upcoming tab (first); switch to overdue only if no upcoming items
  const defTab = hasUP ? 'upcoming' : 'overdue';

  // Store lists + context for pagination callbacks
  window._rcPayListOD = overdueList;
  window._rcPayListUP = upcomingList;
  window._rcPayCtxOD  = { amtColor, amtSign, amount, inputType: 'checkbox' };
  window._rcPayCtxUP  = { amtColor, amtSign, amount, inputType: 'checkbox' };

  let html = '';

  if (hasOD && hasUP) {
    html += `<div style="display:flex;gap:0;border-bottom:1px solid var(--border);margin-bottom:10px">
      <button id="recur-occ-tab-upcoming" onclick="switchPayOccTab('upcoming')"
        style="flex:1;padding:9px 4px;font-size:11px;font-weight:700;color:${defTab==='upcoming'?'var(--blue)':'var(--text3)'};background:none;border:none;border-bottom:2px solid ${defTab==='upcoming'?'var(--blue)':'transparent'};cursor:pointer;font-family:var(--font);transition:all .15s;display:flex;align-items:center;justify-content:center;gap:5px">
        Upcoming
        <span style="background:var(--blue);color:#fff;border-radius:99px;padding:1px 6px;font-size:9px;font-weight:800">${upcomingList.length}</span>
      </button>
      <button id="recur-occ-tab-overdue" onclick="switchPayOccTab('overdue')"
        style="flex:1;padding:9px 4px;font-size:11px;font-weight:700;color:${defTab==='overdue'?'var(--rose)':'var(--text3)'};background:none;border:none;border-bottom:2px solid ${defTab==='overdue'?'var(--rose)':'transparent'};cursor:pointer;font-family:var(--font);transition:all .15s;display:flex;align-items:center;justify-content:center;gap:5px">
        Overdue
        <span style="background:var(--rose);color:#fff;border-radius:99px;padding:1px 6px;font-size:9px;font-weight:800">${overdueList.length}</span>
      </button>
    </div>`;
  } else if (hasOD) {
    html += `<div style="font-size:11px;font-weight:700;color:var(--rose);margin-bottom:8px;display:flex;align-items:center;gap:4px">${_IC_WARN} ${overdueList.length} overdue occurrence${overdueList.length>1?'s':''}</div>`;
  }

  if (hasUP) {
    html += `<div id="recur-pay-occ-upcoming" style="display:${defTab==='upcoming'?'block':'none'}">`;
    html += _renderOccPage('up', upcomingList, amtColor, amtSign, amount, 'checkbox');
    html += `</div>`;
  }
  if (hasOD) {
    html += `<div id="recur-pay-occ-overdue" style="display:${defTab==='overdue'?'block':'none'}">`;
    html += _renderOccPage('od', overdueList, amtColor, amtSign, amount, 'checkbox');
    html += `</div>`;
  }
  if (!hasOD && !hasUP) {
    html += `<div style="font-size:12px;color:var(--text3);padding:14px;text-align:center;background:var(--bg3);border-radius:10px">All occurrences up to date</div>`;
  }
  return html;
}

function switchPayOccTab(tab) {
  const up = document.getElementById('recur-pay-occ-upcoming');
  const od = document.getElementById('recur-pay-occ-overdue');
  const ub = document.getElementById('recur-occ-tab-upcoming');
  const ob = document.getElementById('recur-occ-tab-overdue');
  if (up) up.style.display = tab==='upcoming' ? 'block' : 'none';
  if (od) od.style.display = tab==='overdue'  ? 'block' : 'none';
  if (ub) { ub.style.color = tab==='upcoming' ? 'var(--blue)' : 'var(--text3)'; ub.style.borderBottomColor = tab==='upcoming' ? 'var(--blue)' : 'transparent'; }
  if (ob) { ob.style.color = tab==='overdue'  ? 'var(--rose)' : 'var(--text3)'; ob.style.borderBottomColor = tab==='overdue' ? 'var(--rose)' : 'transparent'; }
}

// ─── SWIPE-DOWN TO CLOSE ──────────────────────────────────────────────────────
function _initModalSwipe(overlayId) {
  const overlay = document.getElementById(overlayId);
  if (!overlay || overlay._swipeInit) return;
  overlay._swipeInit = true;

  let startY = 0, lastY = 0, dragging = false, startTime = 0;

  const getModal = () => overlay.querySelector('.modal');

  function onStart(e) {
    const modal = getModal(); if (!modal) return;
    const handle = modal.querySelector('.modal-handle');
    const fromHandle = handle && handle.contains(e.target);
    // Only drag when touching the handle OR when modal is scrolled to very top
    if (!fromHandle && modal.scrollTop > 2) return;
    startY    = (e.touches ? e.touches[0] : e).clientY;
    lastY     = startY;
    startTime = Date.now();
    dragging  = true;
    modal.style.transition = 'none';
    overlay.style.transition = 'none';
  }
  function onMove(e) {
    if (!dragging) return;
    const modal = getModal(); if (!modal) return;
    lastY = (e.touches ? e.touches[0] : e).clientY;
    const raw = lastY - startY;
    if (raw < 0) return; // block upward drag
    // Rubber-band damping — feels less mechanical
    const damped = raw * 0.58;
    modal.style.transform = `translateY(${damped}px)`;
    const fade = Math.min(1 - damped / 260, 1);
    overlay.style.background = `rgba(0,0,0,${(0.72 * fade).toFixed(3)})`;
  }
  function onEnd() {
    if (!dragging) return;
    dragging = false;
    const modal = getModal(); if (!modal) return;
    const raw      = lastY - startY;
    const damped   = raw * 0.58;
    const elapsed  = Math.max(1, Date.now() - startTime);
    const velocity = raw / elapsed; // px/ms

    if (damped > 130 || velocity > 0.55) {
      // Dismiss
      modal.style.transition    = 'transform .28s cubic-bezier(.4,0,1,1)';
      overlay.style.transition  = 'background .28s';
      modal.style.transform     = 'translateY(110%)';
      overlay.style.background  = 'rgba(0,0,0,0)';
      setTimeout(() => {
        overlay.classList.remove('open');
        modal.style.transition   = '';
        modal.style.transform    = '';
        overlay.style.transition = '';
        overlay.style.background = '';
      }, 285);
    } else {
      // Snap back with spring
      modal.style.transition    = 'transform .34s cubic-bezier(.34,1.15,.64,1)';
      overlay.style.transition  = 'background .34s';
      modal.style.transform     = 'translateY(0)';
      overlay.style.background  = '';
      setTimeout(() => {
        modal.style.transition   = '';
        overlay.style.transition = '';
      }, 340);
    }
    startY = lastY = 0;
  }

  overlay.addEventListener('touchstart', onStart, { passive: true });
  overlay.addEventListener('touchmove',  onMove,  { passive: true });
  overlay.addEventListener('touchend',   onEnd,   { passive: true });
}

// ─── OPTIONAL FIELDS TOGGLE ──────────────────────────────────────────────────
function togglePayMore() {
  const fields  = document.getElementById('recur-pay-more-fields');
  const chevron = document.getElementById('recur-pay-more-chevron');
  if (!fields) return;
  const isOpen = fields.classList.contains('open');
  // Toggle class (CSS transition) + inline styles as fallback
  fields.classList.toggle('open', !isOpen);
  fields.style.overflow   = 'hidden';
  fields.style.transition = 'max-height .35s cubic-bezier(.4,0,.2,1), opacity .25s ease';
  if (!isOpen) {
    fields.style.maxHeight = fields.scrollHeight + 'px';
    fields.style.opacity   = '1';
    if (chevron) chevron.style.transform = 'rotate(180deg)';
  } else {
    fields.style.maxHeight = '0';
    fields.style.opacity   = '0';
    if (chevron) chevron.style.transform = 'rotate(0deg)';
  }
}

// Smooth slide-down dismiss for the pay modal
function _dismissPayModal(modalId) {
  const overlay = document.getElementById(modalId);
  if (!overlay) return;
  overlay.classList.add('dismissing');
  setTimeout(() => {
    overlay.classList.remove('open', 'dismissing');
    // Reset modal transform after dismiss
    const modal = overlay.querySelector('.modal');
    if (modal) modal.style.animation = '';
  }, 285);
}

// ─── OPEN MODAL ───────────────────────────────────────────────────────────────
function openRecurPay(id) {
  const r = db.recurring.find(r => r.id === id); if (!r) return;
  payingRecurId = id;
  // Reset pagination + selection state on each open
  window._rcPayPageOD    = 0;
  window._rcPayPageUP    = 0;
  window._rcPayChecked   = new Set();
  window._rcPayInteracted = false;
  // Reset fees & notes to closed — NO display:none, use max-height only
  const _mf = document.getElementById('recur-pay-more-fields');
  const _mc = document.getElementById('recur-pay-more-chevron');
  if (_mf) {
    _mf.classList.remove('open');
    _mf.style.display    = '';      // clear any stale display:none
    _mf.style.maxHeight  = '0';
    _mf.style.opacity    = '0';
    _mf.style.overflow   = 'hidden';
  }
  if (_mc) _mc.style.transform = 'rotate(0deg)';

  if (r.type === 'income') {
    document.getElementById('recur-receive-title').textContent = r.name;
    document.getElementById('recur-receive-detail').innerHTML  = _buildPayHeroStrip(r);
    const schedule = generateRecurringSchedule(r);
    const pending  = schedule.filter(s => s.status==='missed' || s.status==='current').slice(0, 60);
    const occEl    = document.getElementById('recur-receive-occurrences');
    if (pending.length) {
      occEl.innerHTML = `<div style="display:flex;flex-direction:column;gap:6px">` +
        pending.map((s,i) => _buildPayChip(s,'rv',i,'var(--income)','+',r.amount,false,'checkbox')).join('') +
        `</div>`;
    } else {
      occEl.innerHTML = `<div style="font-size:12px;color:var(--text3);padding:14px;text-align:center;background:var(--bg3);border-radius:10px">No pending occurrences — all up to date</div>`;
    }
    // Init checked Set for receive modal (same pattern as Pay modal)
    window._rcRecvChecked = new Set();
    document.getElementById('recur-receive-amount').value = r.amount;
    document.getElementById('recur-receive-date').value   = today();
    document.getElementById('recur-receive-date').max     = today();
    document.getElementById('recur-receive-ref').value    = '';
    _renderRecurPayAccScroller('recur-receive-acc-scroller','recur-receive-account',r.accountId);
    openModal('modal-recur-receive');
    _initModalSwipe('modal-recur-receive');

  } else if (r.type === 'transfer') {
    document.getElementById('recur-pay-title').textContent = r.name;
    document.getElementById('recur-pay-detail').innerHTML  = _buildPayHeroStrip(r);
    const schedule    = generateRecurringSchedule(r);
    const overdueList = schedule.filter(s=>s.status==='missed').slice(0,60);
    const upcomingList= schedule.filter(s=>s.status==='current'||s.status==='upcoming').slice(0,60);
    document.getElementById('recur-pay-occurrences').innerHTML = _buildPayOccTabs(overdueList,upcomingList,'var(--violet)','',r.amount);
    updateRecurPayAmount();
    document.getElementById('recur-pay-date').value       = today();
    document.getElementById('recur-pay-date').max         = today();
    document.getElementById('recur-pay-ref').value        = '';
    document.getElementById('recur-pay-tx-fee').value     = '';
    document.getElementById('recur-pay-late-fee').value   = '';
    document.getElementById('recur-pay-balance-warning').style.display = 'none';
    const _lbl=document.getElementById('recur-pay-account-label'); if(_lbl) _lbl.textContent='from account';
    const _ptg=document.getElementById('recur-pay-to-group');      if(_ptg) _ptg.style.display='';
    const fromOpts=db.accounts.map(a=>`<option value="${a.id}"${a.id===r.accountId?' selected':''}>${ACC_ICONS[a.type]} ${esc(a.name)} (${fmt(a.balance)})</option>`).join('')||'<option value="">No accounts</option>';
    const toOpts  =db.accounts.map(a=>`<option value="${a.id}"${a.id===r.toAccountId?' selected':''}>${ACC_ICONS[a.type]} ${esc(a.name)} (${fmt(a.balance)})</option>`).join('')||'<option value="">No accounts</option>';
    document.getElementById('recur-pay-account').innerHTML=fromOpts;
    const _pta=document.getElementById('recur-pay-to-account'); if(_pta) _pta.innerHTML=toOpts;
    const _sucBtn=document.querySelector('#modal-recur-pay .btn-success'); if(_sucBtn) _sucBtn.textContent='Execute Transfer';
    openModal('modal-recur-pay');
    _initModalSwipe('modal-recur-pay');

  } else {
    document.getElementById('recur-pay-title').textContent = r.name;
    document.getElementById('recur-pay-detail').innerHTML  = _buildPayHeroStrip(r);
    const schedule    = generateRecurringSchedule(r);
    const overdueList = schedule.filter(s=>s.status==='missed').slice(0,60);
    const upcomingList= schedule.filter(s=>s.status==='current'||s.status==='upcoming').slice(0,60);
    document.getElementById('recur-pay-occurrences').innerHTML = _buildPayOccTabs(overdueList,upcomingList,'var(--expense)','-',r.amount);
    updateRecurPayAmount();
    document.getElementById('recur-pay-date').value       = today();
    document.getElementById('recur-pay-date').max         = today();
    document.getElementById('recur-pay-ref').value        = '';
    document.getElementById('recur-pay-tx-fee').value     = '';
    document.getElementById('recur-pay-late-fee').value   = '';
    document.getElementById('recur-pay-balance-warning').style.display = 'none';
    _renderRecurPayAccScroller('recur-pay-acc-scroller','recur-pay-account',r.accountId);
    const _lbl2=document.getElementById('recur-pay-account-label'); if(_lbl2) _lbl2.textContent='pay from account';
    const _ptg2=document.getElementById('recur-pay-to-group');      if(_ptg2) _ptg2.style.display='none';
    const _sucBtn2=document.querySelector('#modal-recur-pay .btn-success'); if(_sucBtn2) _sucBtn2.textContent='Record Payment';
    openModal('modal-recur-pay');
    _initModalSwipe('modal-recur-pay');
  }
}

function updateRecurPayAmount() {
  const r = db.recurring.find(r => r.id === payingRecurId); if (!r) return;
  if (!window._rcPayChecked) window._rcPayChecked = new Set();
  const checked = window._rcPayChecked;
  const count   = checked.size;
  const total   = r.amount * count;

  // Update amount display
  const amtEl = document.getElementById('recur-pay-amount');
  if (amtEl) amtEl.value = total > 0 ? total.toFixed(2) : '';

  // Refresh visible chip styles (tint bg + border) to match Set state
  document.querySelectorAll('#recur-pay-occurrences label[data-date]').forEach(lbl => {
    const date      = lbl.dataset.date;
    const isChecked = checked.has(date);
    const color     = lbl.dataset.chipColor || 'var(--accent)';
    const tint      = lbl.dataset.chipTint  || 'rgba(59,130,246,.07)';
    lbl.style.background   = isChecked ? tint       : 'var(--bg3)';
    lbl.style.borderColor  = isChecked ? color      : 'var(--border)';
    const cb = lbl.querySelector('input[type=checkbox]');
    if (cb) cb.checked = isChecked;
  });

  // Refresh pagination row selection note for both panels
  ['up','od'].forEach(group => {
    const listKey  = group === 'od' ? '_rcPayListOD' : '_rcPayListUP';
    const pageKey  = group === 'od' ? '_rcPayPageOD' : '_rcPayPageUP';
    const panelId  = group === 'od' ? 'recur-pay-occ-overdue' : 'recur-pay-occ-upcoming';
    const list     = window[listKey] || [];
    const page     = window[pageKey] || 0;
    const start    = page * _PAY_PAGE_SIZE;
    const slice    = list.slice(start, start + _PAY_PAGE_SIZE);
    const pageDates   = slice.map(s => s.date);
    const onThisPage  = pageDates.filter(d => checked.has(d)).length;
    const offPage     = checked.size - onThisPage;
    // Update the static .rc-page-sel-note span baked into the pagination row
    const panel = document.getElementById(panelId);
    if (!panel || list.length <= _PAY_PAGE_SIZE) return;
    const noteSpan = panel.querySelector('.rc-page-sel-note');
    if (!noteSpan) return;
    if (onThisPage > 0 && offPage > 0) {
      noteSpan.style.color = 'var(--blue)';
      noteSpan.textContent = `${onThisPage} here · ${offPage} on other pages`;
    } else if (onThisPage > 0) {
      noteSpan.style.color = 'var(--blue)';
      noteSpan.textContent = `${onThisPage} selected on this page`;
    } else if (offPage > 0) {
      noteSpan.style.color = 'var(--text3)';
      noteSpan.textContent = `${offPage} selected on other pages`;
    } else {
      noteSpan.textContent = '';
    }
  });

  // Global selection summary note
  const noteEl = document.getElementById('recur-pay-selection-note');
  if (noteEl) {
    const todayNow  = today();
    const dates     = [...window._rcPayChecked].sort();
    const advDates  = dates.filter(d => d > todayNow);
    const overDates = dates.filter(d => d <= todayNow);
    const advCount  = advDates.length;

    if (count === 0) {
      noteEl.style.display = 'block';
      noteEl.innerHTML = `<span style="color:var(--rose);display:inline-flex;align-items:center;gap:5px">${_IC_WARN} Select at least one occurrence to pay.</span>`;
    } else {
      let html = `<span style="display:inline-flex;align-items:center;gap:5px">${_IC_CAL} Paying <strong>${count} occurrence${count>1?'s':''}</strong> — total <strong>${fmt(total)}</strong></span>`;
      if (advCount > 0) {
        // Show advance payment notice like payable behavior
        const lastAdv = advDates[advDates.length - 1];
        html += `<br><span style="display:inline-flex;align-items:center;gap:5px;color:var(--amber);margin-top:4px">
          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>
          ${advCount === count
            ? `Advance payment${count>1?'s':''} — scheduled for ${count>1?fmtDate(dates[0])+' to '+fmtDate(lastAdv):fmtDate(dates[0])}`
            : `${overDates.length} overdue + ${advCount} advance payment${advCount>1?'s':''}`
          }
        </span>`;
      }
      noteEl.style.display = 'block';
      noteEl.innerHTML = html;
    }
  }
  checkRecurPayWarning();
}

function highlightRecurRecvChip() {
  document.querySelectorAll('#recur-receive-occurrences label').forEach(lbl => {
    const rb = lbl.querySelector('input[type=radio]');
    if (rb) lbl.style.borderColor = rb.checked ? 'var(--accent)' : 'var(--border)';
  });
}

function checkRecurPayWarning() {
  const r = db.recurring.find(r => r.id === payingRecurId); if (!r) return;
  // Only show inline warning after the user has interacted (selected chip or changed account)
  if (!window._rcPayInteracted) return;
  const amount   = parseFloat(document.getElementById('recur-pay-amount').value) || 0;
  const txFee    = parseFloat(document.getElementById('recur-pay-tx-fee').value)  || 0;
  const lateFee  = parseFloat(document.getElementById('recur-pay-late-fee').value) || 0;
  const totalOut = amount + txFee + lateFee;
  const accId    = document.getElementById('recur-pay-account').value;
  const acc      = db.accounts.find(a => a.id === accId);
  const wEl      = document.getElementById('recur-pay-balance-warning');
  if (acc && totalOut > acc.balance) {
    const parts = [];
    if (amount>0)  parts.push(`payment ${fmt(amount)}`);
    if (txFee>0)   parts.push(`tx fee ${fmt(txFee)}`);
    if (lateFee>0) parts.push(`late fee ${fmt(lateFee)}`);
    wEl.style.display = 'block';
    wEl.innerHTML = `<span style="display:inline-flex;align-items:center;gap:5px">${_IC_WARN} Insufficient balance! ${esc(acc.name)} has ${fmt(acc.balance)} but total (${parts.join(' + ')}) = ${fmt(totalOut)}.</span>`;
  } else {
    wEl.style.display = 'none';
  }
}

function executeRecurPay() {
  const r = db.recurring.find(r => r.id === payingRecurId); if (!r) return;
  // Read from persistent Set — captures selections across all pages
  if (!window._rcPayChecked) window._rcPayChecked = new Set();
  if (window._rcPayChecked.size === 0) {
    showToast('Select at least one occurrence to pay.', 'error');
    _shakeEl(document.getElementById('recur-pay-occurrences'));
    return;
  }
  const amount   = parseFloat(document.getElementById('recur-pay-amount').value) || 0;
  const accId    = document.getElementById('recur-pay-account').value;
  const payDate  = document.getElementById('recur-pay-date').value || today();
  const txFee    = parseFloat(document.getElementById('recur-pay-tx-fee').value) || 0;
  const lateFee  = parseFloat(document.getElementById('recur-pay-late-fee').value) || 0;
  const ref      = document.getElementById('recur-pay-ref').value.trim();
  const totalOut = amount + txFee + lateFee;

  if (amount <= 0) {
    showToast('Please enter a valid payment amount.', 'error');
    _shakeEl(document.getElementById('recur-pay-amount'));
    return;
  }
  const acc = db.accounts.find(a => a.id === accId);
  if (acc && totalOut > acc.balance) {
    // Inline warning already visible — shake only, no toast
    window._rcPayInteracted = true;
    checkRecurPayWarning();
    _shakeEl(document.getElementById('recur-pay-amount'));
    _shakeEl(document.getElementById('recur-pay-balance-warning'));
    return;
  }
  if (acc) {
    const reserve = acc.savingsReserve || 0;
    if (reserve > 0 && (acc.balance - totalOut) < reserve) {
      showToast(`This will dip below your savings reserve of ${fmt(reserve)} in ${esc(acc.name)}.`, 'warn');
    }
  }

  const occDates      = [...window._rcPayChecked];
  const occCount      = occDates.length;
  const perOcc        = amount / occCount;
  const isTransferPay = r.type === 'transfer';
  const toAccIdPay    = isTransferPay ? (document.getElementById('recur-pay-to-account')?.value || r.toAccountId) : null;
  if (isTransferPay && accId === toAccIdPay) { showToast('From and To accounts must be different', 'error'); return; }

  // Check if any selected date is in the future (advance payment)
  const todayStr2 = today();
  const hasAdvance = occDates.some(d => d > todayStr2);

  occDates.forEach((dateStr, i) => {
    const isAdvance  = dateStr > todayStr2;
    const dateLabel  = fmtDate(dateStr);
    const advanceTag = isAdvance ? ' [Advance]' : '';

    // Name first, date second — keeps the scheduled date fully visible
    // Single: "PLDT Fibr — Apr 12, 2026"
    // Multi:  "PLDT Fibr (1/3) — Apr 12, 2026 [Advance]"
    // Transfer: "PLDT Fibr ↔ (1/3) — Apr 12, 2026"
    const prefix = isTransferPay ? `${esc(r.name)} ↔` : esc(r.name);
    const txDesc = occCount > 1
      ? `${prefix} (${i+1}/${occCount}) — ${dateLabel}${advanceTag}`
      : `${prefix} — ${dateLabel}${advanceTag}`;

    const tx = {
      id: uid(),
      type: isTransferPay ? 'transfer' : 'expense',
      amount: perOcc,
      category: r.category || 'Transfer',
      accountId: accId,
      toAccountId: toAccIdPay,
      date: payDate,           // actual payment date
      ref,
      desc: txDesc,
      recurringId: r.id,
      recurringDate: dateStr,  // scheduled occurrence date
      isAdvancePayment: isAdvance,
      createdAt: Date.now()
    };
    db.transactions.unshift(tx);
    applyTransaction(tx);
  });

  if (txFee > 0) {
    if (acc) acc.balance -= txFee;
    db.transactions.unshift({ id: uid(), type: 'expense', amount: txFee, category: '💳 Fees', accountId: accId, date: payDate, ref, desc: `Transaction Fee: ${esc(r.name)}`, recurringId: r.id, createdAt: Date.now() });
  }
  if (lateFee > 0) {
    if (acc) acc.balance -= lateFee;
    db.transactions.unshift({ id: uid(), type: 'expense', amount: lateFee, category: '💳 Fees', accountId: accId, date: payDate, ref, desc: `Late Fee: ${esc(r.name)}`, recurringId: r.id, createdAt: Date.now() });
  }

  r.lastApplied = payDate;
  addLog('created', `Recurring paid: ${esc(r.name)} ${fmt(amount)} x ${occCount}`, r.id, 'recurring');
  _autoCompleteRecurIfDone(r); // ADDED
  saveDB();
  closeModal('modal-recur-pay');
  payingRecurId = null;
  const msg = occCount > 1
    ? `${esc(r.name)}: ${occCount} occurrences paid (${fmt(amount)})!`
    : `${esc(r.name)}: ${fmt(amount)} paid!`;
  showToast(msg, 'success');
  renderHome(); renderTransactions(); renderGoalsScreen(); renderCashFlow();
  renderRecurringScreenStandalone(); // ADDED
  if(typeof renderRcDetail === 'function') renderRcDetail(); // ADDED
}

function _toggleRecvCheck(date) {
  if (!window._rcRecvChecked) window._rcRecvChecked = new Set();
  if (window._rcRecvChecked.has(date)) { window._rcRecvChecked.delete(date); }
  else { window._rcRecvChecked.add(date); }
  const r = db.recurring.find(x => x.id === payingRecurId);
  if (r) {
    const count = Math.max(1, window._rcRecvChecked.size);
    const amtEl = document.getElementById('recur-receive-amount');
    if (amtEl) amtEl.value = (r.amount * count).toFixed(2);
  }
  // Tint selected chips
  document.querySelectorAll('#recur-receive-occurrences label[data-chip-date]').forEach(lbl => {
    const d = lbl.getAttribute('data-chip-date');
    const on = window._rcRecvChecked.has(d);
    lbl.style.borderColor = on ? 'var(--income)' : 'var(--border)';
    lbl.style.background  = on ? 'rgba(0,200,151,.07)' : '';
  });
}

function executeRecurReceive() {
  const r = db.recurring.find(r => r.id === payingRecurId); if (!r) return;
  const selectedDates = window._rcRecvChecked && window._rcRecvChecked.size > 0
    ? [...window._rcRecvChecked]
    : (() => {
        const rb = document.querySelector('#recur-receive-occurrences input[type=checkbox]:checked');
        return rb ? [rb.value] : [];
      })();
  if (!selectedDates.length) {
    showToast('Please select at least one occurrence.', 'error');
    _shakeEl(document.getElementById('recur-receive-occurrences'));
    return;
  }
  const occDate  = selectedDates[0]; // primary date for record
  const amount   = parseFloat(document.getElementById('recur-receive-amount').value) || 0;
  const accId    = document.getElementById('recur-receive-account').value;
  const recvDate = document.getElementById('recur-receive-date').value || today();
  const ref      = document.getElementById('recur-receive-ref').value.trim();

  if (amount <= 0) {
    showToast('Please enter a valid amount.', 'error');
    _shakeEl(document.getElementById('recur-receive-amount'));
    return;
  }
  if (!accId) { showToast('Please select an account.', 'error'); return; }
  if (recvDate > today()) { showToast('Receive date cannot be in the future.', 'error'); return; }

  const txDesc = `${esc(r.name)} — Received ${fmtDate(occDate)}`;
  const tx = { id: uid(), type: 'income', amount, category: r.category, accountId: accId, date: recvDate, ref, desc: txDesc, recurringId: r.id, recurringDate: occDate, createdAt: Date.now() };
  db.transactions.unshift(tx);
  applyTransaction(tx);
  r.lastApplied = recvDate;
  addLog('created', `Recurring received: ${esc(r.name)} ${fmt(amount)}`, r.id, 'recurring');
  _autoCompleteRecurIfDone(r); // ADDED
  saveDB();
  closeModal('modal-recur-receive');
  payingRecurId = null;
  showToast(`${esc(r.name)}: ${fmt(amount)} marked as received!`, 'success');
  renderHome(); renderTransactions(); renderGoalsScreen(); renderCashFlow();
  renderRecurringScreenStandalone(); // ADDED
  if(typeof renderRcDetail === 'function') renderRcDetail(); // ADDED
}

function _autoCompleteRecurIfDone(r) {
  if (!r || !r.endDate) return;
  if (r.status === 'completed' || r.status === 'stopped') return;
  if (today() < r.endDate) return;
  try {
    const schedule     = generateRecurringSchedule(r);
    const appliedCount = schedule.filter(s => s.status === 'applied').length;
    const hasMissed    = schedule.some(s => s.status === 'missed');
    const hasPending   = schedule.some(s => s.status === 'current' || s.status === 'upcoming');
    // CHANGED — must have at least one payment, no missed, no pending
    if (appliedCount > 0 && !hasMissed && !hasPending) {
      r.status      = 'completed';
      r.completedAt = today();
      addLog('updated', `Recurring completed: ${esc(r.name)}`, r.id, 'recurring');
    }
  } catch(e) {}
}

function applyRecurringNow(id, txFee=0){
  const r=db.recurring.find(r=>r.id===id);if(!r||r.status==='paused')return;
  openRecurPay(id);
}
function applyDueRecurring(){
  const t=today();
  db.recurring.filter(r=>r.status==='active').forEach(r=>{
    if(r.endDate&&t>r.endDate)return;
    if(!r.lastApplied&&t>=r.startDate){autoApplyRecur(r,t);return;}
    if(!r.lastApplied)return;
    const la=new Date(r.lastApplied+'T00:00:00');
    const now=new Date(t+'T00:00:00');
    let due=false;
    if(r.frequency==='daily')due=now>la;
    else if(r.frequency==='weekly')due=(now-la)/(1000*60*60*24)>=7;
    else if(r.frequency==='monthly'){due=now.getMonth()!==la.getMonth()||now.getFullYear()!==la.getFullYear();}
    else if(r.frequency==='semimonthly'){
      const d1=r.semiDay1||15,d2=r.semiDay2||30;
      const todayDate=now.getDate();
      const lastMonth=la.getMonth(),lastDay=la.getDate(),lastYear=la.getFullYear();
      const isDay1=todayDate===Math.min(d1,new Date(now.getFullYear(),now.getMonth()+1,0).getDate());
      const isDay2=todayDate===Math.min(d2,new Date(now.getFullYear(),now.getMonth()+1,0).getDate());
      if(isDay1||isDay2){
        const lastAppliedMonthSame=lastMonth===now.getMonth()&&lastYear===now.getFullYear();
        if(!lastAppliedMonthSame)due=true;
        else if(isDay2&&lastDay<d2)due=true;
      }
    }
    else if(r.frequency==='yearly')due=now.getFullYear()!==la.getFullYear();
    if(due)autoApplyRecur(r,t);
  });
}
function autoApplyRecur(r,dateStr){
  const alreadyApplied=db.transactions.some(tx=>tx.recurringId===r.id&&tx.date===dateStr);
  if(alreadyApplied)return;
  const acc=db.accounts.find(a=>a.id===r.accountId);
  if(r.type==='expense'&&acc&&acc.balance<r.amount)return;
  if(r.type==='transfer'){
    const toAcc=db.accounts.find(a=>a.id===r.toAccountId);
    if(!acc||!toAcc)return;
    if(acc.balance<r.amount)return;
  }
  const tx={id:uid(),type:r.type,amount:r.amount,category:r.category||'Transfer',accountId:r.accountId,toAccountId:r.toAccountId||null,date:dateStr,desc:r.name+' (auto)',recurringId:r.id,createdAt:Date.now()};
  db.transactions.unshift(tx);applyTransaction(tx);
  r.lastApplied=dateStr;
  addLog('created',`Auto-applied recurring: ${esc(r.name)} ${fmt(r.amount)}`,tx.id);
}