/* ====================================================
   SWELDO (NET-PAY) CALCULATOR
   Data sources: SSS RA 11199, PhilHealth UHC, TRAIN BIR
   ==================================================== */

// ── State ──────────────────────────────────────────
let sweldoYear = '2025';

// ── SSS Monthly Salary Credit table (2025+)
// Employee share = 5.0% of MSC (RA 11199 schedule)
// We compute MSC from basic pay then apply 5%
function sweldoSSS(monthlyBasic) {
  // MSC brackets: min 4000, max 30000, step 500 above 4000
  // Simplified: clamp basic to MSC range then × 5%
  const minMSC = 4000, maxMSC = 30000;
  let msc = Math.max(minMSC, Math.min(maxMSC, Math.round(monthlyBasic / 500) * 500));
  if (monthlyBasic < 4250) msc = 4000;
  return +(msc * 0.05).toFixed(2);
}

// ── GSIS employee share: 9% of basic
function sweldoGSIS(monthlyBasic) {
  return +(monthlyBasic * 0.09).toFixed(2);
}

// ── PhilHealth: 5% total, employee pays 2.5%, cap at ₱100,000 basic
function sweldoPhilHealth(monthlyBasic) {
  const cap = 100000, rate = 0.025, minContrib = 500;
  const base = Math.min(monthlyBasic, cap);
  return Math.max(minContrib, +(base * rate).toFixed(2));
}

// ── Pag-IBIG: 2% of MFS, capped at ₱200 (MFS max ₱10,000)
function sweldoPagIbig(monthlyBasic) {
  const maxMFS = 10000, rate = 0.02, maxEE = 200;
  const base = Math.min(monthlyBasic, maxMFS);
  return Math.min(maxEE, +(base * rate).toFixed(2));
}

// ── BIR Monthly Withholding Tax (TRAIN Law)
function sweldoBIRTax(taxableIncome) {
  if (taxableIncome <= 0) return 0;
  const brackets = [
    { min: 0,       max: 20833,   base: 0,       rate: 0 },
    { min: 20833,   max: 33332,   base: 0,       rate: 0.20 },
    { min: 33333,   max: 66666,   base: 2500,    rate: 0.25 },
    { min: 66667,   max: 166666,  base: 10833,   rate: 0.30 },
    { min: 166667,  max: 666666,  base: 40833,   rate: 0.32 },
    { min: 666667,  max: Infinity,base: 200833,  rate: 0.35 },
  ];
  for (const b of brackets) {
    if (taxableIncome <= b.max) {
      return +(b.base + (taxableIncome - b.min) * b.rate).toFixed(2);
    }
  }
  return 0;
}

function sweldoBracketLabel(taxableIncome) {
  if (taxableIncome <= 20833) return '0% (₱0–₱20,833)';
  if (taxableIncome <= 33332) return '20% (₱20,833–₱33,332)';
  if (taxableIncome <= 66666) return '25% (₱33,333–₱66,666)';
  if (taxableIncome <= 166666) return '30% (₱66,667–₱166,666)';
  if (taxableIncome <= 666666) return '32% (₱166,667–₱666,666)';
  return '35% (₱666,667+)';
}

// ── Period divisors for prorating monthly → period
const PERIOD_DIVISOR = { monthly: 1, semimonthly: 2, weekly: 4.33333, daily: 21.75 };
const PERIOD_LABEL = { monthly: '/month', semimonthly: '/semi-month', weekly: '/week', daily: '/day' };

// ── Format peso
function pf(n) {
  return '₱' + Math.abs(n).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// ── Employment type change: hide/show fields
function sweldoOnEmpChange() {
  const emp = document.getElementById('sweldo-emp-type').value;
  const sssRow = document.getElementById('sw-res-sss-row');
  const pagibigRow = document.getElementById('sw-res-pagibig-row');
  if (sssRow) {
    sssRow.style.display = emp === 'kasambahay' ? 'none' : '';
    if (document.getElementById('sw-res-sss-label')) {
      document.getElementById('sw-res-sss-label').textContent = emp === 'government' ? 'GSIS (EE 9%)' : 'SSS (EE 5%)';
    }
  }
  if (pagibigRow) {
    pagibigRow.style.display = (emp === 'kasambahay') ? 'none' : '';
  }
}

// ── Main compute
function sweldoCompute() {
  const basic = parseFloat(document.getElementById('sw-basic').value) || 0;
  const taxableAllow = parseFloat(document.getElementById('sw-taxable-allow').value) || 0;
  const nonTaxableAllow = parseFloat(document.getElementById('sw-nontaxable-allow').value) || 0;
  const nightDiff = parseFloat(document.getElementById('sw-nightdiff').value) || 0;
  const overtime = parseFloat(document.getElementById('sw-overtime').value) || 0;
  const emp = document.getElementById('sweldo-emp-type').value;
  const period = document.getElementById('sweldo-period').value;

  if (basic <= 0) {
    // Shake the basic input
    const inp = document.getElementById('sw-basic');
    inp.style.borderColor = 'var(--rose)';
    setTimeout(() => inp.style.borderColor = '', 1500);
    return;
  }

  // Gross
  const gross = basic + taxableAllow + nonTaxableAllow + nightDiff + overtime;

  // Monthly contributions (always computed on monthly basic)
  let sssAmt = 0, philhealthAmt = 0, pagibigAmt = 0;

  if (emp === 'private' || emp === 'selfemployed') {
    sssAmt = sweldoSSS(basic);
    philhealthAmt = sweldoPhilHealth(basic);
    pagibigAmt = sweldoPagIbig(basic);
  } else if (emp === 'government') {
    sssAmt = sweldoGSIS(basic); // GSIS
    philhealthAmt = sweldoPhilHealth(basic);
    pagibigAmt = sweldoPagIbig(basic);
  } else if (emp === 'minwage') {
    sssAmt = sweldoSSS(basic);
    philhealthAmt = sweldoPhilHealth(basic);
    pagibigAmt = sweldoPagIbig(basic);
    // Min wage earners are tax exempt
  } else if (emp === 'kasambahay') {
    // Kasambahay: employer pays all contributions if basic < ₱5,000
    sssAmt = 0; philhealthAmt = 0; pagibigAmt = 0;
  }

  // Taxable income for withholding
  const taxableIncome = Math.max(0, gross - nonTaxableAllow - sssAmt - philhealthAmt - pagibigAmt);

  // Withholding tax
  let tax = 0;
  if (emp !== 'minwage' && emp !== 'kasambahay') {
    tax = sweldoBIRTax(taxableIncome);
  }

  const totalDeductions = sssAmt + philhealthAmt + pagibigAmt + tax;
  const netMonthly = gross - totalDeductions;

  // Period proration
  const div = PERIOD_DIVISOR[period];
  const netPeriod = netMonthly / div;
  const grossPeriod = gross / div;

  // Fill results
  document.getElementById('sw-res-gross').textContent = pf(grossPeriod);
  document.getElementById('sw-res-sss').textContent = '−' + pf(sssAmt / div);
  document.getElementById('sw-res-ph').textContent = '−' + pf(philhealthAmt / div);
  document.getElementById('sw-res-pagibig').textContent = '−' + pf(pagibigAmt / div);
  document.getElementById('sw-res-tax').textContent = '−' + pf(tax / div);
  document.getElementById('sw-res-totaldeduct').textContent = pf(totalDeductions / div);
  document.getElementById('sw-res-net').textContent = pf(netPeriod);
  document.getElementById('sw-res-taxbase').textContent = pf(taxableIncome);
  document.getElementById('sw-res-bracket').textContent = (emp === 'minwage' || emp === 'kasambahay') ? 'Exempt' : sweldoBracketLabel(taxableIncome);

  // Period label
  const netLabel = document.getElementById('sw-net-label');
  const periodNote = document.getElementById('sw-period-note');
  if (period === 'monthly') {
    if (netLabel) netLabel.textContent = 'Take-Home Pay';
    if (periodNote) periodNote.style.display = 'none';
  } else {
    const lbl = { semimonthly: 'Semi-Monthly Take-Home', weekly: 'Weekly Take-Home', daily: 'Daily Take-Home' };
    if (netLabel) netLabel.textContent = lbl[period] || 'Take-Home Pay';
    if (periodNote) {
      periodNote.style.display = '';
      periodNote.textContent = `Monthly gross ${pf(gross)} • Deductions computed on monthly basis`;
    }
  }

  // Show results
  const r = document.getElementById('sweldo-results');
  r.style.display = '';
  sweldoOnEmpChange();
  r.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  // Store last computed net for budget save
  window._sweldoLastNet = netMonthly;
}

// ── Save net pay to budget
function sweldoSaveToBudget() {
  if (!window._sweldoLastNet) return;
  // Find or create an "Income" category in current month budget
  // Use the existing addBudgetCategory or openAddBudgetModal if available
  const amount = Math.round(window._sweldoLastNet * 100) / 100;
  if (typeof openAddTransaction === 'function') {
    // Open add transaction pre-filled as income
    showScreen('transactions');
    setTimeout(() => {
      openAddTransaction();
      setTxType('income', document.querySelector('.type-tab.income'));
      const amtField = document.getElementById('tx-amount') || document.getElementById('amount');
      if (amtField) amtField.value = amount;
      const noteField = document.getElementById('tx-note') || document.getElementById('note');
      if (noteField) noteField.value = 'Net Salary (Sweldo Calc)';
    }, 200);
  } else {
    alert('Net pay ₱' + amount.toLocaleString('en-PH', {minimumFractionDigits:2}) + ' — copy this to your budget/income record.');
  }
}

// ── Toggle rate tables
function sweldoToggleRates() {
  const c = document.getElementById('sweldo-rates-content');
  const txt = document.getElementById('sweldo-rates-arrow-txt');
  const chevron = document.getElementById('sweldo-rates-chevron');
  const card = c ? c.closest('.sweldo-card') : null;
  if (!c) return;
  const isOpen = c.dataset.open === '1';
  if (isOpen) {
    // Close: set explicit height first for smooth animation
    c.style.maxHeight = c.scrollHeight + 'px';
    c.style.overflow = 'hidden';
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        c.style.maxHeight = '0px';
        c.dataset.open = '0';
        if (txt) txt.textContent = 'Show';
        if (chevron) chevron.style.transform = '';
      });
    });
  } else {
    // Open: expand to full scroll height + generous buffer
    c.dataset.open = '1';
    c.style.overflow = 'hidden';
    const targetH = c.scrollHeight + 200;
    c.style.maxHeight = targetH + 'px';
    if (txt) txt.textContent = 'Hide';
    if (chevron) chevron.style.transform = 'rotate(180deg)';
    // After animation, make fully visible and selectable
    setTimeout(() => {
      if (c.dataset.open === '1') {
        c.style.maxHeight = 'none';
        c.style.overflow = 'visible';
      }
    }, 450);
  }
}

// ── Reset
function sweldoReset() {
  ['sw-basic','sw-taxable-allow','sw-nontaxable-allow','sw-nightdiff','sw-overtime'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const yrSel = document.getElementById('sweldo-year-sel');
  if (yrSel) { yrSel.value = '2025'; sweldoYear = '2025'; }
  document.getElementById('sweldo-results').style.display = 'none';
  window._sweldoLastNet = 0;
  document.getElementById('sweldo-scroll').scrollTop = 0;
}

// ============================================================
// ===== PULL-TO-REFRESH (silent — no label) ==================
// ============================================================
(function initPullToRefresh() {
  const THRESHOLD = 70;
  let startY = 0, dy = 0, isPulling = false, isRefreshing = false;

  // Inject the indicator div once into each screen lazily
  function getOrCreateIndicator(screen) {
    let ind = screen.querySelector('.ptr-ind');
    if (!ind) {
      ind = document.createElement('div');
      ind.className = 'ptr-ind';
      ind.style.cssText = 'height:0;overflow:hidden;display:flex;align-items:center;justify-content:center;background:var(--bg);transition:height .18s ease;flex-shrink:0';
      ind.innerHTML = `<div class="ptr-spinner" style="width:28px;height:28px;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .15s"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--blue)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/><path d="M21 3v5h-5"/></svg></div>`;
      const scrollArea = screen.querySelector('.scroll-area');
      if (scrollArea) screen.insertBefore(ind, scrollArea);
      else screen.insertBefore(ind, screen.firstChild);
    }
    return ind;
  }

  function getScrollEl() {
    const screen = document.querySelector('.screen.active');
    if (!screen) return null;
    return screen.querySelector('.scroll-area') || screen;
  }

  function doRefresh(screen) {
    if (isRefreshing) return;
    isRefreshing = true;
    const ind = getOrCreateIndicator(screen);
    // Show spinner spinning
    ind.style.height = '52px';
    const spin = ind.querySelector('.ptr-spinner');
    if (spin) {
      spin.style.opacity = '1';
      spin.querySelector('svg').style.animation = 'ptr-spin .55s linear infinite';
    }
    setTimeout(() => {
      const name = (screen.id || '').replace('screen-', '') || 'home';
      try { showScreen(name); } catch(e) {}
      if (spin) spin.style.opacity = '0';
      ind.style.height = '0';
      isRefreshing = false;
    }, 650);
  }

  document.addEventListener('touchstart', e => {
    if (isRefreshing) return;
    const scrollEl = getScrollEl();
    if (!scrollEl || scrollEl.scrollTop > 2) return;
    startY = e.touches[0].clientY;
    isPulling = true;
    dy = 0;
  }, { passive: true });

  document.addEventListener('touchmove', e => {
    if (!isPulling || isRefreshing) return;
    const scrollEl = getScrollEl();
    if (!scrollEl || scrollEl.scrollTop > 2) { isPulling = false; return; }
    dy = Math.max(0, e.touches[0].clientY - startY);
    const screen = document.querySelector('.screen.active');
    if (!screen || dy < 10) return;
    const ind = getOrCreateIndicator(screen);
    const capped = Math.min(THRESHOLD, dy * 0.5);
    ind.style.transition = 'none';
    ind.style.height = capped + 'px';
    const spin = ind.querySelector('.ptr-spinner svg');
    if (spin) spin.style.transform = `rotate(${Math.min(270, dy * 2)}deg)`;
    const spinner = ind.querySelector('.ptr-spinner');
    if (spinner) spinner.style.opacity = String(Math.min(1, dy / 40));
  }, { passive: true });

  document.addEventListener('touchend', () => {
    if (!isPulling) return;
    isPulling = false;
    const screen = document.querySelector('.screen.active');
    if (dy > THRESHOLD && screen) {
      doRefresh(screen);
    } else if (screen) {
      const ind = screen.querySelector('.ptr-ind');
      if (ind) { ind.style.transition = 'height .2s ease'; ind.style.height = '0'; }
    }
    startY = 0; dy = 0;
  }, { passive: true });
})();

// Inject keyframe for ptr-spin into document head once
(function(){
  if (!document.getElementById('ptr-style')) {
    const s = document.createElement('style');
    s.id = 'ptr-style';
    s.textContent = '@keyframes ptr-spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}';
    document.head.appendChild(s);
  }
})();