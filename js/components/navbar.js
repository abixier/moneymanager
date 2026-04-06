// ===== NAVIGATION =====
let currentAccountsTab='accounts';
let currentPayablesTab='active';
let editingPayableId=null, payingPayableId=null, schedulingPayableId=null;
let payingRecurId=null; // for the recurring pay/receive modal
let editingQRId=null, qrUploadData=null, qrFSData=null;
let editingQRContactId=null, qrcUploadData=null, qrcProfileData=null;
let currentQRSubTab='received'; // 'received' | 'contacts'

function showScreen(name){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
  // close sheets/drawers if open
  const as=document.getElementById('alerts-sheet');if(as)as.classList.remove('open');
  const md=document.getElementById('more-drawer');if(md)md.classList.remove('open');
  const mdo=document.getElementById('more-drawer-overlay');if(mdo)mdo.classList.remove('open');
  document.getElementById('screen-'+name).classList.add('active');
  const nav=document.getElementById('nav-'+name);if(nav)nav.classList.add('active');
  if(name==='home')renderHome();
  else if(name==='transactions')renderTransactions();
  else if(name==='accounts')renderAccountsScreen();
  else if(name==='planned'){renderPlannedScreenStandalone();}
  else if(name==='recurring'){renderRecurringScreenStandalone();}
  else if(name==='recur-detail'){if(typeof renderRcDetail==='function')renderRcDetail();}
  else if(name==='qr'){renderQRScreenStandalone();}
  else if(name==='goals')renderGoalsScreen();
  else if(name==='calendar'){renderCalendarScreen();}
  else if(name==='reports'){showReportsTab(currentReportsTab,document.getElementById('rtab-'+currentReportsTab)||document.getElementById('rtab-cashflow'));}
  else if(name==='payables'){renderPayables();updatePayablesBadge();}
  else if(name==='account-txs'){/* rendered by openAccountTxScreen */}
  else if(name==='payable-detail'){/* rendered by openPayableDetail */}
  else if(name==='budget'){maybeAutoGenerateBudgetForCurrentMonth();renderBudgetScreen();if(budgetMainTab==='default')renderDefaultBudget();}
  else if(name==='settings'){
    loadPrivacyToggles();
    updateThemeUI();
    checkPatchBadge();
    if(typeof initCustomCategoriesSettings==='function') initCustomCategoriesSettings();
    /*[REMOVED] Permission calls on settings open — mic + camera
    updateMicToggleUI();
    showMicDeviceRow();
    updateCameraToggleUI();
    showCameraDeviceRow();
    END [REMOVED] Permission calls */
    _initSettingsAppStyle();
  }
  else if(name==='sweldo'){sweldoOnEmpChange();}
  if(typeof _vaiOnScreenChange==='function') _vaiOnScreenChange(name);
  if(typeof updateCalendarBadge==='function') updateCalendarBadge();
  // Re-render Lucide icons after screen change
  setTimeout(()=>{ if(typeof lucide !== 'undefined') lucide.createIcons(); }, 50);
}
// ===== REPORTS MONTH/YEAR SELECTOR =====
let _rptMonth = new Date().getMonth();
let _rptYear = new Date().getFullYear();

function _initRptMonthYear() {
  _updateRptMonthLabel();
}

function _updateRptMonthLabel() {
  const lbl = document.getElementById('rpt-month-year-label');
  if (!lbl) return;
  const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  lbl.textContent = months[_rptMonth] + '  ' + _rptYear;
}

function applyRptMonthYear() {
  _updateRptMonthLabel();
  // Re-render current active tab
  const activeTab = document.querySelector('.rpt-tab.active');
  if (activeTab) {
    const tabId = activeTab.id?.replace('rtab-','');
    if (tabId === 'cashflow') renderCashflowReport();
    else if (tabId === 'overview') renderReports();
    else if (tabId === 'budget') renderBudgetReport();
    else if (tabId === 'income') renderIncomeReport();
  }
}

function changeRptMonth(delta) {
  let m = _rptMonth + delta;
  let y = _rptYear;
  if (m < 0) { m = 11; y--; }
  if (m > 11) { m = 0; y++; }
  _rptMonth = m; _rptYear = y;
  applyRptMonthYear();
}

// ===== MIC DEVICE SELECTION =====
async function refreshMicDevices() {
  const sel = document.getElementById('mic-device-select');
  const compat = document.getElementById('mic-device-compat');
  const row = document.getElementById('mic-device-row');
  if (!sel) return;
  if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
    if (compat) compat.textContent = '⚠️ Device selection not supported in this browser.';
    return;
  }
  try {
    // Need permission first to get device labels
    await navigator.mediaDevices.getUserMedia({ audio: true }).then(s => s.getTracks().forEach(t => t.stop()));
    const devices = await navigator.mediaDevices.enumerateDevices();
    const mics = devices.filter(d => d.kind === 'audioinput');
    sel.innerHTML = '<option value="">Default Microphone</option>';
    mics.forEach(d => {
      const opt = document.createElement('option');
      opt.value = d.deviceId;
      opt.textContent = d.label || ('Microphone ' + (mics.indexOf(d)+1));
      sel.appendChild(opt);
    });
    // Restore saved selection
    const saved = db.settings.micDeviceId || '';
    if (saved && sel.querySelector(`option[value="${saved}"]`)) sel.value = saved;
    if (compat) compat.textContent = mics.length > 0 ? `${mics.length} device(s) found` : 'No microphones detected';
    if (row) row.style.display = '';
  } catch(e) {
    if (compat) compat.textContent = '⚠️ Could not enumerate devices: ' + e.message;
  }
}

function saveMicDevice(deviceId) {
  db.settings.micDeviceId = deviceId;
  saveDB();
  showToast(deviceId ? '🎙️ Microphone device saved' : '🎙️ Using default microphone', 'info');
}

function showMicDeviceRow() {
  const row = document.getElementById('mic-device-row');
  if (!row) return;
  const enabled = db.settings.micEnabled !== false;
  if (enabled) {
    row.style.display = '';
    refreshMicDevices();
  } else {
    row.style.display = 'none';
  }
}

function showReportsTab(tab,btn){
  currentReportsTab=tab;
  document.querySelectorAll('#screen-reports .rpt-tab').forEach(t=>t.classList.remove('active'));
  if(btn)btn.classList.add('active');
  ['cashflow','overview','income','budget'].forEach(p=>{
    const el=document.getElementById('reports-'+p+'-panel');
    if(el)el.style.display=(p===tab)?'':'none';
  });
  const ps=document.getElementById('rpt-period-strip');
  if(ps)ps.style.display=tab==='overview'?'':'none';
  const bpw=document.getElementById('budget-period-tabs-wrap');
  if(bpw)bpw.style.display=tab==='budget'?'':'none';
  const ipw=document.getElementById('income-period-tabs-wrap');
  if(ipw)ipw.style.display=tab==='income'?'':'none';
  const sub=document.getElementById('rpt-header-date');
  if(sub){const n=new Date();sub.textContent=n.toLocaleDateString('en-PH',{month:'long',year:'numeric'});}
  if(tab==='cashflow')renderCashflowReport();
  else if(tab==='overview')renderReports();
  else if(tab==='budget')renderBudgetReport();
  else if(tab==='income')renderIncomeReport();
  // Sync month/year label on every tab switch
  _updateRptMonthLabel();
}
function showAccountsTab(tab,btn){
  currentAccountsTab=tab;
  document.querySelectorAll('#screen-accounts .screen-tab').forEach(t=>t.classList.remove('active'));
  btn.classList.add('active');
  renderAccountsScreen();
}
function showPayablesTab(tab,btn){
  currentPayablesTab=tab;
  document.querySelectorAll('#screen-payables .screen-tab').forEach(t=>t.classList.remove('active'));
  btn.classList.add('active');
  // Show search bar only on active tab
  const sb=document.getElementById('py-search-bar');
  if(sb) sb.style.display = tab==='active' ? 'flex' : 'none';
  // Reset search/filter when switching tabs
  if(tab!=='active'){ window._pySearch=''; window._pyFilter='all'; }
  if(tab!=='history'){ window._pyHistorySearch=''; window._pyHistoryFilter='unpaid'; _pyHistoryPage=0; if(_pyHistObserver){_pyHistObserver.disconnect();_pyHistObserver=null;} }
  if(tab!=='paid') _pyPaidOffPage=0;
  renderPayables();
}