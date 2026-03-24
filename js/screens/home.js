// ── Greeting: one subtle label line, zero extra space ─────────────────────────
function _renderGreeting() {
  const labelEl = document.getElementById('v5-greeting-text');
  if (!labelEl) return;

  // Name from onboarding
  const profile   = db.settings?.userProfile;
  const firstName = profile?.name ? profile.name.split(' ')[0] : null;

  // This-month savings stat (only when not in privacy mode)
  let statPart = '';
  if (!priv.homeTotal && !priv.homeSummary) {
    const now = new Date();
    const ms  = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const txs = (db.transactions || []).filter(t => t.date >= ms && t.type !== 'transfer');
    const inc = txs.filter(t => t.type === 'income').reduce((s, t)  => s + (t.amount || 0), 0);
    const exp = txs.filter(t => t.type === 'expense').reduce((s, t) => s + (t.amount || 0), 0);
    const saved = inc - exp;
    if (txs.length > 0 && saved > 0) {
      statPart = `<span style="color:var(--border);margin:0 5px">·</span>` +
                 `<span style="color:var(--emerald)">✦ Saved ${fmtK(saved)}</span>`;
    }
  }

  // Build label: "Hi Nicole  ·  Saved ₱32K" or just "Net Worth"
  if (firstName) {
    labelEl.innerHTML =
      `Hi, ${esc(firstName)}` + statPart;
  } else {
    labelEl.innerHTML = `Net Worth` + statPart;
  }
}

// ===== RENDER HOME =====
function renderHome(){
  const style = db.settings.appStyle || 'classic';
  const homeEl = document.getElementById('screen-home');
  if(homeEl) homeEl.setAttribute('data-style', style);

  const total=db.accounts.reduce((s,a)=>s+a.balance,0);
  const pTxs=filterByPeriod(db.transactions,currentPeriod);
  const income=pTxs.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
  const expense=pTxs.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);

  // Render greeting regardless of style (it self-hides in old mode via CSS)
  _renderGreeting();

  if(style === 'old'){
    // ── OLD STYLE ──
    const heroEl=document.getElementById('old-hero-balance');
    if(heroEl){
      if(priv.homeTotal){heroEl.innerHTML='<span class="hidden-amount" style="font-size:34px">••••</span>';heroEl.className='hbc-amount';}
      else{heroEl.textContent=fmt(total);heroEl.className='hbc-amount'+(total<0?' negative':'');}
    }
    const dateEl=document.getElementById('old-hero-date');
    if(dateEl)dateEl.textContent=new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'});
    const incEl=document.getElementById('old-hbc-income');const expEl=document.getElementById('old-hbc-expense');
    if(incEl)incEl.innerHTML=priv.homeSummary?'<span class="hidden-amount">••••</span>':fmt(income);
    if(expEl)expEl.innerHTML=priv.homeSummary?'<span class="hidden-amount">••••</span>':fmt(expense);
    // Show old accounts header
    const oldAccHdr=document.getElementById('old-accounts-header');if(oldAccHdr)oldAccHdr.style.display='';
    // Old chips
    const oldChips=document.getElementById('old-accounts-chips');
    if(oldChips){
      if(!db.accounts.length){
        oldChips.innerHTML=`<div class="acc-chip" onclick="openAddAccount()" style="border-style:dashed;text-align:center;min-width:120px;justify-content:center;display:flex;flex-direction:column;align-items:center"><div style="font-size:24px;margin-bottom:6px">➕</div><div class="acc-chip-name">Add Account</div></div>`;
      }else{
        oldChips.innerHTML=db.accounts.map(a=>{
          const balDisplay=priv.chips?'<span class="hidden-amount">••••</span>':fmt(a.balance);
          const balColor=(!priv.chips&&a.balance<0)?'var(--danger)':a.color||'var(--accent2)';
          return`<div class="acc-chip" onclick="openAccountDetail('${a.id}')"><div class="acc-chip-icon">${ACC_ICONS[a.type]}</div><div class="acc-chip-name">${esc(a.name)}</div><div class="acc-chip-type">${a.type}</div><div class="acc-chip-bal" style="color:${balColor}">${balDisplay}</div></div>`;
        }).join('');
      }
    }
    // Sync old period buttons
    document.querySelectorAll('.hbc-period-btn').forEach(b=>b.classList.remove('active'));
    const periodMap2={daily:0,weekly:1,monthly:2,yearly:3};
    const oldBtns=document.querySelectorAll('.hbc-period-btn');
    if(oldBtns[periodMap2[currentPeriod]??2])oldBtns[periodMap2[currentPeriod]??2].classList.add('active');
  } else {
    // ── CLASSIC STYLE ──
    const heroEl=document.getElementById('hero-balance');
    if(heroEl){
      if(priv.homeTotal){heroEl.innerHTML='<span class="hidden-amount" style="font-size:34px">••••</span>';heroEl.className='v5-nw-amount';}
      else{heroEl.textContent=fmt(total);heroEl.className='v5-nw-amount'+(total<0?' negative':'');}
    }
    const incEl2=document.getElementById('hbc-income');const expEl2=document.getElementById('hbc-expense');
    if(incEl2)incEl2.innerHTML=priv.homeSummary?'<span class="hidden-amount">••••</span>':fmt(income);
    if(expEl2)expEl2.innerHTML=priv.homeSummary?'<span class="hidden-amount">••••</span>':fmt(expense);
    // v5 account gradient cards
    const chips=document.getElementById('accounts-chips');
    if(chips){
      if(!db.accounts.length){
        chips.innerHTML=`<div class="v5-acc-add" onclick="openAddAccount()"><div style="font-size:28px">➕</div><div style="font-size:11px;font-weight:600">Add Account</div></div>`;
      }else{
        chips.innerHTML=db.accounts.map(a=>{
          const balDisplay=priv.chips?'<span class="hidden-amount">••••</span>':fmt(a.balance);
          const grad=getCardGradient(a.color||'#7c83fd');
          const maskedNum=a.accountNumber?'••••'+a.accountNumber.replace(/\s/g,'').slice(-4):'';
          const logoHtml=`<div class="v5-acc-logo" style="color:${a.color||'#7c83fd'}">${accIconSvg(a.type,a.color||'#7c83fd')}</div>`;
          return`<div class="v5-acc-card" style="background:linear-gradient(${grad})" onclick="openAccountDetail('${a.id}')"><div class="v5-acc-card-top">${logoHtml}<div style="text-align:right"><div class="v5-acc-name">${esc(a.name)}</div><div class="v5-acc-type-badge">${a.type}</div></div></div><div><div class="v5-acc-balance">${balDisplay}</div>${maskedNum?`<div class="v5-acc-number">${maskedNum}</div>`:''}</div></div>`;
        }).join('')+`<div class="v5-acc-add" onclick="openAddAccount()"><div style="font-size:22px">➕</div><div style="font-size:10px;font-weight:600">Add</div></div>`;
      }
    }
    // Sync v5 time filter
    document.querySelectorAll('.v5-tf-btn').forEach(b=>b.classList.remove('active'));
    const periodMap={daily:0,weekly:1,monthly:2,yearly:3};
    const tfBtns=document.querySelectorAll('.v5-tf-btn');
    if(tfBtns[periodMap[currentPeriod]??2])tfBtns[periodMap[currentPeriod]??2].classList.add('active');
  }

  // Recent transactions — always rendered
  const recentEl=document.getElementById('recent-tx-list');
  if(recentEl){
    const recent=db.transactions.slice(0,7);
    if(!recent.length){
      recentEl.innerHTML='<div class="empty"><div class="empty-icon">📭</div><p>No transactions yet.<br>Tap ➕ to add one!</p></div>';
    }else{
      recentEl.innerHTML=recent.map(tx=>{
        const acc=db.accounts.find(a=>a.id===tx.accountId);
        const sign=tx.type==='expense'?'-':tx.type==='income'?'+':'⇄';
        const amtDisplay=priv.transactions?'<span class="hidden-amount">••••</span>':`${sign}${fmt(tx.amount)}`;
        const recurIcon=tx.recurringId?`<svg class="tx-recur-icon" xmlns="http://www.w3.org/2000/svg" width="11" height="11" fill="none" viewBox="0 0 24 24" stroke-width="2.2" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"/></svg> `:'';
        const catIcon=tx.category.split(' ')[0];
        const catName=tx.category.replace(/^\S+\s/,'');
        const heroIc=getHeroIcon(tx.category,tx.type);
        return`<div class="tx-feed-item" onclick="viewTx('${tx.id}')"><div class="tx-feed-icon ${tx.type}">${heroIc}</div><div class="tx-feed-info"><div class="tx-feed-cat">${recurIcon}${tx.desc||catName}</div><div class="tx-feed-meta">${catName}${acc?' · '+acc.name:''}</div></div><div class="tx-feed-right"><div class="tx-feed-amt ${tx.type}">${amtDisplay}</div><div class="tx-feed-date">${tx.date}</div></div></div>`;
      }).join('');
    }
  }

  updateEyeBtn();
  renderBudgetHomePanel();
  renderHomePayableAlerts();
  renderSmartAlerts();
  renderCashFlow();
  renderHomeMiniReport();
  renderHomeMiniCal();
  _applyHomeWidgetVisibility();
}


// ── Helper: check if a single-month payable's current due month is already paid ──
function isCurrentMonthPaid(py) {
  if (!py.singleMonthOnly || !py.payments || !py.payments.length) return false;
  const now = new Date();
  // Build coveredMonths from payments (same logic as generatePayableSchedule)
  const coveredMonths = new Set();
  (py.payments || []).forEach(pay => {
    const months = pay.months || 1;
    const payDate = new Date(pay.date + 'T00:00:00');
    let dueMo = new Date(payDate.getFullYear(), payDate.getMonth(), py.dueDay);
    if (dueMo < payDate) dueMo = new Date(payDate.getFullYear(), payDate.getMonth() + 1, py.dueDay);
    for (let m = 0; m < months; m++) {
      const d = new Date(dueMo.getFullYear(), dueMo.getMonth() + m, py.dueDay);
      coveredMonths.add(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'));
    }
  });
  // Next due date from now
  let dueDate = new Date(now.getFullYear(), now.getMonth(), py.dueDay);
  if (dueDate < now) dueDate = new Date(now.getFullYear(), now.getMonth() + 1, py.dueDay);
  const dueMonthKey = dueDate.getFullYear() + '-' + String(dueDate.getMonth() + 1).padStart(2, '0');
  return coveredMonths.has(dueMonthKey);
}

function renderHomePayableAlerts(){ /* removed — covered by notification bell */ }

function setHomePeriod(p,btn){
  currentPeriod=p;
  document.querySelectorAll('.hbc-period-btn,.v5-tf-btn').forEach(b=>b.classList.remove('active'));
  if(btn)btn.classList.add('active');
  renderHome();
}


// ── Home amount rollup animation (wraps renderHome defined above) ─────────────
(function() {
  const _orig = renderHome;
  renderHome = function() {
    _orig.apply(this, arguments);
    if ((db.settings && db.settings.appStyle) === 'old') return;
    const heroEl = document.getElementById('hero-balance');
    const incEl  = document.getElementById('hbc-income');
    const expEl  = document.getElementById('hbc-expense');
    requestAnimationFrame(() => {
      const heroVal = heroEl?.textContent?.trim();
      const incVal  = incEl?.textContent?.trim();
      const expVal  = expEl?.textContent?.trim();
      if (heroVal && heroVal !== '₱0' && !heroEl.querySelector?.('.hidden-amount')) _animateCounter(heroEl, heroVal, 900);
      if (incVal  && incVal  !== '₱0' && !incEl.querySelector?.('.hidden-amount'))  _animateCounter(incEl,  incVal,  700);
      if (expVal  && expVal  !== '₱0' && !expEl.querySelector?.('.hidden-amount'))  _animateCounter(expEl,  expVal,  700);
    });
  };
})();// ── Greeting replaces "Net Worth" label — one line, no extra block ────────────
function _renderGreeting() {
  const labelEl = document.getElementById('v5-greeting-text');
  const badgeEl = document.getElementById('v5-greeting-badge');
  if (!labelEl) return;

  // ── Greeting text replaces the "Net Worth" label ─────────────────────────
  const hour      = new Date().getHours();
  const timeWord  = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
  const profile   = db.settings?.userProfile;
  const firstName = profile?.name ? profile.name.split(' ')[0] : null;
  const greet     = firstName ? `Good ${timeWord}, ${firstName}` : `Good ${timeWord}`;

  // Label shows greeting when classic style, "Net Worth" as fallback for old style
  const style = db.settings?.appStyle || 'classic';
  labelEl.textContent = style === 'old' ? 'Net Worth' : greet;

  // ── Badge: compact, positive, sits between amount and stat cards ──────────
  if (!badgeEl) return;

  const now = new Date();
  const ms  = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
  const me  = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
  const txs = (db.transactions || []).filter(t => t.date >= ms && t.date <= me && t.type !== 'transfer');

  if (priv.homeTotal || priv.homeSummary || txs.length === 0 || style === 'old') {
    badgeEl.style.display = 'none';
    return;
  }

  const inc   = txs.filter(t => t.type === 'income').reduce((s, t) => s + (t.amount || 0), 0);
  const exp   = txs.filter(t => t.type === 'expense').reduce((s, t) => s + (t.amount || 0), 0);
  const saved = inc - exp;

  badgeEl.style.display = 'inline-flex';
  if (saved > 0) {
    badgeEl.className = 'v5-greeting-badge';
    badgeEl.innerHTML = `✦ Saved ${fmt(saved)} this month`;
  } else if (inc === 0 && exp > 0) {
    badgeEl.className = 'v5-greeting-badge nudge';
    badgeEl.innerHTML = `${txs.length} transaction${txs.length > 1 ? 's' : ''} tracked this month`;
  } else {
    badgeEl.className = 'v5-greeting-badge nudge';
    badgeEl.innerHTML = `Tracking ${fmt(exp)} in expenses`;
  }
}

// ===== RENDER HOME =====
function renderHome(){
  const style = db.settings.appStyle || 'classic';
  const homeEl = document.getElementById('screen-home');
  if(homeEl) homeEl.setAttribute('data-style', style);

  const total=db.accounts.reduce((s,a)=>s+a.balance,0);
  const pTxs=filterByPeriod(db.transactions,currentPeriod);
  const income=pTxs.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
  const expense=pTxs.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);

  // Render greeting regardless of style (it self-hides in old mode via CSS)
  _renderGreeting();

  if(style === 'old'){
    // ── OLD STYLE ──
    const heroEl=document.getElementById('old-hero-balance');
    if(heroEl){
      if(priv.homeTotal){heroEl.innerHTML='<span class="hidden-amount" style="font-size:34px">••••</span>';heroEl.className='hbc-amount';}
      else{heroEl.textContent=fmt(total);heroEl.className='hbc-amount'+(total<0?' negative':'');}
    }
    const dateEl=document.getElementById('old-hero-date');
    if(dateEl)dateEl.textContent=new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'});
    const incEl=document.getElementById('old-hbc-income');const expEl=document.getElementById('old-hbc-expense');
    if(incEl)incEl.innerHTML=priv.homeSummary?'<span class="hidden-amount">••••</span>':fmt(income);
    if(expEl)expEl.innerHTML=priv.homeSummary?'<span class="hidden-amount">••••</span>':fmt(expense);
    // Show old accounts header
    const oldAccHdr=document.getElementById('old-accounts-header');if(oldAccHdr)oldAccHdr.style.display='';
    // Old chips
    const oldChips=document.getElementById('old-accounts-chips');
    if(oldChips){
      if(!db.accounts.length){
        oldChips.innerHTML=`<div class="acc-chip" onclick="openAddAccount()" style="border-style:dashed;text-align:center;min-width:120px;justify-content:center;display:flex;flex-direction:column;align-items:center"><div style="font-size:24px;margin-bottom:6px">➕</div><div class="acc-chip-name">Add Account</div></div>`;
      }else{
        oldChips.innerHTML=db.accounts.map(a=>{
          const balDisplay=priv.chips?'<span class="hidden-amount">••••</span>':fmt(a.balance);
          const balColor=(!priv.chips&&a.balance<0)?'var(--danger)':a.color||'var(--accent2)';
          return`<div class="acc-chip" onclick="openAccountDetail('${a.id}')"><div class="acc-chip-icon">${ACC_ICONS[a.type]}</div><div class="acc-chip-name">${esc(a.name)}</div><div class="acc-chip-type">${a.type}</div><div class="acc-chip-bal" style="color:${balColor}">${balDisplay}</div></div>`;
        }).join('');
      }
    }
    // Sync old period buttons
    document.querySelectorAll('.hbc-period-btn').forEach(b=>b.classList.remove('active'));
    const periodMap2={daily:0,weekly:1,monthly:2,yearly:3};
    const oldBtns=document.querySelectorAll('.hbc-period-btn');
    if(oldBtns[periodMap2[currentPeriod]??2])oldBtns[periodMap2[currentPeriod]??2].classList.add('active');
  } else {
    // ── CLASSIC STYLE ──
    const heroEl=document.getElementById('hero-balance');
    if(heroEl){
      if(priv.homeTotal){heroEl.innerHTML='<span class="hidden-amount" style="font-size:34px">••••</span>';heroEl.className='v5-nw-amount';}
      else{heroEl.textContent=fmt(total);heroEl.className='v5-nw-amount'+(total<0?' negative':'');}
    }
    const incEl2=document.getElementById('hbc-income');const expEl2=document.getElementById('hbc-expense');
    if(incEl2)incEl2.innerHTML=priv.homeSummary?'<span class="hidden-amount">••••</span>':fmt(income);
    if(expEl2)expEl2.innerHTML=priv.homeSummary?'<span class="hidden-amount">••••</span>':fmt(expense);
    // v5 account gradient cards
    const chips=document.getElementById('accounts-chips');
    if(chips){
      if(!db.accounts.length){
        chips.innerHTML=`<div class="v5-acc-add" onclick="openAddAccount()"><div style="font-size:28px">➕</div><div style="font-size:11px;font-weight:600">Add Account</div></div>`;
      }else{
        chips.innerHTML=db.accounts.map(a=>{
          const balDisplay=priv.chips?'<span class="hidden-amount">••••</span>':fmt(a.balance);
          const grad=getCardGradient(a.color||'#7c83fd');
          const maskedNum=a.accountNumber?'••••'+a.accountNumber.replace(/\s/g,'').slice(-4):'';
          const logoHtml=`<div class="v5-acc-logo" style="color:${a.color||'#7c83fd'}">${accIconSvg(a.type,a.color||'#7c83fd')}</div>`;
          return`<div class="v5-acc-card" style="background:linear-gradient(${grad})" onclick="openAccountDetail('${a.id}')"><div class="v5-acc-card-top">${logoHtml}<div style="text-align:right"><div class="v5-acc-name">${esc(a.name)}</div><div class="v5-acc-type-badge">${a.type}</div></div></div><div><div class="v5-acc-balance">${balDisplay}</div>${maskedNum?`<div class="v5-acc-number">${maskedNum}</div>`:''}</div></div>`;
        }).join('')+`<div class="v5-acc-add" onclick="openAddAccount()"><div style="font-size:22px">➕</div><div style="font-size:10px;font-weight:600">Add</div></div>`;
      }
    }
    // Sync v5 time filter
    document.querySelectorAll('.v5-tf-btn').forEach(b=>b.classList.remove('active'));
    const periodMap={daily:0,weekly:1,monthly:2,yearly:3};
    const tfBtns=document.querySelectorAll('.v5-tf-btn');
    if(tfBtns[periodMap[currentPeriod]??2])tfBtns[periodMap[currentPeriod]??2].classList.add('active');
  }

  // Recent transactions — always rendered
  const recentEl=document.getElementById('recent-tx-list');
  if(recentEl){
    const recent=db.transactions.slice(0,7);
    if(!recent.length){
      recentEl.innerHTML='<div class="empty"><div class="empty-icon">📭</div><p>No transactions yet.<br>Tap ➕ to add one!</p></div>';
    }else{
      recentEl.innerHTML=recent.map(tx=>{
        const acc=db.accounts.find(a=>a.id===tx.accountId);
        const sign=tx.type==='expense'?'-':tx.type==='income'?'+':'⇄';
        const amtDisplay=priv.transactions?'<span class="hidden-amount">••••</span>':`${sign}${fmt(tx.amount)}`;
        const recurIcon=tx.recurringId?`<svg class="tx-recur-icon" xmlns="http://www.w3.org/2000/svg" width="11" height="11" fill="none" viewBox="0 0 24 24" stroke-width="2.2" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"/></svg> `:'';
        const catIcon=tx.category.split(' ')[0];
        const catName=tx.category.replace(/^\S+\s/,'');
        const heroIc=getHeroIcon(tx.category,tx.type);
        return`<div class="tx-feed-item" onclick="viewTx('${tx.id}')"><div class="tx-feed-icon ${tx.type}">${heroIc}</div><div class="tx-feed-info"><div class="tx-feed-cat">${recurIcon}${tx.desc||catName}</div><div class="tx-feed-meta">${catName}${acc?' · '+acc.name:''}</div></div><div class="tx-feed-right"><div class="tx-feed-amt ${tx.type}">${amtDisplay}</div><div class="tx-feed-date">${tx.date}</div></div></div>`;
      }).join('');
    }
  }

  updateEyeBtn();
  renderBudgetHomePanel();
  renderHomePayableAlerts();
  renderSmartAlerts();
  renderCashFlow();
  renderHomeMiniReport();
  renderHomeMiniCal();
  _applyHomeWidgetVisibility();
}


// ── Helper: check if a single-month payable's current due month is already paid ──
function isCurrentMonthPaid(py) {
  if (!py.singleMonthOnly || !py.payments || !py.payments.length) return false;
  const now = new Date();
  // Build coveredMonths from payments (same logic as generatePayableSchedule)
  const coveredMonths = new Set();
  (py.payments || []).forEach(pay => {
    const months = pay.months || 1;
    const payDate = new Date(pay.date + 'T00:00:00');
    let dueMo = new Date(payDate.getFullYear(), payDate.getMonth(), py.dueDay);
    if (dueMo < payDate) dueMo = new Date(payDate.getFullYear(), payDate.getMonth() + 1, py.dueDay);
    for (let m = 0; m < months; m++) {
      const d = new Date(dueMo.getFullYear(), dueMo.getMonth() + m, py.dueDay);
      coveredMonths.add(d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'));
    }
  });
  // Next due date from now
  let dueDate = new Date(now.getFullYear(), now.getMonth(), py.dueDay);
  if (dueDate < now) dueDate = new Date(now.getFullYear(), now.getMonth() + 1, py.dueDay);
  const dueMonthKey = dueDate.getFullYear() + '-' + String(dueDate.getMonth() + 1).padStart(2, '0');
  return coveredMonths.has(dueMonthKey);
}

function renderHomePayableAlerts(){ /* removed — covered by notification bell */ }

function setHomePeriod(p,btn){
  currentPeriod=p;
  document.querySelectorAll('.hbc-period-btn,.v5-tf-btn').forEach(b=>b.classList.remove('active'));
  if(btn)btn.classList.add('active');
  renderHome();
}


// ── Home amount rollup animation (wraps renderHome defined above) ─────────────
(function() {
  const _orig = renderHome;
  renderHome = function() {
    _orig.apply(this, arguments);
    if ((db.settings && db.settings.appStyle) === 'old') return;
    const heroEl = document.getElementById('hero-balance');
    const incEl  = document.getElementById('hbc-income');
    const expEl  = document.getElementById('hbc-expense');
    requestAnimationFrame(() => {
      const heroVal = heroEl?.textContent?.trim();
      const incVal  = incEl?.textContent?.trim();
      const expVal  = expEl?.textContent?.trim();
      if (heroVal && heroVal !== '₱0' && !heroEl.querySelector?.('.hidden-amount')) _animateCounter(heroEl, heroVal, 900);
      if (incVal  && incVal  !== '₱0' && !incEl.querySelector?.('.hidden-amount'))  _animateCounter(incEl,  incVal,  700);
      if (expVal  && expVal  !== '₱0' && !expEl.querySelector?.('.hidden-amount'))  _animateCounter(expEl,  expVal,  700);
    });
  };
})();