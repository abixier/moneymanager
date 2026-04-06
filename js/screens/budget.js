// ===== BUDGET TOOLS =====
function getBudgetSpend(category, period, targetMonth){
  // period: 'monthly' or 'yearly', targetMonth: 'YYYY-MM' string (optional)
  const now=new Date();
  let ms, me;
  if(period==='yearly'){
    ms=`${now.getFullYear()}-01-01`;
    me=`${now.getFullYear()}-12-31`;
  } else if(targetMonth){
    const [y,m]=targetMonth.split('-').map(Number);
    ms=new Date(y,m-1,1).toISOString().split('T')[0];
    me=localDate(new Date(y,m,0));
  } else {
    ms=new Date(now.getFullYear(),now.getMonth(),1).toISOString().split('T')[0];
    me=localMonthEnd(now.getFullYear(),now.getMonth());
  }
  return db.transactions.filter(t=>t.type==='expense'&&t.category===category&&t.date>=ms&&t.date<=me).reduce((s,t)=>s+t.amount,0);
}
function getMonthlySpend(category){return getBudgetSpend(category,'monthly');}

function toggleBudgetMonthSelector(){
  const period=document.getElementById('budget-period').value;
  const group=document.getElementById('budget-month-selector-group');
  if(group)group.style.display=period==='monthly'?'':'none';
}

function populateBudgetMonthOptions(){
  const sel=document.getElementById('budget-target-month');if(!sel)return;
  const now=new Date();
  const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
  let opts='<option value="">— All months (default) —</option>';
  // Show current month + next 11 months
  for(let i=0;i<12;i++){
    const d=new Date(now.getFullYear(),now.getMonth()+i,1);
    const val=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;
    const lbl=`${months[d.getMonth()]} ${d.getFullYear()}${i===0?' (This Month)':i===1?' (Next Month)':''}`;
    opts+=`<option value="${val}">${lbl}</option>`;
  }
  sel.innerHTML=opts;
}

function openAddBudget(){
  editingBudgetId=null;
  document.getElementById('modal-budget-title').textContent='Add Budget Limit';
  document.getElementById('budget-save-btn').textContent='Save Budget';
  document.getElementById('budget-delete-btn').style.display='none';
  document.getElementById('budget-limit').value='';
  document.getElementById('budget-period').value='monthly';
  document.getElementById('budget-current-spend').style.display='none';
  document.getElementById('budget-month-selector-group').style.display='';
  populateBudgetMonthOptions();
  document.getElementById('budget-target-month').value='';
  dismissFormVAI('budget');
  const vInp=document.getElementById('budget-vai-input');if(vInp)vInp.value='';
  // Category dropdown — only expense cats not already budgeted (for current/default)
  const budgetedCats=db.budgets.filter(b=>!b.targetMonth).map(b=>b.category);
  const available=EXPENSE_CATS.filter(c=>!budgetedCats.includes(c));
  document.getElementById('budget-category').innerHTML=(available.length?available:EXPENSE_CATS).map(c=>`<option value="${c}">${c}</option>`).join('');
  openModal('modal-budget');
}
function openEditBudget(id){
  const b=db.budgets.find(b=>b.id===id);if(!b)return;
  editingBudgetId=id;
  document.getElementById('modal-budget-title').textContent='Edit Budget';
  document.getElementById('budget-save-btn').textContent='Update Budget';
  document.getElementById('budget-delete-btn').style.display='';
  document.getElementById('budget-category').innerHTML=`<option value="${esc(b.category)}">${esc(b.category)}</option>`;
  document.getElementById('budget-limit').value=b.monthlyLimit;
  document.getElementById('budget-period').value=b.period||'monthly';
  populateBudgetMonthOptions();
  const tm=document.getElementById('budget-target-month');
  if(tm)tm.value=b.targetMonth||'';
  const period=b.period||'monthly';
  document.getElementById('budget-month-selector-group').style.display=period==='monthly'?'':'none';
  const spent=getBudgetSpend(b.category,period,b.targetMonth||null);
  const pct=((spent/b.monthlyLimit)*100).toFixed(0);
  const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  let periodLabel='This month';
  if(period==='yearly')periodLabel='This year';
  else if(b.targetMonth){const[y,m]=b.targetMonth.split('-').map(Number);periodLabel=months[m-1]+' '+y;}
  const spendEl=document.getElementById('budget-current-spend');
  spendEl.style.display='block';
  spendEl.textContent=`${periodLabel}: ${fmt(spent)} spent of ${fmt(b.monthlyLimit)} limit (${pct}%)`;
  openModal('modal-budget');
}
function saveBudget(){
  const category=document.getElementById('budget-category').value;
  const monthlyLimit=parseFloat(document.getElementById('budget-limit').value)||0;
  const period=document.getElementById('budget-period').value||'monthly';
  const targetMonth=period==='monthly'?(document.getElementById('budget-target-month').value||null):null;
  if(!category){showToast('Please select a category','error');return;}
  if(monthlyLimit<=0){showToast('Please enter a valid limit','error');return;}
  if(editingBudgetId){
    const b=db.budgets.find(b=>b.id===editingBudgetId);
    if(b)Object.assign(b,{category,monthlyLimit,period,targetMonth});
  }else{
    db.budgets.push({id:uid(),category,monthlyLimit,period,targetMonth,createdAt:Date.now()});
  }
  saveDB();closeModal('modal-budget');
  const monthsArr=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  let msg=editingBudgetId?'Budget updated! 🎯':'Budget set! 🎯';
  if(targetMonth){const[y,m]=targetMonth.split('-').map(Number);msg=`Budget set for ${monthsArr[m-1]} ${y}! 🎯`;}
  showToast(msg,'success');
  editingBudgetId=null;
  renderBudgetHomePanel();
  renderBudgetScreen();
  renderDefaultBudget();
}
function deleteBudget(){
  showConfirm('Remove Budget?','This budget limit will be removed.',()=>{
    db.budgets=db.budgets.filter(b=>b.id!==editingBudgetId);
    saveDB();closeModal('modal-budget');
    showToast('Budget removed','error');
    editingBudgetId=null;renderBudgetHomePanel();renderBudgetScreen();renderDefaultBudget();
  });
}
function renderBudgetSettings(){
  // Legacy function — kept for backward compatibility; budget is now in the Budget screen
  const el=document.getElementById('budget-list-settings');if(!el)return;
}
function renderBudgetHomePanel(){
  const el=document.getElementById('budget-home-panel');if(!el)return;
  if(!db.budgets.length){el.innerHTML='';return;}
  const active=db.budgets.filter(b=>getMonthlySpend(b.category)>0||(getMonthlySpend(b.category)/b.monthlyLimit)>0.3);
  if(!active.length){el.innerHTML='';return;}
  el.innerHTML=`<div class="budget-widget">
    <div class="bw-hdr">
      <span class="bw-title">🎯 Budget</span>
      <span class="bw-link" onclick="showScreen('budget')">Details →</span>
    </div>
    ${active.slice(0,3).map(b=>{
      const spent=getMonthlySpend(b.category);
      const pct=Math.min(100,(spent/b.monthlyLimit)*100);
      const barColor=pct>=100?'var(--danger)':pct>=80?'var(--planned)':'var(--income)';
      const pctClass=pct>=100?'budget-over':pct>=80?'budget-warn':'';
      return`<div class="bw-item">
        <div class="bw-row">
          <span class="bw-cat">${esc(b.category)}</span>
          <span class="bw-pct ${pctClass}">${pct.toFixed(0)}%</span>
        </div>
        <div class="bw-bar-wrap"><div class="bw-bar" style="width:${pct.toFixed(1)}%;background:${barColor}"></div></div>
      </div>`;
    }).join('')}
  </div>`;
}
// ===== BUDGET SCREEN =====
let budgetScreenYear=null, budgetScreenMonth=null;
function initBudgetScreen(){
  const now=new Date();
  if(budgetScreenYear===null)budgetScreenYear=now.getFullYear();
  if(budgetScreenMonth===null)budgetScreenMonth=now.getMonth();
}
function navBudgetMonth(dir){
  initBudgetScreen();
  budgetScreenMonth+=dir;
  if(budgetScreenMonth<0){budgetScreenMonth=11;budgetScreenYear--;}
  if(budgetScreenMonth>11){budgetScreenMonth=0;budgetScreenYear++;}
  renderBudgetScreen();
}
// ===== BUDGET SCREEN TABS =====
let budgetMainTab = 'monthly'; // 'monthly' | 'default'

function switchBudgetMainTab(tab) {
  budgetMainTab = tab;
  const mBtn = document.getElementById('budget-tab-monthly');
  const dBtn = document.getElementById('budget-tab-default');
  const mPanel = document.getElementById('budget-panel-monthly');
  const dPanel = document.getElementById('budget-panel-default');
  const addBtn = document.getElementById('budget-header-add-btn');
  if(tab === 'monthly') {
    mBtn.className = 'budget-main-tab active-budget-tab';
    dBtn.className = 'budget-main-tab';
    mPanel.style.display = 'flex';
    dPanel.style.display = 'none';
    addBtn.title = 'Add budget for this month';
    renderBudgetScreen();
  } else {
    dBtn.className = 'budget-main-tab active-budget-tab';
    mBtn.className = 'budget-main-tab';
    mPanel.style.display = 'none';
    dPanel.style.display = 'flex';
    addBtn.title = 'Add default budget category';
    renderDefaultBudget();
  }
}

function budgetHeaderAdd() {
  if(budgetMainTab === 'default') openAddDefaultBudget();
  else openBudgetAddForMonth();
}

// ── Default Budget Tab ──────────────────────────────────────────
function getDefaultBudgets() {
  // Default budgets are db.budgets with no targetMonth and period='monthly' (or no period)
  return db.budgets.filter(b => !b.targetMonth && (b.period || 'monthly') === 'monthly');
}

function renderDefaultBudget() {
  const el = document.getElementById('budget-default-content');
  if (!el) return;
  const defaults = getDefaultBudgets();
  const now = new Date();
  const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  let html = '<div style="padding:14px 16px">';

  // Info banner
  html += `<div style="background:var(--blue-bg);border:1px solid rgba(77,142,255,.2);border-radius:12px;padding:12px 14px;margin-bottom:14px;font-size:12px;color:var(--text2);line-height:1.6">
    <div style="font-weight:700;color:var(--blue-l);margin-bottom:4px">🗂 Default Budget Template</div>
    This is your <strong>monthly spending plan</strong>. Every new month, Lumi automatically copies these limits so you don't have to set them again.<br>
    <span style="color:var(--text3);font-size:11px">Changes here only affect <em>future</em> months — past months are kept as-is.</span>
  </div>`;

  if (!defaults.length) {
    html += `<div class="card" style="text-align:center;padding:28px 16px">
      <div style="font-size:40px;margin-bottom:12px">🗂</div>
      <div style="font-size:14px;font-weight:700;margin-bottom:8px">No Default Budget Yet</div>
      <div style="font-size:12px;color:var(--text3);margin-bottom:16px">Add category limits here and Lumi will auto-apply them every month.</div>
      <button class="btn-primary" onclick="openAddDefaultBudget()" style="width:auto;padding:10px 24px">➕ Add Category</button>
    </div>`;
  } else {
    const total = defaults.reduce((s, b) => s + b.monthlyLimit, 0);
    html += `<div class="card" style="margin-bottom:14px">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div style="font-size:12px;color:var(--text3);font-weight:600">TOTAL MONTHLY BUDGET</div>
        <div style="font-family:var(--mono);font-size:16px;font-weight:700;color:var(--emerald)">${fmt(total)}</div>
      </div>
      <div style="font-size:11px;color:var(--text3);margin-top:4px">${defaults.length} categor${defaults.length===1?'y':'ies'} · auto-copies to new months</div>
    </div>`;
    html += `<div class="card">`;
    defaults.forEach(b => {
      const now2 = new Date();
      const ymStr = `${now2.getFullYear()}-${String(now2.getMonth()+1).padStart(2,'0')}`;
      const spent = getBudgetSpend(b.category, 'monthly', null);
      const pct = Math.min(100, (spent / b.monthlyLimit) * 100);
      const barColor = pct>=100?'var(--rose)':pct>=80?'var(--amber)':'var(--emerald)';
      html += `<div class="budget-item" onclick="openEditBudget('${b.id}')">
        <div class="budget-item-row">
          <div class="budget-cat">${esc(b.category)}</div>
          <div class="budget-pct ${pct>=100?'budget-over':pct>=80?'budget-warn':''}">${fmt(b.monthlyLimit)}</div>
        </div>
        <div class="budget-bar-wrap"><div class="budget-bar" style="width:${pct.toFixed(1)}%;background:${barColor}"></div></div>
        <div class="budget-amounts"><span style="color:var(--text3)">This month: ${fmt(spent)} spent</span><span style="color:var(--text3)">${pct>=100?'<span style="color:var(--rose)">Over budget!</span>':fmt(b.monthlyLimit-spent)+' left'}</span></div>
      </div>`;
    });
    html += `</div>
    <button class="btn-primary" style="margin-top:12px;background:var(--bg3);color:var(--text);border:1px solid var(--border);box-shadow:none" onclick="openAddDefaultBudget()">➕ Add Category</button>`;
  }
  html += '</div>';
  el.innerHTML = html;
}

function openAddDefaultBudget() {
  editingBudgetId = null;
  document.getElementById('modal-budget-title').textContent = 'Add Default Budget';
  document.getElementById('budget-save-btn').textContent = 'Save';
  document.getElementById('budget-delete-btn').style.display = 'none';
  document.getElementById('budget-limit').value = '';
  document.getElementById('budget-period').value = 'monthly';
  document.getElementById('budget-current-spend').style.display = 'none';
  document.getElementById('budget-month-selector-group').style.display = 'none'; // default = no target month
  document.getElementById('budget-target-month').value = '';
  dismissFormVAI('budget');
  const vInp = document.getElementById('budget-vai-input'); if(vInp) vInp.value = '';
  const budgetedCats = db.budgets.filter(b => !b.targetMonth).map(b => b.category);
  const available = EXPENSE_CATS.filter(c => !budgetedCats.includes(c));
  document.getElementById('budget-category').innerHTML = (available.length ? available : EXPENSE_CATS).map(c => `<option value="${c}">${c}</option>`).join('');
  openModal('modal-budget');
}

// ── Monthly Budget Auto-generation ─────────────────────────────
/**
 * Ensure a monthly budget exists for the given YYYY-MM.
 * If not, copies from default budgets (no targetMonth items).
 * Called automatically when the budget screen is viewed and on new transactions.
 */
function ensureMonthlyBudget(ymStr) {
  const defaults = getDefaultBudgets();
  if (!defaults.length) return; // nothing to copy
  defaults.forEach(def => {
    const exists = db.budgets.some(b => b.category === def.category && b.targetMonth === ymStr);
    if (!exists) {
      db.budgets.push({
        id: uid(),
        category: def.category,
        monthlyLimit: def.monthlyLimit,
        period: 'monthly',
        targetMonth: ymStr,
        autoGenerated: true,
        createdAt: Date.now()
      });
    }
  });
  saveDB();
}

function maybeAutoGenerateBudgetForCurrentMonth() {
  const now = new Date();
  const ymStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
  ensureMonthlyBudget(ymStr);
}

function renderBudgetScreen(){
  initBudgetScreen();
  // Auto-generate monthly budget from defaults if needed
  const ymViewStr=`${budgetScreenYear}-${String(budgetScreenMonth+1).padStart(2,'0')}`;
  ensureMonthlyBudget(ymViewStr);
  const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
  const SHORT=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const now=new Date();
  // Update label
  const labelEl=document.getElementById('budget-screen-month-label');
  if(labelEl)labelEl.textContent=`${MONTHS[budgetScreenMonth]} ${budgetScreenYear}`;
  // Render month quick-tabs
  const tabsEl=document.getElementById('budget-screen-month-tabs');
  if(tabsEl){
    let tabs='';
    for(let m=0;m<12;m++){
      const y=budgetScreenYear;
      const isActive=m===budgetScreenMonth&&y===budgetScreenYear;
      const isCurrent=m===now.getMonth()&&y===now.getFullYear();
      const ymCheck=`${y}-${String(m+1).padStart(2,'0')}`;
      const hasBudget=db.budgets.some(b=>b.targetMonth===ymCheck||(!b.targetMonth&&(b.period||'monthly')==='monthly'));
      tabs+=`<button onclick="setBudgetScreenMonth(${y},${m})" style="flex-shrink:0;padding:6px 14px;border-radius:99px;border:1.5px solid ${isActive?'var(--blue)':'var(--border)'};background:${isActive?'var(--blue)':'var(--bg2)'};color:${isActive?'#fff':isCurrent?'var(--blue)':'var(--text3)'};font-size:11px;font-weight:700;cursor:pointer;transition:all .15s;position:relative">${SHORT[m]}${isCurrent&&!isActive?'<span style="position:absolute;top:2px;right:2px;width:5px;height:5px;background:var(--blue);border-radius:50%"></span>':''}</button>`;
    }
    tabsEl.innerHTML=tabs;
    const activeBtn=tabsEl.querySelector('[style*="var(--blue)"]');
    if(activeBtn)setTimeout(()=>activeBtn.scrollIntoView({behavior:'smooth',block:'nearest',inline:'center'}),50);
  }
  // Get budgets for this month: items with targetMonth=ymViewStr OR default items (no targetMonth)
  const el=document.getElementById('budget-screen-content');if(!el)return;
  const monthBudgets=db.budgets.filter(b=>{
    const p=b.period||'monthly';
    if(p==='yearly')return false;
    if(b.targetMonth===ymViewStr)return true;
    // Also show defaults that have no month-specific override
    if(!b.targetMonth){
      const hasOverride=db.budgets.some(o=>o.category===b.category&&o.targetMonth===ymViewStr);
      return !hasOverride;
    }
    return false;
  });
  const ms=`${budgetScreenYear}-${String(budgetScreenMonth+1).padStart(2,'0')}-01`;
  const me=localMonthEnd(budgetScreenYear,budgetScreenMonth);
  const totalSpent=db.transactions.filter(t=>t.type==='expense'&&t.date>=ms&&t.date<=me).reduce((s,t)=>s+t.amount,0);
  const totalBudgeted=monthBudgets.reduce((s,b)=>s+b.monthlyLimit,0);
  const overallPct=totalBudgeted>0?Math.min(100,(totalSpent/totalBudgeted)*100):0;
  const isCurrentMonth=budgetScreenMonth===now.getMonth()&&budgetScreenYear===now.getFullYear();
  const daysTotal=new Date(budgetScreenYear,budgetScreenMonth+1,0).getDate();
  const daysDone=isCurrentMonth?now.getDate():daysTotal;
  let html='<div style="padding:12px 16px 24px">';
  if(totalBudgeted>0){
    const isOver=totalSpent>totalBudgeted;
    const overAmt=totalSpent-totalBudgeted;
    if(isOver){
      html+=`<div style="background:#fff1f2;border:1.5px solid var(--rose);border-radius:14px;padding:14px 16px;margin-bottom:16px;display:flex;align-items:flex-start;gap:12px">
        <div style="font-size:26px;flex-shrink:0;margin-top:-2px">🚨</div>
        <div style="flex:1;min-width:0">
          <div style="font-size:13px;font-weight:800;color:var(--rose);letter-spacing:-.2px">You've gone over your total limit by ${fmt(overAmt)} this month.</div>
          <div style="font-size:11px;color:#9f1239;margin-top:3px">Day ${daysDone} of ${daysTotal} this month</div>
          <div style="background:var(--rose);border-radius:99px;height:5px;overflow:hidden;margin-top:8px"><div style="width:100%;height:100%;border-radius:99px;background:#fecdd3;opacity:.5"></div></div>
          <div style="display:flex;justify-content:space-between;font-size:11px;margin-top:8px;color:#9f1239">
            <span>Spent: <b>${fmt(totalSpent)}</b></span>
            <span>Limit: <b>${fmt(totalBudgeted)}</b></span>
            <span style="color:var(--rose);font-weight:800">100% used</span>
          </div>
        </div>
      </div>`;
    } else {
      const pctColor=overallPct>=80?'var(--amber)':'var(--emerald)';
      html+=`<div style="background:var(--bg2);border:1.5px solid var(--border);border-radius:14px;padding:14px 16px;margin-bottom:16px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
          <div style="font-size:13px;font-weight:700;color:var(--text)">Monthly Overview</div>
          <div style="font-size:13px;font-weight:800;color:${pctColor}">${overallPct.toFixed(0)}%</div>
        </div>
        <div style="background:var(--bg3);border-radius:99px;height:6px;overflow:hidden;margin-bottom:8px">
          <div style="width:${overallPct.toFixed(1)}%;height:100%;border-radius:99px;background:${pctColor};transition:width .5s"></div>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text3)">
          <span>Spent: <b style="color:var(--text2)">${fmt(totalSpent)}</b></span>
          <span>Day ${daysDone}/${daysTotal}</span>
          <span>Limit: <b style="color:var(--text2)">${fmt(totalBudgeted)}</b></span>
        </div>
      </div>`;
    }
  }
  if(!monthBudgets.length){
    html+=`<div class="card" style="text-align:center;padding:28px 16px">
      <div style="font-size:40px;margin-bottom:12px">📊</div>
      <div style="font-size:14px;font-weight:700;margin-bottom:8px">No budgets for ${MONTHS[budgetScreenMonth]}</div>
      <div style="font-size:12px;color:var(--text3);margin-bottom:16px">Set spending limits for each category to track your monthly budget, or add categories to your Default Template to auto-fill each month.</div>
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">
        <button class="btn-primary" onclick="openBudgetAddForMonth()" style="width:auto;padding:10px 20px">➕ This Month Only</button>
        <button class="btn-primary btn-secondary" onclick="switchBudgetMainTab('default')" style="width:auto;padding:10px 20px">🗂 Edit Default</button>
      </div>
    </div>`;
  } else {
    html+=`<div style="background:var(--bg2);border:1.5px solid var(--border);border-radius:16px;overflow:hidden">`;
    monthBudgets.sort((a,b)=>{
      const sa=getBudgetSpend(a.category,'monthly',ymViewStr)/a.monthlyLimit;
      const sb=getBudgetSpend(b.category,'monthly',ymViewStr)/b.monthlyLimit;
      return sb-sa;
    }).forEach((b,i,arr)=>{
      const spent=getBudgetSpend(b.category,'monthly',ymViewStr);
      const pct=Math.min(100,(spent/b.monthlyLimit)*100);
      const barColor=pct>=100?'var(--rose)':pct>=80?'var(--amber)':pct>=50?'#3b82f6':'var(--emerald)';
      const projMulti=isCurrentMonth&&daysDone>0?daysTotal/daysDone:1;
      const proj=isCurrentMonth&&daysDone<daysTotal?spent*projMulti:spent;
      const projWarn=isCurrentMonth&&proj>b.monthlyLimit&&pct<100;
      const isLast=i===arr.length-1;
      const remaining=b.monthlyLimit-spent;
      let statusLine='';
      if(pct>=100){
        statusLine=`<span style="color:var(--rose);font-size:10px;font-weight:600">${fmt(spent-b.monthlyLimit)} over your limit</span>`;
      } else if(projWarn){
        statusLine=`<span style="color:var(--amber);font-size:10px">At this pace you may overspend — ${fmt(proj)} projected</span>`;
      } else {
        statusLine=`<span style="color:var(--text3);font-size:10px">${fmt(remaining)} remaining</span>`;
      }
      html+=`<div onclick="openEditBudget('${b.id}')" style="padding:12px 16px;${isLast?'':'border-bottom:1px solid var(--border)'};cursor:pointer;transition:background .15s" onmouseenter="this.style.background='var(--bg3)'" onmouseleave="this.style.background=''">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px">
          <div style="font-size:13px;font-weight:700;color:var(--text)">${esc(b.category)}</div>
          <div style="font-size:12px;font-weight:800;color:${barColor}">${pct.toFixed(0)}%</div>
        </div>
        <div style="background:var(--bg3);border-radius:99px;height:5px;overflow:hidden;margin-bottom:6px">
          <div style="width:${pct.toFixed(1)}%;height:100%;border-radius:99px;background:${barColor};transition:width .5s"></div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span style="font-size:10px;color:var(--text3)">Spent ${fmt(spent)} of ${fmt(b.monthlyLimit)}</span>
          ${statusLine}
        </div>
      </div>`;
    });
    html+=`</div>`;
    html+=`<button class="btn-primary" style="margin-top:12px;background:var(--bg2);color:var(--text);border:1.5px solid var(--border);box-shadow:none;display:flex;align-items:center;justify-content:center;gap:6px;font-weight:700" onclick="openBudgetAddForMonth()">
      <span style="font-size:16px">+</span> Add Another Category
    </button>`;
  }
  html+='</div>';
  el.innerHTML=html;
}
function setBudgetScreenMonth(y,m){budgetScreenYear=y;budgetScreenMonth=m;renderBudgetScreen();}
function openBudgetAddForMonth(){
  initBudgetScreen();
  const ymStr=`${budgetScreenYear}-${String(budgetScreenMonth+1).padStart(2,'0')}`;
  openAddBudget();
  // Pre-select the month
  setTimeout(()=>{
    const sel=document.getElementById('budget-target-month');
    if(sel)sel.value=ymStr;
    toggleBudgetMonthSelector();
  },100);
}


function renderBudgetReport(){
  const el=document.getElementById('reports-budget-panel');if(!el)return;
  const now=new Date();
  const rp=currentBudgetReportPeriod||'monthly';
  const ymNow=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0');
  const periodLabel=rp==='yearly'?now.getFullYear().toString():now.toLocaleDateString('en-PH',{month:'long',year:'numeric'});
  if(!db.budgets.length){
    el.innerHTML=`<div class="rpt-alert a-info"><div class="rpt-alert-icon"><svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="m11.25 11.25.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z"/></svg></div><div><div class="rpt-alert-title">No Budgets Set</div><div class="rpt-alert-body">Set spending limits per category to track your budget progress here.</div></div></div>`;
    return;
  }
  let daysTotal,daysDone;
  if(rp==='yearly'){
    daysTotal=((now.getFullYear()%4===0&&(now.getFullYear()%100!==0||now.getFullYear()%400===0))?366:365);
    daysDone=Math.ceil((now-new Date(now.getFullYear(),0,1))/(864e5))+1;
  } else {
    daysTotal=new Date(now.getFullYear(),now.getMonth()+1,0).getDate();
    daysDone=now.getDate();
  }
  const projMultiplier=daysTotal/daysDone;
  const COLORS=['#3B82F6','#10B981','#F59E0B','#8B5CF6','#F43F5E','#06B6D4','#84CC16','#F97316','#6366F1','#EC4899'];

  // Deduplicated budget list matching budget screen logic
  let allBudgets;
  if(rp==='monthly'){
    allBudgets=db.budgets.filter(b=>{
      if((b.period||'monthly')==='yearly')return false;
      if(b.targetMonth===ymNow)return true;
      if(!b.targetMonth){
        return !db.budgets.some(o=>o.category===b.category&&o.targetMonth===ymNow);
      }
      return false;
    });
  } else {
    // Yearly: prefer yearly-period budgets, else synthesize monthly×12
    const yr=db.budgets.filter(b=>(b.period||'monthly')==='yearly');
    if(yr.length){
      allBudgets=yr;
    } else {
      const mo=db.budgets.filter(b=>!b.targetMonth&&(b.period||'monthly')==='monthly');
      allBudgets=mo.map(b=>({...b,monthlyLimit:b.monthlyLimit*12,_synthesized:true}));
    }
  }

  const getSpend=b=>{
    if(rp==='yearly'){
      if(b._synthesized){
        let t=0;for(let m=0;m<12;m++){const ym=now.getFullYear()+'-'+String(m+1).padStart(2,'0');t+=getBudgetSpend(b.category,'monthly',ym);}return t;
      }
      return getBudgetSpend(b.category,'yearly',null);
    }
    return getBudgetSpend(b.category,'monthly',b.targetMonth||null);
  };

  const totalBudgeted=allBudgets.reduce((s,b)=>s+b.monthlyLimit,0);
  const totalSpent=allBudgets.reduce((s,b)=>s+getSpend(b),0);
  const overallPct=totalBudgeted>0?Math.min(100,(totalSpent/totalBudgeted)*100):0;
  const overCol=overallPct>=100?'var(--rose)':overallPct>=80?'var(--amber)':'var(--emerald)';

  let alertHtml='';
  if(overallPct>=100){alertHtml=`<div class="rpt-alert a-danger"><div class="rpt-alert-icon"><svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"/></svg></div><div><div class="rpt-alert-title">Budget Exceeded</div><div class="rpt-alert-body">Overspent ${fmt(totalSpent-totalBudgeted)} beyond your ${periodLabel} budget.</div></div></div>`;}
  else if(overallPct>=80){alertHtml=`<div class="rpt-alert a-warn"><div class="rpt-alert-icon"><svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9.303 3.376c.866 1.5-.217 3.374-1.948 3.374H2.645c-1.73 0-2.813-1.874-1.948-3.374L10.05 3.378c.866-1.5 3.032-1.5 3.898 0L21.303 16.126ZM12 15.75h.007v.008H12v-.008Z"/></svg></div><div><div class="rpt-alert-title">Budget Warning</div><div class="rpt-alert-body">At ${overallPct.toFixed(0)}% — Day ${daysDone} of ${daysTotal}. Pace your spending.</div></div></div>`;}
  else{alertHtml=`<div class="rpt-alert a-safe"><div class="rpt-alert-icon"><svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg></div><div><div class="rpt-alert-title">On Track</div><div class="rpt-alert-body">Day ${daysDone} of ${daysTotal}. ${fmt(totalBudgeted-totalSpent)} remaining of ${fmt(totalBudgeted)} budget.</div></div></div>`;}

  const sortedBudgets=allBudgets.slice().sort((a,b)=>getSpend(b)-getSpend(a));
  const chartId='bgt-donut-'+Math.random().toString(36).slice(2,7);

  const budgetRows=sortedBudgets.map((b,i)=>{
    const spent=getSpend(b);const pct=b.monthlyLimit>0?Math.min(100,(spent/b.monthlyLimit)*100):0;
    const proj=spent*projMultiplier;const barCol=pct>=100?'var(--rose)':pct>=80?'var(--amber)':'var(--emerald)';
    const pctCol=pct>=100?'var(--rose)':pct>=80?'var(--amber)':'var(--emerald)';
    const projWarn=rp==='monthly'&&proj>b.monthlyLimit;
    const emoji=b.category.match(/^\S+/)?.[0]||'💼';
    const label=b.category.replace(/^\S+\s/,'');
    const col=COLORS[i%COLORS.length];
    const clickAttr=b._synthesized?'':'onclick="openEditBudget(\''+b.id+'\')"';
    const chevronSvg=b._synthesized?'':`<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" style="color:var(--text3);flex-shrink:0;margin-left:4px"><path d="m8.25 4.5 7.5 7.5-7.5 7.5"/></svg>`;
    return `<div class="rpt-bgt-row" ${clickAttr} style="padding:11px 0">
      <div class="rpt-bgt-icon" style="background:${col}1a">${emoji}</div>
      <div class="rpt-bgt-info">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px">
          <span style="font-size:12px;font-weight:600;color:var(--text)">${label}${b._synthesized?'<span style="font-size:9px;color:var(--text3);margin-left:4px">×12 est.</span>':''}</span>
          <span style="font-size:12px;font-weight:800;color:${pctCol}">${pct.toFixed(0)}%</span>
        </div>
        <div class="rpt-bgt-track"><div class="rpt-bgt-fill rpt-bgt-animate" data-pct="${pct.toFixed(1)}" style="width:0%;background:${barCol};transition:var(--transition-bar)"></div></div>
        <div style="display:flex;justify-content:space-between;margin-top:4px">
          <span style="font-size:10px;color:var(--text3)">${fmt(spent)} of ${fmt(b.monthlyLimit)}</span>
          ${projWarn?`<span style="font-size:10px;color:var(--rose)">⚠ Proj: ${fmt(proj)}</span>`:`<span style="font-size:10px;color:${spent>b.monthlyLimit?'var(--rose)':'var(--text3)'}">${spent>b.monthlyLimit?fmt(spent-b.monthlyLimit)+' over':fmt(b.monthlyLimit-spent)+' left'}</span>`}
        </div>
      </div>
      ${chevronSvg}
    </div>`;
  }).join('');

  el.innerHTML=`${alertHtml}
  <div class="rpt-stat-grid">
    <div class="rpt-stat-card" style="--rsc-glow:rgba(59,130,246,.1)">
      <div class="rpt-stat-icon" style="background:rgba(59,130,246,.12)"><svg width="16" height="16" fill="none" stroke="#3B82F6" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14.25l6-6m4.5-3.493V21.75l-3.75-1.5-3.75 1.5-3.75-1.5-3.75 1.5V4.757c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0c1.1.128 1.907 1.077 1.907 2.185ZM9.75 9h.008v.008H9.75V9Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm4.125 4.5h.008v.008h-.008V13.5Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"/></svg></div>
      <div class="rpt-stat-val" style="color:var(--blue)">${fmt(totalBudgeted)}</div>
      <div class="rpt-stat-label">Total Budget</div><div class="rpt-stat-sub">${periodLabel}</div>
    </div>
    <div class="rpt-stat-card" style="--rsc-glow:rgba(225,29,72,.1)">
      <div class="rpt-stat-icon" style="background:rgba(225,29,72,.12)"><svg width="16" height="16" fill="none" stroke="#E11D48" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><path d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z"/></svg></div>
      <div class="rpt-stat-val" style="color:var(--rose)">${fmt(totalSpent)}</div>
      <div class="rpt-stat-label">Total Spent</div><div class="rpt-stat-sub">${overallPct.toFixed(0)}% used</div>
    </div>
  </div>
  <div class="rpt-card" style="margin-bottom:12px">
    <div class="rpt-card-hdr">
      <div class="rpt-card-ico" style="background:rgba(99,102,241,.12)"><svg width="16" height="16" fill="none" stroke="#6366F1" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 6a7.5 7.5 0 1 0 7.5 7.5h-7.5V6Z"/><path d="M13.5 10.5H21A7.5 7.5 0 0 0 13.5 3v7.5Z"/></svg></div>
      <div class="rpt-card-title">Spending Breakdown</div>
    </div>
    <div class="rpt-card-body" style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">
      <div style="position:relative;flex-shrink:0">
        <canvas id="${chartId}" width="120" height="120" style="display:block"></canvas>
        <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none">
          <div style="font-size:9px;color:var(--text3);font-weight:700;letter-spacing:.5px">SPENT</div>
          <div style="font-size:12px;font-weight:800;color:var(--text);font-family:var(--mono)">${fmt(totalSpent)}</div>
        </div>
      </div>
      <div style="flex:1;min-width:110px">
        ${sortedBudgets.slice(0,5).map((b,i)=>`<div style="display:flex;align-items:center;gap:5px;margin-bottom:7px"><span style="width:8px;height:8px;border-radius:50%;background:${COLORS[i%COLORS.length]};flex-shrink:0"></span><span style="font-size:11px;color:var(--text2);flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${b.category.replace(/^\S+\s/,'')}</span><span style="font-size:11px;font-weight:700;color:var(--text);font-family:var(--mono)">${b.monthlyLimit>0?((getSpend(b)/b.monthlyLimit)*100).toFixed(0)+'%':'—'}</span></div>`).join('')}
        ${sortedBudgets.length>5?`<div style="font-size:10px;color:var(--text3)">+${sortedBudgets.length-5} more categories</div>`:''}
      </div>
    </div>
  </div>
  <div class="rpt-card" style="margin-bottom:12px">
    <div class="rpt-card-hdr">
      <div class="rpt-card-ico" style="background:rgba(16,185,129,.12)"><svg width="16" height="16" fill="none" stroke="#10B981" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z"/></svg></div>
      <div class="rpt-card-title">Overall Progress — Day ${daysDone} / ${daysTotal}</div>
    </div>
    <div class="rpt-card-body">
      <div style="display:flex;justify-content:space-between;margin-bottom:6px"><span style="font-size:11px;color:var(--text3)">${fmt(totalSpent)} spent</span><span style="font-size:11px;color:var(--text3)">${fmt(totalBudgeted)} limit</span></div>
      <div style="background:var(--bg3);border-radius:99px;height:8px;overflow:hidden;margin-bottom:4px"><div class="rpt-bgt-animate" data-pct="${overallPct.toFixed(1)}" style="width:0%;height:100%;border-radius:99px;background:${overCol};transition:var(--transition-bar)"></div></div>
      <div style="font-size:10px;color:var(--text3)">Pace: ${((daysDone/daysTotal)*100).toFixed(0)}% through ${rp==='yearly'?'year':'month'}</div>
    </div>
  </div>
  <div class="rpt-card">
    <div class="rpt-card-hdr">
      <div class="rpt-card-ico" style="background:rgba(245,158,11,.12)"><svg width="16" height="16" fill="none" stroke="#F59E0B" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><path d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0ZM3.75 12h.007v.008H3.75V12Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm-.375 5.25h.007v.008H3.75v-.008Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"/></svg></div>
      <div class="rpt-card-title">Category Budgets${rp==='yearly'&&allBudgets.some(b=>b._synthesized)?' <span style="font-size:10px;color:var(--text3);font-weight:400">(monthly ×12 est.)</span>':''}</div>
    </div>
    <div class="rpt-card-body">${budgetRows||'<div style="padding:14px;text-align:center;color:var(--text3);font-size:12px">No budgets for this period</div>'}</div>
  </div>`;

  // Animate progress bars from 0 → target width after paint
  requestAnimationFrame(()=>{
    requestAnimationFrame(()=>{
      el.querySelectorAll('.rpt-bgt-animate').forEach(bar=>{
        const pct = bar.getAttribute('data-pct');
        if(pct) bar.style.width = pct + '%';
      });
    });
  });

  // Draw donut chart with spin-in animation (matching pie chart onload style)
  requestAnimationFrame(()=>{
    const canvas=document.getElementById(chartId);if(!canvas)return;
    const ctx=canvas.getContext('2d');

    // Scale canvas for device pixel ratio so arcs are crisp on retina screens
    const dpr=window.devicePixelRatio||1;
    const SIZE=120;
    canvas.width=SIZE*dpr;
    canvas.height=SIZE*dpr;
    canvas.style.width=SIZE+'px';
    canvas.style.height=SIZE+'px';
    ctx.scale(dpr,dpr);

    const cx=SIZE/2,cy=SIZE/2,R=52,INNER=34;
    const data=sortedBudgets.map((b,i)=>({v:Math.max(getSpend(b),0.001),color:COLORS[i%COLORS.length]}));
    const total=data.reduce((s,d)=>s+d.v,0)||1;
    const bgColor=getComputedStyle(document.documentElement).getPropertyValue('--card').trim()||'#1c2240';

    if(totalSpent===0){
      // Empty state — no animation needed, just draw grey ring
      ctx.clearRect(0,0,SIZE,SIZE);
      ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);
      ctx.strokeStyle='rgba(128,128,128,0.15)';ctx.lineWidth=18;ctx.stroke();
      ctx.beginPath();ctx.arc(cx,cy,INNER,0,Math.PI*2);
      ctx.fillStyle=bgColor;ctx.fill();
      return;
    }

    // Animate: sweep from 0 → full circle over ~700ms, ease-out
    const DURATION=700;
    const start=performance.now();
    function drawFrame(now){
      const elapsed=now-start;
      const progress=Math.min(1, elapsed/DURATION);
      // Ease-out cubic: t => 1 - (1-t)^3
      const eased=1-Math.pow(1-progress,3);
      const sweepTotal=eased*Math.PI*2;

      ctx.clearRect(0,0,SIZE,SIZE);

      // Draw grey track first
      ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);
      ctx.strokeStyle='rgba(128,128,128,0.10)';ctx.lineWidth=18;ctx.stroke();

      // Draw animated arcs
      let angle=-Math.PI/2;
      let remaining=sweepTotal;
      for(const d of data){
        if(remaining<=0)break;
        const fullSweep=(d.v/total)*Math.PI*2;
        const sweep=Math.min(fullSweep,remaining);
        ctx.beginPath();ctx.arc(cx,cy,R,angle,angle+sweep);
        ctx.strokeStyle=d.color;ctx.lineWidth=18;ctx.stroke();
        angle+=fullSweep;
        remaining-=sweep;
      }

      // Inner hole
      ctx.beginPath();ctx.arc(cx,cy,INNER,0,Math.PI*2);
      ctx.fillStyle=bgColor;ctx.fill();

      if(progress<1)requestAnimationFrame(drawFrame);
    }
    requestAnimationFrame(drawFrame);
  });
  _animateReportStats('reports-budget-panel');
}

function checkBudgetAfterTx(tx){
  if(tx.type!=='expense')return;
  const b=db.budgets.find(b=>b.category===tx.category);
  if(!b)return;
  const spent=getMonthlySpend(tx.category);
  const pct=(spent/b.monthlyLimit)*100;
  if(pct>=100){showToast(`🔴 Over budget! ${tx.category.replace(/^\S+\s/,'')} hit ${fmt(spent)}/${fmt(b.monthlyLimit)} (${pct.toFixed(0)}%)!`,'error');}
  else if(pct>=80){showToast(`🟡 ${tx.category.replace(/^\S+\s/,'')} budget at ${pct.toFixed(0)}% — watch out!`,'warn');}
  renderBudgetHomePanel();
}



