function renderIncomeReport(){
  const el=document.getElementById('reports-income-panel');if(!el)return;
  const now=new Date();
  const rp=currentIncomeReportPeriod||'monthly';
  const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  if(rp==='yearly'){
    const currentYear=now.getFullYear();
    const yearlyData=[];
    for(let y=currentYear-4;y<=currentYear;y++){
      const txs=db.transactions.filter(t=>t.type==='income'&&t.date.startsWith(String(y)));
      const total=txs.reduce((s,t)=>s+t.amount,0);
      yearlyData.push({year:y,total,txs});
    }
    const totalAll=yearlyData.reduce((s,y)=>s+y.total,0);
    const withData=yearlyData.filter(y=>y.total>0);
    const avgYearly=withData.length?totalAll/withData.length:0;
    const bestYear=yearlyData.reduce((a,b)=>b.total>a.total?b:a,yearlyData[0]);
    const allCatMap={};
    db.transactions.filter(t=>t.type==='income').forEach(t=>{allCatMap[t.category]=(allCatMap[t.category]||0)+t.amount;});
    const catList=Object.entries(allCatMap).sort((a,b)=>b[1]-a[1]);
    const totalIncome=Object.values(allCatMap).reduce((s,v)=>s+v,0);
    const maxCat=catList[0]?.[1]||1;

    const catRows=catList.length?catList.map((c,i)=>{
      const emoji=c[0].match(/^\S+/)?.[0]||'💰';
      const label=c[0].replace(/^\S+\s/,'');
      const col=COLOR_PALETTE[i%COLOR_PALETTE.length];
      const pct=totalIncome>0?(c[1]/totalIncome*100).toFixed(0):0;
      return `<div class="rpt-cat-row">
        <div class="rpt-cat-icon" style="background:${col}1a;font-size:17px">${emoji}</div>
        <div style="flex:1;min-width:0">
          <div class="rpt-cat-name">${label}</div>
          <div class="rpt-cat-track" style="margin-top:5px"><div class="rpt-cat-fill" style="width:${(c[1]/maxCat*100).toFixed(0)}%;background:${col}"></div></div>
        </div>
        <div class="rpt-cat-pct">${pct}%</div>
        <div class="rpt-cat-amt">${fmt(c[1])}</div>
      </div>`;}).join(''):`<div style="padding:16px;text-align:center;color:var(--text3);font-size:12px">No income recorded</div>`;

    el.innerHTML=`
    <div class="rpt-stat-grid">
      <div class="rpt-stat-card" style="--rsc-glow:rgba(16,185,129,.1)">
        <div class="rpt-stat-icon" style="background:rgba(16,185,129,.12)"><svg width="16" height="16" fill="none" stroke="#10B981" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 18 9 11.25l4.306 4.305a11.95 11.95 0 0 1 5.814-5.519l2.74-1.22m0 0-5.94-2.28m5.94 2.28-2.28 5.941"/></svg></div>
        <div class="rpt-stat-val" style="color:var(--emerald)">${fmt(totalAll)}</div>
        <div class="rpt-stat-label">All-Time</div>
        <div class="rpt-stat-sub">Total income</div>
      </div>
      <div class="rpt-stat-card" style="--rsc-glow:rgba(59,130,246,.1)">
        <div class="rpt-stat-icon" style="background:rgba(59,130,246,.12)"><svg width="16" height="16" fill="none" stroke="#3B82F6" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"/></svg></div>
        <div class="rpt-stat-val" style="color:var(--blue)">${fmt(avgYearly)}</div>
        <div class="rpt-stat-label">Avg / Year</div>
        <div class="rpt-stat-sub">Best: ${bestYear.year}</div>
      </div>
    </div>
    <div class="rpt-card">
      <div class="rpt-card-hdr"><div class="rpt-card-ico" style="background:rgba(16,185,129,.12)"><svg width="16" height="16" fill="none" stroke="#10B981" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z"/></svg></div><div class="rpt-card-title">Yearly Income</div></div>
      <div class="rpt-card-body"><div class="rpt-chart-wrap"><canvas id="income-bar-chart"></canvas></div></div>
    </div>
    <div class="rpt-card">
      <div class="rpt-card-hdr"><div class="rpt-card-ico" style="background:rgba(245,158,11,.12)"><svg width="16" height="16" fill="none" stroke="#F59E0B" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M10.5 6a7.5 7.5 0 1 0 7.5 7.5h-7.5V6Z"/><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 10.5H21A7.5 7.5 0 0 0 13.5 3v7.5Z"/></svg></div><div class="rpt-card-title">Income by Source</div></div>
      <div class="rpt-card-body">
        <div class="rpt-chart-wrap"><canvas id="income-pie-chart"></canvas></div>
        <div style="margin-top:8px">${catRows}</div>
      </div>
    </div>
    <div class="rpt-card">
      <div class="rpt-card-hdr"><div class="rpt-card-ico" style="background:rgba(124,131,253,.12)"><svg width="16" height="16" fill="none" stroke="#7C83FD" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3.375 19.5h17.25m-17.25 0a1.125 1.125 0 0 1-1.125-1.125M3.375 19.5h1.5C5.496 19.5 6 18.996 6 18.375m-3.75.125L3.375 10.5m0 0h.375M3.375 10.5h13.5M3.375 10.5 3 8.25M3 8.25h18M3 8.25 3.375 10.5m17.25 9h-1.5C18.504 19.5 18 18.996 18 18.375m3.75.125L20.625 10.5m0 0H20.25M20.625 10.5l.375-2.25M6 18.375v-7.875m5.25 7.875v-7.875m5.25 7.875v-7.875"/></svg></div><div class="rpt-card-title">Year-by-Year</div></div>
      <div class="rpt-card-body" style="padding-top:4px">
        <table class="rpt-table"><thead><tr><th>Year</th><th>Total</th><th>Transactions</th></tr></thead><tbody>
        ${yearlyData.map(yd=>`<tr class="${yd.year===currentYear?'rpt-cur':''}"><td>${yd.year}${yd.year===currentYear?' ◀':''}</td><td style="color:${yd.total>0?'var(--emerald)':'var(--text3)'}">${yd.total>0?fmt(yd.total):'—'}</td><td style="color:var(--text3)">${yd.txs.length||'—'}</td></tr>`).join('')}
        </tbody></table>
      </div>
    </div>`;
    const ctx=document.getElementById('income-bar-chart');
    if(ctx){
      const incData=yearlyData.map(y=>y.total);
      if(window.incomeBarChart)window.incomeBarChart.destroy();
      const tc=getThemeColors();
      window.incomeBarChart=new Chart(ctx,{type:'bar',data:{labels:yearlyData.map(y=>String(y.year)),datasets:[{label:'Income',data:incData,backgroundColor:incData.map(v=>v>0?'rgba(16,185,129,0.75)':'rgba(16,185,129,0.12)'),borderRadius:8,borderColor:incData.map(v=>v>0?'rgba(16,185,129,1)':'transparent'),borderWidth:1}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{ticks:{color:tc.text3,font:{size:9}},grid:{color:tc.border}},y:{ticks:{color:tc.text3,font:{size:10},callback:v=>getCurrency()+v},grid:{color:tc.border}}}}});
    }
    const piCtx=document.getElementById('income-pie-chart');
    if(piCtx&&catList.length){
      if(window.incomePieChart)window.incomePieChart.destroy();
      const tc=getThemeColors();
      window.incomePieChart=new Chart(piCtx,{type:'doughnut',data:{labels:catList.map(([c])=>c.replace(/^\S+\s/,'')),datasets:[{data:catList.map(([,v])=>v),backgroundColor:COLOR_PALETTE.slice(0,catList.length),borderWidth:2,borderColor:tc.card,hoverOffset:6}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'bottom',labels:{color:tc.text2,font:{size:9},boxWidth:10,padding:8}}}}});
    }
    return;
  }

  // Monthly view
  const year=now.getFullYear();
  const monthlyData=months.map((m,i)=>{
    const ms=`${year}-${String(i+1).padStart(2,'0')}-01`;
    const me=localMonthEnd(year,i);
    const txs=db.transactions.filter(t=>t.type==='income'&&t.date>=ms&&t.date<=me);
    const total=txs.reduce((s,t)=>s+t.amount,0);
    return{month:m,total,txs};
  });
  const totalIncome=monthlyData.reduce((s,m)=>s+m.total,0);
  const avgMonthly=totalIncome/12;
  const bestMonth=monthlyData.reduce((a,b)=>b.total>a.total?b:a,monthlyData[0]);
  const allCatMap={};
  db.transactions.filter(t=>t.type==='income'&&t.date.startsWith(String(year))).forEach(t=>{allCatMap[t.category]=(allCatMap[t.category]||0)+t.amount;});
  const catList=Object.entries(allCatMap).sort((a,b)=>b[1]-a[1]);
  const maxCat=catList[0]?.[1]||1;
  const catRows=catList.length?catList.map((c,i)=>{
    const emoji=c[0].match(/^\S+/)?.[0]||'💰';
    const label=c[0].replace(/^\S+\s/,'');
    const col=COLOR_PALETTE[i%COLOR_PALETTE.length];
    const pct=totalIncome>0?(c[1]/totalIncome*100).toFixed(0):0;
    return `<div class="rpt-cat-row">
      <div class="rpt-cat-icon" style="background:${col}1a;font-size:17px">${emoji}</div>
      <div style="flex:1;min-width:0">
        <div class="rpt-cat-name">${label}</div>
        <div class="rpt-cat-track" style="margin-top:5px"><div class="rpt-cat-fill" style="width:${(c[1]/maxCat*100).toFixed(0)}%;background:${col}"></div></div>
      </div>
      <div class="rpt-cat-pct">${pct}%</div>
      <div class="rpt-cat-amt">${fmt(c[1])}</div>
    </div>`;}).join(''):`<div style="padding:16px;text-align:center;color:var(--text3);font-size:12px">No income recorded yet</div>`;

  el.innerHTML=`
  <div class="rpt-stat-grid">
    <div class="rpt-stat-card" style="--rsc-glow:rgba(16,185,129,.1)">
      <div class="rpt-stat-icon" style="background:rgba(16,185,129,.12)"><svg width="16" height="16" fill="none" stroke="#10B981" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 18 9 11.25l4.306 4.305a11.95 11.95 0 0 1 5.814-5.519l2.74-1.22m0 0-5.94-2.28m5.94 2.28-2.28 5.941"/></svg></div>
      <div class="rpt-stat-val" style="color:var(--emerald)">${fmt(totalIncome)}</div>
      <div class="rpt-stat-label">Total ${year}</div>
      <div class="rpt-stat-sub">${monthlyData.filter(m=>m.total>0).length} active months</div>
    </div>
    <div class="rpt-stat-card" style="--rsc-glow:rgba(59,130,246,.1)">
      <div class="rpt-stat-icon" style="background:rgba(59,130,246,.12)"><svg width="16" height="16" fill="none" stroke="#3B82F6" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"/></svg></div>
      <div class="rpt-stat-val" style="color:var(--blue)">${fmt(avgMonthly)}</div>
      <div class="rpt-stat-label">Avg / Month</div>
      <div class="rpt-stat-sub">Best: ${bestMonth.month}</div>
    </div>
  </div>
  <div class="rpt-card">
    <div class="rpt-card-hdr"><div class="rpt-card-ico" style="background:rgba(16,185,129,.12)"><svg width="16" height="16" fill="none" stroke="#10B981" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z"/></svg></div><div class="rpt-card-title">Monthly Income — ${year}</div></div>
    <div class="rpt-card-body"><div class="rpt-chart-wrap"><canvas id="income-bar-chart"></canvas></div></div>
  </div>
  <div class="rpt-card">
    <div class="rpt-card-hdr"><div class="rpt-card-ico" style="background:rgba(245,158,11,.12)"><svg width="16" height="16" fill="none" stroke="#F59E0B" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M10.5 6a7.5 7.5 0 1 0 7.5 7.5h-7.5V6Z"/><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 10.5H21A7.5 7.5 0 0 0 13.5 3v7.5Z"/></svg></div><div class="rpt-card-title">Income by Source</div></div>
    <div class="rpt-card-body">
      <div class="rpt-chart-wrap"><canvas id="income-pie-chart"></canvas></div>
      <div style="margin-top:8px">${catRows}</div>
    </div>
  </div>
  <div class="rpt-card">
    <div class="rpt-card-hdr"><div class="rpt-card-ico" style="background:rgba(124,131,253,.12)"><svg width="16" height="16" fill="none" stroke="#7C83FD" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"/></svg></div><div class="rpt-card-title">Month-by-Month</div></div>
    <div class="rpt-card-body" style="padding-top:4px">
      <table class="rpt-table"><thead><tr><th>Month</th><th>Total</th><th>Txns</th><th>vs Avg</th></tr></thead><tbody>
      ${monthlyData.map(md=>{
        const diff=md.total-avgMonthly;
        const isNow=md.month===months[now.getMonth()];
        return `<tr class="${isNow?'rpt-cur':''}"><td>${md.month}${isNow?' ◀':''}</td><td style="color:${md.total>0?'var(--emerald)':'var(--text3)'}">${md.total>0?fmt(md.total):'—'}</td><td style="color:var(--text3)">${md.txs.length||'—'}</td><td style="color:${diff>=0?'var(--emerald)':'var(--rose)'}">${md.total>0?(diff>0?'+':'')+fmt(Math.abs(diff)):'—'}</td></tr>`;
      }).join('')}
      </tbody></table>
    </div>
  </div>`;
  const ctx=document.getElementById('income-bar-chart');
  if(ctx){
    const incData=monthlyData.map(m=>m.total);
    if(window.incomeBarChart){window.incomeBarChart.destroy();window.incomeBarChart=null;}
    const tc=getThemeColors();
    const INC_COLOR='#10B981';

    /* ── Custom draw-along plugin (mirrors CF chart animation) ── */
    const incDrawPlugin={
      id:'incLiveDraw',
      afterDraw(chart){
        const ds=chart.data.datasets[0];
        const meta=chart.getDatasetMeta(0);
        if(!meta||!meta.data.length)return;
        const progress=chart._incProgress||0;
        if(progress<=0)return;
        const totalPts=meta.data.length;
        const visibleF=progress*(totalPts-1);
        const fullIdx=Math.floor(visibleF);
        const frac=visibleF-fullIdx;
        const c2=chart.ctx;
        const{chartArea}=chart;

        // Last month index that actually has data — never draw past it
        const lastActiveIdx=ds.data.reduce((last,v,i)=>v!==null&&v>0?i:last,-1);
        if(lastActiveIdx<0)return; // no data at all — skip drawing

        // Clamp fullIdx and frac to lastActiveIdx
        const clampedFull=Math.min(fullIdx,lastActiveIdx);
        const clampedFrac=fullIdx>=lastActiveIdx?0:frac;

        // Interpolated tip position — never crosses into null territory
        const getTip=()=>{
          if(clampedFull>=lastActiveIdx)return{x:meta.data[lastActiveIdx].x,y:meta.data[lastActiveIdx].y,val:ds.data[lastActiveIdx]||0};
          const a=meta.data[clampedFull],b=meta.data[clampedFull+1];
          const va=ds.data[clampedFull]||0,vb=ds.data[clampedFull+1]||0;
          return{x:a.x+(b.x-a.x)*clampedFrac,y:a.y+(b.y-a.y)*clampedFrac,val:va+(vb-va)*clampedFrac};
        };
        const tip=getTip();

        /* 1 — Gradient fill under visible line */
        c2.save();
        c2.beginPath();
        c2.moveTo(meta.data[0].x,chartArea.bottom);
        c2.lineTo(meta.data[0].x,meta.data[0].y);
        for(let i=1;i<=clampedFull&&i<totalPts;i++){
          const p=meta.data[i-1],q=meta.data[i],cx2=(p.x+q.x)/2;
          if(ds.data[i]!==null&&ds.data[i-1]!==null)
            c2.bezierCurveTo(cx2,p.y,cx2,q.y,q.x,q.y);
          else c2.moveTo(q.x,q.y);
        }
        if(clampedFull<lastActiveIdx&&clampedFrac>0&&ds.data[clampedFull]!==null){
          const p=meta.data[clampedFull],cx2=(p.x+tip.x)/2;
          c2.bezierCurveTo(cx2,p.y,cx2,tip.y,tip.x,tip.y);
        }
        c2.lineTo(tip.x,chartArea.bottom);
        c2.closePath();
        const fillGrad=c2.createLinearGradient(0,chartArea.top,0,chartArea.bottom);
        fillGrad.addColorStop(0,INC_COLOR+'55');
        fillGrad.addColorStop(0.55,INC_COLOR+'18');
        fillGrad.addColorStop(1,INC_COLOR+'00');
        c2.fillStyle=fillGrad;
        c2.fill();
        c2.restore();

        /* 2 — Emerald line segments */
        c2.save();
        c2.lineWidth=2.5;c2.lineCap='round';c2.lineJoin='round';
        c2.strokeStyle=INC_COLOR;
        for(let i=1;i<=clampedFull&&i<totalPts;i++){
          if(ds.data[i]===null||ds.data[i-1]===null)continue;
          const p=meta.data[i-1],q=meta.data[i],cx2=(p.x+q.x)/2;
          c2.beginPath();c2.moveTo(p.x,p.y);
          c2.bezierCurveTo(cx2,p.y,cx2,q.y,q.x,q.y);
          c2.stroke();
        }
        if(clampedFull<lastActiveIdx&&clampedFrac>0&&ds.data[clampedFull]!==null){
          const p=meta.data[clampedFull],cx2=(p.x+tip.x)/2;
          c2.beginPath();c2.moveTo(p.x,p.y);
          c2.bezierCurveTo(cx2,p.y,cx2,tip.y,tip.x,tip.y);
          c2.stroke();
        }
        c2.restore();

        /* 3 — Glowing moving dot at tip */
        if(tip.val>0){
          c2.save();
          const glow=c2.createRadialGradient(tip.x,tip.y,1,tip.x,tip.y,16);
          glow.addColorStop(0,INC_COLOR+'bb');glow.addColorStop(1,INC_COLOR+'00');
          c2.fillStyle=glow;
          c2.beginPath();c2.arc(tip.x,tip.y,16,0,Math.PI*2);c2.fill();
          c2.fillStyle=INC_COLOR;
          c2.beginPath();c2.arc(tip.x,tip.y,5,0,Math.PI*2);c2.fill();
          c2.fillStyle='#fff';
          c2.beginPath();c2.arc(tip.x,tip.y,2,0,Math.PI*2);c2.fill();
          c2.restore();
        }
      }
    };

    window.incomeBarChart=new Chart(ctx,{
      type:'line',
      data:{labels:months,datasets:[{
        label:'Income',
        data:incData.map(v=>v>0?v:null),
        borderColor:'transparent',
        backgroundColor:'transparent',
        fill:false,
        tension:0.42,
        pointRadius:0,
        pointHoverRadius:7,
        pointBackgroundColor:INC_COLOR,
        pointBorderColor:'#fff',
        pointBorderWidth:2,
        borderWidth:0,
        spanGaps:false
      }]},
      plugins:[incDrawPlugin],
      options:{
        responsive:true,maintainAspectRatio:false,
        interaction:{intersect:false,mode:'index'},
        animation:{duration:0},
        plugins:{
          legend:{display:false},
          tooltip:{
            backgroundColor:'rgba(15,21,34,0.97)',
            borderColor:INC_COLOR+'44',borderWidth:1,
            titleColor:tc.text2,bodyColor:tc.text3,padding:10,
            callbacks:{label:c=>' '+fmt(c.raw||0)}
          }
        },
        scales:{
          x:{ticks:{color:tc.text3,font:{size:9}},grid:{color:tc.border}},
          y:{ticks:{color:tc.text3,font:{size:10},callback:v=>{if(v>=1000)return getCurrency()+(v/1000).toFixed(0)+'K';return getCurrency()+v;}},grid:{color:tc.border},beginAtZero:true}
        }
      }
    });

    /* ── Drive the draw-along: ease-in-out-cubic, 1.4s ── */
    window.incomeBarChart._incProgress=0;
    window.incomeBarChart.update('none');
    const INC_DUR=1400;
    const incEase=t=>t<0.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
    const incStart=performance.now();
    // Finish when the tip reaches the last active month (not Dec)
    const incLastActive=incData.reduce((last,v,i)=>v>0?i:last,-1);
    const incTotalPts=12; // always 12 months
    const incTargetProgress=incLastActive>=0?(incLastActive/(incTotalPts-1)):1;
    function animateInc(now){
      if(!window.incomeBarChart)return;
      const raw=Math.min(1,(now-incStart)/INC_DUR);
      // Map 0→1 animation to 0→incTargetProgress so we stop at last active month
      window.incomeBarChart._incProgress=incEase(raw)*incTargetProgress;
      window.incomeBarChart.update('none');
      if(raw<1){requestAnimationFrame(animateInc);}
      else{
        window.incomeBarChart._incProgress=incTargetProgress;
        window.incomeBarChart.data.datasets[0].pointRadius=incData.map(v=>v>0?5:0);
        window.incomeBarChart.update('none');
      }
    }
    requestAnimationFrame(()=>requestAnimationFrame(animateInc));
  }
  const piCtx=document.getElementById('income-pie-chart');
  if(piCtx&&catList.length){
    if(window.incomePieChart)window.incomePieChart.destroy();
    const tc=getThemeColors();
    window.incomePieChart=new Chart(piCtx,{type:'doughnut',data:{labels:catList.map(([c])=>c.replace(/^\S+\s/,'')),datasets:[{data:catList.map(([,v])=>v),backgroundColor:COLOR_PALETTE.slice(0,catList.length),borderWidth:2,borderColor:tc.card,hoverOffset:6}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'bottom',labels:{color:tc.text2,font:{size:9},boxWidth:10,padding:8}}}}});
  }
  _animateReportStats('reports-income-panel');
}
function renderBarChart(){
  const ctx=document.getElementById('bar-chart');if(!ctx)return;
  const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const year=new Date().getFullYear();
  const labels=[],incData=[],expData=[];
  for(let m=0;m<12;m++){const s=`${year}-${String(m+1).padStart(2,'0')}-01`;const e=new Date(year,m+1,0).toISOString().split('T')[0];const mt=db.transactions.filter(t=>t.date>=s&&t.date<=e);labels.push(months[m]);incData.push(mt.filter(t=>t.type==='income').reduce((s,t)=>s+t.amount,0));expData.push(mt.filter(t=>t.type==='expense').reduce((s,t)=>s+t.amount,0));}
  if(barChart)barChart.destroy();
  barChart=new Chart(ctx,{type:'bar',data:{labels,datasets:[{label:'Income',data:incData,backgroundColor:'rgba(16,185,129,0.75)',borderRadius:6,borderColor:'rgba(16,185,129,0.9)',borderWidth:1},{label:'Expense',data:expData,backgroundColor:'rgba(225,29,72,0.7)',borderRadius:6,borderColor:'rgba(225,29,72,0.85)',borderWidth:1}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{labels:{color:getThemeColors().text2,font:{size:10}}}},scales:{x:{ticks:{color:getThemeColors().text3,font:{size:9}},grid:{color:getThemeColors().border}},y:{ticks:{color:getThemeColors().text3,font:{size:10},callback:v=>getCurrency()+v},grid:{color:getThemeColors().border}}}}});
}
function renderPieChart(expenseTxs){
  const ctx=document.getElementById('pie-chart');if(!ctx)return;
  const catMap={};expenseTxs.forEach(tx=>{catMap[tx.category]=(catMap[tx.category]||0)+tx.amount;});
  const labels=Object.keys(catMap),data=Object.values(catMap);
  if(pieChart)pieChart.destroy();if(!labels.length)return;
  pieChart=new Chart(ctx,{type:'doughnut',data:{labels,datasets:[{data,backgroundColor:COLOR_PALETTE.slice(0,labels.length),borderWidth:2,borderColor:getThemeColors().card}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}}}});
}

