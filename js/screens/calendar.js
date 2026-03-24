// ══════════════════════════════════════════
// CALENDAR SCREEN
// ══════════════════════════════════════════
let calScreenSelectedDate = null;
let calScreenTab = 'upcoming';
let calScreenYear = null;
let calScreenMonth = null;

function renderCalendarScreen(){
  const todayStr = today();
  if(!calScreenSelectedDate) calScreenSelectedDate = todayStr;
  if(calScreenYear === null) calScreenYear = new Date().getFullYear();
  if(calScreenMonth === null) calScreenMonth = new Date().getMonth();
  renderScreenMiniCal(true);
  renderCalEventPanel();
  updateCalendarBadge();
}

function calScreenGoToday(){
  const now = new Date();
  calScreenSelectedDate = today();
  calScreenYear = now.getFullYear();
  calScreenMonth = now.getMonth();
  renderCalendarScreen();
}

function navScreenCal(dir){
  calScreenMonth += dir;
  if(calScreenMonth > 11){ calScreenMonth = 0; calScreenYear++; }
  if(calScreenMonth < 0){ calScreenMonth = 11; calScreenYear--; }
  renderScreenMiniCal(true);
}

function calScreenDayClick(ds){
  calScreenSelectedDate = ds;
  renderScreenMiniCal(false); // no animation — just update selection highlight
  renderCalEventPanel();
}

function switchCalTab(tab, btn){
  calScreenTab = tab;
  document.querySelectorAll('.cal-event-tab').forEach(t => t.classList.remove('active'));
  if(btn) btn.classList.add('active');
  document.getElementById('cal-panel-upcoming').style.display = tab === 'upcoming' ? '' : 'none';
  document.getElementById('cal-panel-transactions').style.display = tab === 'transactions' ? '' : 'none';
}

// ── Render the mini calendar inside the calendar screen ──
function renderScreenMiniCal(animate){
  const el = document.getElementById('screen-cal-widget');
  if(!el) return;
  const year = calScreenYear, month = calScreenMonth;
  const todayStr = today();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month+1, 0).getDate();
  const monthName = new Date(year, month, 1).toLocaleDateString('en-US', {month:'long', year:'numeric'});

  const ms = `${year}-${String(month+1).padStart(2,'0')}-01`;
  const me = localMonthEnd(year, month);
  const txInMonth = db.transactions.filter(t => t.date >= ms && t.date <= me);
  const dayData = {};
  txInMonth.forEach(tx => {
    if(!dayData[tx.date]) dayData[tx.date] = {exp:0, inc:0};
    if(tx.type==='expense') dayData[tx.date].exp += tx.amount;
    else if(tx.type==='income') dayData[tx.date].inc += tx.amount;
  });

  // Event dots
  const evMap = {};
  db.planned.filter(p => p.date >= ms && p.date <= me && !p.payableId).forEach(p => {
    if(!evMap[p.date]) evMap[p.date] = {};
    if(p.status==='pending' && p.date < todayStr) evMap[p.date].overdue = true;
    else if(p.status==='pending') evMap[p.date].planned = true;
  });
  db.payables.filter(p => p.status==='active' && p.dueDay && p.monthlyPayment>0).forEach(py => {
    try {
      generatePayableSchedule(py).filter(s => (s.status==='overdue'||s.status==='current'||s.status==='upcoming') && s.date >= ms && s.date <= me).forEach(s => {
        if(!evMap[s.date]) evMap[s.date] = {};
        evMap[s.date].payable = true;
        if(s.status==='overdue') evMap[s.date].overdue = true;
      });
    } catch(e){}
  });
  const appliedRecurDates = new Set(db.transactions.filter(t => t.recurringId && t.date >= ms && t.date <= me).map(t => t.date));
  db.recurring.filter(r => r.status !== 'paused').forEach(r => {
    try {
      generateRecurringSchedule(r).filter(s => (s.status==='upcoming'||s.status==='current'||s.status==='missed') && s.date >= ms && s.date <= me).forEach(s => {
        if(appliedRecurDates.has(s.date)) return;
        if(!evMap[s.date]) evMap[s.date] = {};
        evMap[s.date].recur = true;
      });
    } catch(e){}
  });
  db.goals.filter(g => g.targetDate && g.status !== 'achieved' && g.targetDate >= ms && g.targetDate <= me).forEach(g => {
    if(!evMap[g.targetDate]) evMap[g.targetDate] = {};
    evMap[g.targetDate].goal = true;
  });

  const days = ['Su','Mo','Tu','We','Th','Fr','Sa'];
  let html = `<div style="border-radius:18px;overflow:hidden;border:1px solid var(--border);box-shadow:0 2px 14px rgba(0,0,0,0.06)">
    <div style="background:linear-gradient(135deg,var(--blue) 0%,#4f5fcc 100%);padding:13px 15px 10px;position:relative;overflow:hidden">
      <div style="position:absolute;top:-16px;right:-16px;width:70px;height:70px;border-radius:50%;background:rgba(255,255,255,0.07)"></div>
      <div style="display:flex;align-items:center;justify-content:space-between;position:relative;z-index:1">
        <button onclick="navScreenCal(-1)" style="background:rgba(255,255,255,0.15);border:1px solid rgba(255,255,255,0.2);color:#fff;width:30px;height:30px;border-radius:9px;cursor:pointer;font-size:16px;display:flex;align-items:center;justify-content:center">‹</button>
        <div style="font-size:15px;font-weight:800;color:#fff;letter-spacing:-.3px">${monthName}</div>
        <button onclick="navScreenCal(1)" style="background:rgba(255,255,255,0.15);border:1px solid rgba(255,255,255,0.2);color:#fff;width:30px;height:30px;border-radius:9px;cursor:pointer;font-size:16px;display:flex;align-items:center;justify-content:center">›</button>
      </div>
      <div style="display:grid;grid-template-columns:repeat(7,1fr);margin-top:10px;position:relative;z-index:1">
        ${days.map(d=>`<div style="text-align:center;font-size:9px;color:rgba(255,255,255,0.65);font-weight:700;text-transform:uppercase;letter-spacing:.6px">${d}</div>`).join('')}
      </div>
    </div>
    <div style="background:var(--card);padding:8px 10px 10px">
      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px">`;

  for(let i=0;i<firstDay;i++) html += `<div></div>`;
  for(let d=1;d<=daysInMonth;d++){
    const ds = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const isToday = ds === todayStr;
    const isSel = ds === calScreenSelectedDate;
    const isFuture = ds > todayStr;
    const data = dayData[ds] || {exp:0, inc:0};
    const ev = evMap[ds] || {};

    // For payable cell highlight: future payables use a softer tint, overdue/current use full amber
    const payableIsFuture = ev.payable && !ev.overdue && ds > todayStr;
    /* [REMOVED] non-red/non-today backgrounds: amber payable tints removed
    const cellBg_OLD = isSel ? 'var(--blue)' : isToday ? 'rgba(59,130,246,0.12)' : ev.overdue ? 'rgba(225,29,72,0.07)' : ev.payable && !payableIsFuture ? 'rgba(245,158,11,0.07)' : payableIsFuture ? 'rgba(245,158,11,0.04)' : 'transparent'; */
    const isPastMissed3 = !isToday && !isFuture && (ev.overdue || ev.payable || ev.planned || ev.recur);
    const cellBg = isSel
      ? 'rgba(59,130,246,0.15)'
      : isToday
        ? 'rgba(59,130,246,0.10)'
        : isPastMissed3
          ? 'rgba(225,29,72,0.10)'
          : 'transparent';
    const cellBorder = isSel
      ? 'rgba(59,130,246,0.7)'
      : isToday
        ? 'rgba(59,130,246,0.35)'
        : isPastMissed3
          ? 'rgba(225,29,72,0.35)'
          : 'transparent';
    const txtCol = isSel ? 'var(--blue)' : isToday ? 'var(--blue)' : isFuture ? 'var(--text3)' : 'var(--text)';
    const expLbl = data.exp > 0 ? `<div style="font-size:7px;font-weight:700;color:var(--expense);text-align:center">−${fmtK(data.exp)}</div>` : '';
    const incLbl = data.inc > 0 ? `<div style="font-size:7px;font-weight:700;color:var(--income);text-align:center">+${fmtK(data.inc)}</div>` : '';

    let dots = '';
    if(ev.overdue) dots += `<div style="width:4px;height:4px;border-radius:50%;background:var(--rose);display:inline-block;margin:0 1px"></div>`;
    if(ev.payable && !ev.overdue) {
      const dotColor = payableIsFuture ? 'rgba(245,158,11,0.55)' : 'var(--amber)';
      dots += `<div style="width:4px;height:4px;border-radius:50%;background:${dotColor};display:inline-block;margin:0 1px"></div>`;
    }
    if(ev.planned) dots += `<div style="width:4px;height:4px;border-radius:50%;background:var(--planned);display:inline-block;margin:0 1px"></div>`;
    if(ev.goal) dots += `<div style="width:4px;height:4px;border-radius:50%;background:var(--emerald);display:inline-block;margin:0 1px"></div>`;
    if(ev.recur) dots += `<div style="width:4px;height:4px;border-radius:50%;background:var(--violet);display:inline-block;margin:0 1px"></div>`;

    // Store target bg/border as data attrs — start transparent for animation
    html += `<div
      onclick="calScreenDayClick('${ds}')"
      data-bg="${cellBg}"
      data-border="${cellBorder}"
      data-has-color="${cellBg !== 'transparent' ? '1' : '0'}"
      style="display:flex;flex-direction:column;align-items:center;border-radius:9px;padding:4px 2px;min-height:48px;cursor:pointer;background:${animate ? 'transparent' : cellBg};border:1.5px solid ${animate ? 'transparent' : cellBorder};transition:${animate ? 'background .4s ease, border-color .4s ease, opacity .22s ease, transform .22s ease' : 'background .12s, border-color .12s'};opacity:${animate ? '0' : '1'};transform:${animate ? 'translateY(6px)' : 'none'}">
      <div style="font-size:11px;font-weight:${isSel||isToday?'800':'700'};line-height:20px;text-align:center;color:${txtCol}">${d}</div>
      ${expLbl}${incLbl}
      ${dots?`<div style="display:flex;justify-content:center;flex-wrap:wrap;margin-top:1px">${dots}</div>`:''}
    </div>`;
  }
  html += `</div>
    </div>
  </div>`;
  el.innerHTML = html;

  if(animate){
    // Phase 1: staggered slide-up fade (left→right, top→bottom)
    const cells = el.querySelectorAll('[data-bg]');
    cells.forEach((cell, i) => {
      setTimeout(() => {
        cell.style.opacity = '1';
        cell.style.transform = 'translateY(0)';
      }, i * 18);
    });

    // Phase 2: background color blooms in after grid assembles
    const totalDelay = cells.length * 18;
    cells.forEach((cell, i) => {
      if(cell.dataset.hasColor === '1'){
        setTimeout(() => {
          cell.style.background = cell.dataset.bg;
          cell.style.borderColor = cell.dataset.border;
        }, totalDelay + 60 + i * 12);
      } else {
        setTimeout(() => {
          cell.style.borderColor = cell.dataset.border;
        }, totalDelay + 60);
      }
    });
  }
}

// ── Render event panels for selected date ──
function renderCalEventPanel(){
  const ds = calScreenSelectedDate || today();
  const todayStr = today();

  const upEl = document.getElementById('cal-panel-upcoming');
  const txEl = document.getElementById('cal-panel-transactions');

  // ── Shared date heading ──
  const dateLabel = ds === todayStr
    ? 'Today — '
    : '';
  const headingHtml = `<div class="cal-day-heading">${dateLabel}${fmtShort(ds)}</div>`;

  // ── SVG icon helpers (Heroicons outline) ──
  const SVG_PAYABLE  = `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z"/></svg>`;
  const SVG_PLANNED  = `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"/></svg>`;
  const SVG_RECUR    = `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"/></svg>`;
  const SVG_GOAL     = `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>`;
  const SVG_EXPENSE  = `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.25 6 9 12.75l4.286-4.286a11.948 11.948 0 0 1 4.306 6.43l.776 2.898m0 0 3.182-5.511m-3.182 5.511-5.511-3.182"/></svg>`;
  const SVG_INCOME   = `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.25 18 9 11.25l4.306 4.306a11.95 11.95 0 0 1 5.814-5.518l2.74-1.22m0 0-5.94-2.281m5.94 2.28-2.28 5.941"/></svg>`;
  const SVG_TRANSFER = `<svg fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7.5 21 3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5"/></svg>`;

  // ── Section header helper ──
  function sectionHdr(dotColor, label, count){
    return `<div class="cal-ev-section-hdr">
      <div class="cal-ev-section-dot" style="background:${dotColor}"></div>
      <span class="cal-ev-section-label">${label}</span>
      <span class="cal-ev-section-count">(${count})</span>
    </div>`;
  }

  // ── UPCOMING tab ──
  let upHtml = headingHtml;

  const dayPayables = [];
  db.payables.filter(p => p.status==='active' && p.dueDay && p.monthlyPayment>0).forEach(py => {
    try {
      const sched = generatePayableSchedule(py);
      const entry = sched.find(s => s.date===ds && (s.status==='overdue'||s.status==='current'||s.status==='upcoming'));
      if(entry) dayPayables.push({py, entry});
    } catch(e){}
  });

  const dayPlanned = db.planned.filter(p => p.date===ds && p.status==='pending' && !p.payableId);

  const dayRecurring = [];
  db.recurring.filter(r => r.status==='active').forEach(r => {
    try {
      const sched = generateRecurringSchedule(r);
      const entry = sched.find(s => s.date===ds && (s.status==='upcoming'||s.status==='current'||s.status==='missed'));
      if(entry) dayRecurring.push({r, entry});
    } catch(e){}
  });

  const dayGoals = db.goals.filter(g => g.targetDate===ds && g.status!=='achieved');
  const totalUpcoming = dayPayables.length + dayPlanned.length + dayRecurring.length + dayGoals.length;

  if(totalUpcoming === 0){
    upHtml += `<div class="cal-ev-empty">No upcoming events on this day.</div>`;
  } else {
    if(dayPayables.length){
      const allFuture = ds > todayStr;
      const hdrLabel  = allFuture ? 'Scheduled debts' : 'Debts due';
      upHtml += sectionHdr('var(--rose)', hdrLabel, dayPayables.length);
      dayPayables.forEach(({py, entry}) => {
        const isOverdue = entry.status === 'overdue';
        const isCurrent = entry.status === 'current';
        const tagLabel  = isOverdue ? 'Overdue' : isCurrent ? 'Due today' : `Due ${fmtDate(entry.date)}`;
        const acc       = py.linkedAccount ? db.accounts.find(a=>a.id===py.linkedAccount) : null;
        upHtml += `<div class="tx-card expense" onclick="openPayableDetail('${py.id}')">
          <div class="tx-hero-icon expense">${SVG_PAYABLE}</div>
          <div class="tx-card-body">
            <div class="tx-card-title">${esc(py.name||'Debt')}</div>
            <div class="tx-card-sub">${acc?acc.name+' · ':''}<span class="cal-ev-tag ${isOverdue?'overdue':isCurrent?'today':'upcoming'}">${tagLabel}</span></div>
          </div>
          <div class="tx-card-right">
            <div class="tx-card-amount expense">−${fmt(entry.amount)}</div>
          </div>
        </div>`;
      });
    }

    if(dayPlanned.length){
      upHtml += sectionHdr('var(--amber)', 'Planned', dayPlanned.length);
      dayPlanned.forEach(p => {
        const isIncome = p.type !== 'expense';
        const cardType = isIncome ? 'income' : 'expense';
        const sign     = isIncome ? '+' : '−';
        upHtml += `<div class="tx-card ${cardType}" onclick="_prevScreen='calendar';showScreen('planned');setTimeout(()=>openConfirmPlanned('${p.id}'),120)">
          <div class="tx-hero-icon ${cardType}">${SVG_PLANNED}</div>
          <div class="tx-card-body">
            <div class="tx-card-title">${esc(p.name||p.category)}</div>
            <div class="tx-card-sub">${p.type||'planned'}${p.account?' · '+p.account:''} <span class="cal-ev-tag planned">Scheduled</span></div>
          </div>
          <div class="tx-card-right">
            <div class="tx-card-amount ${cardType}">${sign}${fmt(p.amount)}</div>
          </div>
        </div>`;
      });
    }

    if(dayRecurring.length){
      upHtml += sectionHdr('var(--blue)', 'Recurring', dayRecurring.length);
      dayRecurring.forEach(({r, entry}) => {
        const isIncome = r.type !== 'expense';
        const cardType = isIncome ? 'income' : 'expense';
        const sign     = isIncome ? '+' : '−';
        const isMissed = entry.status === 'missed';
        const tagLabel = isMissed ? 'Missed' : r.frequency || 'Recurring';
        upHtml += `<div class="tx-card ${cardType}" onclick="openRecurringSchedule('${r.id}','calendar')">
          <div class="tx-hero-icon ${cardType}">${SVG_RECUR}</div>
          <div class="tx-card-body">
            <div class="tx-card-title">${esc(r.name||r.category)}</div>
            <div class="tx-card-sub"><span class="cal-ev-tag ${isMissed?'missed':'upcoming'}">${tagLabel}</span></div>
          </div>
          <div class="tx-card-right">
            <div class="tx-card-amount ${cardType}">${sign}${fmt(r.amount)}</div>
          </div>
        </div>`;
      });
    }

    if(dayGoals.length){
      upHtml += sectionHdr('var(--emerald)', 'Goal deadlines', dayGoals.length);
      dayGoals.forEach(g => {
        const pct = Math.min(100,(g.saved/g.target)*100);
        upHtml += `<div class="tx-card income" onclick="openGoalDetail('${g.id}')">
          <div class="tx-hero-icon income">${SVG_GOAL}</div>
          <div class="tx-card-body">
            <div class="tx-card-title">${esc(g.name)}</div>
            <div class="tx-card-sub">Goal deadline · ${pct.toFixed(0)}% complete <span class="cal-ev-tag goal">Deadline</span></div>
          </div>
          <div class="tx-card-right">
            <div class="tx-card-amount income">${fmt(g.saved)}</div>
          </div>
        </div>`;
      });
    }

    // "No more upcoming events" footer
    upHtml += `<div class="cal-no-more">No more upcoming events</div>`;
  }

  upEl.innerHTML = upHtml;

  const upBadge = document.getElementById('cal-upcoming-badge');
  if(upBadge){
    if(totalUpcoming > 0){ upBadge.textContent = totalUpcoming; upBadge.style.display = 'inline-flex'; }
    else upBadge.style.display = 'none';
  }

  // ── TRANSACTIONS tab ──
  const dayTxs = db.transactions.filter(t => t.date===ds);
  const dayInc = dayTxs.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
  const dayExp = dayTxs.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);

  const txBadge = document.getElementById('cal-tx-badge');
  if(txBadge){
    if(dayTxs.length > 0){ txBadge.textContent = dayTxs.length; txBadge.style.display = 'inline-flex'; }
    else txBadge.style.display = 'none';
  }

  // reset page when day changes
  if(!window._calTxPage || window._calTxLastDs !== ds){
    window._calTxPage = 0;
    window._calTxLastDs = ds;
  }

  _renderCalTxPage(dayTxs, dayInc, dayExp, headingHtml);
}

function _renderCalTxPage(dayTxs, dayInc, dayExp, headingHtml){
  const txEl = document.getElementById('cal-panel-transactions');
  if(!txEl) return;

  const PAGE_SIZE = 10;
  const totalPages = Math.max(1, Math.ceil(dayTxs.length / PAGE_SIZE));
  window._calTxPage = Math.min(window._calTxPage||0, totalPages-1);
  const page = window._calTxPage;
  const pageTxs = dayTxs.slice(page * PAGE_SIZE, (page+1) * PAGE_SIZE);

  let txHtml = headingHtml;

  // Summary strip
  if(dayInc > 0 || dayExp > 0){
    txHtml += `<div class="cal-tx-summary">
      ${dayInc>0?`<div class="cal-tx-summary-item"><div class="cal-tx-summary-lbl">Income</div><div class="cal-tx-summary-val" style="color:var(--emerald)">+${fmt(dayInc)}</div></div>`:''}
      ${dayExp>0?`<div class="cal-tx-summary-item"><div class="cal-tx-summary-lbl">Expenses</div><div class="cal-tx-summary-val" style="color:var(--rose)">&#8722;${fmt(dayExp)}</div></div>`:''}
    </div>`;
  }

  if(!dayTxs.length){
    txHtml += `<div class="cal-ev-empty">No transactions on this day.</div>`;
  } else {
    // tx-card layout matching Records screen
    pageTxs.forEach(tx => {
      const acc     = db.accounts.find(a=>a.id===tx.accountId);
      const toAcc   = tx.toAccountId ? db.accounts.find(a=>a.id===tx.toAccountId) : null;
      const sign    = tx.type==='expense' ? '-' : tx.type==='income' ? '+' : '⇄';
      const amtCls  = tx.type==='expense' ? 'expense' : tx.type==='income' ? 'income' : 'transfer';
      const catName = tx.category ? tx.category.replace(/^\S+\s/,'') : 'Transaction';
      const heroIc  = typeof getHeroIcon === 'function' ? getHeroIcon(tx.category, tx.type) : '';
      const displayName = tx.desc || catName;
      let metaLine = catName;
      if(acc) metaLine += ' · ' + acc.name;
      if(toAcc) metaLine += ' → ' + toAcc.name;
      const recurIcon = tx.recurringId
        ? `<svg class="tx-recur-icon" xmlns="http://www.w3.org/2000/svg" width="11" height="11" fill="none" viewBox="0 0 24 24" stroke-width="2.2" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"/></svg> `
        : '';
      txHtml += `<div class="tx-card ${tx.type}" onclick="viewTx('${tx.id}')">
        <div class="tx-hero-icon ${tx.type}">${heroIc}</div>
        <div class="tx-card-body">
          <div class="tx-card-title">${recurIcon}${esc(displayName)}</div>
          <div class="tx-card-sub">${metaLine}</div>
        </div>
        <div class="tx-card-right">
          <div class="tx-card-amount ${amtCls}">${sign}${fmt(tx.amount)}</div>
        </div>
      </div>`;
    });

    // Pagination controls
    if(totalPages > 1){
      const s1 = page*PAGE_SIZE+1, e1 = Math.min((page+1)*PAGE_SIZE, dayTxs.length);
      txHtml += `<div class="acctx-pager" style="margin:4px 10px 8px">
        <button class="acctx-pg-btn" ${page===0?'disabled':''}
          onclick="window._calTxPage--;renderCalEventPanel()">← Prev</button>
        <span class="acctx-pg-info">${s1}–${e1} of ${dayTxs.length}</span>
        <button class="acctx-pg-btn" ${page>=totalPages-1?'disabled':''}
          onclick="window._calTxPage++;renderCalEventPanel()">Next →</button>
      </div>`;
    }
  }
  txEl.innerHTML = txHtml;

  // stagger fade-in
  txEl.querySelectorAll('.tx-card').forEach((el,i)=>{
    el.style.opacity='0';
    el.style.transform='translateY(8px)';
    el.style.transition='opacity .22s ease, transform .22s ease';
    setTimeout(()=>{ el.style.opacity='1'; el.style.transform='translateY(0)'; }, 20+i*16);
  });
}

// ── Calendar topbar badge ── count today's upcoming payables + planned + recurring
function updateCalendarBadge(){
  const todayStr = today();
  let count = 0;

  db.payables.filter(p => p.status==='active' && p.dueDay && p.monthlyPayment>0).forEach(py => {
    try {
      const sched = generatePayableSchedule(py);
      if(sched.some(s => s.date===todayStr && (s.status==='overdue'||s.status==='current'||s.status==='upcoming'))) count++;
    } catch(e){}
  });

  db.planned.filter(p => p.date===todayStr && p.status==='pending' && !p.payableId).forEach(() => count++);

  db.recurring.filter(r => r.status==='active').forEach(r => {
    try {
      const sched = generateRecurringSchedule(r);
      if(sched.some(s => s.date===todayStr && (s.status==='upcoming'||s.status==='current'||s.status==='missed'))) count++;
    } catch(e){}
  });

  const badge = document.getElementById('cal-topbar-badge');
  if(badge){
    if(count > 0){ badge.textContent = count > 9 ? '9+' : count; badge.style.display='flex'; }
    else badge.style.display='none';
  }
}

let goalDetailId=null;
let goalAchievementPhotoData=null;