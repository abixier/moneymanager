// ===== PERIOD SETTERS =====
function setPeriod(p,btn){currentPeriod=p;document.querySelectorAll('#home-period-tabs .period-tab').forEach(t=>t.classList.remove('active'));btn.classList.add('active');renderHome();}
function setTxPeriod(p,btn){
  currentTxPeriod=p;
  document.querySelectorAll('#tx-period-tabs .period-tab').forEach(t=>t.classList.remove('active'));
  if(btn) btn.classList.add('active');
  const rangeRow = document.getElementById('tx-date-range-row');
  if(p === 'custom'){
    if(rangeRow) rangeRow.style.display='flex';
    // Prefill today if empty
    const td = typeof today==='function' ? today() : new Date().toISOString().split('T')[0];
    const fromEl = document.getElementById('tx-date-from');
    const toEl   = document.getElementById('tx-date-to');
    if(fromEl && !fromEl.value) fromEl.value = td;
    if(toEl   && !toEl.value)   toEl.value   = td;
  } else {
    if(rangeRow) rangeRow.style.display='none';
    // Clear date inputs when switching away from custom
    const fromEl = document.getElementById('tx-date-from');
    const toEl   = document.getElementById('tx-date-to');
    if(fromEl) fromEl.value='';
    if(toEl)   toEl.value='';
    renderTransactions();
  }
}
function setReportPeriod(p,btn){currentReportPeriod=p;document.querySelectorAll('#report-period-tabs .period-tab').forEach(t=>t.classList.remove('active'));btn.classList.add('active');renderReports();}

function setAllReportsPeriod(p, btn) {
  currentReportPeriod = p;
  currentBudgetReportPeriod = p;
  currentIncomeReportPeriod = p;
  document.querySelectorAll('.rpt-period-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  // Re-render whichever tab is active
  const activeTab = document.querySelector('.rpt-tab.active');
  if (activeTab) {
    const tabId = activeTab.id?.replace('rtab-', '');
    if (tabId === 'cashflow') renderCashflowReport();
    else if (tabId === 'overview') renderReports();
    else if (tabId === 'income') renderIncomeReport();
    else if (tabId === 'budget') renderBudgetReport();
  }
  // Also update the subtitle label to reflect selected period
  const periodLabels = { daily: 'Today', weekly: 'This Week', monthly: 'This Month', yearly: 'This Year' };
  const lbl = document.getElementById('rpt-month-year-label');
  if (lbl) lbl.textContent = periodLabels[p] || '';
}
let currentBudgetReportPeriod='monthly';
let currentIncomeReportPeriod='monthly';
function setBudgetReportPeriod(p,btn){
  currentBudgetReportPeriod=p;
  document.querySelectorAll('#budget-report-period-tabs .period-tab').forEach(t=>t.classList.remove('active'));
  if(btn)btn.classList.add('active');
  renderBudgetReport();
}
function setIncomeReportPeriod(p,btn){
  currentIncomeReportPeriod=p;
  document.querySelectorAll('#income-report-period-tabs .period-tab').forEach(t=>t.classList.remove('active'));
  if(btn)btn.classList.add('active');
  renderIncomeReport();
}

// ===== SETTINGS =====
function openCurrencySettings(){document.getElementById('currency-select').value=db.settings.currency||'₱|PHP';openModal('modal-currency');}
function _initSettingsAppStyle(){
  const style = db.settings.appStyle || 'classic';
  document.querySelectorAll('.style-option-btn').forEach(b=>b.classList.remove('active'));
  const activeBtn = document.getElementById('style-btn-'+style);
  if(activeBtn) activeBtn.classList.add('active');
  const lbl = document.getElementById('app-style-label');
  if(lbl) lbl.textContent = style==='classic' ? 'Classic Style' : 'Old Style';
  // Show/hide widget settings (only for classic mode)
  const ws = document.getElementById('home-widget-settings');
  if(ws) ws.style.display = style==='classic' ? '' : 'none';
  // Render widget toggle states
  _renderHomeWidgetToggles();
}

function updateEyeBtn(){
  const allHidden=priv.homeTotal&&priv.homeSummary&&priv.chips&&priv.cards&&priv.accounts&&priv.transactions;
  const btn=document.getElementById('global-eye-btn');
  if(!btn) return;
  const eyeOpen = `<span class="hico"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"/></svg></span>`;
  const eyeClosed = `<span class="hico"><svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M3.98 8.223A10.477 10.477 0 0 0 1.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.451 10.451 0 0 1 12 4.5c4.756 0 8.773 3.162 10.065 7.498a10.522 10.522 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88"/></svg></span>`;
  btn.innerHTML = allHidden ? eyeClosed : eyeOpen;
}

function setAppStyle(style, btn){
  db.settings.appStyle = style;
  saveDB();
  document.querySelectorAll('.style-option-btn').forEach(b=>b.classList.remove('active'));
  if(btn) btn.classList.add('active');
  const lbl = document.getElementById('app-style-label');
  if(lbl) lbl.textContent = style==='classic' ? 'Classic Style' : 'Old Style';

  // Show/hide widget settings section (only relevant in classic mode)
  const widgetSection = document.getElementById('home-widget-settings');
  if(widgetSection) widgetSection.style.display = style==='classic' ? '' : 'none';

  // Swap the home screen layout
  _applyHomeStyle(style);
  showToast(style==='classic' ? '✨ Switched to Classic Style' : '📱 Switched to Old Style');
}

function _applyHomeStyle(style){
  const homeEl = document.getElementById('screen-home');
  if(!homeEl) return;
  if(style==='old'){
    // Restore original layout: header with logo, hero card, add CTA, old quick actions, chips
    homeEl.setAttribute('data-style','old');
  } else {
    homeEl.setAttribute('data-style','classic');
  }
  renderHome();
}

function _applyHomeWidgetVisibility(){
  const style = db.settings.appStyle || 'classic';
  // In old style all widgets are always visible
  if(style === 'old'){
    ['cashflow','miniReport','calendar','budgetPanel'].forEach(k=>{
      const el = document.getElementById('widget-'+k);
      if(el) el.style.display = '';
    });
    return;
  }
  // Classic style: controlled by homeWidgets settings
  const w = getHomeWidgets();
  const map = {cashflow:'showCashflow', miniReport:'showMiniReport', calendar:'showCalendar', budgetPanel:'showBudgetPanel'};
  Object.entries(map).forEach(([k,setting])=>{
    const el = document.getElementById('widget-'+k);
    if(el) el.style.display = w[setting] ? '' : 'none';
  });
}
function saveCurrency(){db.settings.currency=document.getElementById('currency-select').value;const label=document.querySelector(`#currency-select option[value="${db.settings.currency}"]`)?.textContent||'';document.getElementById('currency-display').textContent=label;saveDB();closeModal('modal-currency');renderHome();renderAccountsScreen();showToast('Currency updated!');}

/* ── Decimal / Rounding Settings ────────────────────────────────────────────── */

function openDecimalSettings() {
  const cfg = getCurrencyConfig();

  // Determine current choice
  let choice = 'nodp';
  if (cfg.enableDecimal) {
    choice = cfg.roundingPrecision === 3 ? 'dp3' : 'dp2';
  }
  _dpChoose(choice, /* noPreview */ true);
  _dpRound(cfg.roundingMode, /* noPreview */ true);
  _updateDecimalPreview();
  _refreshDecimalDisplay();
  openModal('modal-decimal-settings');
}

/* ── New choice/round helpers for redesigned UI ─── */
let _dpCurrentChoice = 'dp2';
let _dpCurrentMode   = 'HALF_UP';

function _dpChoose(choice, noPreview) {
  _dpCurrentChoice = choice;

  // Segmented control: white pill on selected, transparent on rest
  document.querySelectorAll('.dp-choice').forEach(el => {
    const active = el.dataset.choice === choice;
    el.style.background  = active ? 'var(--card)' : 'transparent';
    el.style.boxShadow   = active ? '0 1px 4px rgba(0,0,0,.18)' : 'none';
  });

  // Sync hidden inputs
  const toggleHidden = document.getElementById('decimal-toggle');
  const precHidden   = document.getElementById('decimal-precision-select');
  if (toggleHidden) toggleHidden.value = choice === 'nodp' ? 'false' : 'true';
  if (precHidden) {
    precHidden.value = choice === 'dp3' ? '3' : choice === 'dp2' ? '2' : '0';
  }

  if (!noPreview) _updateDecimalPreview();
}

function _dpToggleAdvanced() {
  const panel  = document.getElementById('dp-advanced-panel');
  const toggle = document.getElementById('dp-adv-toggle');
  if (!panel) return;
  const open = panel.style.display !== 'none';
  panel.style.display = open ? 'none' : '';
  if (toggle) toggle.textContent = open ? 'Advanced ›' : 'Advanced ↑';
}

function _dpRound(mode, noPreview) {
  _dpCurrentMode = mode;

  // Highlight selected rounding mode
  document.querySelectorAll('.dp-round-btn').forEach(el => {
    const active = el.dataset.mode === mode;
    el.style.borderColor = active ? 'var(--blue)' : 'var(--border)';
    el.style.background  = active ? 'var(--blue-bg)' : 'var(--card)';
  });

  // Sync hidden input
  const modeHidden = document.getElementById('decimal-rounding-mode');
  if (modeHidden) modeHidden.value = mode;

  if (!noPreview) _updateDecimalPreview();
}

function saveDecimalSettings() {
  const toggleHidden = document.getElementById('decimal-toggle');
  const precHidden   = document.getElementById('decimal-precision-select');
  const modeHidden   = document.getElementById('decimal-rounding-mode');

  const show = toggleHidden ? (toggleHidden.value === 'true') : true;
  const dp   = precHidden   ? parseInt(precHidden.value)      : 2;
  const mode = modeHidden   ? modeHidden.value                : 'HALF_UP';

  db.settings.showDecimals    = show;
  db.settings.decimalRounding = show ? (dp > 0 ? dp : 2) : 0;
  db.settings.roundingMode    = mode;

  saveDB();
  closeModal('modal-decimal-settings');

  // Update the settings row subtitle
  _refreshDecimalDisplay();

  // Re-render every screen that shows amounts
  renderHome();
  if (document.getElementById('screen-accounts')?.classList.contains('active'))   renderAccountsScreen();
  if (document.getElementById('screen-transactions')?.classList.contains('active')) renderTransactions();
  if (document.getElementById('screen-reports')?.classList.contains('active'))    renderReports();
  if (document.getElementById('screen-budget')?.classList.contains('active'))     renderBudget();

  const label = db.settings.showDecimals
    ? (db.settings.decimalRounding === 3 ? 'Showing cents (3 places)' : 'Showing cents')
    : 'Showing whole numbers';
  showToast(label + ' ✓', 'success');
}

function _updateDecimalPreview() {
  const choice = _dpCurrentChoice || 'dp2';
  const mode   = _dpCurrentMode   || 'HALF_UP';
  const show   = choice !== 'nodp';
  const dp     = choice === 'dp3' ? 3 : show ? 2 : 0;

  // Temporarily apply settings for preview
  const orig = { s: db.settings.showDecimals, d: db.settings.decimalRounding, m: db.settings.roundingMode };
  db.settings.showDecimals    = show;
  db.settings.decimalRounding = dp;
  db.settings.roundingMode    = mode;

  try {
    // Use real data if available, otherwise sensible sample
    const hasData = (db.accounts || []).length > 0;
    const netWorth = hasData
      ? (db.accounts || []).reduce((s, a) => s + (a.balance || 0), 0)
      : 48750.50;

    const nwEl = document.getElementById('dp-prev-networth');
    if (nwEl) {
      nwEl.textContent = fmt(netWorth);
      nwEl.style.color = netWorth < 0 ? 'var(--rose)' : 'var(--text)';
    }

    let inc = 55000, exp = 28585.75;
    if (hasData && (db.transactions || []).length > 0) {
      const now = new Date();
      const ms  = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      const me  = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
      const txs = (db.transactions || []).filter(t => t.date >= ms && t.date <= me);
      inc = txs.filter(t => t.type === 'income').reduce((s, t)  => s + (t.amount || 0), 0) || inc;
      exp = txs.filter(t => t.type === 'expense').reduce((s, t) => s + (t.amount || 0), 0) || exp;
    }

    const incEl = document.getElementById('dp-prev-income');
    const expEl = document.getElementById('dp-prev-expense');
    if (incEl) incEl.textContent = '↑ ' + fmt(inc);
    if (expEl) expEl.textContent = '↓ ' + fmt(exp);

  } catch(e) { /* non-critical */ }

  // Restore
  db.settings.showDecimals    = orig.s;
  db.settings.decimalRounding = orig.d;
  db.settings.roundingMode    = orig.m;
}


function _refreshDecimalDisplay() {
  const el = document.getElementById('decimal-display');
  if (!el) return;
  const cfg = getCurrencyConfig();
  if (!cfg.enableDecimal) {
    el.textContent = 'Whole numbers · e.g. ₱1,234';
  } else {
    const eg = cfg.roundingPrecision === 3 ? '₱1,234.567' : '₱1,234.56';
    el.textContent = `With cents · e.g. ${eg}`;
  }
}
function exportData(){const blob=new Blob([JSON.stringify(db,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`lumi-backup-${today()}.json`;a.click();showToast('Data exported! 📤');}
function importData(e){const file=e.target.files[0];if(!file)return;const reader=new FileReader();reader.onload=ev=>{try{const data=JSON.parse(ev.target.result);if(data.accounts&&data.transactions){
  // Restore ALL fields; fill any missing with safe defaults
  db = {
    accounts:     data.accounts     || [],
    transactions: data.transactions || [],
    planned:      data.planned      || [],
    payables:     data.payables     || [],
    recurring:    data.recurring    || [],
    goals:        data.goals        || [],
    budgets:      data.budgets      || [],
    qrCodes:      data.qrCodes      || [],
    qrContacts:   data.qrContacts   || [],
    logs:         data.logs         || [],
    settings:     Object.assign({}, db.settings, data.settings || {}),
    aiPatterns:   data.aiPatterns   || {},
  };
  saveDB();
  // ── Post-import cleanup ──────────────────────────────────────
  // 1. Auto-apply any overdue recurring transactions
  applyDueRecurring();
  // 2. Remove pending planned items linked to fully-paid payables
  _cleanupPaidPayablePlanned();
  // 3. Persist and refresh
  saveDB();
  updateOverdueBadge();
  updatePayablesBadge();
  updateRecurringBadge();
  renderHome();
  showToast('Data imported successfully! 📥','success');
}else showToast('Invalid backup file — missing accounts or transactions','error');}catch(err){showToast('Invalid file format: '+err.message,'error');}};reader.readAsText(file);e.target.value='';}
// FEATURE 3: Secure Clear All Data — requires typing DELETE
function confirmClearData(){
  document.getElementById('clear-data-input').value='';
  onClearDataInput('');
  openModal('modal-clear-data');
  setTimeout(()=>{document.getElementById('clear-data-input').focus();},300);
}
function onClearDataInput(val){
  const btn=document.getElementById('clear-data-confirm-btn');
  const hint=document.getElementById('clear-data-hint');
  const inp=document.getElementById('clear-data-input');
  const match=val==='DELETE';
  if(btn){btn.disabled=!match;btn.style.opacity=match?'1':'0.4';btn.style.cursor=match?'pointer':'not-allowed';}
  if(hint){hint.textContent=match?'✅ Ready to delete — click the button below':'Enter exactly: DELETE (case-sensitive)';hint.style.color=match?'var(--emerald)':'var(--text3)';}
  if(inp){inp.style.borderColor=val.length>0&&!match?'var(--rose)':match?'var(--emerald)':'var(--border)';}
}
function executeClearData(){
  if(document.getElementById('clear-data-input').value!=='DELETE')return;
  // QA: Data wipe executed
  console.log('Data wipe executed');
  closeModal('modal-clear-data');
  // Clear all finflow_* keys in localStorage
  Object.keys(localStorage).filter(k=>k.startsWith('finflow')).forEach(k=>localStorage.removeItem(k));
  localStorage.removeItem('finflow_pre_demo');
  db={accounts:[],transactions:[],planned:[],logs:[],settings:{},payables:[],qrCodes:[],qrContacts:[],budgets:[],goals:[],recurring:[]};
  saveDB();
  renderHome();renderAccountsScreen();renderTransactions();renderPayables();
  updateOverdueBadge();updatePayablesBadge();
  showToast('✅ All data cleared successfully. App reset.','success');
}
function executeSavingsGuardedTx(){
  closeModal('modal-savings-guard');
  if(!pendingSavingsTx)return;
  const p=pendingSavingsTx; pendingSavingsTx=null;
  const tx={id:uid(),type:p.type,amount:p.amount,category:p.category,accountId:p.accountId,toAccountId:p.toAccountId,date:p.date,ref:p.ref,desc:p.desc,receipt:receiptData,createdAt:Date.now()};
  db.transactions.unshift(tx);applyTransaction(tx);
  addLog('created',`New ${tx.type}: ${esc(tx.category)} ${fmt(p.amount)} on ${p.date} [savings dipped]`,tx.id);
  saveDB();closeModal('modal-tx');
  showToast('Transaction saved (savings reserve dipped) ⚠️','warn');
  renderHome();renderTransactions();
  if(tx.type==='expense')setTimeout(()=>checkBudgetAfterTx(tx),400);
}
function showConfirm(title,msg,onOk,okLabel,cancelLabel,warnOnly){
  document.getElementById('confirm-title').textContent=title;
  const msgEl=document.getElementById('confirm-msg');
  if(msg&&msg.includes('<'))msgEl.innerHTML=msg;
  else msgEl.textContent=msg||'';
  const okBtn=document.getElementById('confirm-ok-btn');
  const cancelBtn=document.querySelector('#modal-confirm .btn-secondary');
  if(warnOnly){
    okBtn.textContent=okLabel||'OK';
    okBtn.className='btn-primary';
    okBtn.onclick=()=>{closeModal('modal-confirm');};
    if(cancelBtn)cancelBtn.style.display='none';
  } else {
    okBtn.textContent=okLabel||'Confirm';
    okBtn.className='btn-primary btn-danger';
    okBtn.onclick=()=>{if(onOk)onOk();closeModal('modal-confirm');};
    if(cancelBtn)cancelBtn.style.display='';
  }
  openModal('modal-confirm');
}


/* ── Decimal precision radio sync ───────────────────────────────────────────── */
function _syncPrecRadio() {
  const checked = document.querySelector('[name=decimal-precision]:checked');
  const val = checked ? checked.value : '2';
  document.querySelectorAll('.prec-btn').forEach(btn => {
    const isActive = btn.dataset.val === val;
    btn.style.borderColor  = isActive ? 'var(--blue)'  : 'var(--border)';
    btn.style.background   = isActive ? 'var(--blue-bg)' : 'var(--card)';
    btn.style.color        = isActive ? 'var(--blue)'  : 'var(--text)';
  });
}

/* ── Privacy Settings ─────────────────────────────────────────────────────── */

function _privacyMasterToggle(checked) {
  // Set ALL individual toggles to match the master
  priv.homeTotal = priv.homeSummary = priv.chips =
  priv.cards     = priv.accounts    = priv.transactions = checked;
  savePrivacy();
  loadPrivacyToggles();
  updateEyeBtn();
  renderHome();
  const accScreen = document.getElementById('screen-accounts');
  if (accScreen && accScreen.classList.contains('active')) renderAccountsScreen();
  const txScreen = document.getElementById('screen-transactions');
  if (txScreen && txScreen.classList.contains('active')) renderTransactions();
  // Auto-expand so user can see what changed
  const body = document.getElementById('privacy-collapse-body');
  if (body && checked && body.style.display === 'none') togglePrivacyCollapse();
}

function savePrivacySettings() {
  priv.homeTotal    = document.getElementById('priv-home-total').checked;
  priv.homeSummary  = document.getElementById('priv-home-summary').checked;
  priv.chips        = document.getElementById('priv-chips').checked;
  priv.cards        = document.getElementById('priv-cards').checked;
  priv.accounts     = document.getElementById('priv-accounts').checked;
  priv.transactions = document.getElementById('priv-transactions').checked;
  savePrivacy();
  // Sync master toggle
  const allOn = priv.homeTotal && priv.homeSummary && priv.chips &&
                priv.cards    && priv.accounts     && priv.transactions;
  const masterEl = document.getElementById('priv-all');
  if (masterEl) masterEl.checked = allOn;
  renderHome();
  const accScreen = document.getElementById('screen-accounts');
  if (accScreen && accScreen.classList.contains('active')) renderAccountsScreen();
  const txScreen = document.getElementById('screen-transactions');
  if (txScreen && txScreen.classList.contains('active')) renderTransactions();
}

function loadPrivacyToggles() {
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.checked = val; };
  set('priv-home-total',    priv.homeTotal);
  set('priv-home-summary',  priv.homeSummary);
  set('priv-chips',         priv.chips);
  set('priv-cards',         priv.cards);
  set('priv-accounts',      priv.accounts);
  set('priv-transactions',  priv.transactions);
  const allOn = priv.homeTotal && priv.homeSummary && priv.chips &&
                priv.cards    && priv.accounts     && priv.transactions;
  set('priv-all', allOn);
}

