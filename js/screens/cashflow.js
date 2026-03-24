// ============================================================
// ===== CASH FLOW PREDICTION ENGINE =========================
// ============================================================

let cfPeriod = '30d';          // '7d' | '14d' | '30d' | 'eom'
let cfChart = null;            // Chart.js instance

function setCfPeriod(p) {
  cfPeriod = p;
  // sync tab buttons if rendered
  document.querySelectorAll('.cf-period-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.period === p);
  });
  renderCashFlow();
}

// ── Cashflow report panel (inside Reports screen) ──────────────────────────
// Data is sourced 100% from calendar-forecasted entries:
//   📅 db.planned   → Pending future planned payments & income
//   🔄 db.recurring → Active recurring rules projected forward
//   💳 db.payables  → Active payables with upcoming due dates
function renderCashflowReport(){
  const el=document.getElementById('reports-cashflow-panel');if(!el)return;
  const currentBalance=db.accounts.reduce((s,a)=>s+a.balance,0);
  const endDate=cfEndDate();
  const events=cfCollectEvents(endDate);
  const timeline=cfBuildTimeline(currentBalance,events,endDate);
  const projectedBalance=timeline.length?timeline[timeline.length-1].balance:currentBalance;
  const delta=projectedBalance-currentBalance;
  const periodLabels={'7d':'Next 7 Days','14d':'Next 14 Days','30d':'Next 30 Days','eom':'End of Month'};
  const periodShort={'7d':'7D','14d':'14D','30d':'30D','eom':'EOM'};
  const balClass=projectedBalance<0?'danger':projectedBalance<2000?'warn':'good';
  const deltaSign=delta>=0?'+':'';
  const deltaClass=delta>=0?'pos':'neg';
  const todayStr=today();

  // ── Totals ─────────────────────────────────────────────────────
  const expectedIn =events.filter(e=>e.type==='income').reduce((s,e)=>s+e.amount,0);
  const expectedOut=events.filter(e=>e.type==='expense').reduce((s,e)=>s+e.amount,0);
  const netCashFlow=expectedIn-expectedOut;

  // ── Risk detection ─────────────────────────────────────────────
  const goesNegative=timeline.find(d=>d.balance<0);
  const goesLow     =timeline.find(d=>d.balance<2000&&d.balance>=0);

  // ── Events list — grouped by date ─────────────────────────────
  let eventsHtml='';
  const cfShowAll=window._cfShowAll||false;
  const LIMIT=10;
  const displayEvents=cfShowAll?events:events.slice(0,LIMIT);
  const moreCount=events.length>LIMIT?events.length-LIMIT:0;

  if(!displayEvents.length){
    eventsHtml=`<div style="padding:32px 16px;text-align:center;color:var(--text3)">
      <div style="font-size:26px;margin-bottom:8px">📭</div>
      <div style="font-size:13px;font-weight:600;color:var(--text2);margin-bottom:4px">No upcoming events</div>
      <div style="font-size:11px;line-height:1.6">Add planned payments, recurring rules,<br>or payable due dates to see your forecast.</div>
    </div>`;
  } else {
    let lastDate='';
    // Source badge SVG icons
    const srcBadgeSvg={
      recurring:`<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="#06b6d4"><path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"/></svg>`,
      payable:`<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="#f59e0b"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z"/></svg>`,
      planned:`<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="#6366f1"><path stroke-linecap="round" stroke-linejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"/></svg>`
    };
    const srcColors={recurring:'rgba(6,182,212,.12)',payable:'rgba(245,158,11,.1)',planned:'rgba(99,102,241,.1)'};
    const srcLabels={recurring:'Recurring',payable:'Debt',planned:'Planned'};
    const srcTextColors={recurring:'#06b6d4',payable:'#f59e0b',planned:'#6366f1'};
    displayEvents.forEach(e=>{
      if(e.date!==lastDate){
        lastDate=e.date;
        const dayLabel=e.date===todayStr?'Today':new Date(e.date+'T00:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
        eventsHtml+=`<div class="tx-group-date" style="position:sticky;top:0;z-index:2;background:var(--bg3)">${dayLabel}</div>`;
      }
      const icon=e.catIcon||(e.source==='recurring'?'🔄':e.source==='payable'?'💳':'📅');
      const sign=e.type==='income'?'+':'-';
      const amtColor=e.type==='income'?'var(--emerald)':'var(--rose)';
      const iconBg=e.type==='income'?'rgba(16,185,129,.12)':'rgba(244,63,94,.1)';
      const label=e.label.replace(/ \(recurring\)| \(payable due\)/,'');
      const srcBadge=srcBadgeSvg[e.source]?`<span style="display:inline-flex;align-items:center;gap:2px;padding:1px 5px;border-radius:99px;font-size:8px;font-weight:700;background:${srcColors[e.source]||'var(--bg3)'};color:${srcTextColors[e.source]||'var(--text3)'};margin-top:3px">${srcBadgeSvg[e.source]}${srcLabels[e.source]}</span>`:'';
      eventsHtml+=`<div class="tx-item">
        <div class="tx-icon ${e.type}" style="background:${iconBg}">${icon}</div>
        <div class="tx-info">
          <div class="tx-cat">${label}</div>
          <div class="tx-desc">${fmtDate(e.date)} ${srcBadge}</div>
        </div>
        <div class="tx-right">
          <div class="tx-amount ${e.type}">${sign}${fmt(e.amount)}</div>
        </div>
      </div>`;
    });
  }

  // ── Risk notice (only if something to warn about) ──────────────
  const riskHtml=goesNegative
    ?`<div class="notif-pill error" style="margin-bottom:12px;cursor:default"><div class="notif-pill-icon">⚠️</div><div class="notif-pill-text">Balance may go negative on ${fmtDate(goesNegative.date)}</div></div>`
    :goesLow
    ?`<div class="notif-pill warn" style="margin-bottom:12px;cursor:default"><div class="notif-pill-icon">⚠️</div><div class="notif-pill-text">Balance may drop below ${fmt(2000)} on ${fmtDate(goesLow.date)}</div></div>`
    :'';

  el.innerHTML=`
  <!-- HERO ─────────────────────────────────────────────── -->
  <div class="rpt-cf-hero">
    <div class="rpt-cf-inner">
      <div class="rpt-cf-label">${periodLabels[cfPeriod]}</div>
      <div class="rpt-cf-amount ${balClass}">${fmt(projectedBalance)}</div>
      <div style="display:flex;align-items:center;gap:8px;margin-bottom:16px">
        <div class="rpt-cf-badge ${deltaClass}">${deltaSign}${fmt(delta)} vs today</div>
      </div>
      <div class="rpt-cf-period-row">
        ${['7d','14d','30d','eom'].map(p=>`<button class="rpt-cf-pbtn${cfPeriod===p?' active':''}" onclick="window._cfShowAll=false;cfPeriod='${p}';renderCashflowReport()">${periodShort[p]}</button>`).join('')}
      </div>
    </div>
  </div>

  <!-- RISK NOTICE (conditional) ────────────────────────── -->
  ${riskHtml}

  <!-- CHART ────────────────────────────────────────────── -->
  <div class="rpt-card">
    <div class="rpt-card-body" style="padding-top:14px">
      <div class="rpt-chart-wrap"><canvas id="rpt-cf-chart"></canvas></div>
    </div>
  </div>

  <!-- EVENTS LIST ──────────────────────────────────────── -->
  <div class="rpt-card" style="overflow:hidden">
    <div class="rpt-card-hdr">
      <div class="rpt-card-title">Upcoming <span style="font-weight:400;color:var(--text3)">${events.length} events</span></div>
    </div>
    <div>
      ${eventsHtml}
      ${moreCount>0&&!cfShowAll
        ?`<button class="cf-show-all-btn" onclick="window._cfShowAll=true;renderCashflowReport()">Show ${moreCount} more ↓</button>`
        :cfShowAll&&events.length>LIMIT
        ?`<button class="cf-show-all-btn" onclick="window._cfShowAll=false;renderCashflowReport()">Show less ↑</button>`
        :''}
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;border-top:1px solid var(--border)">
      <div class="rpt-footer-tile"><div class="rpt-footer-val" style="color:var(--emerald)">+${fmt(expectedIn)}</div><div class="rpt-footer-lbl">Expected In</div></div>
      <div class="rpt-footer-tile"><div class="rpt-footer-val" style="color:var(--rose)">-${fmt(expectedOut)}</div><div class="rpt-footer-lbl">Expected Out</div></div>
      <div class="rpt-footer-tile"><div class="rpt-footer-val" style="color:${netCashFlow>=0?'var(--emerald)':'var(--rose)'}">${netCashFlow>=0?'+':''}${fmt(netCashFlow)}</div><div class="rpt-footer-lbl">Net Flow</div></div>
    </div>
  </div>`;

  renderCfChart(timeline,currentBalance,'rpt-cf-chart');
  _animateReportStats('reports-content');
}


// ── Returns end-date string for the selected period ─────────
function cfEndDate() {
  const now = new Date();
  if (cfPeriod === '7d')  { const d = new Date(now); d.setDate(d.getDate() + 7);  return d.toISOString().split('T')[0]; }
  if (cfPeriod === '14d') { const d = new Date(now); d.setDate(d.getDate() + 14); return d.toISOString().split('T')[0]; }
  if (cfPeriod === '30d') { const d = new Date(now); d.setDate(d.getDate() + 30); return d.toISOString().split('T')[0]; }
  // end of month
  return new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
}

// ── Collect all upcoming cash-flow events ──────────────────
function cfCollectEvents(endDate) {
  const todayStr = today();
  const events = [];

  // 1. Pending planned transactions (income + expense, not transfer)
  // Exclude items linked to a fully-paid payable — those are ghost orphans
  db.planned.filter(p => {
    if (p.status !== 'pending') return false;
    if (p.date <= todayStr || p.date > endDate) return false;
    if (p.type === 'transfer') return false;
    if (p.payableId) {
      const linkedPy = db.payables.find(py => py.id === p.payableId);
      if (linkedPy && linkedPy.status === 'paid') return false;
    }
    return true;
  })
    .forEach(p => {
      events.push({
        date: p.date,
        type: p.type,
        amount: p.amount,
        label: p.category.replace(/^\S+\s/, '') + (p.desc ? ' — ' + p.desc : ''),
        catIcon: p.category.split(' ')[0] || '📅',
        source: 'planned',
        id: p.id
      });
    });

  // 2. Active recurring transactions (project occurrences into the window)
  db.recurring.filter(r => r.status === 'active' && r.type !== 'transfer').forEach(r => {
    if (r.endDate && r.endDate < todayStr) return;

    // Build set of exact dates already applied (used for all frequencies)
    const appliedTxDates = new Set(
      db.transactions.filter(tx => tx.recurringId === r.id).map(tx => tx.recurringDate || tx.date)
    );
    // Month-key skip is ONLY valid for monthly frequency
    // (for weekly/daily, multiple occurrences per month are expected)
    const appliedMonthKeys = r.frequency === 'monthly' ? new Set(
      db.transactions.filter(tx => tx.recurringId === r.id).map(tx => tx.date.substring(0, 7))
    ) : new Set();

    const end = new Date(endDate + 'T23:59:59');
    const todayDate = new Date(todayStr + 'T00:00:00');
    const rStartDate = new Date((r.startDate || todayStr) + 'T00:00:00');
    let cur;

    // Find first occurrence STRICTLY AFTER today AND on/after r.startDate.
    // Root-cause fix: old code used Math.max(today,startDate) as comparison anchor, so
    // when startDate == this month's dueDay (e.g. new monthly rule starting Mar 28),
    // cur<=start was true (equal), advancing straight to next month.
    if (r.frequency === 'daily') {
      cur = new Date(Math.max(todayDate.getTime() + 86400000, rStartDate.getTime()));
    }
    else if (r.frequency === 'weekly') {
      cur = new Date(rStartDate);
      while (cur <= todayDate) cur.setDate(cur.getDate() + 7);
    }
    else if (r.frequency === 'monthly') {
      const startDay = r.dueDay || new Date((r.startDate || todayStr) + 'T00:00:00').getDate();
      cur = new Date(todayDate.getFullYear(), todayDate.getMonth(), startDay);
      if (cur <= todayDate) cur = new Date(cur.getFullYear(), cur.getMonth() + 1, startDay);
      if (cur < rStartDate) {
        cur = new Date(rStartDate.getFullYear(), rStartDate.getMonth(), startDay);
        if (cur < rStartDate) cur = new Date(cur.getFullYear(), cur.getMonth() + 1, startDay);
      }
    }
    else if (r.frequency === 'yearly') {
      cur = new Date(rStartDate);
      while (cur <= todayDate) cur.setFullYear(cur.getFullYear() + 1);
    }
    else if (r.frequency === 'semimonthly') {
      const d1=r.semiDay1||15, d2=r.semiDay2||30;
      const nowD=new Date(todayStr+'T00:00:00');
      for(let mo=0;mo<6;mo++){
        const yr=nowD.getFullYear()+Math.floor((nowD.getMonth()+mo)/12);
        const mt=(nowD.getMonth()+mo)%12;
        for(const d of [d1,d2].sort((a,b)=>a-b)){
          const lastDay=new Date(yr,mt+1,0).getDate();
          const actualD=Math.min(d,lastDay);
          const ds2=`${yr}-${String(mt+1).padStart(2,'0')}-${String(actualD).padStart(2,'0')}`;
          if(ds2>todayStr&&ds2<=endDate&&ds2>=r.startDate&&!appliedTxDates.has(ds2)){
            events.push({date:ds2,type:r.type,amount:r.amount,label:r.name+' (semi-monthly)',catIcon:r.category?r.category.split(' ')[0]:'🔄',source:'recurring',id:r.id+'-'+ds2});
          }
        }
      }
      return;
    }
    else { cur = new Date(todayDate.getTime() + 86400000); }

    let safety = 0;
    while (cur <= end && safety++ < 60) {
      // Use local date string to avoid timezone offset shifting the date
      const ds = localDate(cur);
      if (ds > todayStr && ds <= endDate) {
        // Skip if this exact date was already applied (all frequencies)
        // For monthly: also skip if any transaction exists in this calendar month
        const monthKey = ds.substring(0, 7);
        const alreadyPaid = appliedTxDates.has(ds) ||
          (r.frequency === 'monthly' && appliedMonthKeys.has(monthKey));
        if (!alreadyPaid) {
          events.push({
            date: ds,
            type: r.type,
            amount: r.amount,
            label: r.name + ' (recurring)',
            catIcon: r.category ? r.category.split(' ')[0] : '🔄',
            source: 'recurring',
            id: r.id + '-' + ds
          });
        }
      }
      if (r.frequency === 'daily')   cur.setDate(cur.getDate() + 1);
      else if (r.frequency === 'weekly')  cur.setDate(cur.getDate() + 7);
      else if (r.frequency === 'monthly') {
        const dueDay = r.dueDay || new Date(r.startDate + 'T00:00:00').getDate();
        cur = new Date(cur.getFullYear(), cur.getMonth() + 1, dueDay);
      }
      else if (r.frequency === 'yearly')  cur.setFullYear(cur.getFullYear() + 1);
    }
  });

  // 3. Active payables due within window
  db.payables.filter(p => p.status === 'active' && p.dueDay && p.monthlyPayment > 0).forEach(py => {
    const now = new Date();
    // Build covered months set for all payables (not just singleMonthOnly)
    const coveredMonths = new Set();
    (py.payments || []).forEach(pay => {
      const months = pay.months || 1;
      const payDate = new Date(pay.date + 'T00:00:00');
      let dueMo = new Date(payDate.getFullYear(), payDate.getMonth(), py.dueDay);
      if (dueMo < payDate) dueMo = new Date(payDate.getFullYear(), payDate.getMonth() + 1, py.dueDay);
      for (let mm = 0; mm < months; mm++) {
        const d = new Date(dueMo.getFullYear(), dueMo.getMonth() + mm, py.dueDay);
        coveredMonths.add(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'));
      }
    });
    for (let m = 0; m < 3; m++) {
      const dueDate = new Date(now.getFullYear(), now.getMonth() + m, py.dueDay);
      const dueMonthKey = dueDate.getFullYear() + '-' + String(dueDate.getMonth() + 1).padStart(2, '0');
      // Skip months already covered by a payment
      if (coveredMonths.has(dueMonthKey)) continue;
      const ds = dueDate.getFullYear()+'-'+String(dueDate.getMonth()+1).padStart(2,'0')+'-'+String(dueDate.getDate()).padStart(2,'0');
      if (ds > todayStr && ds <= endDate) {
        // avoid double-counting with planned items that already exist for this payable
        const alreadyPlanned = events.some(e => e.source === 'planned' && e.date === ds && e.label.includes(py.name));
        if (!alreadyPlanned) {
          events.push({
            date: ds,
            type: 'expense',
            amount: py.monthlyPayment,
            label: py.name + ' (payable due)',
            catIcon: '💳',
            source: 'payable',
            id: py.id + '-' + ds
          });
        }
      }
    }
  });

  // Sort chronologically
  events.sort((a, b) => a.date.localeCompare(b.date));
  return events;
}

// ── Build a day-by-day timeline ─────────────────────────────
function cfBuildTimeline(currentBalance, events, endDate) {
  const todayStr = today();
  const start = new Date(todayStr + 'T00:00:00');
  const end   = new Date(endDate + 'T00:00:00');
  const timeline = [];  // [{date, balance, income, expense, events[]}]
  let runningBalance = currentBalance;

  // group events by date
  const byDate = {};
  events.forEach(e => {
    if (!byDate[e.date]) byDate[e.date] = [];
    byDate[e.date].push(e);
  });

  let cur = new Date(start);
  cur.setDate(cur.getDate() + 1); // start from tomorrow
  while (cur <= end) {
    const ds = cur.toISOString().split('T')[0];
    const dayEvents = byDate[ds] || [];
    const dayIncome  = dayEvents.filter(e => e.type === 'income').reduce((s, e) => s + e.amount, 0);
    const dayExpense = dayEvents.filter(e => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
    runningBalance += dayIncome - dayExpense;
    timeline.push({
      date: ds,
      balance: runningBalance,
      income: dayIncome,
      expense: dayExpense,
      events: dayEvents
    });
    cur.setDate(cur.getDate() + 1);
  }
  return timeline;
}

// ── Smart insights ──────────────────────────────────────────
function cfGenerateInsights(currentBalance, timeline, events) {
  const insights = [];
  const LOW_THRESHOLD = 2000;

  // Negative balance detected
  const goesNegative = timeline.find(d => d.balance < 0);
  if (goesNegative) {
    insights.push({ type: 'danger', icon: '🔴', text: 'Balance goes negative on ' + fmtDate(goesNegative.date) });
  }

  // Low balance warning
  const goesLow = timeline.find(d => d.balance < LOW_THRESHOLD && d.balance >= 0);
  if (goesLow && !goesNegative) {
    insights.push({ type: 'warn', icon: '⚠️', text: 'Balance dips below ' + fmt(LOW_THRESHOLD) + ' on ' + fmtDate(goesLow.date) });
  }

  // Income covers expenses?
  const totalInc  = events.filter(e => e.type === 'income').reduce((s, e) => s + e.amount, 0);
  const totalExp  = events.filter(e => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
  if (totalInc > 0 && totalInc >= totalExp) {
    insights.push({ type: 'good', icon: '✅', text: 'Upcoming income (' + fmt(totalInc) + ') covers expenses (' + fmt(totalExp) + ')' });
  } else if (totalExp > totalInc && totalExp > 0) {
    insights.push({ type: 'warn', icon: '📉', text: 'Expenses (' + fmt(totalExp) + ') exceed income (' + fmt(totalInc) + ') this period' });
  }

  // Largest single expense
  const bigExp = events.filter(e => e.type === 'expense').sort((a, b) => b.amount - a.amount)[0];
  if (bigExp && bigExp.amount >= 5000) {
    insights.push({ type: 'info', icon: '💡', text: 'Largest upcoming payment: ' + fmt(bigExp.amount) + ' for ' + bigExp.label });
  }

  // Savings reserve warning
  db.accounts.filter(a => (a.savingsReserve || 0) > 0).forEach(acc => {
    const minBal = timeline.reduce((min, d) => d.balance < min ? d.balance : min, currentBalance);
    if (minBal < acc.savingsReserve) {
      insights.push({ type: 'danger', icon: '🛡️', text: acc.name + ' savings reserve (' + fmt(acc.savingsReserve) + ') may be breached' });
    }
  });

  return insights.slice(0, 4); // max 4 insights
}

// ── Main render ─────────────────────────────────────────────
function renderCashFlow() {
  const el = document.getElementById('cashflow-widget');
  if (!el) return;

  const currentBalance = db.accounts.reduce((s, a) => s + a.balance, 0);
  const endDate = cfEndDate();
  const events  = cfCollectEvents(endDate);
  const timeline = cfBuildTimeline(currentBalance, events, endDate);
  const projectedBalance = timeline.length ? timeline[timeline.length - 1].balance : currentBalance;
  const delta = projectedBalance - currentBalance;
  const insights = cfGenerateInsights(currentBalance, timeline, events);

  const periodLabels = { '7d': '7 Days', '14d': '14 Days', '30d': '30 Days', 'eom': 'End of Month' };
  const balClass = projectedBalance < 0 ? 'danger' : projectedBalance < 2000 ? 'warn' : 'good';
  const deltaSign = delta >= 0 ? '+' : '';
  const deltaClass = delta >= 0 ? 'positive' : 'negative';

  // Top 5 upcoming events for the list
  const topEvents = events.slice(0, 6);

  // Low balance alert bar
  let alertBarHtml = '';
  const goesNegative = timeline.find(d => d.balance < 0);
  const goesLow = timeline.find(d => d.balance < 2000 && d.balance >= 0);
  if (goesNegative) {
    alertBarHtml = `<div class="cf-alert-bar">
      <div class="cf-alert-icon">🔴</div>
      <div class="cf-alert-text"><strong>Negative balance risk!</strong> Your balance may drop to ${fmt(goesNegative.balance)} on ${fmtDate(goesNegative.date)}. Review your upcoming expenses.</div>
    </div>`;
  } else if (goesLow) {
    alertBarHtml = `<div class="cf-alert-bar warn">
      <div class="cf-alert-icon">⚠️</div>
      <div class="cf-alert-text"><strong>Low balance warning.</strong> Balance may drop below ${fmt(2000)} on ${fmtDate(goesLow.date)}. Your balance may drop below the safe level soon.</div>
    </div>`;
  } else if (events.length > 0) {
    alertBarHtml = `<div class="cf-alert-bar safe">
      <div class="cf-alert-icon">✅</div>
      <div class="cf-alert-text"><strong>Cash flow looks healthy.</strong> No low balance risks detected in the next ${periodLabels[cfPeriod]}.</div>
    </div>`;
  }

  // Insight chips
  const insightHtml = insights.length ? `<div class="cf-insight-row">
    ${insights.map(i => `<div class="cf-insight-chip ${i.type}">${i.icon} ${i.text}</div>`).join('')}
  </div>` : '';

  // Events list
  const eventsListHtml = topEvents.length ? topEvents.map(e => {
    const dotColor = e.type === 'income' ? 'var(--income)' : 'var(--expense)';
    const sign = e.type === 'income' ? '+' : '-';
    const dayStr = e.date === today() ? 'Today' : fmtDate(e.date);
    const sourceIcon = e.source === 'recurring' ? '🔄 ' : e.source === 'payable' ? '💳 ' : '📅 ';
    return `<div class="cf-event">
      <div class="cf-event-dot" style="background:${dotColor}"></div>
      <div class="cf-event-info">
        <div class="cf-event-name">${sourceIcon}${esc(e.label)}</div>
        <div class="cf-event-date">${dayStr}</div>
      </div>
      <div class="cf-event-amt ${e.type}">${sign}${fmt(e.amount)}</div>
    </div>`;
  }).join('') : `<div style="padding:16px 0;text-align:center;color:var(--text3);font-size:12px">No upcoming events in this window.<br>Add planned activities or recurring rules.</div>`;

  const moreCount = events.length > 6 ? events.length - 6 : 0;

  el.innerHTML = `<div style="padding:0 14px;margin-bottom:0">
    <div class="sh" style="padding-top:4px"><span class="sh-label">📈 Cash Flow Prediction</span><span class="sh-link" onclick="showCfAllEvents()">Full Detail →</span></div>
  </div>
  <div style="padding:0 14px 18px"><div class="cf-widget">
    <!-- Header with gradient -->
    <div class="cf-header">
      <div class="cf-title-row">
        <div class="cf-title">📈 Cash Flow Forecast</div>
        <div class="cf-period-tabs">
          ${['7d','14d','30d','eom'].map(p => `<button class="cf-period-tab${cfPeriod===p?' active':''}" data-period="${p}" onclick="setCfPeriod('${p}')">${p==='eom'?'EOM':p.toUpperCase()}</button>`).join('')}
        </div>
      </div>
      <div class="cf-balance-row">
        <div class="cf-projected">
          <div class="cf-proj-label">Projected Balance — ${periodLabels[cfPeriod]}</div>
          <div class="cf-proj-amount good" style="font-size:30px;letter-spacing:-1px;color:#fff">${fmt(projectedBalance)}</div>
        </div>
        <div class="cf-delta">
          <div class="cf-delta-val ${deltaClass}" style="font-size:11px">${deltaSign}${fmt(delta)}</div>
          <div class="cf-delta-label">vs today</div>
        </div>
      </div>
    </div>
    <!-- Chart -->
    <div class="cf-chart-area">
      <div class="cf-chart-wrap"><canvas id="cf-chart"></canvas></div>
    </div>
    ${insightHtml}
    ${alertBarHtml ? '<div style="height:10px"></div>' + alertBarHtml : ''}
    <!-- Events list -->
    <div class="cf-body">
      <div class="cf-section-title">📋 Upcoming Events (${events.length}) <span style="font-size:9px;color:var(--text3);font-weight:400;margin-left:4px">🔄 Recurring · 💳 Debts · 📅 Planned</span></div>
      ${eventsListHtml}
      ${moreCount > 0 ? `<div style="text-align:center;padding:8px 0;font-size:11px;color:var(--accent);cursor:pointer" onclick="showCfAllEvents()">+${moreCount} more events →</div>` : ''}
    </div>
    <!-- Summary footer -->
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:1px;background:var(--border)">
      <div style="background:var(--card);padding:10px;text-align:center">
        <div style="font-family:var(--mono);font-size:12px;font-weight:700;color:var(--income)">+${fmt(events.filter(e=>e.type==='income').reduce((s,e)=>s+e.amount,0))}</div>
        <div style="font-size:9px;color:var(--text3);margin-top:2px">Expected Income</div>
      </div>
      <div style="background:var(--card);padding:10px;text-align:center">
        <div style="font-family:var(--mono);font-size:12px;font-weight:700;color:var(--expense)">-${fmt(events.filter(e=>e.type==='expense').reduce((s,e)=>s+e.amount,0))}</div>
        <div style="font-size:9px;color:var(--text3);margin-top:2px">Expected Expenses</div>
      </div>
      <div style="background:var(--card);padding:10px;text-align:center">
        <div style="font-family:var(--mono);font-size:12px;font-weight:700;color:${events.length>0?'var(--text2)':'var(--text3)'}">${events.length}</div>
        <div style="font-size:9px;color:var(--text3);margin-top:2px">Events Tracked</div>
      </div>
    </div>
  </div></div></div>`;

  // ── Render the line chart ─────────────────────────────────
  renderCfChart(timeline, currentBalance);
}

function renderCfChart(timeline, currentBalance, canvasId) {
  const ctx = document.getElementById(canvasId || 'cf-chart');
  if (!ctx) return;
  if (cfChart) { cfChart.destroy(); cfChart = null; }

  // Thin out labels for readability
  const step = timeline.length > 20 ? Math.ceil(timeline.length / 14) : 1;
  const labels = ['Today', ...timeline.map((d, i) => {
    if (i % step !== 0 && i !== timeline.length - 1) return '';
    const dt = new Date(d.date + 'T00:00:00');
    return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  })];
  const data = [currentBalance, ...timeline.map(d => d.balance)];

  // Color gradient: red if negative, yellow if low, green if healthy
  const LOW = 2000;
  const pointColors = data.map(v => v < 0 ? '#ff6b6b' : v < LOW ? '#f4a95a' : '#56c8a0');
  const lineColor = data.some(v => v < 0) ? '#ff6b6b' : data.some(v => v < LOW) ? '#f4a95a' : '#56c8a0';

  // Start flat at current balance, then animate to real forecast values
  const flatData = data.map(() => currentBalance);

  const tc = getThemeColors();

  /* ── Custom draw-along plugin ─────────────────────────────
     Draws the line progressively left→right with a glowing
     moving dot and per-segment colour (green/amber/red)      */
  const cfDrawPlugin = {
    id: 'cfLiveDraw',
    afterDraw(chart) {
      const ds = chart.data.datasets[0];
      const meta = chart.getDatasetMeta(0);
      if (!meta || !meta.data.length) return;
      const progress = chart._cfProgress || 0;
      if (progress <= 0) return;
      const totalPts = meta.data.length;
      const visibleF  = progress * (totalPts - 1);
      const fullIdx   = Math.floor(visibleF);
      const frac      = visibleF - fullIdx;
      const c2        = chart.ctx;
      const { chartArea } = chart;

      // helper: interpolated tip position
      const getTip = () => {
        if (fullIdx >= totalPts - 1) return { x: meta.data[totalPts-1].x, y: meta.data[totalPts-1].y, val: ds.data[totalPts-1] };
        const a = meta.data[fullIdx], b = meta.data[fullIdx+1];
        return { x: a.x + (b.x - a.x)*frac, y: a.y + (b.y - a.y)*frac,
                 val: ds.data[fullIdx] + (ds.data[fullIdx+1] - ds.data[fullIdx])*frac };
      };
      const tip = getTip();
      const segColor = v => v < 0 ? '#ff6b6b' : v < LOW ? '#f4a95a' : '#56c8a0';

      /* 1 — Gradient fill under visible line */
      c2.save();
      c2.beginPath();
      c2.moveTo(meta.data[0].x, chartArea.bottom);
      c2.lineTo(meta.data[0].x, meta.data[0].y);
      for (let i = 1; i <= fullIdx && i < totalPts; i++) {
        const p = meta.data[i-1], q = meta.data[i], cx = (p.x+q.x)/2;
        c2.bezierCurveTo(cx, p.y, cx, q.y, q.x, q.y);
      }
      if (fullIdx < totalPts-1 && frac > 0) {
        const p = meta.data[fullIdx], cx = (p.x+tip.x)/2;
        c2.bezierCurveTo(cx, p.y, cx, tip.y, tip.x, tip.y);
      }
      c2.lineTo(tip.x, chartArea.bottom);
      c2.closePath();
      const fillGrad = c2.createLinearGradient(0, chartArea.top, 0, chartArea.bottom);
      fillGrad.addColorStop(0,   lineColor + '50');
      fillGrad.addColorStop(0.55, lineColor + '18');
      fillGrad.addColorStop(1,   lineColor + '00');
      c2.fillStyle = fillGrad;
      c2.fill();
      c2.restore();

      /* 2 — Coloured line segments */
      c2.save();
      c2.lineWidth = 2.5; c2.lineCap = 'round'; c2.lineJoin = 'round';
      for (let i = 1; i <= fullIdx && i < totalPts; i++) {
        const p = meta.data[i-1], q = meta.data[i], cx = (p.x+q.x)/2;
        c2.beginPath();
        c2.strokeStyle = segColor(ds.data[i]);
        c2.moveTo(p.x, p.y);
        c2.bezierCurveTo(cx, p.y, cx, q.y, q.x, q.y);
        c2.stroke();
      }
      if (fullIdx < totalPts-1 && frac > 0) {
        const p = meta.data[fullIdx], cx = (p.x+tip.x)/2;
        c2.beginPath();
        c2.strokeStyle = segColor(tip.val);
        c2.moveTo(p.x, p.y);
        c2.bezierCurveTo(cx, p.y, cx, tip.y, tip.x, tip.y);
        c2.stroke();
      }
      c2.restore();

      /* 3 — Glowing moving dot at tip */
      const dotCol = segColor(tip.val);
      c2.save();
      // outer glow
      const glow = c2.createRadialGradient(tip.x, tip.y, 1, tip.x, tip.y, 16);
      glow.addColorStop(0, dotCol + 'bb'); glow.addColorStop(1, dotCol + '00');
      c2.fillStyle = glow;
      c2.beginPath(); c2.arc(tip.x, tip.y, 16, 0, Math.PI*2); c2.fill();
      // solid dot
      c2.fillStyle = dotCol;
      c2.beginPath(); c2.arc(tip.x, tip.y, 5, 0, Math.PI*2); c2.fill();
      // white centre
      c2.fillStyle = '#fff';
      c2.beginPath(); c2.arc(tip.x, tip.y, 2, 0, Math.PI*2); c2.fill();
      c2.restore();

      /* 4 — ↑ / ↓ direction label near tip (only mid-animation) */
      if (progress > 0.08 && progress < 0.96 && fullIdx >= 2) {
        const prev = ds.data[Math.max(0, fullIdx-1)];
        const diff = tip.val - prev;
        if (Math.abs(diff) > 200) {
          const arrow = diff > 0 ? '↑' : '↓';
          const arrowCol = diff > 0 ? '#56c8a0' : '#ff6b6b';
          c2.save();
          c2.font = 'bold 12px sans-serif';
          c2.fillStyle = arrowCol;
          c2.globalAlpha = Math.min(1, (progress - 0.08) * 5);
          c2.fillText(arrow, tip.x + 9, tip.y - 9);
          c2.restore();
        }
      }
    }
  };

  cfChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Balance',
        data,                   // final data loaded immediately; plugin reveals progressively
        borderColor: 'transparent',   // plugin draws its own line
        backgroundColor: 'transparent', // plugin draws its own fill
        fill: false,
        tension: 0.42,
        pointRadius: 0,         // hidden until animation done
        pointHoverRadius: 7,
        pointBackgroundColor: (ctx2) => {
          const idx = ctx2.dataIndex;
          if (idx === 0) return tc.blue;
          return pointColors[idx];
        },
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        borderWidth: 0,
      }]
    },
    plugins: [cfDrawPlugin],
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { intersect: false, mode: 'index' },
      animation: { duration: 0 },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(15,21,34,0.97)',
          borderColor: tc.blue + '44',
          borderWidth: 1,
          titleColor: tc.text2,
          bodyColor: tc.text3,
          padding: 10,
          callbacks: {
            label: (ctx2) => {
              const v = ctx2.raw;
              const marker = v < 0 ? ' ⚠️ NEGATIVE' : v < LOW ? ' ⚠️ LOW' : '';
              return ' ' + fmt(v) + marker;
            },
            afterLabel: (ctx2) => {
              const idx = ctx2.dataIndex;
              const dayData = timeline[idx - 1];
              if (!dayData || !dayData.events.length) return '';
              return dayData.events.slice(0, 3).map(e => `  ${e.type === 'income' ? '+' : '-'}${fmt(e.amount)} ${esc(e.label)}`).join('\n');
            }
          }
        }
      },
      scales: {
        x: {
          ticks: { color: tc.text3, font: { size: 8 }, maxRotation: 0, autoSkip: true, maxTicksLimit: 8 },
          grid: { color: tc.border, drawBorder: false }
        },
        y: {
          ticks: {
            color: tc.text3, font: { size: 9 },
            callback: v => {
              if (Math.abs(v) >= 1000) return getCurrency() + (v / 1000).toFixed(0) + 'K';
              return getCurrency() + v;
            }
          },
          grid: { color: tc.border, drawBorder: false }
        }
      }
    }
  });

  /* ── Drive the draw-along with a rAF loop ─────────────────
     Ease: ease-in-out-cubic, 1.6s total                      */
  cfChart._cfProgress = 0;
  cfChart.update('none');

  const CF_DUR = 1600;
  const cfEase = t => t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2;
  const cfStart = performance.now();

  function animateCf(now) {
    if (!cfChart) return;
    const raw = Math.min(1, (now - cfStart) / CF_DUR);
    cfChart._cfProgress = cfEase(raw);
    cfChart.update('none');
    if (raw < 1) {
      requestAnimationFrame(animateCf);
    } else {
      // Animation done — show event marker dots
      cfChart._cfProgress = 1;
      cfChart.data.datasets[0].pointRadius = (ctx2) => {
        const idx = ctx2.dataIndex;
        if (idx === 0 || idx === data.length - 1) return 5;
        return timeline[idx-1]?.events?.length > 0 ? 4 : 0;
      };
      cfChart.update('none');
    }
  }
  requestAnimationFrame(() => requestAnimationFrame(animateCf));
}

// ── Show all events in dedicated CF modal ──────────────────
function showCfAllEvents() {
  const endDate = cfEndDate();
  const events = cfCollectEvents(endDate);
  const currentBalance = db.accounts.reduce((s, a) => s + a.balance, 0);
  const timeline = cfBuildTimeline(currentBalance, events, endDate);
  const periodLabels = { '7d': '7 Days', '14d': '14 Days', '30d': '30 Days', 'eom': 'End of Month' };

  let evHtml = '';
  if (!events.length) {
    evHtml = '<div class="empty" style="padding:30px"><p>No upcoming events in this window.</p></div>';
  } else {
    let lastDate = '';
    // Build a running balance map for each date
    const balMap = {};
    timeline.forEach(d => { balMap[d.date] = d.balance; });
    events.forEach(e => {
      if (e.date !== lastDate) {
        lastDate = e.date;
        const dayBal = balMap[e.date];
        const balColor = dayBal < 0 ? 'var(--overdue)' : dayBal < 2000 ? 'var(--planned)' : 'var(--income)';
        evHtml += `<div style="display:flex;justify-content:space-between;align-items:center;font-size:10px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:0.8px;padding:12px 0 5px;border-bottom:1px solid var(--border)">
          <span>${fmtDate(e.date)}</span>
          ${dayBal !== undefined ? `<span style="font-family:var(--mono);color:${balColor};font-size:10px">Balance: ${fmt(dayBal)}</span>` : ''}
        </div>`;
      }
      const sign = e.type === 'income' ? '+' : '-';
      const color = e.type === 'income' ? 'var(--income)' : 'var(--expense)';
      const sourceIcon = e.source === 'recurring' ? '🔄' : e.source === 'payable' ? '💳' : '📅';
      evHtml += `<div style="display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid rgba(46,53,85,0.5)">
        <span style="font-size:15px;flex-shrink:0">${sourceIcon}</span>
        <div style="flex:1;min-width:0">
          <div style="font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(e.label)}</div>
          <div style="font-size:10px;color:var(--text3);margin-top:1px;text-transform:capitalize">${e.source}</div>
        </div>
        <div style="font-family:var(--mono);font-size:13px;font-weight:700;color:${color};flex-shrink:0">${sign}${fmt(e.amount)}</div>
      </div>`;
    });
  }

  document.getElementById('cf-modal-period').textContent = periodLabels[cfPeriod] + ' · ' + events.length + ' events';
  document.getElementById('cf-modal-events').innerHTML = evHtml;
  openModal('modal-cf-detail');
}

function renderHomeMiniReport(){
  const el=document.getElementById('home-mini-report');if(!el)return;
  const now=new Date();
  const ms=new Date(now.getFullYear(),now.getMonth(),1).toISOString().split('T')[0];
  const me=localMonthEnd(now.getFullYear(),now.getMonth());
  const txs=db.transactions.filter(t=>t.date>=ms&&t.date<=me);
  if(!txs.length){el.innerHTML='';return;}
  const income=txs.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
  const expense=txs.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);
  const net=income-expense;
  const monthName=now.toLocaleDateString('en-US',{month:'long',year:'numeric'});
  el.innerHTML=`<div class="sh"><span class="sh-label">📊 ${monthName} Summary</span><span class="sh-link" onclick="showScreen('reports')">Full Report →</span></div>
  <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;padding:0 14px;margin-bottom:18px">
    <div style="background:var(--card);border:1px solid var(--border);border-radius:14px;padding:12px;text-align:center">
      <div style="font-family:var(--mono);font-size:13px;font-weight:700;color:var(--income)">${priv.homeSummary?'••••':fmt(income)}</div>
      <div style="font-size:10px;color:var(--text3);margin-top:3px">Income</div>
    </div>
    <div style="background:var(--card);border:1px solid var(--border);border-radius:14px;padding:12px;text-align:center">
      <div style="font-family:var(--mono);font-size:13px;font-weight:700;color:var(--expense)">${priv.homeSummary?'••••':fmt(expense)}</div>
      <div style="font-size:10px;color:var(--text3);margin-top:3px">Expenses</div>
    </div>
    <div style="background:var(--card);border:1px solid var(--border);border-radius:14px;padding:12px;text-align:center">
      <div style="font-family:var(--mono);font-size:13px;font-weight:700;color:${net>=0?'var(--accent2)':'var(--danger)'}">${priv.homeSummary?'••••':fmt(net)}</div>
      <div style="font-size:10px;color:var(--text3);margin-top:3px">Net ${net>=0?'💚':'🔴'}</div>
    </div>
  </div>`;
}

// Compact number formatter for calendar cells: 1500 → 1.5K, 12000 → 12K
function fmtK(n){
  if(n===0)return'';
  if(n>=1000000)return(n/1000000).toFixed(1).replace(/\.0$/,'')+'M';
  if(n>=1000)return(n/1000).toFixed(1).replace(/\.0$/,'')+'K';
  return n.toFixed(0);
}

let homeMiniCalYear=null, homeMiniCalMonth=null;

function renderHomeMiniCal(yearOverride, monthOverride){
  const el=document.getElementById('home-mini-cal');if(!el)return;
  const now=new Date();
  if(yearOverride!==undefined)homeMiniCalYear=yearOverride;
  if(monthOverride!==undefined)homeMiniCalMonth=monthOverride;
  if(homeMiniCalYear===null)homeMiniCalYear=now.getFullYear();
  if(homeMiniCalMonth===null)homeMiniCalMonth=now.getMonth();
  const year=homeMiniCalYear, month=homeMiniCalMonth;
  const todayStr=today();
  const firstDay=new Date(year,month,1).getDay();
  const daysInMonth=new Date(year,month+1,0).getDate();
  const monthName=new Date(year,month,1).toLocaleDateString('en-US',{month:'long',year:'numeric'});

  const ms=`${year}-${String(month+1).padStart(2,'0')}-01`;
  const me=localMonthEnd(year,month);
  const plannedInMonth=db.planned.filter(p=>p.date>=ms&&p.date<=me);
  const txInMonth=db.transactions.filter(t=>t.date>=ms&&t.date<=me);

  // Transactions per day
  const dayData={};
  txInMonth.forEach(tx=>{
    if(!dayData[tx.date])dayData[tx.date]={exp:0,inc:0};
    if(tx.type==='expense')dayData[tx.date].exp+=tx.amount;
    else if(tx.type==='income')dayData[tx.date].inc+=tx.amount;
  });

  // Planned/overdue per day — exclude payable-linked items (payables already get their own amber dot)
  const dayPlannedMap={};
  plannedInMonth.filter(p=>!p.payableId).forEach(p=>{
    if(!dayPlannedMap[p.date])dayPlannedMap[p.date]={planned:0,overdue:0};
    if(p.status==='pending'&&p.date<todayStr)dayPlannedMap[p.date].overdue++;
    else if(p.status==='pending')dayPlannedMap[p.date].planned++;
  });

  // Payable dots — ONLY unpaid (overdue/current/upcoming) due dates
  const dayPayableMap={};
  db.payables.filter(p=>p.status==='active'&&p.dueDay&&p.monthlyPayment>0).forEach(py=>{
    try {
      const sched=generatePayableSchedule(py);
      sched.filter(s=>s.status==='overdue'||s.status==='current'||s.status==='upcoming').forEach(s=>{
        if(s.date>=ms&&s.date<=me) dayPayableMap[s.date]=(dayPayableMap[s.date]||0)+1;
      });
    } catch(e){}
  });

  // Recurring dots — ONLY unapplied/missed upcoming occurrences (not already-applied = already showing in txInMonth)
  const appliedRecurDates=new Set(db.transactions.filter(t=>t.recurringId&&t.date>=ms&&t.date<=me).map(t=>t.date));
  const dayRecurMap={};
  db.recurring.filter(r=>r.status!=='paused').forEach(r=>{
    try {
      const sched=generateRecurringSchedule(r);
      sched.filter(s=>s.status==='upcoming'||s.status==='current'||s.status==='missed').forEach(s=>{
        // skip if a recurring transaction was already recorded on this exact date
        if(appliedRecurDates.has(s.date)) return;
        if(s.date>=ms&&s.date<=me) dayRecurMap[s.date]=(dayRecurMap[s.date]||0)+1;
      });
    } catch(e){}
  });

  // Goal deadline dates
  const dayGoalMap={};
  db.goals.filter(g=>g.targetDate&&g.status!=='achieved').forEach(g=>{
    if(g.targetDate>=ms&&g.targetDate<=me) dayGoalMap[g.targetDate]=(dayGoalMap[g.targetDate]||0)+1;
  });

  const days=['Su','Mo','Tu','We','Th','Fr','Sa'];

  // ── Heroic calendar shell ──────────────────────────────────────
  let html=`<div style="border-radius:20px;overflow:hidden;border:1px solid var(--border);box-shadow:0 2px 16px rgba(0,0,0,0.06)">
    <!-- Gradient header -->
    <div style="background:linear-gradient(135deg,var(--blue) 0%,#4f5fcc 100%);padding:14px 16px 12px;position:relative;overflow:hidden">
      <div style="position:absolute;top:-18px;right:-18px;width:80px;height:80px;border-radius:50%;background:rgba(255,255,255,0.08)"></div>
      <div style="position:absolute;bottom:-24px;left:30px;width:60px;height:60px;border-radius:50%;background:rgba(255,255,255,0.05)"></div>
      <div style="display:flex;align-items:center;justify-content:space-between;position:relative;z-index:1">
        <button onclick="navHomeCal(-1)" style="background:rgba(255,255,255,0.15);border:1px solid rgba(255,255,255,0.2);color:#fff;width:30px;height:30px;border-radius:9px;cursor:pointer;font-size:16px;display:flex;align-items:center;justify-content:center;transition:background .15s" onmouseenter="this.style.background='rgba(255,255,255,0.25)'" onmouseleave="this.style.background='rgba(255,255,255,0.15)'">‹</button>
        <div>
          <div style="font-size:15px;font-weight:800;color:#fff;text-align:center;letter-spacing:-.3px">${monthName}</div>
        </div>
        <button onclick="navHomeCal(1)" style="background:rgba(255,255,255,0.15);border:1px solid rgba(255,255,255,0.2);color:#fff;width:30px;height:30px;border-radius:9px;cursor:pointer;font-size:16px;display:flex;align-items:center;justify-content:center;transition:background .15s" onmouseenter="this.style.background='rgba(255,255,255,0.25)'" onmouseleave="this.style.background='rgba(255,255,255,0.15)'">›</button>
      </div>
      <!-- Day labels inside header -->
      <div style="display:grid;grid-template-columns:repeat(7,1fr);margin-top:10px;position:relative;z-index:1">
        ${days.map(d=>`<div style="text-align:center;font-size:9px;color:rgba(255,255,255,0.65);font-weight:700;text-transform:uppercase;letter-spacing:.6px">${d}</div>`).join('')}
      </div>
    </div>
    <!-- Calendar grid body -->
    <div style="background:var(--card);padding:8px 10px 10px">
      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px">`;

  for(let i=0;i<firstDay;i++)html+=`<div></div>`;

  for(let d=1;d<=daysInMonth;d++){
    const ds=`${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const isToday=ds===todayStr;
    const isFuture=ds>todayStr;
    const data=dayData[ds]||{exp:0,inc:0};
    const pdMap=dayPlannedMap[ds]||{planned:0,overdue:0};
    const hasOverdue=pdMap.overdue>0;
    const hasPlanned=pdMap.planned>0;
    const hasPayable=!!dayPayableMap[ds];
    const hasRecur=!!dayRecurMap[ds];
    const hasGoal=!!dayGoalMap[ds];
    const hasAnyEvent=data.exp>0||data.inc>0||hasOverdue||hasPlanned||hasPayable||hasRecur||hasGoal;

    const numColor=isFuture?'var(--text3)':'var(--text)';
    // Red background for ANY past date with a missed/unresolved event:
    // overdue planned, unpaid payable, unapplied recurring, or any past planned payment
    const isPastOverdue = !isToday && !isFuture && (hasOverdue || hasPayable || hasRecur || hasPlanned);
    const cellBg = isToday ? 'var(--blue)' : isPastOverdue ? 'rgba(225,29,72,0.10)' : 'transparent';
    const cellBorderColor = isToday ? 'transparent' : isPastOverdue ? 'rgba(225,29,72,0.35)' : 'transparent';

    const expLabel=data.exp>0?`<div style="font-size:7.5px;font-weight:700;color:${isToday?'rgba(255,255,255,0.85)':'var(--expense)'};line-height:1.1;text-align:center">-${fmtK(data.exp)}</div>`:'';
    const incLabel=data.inc>0?`<div style="font-size:7.5px;font-weight:700;color:${isToday?'rgba(255,255,255,0.85)':'var(--income)'};line-height:1.1;text-align:center">+${fmtK(data.inc)}</div>`:'';

    // Dots: primary indicator for upcoming events — each type has its own colour
    let dotHtml='';
    if(hasOverdue) dotHtml+=`<div style="width:4px;height:4px;border-radius:50%;background:${isToday?'rgba(255,255,255,0.9)':'var(--rose)'};display:inline-block;margin:0 1px"></div>`;
    if(hasPayable) dotHtml+=`<div style="width:4px;height:4px;border-radius:50%;background:${isToday?'rgba(255,255,255,0.75)':'var(--amber)'};display:inline-block;margin:0 1px"></div>`;
    if(hasPlanned) dotHtml+=`<div style="width:4px;height:4px;border-radius:50%;background:${isToday?'rgba(255,255,255,0.75)':'var(--violet)'};display:inline-block;margin:0 1px"></div>`;
    if(hasGoal)    dotHtml+=`<div style="width:4px;height:4px;border-radius:50%;background:${isToday?'rgba(255,255,255,0.75)':'var(--emerald)'};display:inline-block;margin:0 1px"></div>`;
    if(hasRecur)   dotHtml+=`<div style="width:4px;height:4px;border-radius:50%;background:${isToday?'rgba(255,255,255,0.75)':'rgba(20,184,166,1)'};display:inline-block;margin:0 1px"></div>`;
    const dotsRow=dotHtml?`<div style="display:flex;justify-content:center;flex-wrap:wrap;margin-top:1px">${dotHtml}</div>`:'';

    html+=`<div onclick="openHomeDayDetail('${ds}')" style="display:flex;flex-direction:column;align-items:center;border-radius:9px;padding:4px 2px;min-height:48px;cursor:pointer;background:${cellBg};border:1px solid ${cellBorderColor};transition:all 0.12s${!hasAnyEvent&&!isToday?';opacity:0.4':''}">
      <div style="font-size:11px;font-weight:${isToday?'800':'700'};line-height:20px;text-align:center;color:${isToday?'#fff':numColor}">${d}</div>
      ${expLabel}${incLabel}${dotsRow}
    </div>`;
  }

  html+=`</div>
      <!-- Legend row — red bg=past overdue, dots=upcoming events -->
      <div style="display:flex;gap:8px;margin-top:8px;padding-top:8px;border-top:1px solid var(--border);flex-wrap:wrap;row-gap:5px;align-items:center">
        <span style="display:flex;align-items:center;gap:4px;font-size:9px;color:var(--text3)"><span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:var(--blue)"></span>Today</span>
        <span style="display:flex;align-items:center;gap:4px;font-size:9px;color:var(--text3)"><span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:rgba(225,29,72,0.12);border:1px solid rgba(225,29,72,0.35)"></span>Missed</span>
        <span style="display:flex;align-items:center;gap:4px;font-size:9px;color:var(--text3)"><span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--rose)"></span><span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--amber)"></span><span style="display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--violet)"></span>···</span>
        <span style="font-size:9px;color:var(--text3)">Tap <span style="color:var(--blue)">ⓘ</span> for dot guide</span>
        <span style="display:flex;align-items:center;gap:4px;font-size:9px;color:var(--text3)"><span style="color:var(--expense);font-size:10px;font-weight:800;line-height:1">−</span>/<span style="color:var(--income);font-size:10px;font-weight:800;line-height:1">+</span>Amounts</span>
      </div>
    </div>
  </div>`;
  el.innerHTML=html;
}

function navHomeCal(dir){
  if(homeMiniCalYear===null){const now=new Date();homeMiniCalYear=now.getFullYear();homeMiniCalMonth=now.getMonth();}
  homeMiniCalMonth+=dir;
  if(homeMiniCalMonth>11){homeMiniCalMonth=0;homeMiniCalYear++;}
  if(homeMiniCalMonth<0){homeMiniCalMonth=11;homeMiniCalYear--;}
  renderHomeMiniCal();
}

function openHomeDayDetail(dateStr){
  const dayTxs=db.transactions.filter(t=>t.date===dateStr);
  const dayPlanned=db.planned.filter(p=>p.date===dateStr);
  const todayStr=today();

  // Payables: only show as upcoming if this date is an UNPAID due date
  const dayPayables=[];
  db.payables.filter(p=>p.status==='active'&&p.dueDay&&p.monthlyPayment>0).forEach(py=>{
    try {
      const sched=generatePayableSchedule(py);
      const thisEntry=sched.find(s=>s.date===dateStr&&(s.status==='overdue'||s.status==='current'||s.status==='upcoming'));
      if(thisEntry) dayPayables.push({py,entry:thisEntry});
    } catch(e){}
  });

  // Recurring: only show if this date has an upcoming/missed (not yet applied) occurrence
  const dayRecurring=[];
  db.recurring.filter(r=>r.status==='active').forEach(r=>{
    try {
      const sched=generateRecurringSchedule(r);
      const thisEntry=sched.find(s=>s.date===dateStr&&(s.status==='upcoming'||s.status==='current'||s.status==='missed'));
      if(thisEntry) dayRecurring.push({r,entry:thisEntry});
    } catch(e){}
  });

  // Goals with target date matching
  const dayGoals=db.goals.filter(g=>g.targetDate===dateStr&&g.status!=='achieved');

  if(!dayTxs.length&&!dayPlanned.length&&!dayPayables.length&&!dayRecurring.length&&!dayGoals.length){
    showToast('No activity on '+fmtDate(dateStr),'info');return;
  }
  const label=fmtDate(dateStr);
  let html=`<div style="font-size:13px;font-weight:700;color:var(--accent);margin-bottom:10px">📅 ${label}</div>`;

  // Payables due (unpaid only)
  if(dayPayables.length){
    html+=`<div style="font-size:10px;font-weight:700;color:var(--amber);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px">💳 Debts Due (${dayPayables.length})</div>`;
    dayPayables.forEach(({py,entry})=>{
      const acc=py.linkedAccount?db.accounts.find(a=>a.id===py.linkedAccount):null;
      const isOverdue=entry.status==='overdue';
      const isCurrent=entry.status==='current';
      const isUpcomingPay=entry.status==='upcoming';
      const bg=isOverdue?'var(--rose-bg)':isCurrent?'var(--amber-bg)':'var(--blue-bg)';
      const border=isOverdue?'rgba(225,29,72,.2)':isCurrent?'rgba(245,158,11,.2)':'rgba(59,130,246,.15)';
      const statusBadge=isOverdue
        ?`<span style="font-size:9px;font-weight:700;color:var(--rose)">⚠ OVERDUE</span>`
        :isCurrent
          ?`<span style="font-size:9px;font-weight:700;color:var(--amber)">⏰ DUE TODAY</span>`
          :`<span style="font-size:9px;font-weight:700;color:var(--blue)">📅 UPCOMING — ${fmtDate(entry.date)}</span>`;
      html+=`<div style="display:flex;justify-content:space-between;align-items:center;padding:9px 10px;border-radius:10px;background:${bg};border:1px solid ${border};margin-bottom:6px" onclick="closeModal('modal-day-detail');setTimeout(()=>openPayableSchedule('${py.id}'),100)">
        <div>
          <div style="font-size:13px;font-weight:700">💳 ${esc(py.name)}</div>
          <div style="font-size:10px;color:var(--text3);margin-top:2px">${PAYABLE_TYPES[py.type]||py.type}${acc?' · '+acc.name:''}</div>
          <div style="margin-top:3px">${statusBadge} <span style="font-size:10px;color:var(--text3)">Remaining: ${fmt(py.remaining||0)}</span></div>
        </div>
        <div>
          <div style="font-family:var(--mono);font-size:14px;font-weight:700;color:var(--expense)">-${fmt(py.monthlyPayment)}</div>
          <div style="font-size:9px;color:var(--text3);text-align:right;margin-top:2px">tap to pay</div>
        </div>
      </div>`;
    });
  }

  // Planned activities — exclude payable-linked items already shown in PAYABLES DUE above
  const filteredPlanned = dayPlanned.filter(p => !p.payableId);
  if(filteredPlanned.length){
    html+=`<div style="font-size:10px;font-weight:700;color:var(--text2);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;margin-top:${dayPayables.length?'10px':'0'}">📅 Planned (${filteredPlanned.length})</div>`;
    filteredPlanned.forEach(p=>{
      const tc=p.type==='expense'?'var(--expense)':p.type==='income'?'var(--income)':'var(--transfer)';
      const acc=db.accounts.find(a=>a.id===p.accountId);
      const statusColor=p.date<todayStr?'var(--rose)':p.date===todayStr?'var(--amber)':'var(--blue)';
      const statusLabel=p.date<todayStr?'OVERDUE':p.date===todayStr?'TODAY':'UPCOMING';
      const payable=p.payableId?db.payables.find(py=>py.id===p.payableId):null;
      const nameToShow=payable?payable.name:(p.desc||p.category.replace(/^\S+\s/,''));
      html+=`<div style="display:flex;justify-content:space-between;align-items:center;padding:9px 10px;border-radius:10px;background:var(--bg3);border:1px solid var(--border);margin-bottom:6px;cursor:pointer" onclick="closeModal('modal-day-detail');setTimeout(()=>{ showScreen('planned'); },50)">
        <div>
          <div style="font-size:13px;font-weight:700">${p.category.split(' ')[0]} ${nameToShow}</div>
          <div style="font-size:10px;color:var(--text3);margin-top:2px">${p.category.replace(/^\S+\s/,'')}${acc?' · '+acc.name:''}</div>
          ${p.desc&&!payable?`<div style="font-size:10px;color:var(--text3)">${esc(p.desc)}</div>`:''}
          <span style="font-size:9px;font-weight:700;color:${statusColor};background:${p.date<todayStr?'var(--rose-bg)':p.date===todayStr?'var(--amber-bg)':'var(--blue-bg)'};padding:1px 6px;border-radius:4px">${statusLabel}</span>
        </div>
        <div style="font-family:var(--mono);font-size:14px;font-weight:700;color:${tc}">${fmt(p.amount)}</div>
      </div>`;
    });
  }

  // Upcoming/missed recurring (not yet applied)
  if(dayRecurring.length){
    html+=`<div style="font-size:10px;font-weight:700;color:var(--violet);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;margin-top:10px">🔄 Recurring (${dayRecurring.length})</div>`;
    dayRecurring.forEach(({r,entry})=>{
      const tc=r.type==='expense'?'var(--expense)':'var(--income)';
      const acc=db.accounts.find(a=>a.id===r.accountId);
      const isMissed=entry.status==='missed';
      const bg=isMissed?'var(--rose-bg)':'var(--violet-bg)';
      const border=isMissed?'rgba(225,29,72,.2)':'rgba(20,184,166,.2)';
      const badge=isMissed?`<span style="font-size:9px;font-weight:700;color:var(--rose)">⚠ MISSED</span>`:`<span style="font-size:9px;font-weight:700;color:var(--violet)">🔄 ${entry.status==='current'?'TODAY':'UPCOMING'}</span>`;
      html+=`<div style="display:flex;justify-content:space-between;align-items:center;padding:9px 10px;border-radius:10px;background:${bg};border:1px solid ${border};margin-bottom:6px" onclick="closeModal('modal-day-detail');setTimeout(()=>openRecurringSchedule('${r.id}'),100)">
        <div>
          <div style="font-size:13px;font-weight:700">🔄 ${esc(r.name)}</div>
          <div style="font-size:10px;color:var(--text3);margin-top:2px">${r.category.replace(/^\S+\s/,'')}${acc?' · '+acc.name:''} · ${RECUR_FREQ_LABELS[r.frequency]}</div>
          <div style="margin-top:3px">${badge}</div>
        </div>
        <div style="font-family:var(--mono);font-size:14px;font-weight:700;color:${tc}">${r.type==='expense'?'-':'+'}${fmt(r.amount)}</div>
      </div>`;
    });
  }

  // Goals reaching target
  if(dayGoals.length){
    html+=`<div style="font-size:10px;font-weight:700;color:var(--emerald);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:6px;margin-top:10px">🎯 Goal Deadline (${dayGoals.length})</div>`;
    dayGoals.forEach(g=>{
      const pct=Math.min(100,(g.saved/g.target)*100);
      html+=`<div style="padding:9px 10px;border-radius:10px;background:var(--emerald-bg);border:1px solid rgba(16,185,129,.2);margin-bottom:6px">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <div style="font-size:13px;font-weight:700">${g.emoji||'🎯'} ${esc(g.name)}</div>
          <div style="font-size:11px;font-weight:700;color:var(--emerald)">${pct.toFixed(0)}%</div>
        </div>
        <div style="font-size:10px;color:var(--text3);margin-top:2px">${fmt(g.saved)} saved of ${fmt(g.target)} target</div>
        <div style="background:var(--bg3);border-radius:99px;height:3px;margin-top:5px;overflow:hidden"><div style="width:${pct.toFixed(1)}%;height:100%;background:var(--emerald);border-radius:99px"></div></div>
      </div>`;
    });
  }

  // Transactions (paid payables + applied recurring appear here as expenses/income naturally)
  if(dayTxs.length){
    html+=`<div style="font-size:10px;font-weight:700;color:var(--text2);text-transform:uppercase;letter-spacing:0.5px;margin:${(dayPlanned.length||dayPayables.length||dayRecurring.length||dayGoals.length)?'10px 0 6px':'0 0 6px'}">📊 Transactions (${dayTxs.length})</div>`;
    dayTxs.forEach(tx=>{
      const sign=tx.type==='expense'?'-':'+';
      const tc=tx.type==='expense'?'var(--expense)':tx.type==='income'?'var(--income)':'var(--transfer)';
      const acc=db.accounts.find(a=>a.id===tx.accountId);
      html+=`<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border);cursor:pointer" onclick="closeModal('modal-day-detail');viewTx('${tx.id}')">
        <div>
          <div style="font-size:12px;font-weight:600">${tx.category.split(' ')[0]} ${tx.category.replace(/^\S+\s/,'')}</div>
          ${(tx.desc||acc)?`<div style="font-size:10px;color:var(--text3)">${acc?acc.name:''}${tx.desc?' · '+tx.desc:''}</div>`:''}
        </div>
        <div style="font-family:var(--mono);font-size:13px;font-weight:700;color:${tc}">${sign}${fmt(tx.amount)}</div>
      </div>`;
    });
  }
  document.getElementById('day-detail-modal-content').innerHTML=html;
  openModal('modal-day-detail');
}


