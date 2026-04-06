// ── Export loading overlay ──
const EXPORT_ICONS = {
  csv:  { color:'#10B981', bg:'rgba(16,185,129,.12)', border:'rgba(16,185,129,.25)', svg:`<path d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3"/>` },
  xlsx: { color:'#6366F1', bg:'rgba(99,102,241,.12)',  border:'rgba(99,102,241,.25)', svg:`<path d="M3.375 19.5h17.25m-17.25 0a1.125 1.125 0 0 1-1.125-1.125M3.375 19.5h7.5c.621 0 1.125-.504 1.125-1.125m-9.75 0V5.625m0 12.75v-1.5c0-.621.504-1.125 1.125-1.125m18.375 2.625V5.625m0 12.75c0 .621-.504 1.125-1.125 1.125m1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125m0 3.75h-7.5A1.125 1.125 0 0 1 12 18.375m9.75-12.75c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125m19.5 0v1.5c0 .621-.504 1.125-1.125 1.125M2.25 5.625v1.5c0 .621.504 1.125 1.125 1.125m0 0h17.25"/>` },
  pdf:  { color:'#EF4444', bg:'rgba(239,68,68,.12)',   border:'rgba(239,68,68,.25)',  svg:`<path d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z"/>` },
  json: { color:'#7C83FD', bg:'rgba(124,131,253,.12)', border:'rgba(124,131,253,.25)', svg:`<path d="M20.25 6.375c0 2.278-3.694 4.125-8.25 4.125S3.75 8.653 3.75 6.375m16.5 0c0-2.278-3.694-4.125-8.25-4.125S3.75 4.097 3.75 6.375m16.5 0v11.25c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125V6.375m16.5 0v3.75m-16.5-3.75v3.75m16.5 0v3.75C20.25 16.153 16.556 18 12 18s-8.25-1.847-8.25-4.125v-3.75m16.5 0c0 2.278-3.694 4.125-8.25 4.125s-8.25-1.847-8.25-4.125"/>` },
  full: { color:'#F59E0B', bg:'rgba(245,158,11,.12)',  border:'rgba(245,158,11,.25)',  svg:`<path d="m20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z"/>` },
};

function showExportLoading(format, label, workFn){
  const overlay = document.getElementById('export-loading-overlay');
  const icon    = document.getElementById('export-loading-icon');
  const svgEl   = document.getElementById('export-loading-svg');
  const labelEl = document.getElementById('export-loading-label');
  const subEl   = document.getElementById('export-loading-sub');
  const bar     = document.getElementById('export-loading-bar');
  const doneBtn = document.getElementById('export-done-btn');
  if(!overlay){ workFn(); return; }

  const cfg = EXPORT_ICONS[format] || EXPORT_ICONS.csv;
  icon.style.background = cfg.bg;
  icon.style.border = `1px solid ${cfg.border}`;
  svgEl.style.stroke = cfg.color;
  svgEl.innerHTML = cfg.svg;
  labelEl.textContent = `Preparing ${format.toUpperCase()}…`;
  subEl.textContent = label || 'Building your file';
  subEl.style.color = '';
  bar.style.background = cfg.color;
  bar.style.width = '0%';
  bar.style.transition = 'none';
  if(doneBtn) doneBtn.style.display = 'none';

  overlay.style.display = 'flex';

  // Animate progress 0→95% over 1.2s
  const START = Date.now();
  const MIN_MS = 1200;
  let raf;
  function step(){
    const elapsed = Date.now() - START;
    const pct = Math.min(95, (elapsed / MIN_MS) * 95);
    bar.style.transition = 'none';
    bar.style.width = pct + '%';
    if(elapsed < MIN_MS){ raf = requestAnimationFrame(step); }
    else { finish(); }
  }
  raf = requestAnimationFrame(step);

  function finish(){
    cancelAnimationFrame(raf);
    // Run the actual export work
    workFn();
    // Green done state
    bar.style.transition = 'width .2s ease';
    bar.style.width = '100%';
    bar.style.background = '#22c55e';
    icon.style.background = 'rgba(34,197,94,.15)';
    icon.style.border = '1px solid rgba(34,197,94,.35)';
    svgEl.style.stroke = '#22c55e';
    svgEl.innerHTML = `<path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5"/>`;
    labelEl.textContent = 'Export complete!';
    subEl.textContent = label;
    subEl.style.color = '#22c55e';
    // Show back to home button
    if(doneBtn) doneBtn.style.display = 'block';
  }
}

let _exportMode = 'month';  // 'month' | 'range' | 'all'
let _exportType = 'all';    // 'all' | 'income' | 'expense'

function openExportModal(){
  const now = new Date();

  // Populate year select with range from earliest tx year to current
  const yearSel = document.getElementById('export-year');
  if(yearSel){
    const earliest = db.transactions.length
      ? Math.min(...db.transactions.map(t => parseInt(t.date.slice(0,4)) || now.getFullYear()))
      : now.getFullYear() - 3;
    yearSel.innerHTML = '';
    for(let y = now.getFullYear(); y >= Math.min(earliest, now.getFullYear()-5); y--){
      const o = document.createElement('option');
      o.value = y; o.textContent = y;
      yearSel.appendChild(o);
    }
    yearSel.value = now.getFullYear();
  }

  // Set month to current
  const monthSel = document.getElementById('export-month');
  if(monthSel) monthSel.value = now.getMonth();

  // Set date range defaults
  const fromEl = document.getElementById('export-from');
  const toEl   = document.getElementById('export-to');
  if(fromEl) fromEl.value = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-01`;
  if(toEl)   toEl.value   = today();

  // Reset to month mode
  _exportMode = 'month';
  _exportType = 'all';
  _syncExportModePills();
  _syncExportTypePills();
  _showExportModeInputs();

  updateExportPreview();
  openModal('modal-export');
}

function _setExportMode(mode){
  _exportMode = mode;
  _syncExportModePills();
  _showExportModeInputs();
  updateExportPreview();
}

function _setExportType(type){
  _exportType = type;
  _syncExportTypePills();
  updateExportPreview();
}

function _syncExportModePills(){
  document.querySelectorAll('[data-mode]').forEach(b =>
    b.classList.toggle('active', b.dataset.mode === _exportMode)
  );
}

function _syncExportTypePills(){
  document.querySelectorAll('[data-type]').forEach(b =>
    b.classList.toggle('active', b.dataset.type === _exportType)
  );
}

function _showExportModeInputs(){
  ['month','range','all'].forEach(m => {
    const el = document.getElementById('export-mode-'+m);
    if(el) el.style.display = m === _exportMode ? (m === 'month' ? 'grid' : m === 'range' ? 'grid' : 'block') : 'none';
  });
}

function _getExportDateRange(){
  const now = new Date();
  if(_exportMode === 'month'){
    const y   = parseInt(document.getElementById('export-year')?.value  || now.getFullYear());
    const m   = parseInt(document.getElementById('export-month')?.value ?? now.getMonth());
    const start = `${y}-${String(m+1).padStart(2,'0')}-01`;
    const end   = localDate(new Date(y, m+1, 0)); // last day of month
    const mName = ['January','February','March','April','May','June','July','August','September','October','November','December'][m];
    return { start, end, label: `${mName} ${y}` };
  }
  if(_exportMode === 'range'){
    const start = document.getElementById('export-from')?.value || '1970-01-01';
    const end   = document.getElementById('export-to')?.value   || today();
    return { start, end, label: `${start} to ${end}` };
  }
  return { start: '1970-01-01', end: '2099-12-31', label: 'All Time' };
}

function updateExportPreview(){
  const { start, end } = _getExportDateRange();
  let txs = db.transactions.filter(t => t.date >= start && t.date <= end);
  if(_exportType !== 'all') txs = txs.filter(t => t.type === _exportType);
  const income  = txs.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
  const expense = txs.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);
  const el = document.getElementById('export-preview');
  if(el) el.innerHTML = `<strong>${txs.length} transactions</strong> · Income: ${fmt(income)} · Expenses: ${fmt(expense)} · Net: ${fmt(income-expense)}`;
}

function getExportTxs(){
  const { start, end } = _getExportDateRange();
  let txs = db.transactions.filter(t => t.date >= start && t.date <= end);
  if(_exportType !== 'all') txs = txs.filter(t => t.type === _exportType);
  return txs.sort((a,b) => a.date.localeCompare(b.date));
}

function doExport(format){
  const txs = getExportTxs();
  if(!txs.length){ showToast('No transactions found for selected filters','warn'); return; }
  const { label } = _getExportDateRange();
  closeModal('modal-export');
  showExportLoading(format, label, () => {
    if(format==='csv')  exportCSV(txs, label);
    else if(format==='xlsx') exportXLSX(txs, label);
    else if(format==='pdf')  exportPDF(txs, label);
  });
}
function exportCSV(txs,label){
  const cur=getCurrency();
  const rows=[['Date','Type','Category','Amount','Account','Description','Reference']];
  txs.forEach(tx=>{
    const acc=db.accounts.find(a=>a.id===tx.accountId);
    rows.push([tx.date,tx.type,tx.category,tx.amount,acc?acc.name:'',tx.desc||'',tx.ref||'']);
  });
  const csv=rows.map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n');
  downloadBlob(new Blob([csv],{type:'text/csv'}),`Lumi-${label.replace(/\s/g,'-')}-${today()}.csv`);
}
function exportXLSX(txs,label){
  if(!window.XLSX){showToast('XLSX library not loaded','error');return;}
  const cur=getCurrency();
  const income=txs.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
  const expense=txs.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);
  // Build rows
  const rows=[['Lumi Export — '+label],[''],[`Period: ${label}`,`Exported: ${today()}`],[''],[`Total Income: ${cur}${income.toFixed(2)}`,`Total Expenses: ${cur}${expense.toFixed(2)}`,`Net: ${cur}${(income-expense).toFixed(2)}`],[''],[`Date`,`Type`,`Category`,`Amount (${cur})`,`Account`,`Description`,`Reference`]];
  txs.forEach(tx=>{
    const acc=db.accounts.find(a=>a.id===tx.accountId);
    rows.push([tx.date,tx.type,tx.category,tx.type==='expense'?-tx.amount:tx.amount,acc?acc.name:'',tx.desc||'',tx.ref||'']);
  });
  const wb=window.XLSX.utils.book_new();
  const ws=window.XLSX.utils.aoa_to_sheet(rows);
  ws['!cols']=[{wch:12},{wch:10},{wch:20},{wch:14},{wch:18},{wch:28},{wch:16}];
  window.XLSX.utils.book_append_sheet(wb,ws,'Transactions');
  window.XLSX.writeFile(wb,`Lumi-${label.replace(/\s/g,'-')}-${today()}.xlsx`);
}
function exportPDF(txs,label){
  const cur=getCurrency();
  const income=txs.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0);
  const expense=txs.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0);
  const net=income-expense;
  // Category breakdown
  const catMap={};txs.filter(t=>t.type==='expense').forEach(t=>{catMap[t.category]=(catMap[t.category]||0)+t.amount;});
  const catList=Object.entries(catMap).sort((a,b)=>b[1]-a[1]).slice(0,10);
  // Build HTML PDF
  const html=`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Lumi Report — ${label}</title>
  <style>
    body{font-family:-apple-system,BlinkMacSystemFont,Segoe UI,sans-serif;margin:0;padding:24px;color:#1e243a;background:#fff;font-size:13px;}
    .header{background:linear-gradient(135deg,#4f5fcc,#2d3aa8);color:#fff;border-radius:12px;padding:20px 24px;margin-bottom:20px;}
    .header h1{margin:0 0 4px;font-size:22px;font-weight:800;}
    .header p{margin:0;opacity:0.7;font-size:12px;}
    .stats-row{display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;margin-bottom:20px;}
    .stat{background:#f2f4fb;border-radius:10px;padding:14px;text-align:center;}
    .stat-val{font-size:18px;font-weight:700;font-family:monospace;}
    .stat-lbl{font-size:11px;color:#5a6285;margin-top:4px;}
    .inc{color:#1e9d6e;} .exp{color:#d63b6a;} .net{color:${net>=0?'#1e9d6e':'#d63b6a'};}
    table{width:100%;border-collapse:collapse;margin-bottom:20px;}
    th{background:#e8ecf8;padding:8px 10px;text-align:left;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;}
    td{padding:8px 10px;border-bottom:1px solid #e8ecf8;font-size:12px;}
    tr:nth-child(even) td{background:#f8f9fe;}
    .pill{display:inline-block;padding:2px 7px;border-radius:99px;font-size:10px;font-weight:700;}
    .pill.income{background:#d4f5e9;color:#1e7d52;}.pill.expense{background:#fde0ea;color:#b0264e;}.pill.transfer{background:#e0e2ff;color:#3a44c4;}
    .cat-section{margin-bottom:20px;}
    .cat-section h3{font-size:14px;font-weight:700;margin-bottom:10px;color:#1e243a;}
    .cat-bar-row{display:flex;align-items:center;gap:10px;margin-bottom:6px;}
    .cat-bar-name{width:160px;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
    .cat-bar-bg{flex:1;background:#e8ecf8;border-radius:4px;height:8px;}
    .cat-bar-fill{height:100%;border-radius:4px;background:#4f5fcc;}
    .cat-amount{min-width:80px;text-align:right;font-family:monospace;font-size:12px;}
    .footer{margin-top:20px;padding-top:14px;border-top:1px solid #e8ecf8;font-size:11px;color:#9098be;text-align:center;}
  </style></head><body>
  <div class="header">
    <h1>💸 Lumi — ${label}</h1>
    <p>Exported on ${new Date().toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</p>
  </div>
  <div class="stats-row">
    <div class="stat"><div class="stat-val inc">${cur}${income.toFixed(2)}</div><div class="stat-lbl">Total Income</div></div>
    <div class="stat"><div class="stat-val exp">${cur}${expense.toFixed(2)}</div><div class="stat-lbl">Total Expenses</div></div>
    <div class="stat"><div class="stat-val net">${cur}${net.toFixed(2)}</div><div class="stat-lbl">Net ${net>=0?'Savings':'Deficit'}</div></div>
  </div>
  ${catList.length?`<div class="cat-section"><h3>Top Expense Categories</h3>${catList.map(([cat,amt])=>{const pct=(amt/expense*100).toFixed(0);return`<div class="cat-bar-row"><div class="cat-bar-name">${cat}</div><div class="cat-bar-bg"><div class="cat-bar-fill" style="width:${pct}%"></div></div><div class="cat-amount">${cur}${amt.toFixed(2)}</div></div>`;}).join('')}</div>`:''}
  <table>
    <thead><tr><th>Date</th><th>Type</th><th>Category</th><th>Amount</th><th>Account</th><th>Description</th></tr></thead>
    <tbody>${txs.map(tx=>{const acc=db.accounts.find(a=>a.id===tx.accountId);const sign=tx.type==='expense'?'-':tx.type==='income'?'+':'';return`<tr><td>${tx.date}</td><td><span class="pill ${tx.type}">${tx.type}</span></td><td>${esc(tx.category)}</td><td style="font-family:monospace;font-weight:700;color:${tx.type==='income'?'#1e9d6e':tx.type==='expense'?'#d63b6a':'#3a44c4'}">${sign}${cur}${tx.amount.toFixed(2)}</td><td>${acc?acc.name:''}</td><td>${tx.desc||''}</td></tr>`;}).join('')}</tbody>
  </table>
  <div class="footer">Generated by Lumi · ${txs.length} transactions · All data is private and stored on your device</div>
  </body></html>`;
  const blob=new Blob([html],{type:'text/html'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;a.download=`Lumi-${label.replace(/\s/g,'-')}-${today()}.html`;
  a.click();URL.revokeObjectURL(url);
}
function downloadBlob(blob,filename){
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url);
}

function doFullExport(format){
  closeModal('modal-export');
  const label = format === 'xlsx' ? 'Full Data XLSX' : 'All Data CSV (ZIP)';
  showExportLoading(format === 'csv' ? 'full' : 'xlsx', label, () => {
    if(format==='xlsx') exportFullXLSX();
    else if(format==='csv') exportAllCSV();
  });
}

function _doBackupJSON(){
  closeModal('modal-export');
  showExportLoading('json', 'Backup JSON', () => {
    exportData();
  });
}

function exportFullXLSX(){
  if(!window.XLSX){showToast('XLSX library not loaded','error');return;}
  const cur=getCurrency();
  const wb=window.XLSX.utils.book_new();
  const dateStr=today();

  // 1. Transactions sheet
  const txRows=[['Date','Type','Category','Amount','Account','Description','Reference']];
  db.transactions.forEach(tx=>{
    const acc=db.accounts.find(a=>a.id===tx.accountId);
    txRows.push([tx.date,tx.type,tx.category,tx.type==='expense'?-tx.amount:tx.amount,acc?acc.name:'',tx.desc||'',tx.ref||'']);
  });
  const wsTx=window.XLSX.utils.aoa_to_sheet(txRows);
  wsTx['!cols']=[{wch:12},{wch:10},{wch:20},{wch:14},{wch:18},{wch:28},{wch:16}];
  window.XLSX.utils.book_append_sheet(wb,wsTx,'Transactions');

  // 2. Accounts sheet
  const accRows=[['Account Name','Type','Balance','Account No.','Holder','Opening Balance']];
  db.accounts.forEach(a=>{
    accRows.push([a.name,a.type,a.balance,a.accountNumber||'',a.holderName||'',a.openingBalance||0]);
  });
  const wsAcc=window.XLSX.utils.aoa_to_sheet(accRows);
  wsAcc['!cols']=[{wch:22},{wch:12},{wch:14},{wch:18},{wch:20},{wch:16}];
  window.XLSX.utils.book_append_sheet(wb,wsAcc,'Accounts');

  // 3. Payables sheet
  const pyRows=[['Name','Type','Total Amount','Paid','Remaining','Monthly Payment','Interest %','Due Day','Status','Notes']];
  db.payables.forEach(p=>{
    pyRows.push([p.name,PAYABLE_TYPES[p.type],p.totalAmount,p.paidAmount||0,p.remaining||0,p.monthlyPayment||0,p.interestRate||0,p.dueDay||'',p.status,p.notes||'']);
  });
  const wsPy=window.XLSX.utils.aoa_to_sheet(pyRows);
  wsPy['!cols']=[{wch:22},{wch:22},{wch:14},{wch:12},{wch:12},{wch:16},{wch:12},{wch:8},{wch:10},{wch:20}];
  window.XLSX.utils.book_append_sheet(wb,wsPy,'Debts');

  // 4. Debt Payments sheet
  const ppRows=[['Debt Name','Amount','Date','Account','Reference']];
  db.payables.forEach(p=>{(p.payments||[]).forEach(pay=>{const acc=db.accounts.find(a=>a.id===pay.accountId);ppRows.push([p.name,pay.amount,pay.date,acc?acc.name:'',pay.ref||'']);});});
  const wsPP=window.XLSX.utils.aoa_to_sheet(ppRows);
  wsPP['!cols']=[{wch:22},{wch:12},{wch:12},{wch:18},{wch:16}];
  window.XLSX.utils.book_append_sheet(wb,wsPP,'Debt Payments');

  // 5. Goals sheet
  const goalRows=[['Name','Target','Saved','Remaining','Progress %','Target Date','Status','Notes']];
  db.goals.forEach(g=>{
    const saved=g.savedAmount||0;
    const pct=g.targetAmount>0?((saved/g.targetAmount)*100).toFixed(1):0;
    goalRows.push([g.name,g.targetAmount,saved,Math.max(0,g.targetAmount-saved),pct,g.targetDate||'',g.achieved?'Achieved':'In Progress',g.notes||'']);
  });
  const wsGoals=window.XLSX.utils.aoa_to_sheet(goalRows);
  wsGoals['!cols']=[{wch:22},{wch:14},{wch:14},{wch:12},{wch:12},{wch:14},{wch:14},{wch:20}];
  window.XLSX.utils.book_append_sheet(wb,wsGoals,'Goals');

  // 6. Planned Activities sheet
  const plRows=[['Date','Type','Category','Amount','Account','Description','Status']];
  db.planned.forEach(p=>{const acc=db.accounts.find(a=>a.id===p.accountId);plRows.push([p.date,p.type,p.category,p.amount,acc?acc.name:'',p.desc||'',p.status]);});
  const wsPl=window.XLSX.utils.aoa_to_sheet(plRows);
  wsPl['!cols']=[{wch:12},{wch:10},{wch:20},{wch:14},{wch:18},{wch:28},{wch:10}];
  window.XLSX.utils.book_append_sheet(wb,wsPl,'Planned Activities');

  // 7. Budget sheet
  const budgetRows=[['Category','Period','Limit','Current Spend','% Used','Remaining']];
  db.budgets.forEach(b=>{
    const period=b.period||'monthly';
    const spent=getBudgetSpend(b.category,period);
    const pct=b.monthlyLimit>0?((spent/b.monthlyLimit)*100).toFixed(1):0;
    budgetRows.push([b.category,period,b.monthlyLimit,spent,pct,Math.max(0,b.monthlyLimit-spent)]);
  });
  const wsBudget=window.XLSX.utils.aoa_to_sheet(budgetRows);
  wsBudget['!cols']=[{wch:22},{wch:10},{wch:14},{wch:14},{wch:10},{wch:12}];
  window.XLSX.utils.book_append_sheet(wb,wsBudget,'Budgets');

  window.XLSX.writeFile(wb,`Lumi-Full-Export-${dateStr}.xlsx`);
  showToast('Full data exported as XLSX! 📦','success');
}

function exportAllCSV(){
  // Export each data type as separate CSV and download them
  const cur=getCurrency();
  const dateStr=today();
  // Transactions
  let txRows=[['Date','Type','Category','Amount','Account','Description','Reference']];
  db.transactions.forEach(tx=>{const acc=db.accounts.find(a=>a.id===tx.accountId);txRows.push([tx.date,tx.type,tx.category,tx.amount,acc?acc.name:'',tx.desc||'',tx.ref||'']);});
  downloadBlob(new Blob([txRows.map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n')],{type:'text/csv'}),`Lumi-Transactions-${dateStr}.csv`);
  // Accounts
  let accRows=[['Name','Type','Balance','Account No.','Holder']];
  db.accounts.forEach(a=>accRows.push([a.name,a.type,a.balance,a.accountNumber||'',a.holderName||'']));
  setTimeout(()=>downloadBlob(new Blob([accRows.map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n')],{type:'text/csv'}),`Lumi-Accounts-${dateStr}.csv`),300);
  // Payables
  let pyRows=[['Name','Type','Total Debt','Paid','Remaining','Monthly Due','Due Day','Status']];
  db.payables.forEach(p=>pyRows.push([p.name,p.type,p.totalAmount,p.paidAmount||0,p.remaining||0,p.monthlyPayment||0,p.dueDay||'',p.status]));
  setTimeout(()=>downloadBlob(new Blob([pyRows.map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n')],{type:'text/csv'}),`Lumi-Debts-${dateStr}.csv`),600);
  // Goals
  let goalRows=[['Name','Target','Saved','Target Date','Status']];
  db.goals.forEach(g=>goalRows.push([g.name,g.targetAmount,g.savedAmount||0,g.targetDate||'',g.achieved?'Achieved':'In Progress']));
  setTimeout(()=>downloadBlob(new Blob([goalRows.map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(',')).join('\n')],{type:'text/csv'}),`Lumi-Goals-${dateStr}.csv`),900);
  showToast('Exported 4 CSV files! 🗂️','success');
}

