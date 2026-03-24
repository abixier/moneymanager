// ===== RENDER TRANSACTIONS =====
let txSearchQuery = '';
let txDateFrom = '';
let txDateTo = '';

function renderTransactions(){
  // When date range is active, ignore the period filter entirely
  let txs;
  if(txDateFrom || txDateTo){
    txs = db.transactions.slice();
  } else {
    txs = filterByPeriod(db.transactions, currentTxPeriod);
  }
  
  // Apply search filter
  if(txSearchQuery) {
    const q = txSearchQuery.toLowerCase();
    txs = txs.filter(tx => {
      const acc = db.accounts.find(a=>a.id===tx.accountId);
      return (tx.category||'').toLowerCase().includes(q) ||
             (tx.desc||'').toLowerCase().includes(q) ||
             (tx.ref||'').toLowerCase().includes(q) ||
             (acc?acc.name:'').toLowerCase().includes(q) ||
             String(tx.amount).includes(q);
    });
  }
  
  // Apply date range filter
  if(txDateFrom) txs = txs.filter(tx => tx.date >= txDateFrom);
  if(txDateTo)   txs = txs.filter(tx => tx.date <= txDateTo);
  
  const area = document.getElementById('tx-list-area');
  if(!txs.length){
    area.innerHTML=`<div class="tx-empty-state"><div class="tx-empty-icon">🔍</div><div class="tx-empty-title">No results</div><div class="tx-empty-sub">Try adjusting your search or date range.</div></div>`;
    return;
  }
  
  const grouped={};
  txs.forEach(tx=>{
    if(!grouped[tx.date]) grouped[tx.date]=[];
    grouped[tx.date].push(tx);
  });
  
  area.innerHTML = Object.keys(grouped).sort((a,b)=>b.localeCompare(a)).map(d=>{
    const dt = grouped[d];
    const dayExp = dt.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);
    const dayInc = dt.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
    const dateLabel = new Date(d+'T00:00:00').toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'});
    const dayExpDisplay = priv.transactions?'••••':fmt(dayExp);
    const dayIncDisplay = priv.transactions?'••••':fmt(dayInc);
    
    const pills = [
      dayInc>0 ? `<span class="tx-day-pill inc">+${dayIncDisplay}</span>` : '',
      dayExp>0 ? `<span class="tx-day-pill exp">-${dayExpDisplay}</span>` : ''
    ].filter(Boolean).join('');
    
    const cards = dt.map(tx=>{
      const acc = db.accounts.find(a=>a.id===tx.accountId);
      const toAcc = tx.toAccountId ? db.accounts.find(a=>a.id===tx.toAccountId) : null;
      const sign = tx.type==='expense'?'-':tx.type==='income'?'+':'⇄';
      const amtDisplay = priv.transactions?'<span class="hidden-amount">••••</span>':`${sign}${fmt(tx.amount)}`;
      const heroIcon = getHeroIcon(tx.category, tx.type);
      const recurBadge = tx.recurringId?`<span class="tx-recur-icon-wrap"><svg class="tx-recur-icon" xmlns="http://www.w3.org/2000/svg" width="11" height="11" fill="none" viewBox="0 0 24 24" stroke-width="2.2" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"/></svg></span>`:'';
      const accLine = [acc?acc.name:'', toAcc?'→ '+toAcc.name:'', tx.desc||''].filter(Boolean).join(' · ');
      return `<div class="tx-card ${tx.type}" onclick="viewTx('${tx.id}')">
        <div class="tx-hero-icon ${tx.type}">${heroIcon}</div>
        <div class="tx-card-body">
          <div class="tx-card-title">${tx.category.replace(/^\S+\s/,'')}${tx.receipt?' 📎':''}</div>
          <div class="tx-card-sub">${accLine||'&nbsp;'}</div>
          ${tx.ref?`<div class="tx-card-ref">Ref: ${esc(tx.ref)}</div>`:''}
          ${recurBadge}
        </div>
        <div class="tx-card-right">
          <div class="tx-card-amount ${priv.transactions?'':tx.type}">${amtDisplay}</div>
          <div class="tx-card-date">${d}</div>
        </div>
      </div>`;
    }).join('');
    
    return `<div class="tx-day-header">
      <div class="tx-day-label">${dateLabel}</div>
      <div class="tx-day-summary">${pills}</div>
    </div>
    <div style="padding-bottom:4px">${cards}</div>`;
  }).join('');
}

function setTxSearch(val){
  txSearchQuery = val;
  // Show/hide clear button
  const clearBtn = document.getElementById('tx-filter-clear');
  if(clearBtn) clearBtn.classList.toggle('visible', !!(txSearchQuery||txDateFrom||txDateTo));
  renderTransactions();
}

function setTxDateRange(from, to){
  txDateFrom = from;
  txDateTo = to;
  const clearBtn = document.getElementById('tx-filter-clear');
  if(clearBtn) clearBtn.classList.toggle('visible', !!(txSearchQuery||txDateFrom||txDateTo));
  const periodTabs = document.getElementById('tx-period-tabs');
  if(periodTabs) periodTabs.style.opacity = (txDateFrom||txDateTo) ? '0.35' : '1';
  renderTransactions();
}

function clearTxFilters(){
  txSearchQuery = '';
  txDateFrom = '';
  txDateTo = '';
  const searchInput = document.getElementById('tx-search-input');
  if(searchInput) searchInput.value = '';
  const fromInput = document.getElementById('tx-date-from');
  if(fromInput) fromInput.value = '';
  const toInput = document.getElementById('tx-date-to');
  if(toInput) toInput.value = '';
  const clearBtn = document.getElementById('tx-filter-clear');
  if(clearBtn) clearBtn.classList.remove('visible');
  const periodTabs = document.getElementById('tx-period-tabs');
  if(periodTabs) periodTabs.style.opacity = '1';
  renderTransactions();
}