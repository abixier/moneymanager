// ===== PAYABLES =====
const PAYABLE_TYPES={loan:'🏦 Bank/Personal Loan',credit:'💳 Credit Card',spl:'📱 BuyNow PayLater',other:'📋 Other Debt'};
const PAYABLE_COLORS={loan:'var(--accent)',credit:'var(--expense)',spl:'var(--planned)',other:'var(--text2)'};

// ── Pagination state ────────────────────────────────────────────
let _pySchedPage = 0;
let _pyPayPage   = 0;
const PY_PAGE_SIZE = 10;

// ── Debt type SVG icons (Heroicons outline, 20px) ───────────────
const PY_TYPE_ICONS = {
  loan:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0 0 12 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75Z"/></svg>',
  credit:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z"/></svg>',
  spl:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M10.5 1.5H8.25A2.25 2.25 0 0 0 6 3.75v16.5a2.25 2.25 0 0 0 2.25 2.25h7.5A2.25 2.25 0 0 0 18 20.25V3.75a2.25 2.25 0 0 0-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3"/></svg>',
  other:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 0 0 2.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 0 0-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-.1-.664m-5.8 0A2.251 2.251 0 0 1 13.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25Z"/></svg>',
};

function updatePayablesBadge(){
  const todayStr=today();
  const nowDate=new Date();
  let dueSoon=0;
  db.payables.filter(p=>p.status==='active'&&p.dueDay&&p.monthlyPayment>0).forEach(py=>{
    try{
      const sched=generatePayableSchedule(py);
      const urgent=sched.find(s=>{
        if(s.status!=='overdue'&&s.status!=='current'&&s.status!=='upcoming') return false;
        const diff=(new Date(s.date+'T00:00:00')-nowDate)/(1000*60*60*24);
        return diff<=-1||diff<=3;
      });
      if(urgent) dueSoon++;
    }catch(e){}
  });
  const badge=document.getElementById('payables-badge');
  if(badge){if(dueSoon>0){badge.style.display='flex';badge.textContent=dueSoon;}else badge.style.display='none';}
}

function updateRecurringBadge(){
  const nowDate=new Date();
  let dueSoon=0;
  db.recurring.filter(r=>r.status==='active').forEach(r=>{
    try{
      const sched=generateRecurringSchedule(r);
      const urgent=sched.find(s=>{
        if(s.status!=='missed'&&s.status!=='current'&&s.status!=='upcoming') return false;
        const diff=(new Date(s.date+'T00:00:00')-nowDate)/(1000*60*60*24);
        return diff<=-1||diff<=3;
      });
      if(urgent) dueSoon++;
    }catch(e){}
  });
  const badge=document.getElementById('recurring-badge');
  if(badge){if(dueSoon>0){badge.style.display='flex';badge.textContent=dueSoon;}else badge.style.display='none';}
}

// ── Sync debt type pills ─────────────────────────────────────────
function setPyType(type, btn){
  document.getElementById('py-type').value = type;
  document.querySelectorAll('#py-type-pills .tx-type-pill').forEach(b => b.classList.remove('active'));
  if(btn) btn.classList.add('active');
}
function _syncPyTypePills(type){
  const displayType = type === 'credit' ? 'loan' : type;
  document.querySelectorAll('#py-type-pills .tx-type-pill').forEach(b => {
    b.classList.toggle('active', b.dataset.type === displayType);
  });
  document.getElementById('py-type').value = type;
}

// ── Schedule toggle ──────────────────────────────────────────────
function setPySchedule(val, btn){
  document.getElementById('py-single-month').value = val;
  document.querySelectorAll('#py-schedule-pills .py-toggle-pill').forEach(b => b.classList.remove('active'));
  if(btn) btn.classList.add('active');
  const hint = document.getElementById('py-sched-hint');
  if(hint) hint.textContent = val === 'yes'
    ? 'Amount can differ each month — useful for BNPL or instalment plans.'
    : 'Each monthly payment is the same fixed amount.';
}
function _syncPySchedulePills(val){
  document.querySelectorAll('#py-schedule-pills .py-toggle-pill').forEach(b => {
    b.classList.toggle('active', b.dataset.val === val);
  });
  const hint = document.getElementById('py-sched-hint');
  if(hint) hint.textContent = val === 'yes'
    ? 'Amount can differ each month — useful for BNPL or instalment plans.'
    : 'Each monthly payment is the same fixed amount.';
}

// ── Overpayment toggle ───────────────────────────────────────────
function setPyOverpay(val, btn){
  document.getElementById('py-overpay').value = val;
  document.querySelectorAll('#py-overpay-pills .py-toggle-pill').forEach(b => b.classList.remove('active'));
  if(btn) btn.classList.add('active');
  const hint = document.getElementById('py-overpay-hint');
  if(hint) hint.textContent = val === 'yes'
    ? 'Payments can exceed the remaining balance (e.g. credit card cashback).'
    : 'Payments that exceed the remaining balance will be blocked.';
}
function _syncPyOverpayPills(val){
  document.querySelectorAll('#py-overpay-pills .py-toggle-pill').forEach(b => {
    b.classList.toggle('active', b.dataset.val === val);
  });
  const hint = document.getElementById('py-overpay-hint');
  if(hint) hint.textContent = val === 'yes'
    ? 'Payments can exceed the remaining balance (e.g. credit card cashback).'
    : 'Payments that exceed the remaining balance will be blocked.';
}

// ── Account card swiper (matches recurPay pattern) ──────────────────────────
let _pyAccountVal = '';

function _buildPyAccountPicker(selectedId) {
  _pyAccountVal = selectedId || '';
  const scroller = document.getElementById('py-acc-scroller');
  const sel      = document.getElementById('py-account');
  if(!scroller) return;

  // "No account" card + real accounts
  const noAcc = { id: '', name: 'No Account', type: null, balance: null, color: '#4B5563' };
  const accounts = [noAcc].concat(db.accounts);
  const selId = selectedId || '';

  if(sel){
    sel.innerHTML = accounts.map(a =>
      `<option value="${a.id}"${a.id===selId?' selected':''}>${esc(a.name)}</option>`
    ).join('');
    sel.value = selId;
  }

  scroller.innerHTML = accounts.map(a => {
    const isSelected = a.id === selId;
    const grad = a.type ? getCardGradient(a.color||'#7c83fd') : '135deg,#1f2937,#111827';
    const typeLabel = a.type==='ewallet'?'E-Wallet':a.type==='bank'?'Bank':a.type==='cash'?'Cash':'None';
    return `<div class="tx-acc-mini-card${isSelected?' selected':''}"
      style="background:linear-gradient(${grad});--card-color:${a.color||'#7c83fd'}"
      onclick="_pySelectAcc('${a.id}')"
      data-acc-id="${a.id}">
      <div class="tx-acc-mini-card-check"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.75 6 6 9-13.5"/></svg></div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:4px">
        ${a.type ? `<span style="opacity:.75">${accIconSvg(a.type,'rgba(255,255,255,.8)',16)}</span>` : '<span style="opacity:.5;font-size:14px">🚫</span>'}
        <span class="tx-acc-mini-type">${typeLabel}</span>
      </div>
      <div>
        <div class="tx-acc-mini-name">${esc(a.name)}</div>
        <div class="tx-acc-mini-bal">${a.balance !== null ? fmt(a.balance) : '—'}</div>
      </div>
      <div class="tx-acc-mini-bar"></div>
    </div>`;
  }).join('');
}

function _pySelectAcc(id) {
  if(navigator.vibrate) navigator.vibrate(6);
  _pyAccountVal = id;
  const sel = document.getElementById('py-account');
  if(sel) sel.value = id;
  document.querySelectorAll('#py-acc-scroller .tx-acc-mini-card').forEach(c =>
    c.classList.toggle('selected', c.dataset.accId === id)
  );
}

// ── Add / Edit / Save / Delete ───────────────────────────────────
function openAddPayable(){
  editingPayableId=null;
  document.getElementById('modal-payable-title').textContent='Add Debt';
  document.getElementById('py-name').value='';
  document.getElementById('py-type').value='loan';
  document.getElementById('py-total').value='';
  document.getElementById('py-paid').value='';
  document.getElementById('py-monthly').value='';
  const _pyi1=document.getElementById('py-interest'); if(_pyi1) _pyi1.value='';
  document.getElementById('py-due-day').value='';
  document.getElementById('py-single-month').value='no';
  document.getElementById('py-overpay').value='no';
  document.getElementById('py-notes').value='';
  document.getElementById('py-delete-btn').style.display='none';
  const saveLbl=document.getElementById('py-save-label');
  if(saveLbl) saveLbl.textContent='Save Debt';
  else document.getElementById('py-save-btn').textContent='Save Debt';
  _syncPyTypePills('loan');
  _syncPySchedulePills('no');
  _syncPyOverpayPills('no');
  dismissFormVAI('payable');
  const vInp=document.getElementById('payable-vai-input');if(vInp)vInp.value='';
  _buildPyAccountPicker('');
  // Show credit-to-account toggle for new debts
  const _ctg=document.getElementById('py-credit-toggle-group');if(_ctg)_ctg.style.display='';
  document.getElementById('py-credit-to-account').value='no';
  _renderPyCreditToggle();
  openModal('modal-payable');
  if (typeof _initModalSwipe === 'function') _initModalSwipe('modal-payable');
}

function openEditPayable(id){
  const py=db.payables.find(p=>p.id===id);if(!py)return;
  editingPayableId=id;
  document.getElementById('modal-payable-title').textContent='Edit Debt';
  document.getElementById('py-name').value=py.name;
  document.getElementById('py-type').value=py.type;
  document.getElementById('py-total').value=py.totalAmount;
  document.getElementById('py-paid').value=py.paidAmount||0;
  document.getElementById('py-monthly').value=py.monthlyPayment||'';
  const _pyi2=document.getElementById('py-interest'); if(_pyi2) _pyi2.value=py.interestRate||'';
  document.getElementById('py-due-day').value=py.dueDay||'';
  document.getElementById('py-single-month').value=py.singleMonthOnly?'yes':'no';
  document.getElementById('py-overpay').value=py.allowOverpay?'yes':'no';
  document.getElementById('py-notes').value=py.notes||'';
  document.getElementById('py-delete-btn').style.display='';
  const saveLbl=document.getElementById('py-save-label');
  if(saveLbl) saveLbl.textContent='Update Debt';
  else document.getElementById('py-save-btn').textContent='Update Debt';
  _syncPyTypePills(py.type);
  _syncPySchedulePills(py.singleMonthOnly?'yes':'no');
  _syncPyOverpayPills(py.allowOverpay?'yes':'no');
  dismissFormVAI('payable');
  const vInp=document.getElementById('payable-vai-input');if(vInp)vInp.value='';
  _buildPyAccountPicker(py.linkedAccount||'');
  // Hide credit-to-account toggle for edits — loan inflow only applies at creation
  const _ctg=document.getElementById('py-credit-toggle-group');if(_ctg)_ctg.style.display='none';
  openModal('modal-payable');
  if (typeof _initModalSwipe === 'function') _initModalSwipe('modal-payable');
}

function savePayable(){
  const name=document.getElementById('py-name').value.trim();
  const type=document.getElementById('py-type').value;
  const totalAmount=parseFloat(document.getElementById('py-total').value)||0;
  const paidAmount=parseFloat(document.getElementById('py-paid').value)||0;
  const monthlyPayment=parseFloat(document.getElementById('py-monthly').value)||0;
  const interestRate=parseFloat(document.getElementById('py-interest')?.value)||0;
  const dueDay=parseInt(document.getElementById('py-due-day').value)||null;
  const allowOverpay=document.getElementById('py-overpay').value==='yes';
  const singleMonthOnly=document.getElementById('py-single-month').value==='yes';
  const linkedAccount=document.getElementById('py-account').value||null;
  const notes=document.getElementById('py-notes').value.trim();
  if(!name){showToast('Please enter a payable name','error');return;}
  // Change 5: shake + red border if total is zero or negative
  if(totalAmount<=0){
    const hero=document.getElementById('py-amount-hero');
    if(hero){hero.classList.remove('shake-error');void hero.offsetWidth;hero.classList.add('shake-error');hero.style.borderColor='var(--rose)';setTimeout(()=>hero.style.borderColor='',900);}
    showToast('Please enter a valid total amount','error');return;
  }
  if(paidAmount>totalAmount&&!allowOverpay){showToast('Paid amount cannot exceed total amount','error');return;}
  const remaining=Math.max(0,totalAmount-paidAmount);
  const status=remaining<=0?'paid':'active';
  if(editingPayableId){
    const py=db.payables.find(p=>p.id===editingPayableId);
    if(py)Object.assign(py,{name,type,totalAmount,paidAmount,monthlyPayment,interestRate,dueDay,allowOverpay,singleMonthOnly,linkedAccount,notes,remaining,status});
  }else{
    const newPy={id:uid(),name,type,totalAmount,paidAmount,monthlyPayment,interestRate,dueDay,allowOverpay,singleMonthOnly,linkedAccount,notes,remaining,status,payments:[],createdAt:Date.now()};
    // Change 6: if "Already paid" has a value, push an opening payment record (no account deduction)
    if(paidAmount>0){
      newPy.payments.push({
        id:uid(),
        amount:paidAmount,
        date:today(),
        accountId:null,
        ref:'Opening balance',
        months:1,
        isOpening:true,
        note:'Opening paid amount — for record purposes only'
      });
    }
    db.payables.push(newPy);
    // ── Loan Inflow: credit the borrowed amount to linked account ──
    const creditToAcc = document.getElementById('py-credit-to-account').value === 'yes';
    if(creditToAcc && linkedAccount && totalAmount > 0){
      const acc = db.accounts.find(a => a.id === linkedAccount);
      if(acc){
        acc.balance += totalAmount;
        const loanTx = {
          id: uid(),
          type: 'income',
          amount: totalAmount,
          category: '🏦 Loan Inflow',
          accountId: linkedAccount,
          date: today(),
          desc: 'Loan received: ' + esc(name),
          isLoanInflow: true,
          payableId: newPy.id,
          createdAt: Date.now()
        };
        db.transactions.unshift(loanTx);
        addLog('created', 'Loan inflow: ' + esc(name) + ' ' + fmt(totalAmount), loanTx.id, 'transaction');
      }
    }
  }
  saveDB();closeModal('modal-payable');
  showToast(editingPayableId?'Debt updated! 💳':'Debt added! 💳');
  if(!editingPayableId&&dueDay&&monthlyPayment>0){
    autoSchedulePayable(db.payables[db.payables.length-1]);
  }
  editingPayableId=null;renderPayables();updatePayablesBadge();
  renderHome();
  if(document.getElementById('screen-reports')?.classList.contains('active'))renderCashflowReport();
}

function deletePayable(){
  showConfirm('Delete Debt?','All payment history will be lost.',()=>{
    db.payables=db.payables.filter(p=>p.id!==editingPayableId);
    saveDB();closeModal('modal-payable');showToast('Debt deleted','error');
    editingPayableId=null;renderPayables();updatePayablesBadge();
  });
}

function autoSchedulePayable(py){
  if(!py.dueDay||!py.monthlyPayment)return;
  const now=new Date();
  let added=0;
  for(let i=0;i<3;i++){
    const d=new Date(now.getFullYear(),now.getMonth()+i,py.dueDay);
    if(d<now)continue;
    const dateStr=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
    const exists=db.planned.some(p=>p.payableId===py.id&&p.date===dateStr);
    if(!exists){
      const pl={id:uid(),type:'expense',amount:py.monthlyPayment,category:'💰 Bills',accountId:py.linkedAccount||db.accounts[0]?.id||'',date:dateStr,ref:'',desc:`Auto-scheduled: ${esc(py.name)}`,status:'pending',originalDate:dateStr,createdAt:Date.now(),payableId:py.id};
      db.planned.push(pl);
      added++;
    }
  }
  if(added>0){
    saveDB();
    setTimeout(()=>showToast(`Upcoming payments added to your planner!`,'success'),500);
    updateOverdueBadge();renderHome();
    if(document.getElementById('screen-reports')?.classList.contains('active'))renderCashflowReport();
  }
}

// ─── PAYABLE REPAYMENT SCHEDULE ENGINE ────────────────────────────
function generatePayableSchedule(py) {
  if(!py.dueDay||!py.monthlyPayment) return [];
  const todayStr=today();
  const schedule=[];
  const coveredMonths=new Map();
  (py.payments||[]).forEach(pay=>{
    const months=pay.months||1;
    const payDate=new Date(pay.date+'T00:00:00');
    let dueMo=new Date(payDate.getFullYear(),payDate.getMonth(),py.dueDay);
    if(dueMo<payDate) dueMo=new Date(payDate.getFullYear(),payDate.getMonth()+1,py.dueDay);
    for(let m=0;m<months;m++){
      const d=new Date(dueMo.getFullYear(),dueMo.getMonth()+m,py.dueDay);
      const key=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
      if(!coveredMonths.has(key)) coveredMonths.set(key,pay);
    }
  });
  let startDate;
  if(py.createdAt){
    const cd=new Date(py.createdAt);
    startDate=new Date(cd.getFullYear(),cd.getMonth(),py.dueDay);
    if(startDate<cd) startDate=new Date(cd.getFullYear(),cd.getMonth()+1,py.dueDay);
  } else {
    const now=new Date();
    startDate=new Date(now.getFullYear(),now.getMonth(),py.dueDay);
    if(startDate<now) startDate=new Date(now.getFullYear(),now.getMonth()+1,py.dueDay);
  }
  coveredMonths.forEach((_,key)=>{
    const[y,m]=key.split('-').map(Number);
    const d=new Date(y,m-1,py.dueDay);
    if(d<startDate) startDate=d;
  });
  const remaining=Math.max(0,py.remaining||0);
  const futureInstall=py.monthlyPayment>0?Math.ceil(remaining/py.monthlyPayment):0;
  const totalRows=coveredMonths.size+futureInstall;
  if(!totalRows) return [];
  let iter=new Date(startDate);
  let futureCount=0;
  for(let i=0;i<Math.min(totalRows+2,120);i++){
    const dateStr=iter.getFullYear()+'-'+String(iter.getMonth()+1).padStart(2,'0')+'-'+String(iter.getDate()).padStart(2,'0');
    const monthKey=iter.getFullYear()+'-'+String(iter.getMonth()+1).padStart(2,'0');
    const isPaid=coveredMonths.has(monthKey);
    const payRef=isPaid?coveredMonths.get(monthKey):null;
    let rowAmount;
    if(isPaid){
      rowAmount=py.monthlyPayment;
    } else {
      if(futureCount>=futureInstall) break;
      const alreadyAllocated=futureCount*py.monthlyPayment;
      rowAmount=Math.min(py.monthlyPayment,Math.max(0,remaining-alreadyAllocated));
      if(rowAmount<=0) break;
      futureCount++;
    }
    let status;
    if(isPaid) status='paid';
    else if(dateStr<todayStr) status='overdue';
    else if(dateStr===todayStr) status='current';
    else status='upcoming';
    schedule.push({date:dateStr,monthKey,amount:rowAmount,status,payRef});
    if(!isPaid&&futureCount>=futureInstall) break;
    iter=new Date(iter.getFullYear(),iter.getMonth()+1,py.dueDay);
  }
  return schedule;
}

// ─── PAYABLE DETAIL SCREEN ─────────────────────────────────────────
function openPayableDetail(id){
  const py=db.payables.find(p=>p.id===id); if(!py)return;

  // Reset pagination on every open
  _pySchedPage=0;
  _pyPayPage=0;

  const typeColor    = _pyTypeColor(py.type);
  const schedule     = generatePayableSchedule(py);
  const paidCount    = schedule.filter(s=>s.status==='paid').length;
  const totalCount   = schedule.length;
  const overdueCount = schedule.filter(s=>s.status==='overdue').length;
  const pct          = py.totalAmount>0?Math.min(100,((py.paidAmount||0)/py.totalAmount)*100):0;
  const nextUnpaid   = schedule.find(s=>s.status==='overdue'||s.status==='current'||s.status==='upcoming');
  const barColor     = pct>=80?'var(--emerald)':pct>=40?'var(--amber)':typeColor;

  window._pyDetailId=id;

  // Header
  document.getElementById('py-detail-title').textContent=py.name;
  document.getElementById('py-detail-edit-btn').onclick=function(){closePyDetail();openEditPayable(id);};
  const payBtn=document.getElementById('py-detail-pay-btn');
  payBtn.onclick=function(){openPayPayable(id);};
  payBtn.style.display=py.status==='paid'?'none':'flex';

  // ── Hero — Redesigned as py-card-v2 to match active tab ─────────
  const typeLabel=(PAYABLE_TYPES[py.type]||('📋 '+py.type)).split(' ').slice(1).join(' ');
  const typeIconSvg=PY_TYPE_ICONS[py.type]||PY_TYPE_ICONS.other;
  const isPaid = py.status === 'paid';

  // Next due text for top right — use exact pill from active cards
  let nextDueText = '';
  if (!isPaid && nextUnpaid) {
    if (overdueCount > 0) {
      nextDueText = 
        '<span class="py-overdue-badge-wrap">' +
        '<span class="py-overdue-pulse-ring"></span>' +
        '<span style="background:var(--rose-bg);color:var(--rose);border:1px solid rgba(225,29,72,.25);border-radius:6px;padding:3px 9px;font-size:9px;font-weight:800;white-space:nowrap;display:inline-flex;align-items:center;gap:4px">' +
        '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v3.75m0 4.5h.007v.008H12v-.008Z"/></svg>' +
        overdueCount + ' overdue' +
        '</span></span>';
    } else {
      nextDueText = '<span style="color:var(--text3);font-size:9px;font-weight:700;white-space:nowrap;display:inline-flex;align-items:center;gap:3px">' +
        '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="margin-right:2px"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5"/></svg>' +
        'Due ' + fmtShortDate(nextUnpaid.date) + '</span>';
    }
  }

  const roseColor = 'var(--rose)';
  const iconBg = 'background:linear-gradient(135deg,rgba(225,29,72,.13),rgba(255,107,138,.08));border:1px solid rgba(225,29,72,.2)';
  const heroIconSvg = typeIconSvg.replace('width="20"', 'width="22"').replace('height="20"', 'height="22"');

  // Build the card HTML natively mimicking _pyBuildV2CardHTML logic but tailored for detail view
  let heroHtml=
    '<div style="cursor:default; margin:0; padding:10px 0">' +
      // Row 1: icon + type label + name + status badge (just like active debts)
      '<div style="display:flex;align-items:center;gap:12px;margin-bottom:12px">' +
        '<div style="width:44px;height:44px;border-radius:12px;' + iconBg + ';display:flex;align-items:center;justify-content:center;flex-shrink:0;color:' + roseColor + '">' +
          heroIconSvg +
        '</div>' +
        '<div style="flex:1;min-width:0">' +
          '<div style="font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.6px;color:var(--text3);margin-bottom:4px">' + typeLabel + '</div>' +
          '<div style="font-size:15px;font-weight:800;letter-spacing:-.3px;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(py.name) + '</div>' +
        '</div>' +
        '<div style="flex-shrink:0">' + nextDueText + '</div>' +
      '</div>' +
      
      // Amount remaining
      '<div class="py-v2-remaining" data-rollup-target="' + (py.remaining || 0) + '" style="color:' + barColor + '">' + fmt(py.remaining || 0) + '</div>' +
      '<div class="py-v2-of">of ' + fmt(py.totalAmount) + ' total</div>' +

      // Progress bar
      '<div class="py-v2-bar-wrap">' +
        '<div class="py-v2-bar" data-pct="' + pct.toFixed(2) + '" style="background:' + barColor + ';--bar-pct:0"></div>' +
      '</div>' +

      // Stats grid - styled like the dark outlined row in the Netflix reference
      '<div style="display:grid; grid-template-columns:repeat(4,1fr); gap:4px; margin-bottom:10px; border:1px solid var(--border); border-radius:12px; padding:10px 4px">' +
        '<div class="py-v2-stat" style="border-right:1px solid var(--border)">' +
          '<div class="py-v2-stat-val" data-rollup-target="' + pct.toFixed(0) + '%">' + pct.toFixed(0) + '%</div>' +
          '<div class="py-v2-stat-lbl">PAID</div>' +
        '</div>' +
        '<div class="py-v2-stat" style="border-right:1px solid var(--border)">' +
          '<div class="py-v2-stat-val">' + paidCount + '/' + totalCount + '</div>' +
          '<div class="py-v2-stat-lbl">INSTALLS</div>' +
        '</div>' +
        '<div class="py-v2-stat" style="border-right:1px solid var(--border)">' +
          '<div class="py-v2-stat-val">' + (py.monthlyPayment ? fmt(py.monthlyPayment) : '—') + '</div>' +
          '<div class="py-v2-stat-lbl">MONTHLY</div>' +
        '</div>' +
        '<div class="py-v2-stat">' +
          '<div class="py-v2-stat-val" data-rollup-target="' + (py.paidAmount || 0) + '" style="color:var(--emerald)">' + fmt(py.paidAmount || 0) + '</div>' +
          '<div class="py-v2-stat-lbl">PAID SO FAR</div>' +
        '</div>' +
      '</div>';
      
  heroHtml += '</div>';

  document.getElementById('py-detail-hero').innerHTML=heroHtml;
  
  // Trigger number rollup & progress bar animations
  if (typeof _pyRunAnimations === 'function') _pyRunAnimations();

  // Default to schedule tab
  document.querySelectorAll('.py-detail-tab').forEach(t=>t.classList.remove('active'));
  document.querySelector('.py-detail-tab').classList.add('active');
  renderPyTab('schedule');

  showScreen('payable-detail');
}

function openPayableSchedule(id){ openPayableDetail(id); }
function closePyDetail(){ showScreen('payables'); }

function switchPyTab(tab, btn){
  document.querySelectorAll('.py-detail-tab').forEach(t=>t.classList.remove('active'));
  if(btn) btn.classList.add('active');
  renderPyTab(tab);
}

// ── Pagination helpers ────────────────────────────────────────────
function _pyPaginationHtml(currentPage, totalPages, onPrev, onNext){
  if(totalPages<=1) return '';
  return '<div class="py-pagination">'+
    '<button class="py-page-btn"'+(currentPage===0?' disabled':'')+' onclick="'+onPrev+'">'+
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M15.75 19.5 8.25 12l7.5-7.5"/></svg>'+
      ' Prev'+
    '</button>'+
    '<span class="py-page-info">'+( currentPage+1)+' / '+totalPages+'</span>'+
    '<button class="py-page-btn"'+(currentPage>=totalPages-1?' disabled':'')+' onclick="'+onNext+'">'+
      'Next '+
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8.25 4.5l7.5 7.5-7.5 7.5"/></svg>'+
    '</button>'+
  '</div>';
}

function _pySchedChangePage(dir){
  const py=db.payables.find(p=>p.id===window._pyDetailId); if(!py) return;
  const schedule=generatePayableSchedule(py);
  const totalPages=Math.max(1,Math.ceil(schedule.length/PY_PAGE_SIZE));
  _pySchedPage=Math.max(0,Math.min(_pySchedPage+dir,totalPages-1));
  renderPyTab('schedule');
}

function _pyPayChangePage(dir){
  const py=db.payables.find(p=>p.id===window._pyDetailId); if(!py) return;
  const payments=py.payments||[];
  const totalPages=Math.max(1,Math.ceil(payments.length/PY_PAGE_SIZE));
  _pyPayPage=Math.max(0,Math.min(_pyPayPage+dir,totalPages-1));
  renderPyTab('payments');
}

// ── Tab Renderer ──────────────────────────────────────────────────
function renderPyTab(tab){
  const id=window._pyDetailId;
  const py=db.payables.find(p=>p.id===id); if(!py)return;
  const content=document.getElementById('py-detail-content');

  // ════════════════════════════════════════════════════════════════
  // SCHEDULE TAB
  // ════════════════════════════════════════════════════════════════
  if(tab==='schedule'){
    const scheduleRaw=generatePayableSchedule(py);
    if(!scheduleRaw.length){
      content.innerHTML=
        '<div class="py-tab-empty">'+
          '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" style="color:var(--text3);opacity:.35"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5"/></svg>'+
          '<p>No schedule yet.<br><span>Add a due day and monthly payment to generate a forecast.</span></p>'+
        '</div>';
      return;
    }

    // Tag with original installment number (chronological order = installment sequence)
    const schedWithNum=scheduleRaw.map((s,i)=>({...s,num:i+1}));

    // ── Sort: overdue → current → upcoming (soonest first) → paid (most recent first) ──
    const ORDER={overdue:0,current:1,upcoming:2,paid:3};
    const sorted=[...schedWithNum].sort((a,b)=>{
      const oa=ORDER[a.status]??2, ob=ORDER[b.status]??2;
      if(oa!==ob) return oa-ob;
      return a.status==='paid'
        ? b.date.localeCompare(a.date)   // paid: newest first
        : a.date.localeCompare(b.date);  // others: soonest first
    });

    const totalPages=Math.max(1,Math.ceil(sorted.length/PY_PAGE_SIZE));
    const page=Math.max(0,Math.min(_pySchedPage,totalPages-1));
    const pageItems=sorted.slice(page*PY_PAGE_SIZE,(page+1)*PY_PAGE_SIZE);

    // First unpaid item in the full sorted list (for "Next" badge)
    const firstUnpaidGlobal=sorted.find(x=>x.status!=='paid');

    // Section header on page 0 when there are upcoming/overdue items
    const firstStatus=pageItems[0]?.status;
    const sectionHdr=(page===0&&(firstStatus==='overdue'||firstStatus==='current'||firstStatus==='upcoming'))
      ?'<div class="py-sched-section-lbl">'+
          '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 10.5 12 3m0 0 7.5 7.5M12 3v18"/></svg>'+
          ' Upcoming first'+
        '</div>'
      :'';

    let html='<div>'+sectionHdr;

    pageItems.forEach(function(s){
      const isPaid   =s.status==='paid';
      const isOverdue=s.status==='overdue';
      const isCurrent=s.status==='current';
      const isNext   =firstUnpaidGlobal&&firstUnpaidGlobal.date===s.date&&firstUnpaidGlobal.monthKey===s.monthKey;
      const acc      =s.payRef?(db.accounts.find(a=>a.id===s.payRef.accountId)||null):null;
      const numCls   =isPaid?'paid':isOverdue?'overdue':isNext?'next':'upcoming';

      let badge='';
      if(isPaid)
        badge='<span class="sched-badge paid"><svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 12.75l6 6 9-13.5"/></svg> Paid</span>';
      else if(isOverdue)
        badge='<span class="sched-badge overdue">⚠ Overdue</span>';
      else if(isCurrent)
        badge='<span class="sched-badge current">⏰ Due Today</span>';
      else if(isNext)
        badge='<span class="sched-badge upcoming" style="background:rgba(59,130,246,.15);color:#93c5fd">→ Next</span>';
      else
        badge='';

      html+=
        '<div class="py-sched-item'+(isPaid?' is-paid':isOverdue?' is-overdue':isNext?' is-next':'')+'">'+
          '<div class="py-sched-num '+numCls+'">'+s.num+'</div>'+
          '<div class="py-sched-body">'+
            '<div class="py-sched-date">'+fmtDate(s.date)+'</div>'+
            (s.payRef
              ?'<div class="py-sched-meta">Paid '+fmtDate(s.payRef.date)+(acc?' · '+esc(acc.name):'')+( s.payRef.months>1?' · '+s.payRef.months+'mo advance':'')+'</div>'
              :'')+
          '</div>'+
          '<div class="py-sched-right">'+
            '<div class="py-sched-amount" style="color:'+(isPaid?'var(--emerald)':isOverdue?'var(--rose)':'var(--text)')+'">'+fmt(s.amount)+'</div>'+
            '<div class="py-sched-badge-row">'+badge+'</div>'+
          '</div>'+
        '</div>';
    });

    html+='</div>';
    html+=_pyPaginationHtml(page,totalPages,'_pySchedChangePage(-1)','_pySchedChangePage(1)');
    content.innerHTML=html;

  // ════════════════════════════════════════════════════════════════
  // PAYMENTS TAB
  // ════════════════════════════════════════════════════════════════
  } else if(tab==='payments'){
    const payments=(py.payments||[]).slice().sort((a,b)=>(b.date||'').localeCompare(a.date||''));
    if(!payments.length){
      content.innerHTML=
        '<div class="py-tab-empty">'+
          '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" style="color:var(--text3);opacity:.35"><path d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>'+
          '<p>No payments recorded yet.<br><span>Tap Record Payment to log your first payment.</span></p>'+
        '</div>';
      return;
    }

    const totalPaid=payments.reduce((s,p)=>s+p.amount,0);
    const totalPages=Math.max(1,Math.ceil(payments.length/PY_PAGE_SIZE));
    const page=Math.max(0,Math.min(_pyPayPage,totalPages-1));
    const pageItems=payments.slice(page*PY_PAGE_SIZE,(page+1)*PY_PAGE_SIZE);

    let html=
      '<div class="py-payments-header">'+
        '<div class="py-payments-count">'+payments.length+' payment'+(payments.length>1?'s':'')+'</div>'+
        '<div class="py-payments-total">'+fmt(totalPaid)+' total paid</div>'+
      '</div>'+
      '<div>';

    pageItems.forEach(function(pay){
      const acc =db.accounts.find(a=>a.id===pay.accountId);
      const mths=pay.months||1;
      const isOpening=!!pay.isOpening;
      html+=
        '<div class="py-pay-item">'+
          '<div class="py-pay-ico">'+
            (isOpening
              ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--amber)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v3.75m0 4.5h.007v.008H12v-.008Zm9.303-3.376c.866-1.5-.217-3.374-1.948-3.374H4.645c-1.73 0-2.813 1.874-1.948 3.374l5.704 9.869c.866 1.5 3.032 1.5 3.898 0l5.704-9.87Z"/></svg>'
              : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--emerald)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>')+
          '</div>'+
          '<div class="py-pay-body">'+
            '<div class="py-pay-amount">'+
              '+'+fmt(pay.amount)+
              (isOpening?'<span class="py-pay-advance" style="background:var(--amber-bg);color:var(--amber);border:1px solid rgba(245,158,11,.2)">Opening</span>':'')+ 
              (!isOpening&&mths>1?'<span class="py-pay-advance">'+mths+'M advance</span>':'')+
            '</div>'+
            '<div class="py-pay-meta">'+
              fmtDate(pay.date)+
              (acc?' · '+esc(acc.name):'')+(isOpening?' · Record only — no deduction':'')+
              (pay.ref&&!isOpening?' · '+esc(pay.ref):'')+
            '</div>'+
          '</div>'+
          '<div class="py-pay-check">'+
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="'+(isOpening?'var(--amber)':'var(--emerald)')+'" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.75 6 6 9-13.5"/></svg>'+
          '</div>'+
        '</div>';
    });

    html+='</div>';
    html+=_pyPaginationHtml(page,totalPages,'_pyPayChangePage(-1)','_pyPayChangePage(1)');
    content.innerHTML=html;

  // ════════════════════════════════════════════════════════════════
  // DETAILS TAB
  // ════════════════════════════════════════════════════════════════
  } else if(tab==='details'){
    const color=_pyTypeColor(py.type);
    const pct=py.totalAmount>0?Math.min(100,((py.paidAmount||0)/py.totalAmount)*100):0;
    const rows=[
      {ico:'M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z',lbl:'Type',val:PAYABLE_TYPES[py.type]},
      {ico:'M12 6v12m-3-2.818.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.17-.879-1.172-2.303 0-3.182.83-.623 1.942-.9 3.003-.9',lbl:'Total Amount',val:fmt(py.totalAmount)},
      {ico:'M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75',lbl:'Monthly Payment',val:py.monthlyPayment?fmt(py.monthlyPayment):'Not set'},
      {ico:'M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',lbl:'Total Paid',val:fmt(py.paidAmount||0)},
      {ico:'M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z',lbl:'Progress',val:pct.toFixed(1)+'% complete'},
      {ico:'M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5',lbl:'Due Day',val:py.dueDay?py.dueDay+(py.dueDay===1?'st':py.dueDay===2?'nd':py.dueDay===3?'rd':'th')+' of month':'Not set'},
      {ico:'M2.25 6 9 12.75l4.286-4.286a11.948 11.948 0 0 1 4.306 6.43l.776 2.898m0 0 3.182-5.511m-3.182 5.51-5.511-3.181',lbl:'Interest Rate',val:py.interestRate?py.interestRate+'% per year':'None'},
      {ico:'M7.5 21 3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5',lbl:'Status',val:py.status==='paid'?'✅ Paid Off':'🟢 Active'},
    ];
    if(py.notes) rows.push({ico:'M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12',lbl:'Notes',val:py.notes});

    let html='<div>';
    rows.forEach(function(r){
      html+=
        '<div class="py-detail-row">'+
          '<div class="py-detail-row-lbl">'+
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+r.ico+'"/></svg>'+
            r.lbl+
          '</div>'+
          '<div class="py-detail-row-val" style="font-family:'+(r.mono!==false&&/^[₱$€£0-9%,. +\-/]+$/.test(r.val)?'var(--mono)':'var(--font)')+'">'+r.val+'</div>'+
        '</div>';
    });
    if(py.linkedAccount){
      const acc=db.accounts.find(a=>a.id===py.linkedAccount);
      if(acc) html+=
        '<div class="py-detail-row">'+
          '<div class="py-detail-row-lbl">'+
            '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z"/></svg>'+
            'Linked Account'+
          '</div>'+
          '<div class="py-detail-row-val">'+esc(acc.name)+'</div>'+
        '</div>';
    }
    html+='</div>'+
      '<div style="padding:16px">'+
        '<button class="btn-primary btn-secondary" style="width:100%;display:flex;align-items:center;justify-content:center;gap:7px" onclick="openEditPayable(\''+id+'\')">'+
          '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Z"/></svg>'+
          'Edit Debt'+
        '</button>'+
      '</div>';
    content.innerHTML=html;
  }
}

// ── Credit-to-account toggle helpers ──────────────────────────────────────────
function togglePyCreditToAccount(){
  const h=document.getElementById('py-credit-to-account');
  h.value = h.value==='yes'?'no':'yes';
  _renderPyCreditToggle();
  if(navigator.vibrate) navigator.vibrate(6);
}
function _renderPyCreditToggle(){
  const on = document.getElementById('py-credit-to-account').value==='yes';
  const el = document.getElementById('py-credit-toggle');
  if(!el) return;
  const w=44,h=24,r=h/2,dot=h-4;
  const bg = on ? 'var(--emerald)' : 'var(--bg2)';
  const border = on ? 'var(--emerald)' : 'var(--border)';
  const dx = on ? (w-dot-3) : 3;
  el.innerHTML = '<svg width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+
    '<rect width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+bg+'" stroke="'+border+'" stroke-width="1"/>'+
    '<circle cx="'+(dx+dot/2)+'" cy="'+h/2+'" r="'+(dot/2)+'" fill="#fff" style="transition:cx .2s"/>'+
    '</svg>';
}