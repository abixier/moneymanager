// ===== PATCH NOTES =====
const PATCH_NOTES_VERSION='1.0';
const PATCH_NOTES_KEY='finflow_patch_seen';

const PATCH_NOTES=[
  {
    version:'1.0',
    date:'2026',
    emoji:'\u{1F4B0}',
    title:'Welcome to Lumi Money Tracker',
    highlights:[
      {
        icon:'\u2705',
        title:'Track Income & Expenses',
        what:'Add and categorize your transactions with ease.',
        example:'Example: Log your daily expenses and salary income.'
      },
      {
        icon:'\u{1F3AF}',
        title:'Set Savings Goals',
        what:'Create goals and track your progress toward them.',
        example:'Example: Save for a vacation or emergency fund.'
      },
      {
        icon:'\u{1F4C5}',
        title:'Plan Ahead',
        what:'Schedule planned payments and recurring rules.',
        example:'Example: Set a monthly rent reminder.'
      }
    ]
  }
];


function checkPatchBadge(){
  const seen=localStorage.getItem(PATCH_NOTES_KEY);
  const badge=document.getElementById('patch-badge');
  const dot=document.getElementById('patch-new-dot');
  if(seen!==PATCH_NOTES_VERSION){
    if(badge)badge.style.display='flex';
    if(dot)dot.style.display='block';
  }else{
    if(badge)badge.style.display='none';
    if(dot)dot.style.display='none';
  }
}

function openPatchNotes(){
  const modal=document.getElementById('modal-patch-notes');
  const content=document.getElementById('patch-notes-content');
  if(!modal||!content)return;

  // Build HTML
  let html='';
  PATCH_NOTES.forEach(release=>{
    html+=`<div style="margin-bottom:28px">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:14px">
        <div style="width:42px;height:42px;border-radius:12px;background:var(--emerald-bg);border:1px solid rgba(16,185,129,.25);display:flex;align-items:center;justify-content:center;font-size:22px;flex-shrink:0">${release.emoji}</div>
        <div>
          <div style="font-size:16px;font-weight:800;letter-spacing:-.3px">${release.title}</div>
          <div style="font-size:11px;color:var(--text3)">Version ${release.version} · ${release.date}</div>
        </div>
      </div>`;
    release.highlights.forEach((item,i)=>{
      html+=`<div style="
        background:var(--card);border:1px solid var(--border);border-radius:14px;
        padding:14px 15px;margin-bottom:10px;
      ">
        <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px">
          <span style="font-size:20px">${item.icon}</span>
          <div style="font-size:13px;font-weight:700;color:var(--text)">${item.title}</div>
        </div>
        <div style="font-size:12px;color:var(--text2);line-height:1.6;margin-bottom:8px">${item.what}</div>
        <div style="background:var(--blue-bg);border-left:3px solid var(--blue);border-radius:0 8px 8px 0;padding:8px 11px;font-size:11px;color:var(--text2);line-height:1.6">
          ${item.example}
        </div>
      </div>`;
    });
    html+='</div>';
  });

  html+=`<div style="text-align:center;padding:12px 0;font-size:11px;color:var(--text3)">
    All your data is stored safely on your device. 🔒<br>Thank you for using Lumi!
  </div>`;

  content.innerHTML=html;
  modal.style.display='flex';
  content.scrollTop=0;

  // Mark as seen
  localStorage.setItem(PATCH_NOTES_KEY,PATCH_NOTES_VERSION);
  const badge=document.getElementById('patch-badge');
  const dot=document.getElementById('patch-new-dot');
  if(badge)badge.style.display='none';
  if(dot)dot.style.display='none';
}

function closePatchNotes(){
  const modal=document.getElementById('modal-patch-notes');
  if(modal){modal.style.display='none';}
}

// ===== PAYABLES BALANCE ALERT =====
function checkPayablesBalanceAlerts(){
  // Collect raw per-payable alert entries, grouped by account id
  const now=new Date();
  // accMap: { accId -> { acc, items:[ {name, needed, daysUntil, dueDate} ] } }
  const accMap={};

  function addEntry(accId, name, needed, daysUntil, dueDate){
    if(!accMap[accId]) accMap[accId]={acc:db.accounts.find(a=>a.id===accId), items:[]};
    // Avoid duplicate payable name within same account
    if(!accMap[accId].items.find(i=>i.name===name)){
      accMap[accId].items.push({name, needed, daysUntil, dueDate});
    }
  }

  db.payables.filter(p=>p.status==='active'&&p.dueDay&&p.linkedAccount).forEach(py=>{
    if(isCurrentMonthPaid(py)) return;
    const acc=db.accounts.find(a=>a.id===py.linkedAccount);
    if(!acc)return;
    let dueDate=new Date(now.getFullYear(),now.getMonth(),py.dueDay);
    if(dueDate<now)dueDate=new Date(now.getFullYear(),now.getMonth()+1,py.dueDay);
    const daysUntil=Math.ceil((dueDate-now)/(1000*60*60*24));
    if(daysUntil<=7){
      const needed=py.monthlyPayment||py.remaining||0;
      // Include in alert if account can't cover total needed for this account
      addEntry(py.linkedAccount, py.name, needed, daysUntil, dueDate);
    }
  });

  db.planned.filter(p=>p.payableId&&p.status==='pending').forEach(pl=>{
    const py=db.payables.find(py=>py.id===pl.payableId);
    if(!py)return;
    const acc=db.accounts.find(a=>a.id===pl.accountId);
    if(!acc)return;
    const d=new Date(pl.date+'T00:00:00');
    const daysUntil=Math.ceil((d-now)/(1000*60*60*24));
    if(daysUntil<=7&&daysUntil>=0){
      addEntry(pl.accountId, py.name, pl.amount, daysUntil, d);
    }
  });

  // Build one alert object per account — only if total needed > balance
  const alerts=[];
  Object.values(accMap).forEach(({acc, items})=>{
    if(!acc)return;
    const totalNeeded=items.reduce((s,i)=>s+i.needed, 0);
    if(acc.balance>=totalNeeded)return; // account can cover all — no alert
    const shortfall=totalNeeded-acc.balance;
    const minDays=Math.min(...items.map(i=>i.daysUntil));
    alerts.push({
      severity: minDays<=1?'critical':'warn',
      accId: acc.id,
      accName: acc.name,
      accBalance: acc.balance,
      totalNeeded,
      shortfall,
      items: items.sort((a,b)=>a.daysUntil-b.daysUntil) // soonest first
    });
  });

  // Sort accounts: critical first, then by shortfall descending
  alerts.sort((a,b)=>{
    if(a.severity!==b.severity) return a.severity==='critical'?-1:1;
    return b.shortfall-a.shortfall;
  });

  return alerts;
}

// renderPayableAlerts — minimalist compact banner, one row per account.
// Tappable: tap to expand/collapse detail rows (balance + each debt item).
function renderPayableAlerts(container, alerts){
  if(!alerts||!alerts.length) return '';

  const rows = alerts.map(function(a, idx){
    const isCrit   = a.severity === 'critical';
    const color    = isCrit ? 'var(--rose)' : 'var(--amber)';
    const bannerId = 'py-bal-detail-'+idx;

    // Soonest item timing label
    const soonest   = a.items[0];
    const daysLabel = soonest.daysUntil === 0 ? 'due today'
      : soonest.daysUntil === 1 ? 'due tomorrow'
      : 'due in '+soonest.daysUntil+'d';
    const itemCount  = a.items.length;
    const countLabel = itemCount === 1
      ? esc(soonest.name)
      : itemCount+' debts';

    // Icons
    const accIco   = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0 0 12 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75Z"/></svg>';
    const chevDown = '<svg class="py-bal-chevron" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="color:'+color+';transition:transform .2s;flex-shrink:0"><path d="m19.5 8.25-7.5 7.5-7.5-7.5"/></svg>';

    // Detail rows: balance + each debt item + shortfall total
    let detailRows =
      '<div class="py-bal-detail-row">'+
        '<span style="color:var(--text3);font-size:11px">Account balance</span>'+
        '<span style="font-family:var(--mono);font-weight:700;color:var(--text);font-size:12px">'+fmt(a.accBalance)+'</span>'+
      '</div>';
    a.items.forEach(function(item){
      const tLabel = item.daysUntil === 0 ? 'Today'
        : item.daysUntil === 1 ? 'Tomorrow'
        : 'In '+item.daysUntil+'d';
      detailRows +=
        '<div class="py-bal-detail-row">'+
          '<span class="py-bal-detail-name">'+esc(item.name)+'</span>'+
          '<span class="py-bal-detail-right">'+
            '<span class="py-bal-detail-when" style="color:'+color+'">'+tLabel+'</span>'+
            '<span style="font-family:var(--mono);font-weight:800;color:var(--text);font-size:12px">'+fmt(item.needed)+'</span>'+
          '</span>'+
        '</div>';
    });
    detailRows +=
      '<div class="py-bal-detail-total" style="border-color:'+color+'22">'+
        '<span style="color:var(--text3);font-size:11px;font-weight:700">Short by</span>'+
        '<span style="font-family:var(--mono);font-weight:900;font-size:13px;color:'+color+'">'+fmt(a.shortfall)+'</span>'+
      '</div>';

    return '<div class="py-bal-banner '+(isCrit?'critical':'warn')+'" onclick="_toggleBalAlert(\''+bannerId+'\')" id="'+bannerId+'-wrap">'+
      '<div class="py-bal-summary">'+
        '<span class="py-bal-dot" style="background:'+color+'"></span>'+
        '<span class="py-bal-ico" style="color:'+color+'">'+accIco+'</span>'+
        '<span class="py-bal-acc">'+esc(a.accName)+'</span>'+
        '<span class="py-bal-sep">\u00b7</span>'+
        '<span class="py-bal-info" style="color:'+color+'">'+countLabel+' '+daysLabel+'</span>'+
        '<span class="py-bal-short" style="color:'+color+'">'+fmt(a.shortfall)+' short</span>'+
        chevDown+
      '</div>'+
      '<div class="py-bal-detail" id="'+bannerId+'" style="display:none">'+detailRows+'</div>'+
    '</div>';
  }).join('');

  return '<div class="py-bal-banners">'+rows+'</div>';
}

function _toggleBalAlert(id){
  const detail = document.getElementById(id);
  const wrap   = document.getElementById(id+'-wrap');
  if(!detail||!wrap) return;
  const isOpen = detail.style.display !== 'none';
  detail.style.display = isOpen ? 'none' : 'block';
  const chev = wrap.querySelector('.py-bal-chevron');
  if(chev) chev.style.transform = isOpen ? '' : 'rotate(180deg)';
}

