// ══════════════════════════════════════════════════════
// ABIX HEROIC ICON MAP — Heroicons SVG by category
// ══════════════════════════════════════════════════════
const HERO_ICONS = {
  // Income
  'Salary':       `<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 0 0 .75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 0 0-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0 1 12 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 0 1-.673-.38m0 0A2.18 2.18 0 0 1 3 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 0 1 3.413-.387m7.5 0V5.25A2.25 2.25 0 0 0 13.5 3h-3a2.25 2.25 0 0 0-2.25 2.25v.894m7.5 0a48.667 48.667 0 0 0-7.5 0M12 12.75h.008v.008H12v-.008Z"/></svg>`,
  'Freelance':    `<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15 18.257V17.25m6-12V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15V5.25m18 0A2.25 2.25 0 0 0 18.75 3H5.25A2.25 2.25 0 0 0 3 5.25m18 0H3"/></svg>`,
  'Business':     `<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21"/></svg>`,
  'Investment':   `<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 18 9 11.25l4.306 4.306a11.95 11.95 0 0 1 5.814-5.518l2.74-1.22m0 0-5.94-2.281m5.94 2.28-2.28 5.941"/></svg>`,
  'Bonus':        `<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6v12m-3-2.818.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>`,
  // Housing
  'Housing':      `<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25"/></svg>`,
  'Rent':         `<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25"/></svg>`,
  // Food
  'Food':         `<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M15.362 5.214A8.252 8.252 0 0 1 12 21 8.25 8.25 0 0 1 6.038 7.047 8.287 8.287 0 0 0 9 9.601a8.983 8.983 0 0 1 3.361-6.867 8.21 8.21 0 0 0 3 2.48Z"/><path stroke-linecap="round" stroke-linejoin="round" d="M12 18a3.75 3.75 0 0 0 .495-7.468 5.99 5.99 0 0 0-1.925 3.547 5.975 5.975 0 0 1-2.133-1.001A3.75 3.75 0 0 0 12 18Z"/></svg>`,
  'Groceries':    `<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z"/></svg>`,
  // Healthcare
  'Healthcare':   `<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"/></svg>`,
  // Transport
  'Transport':    `<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 0 0-10.026 0 1.106 1.106 0 0 0-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12"/></svg>`,
  // Entertainment
  'Entertainment':`<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M3.375 19.5h17.25m-17.25 0a1.125 1.125 0 0 1-1.125-1.125M3.375 19.5h1.5C5.496 19.5 6 18.996 6 18.375m-3.75.125v-5.25A1.125 1.125 0 0 1 3.375 12h17.25c.621 0 1.125.504 1.125 1.125v5.25a1.125 1.125 0 0 1-1.125 1.125h-1.5c-.621 0-1.125-.504-1.125-1.125V15M16.5 6.75h-4.5v7.5m0 0h4.5M12 14.25h4.5M12 6.75v7.5"/></svg>`,
  // Shopping
  'Shopping':     `<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 0 1-1.12-1.243l1.264-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007ZM8.625 10.5a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm7.5 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"/></svg>`,
  // Utilities
  'Utilities':    `<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="m3.75 13.5 10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75Z"/></svg>`,
  // Transfer
  'Transfer':     `<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M7.5 21 3 16.5m0 0L7.5 12M3 16.5h13.5m0-13.5L21 7.5m0 0L16.5 12M21 7.5H7.5"/></svg>`,
  // Savings
  'Savings':      `<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M12 6v12m-3-2.818.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>`,
  // Education
  'Education':    `<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M4.26 10.147a60.438 60.438 0 0 0-.491 6.347A48.62 48.62 0 0 1 12 20.904a48.62 48.62 0 0 1 8.232-4.41 60.46 60.46 0 0 0-.491-6.347m-15.482 0a50.636 50.636 0 0 0-2.658-.813A59.906 59.906 0 0 1 12 3.493a59.903 59.903 0 0 1 10.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.717 50.717 0 0 1 12 13.489a50.702 50.702 0 0 1 3.741-1.342m-7.482 0c.169.357.328.72.475 1.088a34.18 34.18 0 0 1 6.51 0c.147-.368.306-.731.475-1.088m0 0A9.765 9.765 0 0 1 21 12a9 9 0 0 1-9-9c-4.97 0-9 4.03-9 9 0 1.006.164 1.97.468 2.874"/></svg>`,
  // Insurance
  'Insurance':    `<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75m-3-7.036A11.959 11.959 0 0 1 3.598 6 11.99 11.99 0 0 0 3 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285Z"/></svg>`,
  // Subscription
  'Subscription': `<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M5.25 14.25h13.5m-13.5 0a3 3 0 0 1-3-3m3 3a3 3 0 1 0 6 0m-6 0H3m16.5 0a3 3 0 0 0 3-3m-3 3a3 3 0 1 1-6 0m6 0h1.5m-1.5 0H12m-8.457 3.077 1.41-.513m14.095-5.13 1.41-.513M5.106 17.785l1.15-.964m11.49-9.642 1.149-.964M7.501 19.795l.75-1.3m7.5-12.99.75-1.3m-6.063 16.658.26-1.477m2.605-14.772.26-1.477m0 17.726-.26-1.477M10.698 4.614l-.26-1.477M16.5 19.794l-.75-1.299M7.5 4.205 12 12m6.894 5.785-1.149-.964M6.256 7.178l-1.15-.964m15.352 8.864-1.41-.513M4.954 9.435l-1.41-.514M12.002 12l-3.75 6.495"/></svg>`,
  // QR
  'QR':           `<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 3.75 9.375v-4.5ZM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 0 1-1.125-1.125v-4.5ZM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 13.5 9.375v-4.5ZM6.75 6.75h.75v.75h-.75v-.75ZM6.75 16.5h.75v.75h-.75v-.75ZM16.5 6.75h.75v.75h-.75v-.75ZM13.5 13.5h.75v.75h-.75v-.75ZM13.5 19.5h.75v.75h-.75v-.75ZM19.5 13.5h.75v.75h-.75v-.75ZM19.5 19.5h.75v.75h-.75v-.75ZM16.5 16.5h.75v.75h-.75v-.75Z"/></svg>`,
  // Default fallback
  'default':      `<svg fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 0 1-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm3 0h1.5a2.25 2.25 0 0 1 0 4.5H18M6 10.5H4.5a2.25 2.25 0 0 0 0 4.5H6"/></svg>`,
};

// Color map for heroic icons by type
const HERO_ICON_COLORS = {
  income:   'color: #00C897',
  expense:  'color: #E11D48',
  transfer: 'color: #F59E0B',
};

function getHeroIcon(category, type) {
  const catName = (category || '').replace(/^\S+\s/, '').trim();
  // Try exact match first, then partial
  let iconKey = Object.keys(HERO_ICONS).find(k =>
    catName.toLowerCase().includes(k.toLowerCase()) ||
    k.toLowerCase().includes(catName.toLowerCase().split(' ')[0])
  ) || 'default';
  const color = HERO_ICON_COLORS[type] || 'color: var(--text2)';
  return `<span style="${color}">${HERO_ICONS[iconKey]}</span>`;
}

function renderTxList(container,txs){
  if(!txs.length){
    container.innerHTML=`<div class="tx-empty-state"><div class="tx-empty-icon">📭</div><div class="tx-empty-title">No transactions</div><div class="tx-empty-sub">No transactions in this period.<br>Tap ＋ to add one.</div></div>`;
    return;
  }
  container.innerHTML=txs.map(tx=>{
    const acc=db.accounts.find(a=>a.id===tx.accountId);
    const toAcc=tx.toAccountId?db.accounts.find(a=>a.id===tx.toAccountId):null;
    const sign=tx.type==='expense'?'-':tx.type==='income'?'+':'⇄';
    const amtDisplay=priv.transactions?'<span class="hidden-amount">••••</span>':`${sign}${fmt(tx.amount)}`;
    const heroIcon=getHeroIcon(tx.category,tx.type);
    const recurBadge=tx.recurringId?`<span class="tx-recur-icon-wrap"><svg class="tx-recur-icon" xmlns="http://www.w3.org/2000/svg" width="11" height="11" fill="none" viewBox="0 0 24 24" stroke-width="2.2" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"/></svg></span>`:'';
    const accLine=[acc?acc.name:'',toAcc?'→ '+toAcc.name:'',tx.desc||''].filter(Boolean).join(' · ');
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
        <div class="tx-card-date">${tx.date}</div>
      </div>
    </div>`;
  }).join('');
}
function renderTrendChart(){
  const ctx=document.getElementById('trend-chart');if(!ctx)return;
  const labels=[],expData=[],incData=[];
  const now=new Date();
  let titleText='7-Day Spending Trend';

  if(currentPeriod==='daily'){
    // Last 7 days
    titleText='Last 7 Days';
    for(let i=6;i>=0;i--){
      const d=new Date(now);d.setDate(d.getDate()-i);
      const ds=d.toISOString().split('T')[0];
      labels.push(d.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'}));
      const dt=db.transactions.filter(t=>t.date===ds);
      expData.push(dt.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0));
      incData.push(dt.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0));
    }
  } else if(currentPeriod==='weekly'){
    // Last 8 weeks
    titleText='Last 8 Weeks';
    for(let i=7;i>=0;i--){
      const wEnd=new Date(now);wEnd.setDate(now.getDate()-now.getDay()-i*7+6);
      const wStart=new Date(wEnd);wStart.setDate(wEnd.getDate()-6);
      const ws=wStart.toISOString().split('T')[0];
      const we=wEnd.toISOString().split('T')[0];
      labels.push('W'+wEnd.toLocaleDateString('en-US',{month:'short',day:'numeric'}));
      const dt=db.transactions.filter(t=>t.date>=ws&&t.date<=we);
      expData.push(dt.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0));
      incData.push(dt.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0));
    }
  } else if(currentPeriod==='monthly'){
    // Last 6 months
    titleText='Last 6 Months';
    for(let i=5;i>=0;i--){
      const d=new Date(now.getFullYear(),now.getMonth()-i,1);
      const ms=d.toISOString().split('T')[0];
      const me=new Date(d.getFullYear(),d.getMonth()+1,0).toISOString().split('T')[0];
      labels.push(d.toLocaleDateString('en-US',{month:'short',year:'2-digit'}));
      const dt=db.transactions.filter(t=>t.date>=ms&&t.date<=me);
      expData.push(dt.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0));
      incData.push(dt.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0));
    }
  } else if(currentPeriod==='yearly'){
    // Last 3 years
    titleText='Last 3 Years';
    for(let i=2;i>=0;i--){
      const y=now.getFullYear()-i;
      labels.push(String(y));
      const dt=db.transactions.filter(t=>t.date.startsWith(String(y)));
      expData.push(dt.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0));
      incData.push(dt.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0));
    }
  }

  const titleEl=document.getElementById('trend-chart-title');
  if(titleEl)titleEl.textContent=titleText;
  if(trendChart)trendChart.destroy();
  trendChart=new Chart(ctx,{type:'line',data:{labels,datasets:[
    {label:'Expense',data:expData,borderColor:'#f06292',backgroundColor:'rgba(240,98,146,0.1)',tension:0.4,fill:true,pointRadius:3},
    {label:'Income',data:incData,borderColor:'#56c8a0',backgroundColor:'rgba(86,200,160,0.1)',tension:0.4,fill:true,pointRadius:3}
  ]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:getThemeColors().text2,font:{size:10}}}},scales:{x:{ticks:{color:getThemeColors().text3,font:{size:9},maxRotation:45},grid:{color:getThemeColors().border}},y:{ticks:{color:getThemeColors().text3,font:{size:10},callback:v=>getCurrency()+v},grid:{color:getThemeColors().border}}}}});
}