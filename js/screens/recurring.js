// ===== RECURRING TRANSACTIONS =====
const RECUR_FREQ_LABELS={semimonthly:'Twice/month',monthly:'Monthly',yearly:'Yearly',custom:'Custom'};
// ADDED: pagination for recurring tabs
const RC_PAGE_SIZE = 10;
const _rcPage = { active: 0, paused: 0, stopped: 0, done: 0 };

function _rcPaginationHTML(tab, total, page){
  if(total <= RC_PAGE_SIZE) return '';
  const pages = Math.ceil(total / RC_PAGE_SIZE);
  const from  = page * RC_PAGE_SIZE + 1;
  const to    = Math.min((page + 1) * RC_PAGE_SIZE, total);
  const chevL = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 19-7-7 7-7"/></svg>`;
  const chevR = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>`;
  return `<div class="goal-pagination">
    <button class="goal-pagination-btn" ${page===0?'disabled':''} onclick="_rcSetPage('${tab}',${page-1})">${chevL}</button>
    <div class="goal-pagination-info">${from}–${to} of ${total}</div>
    <button class="goal-pagination-btn" ${page>=pages-1?'disabled':''} onclick="_rcSetPage('${tab}',${page+1})">${chevR}</button>
  </div>`;
}
function _rcSetPage(tab, page){
  _rcPage[tab] = page;
  renderRecurringScreenStandalone ? renderRecurringScreenStandalone() : renderRecurringList();
  const el = document.getElementById('goals-scroll-outer') || document.getElementById('recurring-screen-content');
  if(el) el.scrollTop = 0;
}

// ── Recurring current tab state ──
let currentRecurTab = 'active';

function switchRecurTab(tab, btn){
  currentRecurTab = tab;
  Object.keys(_rcPage).forEach(k => _rcPage[k] = 0);
  window._rcSearch = '';
  window._rcDueFilter = 'all';
  // Force search bar re-render by clearing the wrapper
  const wrap = document.getElementById('rc-list-content');
  const searchBar = wrap ? wrap.previousElementSibling : null;
  if(searchBar && searchBar.querySelector('#rc-search')){
    // Reset search input display
    const inp = document.getElementById('rc-search');
    const clr = document.getElementById('rc-search-clear');
    const sel = document.getElementById('rc-due-filter');
    if(inp) inp.value='';
    if(clr) clr.style.display='none';
    if(sel) sel.value='all';
  }
  document.querySelectorAll('.rc-tab').forEach(t => t.classList.remove('active'));
  if(btn) btn.classList.add('active');
  renderRecurringScreenStandalone();
}


/* ── Recurring card kebab menu helpers ───────────────────── */
/* ── Unified kebab menu engine ─────────────────────────────── */
function _openKebabMenu(menuId) {
  const menu = document.getElementById(menuId);
  if (!menu) return;
  const isOpen = menu.dataset.portalOpen === '1';
  closeAllKebabMenus();
  if (!isOpen) {
    // Find the kebab button to anchor position
    const card = menu.closest('.rc-card') || menu.parentElement;
    const btn = card ? card.querySelector('.rc-kebab-btn') : null;
    if (!btn) { menu.style.display = 'block'; return; }

    const r = btn.getBoundingClientRect();
    const menuH = 140;
    const top = r.top > menuH + 12 ? (r.top - menuH - 8) : (r.bottom + 8);
    const left = Math.max(8, r.right - 190);

    // Portal: move menu to body to fully escape overflow:hidden + webkit-overflow-scrolling
    menu._portalParent = menu.parentElement;
    document.body.appendChild(menu);
    menu.dataset.portalOpen = '1';

    menu.style.position = 'fixed';
    menu.style.top  = top + 'px';
    menu.style.left = left + 'px';
    menu.style.display = 'block';
    menu.style.zIndex = '99999';

    setTimeout(() => {
      document.addEventListener('click', _kebabOutsideClick, { once: true });
    }, 10);
  }
}
function _kebabOutsideClick(e) {
  if (!e.target.closest('.rc-kebab-btn') && !e.target.closest('.rc-menu')) {
    closeAllKebabMenus();
  }
}
function closeAllKebabMenus() {
  document.querySelectorAll('.rc-menu').forEach(m => {
    if (m.dataset.portalOpen === '1') {
      // Return menu to its original parent
      if (m._portalParent) m._portalParent.appendChild(m);
      delete m.dataset.portalOpen;
      delete m._portalParent;
    }
    m.style.display = 'none';
  });
}
function toggleRcMenu(id) { _openKebabMenu('rc-menu-' + id); }
function closeAllRcMenus() { closeAllKebabMenus(); }
function renderRecurringList(){
  const el=document.getElementById('goals-content');if(!el)return;
  const todayStr=today();

  // ADDED — backfill: auto-complete any rules that have end date passed + no missed occurrences
  let backfillChanged = false;
  db.recurring.forEach(r => {
      if (!r.endDate || r.status === 'completed' || r.status === 'stopped' || r.status === 'paused') return;
      if (todayStr < r.endDate) return;
      try {
        const s            = generateRecurringSchedule(r);
        const appliedCount = s.filter(x => x.status === 'applied').length;
        const hasMissed    = s.some(x => x.status === 'missed');
        const hasPending   = s.some(x => x.status === 'current' || x.status === 'upcoming');
        // CHANGED — must have at least one payment, no missed, no pending
        if (appliedCount > 0 && !hasMissed && !hasPending) {
          r.status      = 'completed';
          r.completedAt = r.completedAt || r.endDate;
          backfillChanged = true;
        }
      } catch(e) {}
    });
  if (backfillChanged) saveDB();
  // END backfill

  const all=db.recurring;
  const active=all.filter(r=>r.status!=='paused'&&r.status!=='stopped'&&r.status!=='completed'&&!(r.endDate&&todayStr>r.endDate)); // CHANGED
  const paused=all.filter(r=>r.status==='paused');
  const done=all.filter(r=>r.status==='completed'||(r.endDate&&todayStr>r.endDate&&r.status!=='paused'&&r.status!=='stopped')); // CHANGED

  // Update tab alert badge — shows total active count to match summary strip
  const badge = document.getElementById('rc-tab-count-active');
  if(badge){ if(active.length>0){badge.textContent=active.length;badge.style.display='inline-flex';}else badge.style.display='none'; }

  const tab = currentRecurTab || 'active';
  const stopped=all.filter(r=>r.status==='stopped');
  let list = tab==='active'?active : tab==='paused'?paused : tab==='stopped'?stopped : done;

  // Sort active tab by next due date — soonest first
  if(tab==='active'){
    list = [...list].sort((a,b)=>{
      const getNext = r => {
        try{
          const s = generateRecurringSchedule(r).find(s=>s.status==='upcoming'||s.status==='current'||s.status==='missed');
          return s ? s.date : '9999-99-99';
        }catch(e){ return '9999-99-99'; }
      };
      return getNext(a).localeCompare(getNext(b));
    });
  }
  const q = (window._rcSearch||'').toLowerCase();
  if(q) list = list.filter(r =>
    r.name.toLowerCase().includes(q) ||
    (r.category||'').toLowerCase().includes(q) ||
    (r.note||'').toLowerCase().includes(q)
  );

  // Apply due date filter (active tab only)
  const dueFilter = window._rcDueFilter||'all';
  if(tab==='active' && dueFilter!=='all'){
    list = list.filter(r=>{
      let schedule=[];
      try{ schedule=generateRecurringSchedule(r); }catch(e){}
      if(dueFilter==='overdue') return schedule.some(s=>s.status==='missed');
      const next=schedule.find(s=>s.status==='upcoming'||s.status==='current');
      if(!next) return false;
      const daysAway=Math.ceil((new Date(next.date+'T00:00:00')-new Date())/(1000*60*60*24));
      if(dueFilter==='today') return daysAway<=0;
      if(dueFilter==='3days') return daysAway<=3;
      if(dueFilter==='7days') return daysAway<=7;
      return true;
    });
  }

  if(!all.length){
    el.innerHTML=`<div class="empty"><div class="empty-icon"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"/></svg></div><p>No recurring rules yet.<br>Tap <strong>+ Add New</strong> to set one up.</p></div>`;
    return;
  }
  if(!list.length){
    const msgs={active:'No active recurring rules.',paused:'No paused rules.',stopped:'No stopped recurring rules.',done:'No completed recurring rules.'};
    el.innerHTML=`<div class="empty"><div class="empty-icon"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"/></svg></div><p>${msgs[tab]}</p></div>`;
    return;
  }

  const chevron=`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="color:var(--text3)"><path d="m8.25 4.5 7.5 7.5-7.5 7.5"/></svg>`;
  const warnIco=`<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"/></svg>`;
  const calIco=`<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5"/></svg>`;
  const pauseIco=`<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15.75 5.25v13.5m-7.5-13.5v13.5"/></svg>`;
  const checkIco=`<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>`;

  // Summary strip
  const monthlyExp = active.filter(r=>r.type==='expense').reduce((s,r)=>{
    if(r.frequency==='semimonthly') return s+r.amount*2;
    if(r.frequency==='monthly')     return s+r.amount;
    if(r.frequency==='yearly')      return s+r.amount/12;
    if(r.frequency==='custom')      return s+r.amount*(30/(r.customDays||30));
    return s+r.amount;
  },0);
  const monthlyInc = active.filter(r=>r.type==='income').reduce((s,r)=>{
    if(r.frequency==='semimonthly') return s+r.amount*2;
    if(r.frequency==='monthly')     return s+r.amount;
    if(r.frequency==='yearly')      return s+r.amount/12;
    if(r.frequency==='custom')      return s+r.amount*(30/(r.customDays||30));
    return s+r.amount;
  },0);

  let html='';
  if(tab==='active'){
    html+=`<div class="rc-summary-strip">
      <div class="rc-sum-card"><div class="rc-sum-val" style="color:var(--blue)">${active.length}</div><div class="rc-sum-lbl">Active</div></div>
      <div class="rc-sum-card"><div class="rc-sum-val" style="color:var(--rose)">−${fmtK(monthlyExp)}</div><div class="rc-sum-lbl">Est/Month</div></div>
      <div class="rc-sum-card"><div class="rc-sum-val" style="color:var(--emerald)">+${fmtK(monthlyInc)}</div><div class="rc-sum-lbl">Est/Month</div></div>
    </div>`;
  }

  // Stopped tab: show summary strip with count + total unpaid
  if(tab==='stopped' && list.length>0){
    const totalUnpaid=list.reduce((s,r)=>{ try{ return s+generateRecurringSchedule(r).filter(x=>x.status==='missed').length*r.amount; }catch(e){return s;} },0);
    const totalStopped=list.length;
    html+=`<div class="rc-summary-strip" style="grid-template-columns:1fr 1fr">
      <div class="rc-sum-card"><div class="rc-sum-val" style="color:var(--rose)">${totalStopped}</div><div class="rc-sum-lbl">Stopped</div></div>
      <div class="rc-sum-card"><div class="rc-sum-val" style="color:var(--text3)">−${fmtK(totalUnpaid)}</div><div class="rc-sum-lbl">Unpaid total</div></div>
    </div>`;
  }
    const _rcTabKey = tab === 'done' ? 'done' : tab;
    const _rcCurPage = _rcPage[_rcTabKey] || 0;
    const _rcTotalCount = list.length;
    const _rcPagedList = list.slice(_rcCurPage * RC_PAGE_SIZE, (_rcCurPage + 1) * RC_PAGE_SIZE);

    html+=`<div class="rc-list">`;

  _rcPagedList.forEach(r => {
    const acc=db.accounts.find(a=>a.id===r.accountId);
    const isPaused=r.status==='paused';
    const isStopped=r.status==='stopped';
    const isCompleted=r.status==='completed'||(r.endDate&&todayStr>r.endDate); // CHANGED
    const tc=r.type==='expense'?'expense':r.type==='transfer'?'transfer':'income';
    const catName=(r.category||'Transfer').replace(/^\S+\s/,'');

    let schedule=[];
    try{ schedule=generateRecurringSchedule(r); }catch(e){}
    const nextDue=schedule.find(s=>s.status==='upcoming'||s.status==='current');
    const overdueList=schedule.filter(s=>s.status==='missed');
    const appliedCount=schedule.filter(s=>s.status==='applied').length;

    let statusCls, pillCls, pillIco, pillTxt;
    if(isStopped){
      statusCls='is-stopped'; pillCls='paused'; pillIco=`<svg width=\"11\" height=\"11\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5.25 7.5A2.25 2.25 0 0 1 7.5 5.25h9a2.25 2.25 0 0 1 2.25 2.25v9a2.25 2.25 0 0 1-2.25 2.25h-9a2.25 2.25 0 0 1-2.25-2.25v-9Z\"/></svg>`; pillTxt='Stopped'+(r.stoppedAt?' · '+fmtDate(r.stoppedAt):'');
    } else if(isPaused){
      statusCls='is-paused'; pillCls='paused'; pillIco=pauseIco; pillTxt='Paused';
    } else if(isCompleted){
      statusCls='is-done'; pillCls='done'; pillIco=checkIco; pillTxt='Completed · '+appliedCount+' applied';
    } else if(overdueList.length>0){
      statusCls='is-overdue'; pillCls='overdue'; pillIco=warnIco;
      pillTxt=`${overdueList.length} missed occurrence${overdueList.length>1?'s':''}`;
      if(nextDue){
        const d=Math.ceil((new Date(nextDue.date+'T00:00:00')-new Date())/(1000*60*60*24));
        pillTxt+=d===0?' · Due today':d>0?` · Next in ${d}d`:'';
      }
    } else if(nextDue){
      const d=Math.ceil((new Date(nextDue.date+'T00:00:00')-new Date())/(1000*60*60*24));
      if(d<=0){ statusCls='is-soon'; pillCls='soon'; pillIco=calIco; pillTxt='Due today'; }
      else if(d<=3){ statusCls='is-soon'; pillCls='soon'; pillIco=calIco; pillTxt=`Due in ${d} day${d>1?'s':''}`; }
      else { statusCls='is-ok'; pillCls='ok'; pillIco=calIco; pillTxt='Next: '+fmtDate(nextDue.date); }
    } else {
      statusCls='is-ok'; pillCls='ok'; pillIco=calIco; pillTxt='No upcoming';
    }

  const freqLabel = {
    semimonthly:'Twice/month', monthly:'Monthly',
    yearly:'Yearly', custom:`Every ${r.customDays||30} days`,
  }[r.frequency] || r.frequency;

  // Build "billed every..." line from frequency
  const freqLine = {
    semimonthly:`Billed on ${r.semiDay1||15}th & ${r.semiDay2||30}th`,
    monthly:    r.dueDay ? `Billed every ${r.dueDay}${r.dueDay===1?'st':r.dueDay===2?'nd':r.dueDay===3?'rd':'th'} of the month` : 'Billed every month',
    yearly:     'Billed once a year',
    custom:     `Every ${r.customDays||30} days`,
  }[r.frequency] || freqLabel;

  // Heroic icon from category — force SVG size via inline wrapper
  const heroIcRaw = typeof getHeroIcon === 'function' ? getHeroIcon(r.category, tc) : '';
  // getHeroIcon returns <span style="color:..."><svg ...>. Inject explicit width/height on the SVG.
  const heroIc = heroIcRaw.replace('<svg ', '<svg width="20" height="20" ');
  const accentColor = tc==='expense' ? 'var(--rose)' : tc==='income' ? 'var(--emerald)' : 'var(--amber)';
  const accentBg    = tc==='expense' ? 'var(--rose-bg)' : tc==='income' ? 'var(--emerald-bg)' : 'var(--amber-bg)';

  // Next due label
  let nextLabel = '';
  if(isPaused||isStopped){ nextLabel=''; }
  else if(isCompleted){ nextLabel=''; }
  else if(nextDue){
    const d=Math.ceil((new Date(nextDue.date+'T00:00:00')-new Date())/(1000*60*60*24));
    if(d<=0) nextLabel = 'Due today';
    else nextLabel = 'Next: '+fmtDate(nextDue.date);
  }

  // Pay/Receive button label + color
  const payLabel = r.type==='income'
    ? `Received`
    : r.type==='transfer'
    ? `Transfer`
    : `Pay Now`;

  const pauseSvg  = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M15.75 5.25v13.5m-7.5-13.5v13.5"/></svg>`;
  const resumeSvg = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347c-.75.412-1.667-.13-1.667-.986V5.653Z"/></svg>`;
  const editSvg   = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Z"/></svg>`;
  const delSvg    = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"/></svg>`;

  const isOverdue = overdueList.length > 0;
  const missedCount = overdueList.length;
  const overdueBadge = isOverdue ? (() => {
    const high  = missedCount >= 6;
    const mid   = missedCount >= 3;
    const bg    = high ? 'rgba(225,29,72,.25)' : mid ? 'rgba(225,29,72,.18)' : 'var(--rose-bg)';
    const border= high ? 'rgba(225,29,72,.6)'  : mid ? 'rgba(225,29,72,.4)'  : 'rgba(225,29,72,.2)';
    // Stopped records show "X unpaid" instead of "X missed" — historical context
    const label = isStopped ? `${missedCount} unpaid` : `${missedCount} missed`;
    return `<span class="py-overdue-badge-wrap"><span class="py-overdue-pulse-ring"></span><span style="background:${bg};color:var(--rose);border:1px solid ${border};border-radius:6px;padding:2px 7px;font-size:9px;font-weight:700">${label}</span></span>`;
  })() : '';

  html+=`<div class="rc-card ${statusCls}" style="border-left-color:${accentColor}${missedCount>=6?';background:rgba(225,29,72,.04)':''}" onclick="openRecurringSchedule('${r.id}')">

    <!-- Row 1: icon + name/cat + overdue badge -->
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px">
      <div style="width:42px;height:42px;border-radius:12px;background:${accentBg};border:1px solid ${accentColor}28;display:flex;align-items:center;justify-content:center;flex-shrink:0">
        <span style="width:20px;height:20px;display:flex;align-items:center;justify-content:center;color:${accentColor}">${heroIc}</span>
      </div>
      <div style="flex:1;min-width:0">
        <div class="rc-name">${esc(r.name)}</div>
        <div class="rc-cat">${esc(catName)}</div>
      </div>
      ${isStopped ? '' : overdueBadge}
    </div>

    <!-- Row 2: amount hero + freq badge -->
    <div style="display:flex;align-items:baseline;gap:6px;margin-bottom:10px">
      <div class="rc-amount ${tc}">${fmt(r.amount)}</div>
      <div style="font-size:11px;color:var(--text3);font-weight:600;letter-spacing:-.2px">/ ${freqLabel.toLowerCase()}</div>
    </div>

    <!-- Row 3: billed info + account -->
    <div style="display:flex;flex-direction:column;gap:5px;margin-bottom:12px">
      <div style="display:flex;align-items:center;gap:7px;font-size:11px;color:var(--text2)">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;color:var(--text3)"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5"/></svg>
        <span>${freqLine}${nextLabel ? ' · <strong style="color:var(--text)">' + nextLabel + '</strong>' : ''}</span>
      </div>
      ${acc ? `<div style="display:flex;align-items:center;gap:7px;font-size:11px;color:var(--text2)">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;color:var(--text3)"><path d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z"/></svg>
        <span>${esc(acc.name)}</span>
      </div>` : ''}
    </div>

    <!-- Row 4: status pills + date stamp (no action buttons for paused/stopped/completed) -->
    <div style="display:flex;align-items:center;gap:7px" onclick="event.stopPropagation()">
      ${isCompleted
        ? `<span style="display:inline-flex;align-items:center;gap:4px;font-size:10px;font-weight:700;color:var(--emerald);background:var(--emerald-bg);border-radius:99px;padding:3px 10px"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg> Completed</span>
           ${r.completedAt ? '<span style="display:inline-flex;align-items:center;gap:3px;font-size:10px;color:var(--text3);font-weight:600"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5"/></svg> '+fmtDate(r.completedAt)+'</span>' : ''}`
        : isStopped
        ? `<span style="display:inline-flex;align-items:center;gap:4px;font-size:10px;font-weight:700;color:var(--rose);background:var(--rose-bg);border-radius:99px;padding:3px 10px"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5.25 7.5A2.25 2.25 0 0 1 7.5 5.25h9a2.25 2.25 0 0 1 2.25 2.25v9a2.25 2.25 0 0 1-2.25 2.25h-9a2.25 2.25 0 0 1-2.25-2.25v-9Z"/></svg> Stopped</span>
           ${r.stoppedAt ? '<span style="display:inline-flex;align-items:center;gap:3px;font-size:10px;color:var(--text3);font-weight:600"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5"/></svg> '+fmtDate(r.stoppedAt)+'</span>' : ''}
           ${missedCount>0 ? '<span style="display:inline-flex;align-items:center;gap:3px;font-size:10px;color:var(--text3);font-weight:600">· '+missedCount+' unpaid before stop</span>' : ''}`
        : isPaused
        ? `<span style="display:inline-flex;align-items:center;gap:4px;font-size:10px;font-weight:700;color:var(--amber);background:var(--amber-bg);border-radius:99px;padding:3px 10px"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15.75 5.25v13.5m-7.5-13.5v13.5"/></svg> Paused</span>
           ${r.pausedAt ? '<span style="display:inline-flex;align-items:center;gap:3px;font-size:10px;color:var(--text3);font-weight:600"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5"/></svg> '+fmtDate(r.pausedAt)+'</span>' : ''}`
        : `<button class="rc-toggle-pill rc-pill-active" style="cursor:default">Active</button>
           <button class="rc-toggle-pill" onclick="event.stopPropagation();openPauseConfirm('${r.id}')">Paused</button>
           <button class="rc-pay-pill" onclick="event.stopPropagation();openRecurPay('${r.id}')">${payLabel}</button>`
      }
    </div>

  </div>`;
  });

  html+=`</div>`;
  html += _rcPaginationHTML(_rcTabKey, _rcTotalCount, _rcCurPage);

  // Stopped tab: add a contextual footer note after all cards
  if(tab==='stopped' && list.length){
    html+=`<div style="margin:16px 14px 8px;background:var(--bg3);border:1px solid var(--border);border-radius:12px;padding:12px 14px;display:flex;align-items:flex-start;gap:10px">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--text3)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;margin-top:1px"><path d="m11.25 11.25.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z"/></svg>
      <div style="font-size:11px;color:var(--text3);line-height:1.6;font-weight:500">
        Stopped records are kept for reference. Tap a record to view its history or resume it.
        Unpaid occurrences before stopping are shown for record-keeping only.
      </div>
    </div>`;
  }

  el.innerHTML=html;
  _runRecurringRollups();
}

// Rollup animations for recurring screen (summary + cards + tab badge)
function _runRecurringRollups(){
  if(typeof _animateCounter!=='function') return;
  const screen=document.getElementById('screen-recurring');
  if(!screen || !screen.classList.contains('active')) return;
  requestAnimationFrame(() => {
    function _animateRcAmount(el, finalStr, duration){
      if(!el) return;
      const sym = (typeof getCurrencyConfig==='function' && getCurrencyConfig().symbol) ? getCurrencyConfig().symbol : '₱';
      const rawVal = typeof parseAmount==='function' ? parseAmount(finalStr) : 0;
      const target = Math.abs(rawVal);
      const STEPS = 22;
      const frames = [];
      for(let i=0;i<=STEPS;i++){
        const p = i / STEPS;
        const ease = 1 - Math.pow(1 - p, 4);
        let val = target * ease;
        if (p < 0.85) {
          const mag = target > 10000 ? 100 : target > 1000 ? 10 : 1;
          val = Math.round(val / mag) * mag;
        } else {
          val = Math.round(val * 100) / 100;
        }
        frames.push(val);
      }
      const unique = frames.filter((v,i)=>i===0||v!==frames[i-1]);
      let fi = 0;
      const startTime = performance.now();
      const stepDur = duration / unique.length;
      function tick(now){
        const elapsed = now - startTime;
        const targetIdx = Math.min(unique.length-1, Math.floor(elapsed / stepDur));
        if(targetIdx > fi){
          fi = targetIdx;
          if(fi < unique.length - 1){
            const formatted = typeof fmtAbs==='function' ? fmtAbs(unique[fi]) : unique[fi].toLocaleString('en-US');
            el.textContent = sym + formatted;
          }
        }
        if(fi < unique.length - 1){
          requestAnimationFrame(tick);
        } else {
          el.textContent = finalStr;
        }
      }
      requestAnimationFrame(tick);
    }

    const nodes=[];
    screen.querySelectorAll('.rc-sum-val, .rc-amount').forEach(n=>nodes.push(n));
    const seen=new Set();
    nodes.forEach(el=>{
      if(!el || seen.has(el)) return;
      seen.add(el);
      const finalStr=(el.textContent||'').trim();
      if(!finalStr || finalStr==='—' || finalStr.includes('••••')) return;
      if(el.classList.contains('rc-amount')){
        _animateRcAmount(el, finalStr, 650);
        return;
      }
      const animStr=finalStr.replace(/−/g,'-').replace(/↔/g,'').replace(/\+/g,'');
      const dur=el.classList.contains('rc-sum-val') ? 520 : 450;
      _animateCounter(el, animStr, dur);
      if(animStr!==finalStr) setTimeout(()=>{ el.textContent=finalStr; }, dur+90);
    });
  });
}

function getNextRecurDate(r){
  const now=new Date();
  const start=new Date(r.startDate+'T00:00:00');
  if(r.endDate&&today()>r.endDate)return null;
  if(r.frequency==='daily'){const d=new Date(Math.max(now,start));d.setDate(d.getDate()+1);return d.toISOString().split('T')[0];}
  if(r.frequency==='weekly'){const d=new Date(Math.max(now,start));d.setDate(d.getDate()+7);return d.toISOString().split('T')[0];}
  if(r.frequency==='monthly'){const d=new Date(now.getFullYear(),now.getMonth()+1,start.getDate());return d.toISOString().split('T')[0];}
  if(r.frequency==='semimonthly'){
    const d1=r.semiDay1||15,d2=r.semiDay2||30;
    const todayStr=today();
    // Find next cutoff date after today in this or next month
    for(let mo=0;mo<3;mo++){
      const y=now.getFullYear(),m=now.getMonth()+mo;
      const yr=y+Math.floor(m/12),mt=m%12;
      for(const d of [d1,d2].sort((a,b)=>a-b)){
        const lastDay=new Date(yr,mt+1,0).getDate();
        const actualD=Math.min(d,lastDay);
        const ds=yr+'-'+String(mt+1).padStart(2,'0')+'-'+String(actualD).padStart(2,'0');
        if(ds>todayStr)return ds;
      }
    }
    return null;
  }
  if(r.frequency==='yearly'){return`${now.getFullYear()+1}-${String(start.getMonth()+1).padStart(2,'0')}-${String(start.getDate()).padStart(2,'0')}`;}
  return null;
}
function _setRecurFreq(freq, btn){
  document.getElementById('recur-freq').value = freq;
  document.querySelectorAll('#recur-freq-pills .export-mode-pill').forEach(b =>
    b.classList.toggle('active', b.dataset.freq === freq)
  );
  onRecurFreqChange();
}

function _renderRecurAccScroller(scrollerId, selectId, selectedId){
  const wrap = document.getElementById(scrollerId);
  const sel  = document.getElementById(selectId);
  if(!wrap || !db.accounts.length) return;
  const sorted = [...db.accounts].sort((a,b) => a.id===selectedId?-1:b.id===selectedId?1:0);
  const selId = selectedId || sorted[0]?.id || null;
  if(sel){
    sel.innerHTML = sorted.map(a=>`<option value="${a.id}">${esc(a.name)}</option>`).join('');
    sel.value = selId||'';
  }
  wrap.innerHTML = sorted.map(a=>{
    const grad=getCardGradient(a.color||'#7c83fd');
    const color=a.color||'#7c83fd';
    const typeLabel=a.type==='ewallet'?'E-Wallet':a.type==='bank'?'Bank':'Cash';
    return `<div class="tx-acc-mini-card${a.id===selId?' selected':''}"
      style="background:linear-gradient(${grad});--card-color:${color}"
      onclick="_recurSelectAcc('${scrollerId}','${selectId}','${a.id}')"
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
function _recurSelectAcc(scrollerId, selectId, accId){
  if(navigator.vibrate) navigator.vibrate(6);
  const sel = document.getElementById(selectId);
  if(sel) sel.value = accId;
  document.querySelectorAll(`#${scrollerId} .tx-acc-mini-card`).forEach(c =>
    c.classList.toggle('selected', c.dataset.accId === accId)
  );
}

function _renderRecurCatQuick(type, selectedCat){
  const wrap = document.getElementById('recur-cat-quick');
  const sel  = document.getElementById('recur-category');
  if(!wrap) return;
  const cats = type==='income' ? INCOME_CATS : EXPENSE_CATS;
  if(sel) sel.innerHTML = cats.map(c=>`<option value="${c}"${c===selectedCat?' selected':''}>${c}</option>`).join('');
  const shown = cats.slice(0,3);
  const selCat = selectedCat || cats[0];
  wrap.innerHTML = shown.map(c=>`
    <div class="cat-card${c===selCat?' selected':''}"
      onclick="_recurSelectCat('${c.replace(/'/g,"&#39;")}')"
      data-cat="${c.replace(/"/g,'&quot;')}">
      <div class="cat-card-ico">${c.split(' ')[0]}</div>
      <div class="cat-card-lbl">${c.split(' ').slice(1).join(' ')}</div>
    </div>`).join('') +
    `<div class="cat-card more-card" id="recur-cat-more-btn" onclick="_openRecurCatModal()">
      <div class="cat-card-ico" style="font-size:16px;color:var(--text3)">···</div>
      <div class="cat-card-lbl">More</div>
    </div>`;
}
function _recurSelectCat(cat){
  const sel = document.getElementById('recur-category');
  if(sel) sel.value = cat;
  document.querySelectorAll('#recur-cat-quick .cat-card').forEach(c =>
    c.classList.toggle('selected', c.dataset.cat === cat)
  );
  closeModal('modal-cat-picker');
}
function _openRecurCatModal(){
  if(navigator.vibrate) navigator.vibrate(4);
  const type = currentRecurType;
  const cats = type==='income' ? INCOME_CATS : EXPENSE_CATS;
  const curVal = document.getElementById('recur-category')?.value || '';
  const grid = document.getElementById('cat-modal-grid');
  const title = document.getElementById('cat-modal-title');
  if(title) title.textContent = type==='income' ? 'All Income Categories' : 'All Expense Categories';
  if(grid) grid.innerHTML = cats.map(c=>`
    <div class="cat-card${c===curVal?' selected':''}"
      onclick="_recurSelectCat('${c.replace(/'/g,"&#39;")}');_renderRecurCatQuick('${type}','${c.replace(/'/g,"&#39;")}')"
      data-cat="${c.replace(/"/g,'&quot;')}">
      <div class="cat-card-ico">${c.split(' ')[0]}</div>
      <div class="cat-card-lbl">${c.split(' ').slice(1).join(' ')}</div>
    </div>`).join('');
  openModal('modal-cat-picker');
}

function setRecurType(type,btn){
  currentRecurType=type;
  document.querySelectorAll('#modal-recur .tx-type-pill').forEach(t=>t.classList.remove('active'));
  if(btn) btn.classList.add('active');
  const isTransfer=type==='transfer';
  document.getElementById('recur-category-group').style.display=isTransfer?'none':'';
  document.getElementById('recur-account-group').style.display=isTransfer?'none':'';
  document.getElementById('recur-from-group').style.display=isTransfer?'':'none';
  document.getElementById('recur-to-group').style.display=isTransfer?'':'none';
  if(!isTransfer) _renderRecurCatQuick(type, document.getElementById('recur-category')?.value||'');
}
function openAddRecurring(){
  editingRecurId=null;
  currentRecurType='expense';
  document.getElementById('modal-recur-title').textContent='New Recurring Record';
  document.getElementById('recur-save-btn').textContent='Save Record';
  document.getElementById('recur-delete-btn').style.display='none';
  document.getElementById('recur-name').value='';
  document.getElementById('recur-amount').value='';
  const noteEl=document.getElementById('recur-note'); if(noteEl) noteEl.value='';
  document.getElementById('recur-freq').value='monthly';
  document.getElementById('recur-start').value=today();
  document.getElementById('recur-end').value='';
  document.getElementById('recur-due-day').value='';
  document.getElementById('recur-semi-day1').value='15';
  document.getElementById('recur-semi-day2').value='30';
  document.querySelectorAll('#modal-recur .tx-type-pill').forEach(t=>t.classList.remove('active'));
  document.querySelector('#modal-recur .tx-type-pill.expense').classList.add('active');
  _setRecurFreq('monthly',null);
  onRecurFreqChange();
  const cdEl=document.getElementById('recur-custom-days'); if(cdEl) cdEl.value='30';
  _renderRecurAccScroller('recur-acc-cards','recur-account',null);
  _renderRecurAccScroller('recur-from-cards','recur-from-account',null);
  _renderRecurAccScroller('recur-to-cards','recur-to-account',null);
  _renderRecurCatQuick('expense',null);
  document.getElementById('recur-category-group').style.display='';
  document.getElementById('recur-account-group').style.display='';
  document.getElementById('recur-from-group').style.display='none';
  document.getElementById('recur-to-group').style.display='none';
  openModal('modal-recur');
  if(typeof _initModalSwipe==='function') _initModalSwipe('modal-recur');
}
function openEditRecurring(id){
  const r=db.recurring.find(r=>r.id===id);if(!r)return;
  editingRecurId=id;
  currentRecurType=r.type;
  document.getElementById('modal-recur-title').textContent='Edit Record';
  document.getElementById('recur-save-btn').textContent='Update Record';
  document.getElementById('recur-delete-btn').style.display='';
  document.getElementById('recur-name').value=r.name;
  document.getElementById('recur-amount').value=r.amount;
  const noteEl=document.getElementById('recur-note'); if(noteEl) noteEl.value=r.note||'';
  document.getElementById('recur-freq').value=r.frequency;
  document.getElementById('recur-start').value=r.startDate;
  document.getElementById('recur-end').value=r.endDate||'';
  document.getElementById('recur-due-day').value=r.dueDay||'';
  document.getElementById('recur-semi-day1').value=r.semiDay1||15;
  document.getElementById('recur-semi-day2').value=r.semiDay2||30;
  document.querySelectorAll('#modal-recur .tx-type-pill').forEach(t=>t.classList.remove('active'));
  const typePill=document.querySelector(`#modal-recur .tx-type-pill.${r.type}`);
  if(typePill) typePill.classList.add('active');
  _setRecurFreq(r.frequency,null);
  onRecurFreqChange();
  const cdEl=document.getElementById('recur-custom-days'); if(cdEl) cdEl.value=r.customDays||30;
  const isTransfer=r.type==='transfer';
  _renderRecurAccScroller('recur-acc-cards','recur-account',r.accountId);
  _renderRecurAccScroller('recur-from-cards','recur-from-account',r.accountId);
  _renderRecurAccScroller('recur-to-cards','recur-to-account',r.toAccountId);
  if(!isTransfer) _renderRecurCatQuick(r.type, r.category);
  document.getElementById('recur-category-group').style.display=isTransfer?'none':'';
  document.getElementById('recur-account-group').style.display=isTransfer?'none':'';
  document.getElementById('recur-from-group').style.display=isTransfer?'':'none';
  document.getElementById('recur-to-group').style.display=isTransfer?'':'none';
  openModal('modal-recur');
  if(typeof _initModalSwipe==='function') _initModalSwipe('modal-recur');
}
function onRecurFreqChange(){
  const freq=document.getElementById('recur-freq').value;
  const semiGrp   = document.getElementById('recur-semimonthly-group');
  const dueDayGrp = document.getElementById('recur-due-day-group');
  const customGrp = document.getElementById('recur-custom-group');
  if(semiGrp)   semiGrp.style.display    = freq==='semimonthly' ? '' : 'none';
  if(dueDayGrp) dueDayGrp.style.display  = freq==='monthly'     ? '' : 'none';
  if(customGrp) customGrp.style.display  = freq==='custom'      ? '' : 'none';

  // Update hint text to be relevant for the selected frequency
  const hintEl = document.getElementById('recur-date-hint-text');
  if(!hintEl) return;
  const base = `<svg width=\"11\" height=\"11\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" style=\"display:inline;vertical-align:middle;margin-right:3px\"><path d=\"m11.25 11.25.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z\"/></svg><strong>First occurrence</strong> sets the date tracking begins. <strong>Ends on</strong> is optional — leave blank for indefinite.`;
  const hints = {
    monthly:     base + `<br><strong>Billing day</strong> overrides the due day each month — leave blank to use the start date day.`,
    semimonthly: base + `<br><strong>Cutoff days</strong> above set which two days of each month the amount is due.`,
    yearly:      base + `<br>This record repeats once every year on the same date.`,
    custom:      base + `<br><strong>Interval</strong> counts down from the first occurrence date, then repeats every N days.`,
  };
  hintEl.innerHTML = hints[freq] || base;
}

function saveRecurring(){
  const name=document.getElementById('recur-name').value.trim();
  const amount=parseFloat(document.getElementById('recur-amount').value)||0;
  const category=document.getElementById('recur-category').value;
  let accountId=document.getElementById('recur-account').value;
  const frequency=document.getElementById('recur-freq').value;
  const startDate=document.getElementById('recur-start').value;
  const endDate=document.getElementById('recur-end').value||null;
  const dueDay=parseInt(document.getElementById('recur-due-day').value)||null;
  // Semi-monthly: two cutoff days
  let semiDay1=null,semiDay2=null;
  if(frequency==='semimonthly'){
    semiDay1=Math.max(1,Math.min(31,parseInt(document.getElementById('recur-semi-day1').value)||15));
    semiDay2=Math.max(1,Math.min(31,parseInt(document.getElementById('recur-semi-day2').value)||30));
    if(semiDay1===semiDay2){showToast('The two cutoff days must be different','error');return;}
    if(semiDay1>semiDay2){const tmp=semiDay1;semiDay1=semiDay2;semiDay2=tmp;} // ensure day1<day2
  }
  let toAccountId=null;
  if(currentRecurType==='transfer'){
    const fromEl=document.getElementById('recur-from-account');
    const toEl  =document.getElementById('recur-to-account');
    accountId   =fromEl?fromEl.value:accountId;
    toAccountId =toEl?toEl.value:null;
    if(!accountId||!toAccountId){showToast('Please select both From and To accounts','error');return;}
    if(accountId===toAccountId){showToast('From and To accounts must be different','error');return;}
  }
  if(!name){showToast('Please enter a name','error');return;}
  if(amount<=0){showToast('Please enter a valid amount','error');return;}
  if(!startDate){showToast('Please set a start date','error');return;}
  const customDays = frequency==='custom' ? (parseInt(document.getElementById('recur-custom-days')?.value)||30) : null;
  if(frequency==='custom' && (!customDays||customDays<1)){showToast('Please enter a valid interval in days','error');return;}
  const note = document.getElementById('recur-note')?.value.trim()||'';
  if(editingRecurId){
    const r=db.recurring.find(r=>r.id===editingRecurId);
    if(r)Object.assign(r,{name,amount,category,accountId,toAccountId,frequency,customDays,startDate,endDate,dueDay,semiDay1,semiDay2,note,type:currentRecurType});
    showToast('Recurring rule updated!','success');
  } else {
    db.recurring.push({id:uid(),name,amount,category,accountId,toAccountId,frequency,customDays,startDate,endDate,dueDay,semiDay1,semiDay2,note,type:currentRecurType,status:'active',lastApplied:null,createdAt:Date.now()});
    showToast('Recurring rule saved!','success');
  }
  saveDB();closeModal('modal-recur');editingRecurId=null;renderGoalsScreen();renderRecurringScreenStandalone();renderCashFlow();
}
function deleteRecurring(id){
  const rid=id||editingRecurId;if(!rid)return;
  showConfirm('Delete Rule?','Future transactions will not be auto-created. Existing transactions are unaffected.',()=>{
    db.recurring=db.recurring.filter(r=>r.id!==rid);
    saveDB();closeModal('modal-recur');editingRecurId=null;renderGoalsScreen();renderRecurringScreenStandalone();showToast('Rule deleted','error');
  });
}
// ─── PAUSE CONFIRMATION ──────────────────────────────────────────────────────
let _pauseConfirmId = null;

function openPauseConfirm(id) {
  const r = db.recurring.find(x => x.id === id); if (!r) return;
  // If already paused, resume immediately without confirm
  if (r.status === 'paused') { toggleRecurPause(id); return; }
  _pauseConfirmId = id;

  // Populate mini-card
  const isExpense = r.type === 'expense';
  const amtColor  = isExpense ? 'var(--rose)' : 'var(--emerald)';
  const amtSign   = isExpense ? '−' : '+';
  const acc       = db.accounts.find(a => a.id === r.accountId);
  const freqLabel = RECUR_FREQ_LABELS[r.frequency] || r.frequency;
  const card = document.getElementById('pause-confirm-card');
  if (card) {
    card.innerHTML = `
      <div style="font-size:14px;font-weight:800;letter-spacing:-.2px;margin-bottom:3px">${esc(r.name)}</div>
      <div style="font-family:var(--font);font-size:18px;font-weight:800;color:${amtColor};letter-spacing:-.5px;margin-bottom:3px">${amtSign}${fmt(r.amount)}</div>
      <div style="font-size:11px;color:var(--text3)">${freqLabel}${acc ? ' · ' + esc(acc.name) : ''}</div>`;
  }

  // Next 3 upcoming occurrences preview
  const upcoming = document.getElementById('pause-confirm-upcoming');
  if (upcoming) {
    try {
      const next3 = generateRecurringSchedule(r)
        .filter(s => s.status === 'upcoming' || s.status === 'current')
        .slice(0, 3);
      if (next3.length) {
        upcoming.innerHTML = `
          <div style="font-size:10px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:.8px;margin-bottom:8px">Upcoming payments that will be skipped</div>
          <div style="display:flex;flex-direction:column;gap:5px">
            ${next3.map(s => `<div style="display:flex;justify-content:space-between;align-items:center;background:var(--bg3);border-radius:8px;padding:7px 11px;font-size:12px">
              <span style="font-weight:600">${fmtDate(s.date)}</span>
              <span style="font-family:var(--font);font-weight:800;color:${amtColor}">${amtSign}${fmt(r.amount)}</span>
            </div>`).join('')}
          </div>`;
      } else {
        upcoming.innerHTML = '';
      }
    } catch(e) { upcoming.innerHTML = ''; }
  }

  openModal('modal-recur-pause-confirm');
}

function _confirmPause() {
  if (!_pauseConfirmId) return;
  toggleRecurPause(_pauseConfirmId);
  _pauseConfirmId = null;
  closeModal('modal-recur-pause-confirm');
  // Refresh detail screen if it's currently showing
  if (typeof renderRcDetail === 'function') {
    const det = document.getElementById('screen-recur-detail');
    if (det && !det.classList.contains('hidden') && det.style.display !== 'none') {
      renderRcDetail();
    }
  }
}

function toggleRecurPause(id){
  const r=db.recurring.find(r=>r.id===id);if(!r)return;
  // Resume from stopped goes directly to active; paused toggles active↔paused
  if(r.status==='stopped') { r.status='active'; delete r.stoppedAt; delete r.pausedAt; }
  else { r.status=r.status==='paused'?'active':'paused'; }
  if(r.status==='paused') r.pausedAt=today();
  else delete r.pausedAt;
  saveDB();
  renderGoalsScreen();
  renderRecurringScreenStandalone();
  updateRecurringBadge();
  if(r.status==='paused'){
    addLog('updated',`Paused: ${esc(r.name)}`,r.id,'recurring');
    showToast(`${esc(r.name)} paused`,'warn');
  } else {
    addLog('updated',`Resumed: ${esc(r.name)}`,r.id,'recurring');
    showToast(`${esc(r.name)} resumed`,'success');
  }
}