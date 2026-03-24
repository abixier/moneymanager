// ===== PERIOD =====
function getDateRange(period){
  const d=new Date();let start,end;
  if(period==='daily'){start=end=localDate(d);}
  else if(period==='weekly'){const day=d.getDay();const s=new Date(d);s.setDate(d.getDate()-day);const e=new Date(s);e.setDate(s.getDate()+6);start=localDate(s);end=localDate(e);}
  else if(period==='monthly'){const y=d.getFullYear(),m=d.getMonth();start=localDate(new Date(y,m,1));end=localMonthEnd(y,m);}
  else{const y=d.getFullYear();start=`${y}-01-01`;end=`${y}-12-31`;}
  return{start,end};
}
function filterByPeriod(arr,period){const{start,end}=getDateRange(period);return arr.filter(t=>t.date>=start&&t.date<=end);}


// ============================================================
// ===== ROLLUP ANIMATION UTILITIES ===========================
// ============================================================
function _parseAmount(str) {
  const neg = str.includes('-');
  const num = parseFloat(str.replace(/[^0-9.]/g, '')) || 0;
  return neg ? -num : num;
}

function _animateCounter(el, targetStr, duration) {
  if (!el) return;
  if (el.querySelector && el.querySelector('.hidden-amount')) return;
  const target = _parseAmount(targetStr);
  const abs = Math.abs(target);
  const sign = target < 0 ? '-' : '';
  const sym = targetStr.match(/[₱$€£¥₩]/) ? targetStr.match(/[₱$€£¥₩]/)[0] : '';
  const STEPS = 22;
  const frames = [];
  for (let i = 0; i <= STEPS; i++) {
    const p = i / STEPS;
    const ease = 1 - Math.pow(1 - p, 4);
    let val = abs * ease;
    if (p < 0.85) {
      const mag = abs > 10000 ? 100 : abs > 1000 ? 10 : 1;
      val = Math.round(val / mag) * mag;
    } else {
      val = Math.round(val * 100) / 100;
    }
    frames.push(val);
  }
  const unique = frames.filter((v, i) => i === 0 || v !== frames[i - 1]);
  let fi = 0;
  const startTime = performance.now();
  const stepDur = duration / unique.length;
  function tick(now) {
    const elapsed = now - startTime;
    const targetIdx = Math.min(unique.length - 1, Math.floor(elapsed / stepDur));
    if (targetIdx > fi) {
      fi = targetIdx;
      if (fi < unique.length - 1) {
        const formatted = sym + sign + unique[fi].toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
        el.textContent = formatted;
      }
    }
    if (fi < unique.length - 1) {
      requestAnimationFrame(tick);
    } else {
      el.textContent = targetStr;
    }
  }
  requestAnimationFrame(tick);
}

function _animateReportStats(panelId) {
  requestAnimationFrame(() => {
    const panel = document.getElementById(panelId);
    if (!panel) return;
    panel.querySelectorAll('.rpt-stat-val').forEach((el, i) => {
      const val = el.textContent?.trim();
      if (!val || val === '—' || val === '₱0' || val === '₱0.00') return;
      if (el.querySelector?.('.hidden-amount')) return;
      setTimeout(() => _animateCounter(el, val, 750), i * 80);
    });
    const cfHero = panel.querySelector('.rpt-cf-amount');
    if (cfHero) {
      const val = cfHero.textContent?.trim();
      if (val && val !== '₱0') setTimeout(() => _animateCounter(cfHero, val, 900), 0);
    }
  });
}

function openCalLegend() { openModal('modal-cal-legend'); }

function togglePrivacyCollapse() {
  const body    = document.getElementById('privacy-collapse-body');
  const chevron = document.getElementById('privacy-chevron');
  if (!body) return;
  const isOpen = body.style.display !== 'none';
  body.style.display = isOpen ? 'none' : '';
  if (chevron) chevron.style.transform = isOpen ? '' : 'rotate(90deg)';
}