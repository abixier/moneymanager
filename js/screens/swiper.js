// ===== VIRTUAL CARD SWIPER =====

// Local fallback — in case helpers.js hasn't loaded yet
if(typeof maskNumber === 'undefined'){
  window.maskNumber = function(num){
    if(!num) return '•••• ••••';
    const s = num.replace(/\s/g,'');
    if(s.length <= 4) return s;
    return '•••• ' + s.slice(-4);
  };
}

function renderAccountsScreen(){
  if(currentAccountsTab==='qr'){renderQRScreen();return;}
  const screen=document.getElementById('accounts-list-screen');
  if(!db.accounts.length){screen.innerHTML=`<div class="empty"><div class="empty-icon">🏦</div><p>No accounts yet.<br>Tap + to add your bank,<br>e-wallet, or cash.</p></div>`;return;}

  // Virtual cards (only bank and ewallet get cards)
  const cardAccs=db.accounts.filter(a=>a.type==='bank'||a.type==='ewallet');
  const cashAccs=db.accounts.filter(a=>a.type==='cash');
  let swiperHtml='';
  if(cardAccs.length>0){
    const cards=cardAccs.map((a,i)=>{
      const grad=getCardGradient(a.color||'#7c83fd');
      const numDisplay=a.accountNumber?maskNumber(a.accountNumber):'•••• ••••';
      const holderDisplay=a.holderName||a.name;
      const balDisplay=priv.cards?`<span class="hidden-amount" style="font-size:24px;font-weight:700">••••</span>`:`<div class="vcard-balance" style="color:${a.balance<0?'#ff6b6b':'#fff'}">${fmt(a.balance)}</div>`;
      return `<div class="vcard">
        <div class="vcard-inner" style="background:linear-gradient(${grad});color:#fff;border:1px solid ${a.color||'#7c83fd'}44;box-shadow:0 8px 32px ${a.color||'#7c83fd'}22">
          <div class="vcard-top">
            <div>
              <div style="display:flex;align-items:center;gap:5px">
                <div class="vcard-type-badge">${a.type==='bank'?'🏦 Bank':'📱 E-Wallet'}</div>
                ${a.isDefault?'<span style="display:inline-flex;align-items:center;gap:3px;font-size:9px;font-weight:800;padding:2px 7px;border-radius:99px;background:rgba(255,193,7,.2);color:#f5c842;border:1px solid rgba(255,193,7,.35);letter-spacing:.3px;text-transform:uppercase"><svg width="8" height="8" viewBox="0 0 24 24" fill="currentColor"><path fill-rule=\"evenodd\" d=\"M6.32 2.577a49.255 49.255 0 0 1 11.36 0c1.497.174 2.57 1.46 2.57 2.93V21a.75.75 0 0 1-1.085.67L12 18.089l-7.165 3.583A.75.75 0 0 1 3.75 21V5.507c0-1.47 1.073-2.756 2.57-2.93Z\" clip-rule=\"evenodd\"/></svg>Default</span>':''}
              </div>
              <div style="font-size:13px;font-weight:700;margin-top:4px">${esc(a.name)}</div>
            </div>
            <div class="vcard-icon" style="color:${a.color||'#7c83fd'}">${accIconSvg(a.type,'#fff')}</div>
          </div>
          <div class="vcard-middle">
            <div class="vcard-balance-label">Available Balance</div>
            ${balDisplay}
          </div>
          <div class="vcard-bottom">
            <div>
              <div style="font-size:9px;opacity:0.6;text-transform:uppercase;letter-spacing:1px;margin-bottom:2px">Account Holder</div>
              <div class="vcard-name">${holderDisplay.substring(0,22)}</div>
            </div>
            <div style="text-align:right">
              <div style="font-size:9px;opacity:0.6;text-transform:uppercase;letter-spacing:1px;margin-bottom:2px">${a.type==='bank'?'Account No.':'Mobile/ID'}</div>
              <div class="vcard-number">${numDisplay}</div>
            </div>
          </div>
          <div style="position:absolute;top:0;right:0;bottom:0;left:0;cursor:pointer;z-index:4" onclick="openAccountDetail('${a.id}')"></div>
        </div>
      </div>`;
    }).join('');
    swiperHtml=`<div class="card-swiper-wrap" id="card-swiper-wrap">
      <div class="card-swiper" id="card-swiper">${cards}</div>
    </div>
    <div class="swiper-dots" id="swiper-dots">${cardAccs.map((_,i)=>`<div class="swiper-dot${i===0?' active':''}"></div>`).join('')}</div>
    ${cardAccs.length>1?'<div class="swiper-hint">← Swipe to switch cards →</div>':''}`;
  }

  // Total balance
  const total=db.accounts.reduce((s,a)=>s+a.balance,0);
  const totalDisplay=priv.accounts?'<span class="hidden-amount" style="font-size:26px;font-weight:700">••••</span>':`<div style="font-family:var(--mono);font-size:26px;font-weight:700;color:${total>=0?'var(--accent2)':'var(--danger)'}">${fmt(total)}</div>`;

  // All accounts list
  let listHtml=`<div style="margin-top:8px">`;
  ['bank','ewallet','cash'].forEach(type=>{
    const accs=db.accounts.filter(a=>a.type===type);
    if(!accs.length)return;
    const typeTotal=accs.reduce((s,a)=>s+a.balance,0);
    const typeTotalDisplay=priv.accounts?'<span class="hidden-amount">••••</span>':fmt(typeTotal);
    const typeName=type==='bank'?'Bank Accounts':type==='ewallet'?'E-Wallets':'Cash on Hand';
    const typeColor=type==='bank'?'#3B82F6':type==='ewallet'?'#F59E0B':'#22C55E';
    const iconColor=typeColor;
    const rowBorderColor=typeColor;
    listHtml+=`<div class="section-title" style="display:flex;align-items:center;gap:8px"><span style="display:inline-flex;align-items:center;gap:6px;color:${typeColor}">${accIconSvg(type,iconColor)}<span>${typeName}</span></span> <span style="font-weight:400;font-size:12px;color:var(--text2)">${typeTotalDisplay}</span></div>`;
    accs.forEach(a=>{
      const numStr=a.accountNumber?`<div class="account-card-num">${maskNumber(a.accountNumber)}</div>`:'';
      const balDisplay=priv.accounts?'<span class="hidden-amount">••••</span>':fmt(a.balance);
      const balColor=(!priv.accounts&&a.balance<0)?'var(--danger)':'var(--text)';
      const defaultBadge=a.isDefault?`<span class="acc-default-badge"><svg width="8" height="8" viewBox="0 0 24 24" fill="currentColor" style="flex-shrink:0"><path fill-rule="evenodd" d="M6.32 2.577a49.255 49.255 0 0 1 11.36 0c1.497.174 2.57 1.46 2.57 2.93V21a.75.75 0 0 1-1.085.67L12 18.089l-7.165 3.583A.75.75 0 0 1 3.75 21V5.507c0-1.47 1.073-2.756 2.57-2.93Z" clip-rule="evenodd"/></svg> Default</span>`:'';
      listHtml+=`<div class="account-card" onclick="openAccountDetail('${a.id}')" style="border-left:3px solid ${rowBorderColor};padding-left:11px">
        <div class="account-card-icon" style="background:${iconColor}22;display:flex;align-items:center;justify-content:center;color:${iconColor}">${accIconSvg(a.type,iconColor)}</div>
        <div class="account-card-info">
          <div class="account-card-name" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">${esc(a.name)}${defaultBadge}</div>
          ${numStr}
          
        </div>
        <div class="account-card-bal" style="color:${balColor}">${balDisplay}</div>
      </div>`;
    });
  });
  listHtml+='</div>';

  screen.innerHTML=`
    <div class="card" style="margin-bottom:4px;text-align:center;padding:14px">
      <div style="font-size:11px;color:var(--text2);margin-bottom:4px;text-transform:uppercase;letter-spacing:.8px">Total Net Balance</div>
      <div id="acc-total-display" style="font-family:var(--font);font-size:28px;font-weight:800;letter-spacing:-1px;color:${total>=0?'var(--accent2)':'var(--danger)'}">₱0.00</div>
    </div>
    ${swiperHtml}
    ${listHtml}
  `;

  // Init swiper after render
  if(cardAccs.length>1) initSwiper(cardAccs.length);

  // Roll-up counter animation on total balance
  _animateCountUp(document.getElementById('acc-total-display'), total);

  // Roll-up on each account balance
  document.querySelectorAll('#accounts-list-screen .account-card-bal').forEach((el,i)=>{
    const raw = el.textContent.replace(/[₱,]/g,'').trim();
    const val = parseFloat(raw)||0;
    if(val) {
      el.textContent='₱0';
      setTimeout(()=>_animateCountUp(el, val), 60 + i*40);
    }
  });
}

// ── Account search with clear button ────────────────────────
function _acctxSearchInput(input){
  const clearBtn = document.getElementById('acctx-search-clear');
  if(clearBtn) clearBtn.style.display = input.value ? 'flex' : 'none';
  renderAccTxList();
}
function _acctxClearSearch(){
  const input = document.getElementById('acctx-search');
  const clearBtn = document.getElementById('acctx-search-clear');
  if(input){ input.value = ''; input.focus(); }
  if(clearBtn) clearBtn.style.display = 'none';
  window._acctxPage = 0;
  renderAccTxList();
}


function _animateCountUp(el, target) {
  if(!el) return;
  const isNeg = target < 0;
  const abs = Math.abs(target);
  const dur = Math.min(1800, 900 + abs / 300); // slower: 900ms min, up to 1800ms
  const start = performance.now();
  const sign = isNeg ? '-' : '';
  function step(now) {
    const p = Math.min((now - start) / dur, 1);
    // Ease out quart — feels like it settles gently
    const ease = 1 - Math.pow(1 - p, 4);
    const cur = abs * ease;
    el.textContent = sign + '₱' + cur.toLocaleString('en-PH', {minimumFractionDigits:2, maximumFractionDigits:2});
    if(p < 1) requestAnimationFrame(step);
    else el.textContent = sign + '₱' + abs.toLocaleString('en-PH', {minimumFractionDigits:2, maximumFractionDigits:2});
  }
  requestAnimationFrame(step);
}

function openAccountDetail(id){
  // Open the new full-screen account transactions view
  openAccountTxScreen(id);
}

// ── Account Transactions Screen ─────────────────────────────────
let _acctxId = null;
let _acctxPeriod = 'today';

function openAccountTxScreen(id){
  const acc = db.accounts.find(a => a.id === id);
  if(!acc) return;
  _acctxId = id;
  _acctxPeriod = '30days';
  window._acctxPage = 0;
  window._acctxBalanceAnimated = null; // allow balance roll-up on fresh open

  const accColor = acc.color || '#3B82F6';
  const balColor = acc.balance < 0 ? 'var(--rose)' : accColor;

  // Colour tint on unified header
  const hdr = document.getElementById('acctx-header');
  if(hdr) hdr.style.setProperty('--acctx-color', accColor);

  // Title + type badge
  const titleEl = document.getElementById('acctx-title');
  if(titleEl) titleEl.textContent = acc.name;
  const badgeEl = document.getElementById('acctx-type-badge');
  const typeMap  = { bank:'Bank Account', ewallet:'E-Wallet', cash:'Cash' };
  if(badgeEl) badgeEl.textContent = typeMap[acc.type] || acc.type;

  // Edit button — coloured with account colour
  const editBtn = document.getElementById('acctx-edit-btn');
  if(editBtn){
    editBtn.style.background  = accColor;
    editBtn.style.boxShadow   = '0 2px 8px ' + accColor + '55';
    editBtn.style.borderColor = 'transparent';
    editBtn.style.color       = '#fff';
  }

  // Add button — subtle tint
  // Balance row icon (compact 32px)
  const iconEl = document.getElementById('acctx-hero-icon');
  if(iconEl){
    iconEl.style.background = accColor + '22';
    iconEl.style.border     = '1px solid ' + accColor + '44';
    iconEl.innerHTML        = accIconSvg(acc.type, accColor, 16);
  }

  // Balance amount
  const balEl = document.getElementById('acctx-hero-balance');
  if(balEl){ balEl.textContent = fmt(acc.balance); balEl.style.color = balColor; }

  // Reset search + clear button
  const searchEl = document.getElementById('acctx-search');
  if(searchEl) searchEl.value = '';
  const clearBtn = document.getElementById('acctx-search-clear');
  if(clearBtn) clearBtn.style.display = 'none';

  // Period tabs — reset to Month
  document.querySelectorAll('#acctx-period-tabs .period-tab').forEach(b => b.classList.remove('active'));
  const tab30 = document.querySelector('#acctx-period-tabs .period-tab[onclick*="30days"]');
  if(tab30) tab30.classList.add('active');
  const cr = document.getElementById('acctx-custom-range');
  if(cr) cr.style.display = 'none';

  renderAccTxSummary(id);
  renderAccTxList();
  showScreen('account-txs');
}

function openAddTransactionForAccount(){
  if(!_acctxId) return;
  if(typeof openAddTransaction === 'function') openAddTransaction();
  setTimeout(() => {
    const sel = document.getElementById('tx-account');
    if(sel){ sel.value = _acctxId; if(typeof checkBalanceWarning === 'function') checkBalanceWarning(); }
  }, 80);
}

function closeAccountTxScreen(){
  history.back ? history.go(-1) : showScreen('accounts');
  showScreen('accounts');
}

function editAccountFromTxScreen(){
  if(!_acctxId) return;
  showScreen('accounts');
  setTimeout(() => openEditAccount(_acctxId), 120);
}

function getAccTxDateRange(){
  const now = new Date();
  const td = localDate(now);
  if(_acctxPeriod === 'today') return { start: td, end: td };
  if(_acctxPeriod === '7days'){
    const s = new Date(now); s.setDate(now.getDate()-6);
    return { start: localDate(s), end: td };
  }
  if(_acctxPeriod === '30days'){
    const s = new Date(now); s.setDate(now.getDate()-29);
    return { start: localDate(s), end: td };
  }
  if(_acctxPeriod === 'year'){
    return { start: now.getFullYear()+'-01-01', end: now.getFullYear()+'-12-31' };
  }
  if(_acctxPeriod === 'custom'){
    const from = document.getElementById('acctx-from')?.value || td;
    const to   = document.getElementById('acctx-to')?.value || td;
    return { start: from || td, end: to || td };
  }
  return { start: td, end: td };
}

function setAccTxPeriod(period, btn){
  _acctxPeriod = period;
  document.querySelectorAll('#acctx-period-tabs .period-tab').forEach(b => b.classList.remove('active'));
  if(btn) btn.classList.add('active');
  const cr = document.getElementById('acctx-custom-range');
  if(period === 'custom'){
    cr.style.display = 'flex';
    const td = localDate(new Date());
    if(!document.getElementById('acctx-from').value) document.getElementById('acctx-from').value = td;
    if(!document.getElementById('acctx-to').value)   document.getElementById('acctx-to').value   = td;
  } else {
    cr.style.display = 'none';
  }
  window._acctxPage = 0;
  renderAccTxList();
}

function renderAccTxSummary(id, skipAnim){
  const { start, end } = getAccTxDateRange();
  const periodTxs = db.transactions.filter(t =>
    (t.accountId === id || t.toAccountId === id) && t.date >= start && t.date <= end
  );
  const pInc = periodTxs.filter(t=>t.accountId===id&&t.type==='income').reduce((s,t)=>s+t.amount,0);
  const pExp = periodTxs.filter(t=>t.accountId===id&&t.type==='expense').reduce((s,t)=>s+t.amount,0);
  const net  = pInc - pExp;
  const netSign = net >= 0 ? '+' : '';
  const netColor = net >= 0 ? 'var(--emerald)' : 'var(--rose)';

  const scopeMap = { today:'today', '7days':'7 days', '30days':'30 days', year:'this year', custom:'period' };
  const scope = scopeMap[_acctxPeriod] || 'period';

  const strip = document.getElementById('acctx-summary');
  if(!strip) return;

  // Render with ₱0 placeholders — roll-up fills them in
  strip.innerHTML =
    '<div class="acctx-bal-stat">'+
      '<div class="acctx-bal-stat-val" id="acctx-stat-inc" style="color:var(--emerald)">₱0</div>'+
      '<div class="acctx-bal-stat-lbl">Income</div>'+
    '</div>'+
    '<div class="acctx-bal-stat">'+
      '<div class="acctx-bal-stat-val" id="acctx-stat-net" style="color:'+netColor+'">₱0</div>'+
      '<div class="acctx-bal-stat-lbl">Net · '+scope+'</div>'+
    '</div>'+
    '<div class="acctx-bal-stat">'+
      '<div class="acctx-bal-stat-val" id="acctx-stat-exp" style="color:var(--rose)">₱0</div>'+
      '<div class="acctx-bal-stat-lbl">Expenses</div>'+
    '</div>';

  // Roll-up stats — skip when user is searching, show instantly instead
  if(!skipAnim){
    setTimeout(()=>{
      const incEl = document.getElementById('acctx-stat-inc');
      const netEl = document.getElementById('acctx-stat-net');
      const expEl = document.getElementById('acctx-stat-exp');
      _animateStatUp(incEl, pInc, '+');
      setTimeout(()=>_animateStatUp(netEl, Math.abs(net), netSign), 80);
      setTimeout(()=>_animateStatUp(expEl, pExp, pExp>0?'-':''), 160);
    }, 60);
  } else {
    const fmt2 = v => '₱'+v.toLocaleString('en-PH',{minimumFractionDigits:2,maximumFractionDigits:2});
    const incEl = document.getElementById('acctx-stat-inc');
    const netEl = document.getElementById('acctx-stat-net');
    const expEl = document.getElementById('acctx-stat-exp');
    if(incEl) incEl.textContent = '+'+fmt2(pInc);
    if(netEl) netEl.textContent = netSign+fmt2(Math.abs(net));
    if(expEl) expEl.textContent = (pExp>0?'-':'')+fmt2(pExp);
  }
}

// Stat roll-up — faster than balance (these are secondary numbers)
function _animateStatUp(el, target, prefix){
  if(!el || !target) return;
  const dur = Math.min(900, 500 + target / 400);
  const start = performance.now();
  function step(now){
    const p = Math.min((now - start) / dur, 1);
    const ease = 1 - Math.pow(1 - p, 3);
    const cur = target * ease;
    el.textContent = prefix + '₱' + cur.toLocaleString('en-PH', {minimumFractionDigits:2, maximumFractionDigits:2});
    if(p < 1) requestAnimationFrame(step);
    else el.textContent = prefix + '₱' + target.toLocaleString('en-PH', {minimumFractionDigits:2, maximumFractionDigits:2});
  }
  requestAnimationFrame(step);
}

function renderAccTxList(){
  if(!_acctxId) return;

  const { start, end } = getAccTxDateRange();
  const query = (document.getElementById('acctx-search')?.value || '').toLowerCase().trim();

  renderAccTxSummary(_acctxId, !!query);

  let txs = db.transactions
    .filter(t => (t.accountId === _acctxId || t.toAccountId === _acctxId) && t.date >= start && t.date <= end)
    .sort((a,b) => b.date.localeCompare(a.date) || (b.createdAt||0) - (a.createdAt||0));

  if(query){
    txs = txs.filter(t => {
      const catName = (t.category||'').toLowerCase();
      const desc    = (t.desc||'').toLowerCase();
      const ref     = (t.ref||'').toLowerCase();
      const acc     = db.accounts.find(a=>a.id===t.accountId);
      const accName = (acc?.name||'').toLowerCase();
      return catName.includes(query) || desc.includes(query) || ref.includes(query) || accName.includes(query);
    });
  }

  const labels = { today:'Today', '7days':'Last 7 days', '30days':'Last 30 days', year:'This year', custom:'Custom range' };
  const pInc = txs.filter(t=>t.accountId===_acctxId&&t.type==='income').reduce((s,t)=>s+t.amount,0);
  const pExp = txs.filter(t=>t.accountId===_acctxId&&t.type==='expense').reduce((s,t)=>s+t.amount,0);
  const net  = pInc - pExp;
  const netSign  = net >= 0 ? '+' : '';
  const netClass = net >= 0 ? 'positive' : 'negative';
  const trendIcon = net >= 0
    ? '<path d="M2.25 18 9 11.25l4.306 4.306a11.95 11.95 0 0 1 5.814-5.518l2.74-1.22m0 0-5.94-2.281m5.94 2.28-2.28 5.941"/>'
    : '<path d="M2.25 6 9 12.75l4.286-4.286a11.948 11.948 0 0 1 4.306 6.43l.776 2.898m0 0 3.182-5.511m-3.182 5.511-5.511-3.182"/>';

  const metaEl = document.getElementById('acctx-period-summary');
  if(metaEl){
    // Just show count — period is already visible from the active tab
    metaEl.innerHTML = '<span>'+txs.length+' transaction'+(txs.length!==1?'s':'')+'</span>';
  }

  const listEl = document.getElementById('acctx-list');
  if(!txs.length){
    listEl.innerHTML =
      '<div style="text-align:center;padding:56px 20px;color:var(--text3)">'+
        '<div style="font-size:36px;margin-bottom:12px">📭</div>'+
        '<div style="font-size:14px;font-weight:700;color:var(--text2);margin-bottom:4px">'+(query?'No matching transactions':'No transactions')+'</div>'+
        '<div style="font-size:12px">'+(query?'Try a different search term':'Nothing recorded in this period.')+'</div>'+
      '</div>';
    return;
  }

  // Pagination
  const PAGE_SIZE = 20;
  if(typeof _acctxPage === 'undefined' || !window._acctxPage) window._acctxPage = 0;
  const totalPages = Math.ceil(txs.length / PAGE_SIZE);
  window._acctxPage = Math.min(window._acctxPage, totalPages - 1);
  const pageTxs = txs.slice(window._acctxPage * PAGE_SIZE, (window._acctxPage + 1) * PAGE_SIZE);

  let html = '';
  let lastDate = '';
  const todayStr = localDate(new Date());
  const isSingleDay = _acctxPeriod === 'today';
  // Count distinct dates on current page — only show group headers if more than 1
  const distinctDates = [...new Set(pageTxs.map(t=>t.date))];
  const showGroupHeaders = distinctDates.length > 1;

  pageTxs.forEach(tx => {
    if(tx.date !== lastDate){
      lastDate = tx.date;
      const dayTxs = txs.filter(t => t.date === tx.date);
      const dayInc = dayTxs.filter(t=>t.accountId===_acctxId&&t.type==='income').reduce((s,t)=>s+t.amount,0);
      const dayExp = dayTxs.filter(t=>t.accountId===_acctxId&&t.type==='expense').reduce((s,t)=>s+t.amount,0);
      const dayLabel = tx.date === todayStr ? 'Today'
        : new Date(tx.date+'T00:00:00').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});
      let dayAmts = '';
      if(dayInc > 0) dayAmts += '<span style="color:var(--emerald);font-family:var(--font);font-size:11px;font-weight:700">+'+fmt(dayInc)+'</span>';
      if(dayExp > 0) dayAmts += (dayInc>0?' ':'')+
        '<span style="color:var(--rose);font-family:var(--font);font-size:11px;font-weight:700">-'+fmt(dayExp)+'</span>';

      // Only show group header when multiple dates exist on this page
      if(showGroupHeaders){
        html += '<div class="tx-group-date" style="display:flex;justify-content:space-between;align-items:center">'+
          '<span>'+dayLabel+'</span>'+
          '<span style="display:flex;gap:6px;align-items:center">'+dayAmts+'</span>'+
        '</div>';
      }
    }

    const isFrom  = tx.accountId === _acctxId;
    let sign, amtClass;
    if(tx.type==='income')      { sign='+'; amtClass='income'; }
    else if(tx.type==='expense'){ sign='-'; amtClass='expense'; }
    else                        { sign='⇄'; amtClass='transfer'; }

    const otherAcc = tx.type==='transfer'
      ? (isFrom ? db.accounts.find(a=>a.id===tx.toAccountId) : db.accounts.find(a=>a.id===tx.accountId))
      : null;

    const amtDisplay = priv.transactions
      ? '<span class="hidden-amount">••••</span>'
      : sign+fmt(tx.amount);

    const recurIcon = tx.recurringId
      ? '<svg class="tx-recur-icon" xmlns="http://www.w3.org/2000/svg" width="11" height="11" fill="none" viewBox="0 0 24 24" stroke-width="2.2" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"/></svg> '
      : '';

    const catName = tx.category.replace(/^\S+\s/,'');
    const heroIc  = typeof getHeroIcon === 'function' ? getHeroIcon(tx.category, tx.type) : tx.category.split(' ')[0];

    let metaLine = catName;
    if(tx.type==='transfer' && otherAcc){
      metaLine = catName+' · '+(isFrom ? '→ '+otherAcc.name : '← '+otherAcc.name);
    }

    const rowDate = showGroupHeaders
      ? new Date(tx.date+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})
      : '';

    html +=
      '<div class="tx-card '+tx.type+' acctx-tx-row" onclick="viewTx(\'' + tx.id + '\')">'+
        '<div class="tx-hero-icon '+tx.type+'">'+heroIc+'</div>'+
        '<div class="tx-card-body">'+
          '<div class="tx-card-title">'+recurIcon+(tx.desc||catName)+'</div>'+
          '<div class="tx-card-sub">'+metaLine+'</div>'+
        '</div>'+
        '<div class="tx-card-right">'+
          '<div class="tx-card-amount '+amtClass+'">'+amtDisplay+'</div>'+
          (rowDate ? '<div class="tx-card-date">'+rowDate+'</div>' : '')+
        '</div>'+
      '</div>';
  });

  // Pagination controls
  if(totalPages > 1){
    const cur = window._acctxPage;
    const start1 = cur * PAGE_SIZE + 1;
    const end1   = Math.min((cur + 1) * PAGE_SIZE, txs.length);
    html += `<div class="acctx-pager">
      <button class="acctx-pg-btn" ${cur===0?'disabled':''}
        onclick="window._acctxPage=Math.max(0,window._acctxPage-1);renderAccTxList();document.getElementById('acctx-list').scrollTop=0">
        ← Prev
      </button>
      <span class="acctx-pg-info">${start1}–${end1} of ${txs.length}</span>
      <button class="acctx-pg-btn" ${cur>=totalPages-1?'disabled':''}
        onclick="window._acctxPage=Math.min(${totalPages-1},window._acctxPage+1);renderAccTxList();document.getElementById('acctx-list').scrollTop=0">
        Next →
      </button>
    </div>`;
  } else if(txs.length > 0){
    html += '<div style="padding:14px;text-align:center;font-size:11px;color:var(--text3)">All '+txs.length+' transactions shown</div>';
  }

  listEl.innerHTML = html;

  // Stagger fade-in on tx rows
  listEl.querySelectorAll('.acctx-tx-row').forEach((el,i)=>{
    el.style.opacity='0';
    el.style.transform='translateY(10px)';
    el.style.transition=`opacity .26s ease, transform .26s ease`;
    setTimeout(()=>{ el.style.opacity='1'; el.style.transform='translateY(0)'; }, 20 + i*14);
  });

  // Roll-up balance on first open only (not on filter change)
  const balEl = document.getElementById('acctx-hero-balance');
  const acc = db.accounts.find(a=>a.id===_acctxId);
  if(balEl && acc && window._acctxBalanceAnimated !== _acctxId){
    window._acctxBalanceAnimated = _acctxId;
    balEl.textContent='₱0.00';
    setTimeout(()=>_animateCountUp(balEl, acc.balance), 80);
  }
}

function _acctxLoadMore(allIds){
  const btn = event.target;
  if(btn) btn.textContent = 'Loading...';
  setTimeout(()=>{
    const listEl = document.getElementById('acctx-list');
    if(!listEl) return;
    const shown = listEl.querySelectorAll('.acctx-tx-row').length;
    const allTxs = allIds.map(id=>db.transactions.find(t=>t.id===id)).filter(Boolean);
    const nextBatch = allTxs.slice(shown, shown + 20);
    const todayStr = localDate(new Date());
    let newHtml = '';
    nextBatch.forEach(tx=>{
      const isFrom = tx.accountId===_acctxId;
      let sign, amtClass;
      if(tx.type==='income'){sign='+';amtClass='income';}
      else if(tx.type==='expense'){sign='-';amtClass='expense';}
      else{sign=isFrom?'→':'←';amtClass='transfer';}
      const amtDisplay = priv.transactions?'<span class="hidden-amount">••••</span>':sign+fmt(tx.amount);
      const catName = tx.category.replace(/^\S+\s/,'');
      const heroIc = typeof getHeroIcon==='function'?getHeroIcon(tx.category,tx.type):catName;
      const rowDate = new Date(tx.date+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});
      const recurIcon = tx.recurringId?'<svg class="tx-recur-icon" xmlns="http://www.w3.org/2000/svg" width="11" height="11" fill="none" viewBox="0 0 24 24" stroke-width="2.2" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"/></svg> ':'';
      newHtml += '<div class="tx-feed-item acctx-tx-row" style="opacity:0;transform:translateY(10px);transition:opacity .28s ease,transform .28s ease" onclick="viewTx(\''+tx.id+'\')">'+
        '<div class="tx-feed-icon '+tx.type+'">'+heroIc+'</div>'+
        '<div class="tx-feed-info"><div class="tx-feed-cat">'+recurIcon+(tx.desc||catName)+'</div><div class="tx-feed-meta">'+catName+'</div></div>'+
        '<div class="tx-feed-right"><div class="tx-feed-amt '+amtClass+'">'+amtDisplay+'</div><div class="tx-feed-date">'+rowDate+'</div></div>'+
      '</div>';
    });
    // Remove load-more button then append
    const loadMoreWrap = listEl.querySelector('div:last-child');
    if(loadMoreWrap) loadMoreWrap.remove();
    listEl.insertAdjacentHTML('beforeend', newHtml);
    // Animate new rows
    const newRows = listEl.querySelectorAll('.acctx-tx-row');
    Array.from(newRows).slice(shown).forEach((el,i)=>{
      setTimeout(()=>{ el.style.opacity='1'; el.style.transform='translateY(0)'; }, 20+i*18);
    });
    // Add footer or next load-more
    const totalShown = shown + nextBatch.length;
    if(totalShown < allIds.length){
      const rem = allIds.length - totalShown;
      listEl.insertAdjacentHTML('beforeend','<div style="padding:16px;text-align:center"><button onclick="_acctxLoadMore('+JSON.stringify(allIds)+')" style="background:var(--bg3);border:1px solid var(--border);border-radius:12px;padding:10px 24px;font-size:12px;font-weight:700;color:var(--text2);cursor:pointer;width:100%">Show '+rem+' more transactions</button></div>');
    } else {
      listEl.insertAdjacentHTML('beforeend','<div style="padding:14px;text-align:center;font-size:11px;color:var(--text3)">All '+allIds.length+' transactions shown</div>');
    }
  }, 0);
}

function initSwiper(count){
  swiperIdx=0;
  const wrap=document.getElementById('card-swiper');
  const outer=document.getElementById('card-swiper-wrap');
  if(!wrap||!outer)return;

  let startX=0, startY=0, currentX=0, dragging=false, locked=false, cardW=0;
  const SNAP_THRESHOLD=0.22; // % of card width to trigger snap
  const VELOCITY_THRESHOLD=0.3; // px/ms fast flick

  function getCardW(){ return outer.getBoundingClientRect().width||outer.offsetWidth||320; }

  function setPos(px, animated){
    wrap.style.transition = animated
      ? 'transform .42s cubic-bezier(.25,1,.35,1)'
      : 'none';
    wrap.style.transform = `translateX(${px}px)`;
  }

  function snapTo(idx, vel){
    swiperIdx = Math.max(0, Math.min(count-1, idx));
    const ease = Math.abs(vel)>1 ? '.18s cubic-bezier(.25,1,.35,1)' : '.42s cubic-bezier(.25,1,.35,1)';
    wrap.style.transition = `transform ${ease}`;
    wrap.style.transform = `translateX(${-swiperIdx*cardW}px)`;
    document.querySelectorAll('.swiper-dot').forEach((d,i)=>{
      d.className='swiper-dot'+(i===swiperIdx?' active':'');
    });
    if(navigator.vibrate) navigator.vibrate(6);
  }

  function onStart(clientX, clientY){
    cardW = getCardW();
    startX = clientX; startY = clientY;
    currentX = -swiperIdx * cardW;
    dragging = true; locked = false;
    wrap.style.transition = 'none';
    wrap._dragStart = performance.now();
    wrap._dragStartX = clientX;
  }

  function onMove(clientX, clientY){
    if(!dragging) return;
    const dx = clientX - startX;
    const dy = clientY - startY;
    // Lock axis on first 8px of movement
    if(!locked && (Math.abs(dx)>8 || Math.abs(dy)>8)){
      locked = true;
      if(Math.abs(dy) > Math.abs(dx)){ dragging=false; return; } // vertical scroll wins
    }
    if(!locked) return;
    // Rubber band at edges
    let raw = currentX + dx;
    const min = -(count-1)*cardW;
    if(raw>0)      raw = raw*0.28;          // rubber band left edge
    if(raw<min)    raw = min+(raw-min)*0.28; // rubber band right edge
    setPos(raw, false);
  }

  function onEnd(clientX){
    if(!dragging) return;
    dragging = false;
    cardW = getCardW();
    const totalDx = clientX - wrap._dragStartX;
    const elapsed = performance.now() - wrap._dragStart;
    const vel = totalDx / Math.max(elapsed, 1); // px/ms
    const dx = clientX - startX;

    // Fast flick — go one card regardless of distance
    if(Math.abs(vel) > VELOCITY_THRESHOLD){
      snapTo(vel < 0 ? swiperIdx+1 : swiperIdx-1, vel);
    } else if(Math.abs(dx) > cardW * SNAP_THRESHOLD){
      snapTo(dx < 0 ? swiperIdx+1 : swiperIdx-1, vel);
    } else {
      snapTo(swiperIdx, 0); // snap back
    }
  }

  // Touch
  outer.addEventListener('touchstart', e=>{
    onStart(e.touches[0].clientX, e.touches[0].clientY);
  },{passive:true});
  outer.addEventListener('touchmove', e=>{
    onMove(e.touches[0].clientX, e.touches[0].clientY);
  },{passive:true});
  outer.addEventListener('touchend', e=>{
    onEnd(e.changedTouches[0].clientX);
  },{passive:true});
  outer.addEventListener('touchcancel', e=>{
    snapTo(swiperIdx, 0);
    dragging=false;
  },{passive:true});

  // Mouse (desktop / simulator)
  outer.addEventListener('mousedown', e=>{
    onStart(e.clientX, e.clientY);
    outer.setPointerCapture && outer.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  window.addEventListener('mousemove', e=>{
    if(dragging) onMove(e.clientX, e.clientY);
  });
  window.addEventListener('mouseup', e=>{
    if(dragging) onEnd(e.clientX);
  });
}

function updateSwiper(count){
  const wrap=document.getElementById('card-swiper');
  if(!wrap)return;
  const cardW=document.getElementById('card-swiper-wrap')?.offsetWidth||320;
  wrap.style.transition='transform .42s cubic-bezier(.25,1,.35,1)';
  wrap.style.transform=`translateX(${-swiperIdx*cardW}px)`;
  document.querySelectorAll('.swiper-dot').forEach((d,i)=>{d.className='swiper-dot'+(i===swiperIdx?' active':'');});
}