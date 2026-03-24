// ===== ACCOUNT FORM =====








function _setDefaultToggleUI(on){
  const toggle=document.getElementById('acc-default-toggle');
  const row=document.getElementById('acc-default-row');
  if(!toggle||!row)return;
  toggle.classList.toggle('on',!!on);
  row.classList.toggle('is-default',!!on);
}
function toggleDefaultAccount(){
  const toggle=document.getElementById('acc-default-toggle');
  if(!toggle)return;
  const nowOn=!toggle.classList.contains('on');
  _setDefaultToggleUI(nowOn);
  // If turning OFF while this is the only default, warn gently
  if(!nowOn){
    const hasOtherDefault=db.accounts.some(a=>a.id!==editingAccId&&a.isDefault);
    if(!hasOtherDefault && editingAccId){
      showToast('No default account set — first account in form will be selected','warn');
    }
  }
}
function openAddAccount(){
  editingAccId=null;selectedAccColor='#7c83fd';
  document.getElementById('modal-account-title').textContent='Add Account';
  const saveLabel=document.getElementById('acc-save-label');
  if(saveLabel) saveLabel.textContent='Save Account';
  else document.getElementById('acc-save-btn').textContent='Save Account';
  document.getElementById('acc-name').value='';
  document.getElementById('acc-type').value='bank';
  document.getElementById('acc-number').value='';
  document.getElementById('acc-holder').value='';
  document.getElementById('acc-balance').value='';
  document.getElementById('acc-savings').value='';
  document.getElementById('acc-delete-btn').style.display='none';
  // Sync type pills to Bank
  if(typeof _syncAccTypePills==='function') _syncAccTypePills('bank');

  // Default toggle: only pre-enable if there are no accounts yet
  _setDefaultToggleUI(db.accounts.length===0);
  toggleAccFields();buildColorGrid('#7c83fd');openModal('modal-account');
}
function openEditAccount(id){
  const acc=db.accounts.find(a=>a.id===id);if(!acc)return;
  editingAccId=id;selectedAccColor=acc.color||'#7c83fd';
  document.getElementById('modal-account-title').textContent='Edit Account';
  const saveLabel=document.getElementById('acc-save-label');
  if(saveLabel) saveLabel.textContent='Update Account';
  else document.getElementById('acc-save-btn').textContent='Update Account';
  document.getElementById('acc-name').value=acc.name;
  document.getElementById('acc-type').value=acc.type;
  document.getElementById('acc-number').value=acc.accountNumber||'';
  document.getElementById('acc-holder').value=acc.holderName||'';
  document.getElementById('acc-balance').value=acc.balance;
  document.getElementById('acc-savings').value=acc.savingsReserve||'';
  // Sync type pills to the account's type
  if(typeof _syncAccTypePills==='function') _syncAccTypePills(acc.type);
  // Show goal reserve info if goals are linked to this account
  const goalReserveInfo=document.getElementById('acc-goal-reserve-info');
  const goalReserveVal=document.getElementById('acc-goal-reserve-val');
  if(goalReserveInfo&&goalReserveVal){
    const goalProtect=getGoalProtectedAmount(acc.id);
    if(goalProtect>0){
      goalReserveVal.textContent=fmt(goalProtect);
      goalReserveInfo.style.display='block';
    } else {
      goalReserveInfo.style.display='none';
    }
  }
  document.getElementById('acc-delete-btn').style.display='';
  _setDefaultToggleUI(!!acc.isDefault);
  toggleAccFields();buildColorGrid(acc.color||'#7c83fd');openModal('modal-account');
}
function checkAccNegative(input, wrapperId){
  const v = parseFloat(input.value);
  if(!isNaN(v) && v < 0){
    input.value = '';
    const wrap = wrapperId ? document.getElementById(wrapperId) : input.closest('.form-group') || input.parentElement;
    if(typeof _shakeEl === 'function') _shakeEl(wrap);
    // Flash red border on the input itself
    input.style.borderColor = 'var(--rose)';
    input.style.outline = '2px solid rgba(225,29,72,.2)';
    setTimeout(() => { input.style.borderColor = ''; input.style.outline = ''; }, 700);
    showToast('Amount cannot be negative','error');
  }
}

function saveAccount(){
  const name=document.getElementById('acc-name').value.trim();
  const type=document.getElementById('acc-type').value;
  const balance=parseFloat(document.getElementById('acc-balance').value)||0;
  const accountNumber=document.getElementById('acc-number').value.trim();
  const holderName=document.getElementById('acc-holder').value.trim();
  const savingsReserve=parseFloat(document.getElementById('acc-savings').value)||0;
  if(!name){
    showToast('Please enter an account name','error');
    if(typeof _shakeEl==='function') _shakeEl(document.getElementById('acc-name').closest('.form-group'));
    return;
  }
  if(balance < 0){
    showToast('Opening balance cannot be negative','error');
    if(typeof _shakeEl==='function') _shakeEl(document.getElementById('acc-balance-hero'));
    return;
  }
  if(savingsReserve < 0){
    showToast('Savings reserve cannot be negative','error');
    if(typeof _shakeEl==='function') _shakeEl(document.getElementById('acc-savings-wrap'));
    return;
  }
  const isDefault = document.getElementById('acc-default-toggle').classList.contains('on');
  if(isDefault){
    // Unset default from all other accounts first
    db.accounts.forEach(a=>{ if(a.id!==editingAccId) a.isDefault=false; });
  }
  if(editingAccId){
    const acc=db.accounts.find(a=>a.id===editingAccId);
    if(acc){acc.name=name;acc.type=type;acc.balance=balance;acc.color=selectedAccColor;acc.accountNumber=accountNumber;acc.holderName=holderName;acc.savingsReserve=savingsReserve;acc.isDefault=isDefault;}
  }else{
    db.accounts.push({id:uid(),name,type,balance,color:selectedAccColor,openingBalance:balance,accountNumber,holderName,savingsReserve,isDefault});
  }
  saveDB();closeModal('modal-account');
  showToast(editingAccId?'Account updated!':'Account added!');
  editingAccId=null;renderAccountsScreen();renderHome();
}
function deleteAccount(){
  const id=editingAccId;
  if(!id)return;
  // ── Validate connected data ────────────────────────────────
  const connPayables=db.payables.filter(p=>p.linkedAccount===id&&p.status==='active');
  const connRecurring=db.recurring.filter(r=>r.accountId===id&&r.status==='active');
  const connGoals=db.goals.filter(g=>g.linkedAccountId===id&&g.status!=='achieved');
  const connPlanned=db.planned.filter(p=>p.accountId===id&&p.status==='pending');
  const issues=[];
  if(connPayables.length)issues.push(`• ${connPayables.length} active debt${connPayables.length>1?'s':''}: ${connPayables.map(p=>p.name).join(', ')}`);
  if(connRecurring.length)issues.push(`• ${connRecurring.length} recurring rule${connRecurring.length>1?'s':''}: ${connRecurring.map(r=>r.name).join(', ')}`);
  if(connGoals.length)issues.push(`• ${connGoals.length} savings goal${connGoals.length>1?'s':''}: ${connGoals.map(g=>g.name).join(', ')}`);
  if(connPlanned.length)issues.push(`• ${connPlanned.length} pending planned payment${connPlanned.length>1?'s':''}`);

  if(issues.length>0){
    const warnMsg='<div style="text-align:left;font-size:12px;line-height:1.8">'
      +'<div style="color:var(--rose);font-weight:700;margin-bottom:8px">⚠️ This account is linked to active records:</div>'
      +issues.map(i=>`<div style="color:var(--text2)">${i}</div>`).join('')
      +'<div style="margin-top:10px;color:var(--amber);font-size:11px">Deleting this account will break linked debts, reports, alerts and recurring rules. Please re-assign them first or mark them as completed.</div>'
      +'</div>';
    showConfirm('Cannot Delete Account',warnMsg,null,'OK',null,true);
    return;
  }
  const acc=db.accounts.find(a=>a.id===id);
  const accName=acc?acc.name:'this account';
  showConfirm('Delete Account?',`"${accName}" will be removed. All transactions linked to it will be preserved in history.`,()=>{
    db.accounts=db.accounts.filter(a=>a.id!==id);
    saveDB();closeModal('modal-account');showToast('Account deleted','error');
    editingAccId=null;renderAccountsScreen();renderHome();
  });
}