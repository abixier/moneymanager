// ===== REDESIGNED PLANNED TAB =====
// ADDED: pagination state for planned tabs
const PP_PAGE_SIZE = 10;
const _ppPage = { upcoming: 0, done: 0, converted: 0, skipped: 0 };
// ADDED — Planned Payment confirm modals (reuse modal-goal-status shell + _gscCallback)
function _ppConfirmCancel(id){
  const p=db.planned.find(x=>x.id===id); if(!p) return;
  const acc=db.accounts.find(a=>a.id===p.accountId);
  const amtColor=p.type==='expense'?'var(--rose)':p.type==='income'?'var(--emerald)':'var(--blue)';
  const catName=p.category.replace(/^\S+\s/,'');

  document.getElementById('gsc-title').innerHTML=`✕ Cancel <strong>${esc(catName)}</strong>`;
  document.getElementById('gsc-body').innerHTML=`
    <div style="background:var(--bg3);border-radius:10px;padding:12px 14px;margin-bottom:10px">
      <div style="display:flex;justify-content:space-between;font-size:12px;padding:3px 0">
        <span style="color:var(--text3)">Amount</span>
        <span style="font-weight:700;color:${amtColor}">${fmt(p.amount)}</span>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:12px;padding:3px 0">
        <span style="color:var(--text3)">Date</span>
        <span style="font-weight:600">${fmtDate(p.date)}</span>
      </div>
      ${acc?`<div style="display:flex;justify-content:space-between;font-size:12px;padding:3px 0">
        <span style="color:var(--text3)">Account</span>
        <span style="font-weight:600">${esc(acc.name)}</span>
      </div>`:''}
    </div>
    <div style="padding:10px 12px;background:var(--amber-bg);border-radius:8px;font-size:12px;font-weight:600;color:var(--amber)">
      This will cancel the payment. You can restore it later from the Cancelled tab.
    </div>`;

  const btn=document.getElementById('gsc-confirm-btn');
  btn.textContent='Cancel Payment';
  btn.style.background='#F59E0B';
  btn.style.color='#fff';

  _gscCallback=()=>{ cancelPlannedPayment(id); closePlannedDetail(); };
  openModal('modal-goal-status');
  if(typeof _initModalSwipe==='function') _initModalSwipe('modal-goal-status');
}

function _ppConfirmRestore(id){
  const p=db.planned.find(x=>x.id===id); if(!p) return;
  const acc=db.accounts.find(a=>a.id===p.accountId);
  const amtColor=p.type==='expense'?'var(--rose)':p.type==='income'?'var(--emerald)':'var(--blue)';
  const catName=p.category.replace(/^\S+\s/,'');

  document.getElementById('gsc-title').innerHTML=`↩ Restore <strong>${esc(catName)}</strong>`;
  document.getElementById('gsc-body').innerHTML=`
    <div style="background:var(--bg3);border-radius:10px;padding:12px 14px;margin-bottom:10px">
      <div style="display:flex;justify-content:space-between;font-size:12px;padding:3px 0">
        <span style="color:var(--text3)">Amount</span>
        <span style="font-weight:700;color:${amtColor}">${fmt(p.amount)}</span>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:12px;padding:3px 0">
        <span style="color:var(--text3)">Date</span>
        <span style="font-weight:600">${fmtDate(p.date)}</span>
      </div>
      ${acc?`<div style="display:flex;justify-content:space-between;font-size:12px;padding:3px 0">
        <span style="color:var(--text3)">Account</span>
        <span style="font-weight:600">${esc(acc.name)}</span>
      </div>`:''}
    </div>
    <div style="padding:10px 12px;background:var(--blue-bg);border-radius:8px;font-size:12px;font-weight:600;color:var(--blue)">
      This will restore the payment to Upcoming status.
    </div>`;

  const btn=document.getElementById('gsc-confirm-btn');
  btn.textContent='Restore to Upcoming';
  btn.style.background='#3B82F6';
  btn.style.color='#fff';

  _gscCallback=()=>{ restorePlannedPayment(id); };
  openModal('modal-goal-status');
  if(typeof _initModalSwipe==='function') _initModalSwipe('modal-goal-status');
}
function _ppPaginationHTML(tab, total, page){
  if(total <= PP_PAGE_SIZE) return '';
  const pages = Math.ceil(total / PP_PAGE_SIZE);
  const from  = page * PP_PAGE_SIZE + 1;
  const to    = Math.min((page + 1) * PP_PAGE_SIZE, total);
  const chevL = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 19-7-7 7-7"/></svg>`;
  const chevR = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>`;
  return `<div class="goal-pagination">
    <button class="goal-pagination-btn" ${page===0?'disabled':''} onclick="_ppSetPage('${tab}',${page-1})">${chevL}</button>
    <div class="goal-pagination-info">${from}–${to} of ${total}</div>
    <button class="goal-pagination-btn" ${page>=pages-1?'disabled':''} onclick="_ppSetPage('${tab}',${page+1})">${chevR}</button>
  </div>`;
}
function _ppSetPage(tab, page){
  _ppPage[tab] = page;
  renderPlannedScreenStandalone ? renderPlannedScreenStandalone() : renderPlannedTab();
  const el = document.getElementById('planned-scroll-outer') || document.getElementById('goals-scroll-outer');
  if(el) el.scrollTop = 0;
}
// ── Planned Payments current tab state ──
let currentPlannedScreenTab = 'upcoming';

function switchPlannedTab(tab, btn){
  currentPlannedScreenTab = tab;
  Object.keys(_ppPage).forEach(k => _ppPage[k] = 0);
  document.querySelectorAll('.pp-tab').forEach(t => t.classList.remove('active'));
  if(btn) btn.classList.add('active');
  window._ppSearch = ''; window._ppTypeFilter = 'all';
  const si=document.getElementById('pp-search-input'); if(si) si.value='';
  const tf=document.getElementById('pp-type-filter'); if(tf) tf.value='all';
  const sb=document.getElementById('pp-search-bar');
  if(sb) sb.style.display = tab==='upcoming' ? 'flex' : 'none';
  renderPlannedScreenStandalone();
}

function renderPlannedTab(){
  const el=document.getElementById('goals-content');if(!el)return;
  const t=today();
  const allManual=db.planned.filter(p=>!p.payableId);
  const _ppQ=(window._ppSearch||'').toLowerCase();
  const _ppTF=window._ppTypeFilter||'all';
  let pending=allManual.filter(p=>p.status==='pending').sort((a,b)=>a.date.localeCompare(b.date));
  if(_ppQ) pending=pending.filter(p=>(p.category||'').toLowerCase().includes(_ppQ)||(p.desc||'').toLowerCase().includes(_ppQ));
  if(_ppTF==='expense') pending=pending.filter(p=>p.type==='expense');
  else if(_ppTF==='income') pending=pending.filter(p=>p.type==='income');
  else if(_ppTF==='transfer') pending=pending.filter(p=>p.type==='transfer');
  else if(_ppTF==='overdue') pending=pending.filter(p=>p.date<t);
  const done=allManual.filter(p=>(p.status==='done'||p.status==='confirmed'||p.status==='completed')&&!p.convertedToPayable).sort((a,b)=>b.date.localeCompare(a.date));
  const converted=allManual.filter(p=>!!p.convertedToPayable).sort((a,b)=>b.date.localeCompare(a.date));
  const skipped=allManual.filter(p=>p.status==='skipped'||p.status==='cancelled').sort((a,b)=>b.date.localeCompare(a.date));

  // Update tab counts
  const urgentBadge = document.getElementById('pp-tab-count-upcoming');
  if(urgentBadge){ if(pending.length>0){urgentBadge.textContent=pending.length;urgentBadge.style.display='inline-flex';}else urgentBadge.style.display='none'; }

  if(!allManual.length){
    el.innerHTML=`<div class="empty"><div class="empty-icon">📅</div><p>No planned payments yet.<br>Tap <strong>+ Add New</strong> to schedule one.</p></div>`;
    return;
  }

  const chevron=`<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m8.25 4.5 7.5 7.5-7.5 7.5"/></svg>`;
  const warnIco=`<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"/></svg>`;
  const calIco=`<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5"/></svg>`;
  const checkIco=`<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>`;
  const skipIco=`<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.689c0-.864.933-1.406 1.683-.977l7.108 4.061a1.125 1.125 0 0 1 0 1.954l-7.108 4.061A1.125 1.125 0 0 1 3 16.811V8.69ZM12.75 8.689c0-.864.933-1.406 1.683-.977l7.108 4.061a1.125 1.125 0 0 1 0 1.954l-7.108 4.061a1.125 1.125 0 0 1-1.683-.977V8.69Z"/></svg>`;
  const cancelIco=`<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18 18 6M6 6l12 12"/></svg>`;

  const renderCard = (p, showActions) => {
    const acc=db.accounts.find(a=>a.id===p.accountId);
    const toAcc=p.toAccountId?db.accounts.find(a=>a.id===p.toAccountId):null;
    const isOverdue=p.status==='pending'&&p.date<t;
    const isToday=p.status==='pending'&&p.date===t;
    const isDone=p.status==='done'||p.status==='confirmed'||p.status==='completed';
    const isCancelled=p.status==='skipped'||p.status==='cancelled';
    const daysOverdue = isOverdue ? Math.floor((new Date(t+'T00:00:00')-new Date(p.date+'T00:00:00'))/(1000*60*60*24)) : 0;
    const isSevereOverdue = daysOverdue >= 7;
    const daysUntil = (!isOverdue && !isToday) ? Math.ceil((new Date(p.date+'T00:00:00')-new Date())/(1000*60*60*24)) : 0;

    let statusCls, pillCls, pillIco, pillTxt;
    if(isOverdue){
      statusCls='is-overdue'; pillCls='overdue';
      pillIco=warnIco;
      pillTxt = daysOverdue > 0
        ? `${daysOverdue} day${daysOverdue>1?'s':''} overdue`
        : 'Overdue';
    } else if(isToday){
      statusCls='is-today'; pillCls='today';
      pillIco=calIco; pillTxt='Due today';
    } else if(isDone){
      statusCls='is-done'; pillCls='done';
      pillIco=checkIco; pillTxt='Completed';
    } else if(isCancelled){
      statusCls='is-cancelled'; pillCls='cancelled';
      pillIco=cancelIco; pillTxt='Cancelled';
    } else {
      statusCls='is-upcoming'; pillCls='upcoming';
      pillIco=calIco;
      const daysUntil=Math.ceil((new Date(p.date+'T00:00:00')-new Date())/(1000*60*60*24));
      pillTxt=daysUntil<=3?`Due in ${daysUntil} day${daysUntil>1?'s':''}`:('Scheduled '+fmtDate(p.date));
    }

    const tc=p.type==='expense'?'expense':p.type==='income'?'income':'transfer';
    const typeLabel=p.type==='expense'?'Expense':p.type==='income'?'Income':'Transfer';
    const amtColor=p.type==='expense'?'var(--rose)':p.type==='income'?'var(--emerald)':'var(--blue)';
    const accentBg=p.type==='expense'?'background:linear-gradient(135deg,rgba(225,29,72,.12),rgba(255,107,138,.08));border:1px solid rgba(225,29,72,.15)':p.type==='income'?'background:linear-gradient(135deg,rgba(0,200,151,.12),rgba(0,255,170,.08));border:1px solid rgba(0,200,151,.15)':'background:linear-gradient(135deg,rgba(59,130,246,.12),rgba(99,102,241,.08));border:1px solid rgba(59,130,246,.15)';
    const catName=p.category.replace(/^\S+\s/,'');
    const heroIcRaw=typeof getHeroIcon==='function'?getHeroIcon(p.category,p.type):'';
    const heroIc=heroIcRaw.replace('<svg ','<svg width="22" height="22" ');
    const acctStr=acc?acc.name:'';
    const toAccStr=toAcc?' → '+toAcc.name:'';
    const dateLabel=fmtDate(p.date);
    const descStr=p.desc?esc(p.desc):'';

    // Balance warning for payable-linked items
    let balWarn='';
    if(p.payableId&&acc&&p.amount>acc.balance){
      const py=db.payables.find(py=>py.id===p.payableId);
      balWarn=`<div style="background:var(--rose-bg);border:1px solid rgba(225,29,72,.25);border-radius:8px;padding:8px 10px;font-size:11px;color:var(--rose);margin-top:6px;display:flex;align-items:flex-start;gap:6px"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;margin-top:1px"><path d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"/></svg><span>${acc.name} has ${fmt(acc.balance)} — not enough for ${py?py.name:'this payment'} (${fmt(p.amount)}).</span></div>`;
    }

    // Accent color: expense=rose, income=emerald, transfer=blue
    const borderColor = p.type==='expense' ? 'var(--rose)' : p.type==='income' ? 'var(--emerald)' : 'var(--blue)';
    // 7-day overdue: escalate background like recurring missed badge
    const cardBg = isSevereOverdue ? ';background:rgba(225,29,72,.04)' : '';
    // Pay pill color: #22c55e for expense, blue for income, amber for transfer — matches rc-pay-pill
    const payPillColor = p.type==='income' ? '#22c55e' : p.type==='transfer' ? 'var(--amber)' : '#22c55e';
    const payLabel = p.type==='income' ? 'Received' : p.type==='transfer' ? 'Transfer' : 'Pay Now';
    const RESTORE_ICO_SM='<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 15 3 9m0 0 6-6M3 9h12a6 6 0 0 1 0 12h-3"/></svg>';

    // Dim pill if > 14 days out (low urgency)
    const pillOpacity = (!isOverdue && !isToday && daysUntil > 14) ? '.55' : '1';
    const actionBtn = showActions
      ? isCancelled
        ? `<div style="display:flex;align-items:center;margin-top:10px" onclick="event.stopPropagation()">
            <button class="rc-pay-pill" style="background:#3B82F6;opacity:1;display:flex;align-items:center;gap:5px" onclick="_ppConfirmRestore('${p.id}')">
              ${RESTORE_ICO_SM} Restore
            </button>
          </div>`
        : `<div style="display:flex;align-items:center" onclick="event.stopPropagation()">
            <button class="rc-pay-pill" style="background:${payPillColor};opacity:${pillOpacity}" onclick="openConfirmPlanned('${p.id}')">
              ${payLabel}
            </button>
          </div>`
      : '';

    return `<div class="pp-card ${statusCls}" style="border-left-color:${borderColor}${cardBg}" onclick="openPlannedDetail('${p.id}')">

      <!-- Row 1: Icon box + Name/Type badge + overdue badge + chevron -->
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px">
        <div style="width:42px;height:42px;border-radius:12px;${accentBg};border:1px solid ${amtColor}28;display:flex;align-items:center;justify-content:center;flex-shrink:0">
          <span style="width:20px;height:20px;display:flex;align-items:center;justify-content:center;color:${amtColor}">${heroIc}</span>
        </div>
        <div style="flex:1;min-width:0">
          <div style="font-size:15px;font-weight:800;letter-spacing:-.3px;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-bottom:3px">${esc(catName)}</div>
          <span class="pp-type-badge ${tc}" style="font-size:8px;padding:2px 7px">${typeLabel}</span>
        </div>
        <!-- Right side: universal status badge — every card always has context -->
        <div style="flex-shrink:0">
          ${isOverdue
            ? `<span class="py-overdue-badge-wrap"><span class="py-overdue-pulse-ring"></span><span style="background:${daysOverdue>=7?'rgba(225,29,72,.25)':'var(--rose-bg)'};color:var(--rose);border:1px solid ${daysOverdue>=7?'rgba(225,29,72,.4)':'rgba(225,29,72,.2)'};border-radius:6px;padding:2px 7px;font-size:9px;font-weight:800;white-space:nowrap">${daysOverdue > 0 ? daysOverdue+'d overdue' : 'Overdue'}</span></span>`
            : isToday
            ? `<span style="background:var(--amber-bg);color:var(--amber);border:1px solid rgba(245,158,11,.25);border-radius:6px;padding:2px 7px;font-size:9px;font-weight:800">Due today</span>`
            : isDone
            ? `<span style="background:var(--emerald-bg);color:var(--emerald);border:1px solid rgba(16,185,129,.2);border-radius:6px;padding:2px 7px;font-size:9px;font-weight:800">✓ Completed</span>`
            : isCancelled
            ? `<span style="background:var(--rose-bg);color:var(--text3);border:1px solid var(--border);border-radius:6px;padding:2px 7px;font-size:9px;font-weight:800">Cancelled</span>`
            : p.convertedToPayable
            ? `<span style="background:var(--amber-bg);color:var(--amber);border:1px solid rgba(245,158,11,.25);border-radius:6px;padding:2px 7px;font-size:9px;font-weight:800">💳 Converted</span>`
            : daysUntil <= 7 && daysUntil > 0
            ? `<span style="background:var(--blue-bg);color:var(--blue);border:1px solid rgba(59,130,246,.2);border-radius:6px;padding:2px 7px;font-size:9px;font-weight:800">${daysUntil}d left</span>`
            : ''}
        </div>
      </div>

      <!-- Row 2: Amount hero — below icon, full width, same as rc-amount -->
      <div style="font-family:var(--font);font-size:22px;font-weight:800;letter-spacing:-1px;line-height:1;color:${amtColor};margin-bottom:10px">${fmt(p.amount)}</div>

      <!-- Row 3: Date pill (bg by status) + description + account -->
      <div style="display:flex;flex-direction:column;gap:5px;margin-bottom:${showActions?'10px':'0'}">
        <!-- Date pill: date only, color shows status -->
        <div style="display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:8px;font-size:11px;font-weight:700;width:fit-content;${
          isOverdue ? 'background:var(--rose-bg);border:1px solid rgba(225,29,72,.25);color:var(--rose)' :
          isToday   ? 'background:var(--amber-bg);border:1px solid rgba(245,158,11,.25);color:var(--amber)' :
                      'background:var(--blue-bg);border:1px solid rgba(59,130,246,.2);color:var(--blue)'
        }">
          ${pillIco} ${dateLabel}
        </div>
        ${descStr ? `<div style="display:flex;align-items:center;gap:7px;font-size:11px;color:var(--text2)"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;color:var(--text3)"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5"/></svg><span>${descStr}</span></div>` : ''}
        ${acctStr ? `<div style="display:flex;align-items:center;gap:7px;font-size:11px;color:var(--text2)"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;color:var(--text3)"><path d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z"/></svg><span>${acctStr}${toAccStr}</span></div>` : ''}
      </div>

      ${balWarn}
      ${actionBtn}
    </div>`;
  };

  // Summary strip for upcoming tab
  const totalExpense=pending.filter(p=>p.type==='expense').reduce((s,p)=>s+p.amount,0);
  const totalIncome=pending.filter(p=>p.type==='income').reduce((s,p)=>s+p.amount,0);

  let html='';

  const tab = currentPlannedScreenTab || 'upcoming';

  if(tab === 'upcoming'){
    if(pending.length){
      html+=`<div class="pp-summary-strip">
        <div class="pp-sum-card"><div class="pp-sum-val" style="color:var(--rose)">${fmtK(totalExpense)}</div><div class="pp-sum-lbl">Expenses</div></div>
        <div class="pp-sum-card"><div class="pp-sum-val" style="color:var(--emerald)">${fmtK(totalIncome)}</div><div class="pp-sum-lbl">Income</div></div>
      </div>`;
      const _upPage = _ppPage.upcoming || 0;
      const _upPaged = pending.slice(_upPage * PP_PAGE_SIZE, (_upPage + 1) * PP_PAGE_SIZE);
      html += `<div class="pp-list">${_upPaged.map(p=>renderCard(p,true)).join('')}</div>`;
      html += _ppPaginationHTML('upcoming', pending.length, _upPage);
    } else {
      html=`<div class="empty"><div class="empty-icon">✅</div><p>No upcoming planned payments.</p></div>`;
    }
  } else if(tab === 'done'){
    if(done.length){
      const _dnPage = _ppPage.done || 0;
      const _dnPaged = done.slice(_dnPage * PP_PAGE_SIZE, (_dnPage + 1) * PP_PAGE_SIZE);
      html = `<div class="pp-list">${_dnPaged.map(p=>renderCard(p,false)).join('')}</div>`;
      html += _ppPaginationHTML('done', done.length, _dnPage);
    } else {
      html=`<div class="empty"><div class="empty-icon">📋</div><p>No completed payments yet.</p></div>`;
    }
  } else if(tab === 'converted'){
    if(converted.length){
      const _cvPage = _ppPage.converted || 0;
      const _cvPaged = converted.slice(_cvPage * PP_PAGE_SIZE, (_cvPage + 1) * PP_PAGE_SIZE);
      html = `<div class="pp-list">${_cvPaged.map(p=>{
        const py=db.payables.find(x=>x.id===p.convertedToPayable);
        const pyProgress = py ? (() => {
          const paid = py.paidAmount||0;
          const total = py.totalAmount||p.amount||1;
          const pct = Math.min(100, Math.round((paid/total)*100));
          const remaining = total - paid;
          return `<div style="margin-top:10px;background:var(--bg3);border-radius:10px;overflow:hidden;border:1px solid var(--border)">
            <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 10px 4px">
              <span style="font-size:10px;font-weight:700;color:var(--text2)">Debt Progress</span>
              <span style="font-size:10px;font-weight:800;color:var(--amber)">${pct}%</span>
            </div>
            <div style="margin:0 10px 6px;height:5px;background:var(--bg2);border-radius:99px;overflow:hidden">
              <div style="height:100%;width:${pct}%;background:#F59E0B;border-radius:99px;transition:width .4s"></div>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;padding:2px 10px 8px">
              <span style="font-size:10px;color:var(--text3)">Paid: <strong style="color:var(--emerald)">${fmt(paid)}</strong></span>
              <span style="font-size:10px;color:var(--text3)">Left: <strong style="color:var(--rose)">${fmt(remaining)}</strong></span>
            </div>
          </div>`;
        })() : '';
        const pyBadge=py?`<div style="margin-top:8px;background:var(--amber-bg);border:1px solid rgba(245,158,11,.2);border-radius:8px;padding:7px 10px;font-size:11px;color:var(--amber);font-weight:600;display:flex;align-items:center;justify-content:space-between;gap:6px;cursor:pointer" onclick="openPayableDetail('${py.id}')"><div style="display:flex;align-items:center;gap:6px"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z"/></svg> Debt: <strong>${esc(py.name)}</strong></div><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m8.25 4.5 7.5 7.5-7.5 7.5"/></svg></div>${pyProgress}`:'';
        const tc=p.type==='expense'?'expense':p.type==='income'?'income':'transfer';
        const typeLabel=p.type==='expense'?'Expense':p.type==='income'?'Income':'Transfer';
        const acc=db.accounts.find(a=>a.id===p.accountId);
        return `<div class="pp-card is-done" style="border-left-color:#F59E0B;background:rgba(245,158,11,.02);opacity:1;cursor:${py?'pointer':'default'}" ${py?`onclick="openPayableDetail('${py.id}')"`:''}>
          <div class="pp-top">
            <span class="pp-type-badge ${tc}">${typeLabel}</span>
            <span style="font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;padding:3px 9px;border-radius:99px;background:var(--amber-bg);color:var(--amber)">💳 Converted</span>
          </div>
          <div class="pp-cat">${esc(p.category)}</div>
          <div class="pp-amount ${tc}">${fmt(p.amount)}</div>
          <div class="pp-meta-row">${acc?`<span>🏦 ${esc(acc.name)}</span>`:''}${p.desc?`<span>• ${esc(p.desc)}</span>`:''}</div>
          <div class="pp-status-pill upcoming" style="background:var(--amber-bg);color:var(--amber);border-color:rgba(245,158,11,.2)">
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z"/></svg>
            Converted to Debt on ${fmtDate(p.actualDate||p.date)}
          </div>
          ${pyBadge}
        </div>`;
      }).join('')}</div>`;
      html += _ppPaginationHTML('converted', converted.length, _cvPage);
    } else {
      html=`<div class="empty"><div class="empty-icon" style="display:flex;align-items:center;justify-content:center;width:64px;height:64px;border-radius:18px;background:var(--bg3);border:1px solid var(--border);margin:0 auto 12px"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="var(--text3)" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z"/></svg></div><p>No converted payments yet.<br><span style="font-size:11px;color:var(--text3)">Use "Convert to Debt" on a planned payment to track it as an installment bill.</span></p></div>`
    }
  } else {
    if(skipped.length){
      const _skPage = _ppPage.skipped || 0;
      const _skPaged = skipped.slice(_skPage * PP_PAGE_SIZE, (_skPage + 1) * PP_PAGE_SIZE);
      html = `<div class="pp-list">${_skPaged.map(p=>renderCard(p,true)).join('')}</div>`;
      html += _ppPaginationHTML('skipped', skipped.length, _skPage);
    } else {
      html=`<div class="empty"><div class="empty-icon">⏭</div><p>No cancelled payments.</p></div>`;
    }
  }

  el.innerHTML=html;
  _ppRunAnimations(el);
}



function _ppRunAnimations(el) {
  if(typeof _animateCounter !== 'function') return;

  function _animatePpAmount(node, target, duration){
    if(!node) return;
    const sym = (typeof getCurrencyConfig==='function' && getCurrencyConfig().symbol) ? getCurrencyConfig().symbol : '₱';
    const rawVal = typeof parseAmount==='function' ? parseAmount(target) : 0;
    const absVal = Math.abs(rawVal);
    const STEPS = 22;
    const frames = [];
    for(let i=0;i<=STEPS;i++){
      const p = i / STEPS;
      const ease = 1 - Math.pow(1 - p, 4);
      let val = absVal * ease;
      if (p < 0.85) {
        const mag = absVal > 10000 ? 100 : absVal > 1000 ? 10 : 1;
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
          node.textContent = sym + formatted;
        }
      }
      if(fi < unique.length - 1){
        requestAnimationFrame(tick);
      } else {
        node.textContent = target;
      }
    }
    requestAnimationFrame(tick);
  }

  // STEP 0: Zero all animated elements synchronously before delay fires
  // Summary strip values (Pending count, Expenses, Income)
  el.querySelectorAll('.pp-sum-val').forEach(function(node) {
    const raw = node.textContent.trim();
    if(!raw) return;
    node.dataset.ppRollup = raw;
    const sym = raw.match(/[₱$€£¥₩]/)?.[0] || '';
    node.textContent = sym ? (sym + '0') : '0';
  });

  // Card amount heroes — all tabs
  el.querySelectorAll('.pp-card [style*="font-size:22px"], .pp-card .pp-amount').forEach(function(node) {
    const raw = node.textContent.trim();
    if(!raw || raw === '₱0' || raw === '₱0.00') return;
    node.dataset.ppRollup = raw;
    const sym  = raw.match(/[₱$€£¥₩]/)?.[0] || '';
    node.textContent = sym + '0';
  });

  // STEP 1: Summary strip — Wave A (280ms)
  setTimeout(function() {
    el.querySelectorAll('.pp-sum-val[data-pp-rollup]').forEach(function(node) {
      const target = node.dataset.ppRollup;
      delete node.dataset.ppRollup;
      if(target.match(/[₱$€£¥₩]/)) _animatePpAmount(node, target, 600);
      else _animateCounter(node, target, 600);
    });
  }, 280);

  // STEP 2: Card amounts — Wave B (360ms, staggered)
  setTimeout(function() {
    const amtEls = Array.from(el.querySelectorAll('[data-pp-rollup]'));
    amtEls.forEach(function(node, i) {
      setTimeout(function() {
        const target = node.dataset.ppRollup;
        delete node.dataset.ppRollup;
        _animatePpAmount(node, target, 500);
      }, i * 30);
    });
  }, 360);
}



// ─── PLANNED PAYMENT DETAIL SCREEN ──────────────────────────────────────────
window._ppDetailId = null;

function openPlannedDetail(id) {
  const p = db.planned.find(x => x.id === id); if (!p) return;
  window._ppDetailId = id;

  const t = today();
  const acc = db.accounts.find(a => a.id === p.accountId);
  const toAcc = p.toAccountId ? db.accounts.find(a => a.id === p.toAccountId) : null;
  const isOverdue   = p.status==='pending' && p.date < t;
  const isToday     = p.status==='pending' && p.date === t;
  const isDone      = p.status==='done'||p.status==='confirmed'||p.status==='completed';
  const isCancelled = p.status==='skipped'||p.status==='cancelled';
  const isPending   = p.status==='pending';
  const daysOverdue = isOverdue ? Math.floor((new Date(t+'T00:00:00')-new Date(p.date+'T00:00:00'))/(1000*60*60*24)) : 0;

  const typeLabel = p.type==='expense'?'Expense':p.type==='income'?'Income':'Transfer';
  const amtColor  = p.type==='expense'?'var(--rose)':p.type==='income'?'var(--emerald)':'var(--blue)';
  const accentBg  = p.type==='expense'?'background:linear-gradient(135deg,rgba(225,29,72,.12),rgba(255,107,138,.08));border:1px solid rgba(225,29,72,.15)':p.type==='income'?'background:linear-gradient(135deg,rgba(0,200,151,.12),rgba(0,255,170,.08));border:1px solid rgba(0,200,151,.15)':'background:linear-gradient(135deg,rgba(59,130,246,.12),rgba(99,102,241,.08));border:1px solid rgba(59,130,246,.15)';
  const catName   = p.category.replace(/^\S+\s/,'');
  const heroIcRaw = typeof getHeroIcon==='function' ? getHeroIcon(p.category, p.type) : '';
  const heroIc    = heroIcRaw.replace('<svg ','<svg width="22" height="22" ');
  const heroIcSm  = heroIcRaw.replace('<svg ','<svg width="13" height="13" ');
  const CAL_S = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;color:var(--text3)"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5"/></svg>';
  const CRD_S = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;color:var(--text3)"><path d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z"/></svg>';

  document.getElementById('pp-detail-title').textContent = catName;

  document.getElementById('pp-detail-hero').innerHTML = `
    <div style="background:var(--card);border-bottom:1px solid var(--border);padding:16px">
      <div style="display:flex;align-items:center;gap:14px;margin-bottom:14px">
        <div style="width:52px;height:52px;border-radius:15px;${accentBg};display:flex;align-items:center;justify-content:center;flex-shrink:0;color:${amtColor}">${heroIc}</div>
        <div style="flex:1;min-width:0">
          <div style="display:inline-flex;align-items:center;gap:4px;padding:2px 8px;border-radius:99px;font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.6px;border:1px solid var(--border2);color:var(--text3);background:var(--bg3);margin-bottom:6px">${typeLabel}</div>
          <div style="font-size:16px;font-weight:900;letter-spacing:-.4px;color:var(--text)">${esc(catName)}</div>
          ${acc ? `<div style="font-size:11px;color:var(--text3);margin-top:2px">${esc(acc.name)}${toAcc?' → '+esc(toAcc.name):''}</div>` : ''}
        </div>
        <div style="font-family:var(--font);font-size:22px;font-weight:900;color:${amtColor};letter-spacing:-.8px;flex-shrink:0">${fmt(p.amount)}</div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;background:var(--bg3);border-radius:12px;overflow:hidden;border:1px solid var(--border)">
        <div style="padding:10px 8px;text-align:center;border-right:1px solid var(--border)">
          <div style="font-family:var(--font);font-size:12px;font-weight:800;color:${amtColor}">${fmt(p.amount)}</div>
          <div style="font-size:9px;color:var(--text3);font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin-top:2px">Amount</div>
        </div>
        <div style="padding:10px 8px;text-align:center;border-right:1px solid var(--border)">
          <div style="font-family:var(--font);font-size:12px;font-weight:800;color:${isOverdue?'var(--rose)':isToday?'var(--amber)':'var(--text)'}">${fmtDate(p.date)}</div>
          <div style="font-size:9px;color:var(--text3);font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin-top:2px">Date</div>
        </div>
        <div style="padding:10px 8px;text-align:center">
          <div style="font-family:var(--font);font-size:12px;font-weight:800;color:${isOverdue?'var(--rose)':isToday?'var(--amber)':isDone?'var(--emerald)':isCancelled?'var(--text3)':'var(--blue)'}">${isOverdue?daysOverdue+'d ago':isToday?'Today':isDone?'Done':isCancelled?'Cancelled':'Soon'}</div>
          <div style="font-size:9px;color:var(--text3);font-weight:700;text-transform:uppercase;letter-spacing:.5px;margin-top:2px">Status</div>
        </div>
      </div>
      ${p.desc ? `<div style="margin-top:10px;font-size:12px;color:var(--text3)">${esc(p.desc)}</div>` : ''}
    </div>`;

  const actionBtn = document.getElementById('pp-detail-action-btn');
  if (actionBtn) {
    if (isDone || isCancelled) {
      actionBtn.style.display = 'none';
    } else {
      actionBtn.style.display = 'flex';
      actionBtn.textContent = p.type==='income' ? 'Received' : p.type==='transfer' ? 'Execute Transfer' : 'Pay Now';
      actionBtn.style.background = '#22c55e';
    }
  }

  document.getElementById('pp-detail-info').innerHTML = `
    <div style="background:var(--card);border-radius:14px;border:1px solid var(--border);overflow:hidden">
      <div class="rc-info-row"><span class="rc-info-label">Category</span><span class="rc-info-value" style="display:inline-flex;align-items:center;gap:5px">${heroIcSm} <span>${esc(catName)}</span></span></div>
      <div class="rc-info-row"><span class="rc-info-label">Type</span><span class="rc-info-value">${typeLabel}</span></div>
      <div class="rc-info-row"><span class="rc-info-label">Amount</span><span class="rc-info-value" style="font-family:var(--mono);color:${amtColor}">${fmt(p.amount)}</span></div>
      <div class="rc-info-row"><span class="rc-info-label">Scheduled</span><span class="rc-info-value">${fmtDate(p.date)}</span></div>
      <div class="rc-info-row"><span class="rc-info-label">Account</span><span class="rc-info-value">${acc ? esc(acc.name) : '—'}${toAcc ? ' → '+esc(toAcc.name) : ''}</span></div>
      ${p.desc ? `<div class="rc-info-row"><span class="rc-info-label">Notes</span><span class="rc-info-value" style="max-width:60%;text-align:right">${esc(p.desc)}</span></div>` : ''}
      <div class="rc-info-row"><span class="rc-info-label">Status</span><span class="rc-info-value">${isOverdue?'⚠ Overdue '+daysOverdue+'d':isToday?'📅 Due today':isDone?'✓ Completed':isCancelled?'✕ Cancelled':'Upcoming'}</span></div>
    </div>`;

  const STOP_ICO = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18 18 6M6 6l12 12"/></svg>';
  const DEL_ICO  = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"/></svg>';

  const actionsEl = document.getElementById('pp-detail-actions');
  if (actionsEl) {
    let btns = '';
    if (isPending) btns += `<button onclick="_ppConfirmCancel('${id}')" style="flex:1;padding:11px;border-radius:12px;border:none;background:#F59E0B;color:#fff;font-family:var(--font);font-size:13px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px">${STOP_ICO} Cancel</button>`;
    btns += `<button onclick="deletePlannedById('${id}');closePlannedDetail();" style="flex:1;padding:11px;border-radius:12px;border:none;background:#E11D48;color:#fff;font-family:var(--font);font-size:13px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px">${DEL_ICO} Delete</button>`;
    actionsEl.innerHTML = btns;
  }

  showScreen('planned-detail');
}

function closePlannedDetail() {
  window._ppDetailId = null;
  showScreen('planned');
}
