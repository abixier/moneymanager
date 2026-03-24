// ===== PLANNED =====
function showPlannedTab(tab,btn){
  currentPlannedTab=tab;
  document.querySelectorAll('.screen-tab').forEach(t=>t.classList.remove('active'));
  btn.classList.add('active');renderPlanned();
}
function renderPlanned(){
  const c=document.getElementById('goals-content')||document.getElementById('planned-content');
  if(!c)return;
  if(currentPlannedTab==='calendar')renderCalendar(c);
  else if(currentPlannedTab==='list')renderPlannedList(c);
  else if(currentPlannedTab==='overdue')renderOverdue(c);
  else renderLogs(c);
}

// ===== CALENDAR WITH DAILY TOTALS =====
function renderCalendar(container){
  const now=new Date();
  if(!calYear)calYear=now.getFullYear();
  if(calMonth===undefined)calMonth=now.getMonth();
  const todayStr=today();
  const firstDow=new Date(calYear,calMonth,1).getDay();
  const daysInMonth=new Date(calYear,calMonth+1,0).getDate();
  const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];

  // Build maps
  const txMap={},plMap={};
  db.transactions.forEach(tx=>{
    const k=tx.date;
    if(!txMap[k])txMap[k]={exp:0,inc:0};
    if(tx.type==='expense')txMap[k].exp+=tx.amount;
    else if(tx.type==='income')txMap[k].inc+=tx.amount;
  });
  db.planned.filter(p=>p.status==='pending').forEach(p=>{
    if(!plMap[p.date])plMap[p.date]={hasPlanned:false,hasOverdue:false,hasPayable:false,hasGoal:false,hasRecur:false};
    plMap[p.date].hasPlanned=true;
    if(p.date<todayStr)plMap[p.date].hasOverdue=true;
  });

  // Payable dots — only UNPAID scheduled dates
  const ms2=`${calYear}-${String(calMonth+1).padStart(2,'0')}-01`;
  const me2=localMonthEnd(calYear,calMonth);
  db.payables.filter(p=>p.status==='active'&&p.dueDay&&p.monthlyPayment>0).forEach(py=>{
    try {
      const sched=generatePayableSchedule(py);
      sched.filter(s=>s.status==='overdue'||s.status==='current'||s.status==='upcoming').forEach(s=>{
        if(s.date>=ms2&&s.date<=me2){
          if(!plMap[s.date])plMap[s.date]={hasPlanned:false,hasOverdue:false,hasPayable:false,hasGoal:false,hasRecur:false};
          plMap[s.date].hasPayable=true;
          if(s.status==='overdue')plMap[s.date].hasOverdue=true;
        }
      });
    } catch(e){}
  });

  // Recurring dots — only upcoming/missed occurrences
  db.recurring.filter(r=>r.status!=='paused').forEach(r=>{
    try {
      const sched=generateRecurringSchedule(r);
      sched.filter(s=>s.status==='upcoming'||s.status==='current'||s.status==='missed').forEach(s=>{
        if(s.date>=ms2&&s.date<=me2){
          if(!plMap[s.date])plMap[s.date]={hasPlanned:false,hasOverdue:false,hasPayable:false,hasGoal:false,hasRecur:false};
          plMap[s.date].hasRecur=true;
          if(s.status==='missed')plMap[s.date].hasOverdue=true;
        }
      });
    } catch(e){}
  });

  // Goal target dates
  db.goals.filter(g=>g.targetDate&&g.status!=='achieved').forEach(g=>{
    if(g.targetDate>=ms2&&g.targetDate<=me2){
      if(!plMap[g.targetDate])plMap[g.targetDate]={hasPlanned:false,hasOverdue:false,hasPayable:false,hasGoal:false,hasRecur:false};
      plMap[g.targetDate].hasGoal=true;
    }
  });

  let cells='';
  for(let i=0;i<firstDow;i++)cells+=`<div class="cal-cell empty"></div>`;
  for(let d=1;d<=daysInMonth;d++){
    const ds=`${calYear}-${String(calMonth+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const isToday=ds===todayStr;
    const isSel=ds===calSelectedDate;
    const td=txMap[ds];
    const pd=plMap[ds];
    let dotHtml='';
    // Red background for ANY past date with a missed/unresolved event
    const isPastOverdue2 = !isToday && ds < todayStr && pd && (pd.hasOverdue || pd.hasPayable || pd.hasRecur || pd.hasPlanned);
    if(pd){
      if(pd.hasOverdue) dotHtml+=`<div class="cal-dot" style="background:var(--rose)"></div>`;
      if(pd.hasPayable) dotHtml+=`<div class="cal-dot" style="background:var(--amber)"></div>`;
      if(pd.hasPlanned) dotHtml+=`<div class="cal-dot planned"></div>`;
      if(pd.hasGoal)    dotHtml+=`<div class="cal-dot" style="background:var(--emerald)"></div>`;
      if(pd.hasRecur)   dotHtml+=`<div class="cal-dot" style="background:rgba(20,184,166,1)"></div>`;
    }
    const evClass = isPastOverdue2 ? 'cal-ev-overdue' : '';
    cells+=`<div class="cal-cell${isToday?' today':''}${isSel?' selected':''} ${evClass} ${td||dotHtml?'':'empty-day'}" onclick="calCellClick('${ds}')">
      <div class="cal-num">${d}</div>
      ${td&&td.exp>0?`<div class="cal-exp">-${shortFmt(td.exp)}</div>`:''}
      ${td&&td.inc>0?`<div class="cal-inc">+${shortFmt(td.inc)}</div>`:''}
      ${dotHtml?`<div style="display:flex;justify-content:center;flex-wrap:wrap;margin-top:1px">${dotHtml}</div>`:''}
    </div>`;
  }

  const dayDetailHtml=calSelectedDate?buildDayDetail(calSelectedDate):'';

  container.innerHTML=`
    <div class="card">
      <div class="cal-nav">
        <button onclick="calNav(-1)">‹</button>
        <div class="cal-month">${MONTHS[calMonth]} ${calYear}</div>
        <button onclick="calNav(1)">›</button>
      </div>
      <div class="cal-day-labels">${['Su','Mo','Tu','We','Th','Fr','Sa'].map(l=>`<div class="cal-dl">${l}</div>`).join('')}</div>
      <div class="cal-grid">${cells}</div>
      <div style="display:flex;gap:10px;font-size:10px;color:var(--text3);margin-top:10px;flex-wrap:wrap">
        <span style="color:var(--expense)">▪ Expenses</span>
        <span style="color:var(--income)">▪ Income</span>
        <span style="color:var(--rose)">🔴 Overdue</span>
        <span style="color:var(--amber)">🟡 Debt</span>
        <span style="color:var(--planned)">🟠 Planned</span>
        <span style="color:var(--emerald)">🟢 Goal</span>
        <span style="color:var(--violet)">🔵 Recurring</span>
      </div>
    </div>
    ${dayDetailHtml}
  `;
}

function shortFmt(n){
  if(n>=1000000)return(n/1000000).toFixed(1)+'M';
  if(n>=1000)return(n/1000).toFixed(1)+'K';
  return n.toFixed(0);
}

function calCellClick(ds){
  if(calSelectedDate===ds){calSelectedDate=null;}else{calSelectedDate=ds;}
  renderPlanned();
}

function buildDayDetail(ds){
  const dayTxs=db.transactions.filter(t=>t.date===ds);
  const dayPlanned=db.planned.filter(p=>p.date===ds&&p.status==='pending'&&!p.payableId);
  const dayExp=dayTxs.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);
  const dayInc=dayTxs.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
  const dayNet=dayInc-dayExp;

  let txHtml='';
  if(dayTxs.length){
    txHtml=`<div style="margin-bottom:8px">
      ${dayTxs.map(tx=>{
        const acc=db.accounts.find(a=>a.id===tx.accountId);
        const sign=tx.type==='expense'?'-':tx.type==='income'?'+':'⇄';
        return `<div class="tx-item" onclick="viewTx('${tx.id}')" style="border-bottom:1px solid var(--border);padding:10px 0">
          <div class="tx-icon ${tx.type}" style="width:34px;height:34px;font-size:14px">${tx.category.split(' ')[0]}</div>
          <div class="tx-info">
            <div class="tx-cat" style="font-size:12px">${tx.category.replace(/^\S+\s/,'')}</div>
            <div class="tx-desc">${acc?acc.name:''}${tx.desc?' • '+tx.desc:''}</div>
          </div>
          <div class="tx-right"><div class="tx-amount ${tx.type}" style="font-size:13px">${sign} ${fmt(tx.amount)}</div></div>
        </div>`;
      }).join('')}
    </div>`;
  }

  let plHtml='';
  if(dayPlanned.length){
    plHtml=`<div style="margin-top:10px"><div style="font-size:11px;color:var(--text2);font-weight:600;text-transform:uppercase;letter-spacing:1px;margin-bottom:6px">Planned Activities</div>${renderPlannedItemsHTML(dayPlanned)}</div>`;
  }

  return `<div class="day-detail-panel">
    <div class="day-detail-header">
      <div>
        <div style="font-size:14px;font-weight:700">${fmtShort(ds)}</div>
        <div style="display:flex;gap:10px;margin-top:4px;font-size:11px">
          ${dayInc>0?`<span style="color:var(--income)">+${fmt(dayInc)}</span>`:''}
          ${dayExp>0?`<span style="color:var(--expense)">-${fmt(dayExp)}</span>`:''}
          <span style="color:${dayNet>=0?'var(--accent2)':'var(--danger)'}">Net: ${fmt(dayNet)}</span>
        </div>
      </div>
      <div style="display:flex;gap:6px">
        <button class="day-detail-close" onclick="openAddTransactionForDate('${ds}')">➕</button>
        <button class="day-detail-close" onclick="calSelectedDate=null;renderPlanned()">✕</button>
      </div>
    </div>
    ${dayTxs.length?txHtml:'<div style="text-align:center;color:var(--text3);font-size:12px;padding:12px 0">No transactions on this day</div>'}
    ${plHtml}
  </div>`;
}

function openAddTransactionForDate(ds){
  if(ds > today()){
    showToast('⚠️ Cannot add transactions for future dates. Use the Planned tab instead.','error');
    return;
  }
  openAddTransaction();
  setTimeout(()=>{
    document.getElementById('tx-date').value=ds;
    document.getElementById('tx-date').max=today();
  },100);
}

function calNav(dir){calMonth+=dir;if(calMonth<0){calMonth=11;calYear--;}if(calMonth>11){calMonth=0;calYear++;}calSelectedDate=null;renderPlanned();}

// ===== PLANNED LIST =====
function renderPlannedList(container){
  const pending=db.planned.filter(p=>p.status==='pending').sort((a,b)=>a.date.localeCompare(b.date));
  const done=db.planned.filter(p=>p.status==='done').sort((a,b)=>b.date.localeCompare(a.date));
  if(!pending.length&&!done.length){container.innerHTML=`<div class="empty"><div class="empty-icon">📅</div><p>No planned activities.<br>Tap + to add one.</p></div>`;return;}
  let html='';
  if(pending.length){html+=`<div class="section-title">Pending (${pending.length})</div>${renderPlannedItemsHTML(pending)}`;}
  if(done.length){html+=`<div class="section-title" style="margin-top:16px">Completed (${done.length})</div>${done.slice(0,15).map(p=>{const acc=db.accounts.find(a=>a.id===p.accountId);return`<div class="planned-item" style="opacity:0.55"><div class="planned-header"><div class="planned-cat">${esc(p.category)}</div><div class="planned-amount" style="color:var(--income)">${fmt(p.amount)}</div></div><div class="planned-meta"><span class="planned-badge done">DONE</span><span>${acc?acc.name:''}</span><span>${fmtDate(p.actualDate||p.date)}</span></div></div>`;}).join('')}`;}
  container.innerHTML=html;
}
function renderOverdue(container){
  const t=today();
  const overdue=db.planned.filter(p=>p.status==='pending'&&p.date<t).sort((a,b)=>a.date.localeCompare(b.date));
  if(!overdue.length){container.innerHTML=`<div class="empty"><div class="empty-icon">✅</div><p>No overdue activities!<br>You're all caught up.</p></div>`;return;}
  container.innerHTML=`<div style="background:rgba(255,107,107,0.1);border:1px solid var(--overdue);border-radius:12px;padding:12px;margin-bottom:12px;font-size:12px;color:var(--overdue)">⚠️ You have ${overdue.length} overdue ${overdue.length===1?'activity':'activities'}. Please review them.</div>${renderPlannedItemsHTML(overdue)}`;
}
function renderLogs(container){
  if(!db.logs.length){container.innerHTML=`<div class="empty"><div class="empty-icon">📜</div><p>No change logs yet.</p></div>`;return;}
  container.innerHTML=`<div class="card">${db.logs.slice(0,100).map(log=>{const dt=new Date(log.timestamp);const ts=dt.toLocaleDateString('en-US',{month:'short',day:'numeric'})+' '+dt.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'});return`<div class="log-item"><div class="log-header"><div><span class="log-type ${log.type}">${log.type.toUpperCase().replace('-',' ')}</span></div><div class="log-time">${ts}</div></div><div class="log-detail">${log.detail}</div></div>`;}).join('')}</div>`;
}


/* ── Planned payment kebab menu helpers ─────────────────── */
/* ── Unified kebab menu system ─────────────────────────────
   All three screens (recurring/planned-list/planned-full)
   share one toggle + close + outside-click handler.        */
function togglePlMenu(id) { _openKebabMenu('pl-menu-' + id); }
function deletePlannedById(id) {
  showConfirm('Delete Planned Payment?', 'This cannot be undone.', () => {
    db.planned = db.planned.filter(p => p.id !== id);
    saveDB(); showToast('Deleted', 'error');
    renderPlanned(); updateOverdueBadge();
  });
}


function togglePpMenu(id) { _openKebabMenu('pp-menu-' + id); }
function closeAllPpMenus() { closeAllKebabMenus(); }
function closeAllPlMenus() { closeAllKebabMenus(); }

function renderPlannedItemsHTML(items){
  const t=today();
  return items.map(p=>{
    const acc=db.accounts.find(a=>a.id===p.accountId);
    const toAcc=p.toAccountId?db.accounts.find(a=>a.id===p.toAccountId):null;
    const status=p.date<t?'overdue':p.date===t?'today':'upcoming';
    const tc=p.type==='expense'?'var(--expense)':p.type==='income'?'var(--income)':'var(--transfer)';
    // Balance check for payable-linked items
    let balWarn='';
    if(p.payableId&&acc&&p.amount>acc.balance){
      const py=db.payables.find(py=>py.id===p.payableId);
      balWarn=`<div style="background:rgba(255,107,107,0.1);border:1px solid var(--overdue);border-radius:8px;padding:8px 10px;font-size:11px;color:var(--overdue);margin-top:6px">⚠️ ${esc(acc.name)} has only ${fmt(acc.balance)} — not enough for this ${py?py.name:'payable'} payment of ${fmt(p.amount)}. Please transfer funds before this date.</div>`;
    }
    return `<div class="planned-item ${status}">
      <div class="planned-header">
        <div class="planned-cat">${esc(p.category)}${p.payableId?' 💳':''}</div>
        <div class="planned-amount" style="color:${tc}">${fmt(p.amount)}</div>
      </div>
      <div class="planned-meta">
        <span class="planned-badge ${status}">${status.toUpperCase()}</span>
        <span>${acc?acc.name:''}${toAcc?' → '+toAcc.name:''}</span>
        <span>${fmtDate(p.date)}</span>
      </div>
      ${p.desc?`<div style="font-size:11px;color:var(--text3);margin-top:4px">${esc(p.desc)}</div>`:''}
      ${balWarn}
      <div class="recur-actions" onclick="event.stopPropagation()">
        <button class="rc-btn-primary ${p.type==='income'?'income-btn':p.type==='transfer'?'income-btn':''}" onclick="openConfirmPlanned('${p.id}')">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>
          ${p.type==='income'?'Mark Received':p.type==='transfer'?'Execute Transfer':'Confirm Payment'}
        </button>
        <div style="position:relative" id="pl-menu-wrap-${p.id}">
          <button class="rc-kebab-btn" onclick="togglePlMenu('${p.id}')" title="More options">⋯</button>
          <div class="rc-menu" id="pl-menu-${p.id}" style="display:none">
            <button class="rc-menu-item" onclick="closeAllPlMenus();openEditPlanned('${p.id}')">
              <span class="rc-mi-ico" style="background:var(--bg3)">✏️</span> Edit
            </button>
            <button class="rc-menu-item warn" onclick="closeAllPlMenus();quickSkip('${p.id}')">
              <span class="rc-mi-ico" style="background:var(--amber-bg)">⏭</span> Skip
            </button>
            <button class="rc-menu-item danger" onclick="closeAllPlMenus();deletePlannedById('${p.id}')">
              <span class="rc-mi-ico" style="background:var(--rose-bg)">🗑</span> Delete
            </button>
          </div>
        </div>
      </div>
    </div>`;
  }).join('');
}

// ===== PLANNED CRUD =====
function openAddPlanned(prefillDate){
  editingPlannedId=null;currentPlannedType='expense';
  document.getElementById('modal-planned-title').textContent='Add Planned Payment';
  document.getElementById('pl-amount').value='';
  document.getElementById('pl-ref').value='';
  document.getElementById('pl-desc').value='';
  document.getElementById('pl-date').value=prefillDate||today();
  const delBtn=document.getElementById('pl-delete-btn');if(delBtn)delBtn.style.display='none';
  const saveBtn=document.getElementById('pl-save-btn');if(saveBtn)saveBtn.textContent='Save Planned Payment';
  // Set type pills (new tx-type-pill style)
  document.querySelectorAll('#modal-planned .tx-type-pill').forEach(b=>b.classList.remove('active'));
  const expBtn=document.querySelector('#modal-planned .tx-type-pill.expense');if(expBtn)expBtn.classList.add('active');
  currentPlannedType='expense';
  buildPlannedCategoryPicker('expense');
  const defaultId=(db.accounts.find(a=>a.isDefault)||db.accounts[0])?.id||'';
  fillAccDropdowns();
  _renderPlannedAccScrollers(defaultId);
  openModal('modal-planned');
  if(typeof _initModalSwipe==='function') _initModalSwipe('modal-planned');
}
function setPlannedType(type,btn){
  currentPlannedType=type;
  // Support both old .type-tab and new .tx-type-pill
  document.querySelectorAll('#modal-planned .type-tab,#modal-planned .tx-type-pill').forEach(t=>t.classList.remove('active'));
  if(btn) btn.classList.add('active');
  const cats=type==='expense'?EXPENSE_CATS:type==='income'?INCOME_CATS:TRANSFER_CATS;
  const sel=document.getElementById('pl-category');
  if(sel) sel.innerHTML=cats.map(c=>`<option value="${c}">${c}</option>`).join('');
  const ag=document.getElementById('pl-account-group'),fg=document.getElementById('pl-from-group'),tg=document.getElementById('pl-to-group');
  if(type==='transfer'){if(ag)ag.style.display='none';if(fg)fg.style.display='';if(tg)tg.style.display='';}
  else{if(ag)ag.style.display='';if(fg)fg.style.display='none';if(tg)tg.style.display='none';}
  buildPlannedCategoryPicker(type);
  fillAccDropdowns();
  const selId=(db.accounts.find(a=>a.isDefault)||db.accounts[0])?.id||'';
  _renderPlannedAccScrollers(selId);
}
function setQuickDate(days){const d=new Date();d.setDate(d.getDate()+days);document.getElementById('pl-date').value=d.toISOString().split('T')[0];}
function savePlanned(){
  const amount=parseFloat(document.getElementById('pl-amount').value);
  const category=document.getElementById('pl-category').value;
  const date=document.getElementById('pl-date').value;
  const ref=document.getElementById('pl-ref').value.trim();
  const desc=document.getElementById('pl-desc').value.trim();
  const desc_val=document.getElementById('pl-desc').value.trim();
  if(!desc_val){
    if(typeof _shakeEl==='function') _shakeEl(document.getElementById('pl-desc'));
    showToast('Please enter a record name','error');return;
  }
  if(!amount||amount<=0){
    if(typeof _shakeEl==='function') _shakeEl(document.getElementById('pl-amount-hero'));
    showToast('Please enter a valid amount','error');return;
  }
  if(amount<0){
    if(typeof _shakeEl==='function') _shakeEl(document.getElementById('pl-amount-hero'));
    showToast('Amount cannot be negative','error');return;
  }
  if(!date){showToast('Please select a date','error');return;}
  let accountId,toAccountId;
  if(currentPlannedType==='transfer'){
    accountId=document.getElementById('pl-from-account').value;
    toAccountId=document.getElementById('pl-to').value;
    if(accountId===toAccountId){showToast('Cannot transfer to same account','error');return;}
    // Block if source account has insufficient balance
    const fromAcc=db.accounts.find(a=>a.id===accountId);
    if(fromAcc&&amount>fromAcc.balance){
      if(typeof _shakeEl==='function'){
        _shakeEl(document.getElementById('pl-amount-hero'));
        _shakeEl(document.getElementById('pl-from-cards'));
      }
      const warn=document.getElementById('pl-balance-warning');
      const warnTxt=document.getElementById('pl-balance-warning-text');
      if(warn&&warnTxt){warnTxt.textContent=`${esc(fromAcc.name)} has ${fmt(fromAcc.balance)} — shortfall of ${fmt(amount-fromAcc.balance)}`;warn.style.display='flex';}
      showToast(`Insufficient balance in ${esc(fromAcc.name)}`,'error');return;
    }
  } else {
    accountId=document.getElementById('pl-account').value;
    // Block expense if account has insufficient balance
    if(currentPlannedType==='expense'){
      const acc=db.accounts.find(a=>a.id===accountId);
      if(acc&&amount>acc.balance){
        if(typeof _shakeEl==='function'){
          _shakeEl(document.getElementById('pl-amount-hero'));
          _shakeEl(document.getElementById('pl-acc-cards'));
        }
        const warn=document.getElementById('pl-balance-warning');
        const warnTxt=document.getElementById('pl-balance-warning-text');
        if(warn&&warnTxt){warnTxt.textContent=`${esc(acc.name)} has ${fmt(acc.balance)} — shortfall of ${fmt(amount-acc.balance)}`;warn.style.display='flex';}
        showToast(`Insufficient balance in ${esc(acc.name)}`,'error');return;
      }
    }
  }
  if(editingPlannedId){const old=db.planned.find(p=>p.id===editingPlannedId);if(old&&old.date!==date)addLog('date-changed',`Date changed: ${fmtDate(old.date)} → ${fmtDate(date)} | ${old.category} ${fmt(old.amount)}`,editingPlannedId,'planned');db.planned=db.planned.filter(p=>p.id!==editingPlannedId);}
  const pl={id:editingPlannedId||uid(),type:currentPlannedType,amount,category,accountId,toAccountId,date,ref,desc,status:'pending',originalDate:date,createdAt:Date.now()};
  db.planned.unshift(pl);
  if(!editingPlannedId)addLog('created',`Planned ${pl.type}: ${pl.category} ${fmt(amount)} on ${fmtDate(date)}`,pl.id,'planned');
  saveDB();closeModal('modal-planned');showToast(editingPlannedId?'Planned activity updated!':'Planned activity saved! 📅');
  editingPlannedId=null;renderPlanned();updateOverdueBadge();
}
function openEditPlanned(id){
  const pl=db.planned.find(p=>p.id===id);if(!pl)return;
  editingPlannedId=id;currentPlannedType=pl.type;
  document.getElementById('modal-planned-title').textContent='Edit Planned Payment';
  document.getElementById('pl-delete-btn').style.display='';
  document.getElementById('pl-save-btn').textContent='Update';
  setPlannedType(pl.type,document.querySelector(`#modal-planned .type-tab.${pl.type}`));
  document.getElementById('pl-amount').value=pl.amount;
  document.getElementById('pl-date').value=pl.date;
  document.getElementById('pl-ref').value=pl.ref||'';
  document.getElementById('pl-desc').value=pl.desc||'';
  const cats=pl.type==='expense'?EXPENSE_CATS:pl.type==='income'?INCOME_CATS:TRANSFER_CATS;
  document.getElementById('pl-category').innerHTML=cats.map(c=>`<option value="${c}"${c===pl.category?' selected':''}>${c}</option>`).join('');
  if(pl.type==='transfer'){document.getElementById('pl-from-account').value=pl.accountId;document.getElementById('pl-to').value=pl.toAccountId;}
  else document.getElementById('pl-account').value=pl.accountId;
  fillAccDropdowns();
  buildPlannedCategoryPicker(pl.type);
  _renderPlannedAccScrollers(pl.accountId||'');
  openModal('modal-planned');
  if(typeof _initModalSwipe==='function') _initModalSwipe('modal-planned');
}
function deletePlanned(){showConfirm('Delete Planned Payment?','',()=>{db.planned=db.planned.filter(p=>p.id!==editingPlannedId);saveDB();closeModal('modal-planned');showToast('Deleted','error');editingPlannedId=null;renderPlanned();updateOverdueBadge();});}

// ===== CONFIRM PLANNED =====
function openConfirmPlanned(id){
  const pl=db.planned.find(p=>p.id===id);if(!pl)return;
  confirmingPlannedId=id;
  const tc=pl.type==='expense'?'var(--rose)':pl.type==='income'?'var(--emerald)':'var(--blue)';
  const sign=pl.type==='expense'?'−':pl.type==='income'?'+':'⇄';
  const typeLabel=pl.type==='expense'?'Expense':pl.type==='income'?'Income':'Transfer';
  const amtColor=tc;
  const accentBg=pl.type==='expense'?'background:linear-gradient(135deg,rgba(225,29,72,.12),rgba(255,107,138,.08));border:1px solid rgba(225,29,72,.15)':pl.type==='income'?'background:linear-gradient(135deg,rgba(0,200,151,.12),rgba(0,255,170,.08));border:1px solid rgba(0,200,151,.15)':'background:linear-gradient(135deg,rgba(59,130,246,.12),rgba(99,102,241,.08));border:1px solid rgba(59,130,246,.15)';
  const catName=pl.category.replace(/^\S+\s/,'');
  const heroIcRaw=typeof getHeroIcon==='function'?getHeroIcon(pl.category,pl.type):'';
  const heroIc=heroIcRaw.replace('<svg ','<svg width="22" height="22" ');
  const t=today();
  const daysAgo=pl.date<t?Math.ceil((new Date(t+'T00:00:00')-new Date(pl.date+'T00:00:00'))/(1000*60*60*24)):0;
  const isOver=pl.date<t; const isToday=pl.date===t;
  const statusBadge=isOver
    ?`<span style="background:${daysAgo>=7?'rgba(225,29,72,.25)':'var(--rose-bg)'};color:var(--rose);border:1px solid rgba(225,29,72,.3);border-radius:6px;padding:2px 8px;font-size:9px;font-weight:800">${daysAgo}d overdue</span>`
    :isToday
    ?`<span style="background:var(--amber-bg);color:var(--amber);border:1px solid rgba(245,158,11,.25);border-radius:6px;padding:2px 8px;font-size:9px;font-weight:800">Due today</span>`
    :`<span style="background:var(--blue-bg);color:var(--blue);border:1px solid rgba(59,130,246,.2);border-radius:6px;padding:2px 8px;font-size:9px;font-weight:800">${fmtDate(pl.date)}</span>`;

  document.getElementById('confirm-planned-detail').innerHTML=`
    <div style="background:var(--card);border:1px solid var(--border);border-radius:14px;padding:14px 16px">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px">
        <div style="width:44px;height:44px;border-radius:12px;${accentBg};display:flex;align-items:center;justify-content:center;flex-shrink:0;color:${amtColor}">${heroIc}</div>
        <div style="flex:1;min-width:0">
          <div style="font-size:15px;font-weight:900;letter-spacing:-.3px;color:var(--text)">${esc(catName)}</div>
          <span style="font-size:8px;font-weight:800;text-transform:uppercase;letter-spacing:.5px;padding:2px 7px;border-radius:99px;background:${pl.type==='expense'?'var(--rose-bg)':pl.type==='income'?'var(--emerald-bg)':'var(--blue-bg)'};color:${tc}">${typeLabel}</span>
        </div>
        ${statusBadge}
      </div>
      <div style="font-family:var(--font);font-size:28px;font-weight:900;color:${tc};letter-spacing:-1px;line-height:1">${sign}${fmt(pl.amount)}</div>
    </div>`;

  // Account scroller — use recurPay helper (keeps hidden select in sync)
  const accEl=document.getElementById('confirm-account');
  if(accEl){ accEl.innerHTML=db.accounts.map(a=>`<option value="${a.id}"${a.id===pl.accountId?' selected':''}>${esc(a.name)}</option>`).join(''); }
  if(typeof _renderRecurPayAccScroller==='function') _renderRecurPayAccScroller('confirm-acc-scroller','confirm-account',pl.accountId);

  // Convert-to-payable account dropdown
  const cvOpts='<option value="">-- Choose account --</option>'+db.accounts.map(a=>`<option value="${a.id}"${a.id===pl.accountId?' selected':''}>${esc(a.name)}</option>`).join('');
  const cvEl=document.getElementById('convert-payable-account'); if(cvEl) cvEl.innerHTML=cvOpts;

  // Pre-fill convert form
  const cvName=document.getElementById('convert-payable-name'); if(cvName) cvName.value=pl.category.replace(/^\S+\s/,'');
  const cvMonthly=document.getElementById('convert-payable-monthly'); if(cvMonthly) cvMonthly.value=pl.amount;
  const cvDue=document.getElementById('convert-payable-dueday'); if(cvDue) cvDue.value=new Date(pl.date+'T00:00:00').getDate();

  document.getElementById('confirm-actual-date').value=t;
  const feeEl=document.getElementById('confirm-tx-fee'); if(feeEl) feeEl.value='';
  const lateFeeEl=document.getElementById('confirm-late-fee'); if(lateFeeEl) lateFeeEl.value='';
  // Reset fees collapsible
  const cpF=document.getElementById('cp-more-fields'); const cpC=document.getElementById('cp-more-chevron');
  if(cpF){cpF.classList.remove('open');cpF.style.maxHeight='0';cpF.style.opacity='0';}
  if(cpC) cpC.style.transform='rotate(0deg)';

  setPPMode('pay');
  onConfirmAccChange();
  openModal('modal-confirm-planned');
  if(typeof _initModalSwipe==='function') _initModalSwipe('modal-confirm-planned');
}
function setPPMode(mode){
  const isPay = mode==='pay';
  document.getElementById('pp-pay-section').style.display=isPay?'block':'none';
  document.getElementById('pp-payable-section').style.display=isPay?'none':'block';
  const payBtn=document.getElementById('pp-mode-pay');
  const pyBtn=document.getElementById('pp-mode-payable');
  if(payBtn){payBtn.style.background=isPay?'var(--card)':'transparent';payBtn.style.color=isPay?'var(--text)':'var(--text3)';payBtn.style.boxShadow=isPay?'0 1px 4px rgba(0,0,0,.15)':'none';}
  if(pyBtn){pyBtn.style.background=isPay?'transparent':'var(--card)';pyBtn.style.color=isPay?'var(--text3)':'var(--text)';pyBtn.style.boxShadow=isPay?'none':'0 1px 4px rgba(0,0,0,.15)';}
  // Dynamic account label: Deduct from (expense) / Deposit to (income) / Transfer from (transfer)
  if(isPay){
    const pl=db.planned.find(p=>p.id===confirmingPlannedId);
    const lbl=document.getElementById('pp-acc-label');
    if(lbl&&pl){
      lbl.textContent = pl.type==='income' ? 'Deposit to' : pl.type==='transfer' ? 'Transfer from' : 'Deduct from';
    }
    // Render convert-to-debt account scroller when switching to pay mode (pre-render)
  } else {
    // Render convert-to-debt account scroller
    const pl=db.planned.find(p=>p.id===confirmingPlannedId);
    const defId=pl?pl.accountId:(db.accounts.find(a=>a.isDefault)||db.accounts[0])?.id||'';
    if(typeof _renderAccCards==='function') _renderAccCards('convert-payable-acc-scroller','convert-payable-account',defId);
    else if(typeof _renderRecurPayAccScroller==='function') _renderRecurPayAccScroller('convert-payable-acc-scroller','convert-payable-account',defId);
  }
}

function onConfirmAccChange(){
  const pl=db.planned.find(p=>p.id===confirmingPlannedId);if(!pl)return;
  const accEl=document.getElementById('confirm-account');if(!accEl)return;
  const acc=db.accounts.find(a=>a.id===accEl.value);
  const hint=document.getElementById('confirm-acc-balance-hint');
  const warn=document.getElementById('confirm-balance-warning');
  const warnTxt=document.getElementById('confirm-balance-warning-text');
  // Refresh scroller to show new selection
  if(typeof _renderRecurPayAccScroller==='function') _renderRecurPayAccScroller('confirm-acc-scroller','confirm-account',accEl.value);
  if(acc){
    const enough=acc.balance>=pl.amount;
    if(hint) hint.innerHTML=`Balance: <strong style="color:${enough?'var(--emerald)':'var(--rose)'}">${fmt(acc.balance)}</strong>${!enough?` — <span style="color:var(--rose);font-weight:700">Shortfall: ${fmt(pl.amount-acc.balance)}</span>`:''}`;
    if(warn&&warnTxt){
      if(!enough&&(pl.type==='expense'||pl.type==='transfer')){
        warn.style.display='flex';
        warnTxt.textContent=`Insufficient balance. ${esc(acc.name)} has ${fmt(acc.balance)}.`;
      } else { warn.style.display='none'; }
    }
  }
}

function executeConvertToPayable(){
  const pl=db.planned.find(p=>p.id===confirmingPlannedId);if(!pl)return;
  const name=document.getElementById('convert-payable-name').value.trim();
  const accountId=document.getElementById('convert-payable-account').value;
  const dueDay=parseInt(document.getElementById('convert-payable-dueday').value)||null;
  const monthly=parseFloat(document.getElementById('convert-payable-monthly').value)||pl.amount;
  if(!name){showToast('Please enter a payable name','error');return;}
  const newPayable={
    id:uid(),name,type:'other',
    totalAmount:pl.amount,paidAmount:0,remaining:pl.amount,
    monthlyPayment:monthly,interestRate:0,dueDay,
    allowOverpay:false,singleMonthOnly:false,
    linkedAccount:accountId||pl.accountId||null,
    notes:`Converted from Planned Payment: ${pl.category} (${fmtDate(pl.date)})`,
    status:'active',payments:[],createdAt:Date.now()
  };
  db.payables.push(newPayable);
  // Mark planned as done (converted)
  pl.status='done';pl.actualDate=today();pl.confirmedAt=Date.now();pl.convertedToPayable=newPayable.id;
  addLog('converted',`Converted planned "${pl.category}" to payable "${name}"`,pl.id,'planned');
  saveDB();closeModal('modal-confirm-planned');
  showToast(`💳 Converted to Debt: ${name}`);
  // Switch to Converted tab
  currentPlannedScreenTab = 'converted';
  document.querySelectorAll('.pp-tab').forEach(t=>{
    const active = t.getAttribute('onclick')&&t.getAttribute('onclick').includes("'converted'");
    t.classList.toggle('active', active);
  });
  renderPlannedScreenStandalone();renderPayables();updateOverdueBadge();renderHome();
}
function executeConfirmPlanned(){
  const pl=db.planned.find(p=>p.id===confirmingPlannedId);if(!pl)return;
  const actualDate=document.getElementById('confirm-actual-date').value||today();
  const selAccEl=document.getElementById('confirm-account');
  const useAccountId=selAccEl&&selAccEl.value?selAccEl.value:pl.accountId;
  const txFee=parseFloat(document.getElementById('confirm-tx-fee')?.value)||0;
  const lateFee=parseFloat(document.getElementById('confirm-late-fee')?.value)||0;
  const totalOut=pl.amount+txFee+lateFee;
  // Balance validation with shake
  if(pl.type==='expense'||pl.type==='transfer'){
    const acc=db.accounts.find(a=>a.id===useAccountId);
    if(acc&&totalOut>acc.balance){
      const warn=document.getElementById('confirm-balance-warning');
      const warnTxt=document.getElementById('confirm-balance-warning-text');
      if(warn&&warnTxt){warn.style.display='flex';warnTxt.textContent=`Insufficient balance. ${esc(acc.name)} has ${fmt(acc.balance)}.`;}
      if(typeof _shakeEl==='function'){_shakeEl(document.getElementById('confirm-acc-scroller'));_shakeEl(document.getElementById('confirm-balance-warning'));}
      return;
    }
  }
  const txDesc=`${catStrip(pl.category)} [Planned: ${fmtDate(pl.originalDate||pl.date)}]`;
  const tx={id:uid(),type:pl.type,amount:pl.amount,category:pl.category,accountId:useAccountId,toAccountId:pl.toAccountId,date:actualDate,ref:pl.ref||'',desc:txDesc,receipt:null,createdAt:Date.now(),fromPlanned:pl.id};
  db.transactions.unshift(tx);applyTransaction(tx);
  if(txFee>0){
    const feeAcc=db.accounts.find(a=>a.id===useAccountId);if(feeAcc)feeAcc.balance-=txFee;
    db.transactions.unshift({id:uid(),type:'expense',amount:txFee,category:'💳 Fees',accountId:useAccountId,date:actualDate,ref:'',desc:`Transaction Fee: ${catStrip(pl.category)}`,receipt:null,createdAt:Date.now()});
    addLog('created',`Transaction fee: ${fmt(txFee)}`,pl.id,'planned');
  }
  if(lateFee>0){
    const feeAcc=db.accounts.find(a=>a.id===useAccountId);if(feeAcc)feeAcc.balance-=lateFee;
    db.transactions.unshift({id:uid(),type:'expense',amount:lateFee,category:'💳 Fees',accountId:useAccountId,date:actualDate,ref:'',desc:`Late Fee: ${catStrip(pl.category)}`,receipt:null,createdAt:Date.now()});
    addLog('created',`Late fee: ${fmt(lateFee)}`,pl.id,'planned');
  }
  pl.status='done';pl.actualDate=actualDate;pl.confirmedAt=Date.now();
  addLog('confirmed',`Confirmed: ${pl.type} ${catStrip(pl.category)} ${fmt(pl.amount)}`,pl.id,'planned');
  saveDB();closeModal('modal-confirm-planned');showToast('Payment confirmed!');
  renderPlannedScreenStandalone();renderHome();renderTransactions();updateOverdueBadge();
  if(typeof refreshPlannedDetailIfOpen==='function') refreshPlannedDetailIfOpen();
}
function catStrip(c){return(c||'').replace(/^\S+\s/,'');}
function executeSkipPlanned(){
  const pl=db.planned.find(p=>p.id===confirmingPlannedId);if(!pl)return;
  pl.status='skipped';pl.skippedAt=Date.now();
  addLog('skipped',`Skipped: ${pl.type} ${pl.category} ${fmt(pl.amount)} (${fmtDate(pl.date)})`,pl.id,'planned');
  saveDB();closeModal('modal-confirm-planned');showToast('Payment cancelled','warn');
  renderPlanned();updateOverdueBadge();
}
function quickSkip(id){confirmingPlannedId=id;executeSkipPlanned();}

function cancelPlannedPayment(id){
  if(!confirm('Cancel this planned payment? It will be moved to the Cancelled tab.')) return;
  const pl = db.planned.find(p => p.id===id); if(!pl) return;
  pl.status = 'cancelled'; pl.cancelledAt = Date.now();
  addLog('cancelled', `Cancelled: ${pl.type} ${pl.category} ${fmt(pl.amount)} (${fmtDate(pl.date)})`, pl.id, 'planned');
  saveDB();
  showToast('Payment cancelled', 'warn');
  // Switch to cancelled tab and refresh
  currentPlannedScreenTab = 'cancelled';
  document.querySelectorAll('.pp-tab').forEach(t=>{
    const active = t.getAttribute('onclick')&&t.getAttribute('onclick').includes("'cancelled'");
    t.classList.toggle('active', active);
  });
  renderPlannedScreenStandalone(); updateOverdueBadge();
}

// ===== LOGS =====
function addLog(type,detail,refId,refType='transaction'){db.logs.unshift({id:uid(),type,detail,refId,refType,timestamp:Date.now()});if(db.logs.length>500)db.logs=db.logs.slice(0,500);}
function updateOverdueBadge(){
  const t=today();const n=db.planned.filter(p=>p.status==='pending'&&p.date<t).length;
  const b=document.getElementById('overdue-badge');const tc=document.getElementById('overdue-count-tab');
  if(b){if(n>0){b.style.display='flex';b.textContent=n;}else{b.style.display='none';}}
  if(tc)tc.textContent=n>0?`(${n})`:'';
}



function toggleCPMore(){
  const fields=document.getElementById('cp-more-fields');
  const chevron=document.getElementById('cp-more-chevron');
  if(!fields)return;
  const isOpen=fields.classList.contains('open');
  fields.classList.toggle('open',!isOpen);
  fields.style.overflow='hidden';
  fields.style.transition='max-height .35s cubic-bezier(.4,0,.2,1),opacity .25s ease';
  if(!isOpen){fields.style.maxHeight=fields.scrollHeight+'px';fields.style.opacity='1';}
  else{fields.style.maxHeight='0';fields.style.opacity='0';}
  if(chevron) chevron.style.transform=isOpen?'rotate(0deg)':'rotate(180deg)';
}
function _dismissCPModal(){
  if(typeof _dismissPayModal==='function'){_dismissPayModal('modal-confirm-planned');}
  else{closeModal('modal-confirm-planned');}
}

// ─── ADD PLANNED REDESIGN HELPERS ────────────────────────────────────────────

// ─── PLANNED CATEGORY PICKER — mirrors Add Transaction exactly ───────────────
const PL_CAT_QUICK_EXPENSE = ['🍽 Food & Dining','🚗 Transport','🛍 Shopping'];
const PL_CAT_QUICK_INCOME  = ['💼 Salary','💻 Freelance','🎁 Gift / Allowance'];

function buildPlannedCategoryPicker(type) {
  const qRow = document.getElementById('pl-cat-quick-row');
  const selRow = document.getElementById('pl-cat-selected-row');
  if(!qRow) return;
  if(typeof _refreshCatArrays === 'function') _refreshCatArrays();
  // Reset state
  qRow.style.display = '';
  if(selRow) selRow.style.display = 'none';

  if(type === 'transfer') {
    qRow.innerHTML = '';
    const sel = document.getElementById('pl-category'); if(sel) sel.value = '🔄 Transfer';
    return;
  }

  const allCats   = type === 'expense' ? EXPENSE_CATS : INCOME_CATS;
  const quickCats = type === 'expense' ? PL_CAT_QUICK_EXPENSE : PL_CAT_QUICK_INCOME;

  // Sync hidden select
  const selEl = document.getElementById('pl-category');
  if(selEl) selEl.innerHTML = allCats.map(c => `<option value="${c}">${c}</option>`).join('');

  // Build quick row (3 quick + More) — identical to Add Transaction
  qRow.innerHTML = quickCats.map(c =>
    `<div class="cat-card" onclick="plSelectCategory('${c.replace(/'/g,"&#39;")}',this)" data-cat="${c.replace(/"/g,'&quot;')}">
      <div class="cat-card-ico">${c.split(' ')[0]}</div>
      <div class="cat-card-lbl">${c.split(' ').slice(1).join(' ')}</div>
    </div>`
  ).join('') +
  `<div class="cat-card more-card" onclick="plOpenCatModal()">
    <div class="cat-card-ico">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>
    </div>
    <div class="cat-card-lbl">More</div>
  </div>`;

  // Restore selection if editing
  const cur = selEl ? selEl.value : '';
  if(cur) plMarkCatSelected(cur);
}

function plSelectCategory(cat, el) {
  if(navigator.vibrate) navigator.vibrate(6);
  // Close modal if open
  closeCatModal();
  // Set hidden select
  const sel = document.getElementById('pl-category');
  if(sel) sel.value = cat;
  // Show selected pill, hide quick row — identical to Add Transaction
  const qRow = document.getElementById('pl-cat-quick-row');
  if(qRow) qRow.style.display = 'none';
  const row = document.getElementById('pl-cat-selected-row');
  if(row) row.style.display = 'flex';
  const ico  = document.getElementById('pl-cat-selected-ico');
  const name = document.getElementById('pl-cat-selected-name');
  if(ico)  ico.textContent  = cat.split(' ')[0];
  if(name) name.textContent = cat.split(' ').slice(1).join(' ');
}

function plMarkCatSelected(cat) {
  const type = currentPlannedType;
  const quickCats = type === 'expense' ? PL_CAT_QUICK_EXPENSE : PL_CAT_QUICK_INCOME;
  if(quickCats.includes(cat)) {
    const qRow = document.getElementById('pl-cat-quick-row');
    if(qRow) qRow.querySelectorAll('.cat-card').forEach(c => c.classList.toggle('selected', c.dataset.cat === cat));
  } else {
    plSelectCategory(cat, null);
  }
}

function plOpenCatModal() {
  if(navigator.vibrate) navigator.vibrate(4);
  if(typeof _refreshCatArrays === 'function') _refreshCatArrays();
  const type    = currentPlannedType;
  const allCats = type === 'expense' ? EXPENSE_CATS : INCOME_CATS;
  const grid    = document.getElementById('cat-modal-grid');
  const title   = document.getElementById('cat-modal-title');
  if(title) title.textContent = type === 'income' ? 'All Income Categories' : 'All Expense Categories';
  if(grid) {
    const cur = (document.getElementById('pl-category')||{}).value || '';
    grid.innerHTML = allCats.map(c =>
      `<div class="cat-card${c === cur ? ' selected' : ''}" onclick="plSelectCategory('${c.replace(/'/g,"&#39;")}',this)" data-cat="${c.replace(/"/g,'&quot;')}">
        <div class="cat-card-ico">${c.split(' ')[0]}</div>
        <div class="cat-card-lbl">${c.split(' ').slice(1).join(' ')}</div>
      </div>`
    ).join('');
  }
  openModal('modal-cat-picker');
}

function plResetCatPicker() {
  const qRow = document.getElementById('pl-cat-quick-row');
  if(qRow) qRow.style.display = '';
  const selRow = document.getElementById('pl-cat-selected-row');
  if(selRow) selRow.style.display = 'none';
  const sel = document.getElementById('pl-category');
  if(sel) sel.value = '';
}

// Backward-compatible aliases (no self-call)
function _plSelectCat(cat) { plSelectCategory(cat, null); }
function _openPlannedCatModal() { plOpenCatModal(); }

function _renderPlannedAccScrollers(selectedId) {
  if(typeof _renderAccCards === 'function') {
    _renderAccCards('pl-acc-cards',   'pl-account',      selectedId);
    _renderAccCards('pl-from-cards',  'pl-from-account', selectedId);
    _renderAccCards('pl-to-cards',    'pl-to',           selectedId);
  } else if(typeof _renderRecurPayAccScroller === 'function') {
    _renderRecurPayAccScroller('pl-acc-cards',  'pl-account',      selectedId);
    _renderRecurPayAccScroller('pl-from-cards', 'pl-from-account', selectedId);
    _renderRecurPayAccScroller('pl-to-cards',   'pl-to',           selectedId);
  }
}

// Dismiss with slide-down animation
function _dismissPLModal() {
  if(typeof _dismissPayModal==='function') _dismissPayModal('modal-planned');
  else closeModal('modal-planned');
}

// Stub for calculator button — opens calc sheet if available
function openPlannedCalc() {
  window._calcTarget = 'pl-amount';
  if(typeof openCalcSheet==='function') {
    openCalcSheet();
  } else {
    const el = document.getElementById('pl-amount');
    if(el) el.focus();
  }
}

function checkPlannedBalance() {
  const pl_amount = parseFloat(document.getElementById('pl-amount')?.value) || 0;
  const accEl = document.getElementById('pl-account');
  const accId = accEl ? accEl.value : '';
  const acc = db.accounts.find(a => a.id === accId);
  const warn = document.getElementById('pl-balance-warning');
  const warnTxt = document.getElementById('pl-balance-warning-text');
  if (!warn || !warnTxt) return;
  if (pl_amount <= 0 || !acc || currentPlannedType !== 'expense') {
    warn.style.display = 'none'; return;
  }
  if (pl_amount > acc.balance) {
    warnTxt.textContent = `${esc(acc.name)} has ${fmt(acc.balance)} — shortfall of ${fmt(pl_amount - acc.balance)}`;
    warn.style.display = 'flex';
    // warning shown inline — no shake on live check
  } else {
    warn.style.display = 'none';
  }
}

function restorePlannedPayment(id){
  const pl=db.planned.find(p=>p.id===id); if(!pl) return;
  pl.status='pending';
  delete pl.cancelledAt; delete pl.skippedAt;
  addLog('restored',`Restored: ${pl.type} ${pl.category} ${fmt(pl.amount)} (${fmtDate(pl.date)})`,pl.id,'planned');
  saveDB();
  showToast('Payment restored to Upcoming ✅');
  currentPlannedScreenTab='upcoming';
  document.querySelectorAll('.pp-tab').forEach(t=>{
    const active=t.getAttribute('onclick')&&t.getAttribute('onclick').includes("'upcoming'");
    t.classList.toggle('active',active);
  });
  renderPlannedScreenStandalone(); updateOverdueBadge();
}