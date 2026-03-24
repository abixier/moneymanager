// ===== REPORTS =====
// FEATURE 2: Avg Daily Burn Rate added
function renderReports(){
  const el=document.getElementById('reports-overview-panel');if(!el)return;
  const{start,end}=getDateRange(currentReportPeriod);
  const txs=db.transactions.filter(t=>t.date>=start&&t.date<=end);
  const income=txs.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
  const expense=txs.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);
  const net=income-expense;
  const now=new Date();
  let daysInPeriod=30;
  if(currentReportPeriod==='monthly'){daysInPeriod=new Date(now.getFullYear(),now.getMonth()+1,0).getDate();}
  else if(currentReportPeriod==='weekly'){daysInPeriod=7;}
  else if(currentReportPeriod==='daily'){daysInPeriod=1;}
  else if(currentReportPeriod==='yearly'){daysInPeriod=365;}
  const burn=daysInPeriod>0?expense/daysInPeriod:0;
  const catMap={};txs.filter(t=>t.type==='expense').forEach(tx=>{catMap[tx.category]=(catMap[tx.category]||0)+tx.amount;});
  const catList=Object.entries(catMap).sort((a,b)=>b[1]-a[1]);
  const maxAmt=catList[0]?.[1]||1;

  // Alert logic
  let alertHtml='';
  const ratio=income>0?expense/income:0;
  if(income>0||expense>0){
    if(ratio>1){
      alertHtml=`<div class="rpt-alert a-danger"><div class="rpt-alert-icon"><svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"/></svg></div><div><div class="rpt-alert-title">Overspending Alert</div><div class="rpt-alert-body">Expenses exceed income by ${fmt(expense-income)}. Expense ratio: ${(ratio*100).toFixed(0)}%.</div></div></div>`;
    } else if(ratio>0.8){
      alertHtml=`<div class="rpt-alert a-warn"><div class="rpt-alert-icon"><svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9.303 3.376c.866 1.5-.217 3.374-1.948 3.374H2.645c-1.73 0-2.813-1.874-1.948-3.374L10.05 3.378c.866-1.5 3.032-1.5 3.898 0L21.303 16.126ZM12 15.75h.007v.008H12v-.008Z"/></svg></div><div><div class="rpt-alert-title">High Spending Warning</div><div class="rpt-alert-body">You've used ${(ratio*100).toFixed(0)}% of income on expenses. Consider reducing spending to build savings.</div></div></div>`;
    } else if(income>0){
      alertHtml=`<div class="rpt-alert a-safe"><div class="rpt-alert-icon"><svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg></div><div><div class="rpt-alert-title">Healthy Spending</div><div class="rpt-alert-body">Expenses are ${(ratio*100).toFixed(0)}% of income. You're saving ${fmt(net)} this period.</div></div></div>`;
    }
  }

  const catRowsHtml=catList.length?catList.map((c,i)=>{
    const emoji=c[0].match(/^\S+/)?.[0]||'💼';
    const label=c[0].replace(/^\S+\s/,'');
    const col=COLOR_PALETTE[i%COLOR_PALETTE.length];
    const pct=expense>0?(c[1]/expense*100).toFixed(0):0;
    const trackW=(c[1]/maxAmt*100).toFixed(0);
    return `<div class="rpt-cat-row">
      <div class="rpt-cat-icon" style="background:${col}1a;font-size:17px">${emoji}</div>
      <div style="flex:1;min-width:0">
        <div class="rpt-cat-name">${label}</div>
        <div class="rpt-cat-track" style="margin-top:5px"><div class="rpt-cat-fill" style="width:${trackW}%;background:${col}"></div></div>
      </div>
      <div class="rpt-cat-pct">${pct}%</div>
      <div class="rpt-cat-amt">${fmt(c[1])}</div>
    </div>`;}).join(''):`<div style="padding:20px;text-align:center;color:var(--text3);font-size:12px">No expense data for this period</div>`;

  el.innerHTML=`${alertHtml}
  <div class="rpt-stat-grid">
    <div class="rpt-stat-card" style="--rsc-glow:rgba(225,29,72,.1)">
      <div class="rpt-stat-icon" style="background:rgba(225,29,72,.12)"><svg width="16" height="16" fill="none" stroke="#E11D48" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 6 9 12.75l4.286-4.286a11.948 11.948 0 0 1 4.306 6.43l.776 2.898m0 0 3.182-5.511m-3.182 5.51-5.511-3.181"/></svg></div>
      <div class="rpt-stat-val" style="color:var(--rose)">${fmt(expense)}</div>
      <div class="rpt-stat-label">Expenses</div>
      <div class="rpt-stat-sub">${txs.filter(t=>t.type==='expense').length} transactions</div>
    </div>
    <div class="rpt-stat-card" style="--rsc-glow:rgba(16,185,129,.1)">
      <div class="rpt-stat-icon" style="background:rgba(16,185,129,.12)"><svg width="16" height="16" fill="none" stroke="#10B981" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 18 9 11.25l4.306 4.305a11.95 11.95 0 0 1 5.814-5.519l2.74-1.22m0 0-5.94-2.28m5.94 2.28-2.28 5.941"/></svg></div>
      <div class="rpt-stat-val" style="color:var(--emerald)">${fmt(income)}</div>
      <div class="rpt-stat-label">Income</div>
      <div class="rpt-stat-sub">${txs.filter(t=>t.type==='income').length} transactions</div>
    </div>
    <div class="rpt-stat-card" style="--rsc-glow:rgba(59,130,246,.1)">
      <div class="rpt-stat-icon" style="background:rgba(59,130,246,.12)"><svg width="16" height="16" fill="none" stroke="#3B82F6" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3v17.25m0 0c-1.472 0-2.882.265-4.185.75M12 20.25c1.472 0 2.882.265 4.185.75M18.75 4.97A48.416 48.416 0 0 0 12 4.5c-2.291 0-4.545.16-6.75.47m13.5 0c1.01.143 2.01.317 3 .52m-3-.52 2.62 10.726c.122.499-.106 1.028-.589 1.202a5.988 5.988 0 0 1-2.031.352 5.988 5.988 0 0 1-2.031-.352c-.483-.174-.711-.703-.59-1.202L18.75 4.97Zm-16.5.52c.99-.203 1.99-.377 3-.52m0 0 2.62 10.726c.122.499-.106 1.028-.589 1.202a5.989 5.989 0 0 1-2.031.352 5.989 5.989 0 0 1-2.031-.352c-.483-.174-.711-.703-.59-1.202L5.25 5.49Z"/></svg></div>
      <div class="rpt-stat-val" style="color:${net>=0?'var(--emerald)':'var(--rose)'}">${net>=0?'+':''}${fmt(net)}</div>
      <div class="rpt-stat-label">Net Savings</div>
      <div class="rpt-stat-sub">${income>0?((net/income)*100).toFixed(0)+'% saved':'—'}</div>
    </div>
    <div class="rpt-stat-card" style="--rsc-glow:rgba(245,158,11,.1)">
      <div class="rpt-stat-icon" style="background:rgba(245,158,11,.12)"><svg width="16" height="16" fill="none" stroke="#F59E0B" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15.362 5.214A8.252 8.252 0 0 1 12 21 8.25 8.25 0 0 1 6.038 7.047 8.287 8.287 0 0 0 9 9.601a8.983 8.983 0 0 1 3.361-6.867 8.21 8.21 0 0 0 3 2.48Z"/></svg></div>
      <div class="rpt-stat-val" style="color:var(--amber)">${fmt(burn)}</div>
      <div class="rpt-stat-label">Daily Burn</div>
      <div class="rpt-stat-sub">over ${daysInPeriod} days</div>
    </div>
  </div>
  <div class="rpt-card">
    <div class="rpt-card-hdr">
      <div class="rpt-card-ico" style="background:rgba(59,130,246,.12)"><svg width="16" height="16" fill="none" stroke="#3B82F6" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z"/></svg></div>
      <div class="rpt-card-title">Income vs Expenses</div>
    </div>
    <div class="rpt-card-body"><div class="rpt-chart-wrap"><canvas id="bar-chart"></canvas></div></div>
  </div>
  <div class="rpt-card">
    <div class="rpt-card-hdr">
      <div class="rpt-card-ico" style="background:rgba(245,158,11,.12)"><svg width="16" height="16" fill="none" stroke="#F59E0B" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M10.5 6a7.5 7.5 0 1 0 7.5 7.5h-7.5V6Z"/><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 10.5H21A7.5 7.5 0 0 0 13.5 3v7.5Z"/></svg></div>
      <div class="rpt-card-title">Expense Breakdown</div>
    </div>
    <div class="rpt-card-body">
      <div class="rpt-chart-wrap"><canvas id="pie-chart"></canvas></div>
      <div id="cat-breakdown" style="margin-top:6px">${catRowsHtml}</div>
    </div>
  </div>`;
  renderBarChart();
  renderPieChart(txs.filter(t=>t.type==='expense'));
  _animateReportStats('reports-overview-panel');
}
