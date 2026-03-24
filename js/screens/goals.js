// ===== SAVINGS GOALS =====
const GOAL_EMOJIS=['🎯','✈️','🏠','🚗','📱','💻','💍','🎓','🏋️','🌴','🎸','🏖️','💰','🏆','🛒','🍕','☕','🎮','📷','⌚','👗','👠','🏥','🌏','🛫','🏕️','🎉','🎁','🏦','💎','🚀','🐶','🏡','🌊','🎨','🎵'];

function renderGoalIconPicker(selectedEmoji){
  const el=document.getElementById('goal-icon-picker');if(!el)return;
  el.innerHTML=GOAL_EMOJIS.map(e=>`<button type="button" class="gm-icon-btn${e===selectedEmoji?' selected':''}" onclick="selectGoalIcon('${e}')">${e}</button>`).join('');
}
function selectGoalIcon(emoji){
  document.getElementById('goal-emoji').value=emoji;
  renderGoalIconPicker(emoji);
}

function handleGoalsAdd(){
  if(currentGoalsTab==='recurring')openAddRecurring();
  else if(currentGoalsTab==='planned')openAddPlanned();
  else openAddGoal();
}
function showGoalsTab(tab,btn){
  currentGoalsTab=tab;
  document.querySelectorAll('#screen-goals .screen-tab').forEach(t=>t.classList.remove('active'));
  if(btn)btn.classList.add('active');
  const addBtn=document.getElementById('goals-add-btn');
  if(addBtn)addBtn.textContent='＋ Add New';
  // Update VAI bar context based on sub-tab — all forms now have embedded Smart Input
  hideVAIBar();
  renderGoalsScreen();
}
function renderGoalsScreen(){
  const el=document.getElementById('goals-content');if(!el)return;
  if(currentGoalsTab==='active')renderGoalsList(false);
  else if(currentGoalsTab==='achieved')renderGoalsList(true);
  else if(currentGoalsTab==='recurring')renderRecurringList();
  else if(currentGoalsTab==='planned')renderPlannedTab();
}
function renderGoalsList(showAchieved){
  const el=document.getElementById('goals-content');if(!el)return;
  const goals=db.goals.filter(g=>showAchieved?(g.status==='achieved'):(g.status!=='achieved'));
  if(showAchieved){
    if(!goals.length){
      el.innerHTML=`<div style="padding:16px"><div class="empty"><div class="empty-icon">🏆</div><p>No achieved goals yet.<br>Keep saving!</p></div></div>`;
      return;
    }
    renderAchievedGrid(el,goals);
    return;
  }
  if(!goals.length){
    el.innerHTML=`<div style="padding:16px"><div class="empty"><div class="empty-icon">🎯</div><p>No goals yet.<br>Tap ➕ to create your first goal!</p></div></div>`;
    return;
  }
  renderActiveGoals(el,goals);
}

function _gcol(pct){
  if(pct>=100)return'var(--emerald)';
  if(pct>=70) return'var(--blue)';
  if(pct>=40) return'var(--planned)';
  return'var(--rose)';
}

function renderActiveGoals(el,goals){
  const now=new Date();
  const totalTarget=goals.reduce((s,g)=>s+g.target,0);
  const totalSaved =goals.reduce((s,g)=>s+g.saved, 0);
  const totalLeft  =Math.max(0,totalTarget-totalSaved);
  const pctAll     =totalTarget>0?Math.min(100,(totalSaved/totalTarget)*100):0;
  const hc         =_gcol(pctAll);

  // ── Hero strip: 3 numbers + thin track, NO donut ──
  const hero=`
  <div class="goals-hero">
    <div class="goals-hero-stat">
      <div class="goals-hero-val" style="color:var(--emerald)">${fmt(totalSaved)}</div>
      <div class="goals-hero-lbl">Saved</div>
    </div>
    <div class="goals-hero-div"></div>
    <div class="goals-hero-stat">
      <div class="goals-hero-val">${fmt(totalTarget)}</div>
      <div class="goals-hero-lbl">Target</div>
    </div>
    <div class="goals-hero-div"></div>
    <div class="goals-hero-stat">
      <div class="goals-hero-val" style="color:var(--rose)">${fmt(totalLeft)}</div>
      <div class="goals-hero-lbl">Remaining</div>
    </div>
    <div class="goals-hero-track">
      <div class="goals-hero-track-bg">
        <div class="goals-hero-track-fill" style="width:${pctAll.toFixed(1)}%"></div>
      </div>
    </div>
  </div>`;

  // ── Cards ──
  const CIRC=2*Math.PI*24; // r=24
  const cards=goals.map(g=>{
    const pct   =Math.min(100,(g.saved/g.target)*100);
    const left  =Math.max(0,g.target-g.saved);
    const col   =_gcol(pct);
    const offset=(CIRC*(1-pct/100)).toFixed(2);
    const isAch =g.status==='achieved';
    const linkedAcc=g.linkedAccountId?db.accounts.find(a=>a.id===g.linkedAccountId):null;

    let daysLeft=0,daily=0;
    if(g.targetDate&&!isAch){
      const td=new Date(g.targetDate+'T00:00:00');
      daysLeft=Math.max(0,Math.ceil((td-now)/(1000*60*60*24)));
      daily   =daysLeft>0?(left/daysLeft).toFixed(0):0;
    }

    // Tip: plain text only, no box
    const tipHTML=daily>0&&left>0
      ?`<div class="goal-tip">Save <strong>${fmt(Number(daily))}/day</strong> · ${daysLeft} days left</div>`
      :'';

    // Buttons: filled primary + ghost secondary + type-aware done action
    const isSpend=(g.goalType||'spend')==='spend';
    const actHTML=isAch
      ?`<div class="goal-achieved-banner">🏆 Goal ${isSpend?'used':'achieved'}!</div>`
      :pct>=100
        ?`<div class="goal-complete-banner">🎉 <span>100% reached! ${isSpend?'Ready to use these funds?':'Savings complete!'}</span></div>
          <div class="goal-actions goal-actions-done" onclick="event.stopPropagation()">
            <button class="goal-btn-ghost goal-btn-log" onclick="openGoalDetail('${g.id}')">📋 Log</button>
            ${isSpend
              ?`<button class="goal-btn-spend" onclick="openSpendGoalModal('${g.id}')">💳 Spend Goal</button>`
              :`<button class="goal-btn-save-done" onclick="markGoalAchieved('${g.id}')">🏆 Mark Achieved</button>`
            }
          </div>`
        :`<div class="goal-actions" onclick="event.stopPropagation()">
            <button class="goal-btn-primary" onclick="openAddFundsModal('${g.id}')">＋ Add Funds</button>
            <button class="goal-btn-ghost"   onclick="openGoalDetail('${g.id}')">📋 Log</button>
          </div>`;

    return`<div class="goal-card${isAch?' achieved':''}"
      style="--gc-color:${col}"
      onclick="openGoalDetail('${g.id}')">

      <div class="goal-card-head">
        <div class="goal-emoji">${g.emoji||'🎯'}</div>
        <div class="goal-head-text">
          <div class="goal-name">${esc(g.name)}</div>
          <div class="goal-date">${g.targetDate?'📅 '+fmtDate(g.targetDate):'No deadline'}${linkedAcc?` · 🏦 ${linkedAcc.name}`:''}</div>
        </div>
        <div class="goal-donut-wrap">
          <svg width="56" height="56" viewBox="0 0 56 56">
            <circle cx="28" cy="28" r="24" fill="none" stroke="rgba(255,255,255,.07)" stroke-width="5.5"/>
            <circle class="goal-donut-arc" cx="28" cy="28" r="24" fill="none"
              stroke="${col}" stroke-width="5.5" stroke-linecap="round"
              stroke-dasharray="${CIRC.toFixed(2)}"
              stroke-dashoffset="${offset}"
              style="--circ:${CIRC.toFixed(2)}"/>
          </svg>
          <div class="goal-donut-center">
            <div class="goal-donut-pct" style="color:${col}">${pct.toFixed(0)}%</div>
          </div>
        </div>
      </div>

      <div class="goal-stats">
        <div class="goal-stat">
          <div class="goal-stat-lbl">Saved</div>
          <div class="goal-stat-val is-saved">${fmt(g.saved)}</div>
        </div>
        <div class="goal-stat">
          <div class="goal-stat-lbl">Remaining</div>
          <div class="goal-stat-val ${left>0?'is-remaining':''}">${left>0?fmt(left):'Done ✓'}</div>
        </div>
      </div>

      ${tipHTML}
      ${actHTML}
    </div>`;
  }).join('');

  el.innerHTML=`<div style="padding:14px">${hero}${cards}</div>`;
}

function renderAchievedGrid(el,goals){
  const cards=goals.map(g=>`
    <div class="goal-achieved-mini" onclick="openGoalDetail('${g.id}')">
      <div class="goal-achieved-mini-icon">${g.emoji||'🎯'}</div>
      <div class="goal-achieved-mini-name">${esc(g.name)}</div>
      <div class="goal-achieved-mini-amt">${fmt(g.target)}</div>
      <div class="goal-achieved-mini-date">${g.targetDate?fmtDate(g.targetDate):''}</div>
    </div>`).join('');
  el.innerHTML=`<div style="padding:14px">
    <div style="font-size:10px;color:var(--text3);font-weight:600;text-transform:uppercase;letter-spacing:.5px;margin-bottom:10px">${goals.length} goal${goals.length!==1?'s':''} achieved</div>
    <div class="goals-achieved-grid">${cards}</div>
  </div>`;
}

function renderGoalCardsHTML(el,goals,prefixHTML){
  renderActiveGoals(el,goals);
}
function setGoalType(type,el){
  document.getElementById('goal-type').value=type;
  document.querySelectorAll('.goal-type-pill').forEach(p=>p.classList.remove('active'));
  if(el)el.classList.add('active');
}
function openAddGoal(){
  editingGoalId=null;
  document.getElementById('modal-goal-title').textContent='New Goal';
  document.getElementById('goal-save-btn').textContent='Create Goal';
  document.getElementById('goal-delete-btn').style.display='none';
  document.getElementById('goal-name').value='';
  document.getElementById('goal-emoji').value='🎯';
  document.getElementById('goal-target').value='';
  document.getElementById('goal-saved').value='';
  document.getElementById('goal-date').value='';
  document.getElementById('goal-notes').value='';
  // Reset goal type to spend
  document.getElementById('goal-type').value='spend';
  document.querySelectorAll('.goal-type-pill').forEach(p=>p.classList.remove('active'));
  const spendPill=document.querySelector('.goal-type-pill[data-type="spend"]');
  if(spendPill)spendPill.classList.add('active');
  const accOpts='<option value="">— No linked account —</option>'+db.accounts.map(a=>`<option value="${a.id}">${ACC_ICONS[a.type]} ${esc(a.name)} (${fmt(a.balance)})</option>`).join('');
  document.getElementById('goal-linked-account').innerHTML=accOpts;
  dismissFormVAI('goal');
  const vInp=document.getElementById('goal-vai-input');if(vInp)vInp.value='';
  renderGoalIconPicker('🎯');
  openModal('modal-goal');
}
function openEditGoal(id){
  const g=db.goals.find(g=>g.id===id);if(!g)return;
  editingGoalId=id;
  document.getElementById('modal-goal-title').textContent='Edit Goal';
  document.getElementById('goal-save-btn').textContent='Update Goal';
  document.getElementById('goal-delete-btn').style.display='';
  document.getElementById('goal-name').value=g.name;
  document.getElementById('goal-emoji').value=g.emoji||'🎯';
  document.getElementById('goal-target').value=g.target;
  document.getElementById('goal-saved').value=g.saved;
  document.getElementById('goal-date').value=g.targetDate||'';
  document.getElementById('goal-notes').value=g.notes||'';
  // Restore goal type
  const gt=g.goalType||'spend';
  document.getElementById('goal-type').value=gt;
  document.querySelectorAll('.goal-type-pill').forEach(p=>p.classList.remove('active'));
  const activePill=document.querySelector('.goal-type-pill[data-type="'+gt+'"]');
  if(activePill)activePill.classList.add('active');
  const accOpts='<option value="">— No linked account —</option>'+db.accounts.map(a=>`<option value="${a.id}"${a.id===g.linkedAccountId?' selected':''}>${ACC_ICONS[a.type]} ${esc(a.name)} (${fmt(a.balance)})</option>`).join('');
  document.getElementById('goal-linked-account').innerHTML=accOpts;
  renderGoalIconPicker(g.emoji||'🎯');
  openModal('modal-goal');
}
function saveGoal(){
  const name=document.getElementById('goal-name').value.trim();
  const emoji=document.getElementById('goal-emoji').value.trim()||'🎯';
  const target=parseFloat(document.getElementById('goal-target').value)||0;
  const saved=parseFloat(document.getElementById('goal-saved').value)||0;
  const targetDate=document.getElementById('goal-date').value||null;
  const notes=document.getElementById('goal-notes').value.trim();
  const linkedAccountId=document.getElementById('goal-linked-account').value||null;
  const goalType=document.getElementById('goal-type').value||'spend';
  if(!name){showToast('Please enter a goal name','error');return;}
  if(target<=0){showToast('Please enter a target amount','error');return;}
  if(editingGoalId){
    const g=db.goals.find(g=>g.id===editingGoalId);
    if(g)Object.assign(g,{name,emoji,target,saved,targetDate,notes,linkedAccountId,goalType,updatedAt:Date.now()});
    showToast('Goal updated! 🎯','success');
  } else {
    db.goals.push({id:uid(),name,emoji,target,saved,targetDate,notes,linkedAccountId,goalType,status:'active',contributions:[],createdAt:Date.now()});
    showToast('Goal created! 🎯 Start saving!','success');
  }
  syncGoalReserves();
  saveDB();closeModal('modal-goal');editingGoalId=null;renderGoalsScreen();renderHome();
}
function deleteGoal(){
  showConfirm('Delete Goal?','This goal and all contributions will be removed.',()=>{
    db.goals=db.goals.filter(g=>g.id!==editingGoalId);
    syncGoalReserves();
    saveDB();closeModal('modal-goal');editingGoalId=null;renderGoalsScreen();showToast('Goal deleted','error');
  });
}
let goalFundType='income'; // 'income' or 'transfer'
function setGoalFundType(type,btn){
  goalFundType=type;
  document.querySelectorAll('#goal-fund-type-grid .gm-type-btn').forEach(t=>t.classList.remove('active'));
  if(btn)btn.classList.add('active');
  document.getElementById('goal-funds-from-group').style.display=type==='transfer'?'':'none';
  const hints={
    income:'New money added as income — account balance increases, goal reserve updates.',
    transfer:'Moves money from another account into this goal\'s account. Both balances update.'
  };
  document.getElementById('goal-fund-type-hint').textContent=hints[type];
  validateGoalFundsAmount();
}

function validateGoalFundsAmount(){
  const g=db.goals.find(g=>g.id===addingFundsGoalId);if(!g)return;
  const amount=parseFloat(document.getElementById('goal-funds-amount').value)||0;
  const remaining=Math.max(0,g.target-g.saved);
  const errEl=document.getElementById('gf-amount-error');
  const wrapEl=document.getElementById('gf-amount-wrap');
  const confirmBtn=document.getElementById('gf-confirm-btn');
  const noticeEl=document.getElementById('gf-income-notice');
  const destAccId=document.getElementById('goal-funds-account').value;
  const destAcc=db.accounts.find(a=>a.id===destAccId);
  errEl.classList.remove('visible');
  wrapEl.classList.remove('has-error');
  noticeEl.classList.remove('visible');
  document.getElementById('goal-funds-balance-warn').style.display='none';
  if(confirmBtn){confirmBtn.disabled=false;confirmBtn.style.opacity='';}
  if(amount<=0)return;
  if(amount>remaining){
    errEl.textContent='Exceeds remaining balance. Max you can add: '+fmt(remaining)+'.';
    errEl.classList.add('visible');
    wrapEl.classList.add('has-error');
    if(confirmBtn){confirmBtn.disabled=true;confirmBtn.style.opacity='.4';}
    return;
  }
  if(goalFundType==='transfer'){
    const fromAccId=document.getElementById('goal-funds-from-account').value;
    const fromAcc=fromAccId?db.accounts.find(a=>a.id===fromAccId):null;
    if(fromAcc&&fromAcc.balance<amount){
      const warn=document.getElementById('goal-funds-balance-warn');
      warn.style.display='block';
      warn.textContent=fromAcc.name+' only has '+fmt(fromAcc.balance)+' — not enough for this transfer.';
      if(confirmBtn){confirmBtn.disabled=true;confirmBtn.style.opacity='.4';}
      return;
    }
  }
  if(destAcc&&amount>0){
    const currentProtected=getGoalProtectedAmount(destAcc.id);
    // Reserve always increases on dest (execute sets linkedAccountId=destAccId)
    const newBal=destAcc.balance+amount;
    const newProtected=currentProtected+amount;
    const newFree=newBal-newProtected;
    const typeLabel=goalFundType==='income'?'new income added to bank':'transfer credited to account';
    const reservedLine='Reserved for goals: <strong>'+fmt(currentProtected)+'</strong> → <strong>'+fmt(newProtected)+'</strong><br>';
    noticeEl.innerHTML=
      '<strong>What happens to '+destAcc.name+':</strong><br>'+
      'Balance: <strong>'+fmt(destAcc.balance)+'</strong> → <strong style="color:var(--emerald)">'+fmt(newBal)+'</strong> ('+typeLabel+')<br>'+
      reservedLine+
      'Free to use: <strong style="color:'+(newFree>=0?'var(--emerald)':'var(--rose)')+'">'+fmt(newFree)+'</strong>';
    noticeEl.classList.add('visible');
  }
}



