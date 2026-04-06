// ===== SAVINGS GOALS =====
const GOAL_EMOJIS=['🎯','✈️','🏠','🚗','📱','💻','💍','🎓','🏋️','🌴','🎸','🏖️','💰','🏆','🛒','🍕','☕','🎮','📷','⌚','👗','👠','🏥','🌏','🛫','🏕️','🎉','🎁','🏦','💎','🚀','🐶','🏡','🌊','🎨','🎵'];
// ADDED: pagination state per tab
const GOAL_PAGE_SIZE = 10;
const _goalPage = { active: 0, paused: 0, achieved: 0 };

function renderGoalIconPicker(selectedEmoji){
  const el=document.getElementById('goal-icon-picker');if(!el)return;
  el.innerHTML=GOAL_EMOJIS.map(e=>`<button type="button" class="gm-icon-btn${e===selectedEmoji?' selected':''}" onclick="selectGoalIcon('${e}')">${e}</button>`).join('');
}
function selectGoalIcon(emoji){
  document.getElementById('goal-emoji').value=emoji;
  renderGoalIconPicker(emoji);
}

function handleGoalsAdd(){
  if(currentGoalsTab==='recurring')openAddRecurring();
  else if(currentGoalsTab==='planned')openAddPlanned();
  else openAddGoal();
}
// CHANGED: 4 tabs, reset search state, toggle search bar visibility
function showGoalsTab(tab, btn){
  _goalPage.active = 0; _goalPage.paused = 0; _goalPage.achieved = 0;
  currentGoalsTab = tab;
  window._goalSearch = '';
  window._goalFilter = 'all';
  const inp = document.getElementById('goals-search');
  const clr = document.getElementById('goals-search-clear');
  const sel = document.getElementById('goals-filter');
  const searchWrap = document.getElementById('goals-search-wrap');
  if(inp) inp.value = '';
  if(clr) clr.style.display = 'none';
  if(sel) sel.value = 'all';
  if(searchWrap) searchWrap.style.display = (tab==='active'||tab==='paused'||tab==='achieved') ? 'block' : 'none';
  document.querySelectorAll('.rc-tab').forEach(t => t.classList.remove('active'));
  if(btn) btn.classList.add('active');
  const addBtn = document.getElementById('goals-add-btn');
  if(addBtn) addBtn.style.display = '';
  hideVAIBar();
  renderGoalsScreen();
}
// CHANGED: route to 4 tabs
// ADDED: ensure search wrap visibility matches current tab on first load
function renderGoalsScreen(){
  const el = document.getElementById('goals-content'); if(!el) return;
  const searchWrap = document.getElementById('goals-search-wrap');
  if(searchWrap) searchWrap.style.display = (currentGoalsTab==='active'||currentGoalsTab==='paused'||currentGoalsTab==='achieved') ? 'block' : 'none';
  if(currentGoalsTab==='active')    renderGoalsList('active');
  else if(currentGoalsTab==='paused')   renderGoalsList('paused');
  else if(currentGoalsTab==='achieved') renderGoalsList('achieved');
  else if(currentGoalsTab==='summary')  renderGoalsSummary();
  else if(currentGoalsTab==='recurring') renderRecurringList();
  else if(currentGoalsTab==='planned')   renderPlannedTab();
}
// CHANGED: handles active, paused, achieved tabs; active count badge; search+filter
function renderGoalsList(tab){
  const el = document.getElementById('goals-content'); if(!el) return;
  const now = new Date();

  const allActive   = db.goals.filter(g => g.status !== 'achieved' && g.status !== 'paused');
  const allPaused   = db.goals.filter(g => g.status === 'paused');
  const allAchieved = db.goals.filter(g => g.status === 'achieved');

  // Update active count badge
  const badge = document.getElementById('goals-tab-count-active');
  if(badge){
    if(allActive.length > 0){ badge.textContent = allActive.length; badge.style.display = 'inline-flex'; }
    else badge.style.display = 'none';
  }

  // Achieved tab
  if(tab === 'achieved'){
    let achieved = allAchieved;
    const q = (window._goalSearch || '').toLowerCase();
    if(q) achieved = achieved.filter(g =>
      g.name.toLowerCase().includes(q) ||
      (g.notes||'').toLowerCase().includes(q)
    );
    if(!achieved.length){
      el.innerHTML = `<div style="padding:16px"><div class="empty"><div class="empty-icon">🏆</div><p>${allAchieved.length ? 'No results.' : 'No achieved goals yet.<br>Keep saving!'}</p></div></div>`;
      return;
    }
  const page = _goalPage.achieved || 0;
  const paged = achieved.slice(page * GOAL_PAGE_SIZE, (page + 1) * GOAL_PAGE_SIZE);
  renderAchievedGrid(el, paged, _goalPaginationHTML('achieved', achieved.length, page));
  return;
}
  // Active / Paused tabs
  let goals = tab === 'paused' ? allPaused : allActive;

  // Search filter
  const q = (window._goalSearch || '').toLowerCase();
  if(q) goals = goals.filter(g =>
    g.name.toLowerCase().includes(q) ||
    (g.notes||'').toLowerCase().includes(q) ||
    (g.goalType||'').toLowerCase().includes(q)
  );

  // Type filter / sort
  const f = window._goalFilter || 'all';
  if(f === 'spend')       goals = goals.filter(g => (g.goalType||'spend') === 'spend');
  else if(f === 'save')   goals = goals.filter(g => g.goalType === 'saving');
  else if(f === 'pct-asc')   goals = [...goals].sort((a,b) => (a.saved/a.target) - (b.saved/b.target));
  else if(f === 'pct-desc')  goals = [...goals].sort((a,b) => (b.saved/b.target) - (a.saved/a.target));
  else if(f === 'days-asc')  goals = [...goals].sort((a,b) => {
    const dA = a.targetDate ? Math.ceil((new Date(a.targetDate+'T00:00:00')-now)/86400000) : 99999;
    const dB = b.targetDate ? Math.ceil((new Date(b.targetDate+'T00:00:00')-now)/86400000) : 99999;
    return dA - dB;
  });
  else if(f === 'days-desc') goals = [...goals].sort((a,b) => {
    const dA = a.targetDate ? Math.ceil((new Date(a.targetDate+'T00:00:00')-now)/86400000) : -1;
    const dB = b.targetDate ? Math.ceil((new Date(b.targetDate+'T00:00:00')-now)/86400000) : -1;
    return dB - dA;
  });
  else if(f === 'amount-asc')  goals = [...goals].sort((a,b) => a.target - b.target);
  else if(f === 'amount-desc') goals = [...goals].sort((a,b) => b.target - a.target);
  else if(f === 'date-asc')    goals = [...goals].sort((a,b) => (a.targetDate||'9999').localeCompare(b.targetDate||'9999'));
  else if(f === 'date-desc')   goals = [...goals].sort((a,b) => (b.targetDate||'').localeCompare(a.targetDate||''));

  if(!goals.length){
    const msgs = { active:'No active goals.', paused:'No paused goals.' };
    el.innerHTML = `<div style="padding:16px"><div class="empty"><div class="empty-icon">🎯</div><p>${msgs[tab]||'No goals found.'}<br>${tab==='active'?'Tap ➕ to create one!':''}</p></div></div>`;
    return;
  }

  const page = _goalPage[tab] || 0;
  const paged = goals.slice(page * GOAL_PAGE_SIZE, (page + 1) * GOAL_PAGE_SIZE);
  renderActiveGoals(el, paged, _goalPaginationHTML(tab, goals.length, page));
}

function _gcol(pct){
  if(pct>=100)return'var(--emerald)';
  if(pct>=70) return'var(--emerald)';
  if(pct>=40) return'var(--amber)';
  return'var(--amber)';
}
// ADDED: render pagination controls
function _goalPaginationHTML(tab, total, page){
  if(total <= GOAL_PAGE_SIZE) return '';
  const pages = Math.ceil(total / GOAL_PAGE_SIZE);
  const from = page * GOAL_PAGE_SIZE + 1;
  const to = Math.min((page + 1) * GOAL_PAGE_SIZE, total);
  const chevL = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 19-7-7 7-7"/></svg>`;
  const chevR = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>`;
  return `<div class="goal-pagination">
    <button class="goal-pagination-btn" ${page===0?'disabled':''} onclick="_goalSetPage('${tab}',${page-1})">${chevL}</button>
    <div class="goal-pagination-info">${from}–${to} of ${total}</div>
    <button class="goal-pagination-btn" ${page>=pages-1?'disabled':''} onclick="_goalSetPage('${tab}',${page+1})">${chevR}</button>
  </div>`;
}

// ADDED: page setter — scrolls content top
function _goalSetPage(tab, page){
  _goalPage[tab] = page;
  renderGoalsScreen();
  const el = document.getElementById('goals-scroll-outer') || document.getElementById('goals-content');
  if(el) el.scrollTop = 0;
}

function _runGoalsRollups(){
  if(typeof _animateCounter!=='function') return;
  requestAnimationFrame(()=>{
    const el=document.getElementById('goals-content');
    if(!el) return;
    el.querySelectorAll('.goals-hero-val, .goal-amount-saved').forEach((node,i)=>{
      const val=(node.textContent||'').trim();
      if(!val||val==='—'||val.includes('••••')) return;
      setTimeout(()=>_animateCounter(node,val,650),i*60);
    });
    // ADDED
    el.querySelectorAll('.goal-bar-fill[data-pct]').forEach((bar,i)=>{
      const target=parseFloat(bar.dataset.pct)||0;
      setTimeout(()=>{ bar.style.setProperty('--bar-pct', target); }, i*80+100);
    });
  });
}

// CHANGED: simplified scannable cards + motivation banner
// CHANGED: removed hero totals; cards only
function renderActiveGoals(el, goals, paginationHTML=''){
  const now = new Date();

  const calIcon  = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`;
  const plusIco  = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v8M8 12h8"/></svg>`;
  const cardIco  = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>`;
  const chkIco   = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
  const playIco  = `<svg width="10" height="10" viewBox="0 0 24 24" fill="currentColor" stroke="none"><polygon points="5,3 19,12 5,21"/></svg>`;
  const pauseIco = `<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15.75 5.25v13.5m-7.5-13.5v13.5"/></svg>`;

  const cards = goals.map(g => {
    const pct     = Math.min(100,(g.saved/g.target)*100);
    const left    = Math.max(0,g.target-g.saved);
    const col     = _gcol(pct);
    const isAch   = g.status==='achieved';
    const isPaused= g.status==='paused';
    const isSpend = (g.goalType||'spend')==='spend';
    const borderCol = isSpend ? '#F0837C' : 'var(--emerald)';

    let daysLeft = 0;
    if(g.targetDate && !isAch){
      const td = new Date(g.targetDate+'T00:00:00');
      daysLeft = Math.max(0, Math.ceil((td-now)/(1000*60*60*24)));
    }

    const metaParts = [
      g.targetDate ? `${calIcon} <span>${fmtDate(g.targetDate)}</span>` : '',
      daysLeft > 0
        ? `<span style="color:var(--amber);font-weight:600">${daysLeft} days left</span>`
        : (pct>=100 ? `<span style="color:var(--emerald)">Complete</span>` : '')
    ].filter(Boolean);
    const metaRow = `<div class="goal-meta-row">${metaParts.join('<span class="goal-meta-dot">·</span>')}</div>`;

    const toggleRow = isAch ? '' :
      `<div class="goal-status-row" onclick="event.stopPropagation()">
        ${isPaused
          ? `<button class="rc-toggle-pill" onclick="event.stopPropagation();openGoalResumeConfirm('${g.id}')">Active</button>
             <button class="rc-toggle-pill rc-pill-paused" style="cursor:default">Paused</button>`
          : `<button class="rc-toggle-pill rc-pill-active" style="cursor:default">Active</button>
             <button class="rc-toggle-pill" onclick="event.stopPropagation();openGoalPauseConfirm('${g.id}')">Paused</button>`
        }
      </div>`;

    // CHANGED: hide action buttons when paused
    const actHTML = isAch
      ? `<div class="goal-achieved-banner">🏆 Goal achieved!</div>`
      : isPaused
        ? ``
        : pct >= 100
          ? `<div class="goal-actions goal-actions-done" onclick="event.stopPropagation()">
              ${isSpend
                ? `<button class="goal-btn-spend" onclick="openSpendGoalModal('${g.id}')">Use Funds</button>`
                : `<button class="goal-btn-save-done" onclick="markGoalAchieved('${g.id}')">Mark Achieved</button>`
              }
            </div>`
          : `<div class="goal-actions" onclick="event.stopPropagation()">
              <button class="goal-btn-primary" onclick="openAddFundsModal('${g.id}')"> Add Money</button>
            </div>`;

    const spendCartIco = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>`;
    const saveWalIco   = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M16 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/><path d="M22 9H18"/></svg>`;

    return `<div class="goal-card${isAch?' achieved':''}${isPaused?' is-paused':''}"
      style="border-left:3px solid ${isAch?'var(--emerald)':isPaused?'var(--text3)':borderCol}"
      onclick="openGoalDetail('${g.id}')">
      <div class="goal-card-top">
        <div class="goal-icon-wrap ${isSpend?'spend':'save'}" style="font-size:22px;display:flex;align-items:center;justify-content:center">${g.emoji||'🎯'}</div>
        <div style="flex:1;min-width:0">
          <div class="goal-name">${esc(g.name)}</div>
          <div style="font-size:9px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--text3);margin-top:1px">${isSpend?'Spending Goal':'Saving Goal'}</div>
        </div>
        <div class="goal-pct-pill" style="color:${col}">${pct.toFixed(0)}%</div>
      </div>
      <div class="goal-amount-row">
        <span class="goal-amount-saved">${fmt(g.saved)}</span>
        <span class="goal-amount-sep">/</span>
        <span class="goal-amount-target">${fmt(g.target)}</span>
      </div>
      <div class="goal-bar-track">
        <div class="goal-bar-fill" data-pct="${(pct/100).toFixed(4)}" style="background:${col};--bar-pct:0"></div>
      </div>
      ${metaRow}
      ${(()=>{
      if(!g.linkedAccountId) return '';
      const acc = db.accounts.find(a => a.id === g.linkedAccountId);
      if(!acc) return '';
      return `<div style="display:flex;align-items:center;gap:5px;margin-top:6px;margin-bottom:6px;font-size:10px;color:var(--text3);font-weight:600">
        ${accIconSvg ? accIconSvg(acc.type,'var(--text3)',10) : '🏦'}
        <span>${esc(acc.name)}</span>
      </div>`;
    })()}
      ${toggleRow}
      ${actHTML}
    </div>`;
  }).join('');

  el.innerHTML = `<div style="padding:14px">${cards}</div>${paginationHTML}`;
  _runGoalsRollups();
}

// ADDED — after renderActiveGoals closing brace
function toggleGoalStatus(id){
  const g=db.goals.find(g=>g.id===id);if(!g||g.status==='achieved')return;
  g.status=g.status==='paused'?'active':'paused';
  g.pausedAt=g.status==='paused'?Date.now():null;
  saveDB();renderGoalsScreen();
  showToast(g.status==='paused'?'Goal paused ⏸':'Goal resumed ▶','info');
}

// REMOVED: old openGoalResumeConfirm
// ADDED: separate pause + resume confirm functions with correct UX copy + button color

// CHANGED: dedicated modal with correct button color + label per action
let _gscCallback = null;
function gscConfirm(){
  closeModal('modal-goal-status');
  if(_gscCallback){ _gscCallback(); _gscCallback = null; }
}

function _goalConfirmModal(g, mode){
  const isPausing = mode === 'pause';
  const pct  = Math.min(100,(g.saved/g.target)*100);
  const left = Math.max(0, g.target - g.saved);
  const pctCol = pct >= 100 ? '#10B981' : pct >= 50 ? '#10B981' : '#F59E0B';

  document.getElementById('gsc-title').innerHTML =
    `${g.emoji||'🎯'} <strong>${esc(g.name)}</strong>`;

  document.getElementById('gsc-body').innerHTML = `
    <div style="background:var(--bg3);border-radius:10px;padding:12px 14px;margin-bottom:10px">
      <div style="display:flex;justify-content:space-between;font-size:12px;padding:4px 0;border-bottom:1px solid var(--border);margin-bottom:6px">
        <span style="color:var(--text3);font-weight:600">Progress</span>
        <span style="font-weight:800;color:${pctCol}">${pct.toFixed(0)}%</span>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:12px;padding:3px 0">
        <span style="color:var(--text3)">Saved</span>
        <span style="font-weight:600">${fmt(g.saved)} <span style="color:var(--text3)">/ ${fmt(g.target)}</span></span>
      </div>
      ${left > 0 ? `<div style="display:flex;justify-content:space-between;font-size:12px;padding:3px 0">
        <span style="color:var(--text3)">Remaining</span>
        <span style="font-weight:600;color:var(--amber)">${fmt(left)}</span>
      </div>` : ''}
      ${g.targetDate ? `<div style="display:flex;justify-content:space-between;font-size:12px;padding:3px 0">
        <span style="color:var(--text3)">Target date</span>
        <span style="font-weight:600">${fmtDate(g.targetDate)}</span>
      </div>` : ''}
    </div>
    ${g.notes ? `<div style="font-size:11px;color:var(--text3);font-style:italic;text-align:center;margin-bottom:10px">${esc(g.notes)}</div>` : ''}
    <div style="padding:10px 12px;background:${isPausing?'var(--amber-bg)':'var(--emerald-bg)'};border-radius:8px;font-size:12px;font-weight:600;color:${isPausing?'var(--amber)':'var(--emerald)'}">
      ${isPausing
        ? '⏸ This will pause your goal. Contributions will be disabled until resumed.'
        : '▶ This will resume your goal and re-enable contributions.'}
    </div>`;

  // CHANGED: amber for pause, green for resume — with white text
  const btn = document.getElementById('gsc-confirm-btn');
  btn.textContent = isPausing ? 'Pause Goal' : 'Resume Goal';
  btn.style.background = isPausing ? '#F59E0B' : '#10B981';
  btn.style.color = '#fff';

  _gscCallback = () => toggleGoalStatus(g.id);
  openModal('modal-goal-status');
  if(typeof _initModalSwipe==='function') _initModalSwipe('modal-goal-status'); // ADDED
}

function openGoalPauseConfirm(id){
  const g = db.goals.find(g => g.id === id); if(!g) return;
  _goalConfirmModal(g, 'pause');
}
function openGoalResumeConfirm(id){
  const g = db.goals.find(g => g.id === id); if(!g) return;
  _goalConfirmModal(g, 'resume');
}

// CHANGED: achieved cards match active layout; no action buttons, no status toggle
function renderAchievedGrid(el, goals, paginationHTML=''){
  const calIcon = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>`;

  const cards = goals.map(g => {
    const pct     = Math.min(100,(g.saved/g.target)*100);
    const isSpend = (g.goalType||'spend')==='spend';
    const borderCol = isSpend ? '#F0837C' : 'var(--emerald)';
    const col     = 'var(--emerald)';

    const metaParts = [
      g.targetDate ? `${calIcon} <span>${fmtDate(g.targetDate)}</span>` : '',
      // `<span style="color:var(--emerald)">Complete ✓</span>`
    ].filter(Boolean);
    const metaRow = `<div class="goal-meta-row">${metaParts.join('<span class="goal-meta-dot">·</span>')}</div>`;

    const spendCartIco = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>`;
    const saveWalIco   = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M16 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"/><path d="M22 9H18"/></svg>`;

    return `<div class="goal-card achieved"
      style="border-left:3px solid var(--emerald)"
      onclick="openGoalDetail('${g.id}')">
      <div class="goal-card-top">
        <div class="goal-icon-wrap ${isSpend?'spend':'save'}" style="font-size:22px;display:flex;align-items:center;justify-content:center">${g.emoji||'🎯'}</div>
        <div style="flex:1;min-width:0">
          <div class="goal-name">${esc(g.name)}</div>
          <div style="font-size:9px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--text3);margin-top:1px">${isSpend?'Spending Goal':'Saving Goal'}</div>
        </div>
        <div class="goal-pct-pill" style="color:${col}">${pct.toFixed(0)}%</div>
      </div>
      <div class="goal-amount-row">
        <span class="goal-amount-saved">${fmt(g.saved)}</span>
        <span class="goal-amount-sep">/</span>
        <span class="goal-amount-target">${fmt(g.target)}</span>
      </div>
      <div class="goal-bar-track">
        <div class="goal-bar-fill" data-pct="${(pct/100).toFixed(4)}" style="background:${col};--bar-pct:1"></div>
      </div>
      ${metaRow}
      <div style="display:flex;align-items:center;justify-content:space-between;margin-top:8px">
        <div class="rc-toggle-pill rc-pill-completed">Completed</div>
        ${g.achievedAt ? `<span style="font-size:10px;color:var(--text3);font-weight:600">${fmtDate(new Date(g.achievedAt).toISOString().split('T')[0])}</span>` : ''}
      </div>
    </div>`;
  }).join('');

  el.innerHTML = `<div style="padding:14px">
    <div style="font-size:10px;color:var(--text3);font-weight:600;text-transform:uppercase;letter-spacing:.5px;margin-bottom:10px">${goals.length} goal${goals.length!==1?'s':''} achieved</div>
      ${cards}
    </div>${paginationHTML}`;
  _runGoalsRollups();
}

// ADDED: summary tab for goals screen (mirrors debt summary strip pattern)
function renderGoalsSummary(){
  const el = document.getElementById('goals-content'); if(!el) return;
  const now = new Date();
  const active   = db.goals.filter(g => g.status !== 'achieved' && g.status !== 'paused');
  const paused   = db.goals.filter(g => g.status === 'paused');
  const achieved = db.goals.filter(g => g.status === 'achieved');
  const totalTarget = active.reduce((s,g) => s+g.target, 0);
  const totalSaved  = active.reduce((s,g) => s+g.saved,  0);
  const totalLeft   = Math.max(0, totalTarget - totalSaved);
  const pctAll      = totalTarget > 0 ? Math.min(100,(totalSaved/totalTarget)*100) : 0;

  if(!db.goals.length){
    el.innerHTML = `<div style="padding:16px"><div class="empty"><div class="empty-icon">🎯</div><p>No goals yet.<br>Tap ➕ to create your first goal!</p></div></div>`;
    return;
  }

  el.innerHTML = `<div style="padding:14px;display:flex;flex-direction:column;gap:12px">
    <div class="rc-summary-strip" style="grid-template-columns:repeat(3,1fr)">
      <div class="rc-sum-card"><div class="rc-sum-val" style="color:var(--blue)">${active.length}</div><div class="rc-sum-lbl">Active</div></div>
      <div class="rc-sum-card"><div class="rc-sum-val" style="color:var(--text3)">${paused.length}</div><div class="rc-sum-lbl">Paused</div></div>
      <div class="rc-sum-card"><div class="rc-sum-val" style="color:var(--emerald)">${achieved.length}</div><div class="rc-sum-lbl">Achieved</div></div>
    </div>
    <div class="rc-summary-strip" style="grid-template-columns:repeat(3,1fr)">
      <div class="rc-sum-card"><div class="rc-sum-val" style="color:var(--emerald)">${fmt(totalSaved)}</div><div class="rc-sum-lbl">Saved</div></div>
      <div class="rc-sum-card"><div class="rc-sum-val">${fmt(totalTarget)}</div><div class="rc-sum-lbl">Target</div></div>
      <div class="rc-sum-card"><div class="rc-sum-val" style="color:var(--text2)">${fmt(totalLeft)}</div><div class="rc-sum-lbl">Remaining</div></div>
    </div>
    <div style="background:var(--card);border-radius:14px;padding:14px;border:1px solid var(--border)">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <span style="font-size:12px;font-weight:600;color:var(--text2)">Overall Progress</span>
        <span style="font-size:13px;font-weight:700;color:var(--emerald)">${pctAll.toFixed(1)}%</span>
      </div>
      <div class="goal-bar-track">
        <div class="goal-bar-fill" data-pct="${(pctAll/100).toFixed(4)}" style="background:var(--emerald);--bar-pct:0"></div>
      </div>
    </div>
  </div>`;
  _runGoalsRollups();
}


function renderGoalCardsHTML(el,goals,prefixHTML){
  renderActiveGoals(el,goals);
}
function setGoalType(type,el){
  document.getElementById('goal-type').value=type;
  document.querySelectorAll('.goal-type-pill').forEach(p=>p.classList.remove('active'));
  if(el)el.classList.add('active');
}
function openAddGoal(){
  editingGoalId=null;
  document.getElementById('modal-goal-title').textContent='New Goal';
  document.getElementById('goal-save-btn').textContent='Create Goal';
  document.getElementById('goal-delete-btn').style.display='none';
  document.getElementById('goal-name').value='';
  document.getElementById('goal-emoji').value='🎯';
  document.getElementById('goal-target').value='';
  document.getElementById('goal-saved').value='';
  document.getElementById('goal-date').value='';
  document.getElementById('goal-notes').value='';
  // Reset goal type to spend
  document.getElementById('goal-type').value='spend';
  document.querySelectorAll('.goal-type-pill').forEach(p=>p.classList.remove('active'));
  const spendPill=document.querySelector('.goal-type-pill[data-type="spend"]');
  if(spendPill)spendPill.classList.add('active');
  _renderGoalAccScroller(null);
  dismissFormVAI('goal');
  const vInp=document.getElementById('goal-vai-input');if(vInp)vInp.value='';
  renderGoalIconPicker('🎯');
  openModal('modal-goal');
  if(typeof _initModalSwipe==='function') _initModalSwipe('modal-goal');
}

// ADDED: Calculator trigger for goal target amount
function openGoalTargetCalc(){
  window._calcTarget = 'goal-target';
  if(typeof openCalcSheet === 'function') openCalcSheet();
  else document.getElementById('goal-target')?.focus();
}

// ADDED: Render goal linked account scroller (optional — includes None card)
function _renderGoalAccScroller(selectedId){
  const wrap = document.getElementById('goal-acc-scroller');
  const sel  = document.getElementById('goal-linked-account');
  if(!wrap) return;

  // Rebuild options on hidden select
  if(sel){
    sel.innerHTML = '<option value="">— None —</option>' +
      db.accounts.map(a=>`<option value="${a.id}"${a.id===selectedId?' selected':''}>${esc(a.name)}</option>`).join('');
    sel.value = selectedId || '';
  }

  // None card
  const noneCard = document.getElementById('goal-acc-none');
  if(noneCard) noneCard.style.borderColor = selectedId ? 'var(--border)' : '#10B981';

  // Account cards — remove old ones, keep None card
  wrap.querySelectorAll('.tx-acc-mini-card').forEach(c => c.remove());

  db.accounts.forEach(a => {
    const grad  = typeof getCardGradient === 'function' ? getCardGradient(a.color||'#7c83fd') : '135deg,#7c83fd,#56c8a0';
    const color = a.color || '#7c83fd';
    const typeLabel = a.type==='ewallet'?'E-Wallet':a.type==='bank'?'Bank':'Cash';
    const icoSvg = typeof accIconSvg === 'function' ? accIconSvg(a.type,'rgba(255,255,255,.8)',16) : '';
    const card = document.createElement('div');
    card.className = 'tx-acc-mini-card' + (a.id===selectedId?' selected':'');
    card.style.cssText = `background:linear-gradient(${grad});--card-color:${color};flex-shrink:0`;
    card.dataset.accId = a.id;
    card.onclick = () => _goalSelectAcc(a.id);
    card.innerHTML = `
      <div class="tx-acc-mini-card-check"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.75 6 6 9-13.5"/></svg></div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:4px">
        <span style="opacity:.75">${icoSvg}</span>
        <span class="tx-acc-mini-type">${typeLabel}</span>
      </div>
      <div>
        <div class="tx-acc-mini-name">${esc(a.name)}</div>
        <div class="tx-acc-mini-bal">${fmt(a.balance)}</div>
      </div>
      <div class="tx-acc-mini-bar"></div>`;
    wrap.appendChild(card);
  });
}

// ADDED: Account selection handler for goal modal
function _goalSelectAcc(accId){
  if(navigator.vibrate) navigator.vibrate(6);
  const sel = document.getElementById('goal-linked-account');
  if(sel) sel.value = accId || '';
  // Highlight None card
  const noneCard = document.getElementById('goal-acc-none');
  if(noneCard) noneCard.style.borderColor = accId ? 'var(--border)' : '#10B981';
  // Highlight account cards
  document.querySelectorAll('#goal-acc-scroller .tx-acc-mini-card').forEach(c =>
    c.classList.toggle('selected', c.dataset.accId === accId)
  );
}

function openEditGoal(id){
  const g=db.goals.find(g=>g.id===id);if(!g)return;
  editingGoalId=id;
  document.getElementById('modal-goal-title').textContent='Edit Goal';
  document.getElementById('goal-save-btn').textContent='Update Goal';
  document.getElementById('goal-delete-btn').style.display='';
  document.getElementById('goal-name').value=g.name;
  document.getElementById('goal-emoji').value=g.emoji||'🎯';
  document.getElementById('goal-target').value=g.target;
  document.getElementById('goal-saved').value=g.saved;
  document.getElementById('goal-date').value=g.targetDate||'';
  document.getElementById('goal-notes').value=g.notes||'';
  // Restore goal type
  const gt=g.goalType||'spend';
  document.getElementById('goal-type').value=gt;
  document.querySelectorAll('.goal-type-pill').forEach(p=>p.classList.remove('active'));
  const activePill=document.querySelector('.goal-type-pill[data-type="'+gt+'"]');
  if(activePill)activePill.classList.add('active');
  _renderGoalAccScroller(g.linkedAccountId||null);
  renderGoalIconPicker(g.emoji||'🎯');
  openModal('modal-goal');
  if(typeof _initModalSwipe==='function') _initModalSwipe('modal-goal'); // ADDED
}
function saveGoal(){
  const name=document.getElementById('goal-name').value.trim();
  const emoji=document.getElementById('goal-emoji').value.trim()||'🎯';
  const target=parseFloat(document.getElementById('goal-target').value)||0;
  const saved=parseFloat(document.getElementById('goal-saved').value)||0;
  const targetDate=document.getElementById('goal-date').value||null;
  const notes=document.getElementById('goal-notes').value.trim();
  const linkedAccountId=document.getElementById('goal-linked-account').value||null;
  const goalType=document.getElementById('goal-type').value||'spend';
  if(!validateGoalSavedAmount()) return;
  if(!name){showToast('Please enter a goal name','error');return;}
  if(!name){showToast('Please enter a goal name','error');return;}
  if(target<=0){showToast('Please enter a target amount','error');return;}
  if(editingGoalId){
    const g=db.goals.find(g=>g.id===editingGoalId);
    if(g)Object.assign(g,{name,emoji,target,saved,targetDate,notes,linkedAccountId,goalType,updatedAt:Date.now()});
    showToast('Goal updated! 🎯','success');
  } else {
    db.goals.push({id:uid(),name,emoji,target,saved,targetDate,notes,linkedAccountId,goalType,status:'active',contributions:[],createdAt:Date.now()});
    showToast('Goal created! 🎯 Start saving!','success');
  }
  syncGoalReserves();
  saveDB();closeModal('modal-goal');editingGoalId=null;renderGoalsScreen();renderHome();
}
function deleteGoal(){
  showConfirm('Delete Goal?','This goal and all contributions will be removed.',()=>{
    db.goals=db.goals.filter(g=>g.id!==editingGoalId);
    syncGoalReserves();
    saveDB();closeModal('modal-goal');editingGoalId=null;renderGoalsScreen();showToast('Goal deleted','error');
  });
}
let goalFundType='income'; // 'income' or 'transfer'
function setGoalFundType(type,btn){
  goalFundType=type;
  document.querySelectorAll('#goal-fund-type-grid .gm-type-btn').forEach(t=>t.classList.remove('active'));
  if(btn)btn.classList.add('active');
  document.getElementById('goal-funds-from-group').style.display=type==='transfer'?'':'none';
  const hints={
    income:'New money added as income — account balance increases, goal reserve updates.',
    transfer:'Moves money from another account into this goal\'s account. Both balances update.'
  };
  document.getElementById('goal-fund-type-hint').textContent=hints[type];
  validateGoalFundsAmount();
}

function validateGoalFundsAmount(){
  const g=db.goals.find(g=>g.id===addingFundsGoalId);if(!g)return;
  const amount=parseFloat(document.getElementById('goal-funds-amount').value)||0;
  const remaining=Math.max(0,g.target-g.saved);
  const errEl=document.getElementById('gf-amount-error');
  const wrapEl=document.getElementById('gf-amount-wrap');
  const confirmBtn=document.getElementById('gf-confirm-btn');
  const noticeEl=document.getElementById('gf-income-notice');
  const destAccId=document.getElementById('goal-funds-account').value;
  const destAcc=db.accounts.find(a=>a.id===destAccId);
  errEl.classList.remove('visible');
  wrapEl.classList.remove('has-error');
  noticeEl.classList.remove('visible');
  document.getElementById('goal-funds-balance-warn').style.display='none';
  if(confirmBtn){confirmBtn.disabled=false;confirmBtn.style.opacity='';}
  if(amount<=0)return;
  if(amount>remaining){
    errEl.textContent='Exceeds remaining balance. Max you can add: '+fmt(remaining)+'.';
    errEl.classList.add('visible');
    wrapEl.classList.add('has-error');
    if(confirmBtn){confirmBtn.disabled=true;confirmBtn.style.opacity='.4';}
    return;
  }
  if(goalFundType==='transfer'){
    const fromAccId=document.getElementById('goal-funds-from-account').value;
    const fromAcc=fromAccId?db.accounts.find(a=>a.id===fromAccId):null;
    if(fromAcc&&fromAcc.balance<amount){
      const warn=document.getElementById('goal-funds-balance-warn');
      warn.style.display='block';
      warn.textContent=fromAcc.name+' only has '+fmt(fromAcc.balance)+' — not enough for this transfer.';
      if(confirmBtn){confirmBtn.disabled=true;confirmBtn.style.opacity='.4';}
      return;
    }
  }
  if(destAcc&&amount>0){
    const currentProtected=getGoalProtectedAmount(destAcc.id);
    // Reserve always increases on dest (execute sets linkedAccountId=destAccId)
    const newBal=destAcc.balance+amount;
    const newProtected=currentProtected+amount;
    const newFree=newBal-newProtected;
    const typeLabel=goalFundType==='income'?'new income added to bank':'transfer credited to account';
    const reservedLine='Reserved for goals: <strong>'+fmt(currentProtected)+'</strong> → <strong>'+fmt(newProtected)+'</strong><br>';
    noticeEl.innerHTML=
      '<strong>What happens to '+destAcc.name+':</strong><br>'+
      'Balance: <strong>'+fmt(destAcc.balance)+'</strong> → <strong style="color:var(--emerald)">'+fmt(newBal)+'</strong> ('+typeLabel+')<br>'+
      reservedLine+
      'Free to use: <strong style="color:'+(newFree>=0?'var(--emerald)':'var(--rose)')+'">'+fmt(newFree)+'</strong>';
    noticeEl.classList.add('visible');
  }
}

// ADDED: validate already-saved doesn't exceed linked account balance
function validateGoalSavedAmount(){
  const alreadySaved = parseFloat(document.getElementById('goal-saved').value) || 0;
  const accId = document.getElementById('goal-linked-account').value;
  const errEl = document.getElementById('goal-saved-error');
  if(!errEl) return true;
  errEl.style.display = 'none';
  if(!accId || alreadySaved <= 0) return true;
  const acc = db.accounts.find(a => a.id === accId);
  if(!acc) return true;
  if(alreadySaved > acc.balance){
    errEl.textContent = `⚠ Exceeds ${esc(acc.name)} balance (${fmt(acc.balance)}). Already saved cannot exceed account balance.`;
    errEl.style.display = 'block';
    // Shake both fields
    [document.getElementById('goal-saved-wrap'), document.getElementById('goal-acc-scroller')].forEach(el => {
      if(!el) return;
      el.classList.remove('shake-error'); void el.offsetWidth; el.classList.add('shake-error');
      setTimeout(() => el.classList.remove('shake-error'), 500);
    });
    return false;
  }
  return true;
}


