function openGoalDetail(id){
  const g=db.goals.find(g=>g.id===id);if(!g)return;
  goalDetailId=id;
  goalAchievementPhotoData=null;

  const pct=Math.min(100,(g.saved/g.target)*100);
  const remaining=Math.max(0,g.target-g.saved);
  const isAchieved=g.status==='achieved';
  const is100=pct>=100&&!isAchieved;
  const col=isAchieved?'var(--planned)':is100?'var(--planned)':pct>=75?'var(--emerald)':pct>=40?'var(--blue)':'var(--rose)';
  const linkedAcc=g.linkedAccountId?db.accounts.find(a=>a.id===g.linkedAccountId):null;

  // Header
  document.getElementById('gd-emoji').textContent=g.emoji||'🎯';
  document.getElementById('gd-name').textContent=g.name;
  document.getElementById('gd-sub').textContent=(g.targetDate?'📅 '+fmtDate(g.targetDate):'No deadline')+(linkedAcc?' · 🏦 '+linkedAcc.name:'');

  const badge=document.getElementById('gd-badge');
  badge.textContent=isAchieved?'🏆 Achieved':is100?'✅ Complete':'Active';
  badge.className='gd-badge '+(isAchieved?'achieved':is100?'done':'active');

  // Progress
  document.getElementById('gd-pct').textContent=pct.toFixed(0)+'%';
  document.getElementById('gd-pct').style.color=col;
  document.getElementById('gd-frac').textContent=fmt(g.saved)+' / '+fmt(g.target);
  document.getElementById('gd-bar').style.width=pct.toFixed(1)+'%';
  document.getElementById('gd-bar').style.background=col;

  // Stats
  document.getElementById('gd-saved').textContent=fmt(g.saved);
  document.getElementById('gd-target').textContent=fmt(g.target);
  const remEl=document.getElementById('gd-remaining');
  remEl.textContent=remaining>0?fmt(remaining):'Done ✓';
  remEl.style.color=remaining>0?'var(--rose)':'var(--emerald)';

  // Achievement banner & photo
  const photoBanner=document.getElementById('gd-achievement-photo');
  const achievedBanner=document.getElementById('gd-achieved-banner');
  const achieveSection=document.getElementById('gd-achieve-section');
  if(isAchieved){
    achievedBanner.style.display='flex';
    const achievedOn=g.achievedAt?fmtDate(new Date(g.achievedAt).toISOString().split('T')[0]):'';
    document.getElementById('gd-achieved-date').textContent=achievedOn?'Achieved on '+achievedOn:'';
    if(g.achievementPhoto){
      photoBanner.src=g.achievementPhoto;
      photoBanner.style.display='block';
    } else {
      photoBanner.style.display='none';
    }
    achieveSection.style.display='none';
  } else if(is100){
    achievedBanner.style.display='none';
    photoBanner.style.display='none';
    const isSpend=(g.goalType||'spend')==='spend';
    if(!isSpend){
      // Savings goal: show photo upload + confirm achievement
      achieveSection.style.display='block';
      document.getElementById('gd-photo-input').value='';
      document.getElementById('gd-photo-preview').style.display='none';
      document.getElementById('gd-photo-error').style.display='none';
      document.getElementById('gd-photo-upload-label').textContent='Tap to add a photo';
    } else {
      // Spending goal: hide the savings achieve section
      achieveSection.style.display='none';
    }
  } else {
    achievedBanner.style.display='none';
    photoBanner.style.display='none';
    achieveSection.style.display='none';
  }

  // Contribution history
  const contribs=(g.contributions||[]).slice().reverse();
  const histEl=document.getElementById('gd-history');
  if(!contribs.length){
    histEl.innerHTML='<div class="gd-history-empty">No transactions yet for this goal.</div>';
  } else {
    histEl.innerHTML=contribs.map(c=>{
      const isIncome=c.type==='income';
      const isExpense=c.type==='expense';
      const fromAcc=c.fromAccId?db.accounts.find(a=>a.id===c.fromAccId):null;
      const toAcc=c.destAccId?db.accounts.find(a=>a.id===c.destAccId):null;
      const meta=isIncome
        ?'💰 Income'+(toAcc?' → '+toAcc.name:'')
        :isExpense
          ?'💳 Spent as Expense'
          :'🔄 Transfer'+(fromAcc?' from '+fromAcc.name:'')+(toAcc?' → '+toAcc.name:'');
      const iconClass=isIncome?'income':isExpense?'expense':'transfer';
      const iconEmoji=isIncome?'💵':isExpense?'💳':'🔄';
      const amtSign=isExpense?'-':'+';
      const amtClass=isExpense?' is-expense':'';
      return '<div class="gd-contrib-row">'+
        '<div class="gd-contrib-icon '+iconClass+'">' +iconEmoji+'</div>'+
        '<div class="gd-contrib-info">'+
          '<div class="gd-contrib-note">'+(c.note||meta)+'</div>'+
          '<div class="gd-contrib-meta">'+fmtDate(c.date)+' · '+meta+'</div>'+
        '</div>'+
        '<div class="gd-contrib-amt'+amtClass+'">'+amtSign+fmt(c.amount)+'</div>'+
      '</div>';
    }).join('');
  }

  // Action buttons based on state
  const actEl=document.getElementById('gd-actions');
  if(isAchieved){
    // Achieved: delete only
    actEl.innerHTML=
      '<button class="gd-btn-secondary" onclick="closeModal(\'modal-goal-detail\')">Close</button>'+
      '<button class="gd-btn-danger" onclick="deleteGoalFromDetail()">🗑 Delete Goal</button>';
  } else if(is100){
    // 100% — behavior depends on goal type
    const isSpend2=(g.goalType||'spend')==='spend';
    if(isSpend2){
      // Spending goal: offer "Use Goal" button
      actEl.innerHTML=
        '<button class="gd-btn-primary" style="background:linear-gradient(135deg,#e0355a,#c0003c);box-shadow:0 3px 10px rgba(224,53,90,.3)" onclick="closeModal(\'modal-goal-detail\');openSpendGoalModal(\''+id+'\')">💳 Spend Goal</button>'+
        '<button class="gd-btn-secondary" onclick="closeModal(\'modal-goal-detail\');openEditGoal(\''+id+'\')">✏️ Edit</button>'+
        '<button class="gd-btn-danger" onclick="deleteGoalFromDetail()">🗑 Delete</button>';
    } else {
      // Savings goal: confirm achievement (requires photo)
      actEl.innerHTML=
        '<button class="gd-btn-primary is-gold" id="gd-confirm-btn" onclick="confirmGoalAchievement()" disabled style="opacity:.45">🏆 Mark as Achieved</button>'+
        '<button class="gd-btn-secondary" onclick="closeModal(\'modal-goal-detail\')">Close</button>'+
        '<button class="gd-btn-danger" onclick="deleteGoalFromDetail()">🗑 Delete Goal</button>';
    }
  } else {
    // Active: add funds + edit
    actEl.innerHTML=
      '<button class="gd-btn-primary" onclick="closeModal(\'modal-goal-detail\');openAddFundsModal(\''+id+'\')">＋ Add Funds</button>'+
      '<button class="gd-btn-secondary" onclick="closeModal(\'modal-goal-detail\');openEditGoal(\''+id+'\')">✏️ Edit Goal</button>'+
      '<button class="gd-btn-danger" onclick="deleteGoalFromDetail()">🗑 Delete Goal</button>';
  }

  openModal('modal-goal-detail');
}

function onGoalPhotoSelected(input){
  const file=input.files[0];
  const errEl=document.getElementById('gd-photo-error');
  const preview=document.getElementById('gd-photo-preview');
  const label=document.getElementById('gd-photo-upload-label');
  const confirmBtn=document.getElementById('gd-confirm-btn');
  errEl.style.display='none';
  preview.style.display='none';
  goalAchievementPhotoData=null;
  if(confirmBtn){confirmBtn.disabled=true;confirmBtn.style.opacity='.45';}

  if(!file)return;

  if(file.size>3*1024*1024){
    errEl.style.display='block';
    errEl.textContent='File too large ('+( file.size/1024/1024).toFixed(1)+' MB). Max 3 MB.';
    input.value='';
    return;
  }

  const reader=new FileReader();
  reader.onload=function(e){
    goalAchievementPhotoData=e.target.result;
    preview.src=goalAchievementPhotoData;
    preview.style.display='block';
    label.textContent=file.name;
    if(confirmBtn){confirmBtn.disabled=false;confirmBtn.style.opacity='';}
  };
  reader.readAsDataURL(file);
}

function confirmGoalAchievement(){
  const g=db.goals.find(g=>g.id===goalDetailId);if(!g)return;
  if(!goalAchievementPhotoData){
    showToast('Please upload a photo first','error');return;
  }
  g.status='achieved';
  g.achievedAt=Date.now();
  g.achievementPhoto=goalAchievementPhotoData;
  syncGoalReserves();
  saveDB();
  closeModal('modal-goal-detail');
  goalDetailId=null;
  goalAchievementPhotoData=null;
  renderGoalsScreen();
  if(typeof renderAccounts==='function')renderAccounts();
  showToast('🏆 Goal achieved! Congratulations!','success');
  setTimeout(launchConfetti,300);
}

function deleteGoalFromDetail(){
  const g=db.goals.find(g=>g.id===goalDetailId);if(!g)return;
  showConfirm(
    'Delete Goal?',
    '"'+g.name+'" and all its contribution history will be permanently removed.',
    ()=>{
      db.goals=db.goals.filter(g=>g.id!==goalDetailId);
      syncGoalReserves();
      saveDB();
      closeModal('modal-goal-detail');
      goalDetailId=null;
      renderGoalsScreen();
      renderHome();
      if(typeof renderAccounts==='function')renderAccounts();
      showToast('Goal deleted','error');
    }
  );
}

function openAddFundsModal(goalId){
  const g=db.goals.find(g=>g.id===goalId);if(!g)return;
  addingFundsGoalId=goalId;
  goalFundType='income';
  const remaining=Math.max(0,g.target-g.saved);
  const pct=Math.min(100,(g.saved/g.target)*100);
  const linkedAcc=g.linkedAccountId?db.accounts.find(a=>a.id===g.linkedAccountId):null;
  const linkedLabel=linkedAcc?' · 🏦 '+linkedAcc.name:'';
  document.getElementById('goal-funds-info').innerHTML=
    '<div class="gm-goal-strip">'+
    '<div class="gm-goal-strip-emoji">'+(g.emoji||'🎯')+'</div>'+
    '<div class="gm-goal-strip-info">'+
    '<div class="gm-goal-strip-name">'+g.name+'</div>'+
    '<div class="gm-goal-strip-sub">'+fmt(g.saved)+' saved · <strong style="color:var(--rose)">'+fmt(remaining)+' remaining</strong> · '+pct.toFixed(0)+'%'+linkedLabel+'</div>'+
    '</div></div>';
  document.getElementById('goal-funds-amount').value='';
  document.getElementById('goal-funds-date').value=today();
  document.getElementById('goal-funds-balance-warn').style.display='none';
  document.getElementById('gf-amount-error').classList.remove('visible');
  document.getElementById('gf-amount-wrap').classList.remove('has-error');
  document.getElementById('gf-income-notice').classList.remove('visible');
  const confirmBtn=document.getElementById('gf-confirm-btn');
  if(confirmBtn){confirmBtn.disabled=false;confirmBtn.style.opacity='';}
  const linkedAccId=g.linkedAccountId;
  const destOpts=db.accounts.map(function(a){return '<option value="'+a.id+'"'+(a.id===linkedAccId?' selected':'')+'>'+ACC_ICONS[a.type]+' '+a.name+' ('+fmt(a.balance)+')</option>';}).join('')||'<option value="">No accounts</option>';
  document.getElementById('goal-funds-account').innerHTML=destOpts;
  const srcOpts=db.accounts.filter(function(a){return a.id!==linkedAccId;}).map(function(a){return '<option value="'+a.id+'">'+ACC_ICONS[a.type]+' '+a.name+' ('+fmt(a.balance)+')</option>';}).join('')||'<option value="">No accounts</option>';
  document.getElementById('goal-funds-from-account').innerHTML=srcOpts;
  document.querySelectorAll('#goal-fund-type-grid .gm-type-btn').forEach(function(t){t.classList.remove('active');});
  document.getElementById('gft-income').classList.add('active');
  document.getElementById('goal-funds-from-group').style.display='none';
  document.getElementById('goal-fund-type-hint').textContent='New money added as income — account balance increases, goal reserve updates.';
  openModal('modal-goal-funds');
}

function confirmAddFundsToGoal(){
  const g=db.goals.find(g=>g.id===addingFundsGoalId);if(!g)return;
  const amount=parseFloat(document.getElementById('goal-funds-amount').value)||0;
  const dateVal=document.getElementById('goal-funds-date').value||today();
  const destAccId=document.getElementById('goal-funds-account').value;
  const fromAccId=goalFundType==='transfer'?document.getElementById('goal-funds-from-account').value:'';
  const remaining=Math.max(0,g.target-g.saved);
  if(amount<=0){showToast('Please enter a valid amount','error');return;}
  if(amount>remaining){showToast('Max you can add is '+fmt(remaining),'error');return;}
  if(!destAccId){showToast('Please select a destination account','error');return;}
  if(goalFundType==='transfer'&&!fromAccId){showToast('Please select a source account','error');return;}
  const destAcc=db.accounts.find(a=>a.id===destAccId);
  const fromAcc=fromAccId?db.accounts.find(a=>a.id===fromAccId):null;
  if(goalFundType==='transfer'&&fromAcc&&fromAcc.balance<amount){showToast('Insufficient balance in '+fromAcc.name,'error');return;}

  const newSaved=g.saved+amount;
  const newPct=Math.min(100,(newSaved/g.target)*100);

  // Allocation: use getGoalProtectedAmount as single source of truth
  // Dest balance ALWAYS increases for both income and transfer
  const currentProtected=getGoalProtectedAmount(destAccId);
  // Reserve ALWAYS increases on dest — execute sets g.linkedAccountId=destAccId
  const newBal=destAcc.balance+amount;
  const newProtected=currentProtected+amount;
  const newFree=newBal-newProtected;

  // From-account block (transfer only)
  let fromAllocBlock='';
  if(goalFundType==='transfer'&&fromAcc){
    const fromProtected=getGoalProtectedAmount(fromAcc.id);
    const fromNewBal=fromAcc.balance-amount;
    const fromNewFree=fromNewBal-fromProtected;
    fromAllocBlock=
      '<div class="gm-alloc-block" style="margin-top:8px">'+
      '<div class="gm-alloc-title">📤 '+fromAcc.name+' — After Transfer Out</div>'+
      '<div class="gm-alloc-row"><span class="gm-alloc-lbl">💵 Balance</span>'+
      '<span class="gm-alloc-val">'+fmt(fromAcc.balance)+' → <strong style="color:var(--rose)">'+fmt(fromNewBal)+'</strong></span></div>'+
      '<div class="gm-alloc-row"><span class="gm-alloc-lbl">🔒 Reserved for goals</span>'+
      '<span class="gm-alloc-val" style="color:var(--planned)">'+fmt(fromProtected)+'</span></div>'+
      '<div class="gm-alloc-sep"></div>'+
      '<div class="gm-alloc-row"><span class="gm-alloc-lbl" style="font-weight:700;color:var(--text2)">✅ Free to use</span>'+
      '<span class="gm-alloc-val" style="color:'+(fromNewFree>=0?'var(--emerald)':'var(--rose)')+';font-size:13px">'+fmt(fromNewFree)+'</span></div>'+
      '</div>';
  }

  const reservedCell=fmt(currentProtected)+' → <strong>'+fmt(newProtected)+'</strong>';

  const allocBlock=
    '<div class="gm-alloc-block" style="margin-top:10px">'+
    '<div class="gm-alloc-title">📥 '+destAcc.name+' — After '+(goalFundType==='income'?'Income':'Transfer In')+'</div>'+
    '<div class="gm-alloc-row"><span class="gm-alloc-lbl">💵 Balance</span>'+
    '<span class="gm-alloc-val">'+fmt(destAcc.balance)+' → <strong style="color:var(--emerald)">'+fmt(newBal)+'</strong></span></div>'+
    '<div class="gm-alloc-row"><span class="gm-alloc-lbl">🔒 Reserved for goals</span>'+
    '<span class="gm-alloc-val" style="color:var(--planned)">'+reservedCell+'</span></div>'+
    '<div class="gm-alloc-sep"></div>'+
    '<div class="gm-alloc-row"><span class="gm-alloc-lbl" style="font-weight:700;color:var(--text2)">✅ Free to use</span>'+
    '<span class="gm-alloc-val" style="color:'+(newFree>=0?'var(--emerald)':'var(--rose)')+';font-size:13px">'+fmt(newFree)+'</span></div>'+
    '</div>'+fromAllocBlock;

  const typeLabel=goalFundType==='income'?'💰 New Income · added to bank':'🔄 Transfer · moved between accounts';
  const fromRow=fromAcc?'<div class="gm-confirm-row"><span class="gm-confirm-row-lbl">From</span><span class="gm-confirm-row-val">'+ACC_ICONS[fromAcc.type]+' '+fromAcc.name+' ('+fmt(fromAcc.balance)+')</span></div>':'';
  const toVal=destAcc?ACC_ICONS[destAcc.type]+' '+destAcc.name:'—';

  const confirmHtml=
    '<div class="gm-confirm-hero">'+
    '<div class="gm-confirm-emoji">'+(g.emoji||'🎯')+'</div>'+
    '<div class="gm-confirm-name">'+g.name+'</div>'+
    '<div class="gm-confirm-amount">+'+fmt(amount)+'</div></div>'+
    '<div class="gm-confirm-rows">'+
    '<div class="gm-confirm-row"><span class="gm-confirm-row-lbl">Type</span><span class="gm-confirm-row-val">'+typeLabel+'</span></div>'+
    fromRow+
    '<div class="gm-confirm-row"><span class="gm-confirm-row-lbl">To Account</span><span class="gm-confirm-row-val">'+toVal+'</span></div>'+
    '<div class="gm-confirm-row"><span class="gm-confirm-row-lbl">Date</span><span class="gm-confirm-row-val">'+dateVal+'</span></div>'+
    '</div>'+
    '<div class="gm-progress-row" style="margin-top:10px">'+
    '<div class="gm-progress-lbl"><span>Goal progress after</span>'+
    '<span style="color:var(--emerald);font-family:var(--mono)">'+fmt(newSaved)+' / '+fmt(g.target)+' · '+newPct.toFixed(0)+'%</span></div>'+
    '<div class="gm-progress-bg"><div class="gm-progress-fill" style="width:'+newPct.toFixed(1)+'%"></div></div>'+
    '</div>'+allocBlock;

  document.getElementById('goal-funds-confirm-detail').innerHTML=confirmHtml;
  document.getElementById('goal-funds-confirm-detail').dataset.amount=amount;
  document.getElementById('goal-funds-confirm-detail').dataset.date=dateVal;
  document.getElementById('goal-funds-confirm-detail').dataset.destAccId=destAccId;
  document.getElementById('goal-funds-confirm-detail').dataset.fromAccId=fromAccId||'';
  document.getElementById('goal-funds-confirm-detail').dataset.type=goalFundType;
  closeModal('modal-goal-funds');
  openModal('modal-goal-funds-confirm');
}

function executeAddFundsToGoal(){
  const g=db.goals.find(g=>g.id===addingFundsGoalId);if(!g)return;
  const det=document.getElementById('goal-funds-confirm-detail').dataset;
  const amount=parseFloat(det.amount)||0;
  const dateVal=det.date||today();
  const destAccId=det.destAccId;
  const fromAccId=det.fromAccId;
  const fundType=det.type;
  const destAcc=db.accounts.find(a=>a.id===destAccId);
  const fromAcc=fromAccId?db.accounts.find(a=>a.id===fromAccId):null;
  // Create transaction(s)
  if(fundType==='income'){
    // Income transaction to dest account
    const tx={id:uid(),type:'income',amount,category:'💰 Other Income',accountId:destAccId,date:dateVal,desc:`Goal: ${esc(g.name)}`,recurringId:null,goalId:g.id,createdAt:Date.now()};
    db.transactions.unshift(tx);
    if(destAcc)destAcc.balance+=amount;
  } else {
    // Transfer from source to dest
    if(fromAcc)fromAcc.balance-=amount;
    if(destAcc)destAcc.balance+=amount;
    const tx={id:uid(),type:'transfer',amount,category:'🔄 Transfer',accountId:fromAccId,toAccountId:destAccId,date:dateVal,desc:`Goal Transfer: ${esc(g.name)}`,goalId:g.id,createdAt:Date.now()};
    db.transactions.unshift(tx);
  }
  // Update goal savings — track where money physically landed
  g.saved+=amount;
  g.linkedAccountId=destAccId; // reserve follows the money
  g.contributions=g.contributions||[];
  g.contributions.push({amount,date:dateVal,type:fundType,fromAccId,destAccId,note:`${fundType==='income'?'Income':'Transfer'}: ${fmt(amount)}`});
  const achieved=g.saved>=g.target;
  syncGoalReserves();
  saveDB();closeModal('modal-goal-funds-confirm');addingFundsGoalId=null;
  if(achieved){
    const isSpend=(g.goalType||'spend')==='spend';
    showToast(`🎉 Goal "${esc(g.name)}" is 100%! ${isSpend?'Tap "💳 Use Goal" when you\'re ready to spend.':'Tap "🏆 Mark Achieved" to complete it.'}`, 'success');
    setTimeout(()=>launchConfetti(),300);
  } else {
    showToast(`💰 ${fmt(amount)} saved to "${esc(g.name)}"! Goal ${((g.saved/g.target)*100).toFixed(0)}% complete.`,'success');
  }
  renderGoalsScreen();renderHome();
  if(typeof renderAccounts==='function')renderAccounts();
}
let spendingGoalId=null;

function openSpendGoalModal(id){
  const g=db.goals.find(g=>g.id===id);if(!g)return;
  spendingGoalId=id;
  // Hero
  document.getElementById('sg-hero-wrap').innerHTML=
    '<div class="sg-hero">'+
    '<div class="sg-hero-emoji">'+(g.emoji||'🎯')+'</div>'+
    '<div class="sg-hero-name">'+esc(g.name)+'</div>'+
    '<div class="sg-type-badge spend">💳 Spending Goal</div>'+
    '<div class="sg-hero-amount">'+fmt(g.saved)+'</div>'+
    '<div style="font-size:11px;color:var(--text3);margin-top:2px">saved amount will be logged as an expense</div>'+
    '</div>';
  // Account options — prefer linked account
  const linkedAccId=g.linkedAccountId;
  const accOpts=db.accounts.map(a=>'<option value="'+a.id+'"'+(a.id===linkedAccId?' selected':'')+'>'+ACC_ICONS[a.type]+' '+a.name+' ('+fmt(a.balance)+')</option>').join('')||'<option value="">No accounts</option>';
  document.getElementById('sg-account').innerHTML=accOpts;
  // Category options
  document.getElementById('sg-category').innerHTML=EXPENSE_CATS.map(c=>'<option value="'+c+'"'+(c.startsWith('✈️')||c.startsWith('👕')||c.startsWith('🎮')?' selected':'')+'>'+c+'</option>').join('');
  // Defaults
  document.getElementById('sg-desc').value='Goal: '+g.name;
  document.getElementById('sg-date').value=today();
  document.getElementById('sg-fee').value='';
  document.getElementById('sg-fee-desc').value='';
  document.getElementById('sg-fee-note').style.display='none';
  document.getElementById('sg-preview-wrap').innerHTML='';
  updateSpendGoalAccHint();
  openModal('modal-spend-goal');
}

function updateSpendGoalAccHint(){
  const accId=document.getElementById('sg-account').value;
  const acc=db.accounts.find(a=>a.id===accId);
  const g=db.goals.find(g=>g.id===spendingGoalId);
  const hint=document.getElementById('sg-acc-hint');
  const confirmBtn=document.getElementById('sg-confirm-btn');
  if(!acc||!g){if(hint)hint.textContent='';return;}
  const fee=parseFloat(document.getElementById('sg-fee').value)||0;
  const totalOut=g.saved+fee;
  const afterBalance=acc.balance-totalOut;
  const isInsufficient=afterBalance<0;
  hint.innerHTML='Balance: <strong>'+fmt(acc.balance)+'</strong> → after: <strong style="color:'+(isInsufficient?'var(--rose)':'var(--emerald)')+'">'+fmt(afterBalance)+'</strong>'
    +(isInsufficient?'<br><span style="color:var(--rose);font-size:10px;font-weight:700">⛔ Insufficient — short by '+fmt(Math.abs(afterBalance))+'. Choose another account or top up.</span>':'');
  if(confirmBtn){
    confirmBtn.disabled=isInsufficient;
    confirmBtn.style.opacity=isInsufficient?'.4':'';
  }
}

function updateSpendGoalPreview(){
  const g=db.goals.find(g=>g.id===spendingGoalId);if(!g)return;
  const fee=parseFloat(document.getElementById('sg-fee').value)||0;
  const feeDesc=document.getElementById('sg-fee-desc').value.trim()||'Additional Fees';
  const feeNote=document.getElementById('sg-fee-note');
  feeNote.style.display=fee>0?'block':'none';
  updateSpendGoalAccHint();
  const total=g.saved+fee;
  const wrap=document.getElementById('sg-preview-wrap');
  wrap.innerHTML=
    '<div class="sg-preview">'+
    '<div class="sg-preview-title">📋 Transaction Summary</div>'+
    '<div class="sg-preview-row"><span class="sg-lbl">Goal Expense</span><span class="sg-val">'+fmt(g.saved)+'</span></div>'+
    (fee>0?'<div class="sg-preview-row is-fee"><span class="sg-lbl">'+esc(feeDesc)+' (separate tx)</span><span class="sg-val">'+fmt(fee)+'</span></div>':'')+
    '<hr class="sg-preview-sep">'+
    '<div class="sg-preview-row is-total"><span class="sg-lbl">Total Expense</span><span class="sg-val">'+fmt(total)+'</span></div>'+
    (fee>0?'<div style="font-size:10px;color:var(--text3);margin-top:6px">⚡ 2 separate expense transactions will be created.</div>':'')+
    '</div>';
}

function executeSpendGoal(){
  const g=db.goals.find(g=>g.id===spendingGoalId);if(!g)return;
  const accId=document.getElementById('sg-account').value;
  const category=document.getElementById('sg-category').value;
  const desc=document.getElementById('sg-desc').value.trim()||'Goal: '+g.name;
  const dateVal=document.getElementById('sg-date').value||today();
  const fee=parseFloat(document.getElementById('sg-fee').value)||0;
  const feeDesc=document.getElementById('sg-fee-desc').value.trim()||'Additional Fees';

  if(!accId){showToast('Please select an account','error');return;}
  const acc=db.accounts.find(a=>a.id===accId);
  if(!acc){showToast('Account not found','error');return;}

  // Hard block — total outflow (goal amount + fee) must not exceed account balance
  const totalOut=g.saved+(fee||0);
  if(acc.balance<totalOut){
    const shortfall=totalOut-acc.balance;
    showToast(
      '❌ Insufficient balance! '+esc(acc.name)+' has '+fmt(acc.balance)
      +' but needs '+fmt(totalOut)
      +' (short by '+fmt(shortfall)+'). Top up or choose another account.',
      'error'
    );
    return;
  }
  _doExecuteSpend(g,acc,accId,category,desc,dateVal,fee,feeDesc);
}

function _doExecuteSpend(g,acc,accId,category,desc,dateVal,fee,feeDesc){
  // 1. Main expense transaction for the goal amount
  const tx1={id:uid(),type:'expense',amount:g.saved,category,accountId:accId,date:dateVal,
    desc,ref:'',goalId:g.id,createdAt:Date.now()};
  db.transactions.unshift(tx1);
  acc.balance-=g.saved;

  // 2. Separate fee expense if provided
  if(fee>0){
    const tx2={id:uid(),type:'expense',amount:fee,category,accountId:accId,date:dateVal,
      desc:feeDesc+' ('+g.name+')',ref:'',goalId:g.id,createdAt:Date.now()};
    db.transactions.unshift(tx2);
    acc.balance-=fee;
  }

  // 3. Mark goal as achieved
  g.status='achieved';
  g.achievedAt=Date.now();
  g.spentAccountId=accId;
  g.contributions=g.contributions||[];
  g.contributions.push({amount:g.saved,date:dateVal,type:'expense',
    note:'💳 Goal used — logged as expense'+(fee>0?` + ${fmt(fee)} fees`:'')});

  syncGoalReserves();
  saveDB();
  closeModal('modal-spend-goal');
  spendingGoalId=null;
  renderGoalsScreen();renderHome();
  if(typeof renderAccounts==='function')renderAccounts();
  showToast('💳 Goal "'+esc(g.name)+'" used! '+(fee>0?'2 expense transactions created.':'Expense logged.'),'success');
  setTimeout(()=>launchConfetti(),300);
}

function markGoalAchieved(id){
  const g=db.goals.find(g=>g.id===id);if(!g)return;
  g.status='achieved';
  syncGoalReserves();
  saveDB();
  showToast(`🏆 "${esc(g.name)}" marked as achieved!`,'success');
  renderGoalsScreen();
  if(typeof renderAccounts==='function')renderAccounts();
  setTimeout(launchConfetti,200);
}
function launchConfetti(){
  const canvas=document.getElementById('confetti-canvas');if(!canvas)return;
  canvas.style.display='block';
  canvas.width=window.innerWidth;canvas.height=window.innerHeight;
  const ctx=canvas.getContext('2d');
  const pieces=[];
  const colors=['#7c83fd','#56c8a0','#f4a95a','#f06292','#4fc3f7','#aed581'];
  for(let i=0;i<120;i++){pieces.push({x:Math.random()*canvas.width,y:-20,w:8+Math.random()*8,h:8+Math.random()*8,color:colors[Math.floor(Math.random()*colors.length)],vy:3+Math.random()*5,vx:(Math.random()-0.5)*6,rot:Math.random()*360,rotV:(Math.random()-0.5)*10});}
  let frame=0;
  function draw(){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    pieces.forEach(p=>{
      ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot*Math.PI/180);
      ctx.fillStyle=p.color;ctx.fillRect(-p.w/2,-p.h/2,p.w,p.h);ctx.restore();
      p.x+=p.vx;p.y+=p.vy;p.rot+=p.rotV;p.vy+=0.08;
    });
    frame++;
    if(frame<180)requestAnimationFrame(draw);
    else{ctx.clearRect(0,0,canvas.width,canvas.height);canvas.style.display='none';}
  }
  draw();
}

