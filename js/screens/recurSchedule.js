// ─── RECURRING SCHEDULE ENGINE ────────────────────────────────
/**
 * Generates occurrence list for a recurring rule.
 * Compares against db.transactions (recurringId match) to determine applied status.
 * Returns array of { date, status: 'applied'|'missed'|'current'|'upcoming'|'paused' }
 */
function generateRecurringSchedule(r) {
  const todayStr=today();
  const schedule=[];
  const start=new Date(r.startDate+'T00:00:00');
  const endDate=r.endDate;
  const MAX=48; // max 48 occurrences to show

  // Build set of dates where this recurring has been applied — check recurringDate first, fall back to transaction date
  const appliedDates=new Set(
    db.transactions.filter(tx=>tx.recurringId===r.id).map(tx=>tx.recurringDate||tx.date)
  );

  // Helper: clamp day to last day of a given month
  function clampDay(year, month, day) {
    const lastDay = new Date(year, month + 1, 0).getDate();
    return Math.min(day, lastDay);
  }

  // Helper: get day of month (use dueDay if set and monthly, else startDate day)
  const dayOfMonth=(r.frequency==='monthly'&&r.dueDay)?r.dueDay:start.getDate();

  // Generate all occurrence dates
  let iter=new Date(start);
  // For monthly with dueDay, align to the dueDay
  if(r.frequency==='monthly'&&r.dueDay){
    iter=new Date(start.getFullYear(),start.getMonth(),r.dueDay);
    if(iter<start) iter=new Date(start.getFullYear(),start.getMonth()+1,r.dueDay);
  }

  // Semi-monthly: generate sorted list of (year,month,day) pairs
  if(r.frequency==='semimonthly'){
    const d1=r.semiDay1||15, d2=r.semiDay2||30;
    // Find the first occurrence >= start
    let y=start.getFullYear(), m=start.getMonth();
    // Build all pairs for this month and onwards
    for(let safety=0;safety<200&&schedule.length<MAX;safety++){
      const days=[d1,d2].map(d=>clampDay(y,m,d)).sort((a,b)=>a-b);
      for(const d of days){
        if(schedule.length>=MAX) break;
        const dateObj=new Date(y,m,d);
        const dateStr=dateObj.getFullYear()+'-'+String(dateObj.getMonth()+1).padStart(2,'0')+'-'+String(dateObj.getDate()).padStart(2,'0');
        if(dateStr<r.startDate) continue;
        if(endDate&&dateStr>endDate) break;
        const isApplied=appliedDates.has(dateStr);
        const monthKey=dateStr.substring(0,7);
        const isAppliedThisMonth=!isApplied&&[...appliedDates].some(ad=>ad.startsWith(monthKey));
        let status;
        if(isApplied||isAppliedThisMonth)status='applied';
        else if(r.status==='paused')status='paused';
        else if(dateStr<todayStr)status='missed';
        else if(dateStr===todayStr)status='current';
        else status='upcoming';
        schedule.push({date:dateStr,status});
      }
      if(!endDate){
        const futureCount=schedule.filter(s=>s.status==='upcoming'||s.status==='current').length;
        if(futureCount>=12) break;
      }
      m++;if(m>11){m=0;y++;}
    }
    return schedule;
  }

  for(let i=0;i<MAX;i++){
    const dateStr=iter.getFullYear()+'-'+String(iter.getMonth()+1).padStart(2,'0')+'-'+String(iter.getDate()).padStart(2,'0');
    if(endDate&&dateStr>endDate) break;

    const isApplied=appliedDates.has(dateStr);
    // Also check if any transaction in this month has the recurringId with recurringDate in this month
    const monthKey=dateStr.substring(0,7);
    const isAppliedThisMonth=!isApplied&&[...appliedDates].some(d=>d.startsWith(monthKey));

    let status;
    if(isApplied||isAppliedThisMonth) status='applied';
    else if(r.status==='paused') status='paused';
    else if(dateStr<todayStr) status='missed';
    else if(dateStr===todayStr) status='current';
    else status='upcoming';

    schedule.push({date:dateStr,status});

    // Advance to next occurrence
    if(r.frequency==='daily') iter=new Date(iter.getTime()+86400000);
    else if(r.frequency==='weekly') iter=new Date(iter.getTime()+7*86400000);
    else if(r.frequency==='custom') iter=new Date(iter.getTime()+(r.customDays||30)*86400000);
    else if(r.frequency==='monthly') iter=new Date(iter.getFullYear(),iter.getMonth()+1,dayOfMonth);
    else if(r.frequency==='yearly') iter=new Date(iter.getFullYear()+1,iter.getMonth(),iter.getDate());
    else break;

    // Stop if no endDate and we have enough future ones
    if(!endDate){
      const futureCount=schedule.filter(s=>s.status==='upcoming'||s.status==='current').length;
      if(futureCount>=12) break;
    }
  }
  return schedule;
}

let _rcDetailId = null;
let _rcDetailTab = 'schedule';
let _prevScreen = null; // tracks nav source for context-aware back button

function openRecurringSchedule(id, fromScreen){
  _rcDetailId = id;
  _rcDetailTab = 'schedule';
  _prevScreen = fromScreen || null;
  // Reset sub-tab state per rule open
  window._rcSchedSubTab = null;
  window._rcSchedPage   = 0;
  window._rcHistPage    = 0;
  renderRcDetail();
  showScreen('recur-detail');
}

function closeRecurDetail(){
  const prev = _prevScreen;
  _prevScreen = null;
  showScreen(prev || 'recurring');
}

function goBackFromPlanned(){
  const prev = _prevScreen;
  _prevScreen = null;
  showScreen(prev || 'home');
}

function goBackFromRecurring(){
  const prev = _prevScreen;
  _prevScreen = null;
  showScreen(prev || 'home');
}

function switchRcDetailTab(tab, btn){
  _rcDetailTab = tab;
  window._rcSchedSubTab = null;
  window._rcSchedPage   = 0;
  document.querySelectorAll('.py-detail-tab').forEach(t => t.classList.remove('active'));
  if(btn) btn.classList.add('active');
  renderRcDetailPanel();
}

function renderRcDetail(){
  const id = _rcDetailId;
  const r = db.recurring.find(x => x.id === id); if(!r) return;
  const acc = db.accounts.find(a => a.id === r.accountId);
  const schedule = generateRecurringSchedule(r);
  const appliedCount = schedule.filter(s => s.status==='applied').length;
  const missedCount  = schedule.filter(s => s.status==='missed').length;
  const upcomingCount= schedule.filter(s => s.status==='upcoming'||s.status==='current').length;
  const isPaused = r.status === 'paused';
  const isCompleted = r.status === 'completed'; // ADDED
  const isExpense = r.type === 'expense';
  const amtColor    = isExpense ? 'var(--rose)' : 'var(--emerald)';
  const amtSign     = isExpense ? '−' : '+';
  const typeLabel   = isExpense ? '↓ Expense' : '↑ Income';
  const freqLabel   = RECUR_FREQ_LABELS[r.frequency] || r.frequency;
  const accentColor = isExpense ? 'var(--rose)' : r.type==='transfer' ? 'var(--amber)' : 'var(--emerald)';
  const accentBg    = isExpense ? 'background:linear-gradient(135deg,rgba(225,29,72,.12),rgba(255,107,138,.08));border:1px solid rgba(225,29,72,.15)' : r.type==='transfer' ? 'background:linear-gradient(135deg,rgba(245,158,11,.12),rgba(252,211,77,.08));border:1px solid rgba(245,158,11,.15)' : 'background:linear-gradient(135deg,rgba(0,200,151,.12),rgba(0,255,170,.08));border:1px solid rgba(0,200,151,.15)';

  // Header
  document.getElementById('rc-detail-title').textContent = r.name;
  document.getElementById('rc-detail-edit-btn').onclick = function(){
    closeRecurDetail(); setTimeout(()=>openEditRecurring(id), 120);
  };

  // CTA pay button — green, no icon
  const payBtn = document.getElementById('rc-detail-pay-btn');
  payBtn.textContent = isExpense ? 'Pay Now' : 'Mark as Received';
  payBtn.style.background = '#22c55e';
  payBtn.style.marginBottom = '0';
  const isStopped = r.status === 'stopped';
  payBtn.style.display = (isPaused || isStopped || isCompleted) ? 'none' : 'flex'; // CHANGED
  payBtn.onclick = function(){ openRecurPay(id); };

  // Hero
  const warnSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"/></svg>`;
  const pauseSvg = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15.75 5.25v13.5m-7.5-13.5v13.5"/></svg>`;

  // Alert bar removed — overdue count shown in hero stats (OVERDUE column) and Overdue tab badge
  // Pause notice kept as it's the only place pause state is communicated
  let alertBar = '';
  if(isPaused) alertBar = `<div class="rc-detail-pause-bar">${pauseSvg} This record is paused. Resume to continue tracking occurrences.</div>`;

  // Build hero matching rc-card list style
  const _heroIcRaw = typeof getHeroIcon === 'function' ? getHeroIcon(r.category, r.type) : '';
  const _heroIc    = _heroIcRaw.replace('<svg ', '<svg width="22" height="22" ');
  const _catName   = r.category ? r.category.replace(/^\S+\s/, '') : '';
  const _freqLine  = {
    semimonthly: `Billed on ${r.semiDay1||15}th & ${r.semiDay2||30}th`,
    monthly:     r.dueDay ? `Billed every ${r.dueDay}${r.dueDay===1?'st':r.dueDay===2?'nd':r.dueDay===3?'rd':'th'} of the month` : 'Billed every month',
    yearly:      'Billed once a year',
    custom:      `Every ${r.customDays||30} days`,
  }[r.frequency] || freqLabel;

  document.getElementById('rc-detail-hero').innerHTML = `
    <div style="background:var(--card);border-bottom:1px solid var(--border);padding:16px;position:relative;overflow:hidden">
      <!-- Card-style layout: icon + info + amount -->
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:14px">
        <!-- Hero icon — matches rc-card list icon style -->
        <div style="width:52px;height:52px;border-radius:15px;${accentBg};display:flex;align-items:center;justify-content:center;flex-shrink:0;color:${accentColor};position:relative">
          ${_heroIc}
          <!-- Type indicator dot -->
          <div style="position:absolute;bottom:-2px;right:-2px;width:14px;height:14px;border-radius:99px;background:${accentColor};border:2px solid var(--card);display:flex;align-items:center;justify-content:center">
            ${isExpense
              ? '<svg width="7" height="7" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 13.5 12 21m0 0-7.5-7.5M12 21V3"/></svg>'
              : '<svg width="7" height="7" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 10.5 12 3m0 0 7.5 7.5M12 3v18"/></svg>'}
          </div>
        </div>
        <!-- Info -->
        <div style="flex:1;min-width:0">
          <!-- Type + freq pill -->
          <div style="display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:99px;font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.6px;border:1px solid var(--border2);color:var(--text3);background:var(--bg3);margin-bottom:6px">
            ${typeLabel} · ${freqLabel}
          </div>
          <div style="font-size:16px;font-weight:900;letter-spacing:-.4px;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(r.name)}</div>
          <!-- Category · Account -->
          <div style="display:flex;align-items:center;gap:5px;font-size:11px;color:var(--text3);margin-top:3px">
            ${_catName ? '<span>'+esc(_catName)+'</span>' : ''}
            ${_catName && acc ? '<span style="opacity:.4">·</span>' : ''}
            ${acc ? '<span>'+esc(acc.name)+'</span>' : ''}
          </div>
          <!-- Billed schedule + Status pill -->
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:6px">
            <span style="display:inline-flex;align-items:center;gap:3px;font-size:10px;color:var(--text3);font-weight:600">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5"/></svg> ${_freqLine}
            </span>
            ${isCompleted
              ? `<span style="display:inline-flex;align-items:center;gap:3px;font-size:10px;font-weight:700;color:var(--emerald);background:var(--emerald-bg);border-radius:99px;padding:2px 7px"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg> Completed</span>`
              : isStopped
              ? `<span style="display:inline-flex;align-items:center;gap:3px;font-size:10px;font-weight:700;color:var(--rose);background:var(--rose-bg);border-radius:99px;padding:2px 7px"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5.25 7.5A2.25 2.25 0 0 1 7.5 5.25h9a2.25 2.25 0 0 1 2.25 2.25v9a2.25 2.25 0 0 1-2.25 2.25h-9a2.25 2.25 0 0 1-2.25-2.25v-9Z"/></svg> Stopped</span>`
              : isPaused
              ? `<span style="display:inline-flex;align-items:center;gap:3px;font-size:10px;font-weight:700;color:var(--amber);background:var(--amber-bg);border-radius:99px;padding:2px 7px"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15.75 5.25v13.5m-7.5-13.5v13.5"/></svg> Paused</span>`
              : `<span style="display:inline-flex;align-items:center;gap:3px;font-size:10px;font-weight:700;color:var(--emerald);background:var(--emerald-bg);border-radius:99px;padding:2px 7px"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg> Active</span>`
            }
          </div>
        </div>
        <!-- Amount -->
        <div style="font-family:var(--font);font-size:22px;font-weight:900;color:${amtColor};letter-spacing:-.8px;flex-shrink:0">${amtSign}${fmt(r.amount)}</div>
      </div>

      <!-- Stats strip — same as before -->
      <div class="rc-detail-stats">
        <div class="rc-detail-stat">
          <div class="rc-detail-stat-val" style="font-family:var(--font)">${schedule.length}</div>
          <div class="rc-detail-stat-lbl">Total</div>
        </div>
        <div class="rc-detail-stat">
          <div class="rc-detail-stat-val" style="font-family:var(--font);color:var(--emerald)">${appliedCount}</div>
          <div class="rc-detail-stat-lbl">Applied</div>
        </div>
        <div class="rc-detail-stat">
          <div class="rc-detail-stat-val" style="font-family:var(--font);color:${missedCount>0?'var(--rose)':'var(--text3)'}">${missedCount}</div>
          <div class="rc-detail-stat-lbl">Overdue</div>
        </div>
        <div class="rc-detail-stat">
          <div class="rc-detail-stat-val" style="font-family:var(--font);color:var(--blue)">${upcomingCount}</div>
          <div class="rc-detail-stat-lbl">Upcoming</div>
        </div>
      </div>
      ${alertBar}
    </div>`;

  renderRcDetailPanel();
}

function renderRcDetailPanel(){
  const id = _rcDetailId;
  const r = db.recurring.find(x => x.id === id); if(!r) return;
  const acc = db.accounts.find(a => a.id === r.accountId);
  const panel = document.getElementById('rc-detail-panel'); if(!panel) return;
  const isPaused  = r.status === 'paused';
  const isStopped = r.status === 'stopped';
  const isCompleted = r.status === 'completed'; // ADDED
  const isExpense = r.type === 'expense';
  const amtColor = isExpense ? 'var(--rose)' : 'var(--emerald)';
  const amtSign  = isExpense ? '−' : '+';
  const freqLabel = RECUR_FREQ_LABELS[r.frequency] || r.frequency;

  const checkSvg = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>`;
  const warnSvg  = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"/></svg>`;
  const calSvg   = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>`;
  const pauseSvg = `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15.75 5.25v13.5m-7.5-13.5v13.5"/></svg>`;

  if(_rcDetailTab === 'schedule'){
    let schedule = [];
    try{ schedule = generateRecurringSchedule(r); }catch(e){}

    if(!schedule.length){
      panel.innerHTML = `<div class="empty"><div class="empty-icon"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5"/></svg></div><p>No occurrences generated.<br>Check the start date and frequency.</p></div>`;
      return;
    }

    // Split into overdue and upcoming groups
    const overdueItems   = schedule.filter(s => s.status === 'missed');
    const upcomingItems  = schedule.filter(s => s.status === 'upcoming' || s.status === 'current');
    const appliedItems   = schedule.filter(s => s.status === 'applied');

    // Sub-tab state — default: overdue if any, else upcoming
    if(!window._rcSchedSubTab) window._rcSchedSubTab = 'upcoming'; // Default: Upcoming — less stressful entry point
    if(window._rcSchedPage == null) window._rcSchedPage = 0;
    const PAGE_SIZE = 10;

    function buildRows(list, pageNum) {
      if(!list.length) return `<div style="padding:28px;text-align:center;font-size:12px;color:var(--text3)"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="display:block;margin:0 auto 8px;opacity:.4"><path d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>All caught up</div>`;
      const totalPages = Math.ceil(list.length / PAGE_SIZE);
      const start = pageNum * PAGE_SIZE;
      const slice = list.slice(start, start + PAGE_SIZE);
      const rows = slice.map((s, i) => {
        const absIdx = schedule.indexOf(s);
        const tx = db.transactions.find(t =>
          t.recurringId===r.id &&
          (t.recurringDate===s.date || (!t.recurringDate && t.date.startsWith(s.date.substring(0,7))))
        );
        const isOverdue  = s.status === 'missed';
        const isCurrent  = s.status === 'current';
        const isUpcoming = s.status === 'upcoming';
        const isApplied  = s.status === 'applied';
        const isPausedOcc= s.status === 'paused';
        // Rows are NOT tappable — Pay Now button is the only entry point to the modal
        const clickable  = false;
        const onclick    = '';

        // Left accent bar color by status
        const barColor = isOverdue  ? 'var(--rose)'
                       : isCurrent  ? 'var(--amber)'
                       : isApplied  ? 'var(--emerald)'
                       : isPausedOcc? 'var(--border2)'
                       :              'var(--blue)';

        // Number pill — small, right side of icon area
        const numBg    = isOverdue  ? 'background:var(--rose-bg);border-color:rgba(225,29,72,.25);color:var(--rose)'
                       : isCurrent  ? 'background:var(--amber-bg);border-color:rgba(245,158,11,.25);color:var(--amber)'
                       : isApplied  ? 'background:var(--emerald-bg);border-color:rgba(16,185,129,.2);color:var(--emerald)'
                       :              'background:var(--bg3);border-color:var(--border);color:var(--text3)';

        // Sub-label: "Paid Mar 20" for applied, "Due today" for current
        const subLabel = isApplied  ? `<div class="rc-sched-note">${checkSvg} Paid ${tx ? fmtDate(tx.date) : '—'}</div>`
                       : isCurrent  ? `<div class="rc-sched-note" style="color:var(--amber)">Due today</div>`
                       : '';

        // Row tint — applied rows are dimmed; overdue gets very subtle rose wash
        const rowStyle = isApplied  ? 'opacity:.55;cursor:default'
                       : isOverdue  ? 'background:rgba(225,29,72,.025)'
                       : isCurrent  ? 'background:rgba(245,158,11,.03)'
                       :              '';

        // Icon tint matches tx-card style — status-aware
        const iconBg  = isOverdue  ? 'background:linear-gradient(135deg,rgba(225,29,72,.12),rgba(255,107,138,.08));border:1px solid rgba(225,29,72,.18)'
                      : isCurrent  ? 'background:linear-gradient(135deg,rgba(245,158,11,.12),rgba(252,211,77,.08));border:1px solid rgba(245,158,11,.18)'
                      : isApplied  ? 'background:linear-gradient(135deg,rgba(0,200,151,.1),rgba(0,255,170,.06));border:1px solid rgba(0,200,151,.15)'
                      :              'background:linear-gradient(135deg,rgba(59,130,246,.1),rgba(99,102,241,.06));border:1px solid rgba(59,130,246,.15)';
        const iconColor= isOverdue ? 'var(--rose)' : isCurrent ? 'var(--amber)' : isApplied ? 'var(--emerald)' : 'var(--blue)';
        // Number shown inside icon box
        const numEl   = `<div style="width:40px;height:40px;border-radius:12px;${iconBg};display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:12px;font-weight:800;color:${iconColor};font-family:var(--font)">${absIdx+1}</div>`;

        return `<div class="rc-sched-card ${isApplied?'rc-sched-applied':''} ${isOverdue?'rc-sched-overdue':isCurrent?'rc-sched-current':''}" ${onclick}>
          <div class="rc-sched-card-bar" style="background:${barColor}"></div>
          ${numEl}
          <div class="rc-sched-card-body">
            <div class="rc-sched-card-date">${fmtDate(s.date)}</div>
            ${subLabel}
          </div>
          <div class="rc-sched-card-right">
            <div class="rc-sched-card-amt" style="color:${amtColor}">${amtSign}${fmt(r.amount)}</div>
          </div>
        </div>`;
      }).join('');

      // Pagination
      let pagination = '';
      if(totalPages > 1){
        const from = start + 1, to = Math.min(start + PAGE_SIZE, list.length);
        const sub  = window._rcSchedSubTab;
        pagination = `<div style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-top:1px solid var(--border);background:var(--bg3)">
          <button onclick="window._rcSchedPage=Math.max(0,${pageNum}-1);renderRcDetailPanel()" ${pageNum===0?'disabled':''} style="width:30px;height:30px;border-radius:8px;border:1px solid var(--border);background:var(--bg3);color:${pageNum===0?'var(--text3)':'var(--text)'};cursor:${pageNum===0?'default':'pointer'};display:flex;align-items:center;justify-content:center">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 19-7-7 7-7"/></svg>
          </button>
          <span style="font-size:11px;color:var(--text3);font-weight:600">${from}–${to} of ${list.length}</span>
          <button onclick="window._rcSchedPage=Math.min(${totalPages-1},${pageNum}+1);renderRcDetailPanel()" ${pageNum>=totalPages-1?'disabled':''} style="width:30px;height:30px;border-radius:8px;border:1px solid var(--border);background:var(--bg3);color:${pageNum>=totalPages-1?'var(--text3)':'var(--text)'};cursor:${pageNum>=totalPages-1?'default':'pointer'};display:flex;align-items:center;justify-content:center">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>
          </button>
        </div>`;
      }
      return rows + pagination;
    }

    const curSubTab = window._rcSchedSubTab;
    const curPage   = window._rcSchedPage || 0;
    const activeList = curSubTab === 'overdue' ? overdueItems : upcomingItems;

    // Sub-tab bar
    const odActive = curSubTab === 'overdue';
    const subTabs = `<div id="rc-sched-subtabs" style="display:flex;gap:0;border-bottom:1px solid var(--border);background:var(--card)">
      <button onclick="window._rcSchedSubTab='upcoming';window._rcSchedPage=0;renderRcDetailPanel()" style="flex:1;padding:9px 6px;font-size:11px;font-weight:700;color:${!odActive?'var(--blue)':'var(--text3)'};background:none;border:none;border-bottom:2px solid ${!odActive?'var(--blue)':'transparent'};cursor:pointer;font-family:var(--font);transition:all .15s;display:flex;align-items:center;justify-content:center;gap:5px">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>
        Upcoming
        ${upcomingItems.length ? `<span style="background:var(--blue);color:#fff;border-radius:99px;padding:1px 6px;font-size:9px;font-weight:800">${upcomingItems.length}</span>` : ''}
      </button>
      <button onclick="window._rcSchedSubTab='overdue';window._rcSchedPage=0;renderRcDetailPanel()" style="flex:1;padding:9px 6px;font-size:11px;font-weight:700;color:${odActive?'var(--rose)':'var(--text3)'};background:none;border:none;border-bottom:2px solid ${odActive?'var(--rose)':'transparent'};cursor:pointer;font-family:var(--font);transition:all .15s;display:flex;align-items:center;justify-content:center;gap:5px">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"/></svg>
        Overdue
        ${overdueItems.length ? `<span style="background:var(--rose);color:#fff;border-radius:99px;padding:1px 6px;font-size:9px;font-weight:800">${overdueItems.length}</span>` : ''}
      </button>
    </div>`;

    // Grayed overlay when paused/stopped — content visible but not actionable
    const schedOverlay = (isPaused || isStopped || isCompleted) // CHANGED
      ? `<div style="position:absolute;inset:0;background:rgba(var(--bg-rgb,248,250,252),.55);backdrop-filter:blur(1px);z-index:2;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;padding-top:40px;pointer-events:none">
           <div style="background:var(--card);border:1px solid var(--border);border-radius:12px;padding:10px 16px;display:inline-flex;align-items:center;gap:8px;font-size:12px;font-weight:700;color:var(--text3);box-shadow:0 2px 8px rgba(0,0,0,.08)">
             ${isCompleted
               ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--emerald)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg> <span style="color:var(--emerald)">All payments completed — schedule is read-only</span>'
               : isStopped
               ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5.25 7.5A2.25 2.25 0 0 1 7.5 5.25h9a2.25 2.25 0 0 1 2.25 2.25v9a2.25 2.25 0 0 1-2.25 2.25h-9a2.25 2.25 0 0 1-2.25-2.25v-9Z"/></svg> Record stopped — schedule is read-only'
               : '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15.75 5.25v13.5m-7.5-13.5v13.5"/></svg> Record paused — schedule is read-only'}
           </div>
         </div>`
      : '';

    panel.innerHTML = `
      <div style="position:relative">
        ${subTabs}
        <div class="rc-sched-card-list" style="${(isPaused||isStopped||isCompleted)?'opacity:.45;pointer-events:none;user-select:none':''}"> 
          ${buildRows(activeList, curPage)}
        </div>
        ${appliedItems.length ? `<div style="font-size:10px;color:var(--text3);text-align:center;padding:12px 14px;font-weight:600">${appliedItems.length} applied occurrence${appliedItems.length>1?'s':''} not shown — see History tab</div>` : ''}
        ${schedOverlay}
      </div>
      <div style="height:100px"></div>`;

  } else if(_rcDetailTab === 'info'){
    const pauseLabel = isPaused ? 'Resume' : 'Pause';
    const pauseColor = isPaused ? 'var(--emerald)' : 'var(--amber)';
    panel.innerHTML = `
      <div style="background:var(--card);border-radius:14px;margin:14px 14px 0;border:1px solid var(--border);overflow:hidden">
        <div class="rc-info-row"><span class="rc-info-label">Name</span><span class="rc-info-value">${esc(r.name)}</span></div>
        <div class="rc-info-row"><span class="rc-info-label">Category</span><span class="rc-info-value" style="display:inline-flex;align-items:center;gap:5px">${(()=>{ const raw=typeof getHeroIcon==='function'?getHeroIcon(r.category,r.type):''; const ico=raw.replace('<svg ','<svg width="13" height="13" '); return ico+'<span>'+esc(r.category.replace(/^\S+\s/,''))+'</span>'; })()}</span></div>
        <div class="rc-info-row"><span class="rc-info-label">Type</span><span class="rc-info-value">${isExpense?'Expense':'Income'}</span></div>
        <div class="rc-info-row"><span class="rc-info-label">Amount</span><span class="rc-info-value" style="font-family:var(--mono);color:${amtColor}">${amtSign}${fmt(r.amount)}</span></div>
        <div class="rc-info-row"><span class="rc-info-label">Frequency</span><span class="rc-info-value" style="display:inline-flex;align-items:center;gap:5px"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"/></svg> ${freqLabel}</span></div>
        <div class="rc-info-row"><span class="rc-info-label">Account</span><span class="rc-info-value">${acc ? acc.name : '—'}</span></div>
        <div class="rc-info-row"><span class="rc-info-label">Start Date</span><span class="rc-info-value">${r.startDate ? fmtDate(r.startDate) : '—'}</span></div>
        <div class="rc-info-row"><span class="rc-info-label">End Date</span><span class="rc-info-value">${r.endDate ? fmtDate(r.endDate) : 'No end date'}</span></div>
        <div class="rc-info-row"><span class="rc-info-label">Status</span><span class="rc-info-value" style="display:inline-flex;align-items:center;gap:5px">${isCompleted?'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="var(--emerald)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg> <span style=\"color:var(--emerald)\">Completed</span>':isPaused?'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15.75 5.25v13.5m-7.5-13.5v13.5"/></svg> Paused':isStopped?'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5.25 7.5A2.25 2.25 0 0 1 7.5 5.25h9a2.25 2.25 0 0 1 2.25 2.25v9a2.25 2.25 0 0 1-2.25 2.25h-9a2.25 2.25 0 0 1-2.25-2.25v-9Z"/></svg> Stopped':'<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg> Active'}</span></div>
        ${r.desc ? `<div class="rc-info-row"><span class="rc-info-label">Notes</span><span class="rc-info-value" style="max-width:60%;text-align:right">${esc(r.desc)}</span></div>` : ''}
      </div>
      <div style="display:flex;gap:8px;padding:14px 14px 0">
        ${isCompleted
          ? `<div style="flex:1;padding:12px 14px;border-radius:12px;background:var(--emerald-bg);border:1px solid rgba(16,185,129,.2);display:flex;align-items:center;justify-content:center;gap:8px;font-size:13px;font-weight:700;color:var(--emerald)">
               <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>
               All payments completed${r.completedAt ? ' · ' + fmtDate(r.completedAt) : ''}
             </div>`
          : isStopped
          ? `<!-- Stopped: Resume only -->
             <button onclick="toggleRecurPause('${r.id}');renderRcDetail();" style="flex:1;padding:11px;border-radius:12px;border:none;background:#22c55e;color:#fff;font-family:var(--font);font-size:13px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px">
               <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347c-.75.412-1.667-.13-1.667-.986V5.653Z"/></svg> Resume
             </button>`
          : isPaused
          ? `<!-- Paused: Resume + Stop -->
             <button onclick="toggleRecurPause('${r.id}');renderRcDetail();" style="flex:1;padding:11px;border-radius:12px;border:none;background:#22c55e;color:#fff;font-family:var(--font);font-size:13px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px">
               <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347c-.75.412-1.667-.13-1.667-.986V5.653Z"/></svg> Resume
             </button>
             <button onclick="openStopRule('${r.id}')" style="flex:1;padding:11px;border-radius:12px;border:none;background:var(--rose);color:#fff;font-family:var(--font);font-size:13px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px">
               <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5.25 7.5A2.25 2.25 0 0 1 7.5 5.25h9a2.25 2.25 0 0 1 2.25 2.25v9a2.25 2.25 0 0 1-2.25 2.25h-9a2.25 2.25 0 0 1-2.25-2.25v-9Z"/></svg> Stop
             </button>`
          : `<!-- Active: Pause + Stop -->
             <button onclick="openPauseConfirm('${r.id}')" style="flex:1;padding:11px;border-radius:12px;border:none;background:var(--amber);color:#fff;font-family:var(--font);font-size:13px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px">
               <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15.75 5.25v13.5m-7.5-13.5v13.5"/></svg> Pause
             </button>
             <button onclick="openStopRule('${r.id}')" style="flex:1;padding:11px;border-radius:12px;border:none;background:var(--rose);color:#fff;font-family:var(--font);font-size:13px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px">
               <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5.25 7.5A2.25 2.25 0 0 1 7.5 5.25h9a2.25 2.25 0 0 1 2.25 2.25v9a2.25 2.25 0 0 1-2.25 2.25h-9a2.25 2.25 0 0 1-2.25-2.25v-9Z"/></svg> Stop
             </button>`
        }
      </div>
      <div style="height:60px"></div>`;

  } else if(_rcDetailTab === 'log') { // activity log tab
    const allLogs = (db.logs||[]).filter(l => l.refId === r.id || l.refId === r.id)
      .sort((a,b) => b.timestamp - a.timestamp)
      .slice(0, 100);

    // Also include payment transactions as log entries for completeness
    const txLogs = db.transactions.filter(t => t.recurringId === r.id)
      .map(t => ({
        id: t.id, type: 'payment', detail: `${fmt(t.amount)} paid · ${fmtDate(t.date)}`,
        timestamp: t.createdAt || new Date(t.date).getTime(), refId: r.id
      }));

    // Merge and sort
    const merged = [...allLogs, ...txLogs].sort((a,b) => b.timestamp - a.timestamp);

    if(!merged.length){
      panel.innerHTML = `<div class="empty"><div class="empty-icon"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 0 1 0 3.75H5.625a1.875 1.875 0 0 1 0-3.75Z"/></svg></div><p>No activity yet.</p></div>`;
      return;
    }

    // Semantic icon per action — detect from detail text prefix
    const logIcon = (type, detail='') => {
      const d = (detail||'').toLowerCase();
      if(type==='payment')  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--emerald)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.75 6 6 9-13.5"/></svg>`;
      if(d.startsWith('resumed'))  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--emerald)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347c-.75.412-1.667-.13-1.667-.986V5.653Z"/></svg>`;
      if(d.startsWith('paused'))   return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--amber)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15.75 5.25v13.5m-7.5-13.5v13.5"/></svg>`;
      if(d.startsWith('stopped'))  return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--rose)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5.25 7.5A2.25 2.25 0 0 1 7.5 5.25h9a2.25 2.25 0 0 1 2.25 2.25v9a2.25 2.25 0 0 1-2.25 2.25h-9a2.25 2.25 0 0 1-2.25-2.25v-9Z"/></svg>`;
      if(type==='updated' || type==='created') return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--blue)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Z"/></svg>`;
      return `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text3)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/></svg>`;
    };
    const logBg = (type, detail='') => {
      const d = (detail||'').toLowerCase();
      if(type==='payment')         return 'background:linear-gradient(135deg,rgba(0,200,151,.1),rgba(0,255,170,.06));border:1px solid rgba(0,200,151,.15)';
      if(d.startsWith('resumed'))  return 'background:linear-gradient(135deg,rgba(34,197,94,.1),rgba(34,197,94,.06));border:1px solid rgba(34,197,94,.2)';
      if(d.startsWith('paused'))   return 'background:linear-gradient(135deg,rgba(245,158,11,.1),rgba(245,158,11,.06));border:1px solid rgba(245,158,11,.2)';
      if(d.startsWith('stopped'))  return 'background:linear-gradient(135deg,rgba(225,29,72,.1),rgba(225,29,72,.06));border:1px solid rgba(225,29,72,.2)';
      if(type==='updated'||type==='created') return 'background:linear-gradient(135deg,rgba(59,130,246,.1),rgba(99,102,241,.06));border:1px solid rgba(59,130,246,.15)';
      return 'background:var(--bg3);border:1px solid var(--border)';
    };

    const rows = merged.map(l => {
      const ts = l.timestamp ? new Date(l.timestamp) : new Date();
      const timeStr = ts.toLocaleDateString('en-PH',{month:'short',day:'numeric',year:'numeric'}) + ' ' + ts.toLocaleTimeString('en-PH',{hour:'2-digit',minute:'2-digit'});
      return `<div class="rc-sched-card" style="cursor:default">
        <div style="width:40px;height:40px;border-radius:12px;${logBg(l.type, l.detail)};display:flex;align-items:center;justify-content:center;flex-shrink:0">
          ${logIcon(l.type, l.detail)}
        </div>
        <div class="rc-sched-card-body">
          <div class="rc-sched-card-date" style="font-size:13px">${esc(l.detail||'')}</div>
          <div class="rc-sched-note">${timeStr}</div>
        </div>
      </div>`;
    }).join('');

    panel.innerHTML = `<div class="rc-sched-card-list" style="padding-top:14px">${rows}</div><div style="height:100px"></div>`;

  } else { // history tab
    const allApplied = db.transactions.filter(t => t.recurringId === r.id)
      .sort((a,b) => b.date.localeCompare(a.date));
    if(!allApplied.length){
      panel.innerHTML = `<div class="empty"><div class="empty-icon">📋</div><p>No payments recorded yet.</p></div>`;
      return;
    }
    const HIST_PAGE_SIZE = 10;
    if(window._rcHistPage == null) window._rcHistPage = 0;
    const histTotal = allApplied.length;
    const histPages = Math.ceil(histTotal / HIST_PAGE_SIZE);
    const histStart = window._rcHistPage * HIST_PAGE_SIZE;
    const histSlice = allApplied.slice(histStart, histStart + HIST_PAGE_SIZE);
    const rows = histSlice.map(tx => {
      const txAcc = db.accounts.find(a => a.id === tx.accountId);
      return `<div class="rc-sched-card rc-sched-applied">
        <div style="width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,rgba(0,200,151,.1),rgba(0,255,170,.06));border:1px solid rgba(0,200,151,.15);display:flex;align-items:center;justify-content:center;flex-shrink:0">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--emerald)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.75 6 6 9-13.5"/></svg>
        </div>
        <div class="rc-sched-card-body">
          <div class="rc-sched-card-date">${fmtDate(tx.date)}</div>
          <div class="rc-sched-note">${txAcc ? txAcc.name : ''}${tx.desc ? ' · '+tx.desc : ''}</div>
        </div>
        <div class="rc-sched-card-right">
          <div class="rc-sched-card-amt" style="color:${amtColor}">${amtSign}${fmt(tx.amount)}</div>
        </div>
      </div>`;
    }).join('');
    const histPagination = histPages > 1 ? `
      <div style="display:flex;align-items:center;justify-content:space-between;padding:10px 14px;background:var(--bg3);border-top:1px solid var(--border);border-radius:0 0 14px 14px;margin:0 10px">
        <button onclick="window._rcHistPage=Math.max(0,${window._rcHistPage}-1);renderRcDetailPanel()" ${window._rcHistPage===0?'disabled':''} style="width:30px;height:30px;border-radius:8px;border:1px solid var(--border);background:var(--bg3);color:${window._rcHistPage===0?'var(--text3)':'var(--text)'};cursor:${window._rcHistPage===0?'default':'pointer'};display:flex;align-items:center;justify-content:center">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 19-7-7 7-7"/></svg>
        </button>
        <span style="font-size:11px;color:var(--text3);font-weight:600">${histStart+1}–${Math.min(histStart+HIST_PAGE_SIZE,histTotal)} of ${histTotal}</span>
        <button onclick="window._rcHistPage=Math.min(${histPages-1},${window._rcHistPage}+1);renderRcDetailPanel()" ${window._rcHistPage>=histPages-1?'disabled':''} style="width:30px;height:30px;border-radius:8px;border:1px solid var(--border);background:var(--bg3);color:${window._rcHistPage>=histPages-1?'var(--text3)':'var(--text)'};cursor:${window._rcHistPage>=histPages-1?'default':'pointer'};display:flex;align-items:center;justify-content:center">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>
        </button>
      </div>` : '';
    panel.innerHTML = `
      <div class="rc-sched-card-list" style="padding-top:14px">
        ${rows}
      </div>
      ${histPagination}
      <div style="height:100px"></div>`;
  }
}


function openPayPayable(id){
  const py=db.payables.find(p=>p.id===id);if(!py)return;
  payingPayableId=id;
  const tc=_pyTypeColor(py.type);
  const pct=py.totalAmount>0?Math.min(100,((py.paidAmount||0)/py.totalAmount)*100):0;
  const barColor=pct>=80?'var(--emerald)':pct>=40?'var(--amber)':tc;
  const nextSched=generatePayableSchedule(py).find(s=>s.status==='overdue'||s.status==='current'||s.status==='upcoming');
  const typeLbl=(PAYABLE_TYPES[py.type]||'').split(' ').slice(1).join(' ');
  const isOverdue=nextSched&&nextSched.status==='overdue';
  const duePill=nextSched
    ?'<span style="display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:6px;font-size:9px;font-weight:800;background:'+(isOverdue?'var(--rose-bg)':'var(--amber-bg)')+';color:'+(isOverdue?'var(--rose)':'var(--amber)')+';border:1px solid '+(isOverdue?'rgba(225,29,72,.25)':'rgba(245,158,11,.25)')+'">'
      +'<svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5"/></svg>'
      +(isOverdue?'Overdue':'Next due: '+fmtDate(nextSched.date))+'</span>'
    :'';

  document.getElementById('pay-payable-detail').innerHTML=
    '<div style="background:var(--card);border:1px solid var(--border);border-left:4px solid '+tc+';border-radius:14px;padding:13px 14px">'+
      // Row 1: type badge + donut ring + name + due pill
      '<div style="display:flex;align-items:center;gap:12px;margin-bottom:10px">'+
        '<div style="position:relative;width:48px;height:48px;flex-shrink:0">'+
          _pyDonutSVG(pct,tc)+
          '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:var(--mono);font-size:9px;font-weight:800;color:'+tc+'">'+pct.toFixed(0)+'%</div>'+
        '</div>'+
        '<div style="flex:1;min-width:0">'+
          '<div style="font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.6px;color:var(--text3);margin-bottom:3px">'+typeLbl+'</div>'+
          '<div style="font-size:14px;font-weight:800;letter-spacing:-.3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(py.name)+'</div>'+
        '</div>'+
        '<div style="flex-shrink:0">'+duePill+'</div>'+
      '</div>'+
      // Row 2: remaining amount hero
      '<div style="font-family:var(--font);font-size:22px;font-weight:800;letter-spacing:-1px;color:'+tc+';line-height:1;margin-bottom:2px">'+fmt(py.remaining||0)+'</div>'+
      '<div style="font-size:10px;color:var(--text3);margin-bottom:8px">of '+fmt(py.totalAmount)+' total</div>'+
      // Row 3: progress bar
      '<div style="height:5px;background:var(--bg3);border-radius:99px;overflow:hidden">'+
        '<div style="height:100%;width:'+pct.toFixed(1)+'%;background:'+barColor+';border-radius:99px;transition:width .6s cubic-bezier(.22,.61,.36,1)"></div>'+
      '</div>'+
    '</div>';

  // Animate donut ring
  if(typeof _pyRunAnimations==='function') setTimeout(_pyRunAnimations,50);
  // Reset months
  document.getElementById('pay-months').value='1';
  document.getElementById('pay-months-note').style.display='none';
  document.querySelectorAll('#modal-pay-payable .planned-btn').forEach(b=>b.classList.remove('confirm'));
  const monthsGroup=document.getElementById('pay-months-group');
  if(monthsGroup){
    const isVariable = py.singleMonthOnly && !(py.monthlyPayment > 0);
    monthsGroup.style.display = isVariable ? 'none' : '';
  }
  // Set amount via calc target (readonly field)
  const payAmtEl=document.getElementById('pay-amount');
  if(payAmtEl) payAmtEl.value=py.monthlyPayment>0?py.monthlyPayment:'';
  document.getElementById('pay-date').value=today();
  document.getElementById('pay-ref').value='';
  document.getElementById('pay-tx-fee').value='';
  document.getElementById('pay-balance-warning').style.display='none';

  // ── Account card swiper (matches tx/planned/recurPay pattern) ────────────────
  const scroller=document.getElementById('pay-acc-scroller');
  const hiddenSel=document.getElementById('pay-from-account');
  if(scroller && db.accounts.length){
    const selId=py.linkedAccount||(db.accounts[0]?.id||'');
    if(hiddenSel){ hiddenSel.innerHTML=db.accounts.map(a=>`<option value="${a.id}"${a.id===selId?' selected':''}>${esc(a.name)}</option>`).join(''); hiddenSel.value=selId; }
    scroller.innerHTML=db.accounts.map(a=>{
      const grad=getCardGradient(a.color||'#7c83fd');
      const typeLabel=a.type==='ewallet'?'E-Wallet':a.type==='bank'?'Bank':'Cash';
      return `<div class="tx-acc-mini-card${a.id===selId?' selected':''}" style="background:linear-gradient(${grad})" data-acc-id="${a.id}" onclick="_payPayableSelectAcc('${a.id}',this)">
        <div class="tx-acc-mini-card-check"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.75 6 6 9-13.5"/></svg></div>
        <div style="display:flex;align-items:center;justify-content:space-between;gap:4px"><span style="opacity:.75">${accIconSvg(a.type,'rgba(255,255,255,.8)',16)}</span><span class="tx-acc-mini-type">${typeLabel}</span></div>
        <div><div class="tx-acc-mini-name">${esc(a.name)}</div><div class="tx-acc-mini-bal">${fmt(a.balance)}</div></div>
        <div class="tx-acc-mini-bar"></div>
      </div>`;
    }).join('');
  }

  _pyUpdateRemainingPreview();
  openModal('modal-pay-payable');
}

function setPayMonths(months, btn){
  const py=db.payables.find(p=>p.id===payingPayableId);if(!py)return;
  document.getElementById('pay-months').value=months;
  // Highlight selected button
  document.querySelectorAll('#modal-pay-payable .planned-btn').forEach(b=>b.classList.remove('confirm'));
  if(btn)btn.classList.add('confirm');
  // Update amount
  const baseAmt=py.monthlyPayment||0;
  if(baseAmt>0)document.getElementById('pay-amount').value=(baseAmt*months).toFixed(2);
  // Show note about advance payment
  const noteEl=document.getElementById('pay-months-note');
  if(months>1&&py.dueDay){
    const now=new Date();
    let nextDue=new Date(now.getFullYear(),now.getMonth(),py.dueDay);
    if(nextDue<now)nextDue=new Date(now.getFullYear(),now.getMonth()+1,py.dueDay);
    const waiveDates=[];
    for(let i=0;i<months;i++){
      const d=new Date(nextDue.getFullYear(),nextDue.getMonth()+i,py.dueDay);
      waiveDates.push(d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}));
    }
    const afterDate=new Date(nextDue.getFullYear(),nextDue.getMonth()+months,py.dueDay);
    noteEl.style.display='block';
    const waiveChips=waiveDates.map(d=>'<span style="display:inline-block;padding:2px 7px;border-radius:5px;background:var(--bg2);border:1px solid var(--border);font-size:10px;font-weight:600;margin:2px 2px 0 0">'+d+'</span>').join('');
    const nextStr=afterDate.toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'});
    noteEl.innerHTML=
      '<div style="display:flex;align-items:flex-start;gap:8px">'+
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--blue)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;margin-top:1px"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5"/></svg>'+
        '<div style="flex:1">'+
          '<div style="font-size:11px;font-weight:700;color:var(--blue);margin-bottom:5px">Paying '+months+' month'+(months>1?'s':'')+' in advance</div>'+
          '<div style="font-size:10px;color:var(--text3);margin-bottom:4px;font-weight:600;text-transform:uppercase;letter-spacing:.4px">Waived payments</div>'+
          '<div style="margin-bottom:8px">'+waiveChips+'</div>'+
          '<div style="display:flex;align-items:center;gap:6px;padding:6px 10px;border-radius:8px;background:var(--emerald-bg);border:1px solid rgba(16,185,129,.2)">'+
            '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="var(--emerald)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.75 6 6 9-13.5"/></svg>'+
            '<span style="font-size:11px;font-weight:700;color:var(--emerald)">Next due: '+nextStr+'</span>'+
          '</div>'+
        '</div>'+
      '</div>';
  } else {
    noteEl.style.display='none';
  }
  checkPayableWarning();
}
function _payPayableSelectAcc(id, card){
  if(navigator.vibrate) navigator.vibrate(6);
  const sel=document.getElementById('pay-from-account');
  if(sel) sel.value=id;
  document.querySelectorAll('#pay-acc-scroller .tx-acc-mini-card').forEach(c=>c.classList.toggle('selected',c.dataset.accId===id));
  checkPayableWarning();
}

function _pyUpdateRemainingPreview(){
  const py=db.payables.find(p=>p.id===payingPayableId); if(!py) return;
  const amount=parseFloat(document.getElementById('pay-amount')?.value)||0;
  const preview=document.getElementById('pay-remaining-preview');
  const valEl=document.getElementById('pay-remaining-val');
  if(!preview||!valEl) return;
  if(amount>0){
    const after=Math.max(0,(py.remaining||0)-amount);
    preview.style.display='flex';
    valEl.textContent=fmt(after);
    valEl.style.color=after===0?'var(--emerald)':'var(--rose)';
  } else {
    preview.style.display='none';
  }
}

function checkPayableWarning(){
  const py=db.payables.find(p=>p.id===payingPayableId);if(!py)return;
  const amount=parseFloat(document.getElementById('pay-amount').value)||0;
  const txFee=parseFloat(document.getElementById('pay-tx-fee').value)||0;
  const totalOut=amount+txFee;
  const wEl=document.getElementById('pay-balance-warning');
  _pyUpdateRemainingPreview();
  const roundedAmount=Math.round(amount*100)/100;
  const roundedRemaining=Math.round((py.remaining||0)*100)/100;
  if(!py.allowOverpay&&roundedAmount>roundedRemaining){
    wEl.style.display='block';wEl.textContent=`⚠️ Payment of ${fmt(amount)} exceeds remaining balance of ${fmt(py.remaining)}. Overpayment is not allowed for this payable.`;
    return;
  }
  const accId=document.getElementById('pay-from-account').value;
  const acc=db.accounts.find(a=>a.id===accId);
  if(acc&&totalOut>acc.balance){
    wEl.style.display='block';
    wEl.textContent=txFee>0
      ?`⚠️ Insufficient balance! ${esc(acc.name)} has ${fmt(acc.balance)} but total (payment ${fmt(amount)} + fee ${fmt(txFee)}) is ${fmt(totalOut)}.`
      :`⚠️ Insufficient account balance! ${esc(acc.name)} has ${fmt(acc.balance)}.`;
    const hero=document.getElementById('pay-amount-hero');
    if(hero){hero.classList.remove('shake-error');void hero.offsetWidth;hero.classList.add('shake-error');}
  } else wEl.style.display='none';
}
function executePayPayable(){
  const py=db.payables.find(p=>p.id===payingPayableId);if(!py)return;
  const amount=parseFloat(document.getElementById('pay-amount').value)||0;
  const accId=document.getElementById('pay-from-account').value;
  const payDate=document.getElementById('pay-date').value||today();
  const ref=document.getElementById('pay-ref').value.trim();
  const txFee=parseFloat(document.getElementById('pay-tx-fee').value)||0;
  let months=parseInt(document.getElementById('pay-months').value)||1;
  const _baseMonthly = py.monthlyPayment || 0;
  if (_baseMonthly > 0 && Math.abs(amount - _baseMonthly * months) > 0.01) {
    months = Math.max(1, Math.floor(amount / _baseMonthly));
  }
  if(amount<=0){showToast('Please enter a valid amount','error');return;}
  // Validations
  if(!py.allowOverpay&&Math.round(amount*100)/100>Math.round((py.remaining||0)*100)/100){showToast(`❌ Cannot overpay! Remaining: ${fmt(py.remaining)}`,'error');return;}
  const acc=db.accounts.find(a=>a.id===accId);
  const totalOut=amount+txFee;
  if(acc&&totalOut>acc.balance){
    showToast(txFee>0?`❌ Insufficient balance! Need ${fmt(totalOut)} (payment + fee) but ${esc(acc.name)} has ${fmt(acc.balance)}`:`❌ Insufficient balance in ${esc(acc.name)}`,'error');return;
  }
  // Check savings reserve
  if(acc){
    const reserve=acc.savingsReserve||0;
    if(reserve>0&&(acc.balance-totalOut)<reserve){
      showToast(`⚠️ Warning: This will dip below your savings reserve of ${fmt(reserve)} in ${esc(acc.name)}`,'warn');
    }
    // Check goal protection
    const goalProtection=getGoalProtectedAmount(accId);
    if(goalProtection>0&&(acc.balance-totalOut)<goalProtection){
      const linkedGoals=db.goals.filter(g=>g.linkedAccountId===accId&&g.status!=='achieved');
      showToast(`⚠️ Warning: Payment touches protected goal funds (${fmt(goalProtection)}) in ${esc(acc.name)}`,'warn');
    }
  }
  // Deduct from account
  if(acc)acc.balance-=amount;
  // Update payable
  py.paidAmount=(py.paidAmount||0)+amount;
  py.remaining=Math.max(0,py.totalAmount-py.paidAmount);
  // Round to 2 decimal places to eliminate floating-point dust (e.g. 0.000001 remnants)
  py.paidAmount=Math.round(py.paidAmount*100)/100;
  py.remaining=Math.round(py.remaining*100)/100;
  const justFullyPaid=py.remaining<=0&&py.status!=='paid';
  if(py.remaining<=0){py.remaining=0;py.status='paid';}
  if(!py.payments)py.payments=[];
  py.payments.push({id:uid(),amount,accountId:accId,date:payDate,ref,months,createdAt:Date.now()});
  // Build multi-month coverage label for transaction description
  let txDesc=`Payment: ${esc(py.name)}`;
  if(months>1&&py.dueDay){
    const now2=new Date();
    let firstDue=new Date(now2.getFullYear(),now2.getMonth(),py.dueDay);
    if(firstDue<now2)firstDue=new Date(now2.getFullYear(),now2.getMonth()+1,py.dueDay);
    const lastDue=new Date(firstDue.getFullYear(),firstDue.getMonth()+months-1,py.dueDay);
    const fmtD=d=>d.toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'});
    txDesc+=` — Paid for ${fmtD(firstDue)} to ${fmtD(lastDue)}`;
  } else if(months>1){
    txDesc+=` (${months} months)`;
  }
  // Create transaction record
  const tx={id:uid(),type:'expense',amount,category:'💰 Bills',accountId:accId,date:payDate,ref,desc:txDesc,receipt:null,createdAt:Date.now(),payableId:py.id};
  db.transactions.unshift(tx);
  // Record fee as a separate transaction if provided
  if(txFee>0){
    if(acc)acc.balance-=txFee;
    const feeTx={id:uid(),type:'expense',amount:txFee,category:'💳 Fees',accountId:accId,date:payDate,ref,desc:`Transaction Fee: ${esc(py.name)}`,receipt:null,createdAt:Date.now(),payableId:py.id};
    db.transactions.unshift(feeTx);
    addLog('created',`Transaction fee: ${esc(py.name)} ${fmt(txFee)}`,feeTx.id,'transaction');
  }
  addLog('created',`Debt payment: ${esc(py.name)} ${fmt(amount)}${months>1?' ('+months+' months)':''}`,py.id,'payable');

  // ── Handle advance multi-month payment: waive scheduled dates ─
  // For singleMonthOnly payables: only mark the CURRENT due month as paid, no auto-scheduling
  if(py.dueDay&&(py.status!=='paid'||justFullyPaid)){
    const now=new Date();
    let nextDue=new Date(now.getFullYear(),now.getMonth(),py.dueDay);
    if(nextDue<now)nextDue=new Date(now.getFullYear(),now.getMonth()+1,py.dueDay);

    // Mark the upcoming 'months' planned entries as waived/completed
    for(let i=0;i<months;i++){
      const waiveDate=new Date(nextDue.getFullYear(),nextDue.getMonth()+i,py.dueDay);
      const waiveDateStr=waiveDate.getFullYear()+'-'+String(waiveDate.getMonth()+1).padStart(2,'0')+'-'+String(waiveDate.getDate()).padStart(2,'0');
      const existingPl=db.planned.find(p=>p.payableId===py.id&&p.status==='pending'&&p.date===waiveDateStr);
      if(existingPl){
        existingPl.status='completed';existingPl.completedAt=Date.now();
        existingPl.completedNote=`Auto-waived: paid ${months} month${months>1?'s':''} in advance on ${payDate}`;
      } else {
        const monthStr=waiveDateStr.substring(0,7);
        const pl=db.planned.find(p=>p.payableId===py.id&&p.status==='pending'&&p.date.startsWith(monthStr));
        if(pl){pl.status='completed';pl.completedAt=Date.now();pl.completedNote=`Auto-waived: advance payment`;}
      }
    }

    // singleMonthOnly: do NOT auto-schedule the next due date — amount may change
    if(!py.singleMonthOnly){
      // Schedule next due date after advance payment window
      const nextDueFuture=new Date(nextDue.getFullYear(),nextDue.getMonth()+months,py.dueDay);
      const nextDueFutureStr=nextDueFuture.getFullYear()+'-'+String(nextDueFuture.getMonth()+1).padStart(2,'0')+'-'+String(nextDueFuture.getDate()).padStart(2,'0');
      const exists=db.planned.some(p=>p.payableId===py.id&&p.date===nextDueFutureStr&&p.status==='pending');
      if(!exists&&py.status!=='paid'){
        db.planned.push({id:uid(),type:'expense',amount:py.monthlyPayment||amount,category:'💰 Bills',accountId:accId,date:nextDueFutureStr,ref:'',desc:`Scheduled: ${esc(py.name)}`,status:'pending',originalDate:nextDueFutureStr,createdAt:Date.now(),payableId:py.id});
      }
    }
  }

  // ── Safety sweep: if payable just fully paid, clear ALL pending planned items linked to it ──
  if(justFullyPaid){
    db.planned.filter(p=>p.payableId===py.id&&p.status==='pending').forEach(p=>{
      p.status='completed';p.completedAt=Date.now();p.completedNote='Auto-cleared: payable fully paid off';
    });
  }
  saveDB();closeModal('modal-pay-payable');
  payingPayableId=null;
  renderPayables();renderHome();updatePayablesBadge();
  renderGoalsScreen();

  // Refresh the debt detail screen in-place without resetting to the Schedule tab.
  // Find which tab is currently active and re-render only that one.
  if(window._pyDetailId && document.getElementById('screen-payable-detail')?.classList.contains('active')){
    const activeTabBtn = document.querySelector('.py-detail-tab.active');
    const activeTab = activeTabBtn ? (activeTabBtn.dataset.tab || 'schedule') : 'schedule';
    // Re-render the hero (progress bar, stats) without full screen reload
    openPayableDetail(window._pyDetailId);
    // Then switch to whichever tab the user was on
    if(activeTab !== 'schedule'){
      const targetBtn = document.querySelector(`.py-detail-tab[data-tab="${activeTab}"]`);
      switchPyTab(activeTab, targetBtn);
    }
  }

  if(justFullyPaid){
    // ── Issue 1 fix: show celebration overlay instead of a plain toast ──
    _showPayoffCelebration(py);
  } else {
    let successMsg;
    if(months>1){
      successMsg=`💳 ${months} months paid! Next due advanced.`;
    } else {
      const pct=py.totalAmount>0?Math.min(100,Math.round(((py.paidAmount||0)/py.totalAmount)*100)):0;
      successMsg=`✅ Payment recorded — ${pct}% paid off`;
    }
    showToast(successMsg,'success');
  }
}

const _PAYOFF_MOTIVATIONS = [
  "Every peso you paid back was discipline in action. That's real financial strength.",
  "One less debt. That's not just a number — that's freedom you earned.",
  "Debt cleared means more money stays in your pocket every single month from here.",
  "You just proved to yourself you can commit and follow through. That matters.",
  "The hardest part is starting. You started, you finished. Well done.",
  "Most people don't make it this far. You did. Now keep that momentum going.",
  "Financial freedom isn't a single leap — it's paying off one debt at a time, exactly like this.",
];

function _showPayoffCelebration(py){
  const modal = document.getElementById('modal-payoff-celebrate');
  if(!modal) return;

  // Headline varies by debt type
  const headlines = {
    loan: 'Loan cleared!', credit: 'Balance zeroed!',
    spl: 'Instalments done!', other: 'Debt cleared!'
  };

  // ── SVG icons (Heroicons outline, 40px) — consistent with app icon system ──
  const typeIcons = {
    loan:
      '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0 0 12 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75Z"/></svg>',
    credit:
      '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z"/></svg>',
    spl:
      '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M10.5 1.5H8.25A2.25 2.25 0 0 0 6 3.75v16.5a2.25 2.25 0 0 0 2.25 2.25h7.5A2.25 2.25 0 0 0 18 20.25V3.75a2.25 2.25 0 0 0-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3"/></svg>',
    other:
      '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>',
  };

  const typeColor = _pyTypeColor ? _pyTypeColor(py.type) : 'var(--emerald)';

  // Icon container uses innerHTML to render SVG
  const emojiEl = document.getElementById('payoff-emoji');
  if(emojiEl){
    emojiEl.innerHTML = '<span style="color:' + typeColor + ';display:inline-flex">' + (typeIcons[py.type] || typeIcons.other) + '</span>';
  }

  document.getElementById('payoff-headline').textContent = headlines[py.type] || 'Debt cleared!';
  document.getElementById('payoff-sub').textContent      = `${esc(py.name)} is now fully paid off.`;
  document.getElementById('payoff-motivation').textContent =
    _PAYOFF_MOTIVATIONS[Math.floor(Math.random() * _PAYOFF_MOTIVATIONS.length)];

  // Debt summary card — redesigned with type badge + progress bar
  const typeLabel = (PAYABLE_TYPES[py.type]||'Debt').split(' ').slice(1).join(' ');
  document.getElementById('payoff-debt-card').innerHTML =
    '<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px">' +
      '<span style="font-size:10px;font-weight:800;color:'+typeColor+';text-transform:uppercase;letter-spacing:.6px;background:'+typeColor.replace('var(--','rgba(').replace(')',',0)')+';padding:3px 9px;border-radius:99px;border:1px solid '+typeColor+'33">' +
        typeLabel +
      '</span>' +
    '</div>' +
    '<div style="font-size:16px;font-weight:800;color:var(--text);margin-bottom:6px">' + esc(py.name) + '</div>' +
    '<div style="font-family:var(--mono);font-size:24px;font-weight:900;color:var(--emerald);letter-spacing:-1px;margin-bottom:10px">' +
      fmt(py.totalAmount) +
      '<span style="font-size:12px;font-weight:600;color:var(--text3);font-family:var(--font);margin-left:8px">fully paid</span>' +
    '</div>' +
    '<div style="height:6px;background:var(--bg3);border-radius:99px;overflow:hidden">' +
      '<div style="height:100%;width:100%;background:var(--emerald);border-radius:99px;transition:width .8s"></div>' +
    '</div>';

  modal.style.display = 'flex';
  // Kick off confetti burst
  _burstConfetti();
}

function closePayoffCelebration(){
  const modal = document.getElementById('modal-payoff-celebrate');
  if(modal) modal.style.display = 'none';
}

function _burstConfetti(){
  const wrap = document.getElementById('payoff-confetti-wrap');
  if(!wrap) return;
  // Remove old particles
  wrap.querySelectorAll('.payoff-particle').forEach(p => p.remove());
  const colors = ['#10B981','#3B82F6','#F59E0B','#EC4899','#8B5CF6','#34D399'];
  for(let i = 0; i < 28; i++){
    const p = document.createElement('div');
    p.className = 'payoff-particle';
    const color = colors[i % colors.length];
    const size  = 5 + Math.random() * 6;
    const left  = 10 + Math.random() * 80;
    const delay = Math.random() * 0.5;
    const dur   = 0.9 + Math.random() * 0.7;
    const rot   = Math.random() * 360;
    p.style.cssText = `position:absolute;width:${size}px;height:${size}px;background:${color};`+
      `border-radius:${Math.random()>.5?'50%':'2px'};left:${left}%;bottom:0;opacity:0;`+
      `animation:payoffParticle ${dur}s ${delay}s ease-out forwards;transform:rotate(${rot}deg)`;
    wrap.appendChild(p);
  }
}
// ─── STOP RULE (self-contained here since recurring.js may not have it) ───────
let _stoppingRecurId = null;
let _stopReasonValue = null;
let _stopLastPayment = null;

function openStopRule(id) {
  const r = db.recurring.find(x => x.id === id); if (!r) return;
  _stoppingRecurId = id;
  _stopReasonValue = null;
  _stopLastPayment = null;

  const isExpense = r.type === 'expense';
  const amtColor  = isExpense ? 'var(--rose)' : 'var(--emerald)';
  const amtSign   = isExpense ? '−' : '+';
  const acc       = db.accounts.find(a => a.id === r.accountId);
  const freqLabel = RECUR_FREQ_LABELS[r.frequency] || r.frequency;

  const card = document.getElementById('stop-rule-card');
  if (card) {
    card.innerHTML = `
      <div style="font-size:14px;font-weight:800;letter-spacing:-.2px;margin-bottom:4px">${esc(r.name)}</div>
      <div style="font-family:var(--font);font-size:22px;font-weight:800;color:${amtColor};letter-spacing:-.5px;margin-bottom:4px">${amtSign}${fmt(r.amount)}</div>
      <div style="font-size:11px;color:var(--text3)">${freqLabel}${acc ? ' · ' + esc(acc.name) : ''}</div>`;
  }

  const schedule = generateRecurringSchedule(r);
  const appliedCount = schedule.filter(s => s.status === 'applied').length;
  const missedCount  = schedule.filter(s => s.status === 'missed').length;
  const totalPaid    = db.transactions.filter(t => t.recurringId === r.id)
                         .reduce((s, t) => s + (t.amount || 0), 0);

  const summary = document.getElementById('stop-rule-summary');
  if (summary) {
    summary.innerHTML = `
      <div style="background:var(--bg3);border:1px solid var(--border);border-radius:10px;padding:10px;text-align:center">
        <div style="font-family:var(--font);font-size:14px;font-weight:800">${appliedCount}</div>
        <div style="font-size:9px;color:var(--text3);font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin-top:2px">Applied</div>
      </div>
      <div style="background:var(--bg3);border:1px solid var(--border);border-radius:10px;padding:10px;text-align:center">
        <div style="font-family:var(--font);font-size:14px;font-weight:800;color:var(--rose)">${missedCount}</div>
        <div style="font-size:9px;color:var(--text3);font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin-top:2px">Overdue</div>
      </div>
      <div style="background:var(--bg3);border:1px solid var(--border);border-radius:10px;padding:10px;text-align:center">
        <div style="font-family:var(--font);font-size:14px;font-weight:800;color:${amtColor}">${amtSign}${fmt(totalPaid)}</div>
        <div style="font-size:9px;color:var(--text3);font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin-top:2px">Total</div>
      </div>`;
  }

  // Reset chips
  document.querySelectorAll('#stop-reason-chips .export-mode-pill').forEach(b => b.classList.remove('active'));
  const reasonVal = document.getElementById('stop-reason-value');
  if (reasonVal) reasonVal.value = '';

  // Reset last payment buttons
  ['stop-last-yes','stop-last-no'].forEach(id => {
    const btn = document.getElementById(id);
    if (btn) { btn.style.borderColor = 'var(--border)'; btn.style.color = 'var(--text2)'; btn.style.background = 'var(--bg2)'; }
  });

  const lbl = document.getElementById('stop-last-payment-label');
  if (lbl) lbl.textContent = isExpense ? 'Was the last payment already logged?' : 'Was the last income receipt already logged?';

  openModal('modal-recur-stop');
}

function _setStopReason(reason, btn) {
  _stopReasonValue = reason;
  document.querySelectorAll('#stop-reason-chips .export-mode-pill').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  const val = document.getElementById('stop-reason-value');
  if (val) val.value = reason;
}

function _setStopLastPayment(isLogged) {
  _stopLastPayment = isLogged;
  const yes = document.getElementById('stop-last-yes');
  const no  = document.getElementById('stop-last-no');
  if (yes) { yes.style.borderColor = isLogged  ? 'var(--emerald)' : 'var(--border)'; yes.style.color = isLogged  ? 'var(--emerald)' : 'var(--text2)'; yes.style.background = isLogged  ? 'var(--emerald-bg)' : 'var(--bg2)'; }
  if (no)  { no.style.borderColor  = !isLogged ? 'var(--blue)'    : 'var(--border)'; no.style.color  = !isLogged ? 'var(--blue)'    : 'var(--text2)'; no.style.background  = !isLogged ? 'var(--blue-bg)'   : 'var(--bg2)'; }
  if (isLogged === false) {
    closeModal('modal-recur-stop');
    if (_stoppingRecurId) openRecurPay(_stoppingRecurId);
  }
}

function _confirmStopRule() {
  const r = db.recurring.find(x => x.id === _stoppingRecurId); if (!r) return;
  const reasonLabels = {
    'cancelled':'Cancelled','job-ended':'Job / Income ended',
    'no-longer':'No longer needed','replaced':'Replaced by another','other':'Other'
  };
  r.status     = 'stopped';
  r.stoppedAt  = today();
  r.stopReason = reasonLabels[_stopReasonValue] || null;
  saveDB();
  addLog('updated', `Stopped recurring: ${esc(r.name)}`, r.id, 'recurring');
  closeModal('modal-recur-stop');
  _stoppingRecurId = null;
  renderGoalsScreen();
  renderRecurringScreenStandalone();
  if (typeof updateRecurringBadge === 'function') updateRecurringBadge();
  // Close detail first so recurring screen is visible, then switch to Stopped tab
  if (typeof closeRecurDetail === 'function') closeRecurDetail();
  setTimeout(() => {
    const stoppedBtn = document.querySelector('.rc-tab[data-tab="stopped"]');
    if (stoppedBtn) switchRecurTab('stopped', stoppedBtn);
  }, 50);
  showToast(`${esc(r.name)} stopped`, 'error');
}