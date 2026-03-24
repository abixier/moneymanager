// ===== ADD TRANSACTION =====
// ── Category Picker ─────────────────────────────────────────
const CAT_QUICK_EXPENSE_DEFAULT=['🍽 Food & Dining','🚗 Transport','🛍 Shopping'];
const CAT_QUICK_INCOME_DEFAULT=['💼 Salary','💻 Freelance','🎁 Gift / Allowance'];

function buildCategoryPicker(type){
  const qRow=document.getElementById('cat-quick-row');
  const eGrid=document.getElementById('cat-expanded-grid');
  const eSel=document.getElementById('cat-selected-row');
  const eWrap=document.getElementById('cat-expanded-wrap');
  if(!qRow)return;
  // Refresh category arrays to include any custom categories
  if(typeof _refreshCatArrays==='function') _refreshCatArrays();
  // Reset ALL visibility state first
  qRow.style.display='';
  eSel.style.display='none';
  eWrap.style.display='none';
  if(type==='transfer'){
    qRow.innerHTML='';
    // Transfer has no category picker, just set hidden select
    const sel=document.getElementById('tx-category');if(sel)sel.value='🔄 Transfer';
    qRow.innerHTML='';
    return;
  }
  const allCats=type==='expense'?EXPENSE_CATS:INCOME_CATS;
  // Quick picks: first 3 defaults
  const quickCats=type==='expense'?CAT_QUICK_EXPENSE_DEFAULT:CAT_QUICK_INCOME_DEFAULT;
  // Build quick row (3 quick + More)
  qRow.innerHTML=quickCats.map(c=>`
    <div class="cat-card" onclick="selectCategory('${c.replace(/'/g,"&#39;")}',this)" data-cat="${c.replace(/"/g,'&quot;')}">
      <div class="cat-card-ico">${c.split(' ')[0]}</div>
      <div class="cat-card-lbl">${c.split(' ').slice(1).join(' ')}</div>
    </div>`).join('')+`
    <div class="cat-card more-card" id="cat-more-btn" onclick="openCatModal()">
      <div class="cat-card-ico">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>
      </div>
      <div class="cat-card-lbl">More</div>
    </div>`;
  // Build expanded grid (all categories)
  eGrid.innerHTML=allCats.map(c=>`
    <div class="cat-card" onclick="selectCategory('${c.replace(/'/g,"&#39;")}',this)" data-cat="${c.replace(/"/g,'&quot;')}">
      <div class="cat-card-ico">${c.split(' ')[0]}</div>
      <div class="cat-card-lbl">${c.split(' ').slice(1).join(' ')}</div>
    </div>`).join('');
  // Pre-select only when editing (value explicitly set), not on fresh open
  const curVal=document.getElementById('tx-category').value;
  if(curVal && editingTxId) _markCatSelected(curVal);
}

function openCatModal(){
  if(navigator.vibrate) navigator.vibrate(4);
  if(typeof _refreshCatArrays==='function') _refreshCatArrays();
  const allCats=currentTxType==='expense'?EXPENSE_CATS:INCOME_CATS;
  const grid=document.getElementById('cat-modal-grid');
  const title=document.getElementById('cat-modal-title');
  if(title) title.textContent=currentTxType==='income'?'All Income Categories':'All Expense Categories';
  if(grid){
    const curVal=document.getElementById('tx-category').value;
    grid.innerHTML=allCats.map(c=>`
      <div class="cat-card${c===curVal?' selected':''}" onclick="selectCategory('${c.replace(/'/g,"&#39;")}',this)" data-cat="${c.replace(/"/g,'&quot;')}">
        <div class="cat-card-ico">${c.split(' ')[0]}</div>
        <div class="cat-card-lbl">${c.split(' ').slice(1).join(' ')}</div>
      </div>`).join('');
  }
  openModal('modal-cat-picker');
}

function closeCatModal(){
  closeModal('modal-cat-picker');
}

// kept for backward compatibility — redirects to modal
function toggleCatExpanded(){ openCatModal(); }

function selectCategory(cat,el){
  if(navigator.vibrate) navigator.vibrate(6);
  // Close floating modal if it was open
  const catModal=document.getElementById('modal-cat-picker');
  if(catModal&&catModal.classList.contains('open')) closeModal('modal-cat-picker');
  // Set hidden select value
  const sel=document.getElementById('tx-category');
  if(sel){sel.value=cat;sel.dispatchEvent(new Event('change'));}
  // Collapse quick row and show selected pill
  document.getElementById('cat-quick-row').style.display='none';
  const wrap=document.getElementById('cat-expanded-wrap');
  if(wrap){wrap.style.maxHeight='0px';wrap.dataset.open='0';setTimeout(()=>{wrap.style.display='none';},320);}
  const row=document.getElementById('cat-selected-row');
  row.style.display='flex';
  document.getElementById('cat-selected-ico').textContent=cat.split(' ')[0];
  document.getElementById('cat-selected-name').textContent=cat.split(' ').slice(1).join(' ');
}

function _markCatSelected(cat){
  // If it's a quick cat, just highlight; otherwise open expanded
  const qRow=document.getElementById('cat-quick-row');
  if(!qRow)return;
  const quickCats=currentTxType==='expense'?CAT_QUICK_EXPENSE_DEFAULT:CAT_QUICK_INCOME_DEFAULT;
  if(quickCats.includes(cat)){
    qRow.querySelectorAll('.cat-card').forEach(c=>{
      c.classList.toggle('selected',c.dataset.cat===cat);
    });
  } else {
    selectCategory(cat,null);
  }
}

function resetCatPicker(){
  document.getElementById('cat-quick-row').style.display='';
  const wrap=document.getElementById('cat-expanded-wrap');
  wrap.style.maxHeight='0px';
  wrap.dataset.open='0';
  setTimeout(()=>{ wrap.style.display='none'; },320);
  document.getElementById('cat-selected-row').style.display='none';
  const btn=document.getElementById('cat-more-btn');
  if(btn)btn.classList.remove('open');
}

// ── Swipe-to-close for modal-tx ──────────────────────────────
// Threshold raised to 220px + requires drag handle origin
// to prevent accidental dismissal while scrolling the form
(function(){
  const DISMISS_THRESHOLD = 220;   // px — must drag this far down to dismiss
  const HANDLE_ZONE       = 56;    // px from top of modal — only this zone starts a drag
  const MIN_DOWNWARD_RATIO = 1.8;  // vertical movement must dominate horizontal (prevents scroll→dismiss)

  let startY=0, startX=0, dragging=false, refused=false;

  function onStart(e){
    const modal=document.querySelector('#modal-tx .modal');
    if(!modal)return;
    const touch=e.touches[0];
    const rect=modal.getBoundingClientRect();
    // Only begin drag if finger starts within the handle zone at the top
    if(touch.clientY - rect.top > HANDLE_ZONE){ dragging=false; refused=true; return; }
    startY=touch.clientY; startX=touch.clientX; dragging=true; refused=false;
  }

  function onMove(e){
    if(!dragging||refused)return;
    const touch=e.touches[0];
    const dy=touch.clientY-startY;
    const dx=Math.abs(touch.clientX-startX);
    // If moving more sideways than down — cancel drag
    if(dx > dy/MIN_DOWNWARD_RATIO){ dragging=false; return; }
    if(dy>0){
      const modal=document.querySelector('#modal-tx .modal');
      if(modal){
        modal.style.transition='none';
        // Apply resistance — drag feels harder as it goes further
        const resistance=Math.pow(dy,0.75);
        modal.style.transform='translateY('+resistance+'px)';
      }
    }
  }

  function onEnd(e){
    if(!dragging)return; dragging=false;
    const dy=e.changedTouches[0].clientY-startY;
    const modal=document.querySelector('#modal-tx .modal');
    if(modal){
      modal.style.transition='';
      if(dy>DISMISS_THRESHOLD){
        modal.style.transform='';
        closeModal('modal-tx');
      } else {
        // Snap back with a spring
        modal.style.transition='transform .3s cubic-bezier(.34,1.3,.64,1)';
        modal.style.transform='';
        setTimeout(()=>{ if(modal)modal.style.transition=''; },320);
      }
    }
  }

  document.addEventListener('DOMContentLoaded',()=>{
    const overlay=document.getElementById('modal-tx');
    if(overlay){
      const modal=overlay.querySelector('.modal');
      if(modal){
        modal.addEventListener('touchstart',onStart,{passive:true});
        modal.addEventListener('touchmove',onMove,{passive:true});
        modal.addEventListener('touchend',onEnd,{passive:true});
      }
    }
  });
})();

// close calc if somehow open
function openAddTransaction(){
  if(typeof closeCalcSheet==='function') closeCalcSheet();
  editingTxId=null;resetReceipt();
  document.getElementById('modal-tx-title').textContent='Add Transaction';
  document.getElementById('tx-amount').value='';
  document.getElementById('tx-ref').value='';
  document.getElementById('tx-desc').value='';
  document.getElementById('tx-date').value=today();
  document.getElementById('tx-date').max=today();
  document.getElementById('tx-delete-btn').style.display='none';
  document.getElementById('tx-save-btn').textContent='Save Transaction';
  const modal=document.getElementById('modal-tx');
  if(modal)modal.setAttribute('data-tx-type','expense');
  document.getElementById('balance-warning').style.display='none';
  resetCatPicker();
  setTxType('expense',document.querySelector('#modal-tx .tx-type-pill.expense')||document.querySelector('#modal-tx .type-tab.expense'));
  fillAccDropdowns();openModal('modal-tx');
  // Reset & focus smart AI input
  setTimeout(()=>{resetSmartInput();buildCategoryPicker('expense');const f=document.getElementById('smart-input-field');if(f)f.focus();},200);
}
function setTxType(type,btn){
  currentTxType=type;
  // Support both old type-tab and new tx-type-pill
  document.querySelectorAll('#modal-tx .type-tab, #modal-tx .tx-type-pill').forEach(t=>t.classList.remove('active'));
  if(btn) btn.classList.add('active');
  // Set data attribute on modal for CSS type-aware coloring
  const modal = document.getElementById('modal-tx');
  if(modal) modal.setAttribute('data-tx-type', type);
  // Update save button label
  const saveBtn = document.getElementById('tx-save-btn');
  if(saveBtn && !saveBtn.getAttribute('data-editing')) {
    const labels={expense:'Save Expense',income:'Save Income',transfer:'Save Transfer'};
    const icon=saveBtn.querySelector('svg');
    if(icon) saveBtn.innerHTML = icon.outerHTML + ' ' + (labels[type]||'Save Transaction');
  }
  if(typeof _refreshCatArrays==='function')_refreshCatArrays();
  const cats=type==='expense'?EXPENSE_CATS:type==='income'?INCOME_CATS:TRANSFER_CATS;
  document.getElementById('tx-category').innerHTML=cats.map(c=>`<option value="${c}">${c}</option>`).join('');
  const ag=document.getElementById('tx-account-group'),fg=document.getElementById('tx-from-group'),tg=document.getElementById('tx-to-group'),ffg=document.getElementById('tx-transfer-fee-group');
  const cg=document.getElementById('tx-category-group');
  if(type==='transfer'){ag.style.display='none';fg.style.display='';tg.style.display='';if(ffg)ffg.style.display='';if(cg)cg.style.display='none';}
  else{ag.style.display='';fg.style.display='none';tg.style.display='none';if(ffg){ffg.style.display='none';document.getElementById('tx-transfer-fee').value='';}if(cg)cg.style.display='';}
  document.getElementById('balance-warning').style.display='none';
  fillAccDropdowns();
  buildCategoryPicker(type);
}
function fillAccDropdowns(){
  const defaultAcc=db.accounts.find(a=>a.isDefault)||null;
  const defaultId=defaultAcc?defaultAcc.id:'';
  // Keep hidden selects in sync (used by saveTx, checkBalanceWarning, planned, etc.)
  const opts=db.accounts.map(a=>`<option value="${a.id}"${a.id===defaultId?' selected':''}>${ACC_ICONS[a.type]} ${esc(a.name)} (${fmt(a.balance)})${a.isDefault?' · Default':''}</option>`).join('')||'<option value="">No accounts yet</option>';
  ['tx-account','tx-from-account','tx-to','pl-account','pl-from-account','pl-to'].forEach(id=>{const el=document.getElementById(id);if(el)el.innerHTML=opts;});
  // Render swipe card UIs
  _renderAccCards('tx-acc-cards','tx-account',defaultId);
  _renderAccCards('tx-from-cards','tx-from-account',defaultId);
  _renderAccCards('tx-to-cards','tx-to',defaultId);
}

function _renderAccCards(containerId, selectId, defaultId){
  const wrap=document.getElementById(containerId);
  if(!wrap)return;
  if(!db.accounts.length){
    wrap.innerHTML=`<div class="tx-acc-empty" onclick="openAddAccount()">＋ Add Account</div>`;
    return;
  }
  // Default account always first
  const sorted=[...db.accounts].sort((a,b)=>a.id===defaultId?-1:b.id===defaultId?1:0);
  wrap.innerHTML=sorted.map(a=>{
    const grad=getCardGradient(a.color||'#7c83fd');
    const isDefault=a.id===defaultId;
    const accentColor=a.color||'#7c83fd';
    const logoHtml=`<span style="opacity:.75">${accIconSvg(a.type,'rgba(255,255,255,.8)',16)}</span>`;
    const typeLabel=a.type==='ewallet'?'E-Wallet':a.type==='bank'?'Bank':'Cash';
    const defaultBadge=isDefault?`<div class="tx-acc-default-badge">Default</div>`:'';
    return`<div class="tx-acc-mini-card${isDefault?' selected':''}"
      style="background:linear-gradient(${grad});--card-color:${accentColor}"
      onclick="selectAccountCard('${selectId}','${a.id}',this.closest('.tx-acc-scroller'))"
      data-acc-id="${a.id}" data-acc-color="${accentColor}">
      <div class="tx-acc-mini-card-check">
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.75 6 6 9-13.5"/></svg>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:4px">
        ${logoHtml}
        <span class="tx-acc-mini-type">${typeLabel}</span>
      </div>
      <div>
        <div class="tx-acc-mini-name">${esc(a.name)}</div>
        <div class="tx-acc-mini-bal">${fmt(a.balance)}</div>
        ${defaultBadge}
      </div>
      <div class="tx-acc-mini-bar"></div>
    </div>`;
  }).join('');
  // Sync selection from hidden select current value
  const sel=document.getElementById(selectId);
  if(sel&&sel.value) _markAccCard(wrap,sel.value);
}

function selectAccountCard(selectId, accId, scroller){
  if(navigator.vibrate) navigator.vibrate(6);
  // Update hidden select
  const sel=document.getElementById(selectId);
  if(sel){sel.value=accId;sel.dispatchEvent(new Event('change'));}
  // Update visual selection within the scroller
  if(scroller) _markAccCard(scroller,accId);
}

function _markAccCard(wrap, accId){
  if(!wrap)return;
  wrap.querySelectorAll('.tx-acc-mini-card').forEach(c=>{
    c.classList.toggle('selected',c.dataset.accId===accId);
  });
}
function saveTx(){
  const amount=parseFloat(document.getElementById('tx-amount').value);
  const category=document.getElementById('tx-category').value;
  const date=document.getElementById('tx-date').value;
  const ref=document.getElementById('tx-ref').value.trim();
  const desc=document.getElementById('tx-desc').value.trim();
  if(!amount||amount<=0){
    showToast('Please enter a valid amount','error');
    _shakeEl(document.getElementById('tx-amount-hero'));
    return;
  }
  if(!date){showToast('Please select a date','error');_shakeEl(document.querySelector('.tx-date-row'));return;}
  if(date > today()){showToast('⚠️ Future-dated transactions are not allowed. Please use the Planned tab to schedule future income or expenses.','error');_shakeEl(document.querySelector('.tx-date-row'));return;}
  if(!db.accounts.length){showToast('Please add an account first','error');return;}
  let accountId,toAccountId;
  if(currentTxType==='transfer'){
    accountId=document.getElementById('tx-from-account').value;
    toAccountId=document.getElementById('tx-to').value;
    if(accountId===toAccountId){showToast('Cannot transfer to same account','error');_shakeEl(document.getElementById('tx-from-cards'));_shakeEl(document.getElementById('tx-to-cards'));return;}
  }else{accountId=document.getElementById('tx-account').value;}
  // Balance validation
  if(currentTxType==='expense'||currentTxType==='transfer'){
    const acc=db.accounts.find(a=>a.id===accountId);
    if(acc){
      let avail=acc.balance;
      if(editingTxId){const old=db.transactions.find(t=>t.id===editingTxId);if(old&&(old.type==='expense'||(old.type==='transfer'&&old.accountId===accountId)))avail+=old.amount;}
      if(amount>avail){
        showToast(`❌ Insufficient balance! ${esc(acc.name)} only has ${fmt(avail)}`,'error');
        _shakeEl(document.getElementById('tx-amount-hero'));
        _shakeEl(document.getElementById('balance-warning'));
        _shakeEl(document.getElementById('tx-acc-cards')||document.getElementById('tx-from-cards'));
        return;
      }
      // Savings reserve guard
      const reserve=acc.savingsReserve||0;
      if(reserve>0&&(avail-amount)<reserve&&!editingTxId){
        // Stage the transaction data and show the confirmation modal
        pendingSavingsTx={amount,category:document.getElementById('tx-category').value,date:document.getElementById('tx-date').value,ref:document.getElementById('tx-ref').value.trim(),desc:document.getElementById('tx-desc').value.trim(),accountId,toAccountId,type:currentTxType};
        const shortfall=reserve-(avail-amount);
        document.getElementById('savings-guard-msg').innerHTML=`<div style="background:rgba(244,169,90,0.12);border:1px solid var(--planned);border-radius:12px;padding:14px;margin-bottom:12px">
          <div style="font-size:24px;margin-bottom:6px">⚠️</div>
          <div style="font-size:13px;font-weight:700;color:var(--planned);margin-bottom:4px">This touches your savings reserve!</div>
          <div style="font-size:12px;color:var(--text2)"><b>${esc(acc.name)}</b> has a savings reserve of <b>${fmt(reserve)}</b>.</div>
          <div style="font-size:12px;color:var(--text2);margin-top:4px">After this <b>${fmt(amount)}</b> transaction, your balance will be <b style="color:var(--danger)">${fmt(avail-amount)}</b> — <b>${fmt(shortfall)}</b> below your reserve.</div>
        </div>
        <div style="font-size:12px;color:var(--text3)">Do you want to proceed and dip into your savings reserve?</div>`;
        openModal('modal-savings-guard');
        return;
      }
      // Goal protection guard
      if(reserve<=0||((avail-amount)>=reserve)){
        const goalProtection=getGoalProtectedAmount(accountId);
        if(goalProtection>0&&(avail-amount)<goalProtection&&!editingTxId){
          const linkedGoals=db.goals.filter(g=>g.linkedAccountId===accountId&&g.status!=='achieved');
          const goalNames=linkedGoals.map(g=>g.name).join(', ');
          showToast(`🎯 Blocked! ${fmt(goalProtection)} is protected for goals: ${goalNames}`,'error');
          _shakeEl(document.getElementById('tx-amount-hero'));
          _shakeEl(document.getElementById('tx-acc-cards'));
          return;
        }
      }
    }
  }
  if(editingTxId){
    const old=db.transactions.find(t=>t.id===editingTxId);
    if(old){addLog('edited',`Edited ${old.type}: ${old.category} ${fmt(old.amount)} → ${fmt(amount)}`,editingTxId);reverseTransaction(old);}
    db.transactions=db.transactions.filter(t=>t.id!==editingTxId);
  }
  const tx={id:editingTxId||uid(),type:currentTxType,amount,category,accountId,toAccountId,date,ref,desc,receipt:receiptData,createdAt:Date.now()};
  db.transactions.unshift(tx);applyTransaction(tx);
  if(!editingTxId)addLog('created',`New ${tx.type}: ${esc(tx.category)} ${fmt(amount)} on ${date}`,tx.id);
  // Handle transfer fee — create a separate expense from source account
  if(currentTxType==='transfer'){
    const feeVal=parseFloat(document.getElementById('tx-transfer-fee')?.value||'0');
    if(feeVal>0){
      const feeTx={id:uid(),type:'expense',amount:feeVal,category:'Bank Charges',accountId,date,ref:'Transfer Fee'+(ref?` — ${ref}`:''),desc:`Transfer fee for ${fmt(amount)} transfer`+(desc?`: ${desc}`:''),receipt:null,createdAt:Date.now()+1};
      db.transactions.unshift(feeTx);applyTransaction(feeTx);
      addLog('created',`Transfer fee expense: ${fmt(feeVal)} from ${accountId}`,feeTx.id);
      document.getElementById('tx-transfer-fee').value='';
    }
  }
  saveDB();closeModal('modal-tx');
  showToast(editingTxId?'Transaction updated! ✅':'Transaction saved! ✅');
  editingTxId=null;renderHome();renderTransactions();
  // Budget check after saving expense
  if(currentTxType==='expense'||tx.type==='expense')setTimeout(()=>checkBudgetAfterTx(tx),400);
}
function getGoalProtectedAmount(accountId){
  // Sum total saved for all active goals whose money lives in this account
  return db.goals
    .filter(g=>g.status!=='achieved'&&(g.linkedAccountId===accountId))
    .reduce((s,g)=>s+(g.saved||0),0);
}
function syncGoalReserves(){
  // Stamp computed goal protection back into acc.savingsReserve
  // so guards, alerts, and the Edit Account modal all stay in sync
  db.accounts.forEach(acc=>{
    const goalProtect=getGoalProtectedAmount(acc.id);
    // Take MAX so a manually-set reserve higher than goal protection is preserved
    acc.savingsReserve=Math.max(acc.savingsReserve||0, goalProtect);
  });
}

function applyTransaction(tx){
  const acc=db.accounts.find(a=>a.id===tx.accountId);
  if(tx.type==='expense'&&acc)acc.balance-=tx.amount;
  else if(tx.type==='income'&&acc)acc.balance+=tx.amount;
  else if(tx.type==='transfer'){if(acc)acc.balance-=tx.amount;const ta=db.accounts.find(a=>a.id===tx.toAccountId);if(ta)ta.balance+=tx.amount;}
}
function reverseTransaction(tx){
  const acc=db.accounts.find(a=>a.id===tx.accountId);
  if(tx.type==='expense'&&acc)acc.balance+=tx.amount;
  else if(tx.type==='income'&&acc)acc.balance-=tx.amount;
  else if(tx.type==='transfer'){if(acc)acc.balance+=tx.amount;const ta=db.accounts.find(a=>a.id===tx.toAccountId);if(ta)ta.balance-=tx.amount;}
}
function openEditTx(id){
  const tx=db.transactions.find(t=>t.id===id);if(!tx)return;
  resetSmartInput();
  editingTxId=id;receiptData=tx.receipt||null;
  document.getElementById('modal-tx-title').textContent='Edit Transaction';
  document.getElementById('tx-delete-btn').style.display='';
  const _eSaveBtn=document.getElementById('tx-save-btn');
  if(_eSaveBtn){_eSaveBtn.setAttribute('data-editing','1');const _eIco=_eSaveBtn.querySelector('svg');_eSaveBtn.innerHTML=(_eIco?_eIco.outerHTML:'')+' Update Transaction';}
  const typeBtn=document.querySelector(`#modal-tx .tx-type-pill.${tx.type}`)||document.querySelector(`#modal-tx .type-tab.${tx.type}`);
  setTxType(tx.type,typeBtn);
  document.getElementById('tx-amount').value=tx.amount;
  document.getElementById('tx-date').value=tx.date;
  document.getElementById('tx-date').max=today();
  document.getElementById('tx-ref').value=tx.ref||'';
  document.getElementById('tx-desc').value=tx.desc||'';
  const cats=tx.type==='expense'?EXPENSE_CATS:tx.type==='income'?INCOME_CATS:TRANSFER_CATS;
  document.getElementById('tx-category').innerHTML=cats.map(c=>`<option value="${c}"${c===tx.category?' selected':''}>${c}</option>`).join('');
  if(tx.type==='transfer'){document.getElementById('tx-from-account').value=tx.accountId;document.getElementById('tx-to').value=tx.toAccountId;}
  else document.getElementById('tx-account').value=tx.accountId;
  // Sync account card visuals
  setTimeout(()=>{
    if(tx.type==='transfer'){
      _markAccCard(document.getElementById('tx-from-cards'),tx.accountId);
      _markAccCard(document.getElementById('tx-to-cards'),tx.toAccountId);
    } else {
      _markAccCard(document.getElementById('tx-acc-cards'),tx.accountId);
    }
  },60);
  // Rebuild category picker and pre-select
  setTimeout(()=>{buildCategoryPicker(tx.type);if(tx.category)selectCategory(tx.category,null);},50);
  // Receipt
  resetReceipt();
  if(tx.receipt){
    receiptData=tx.receipt;
    document.getElementById('receipt-zone')?.style && (document.getElementById('receipt-zone').style.display='');
    document.getElementById('receipt-zone')?.classList.add('has-file');
    const _rrb2=document.getElementById('rz-remove-btn'); if(_rrb2) _rrb2.style.display='block';
    if(tx.receipt.startsWith('data:image/')){const p=document.getElementById('rz-preview'); if(p){p.src=tx.receipt;p.style.display='block';}}
    const _rfn2=document.getElementById('rz-fname'); if(_rfn2) _rfn2.textContent='📎 Attachment saved';
  }
  checkBalanceWarning();
  closeModal('modal-view-tx');openModal('modal-tx');
}
function deleteTx(){
  showConfirm('Delete Transaction?','This cannot be undone.',()=>{
    const tx=db.transactions.find(t=>t.id===editingTxId);
    if(tx){reverseTransaction(tx);addLog('deleted',`Deleted ${tx.type}: ${esc(tx.category)} ${fmt(tx.amount)}`,editingTxId);}
    db.transactions=db.transactions.filter(t=>t.id!==editingTxId);
    saveDB();closeModal('modal-tx');showToast('Transaction deleted','error');
    editingTxId=null;renderHome();renderTransactions();
  });
}
function viewTx(id){
  const tx=db.transactions.find(t=>t.id===id);if(!tx)return;
  const acc=db.accounts.find(a=>a.id===tx.accountId);
  const toAcc=tx.toAccountId?db.accounts.find(a=>a.id===tx.toAccountId):null;
  const tc=tx.type==='expense'?'var(--expense)':tx.type==='income'?'var(--income)':'var(--transfer)';
  const sign=tx.type==='expense'?'-':tx.type==='income'?'+':'⇄';
  const amtDisplay=priv.transactions?`<span class="hidden-amount" style="font-size:26px;font-weight:700">••••</span>`:`<span style="font-family:var(--mono);font-size:26px;font-weight:700;color:${tc}">${sign} ${fmt(tx.amount)}</span>`;
  let receiptHtml='';
  if(tx.receipt){
    if(tx.receipt.startsWith('data:image/'))receiptHtml=`<div class="card-sm"><div style="font-size:10px;color:var(--text3);margin-bottom:6px">RECEIPT</div><img src="${tx.receipt}" style="width:100%;border-radius:8px;max-height:220px;object-fit:cover"></div>`;
    else receiptHtml=`<div class="card-sm"><div style="font-size:10px;color:var(--text3);margin-bottom:4px">ATTACHMENT</div><div style="font-size:13px;color:var(--accent)">📎 File attached</div></div>`;
  }

  // Payable multi-month badge
  let payableHtml='';
  if(tx.payableId){
    const py=db.payables.find(p=>p.id===tx.payableId);
    if(py){
      // Find the payment record for this transaction
      const payRec=(py.payments||[]).find(p=>p.id&&tx.desc&&tx.desc.includes(py.name)&&p.date===tx.date)||
                   (py.payments||[]).slice().reverse().find(p=>p.date===tx.date);
      const months=payRec?payRec.months||1:
        (tx.desc&&tx.desc.match(/\((\d+) months?\)/)?parseInt(tx.desc.match(/\((\d+) months?\)/)[1]):1);
      const ordinal=n=>n===1?'st':n===2?'nd':n===3?'rd':'th';
      const remainAfter=fmt(py.remaining||0);
      payableHtml=`<div class="card-sm" style="background:var(--violet-bg);border-color:rgba(20,184,166,.25)">
        <div style="font-size:10px;color:var(--text3);margin-bottom:6px;font-weight:700;text-transform:uppercase;letter-spacing:.5px">💳 Debt Payment</div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">
          <div style="font-size:13px;font-weight:700">${esc(py.name)}</div>
          ${months>1?`<span style="font-size:10px;font-weight:700;background:var(--amber-bg);color:var(--amber);border-radius:6px;padding:2px 8px">${months} Months Advance</span>`:'<span style="font-size:10px;font-weight:700;background:var(--emerald-bg);color:var(--emerald);border-radius:6px;padding:2px 8px">1 Month</span>'}
        </div>
        ${months>1?`<div style="font-size:11px;color:var(--text2);margin-bottom:2px">⏩ Advance payment covering <strong>${months} billing cycle${months>1?'s':''}</strong></div>`:''}
        <div style="font-size:11px;color:var(--text3)">Remaining balance after payment: <strong style="color:${py.remaining>0?'var(--expense)':'var(--emerald)'}">${remainAfter}</strong></div>
        ${py.remaining<=0?`<div style="font-size:11px;font-weight:700;color:var(--emerald);margin-top:4px">🎉 Fully Paid Off!</div>`:''}
      </div>`;
    }
  }

  document.getElementById('view-tx-content').innerHTML=`
    <div style="text-align:center;margin-bottom:16px">
      <div style="font-size:36px;margin-bottom:8px">${tx.category.split(' ')[0]}</div>
      <div>${amtDisplay}</div>
      <div style="margin-top:6px"><span class="pill ${tx.type}">${tx.type.toUpperCase()}</span></div>
    </div>
    <div style="display:grid;gap:8px">
      <div class="card-sm"><div style="font-size:10px;color:var(--text3);margin-bottom:2px">CATEGORY</div><div>${esc(tx.category)}</div></div>
      <div class="card-sm"><div style="font-size:10px;color:var(--text3);margin-bottom:2px">ACCOUNT</div><div>${acc?acc.name:'Unknown'}${toAcc?' → '+toAcc.name:''}</div></div>
      <div class="card-sm"><div style="font-size:10px;color:var(--text3);margin-bottom:2px">DATE</div><div>${fmtDate(tx.date)}</div></div>
      ${tx.ref?`<div class="card-sm"><div style="font-size:10px;color:var(--text3);margin-bottom:2px">REFERENCE</div><div>${esc(tx.ref)}</div></div>`:''}
      ${tx.desc?`<div class="card-sm"><div style="font-size:10px;color:var(--text3);margin-bottom:2px">DESCRIPTION</div><div>${esc(tx.desc)}</div></div>`:''}
      ${payableHtml}
      ${receiptHtml}
    </div>
  `;
  document.getElementById('view-tx-edit-btn').onclick=()=>openEditTx(id);
  openModal('modal-view-tx');
}