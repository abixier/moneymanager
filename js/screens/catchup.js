// ===== CATCH-UP / OVERDUE PAYMENT =====
let catchupPayableId = null;

/**
 * Calculate how many days overdue a payable is
 * based on the oldest unpaid past-due schedule entry.
 */
function getOverdueDays(py) {
  const schedule = generatePayableSchedule(py);
  const overdue = schedule.filter(s => s.status === 'overdue');
  if (!overdue.length) return 0;
  const oldest = overdue[0];
  const diff = Math.ceil((new Date() - new Date(oldest.date + 'T00:00:00')) / (1000 * 60 * 60 * 24));
  return Math.max(0, diff);
}

function openCatchupPayable(id) {
  const py = db.payables.find(p => p.id === id); if (!py) return;
  catchupPayableId = id;
  const schedule = generatePayableSchedule(py);
  const overdueEntries = schedule.filter(s => s.status === 'overdue');
  const overdueDays = getOverdueDays(py);
  const overdueTotal = overdueEntries.reduce((s, e) => s + e.amount, 0);
  const color = PAYABLE_COLORS[py.type] || 'var(--text2)';

  document.getElementById('catchup-payable-detail').innerHTML = `<div class="card-sm" style="text-align:center">
    <div style="font-size:13px;font-weight:700">${esc(py.name)}</div>
    <div style="font-family:var(--mono);font-size:18px;font-weight:700;color:${color};margin-top:4px">${fmt(py.remaining)} remaining</div>
    <div style="font-size:11px;color:var(--text3);margin-top:4px">${overdueEntries.length} overdue installment${overdueEntries.length > 1 ? 's' : ''}</div>
  </div>`;

  document.getElementById('catchup-overdue-info').innerHTML =
    `⏰ This payable is overdue by <strong>${overdueDays} day${overdueDays !== 1 ? 's' : ''}</strong>.<br>
     <strong>Overdue installments:</strong><br>
     ${overdueEntries.map(e => `• ${e.label || fmtDate(e.date)} — ${fmt(e.amount)}`).join('<br>')}<br>
     <strong>Suggested catch-up: ${fmt(overdueTotal)}</strong> — add late fee below if any.`;

  document.getElementById('catchup-amount').value = overdueTotal > 0 ? overdueTotal.toFixed(2) : '';
  document.getElementById('catchup-late-fee').value = '0';
  document.getElementById('catchup-date').value = today();
  document.getElementById('catchup-notes').value = '';
  document.getElementById('catchup-preview').style.display = 'none';

  const opts = db.accounts.map(a => `<option value="${a.id}"${a.id === py.linkedAccount ? ' selected' : ''}>${ACC_ICONS[a.type]} ${esc(a.name)} (${fmt(a.balance)})</option>`).join('') || '<option value="">No accounts</option>';
  document.getElementById('catchup-from-account').innerHTML = opts;
  openModal('modal-catchup-payable');
  updateCatchupPreview();
}

function updateCatchupPreview() {
  const amount = parseFloat(document.getElementById('catchup-amount').value) || 0;
  const lateFee = parseFloat(document.getElementById('catchup-late-fee').value) || 0;
  const total = amount + lateFee;
  const prev = document.getElementById('catchup-preview');
  if (amount > 0) {
    prev.style.display = 'block';
    prev.innerHTML = `💰 Paying <strong>${fmt(total)}</strong> today${lateFee > 0 ? ` (includes <strong>${fmt(lateFee)}</strong> late fee as separate record)` : ''}`;
  } else {
    prev.style.display = 'none';
  }
}

function executeCatchupPayment() {
  const py = db.payables.find(p => p.id === catchupPayableId); if (!py) return;
  const catchupAmount = parseFloat(document.getElementById('catchup-amount').value) || 0;
  const lateFee = parseFloat(document.getElementById('catchup-late-fee').value) || 0;
  const accId = document.getElementById('catchup-from-account').value;
  const payDate = document.getElementById('catchup-date').value || today();
  const notes = document.getElementById('catchup-notes').value.trim();

  if (catchupAmount <= 0) { showToast('Please enter a catch-up amount', 'error'); return; }
  const acc = db.accounts.find(a => a.id === accId);
  const totalOut = catchupAmount + lateFee;
  if (acc && totalOut > acc.balance) { showToast(`❌ Insufficient balance! ${esc(acc.name)} has ${fmt(acc.balance)}`, 'error'); return; }

  // Identify which overdue installments are covered
  const schedule = generatePayableSchedule(py);
  const overdueEntries = schedule.filter(s => s.status === 'overdue');
  let covered = [];
  let principal = catchupAmount;
  for (const entry of overdueEntries) {
    if (principal <= 0) break;
    covered.push(entry);
    principal -= entry.amount;
  }
  const coveredLabels = covered.map(e => e.label || fmtDate(e.date));

  // Deduct from account
  if (acc) acc.balance -= totalOut;

  // Update payable principal
  py.paidAmount = (py.paidAmount || 0) + catchupAmount;
  py.remaining = Math.max(0, py.totalAmount - py.paidAmount);
  if (py.remaining <= 0) py.status = 'paid';
  if (!py.payments) py.payments = [];
  // ⚠️  IMPORTANT: use the FIRST OVERDUE due-date as the payment reference date
  // so that generatePayableSchedule correctly maps this payment to the right months.
  const firstOverdueDueDate = covered.length > 0 ? covered[0].date : payDate;
  py.payments.push({
    id: uid(),
    amount: catchupAmount,
    lateFee,
    accountId: accId,
    date: firstOverdueDueDate,   // anchor to first overdue due date for schedule engine
    actualDate: payDate,          // when money was actually paid
    ref: 'catch-up',
    notes,
    months: Math.max(1, covered.length),  // number of installments covered
    createdAt: Date.now(),
    type: 'catchup'
  });

  // Mark covered overdue planned entries as completed
  covered.forEach(entry => {
    const monthStr = entry.date.substring(0, 7);
    const pl = db.planned.find(p => p.payableId === py.id && p.status === 'pending' && p.date.startsWith(monthStr));
    if (pl) { pl.status = 'completed'; pl.completedAt = Date.now(); pl.completedNote = `Catch-up payment on ${payDate}`; }
  });

  // Build description mentioning covered months
  const covDesc = coveredLabels.length ? ` — covered: ${coveredLabels.join(' & ')}` : '';
  const txDesc = `Catch-up Payment: ${esc(py.name)}${covDesc}${notes ? ' (' + notes + ')' : ''}`;

  // Create main catch-up transaction
  const tx = { id: uid(), type: 'expense', amount: catchupAmount, category: '💰 Bills', accountId: accId, date: payDate, ref: 'catch-up', desc: txDesc, receipt: null, createdAt: Date.now(), payableId: py.id };
  db.transactions.unshift(tx);

  // Create separate late fee transaction if applicable
  if (lateFee > 0) {
    const feeTx = { id: uid(), type: 'expense', amount: lateFee, category: '💳 Fees', accountId: accId, date: payDate, ref: 'late-fee', desc: `Late Fee: ${esc(py.name)}`, receipt: null, createdAt: Date.now(), payableId: py.id };
    db.transactions.unshift(feeTx);
    addLog('created', `Late fee: ${esc(py.name)} ${fmt(lateFee)}`, feeTx.id, 'transaction');
  }
  addLog('created', `Catch-up payment: ${esc(py.name)} ${fmt(catchupAmount)}`, tx.id, 'payable');

  saveDB(); closeModal('modal-catchup-payable');

  // Toast message
  let msg = covered.length === 1
    ? `✅ Marked ${coveredLabels[0]} installment as paid. Great job catching up!`
    : `✅ Marked ${coveredLabels.join(' & ')} installments as paid. Great job catching up!`;
  if (py.status === 'paid') msg = `🎉 ${esc(py.name)} is now FULLY PAID!`;
  showToast(msg, 'success');

  catchupPayableId = null; renderPayables(); renderHome(); updatePayablesBadge();
}

// Schedule payment
function openSchedulePayable(id) {
  const py = db.payables.find(p => p.id === id); if (!py) return;
  schedulingPayableId = id;
  const tc = PAYABLE_COLORS[py.type] || 'var(--text)';
  document.getElementById('schedule-payable-detail').innerHTML = `<div class="card-sm" style="text-align:center"><div style="font-size:13px;font-weight:700">${esc(py.name)}</div><div style="font-family:var(--mono);font-size:16px;color:${tc};margin-top:4px">${fmt(py.remaining)} remaining</div></div>`;
  // Suggest next due date
  if (py.dueDay) { const d = new Date(); d.setDate(py.dueDay); if (d < new Date()) d.setMonth(d.getMonth() + 1); document.getElementById('sched-date').value = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  else document.getElementById('sched-date').value = today();
  document.getElementById('sched-amount').value = py.monthlyPayment || '';
  document.getElementById('sched-notes').value = '';
  document.getElementById('sched-balance-warning').style.display = 'none';
  // Populate account dropdown
  const opts = db.accounts.map(a => `<option value="${a.id}"${a.id === py.linkedAccount ? ' selected' : ''}>${ACC_ICONS[a.type]} ${esc(a.name)} (${fmt(a.balance)})</option>`).join('') || '<option value="">No accounts</option>';
  document.getElementById('sched-account').innerHTML = opts;
  openModal('modal-schedule-payable');
  setTimeout(checkSchedBalance, 100);
}
function checkSchedBalance() {
  const py = db.payables.find(p => p.id === schedulingPayableId); if (!py) return;
  const amount = parseFloat(document.getElementById('sched-amount').value) || 0;
  const accId = document.getElementById('sched-account').value;
  const acc = db.accounts.find(a => a.id === accId);
  const warn = document.getElementById('sched-balance-warning');
  if (acc && amount > 0 && acc.balance < amount) {
    warn.style.display = 'block';
    warn.textContent = `⚠️ Heads up! ${esc(acc.name)} only has ${fmt(acc.balance)} — not enough for this payment of ${fmt(amount)}. You'll be reminded to top up before the scheduled date.`;
  } else { warn.style.display = 'none'; }
}
function executeSchedulePayable() {
  const py = db.payables.find(p => p.id === schedulingPayableId); if (!py) return;
  const date = document.getElementById('sched-date').value;
  const amount = parseFloat(document.getElementById('sched-amount').value) || py.monthlyPayment || 0;
  const notes = document.getElementById('sched-notes').value.trim();
  const selAccId = document.getElementById('sched-account').value;
  if (!date) { showToast('Please select a date', 'error'); return; }
  const accId = selAccId || py.linkedAccount || db.accounts[0]?.id;
  const acc = db.accounts.find(a => a.id === accId);
  const pl = { id: uid(), type: 'expense', amount, category: '💰 Bills', accountId: accId, date, ref: '', desc: `Scheduled: ${esc(py.name)}${notes ? ' — ' + notes : ''}`, status: 'pending', originalDate: date, createdAt: Date.now(), payableId: py.id };
  db.planned.push(pl);
  addLog('created', `Scheduled payable payment: ${esc(py.name)} ${fmt(amount)} on ${fmtDate(date)}`, py.id, 'payable');
  saveDB(); closeModal('modal-schedule-payable');
  // Balance check notification
  if (acc && amount > acc.balance) {
    setTimeout(() => showToast(`⚠️ ${esc(acc.name)} balance is low! Top up before ${fmtDate(date)}.`, 'warn'), 400);
  } else {
    showToast('Payment scheduled to calendar! 📅');
  }
  schedulingPayableId = null; updateOverdueBadge(); renderPayables();
}

// Render payables
// ── Payables pagination state ──
let _pyActivePage = 0;
let _pyHistoryPage = 0;
let _pyPaidOffPage = 0;
const PY_ACTIVE_PER_PAGE = 5;
const PY_HISTORY_PER_PAGE = 10;
const PY_PAIDOFF_PER_PAGE = 10;

function _pyChangePage(tab, dir) {
  const active = db.payables.filter(p => p.status === 'active');
  const allPy = db.payables;
  const paid = db.payables.filter(p => p.status === 'paid');
  if (tab === 'active') {
    const total = Math.ceil(active.length / PY_ACTIVE_PER_PAGE);
    _pyActivePage = Math.max(0, Math.min(total - 1, _pyActivePage + dir));
  } else if (tab === 'paid') {
    const total = Math.ceil(paid.length / PY_PAIDOFF_PER_PAGE);
    _pyPaidOffPage = Math.max(0, Math.min(total - 1, _pyPaidOffPage + dir));
  } else {
    const q = (window._pyHistorySearch || '').toLowerCase();
    const f = window._pyHistoryFilter || 'all';
    let filtered = allPy;
    if (q) filtered = filtered.filter(p => p.name.toLowerCase().includes(q));
    if (f === 'paid') filtered = filtered.filter(p => p.status === 'paid');
    if (f === 'unpaid') filtered = filtered.filter(p => p.status !== 'paid');
    const total = Math.ceil(filtered.length / PY_HISTORY_PER_PAGE);
    _pyHistoryPage = Math.max(0, Math.min(total - 1, _pyHistoryPage + dir));
  }
  renderPayables();
}


function _pyPagination(tab, currentPage, totalItems, perPage) {
  const totalPages = Math.ceil(totalItems / perPage);
  if (totalPages <= 1) return '';
  const q = "'";
  return '<div class="py-pagination">' +
    '<button class="py-pg-btn" ' + (currentPage === 0 ? 'disabled' : '') +
    ' onclick="_pyChangePage(' + q + tab + q + ',-1)">' +
    '<svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M15.75 19.5 8.25 12l7.5-7.5"/></svg>' +
    '</button>' +
    '<span class="py-pg-info">' + (currentPage + 1) + ' of ' + totalPages + '</span>' +
    '<button class="py-pg-btn" ' + (currentPage >= totalPages - 1 ? 'disabled' : '') +
    ' onclick="_pyChangePage(' + q + tab + q + ',1)">' +
    '<svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M8.25 4.5l7.5 7.5-7.5 7.5"/></svg>' +
    '</button>' +
    '</div>';
}

function renderPayables() {
  try {
    const container = document.getElementById('payables-content');
    if (!container) { console.warn('payables-content not found'); return; }
    const pyAlerts = checkPayablesBalanceAlerts();
    if (currentPayablesTab === 'active') renderActivePayables(container, pyAlerts);
    else if (currentPayablesTab === 'summary') renderPayablesSummary(container);
    else if (currentPayablesTab === 'history') renderPayablesHistory(container);
    else renderPaidPayables(container);
  } catch (err) {
    const c = document.getElementById('payables-content');
    if (c) c.innerHTML = `<div class="empty"><div class="empty-icon">⚠️</div><p>Error loading payables.<br><small style="color:var(--text3)">${err.message}</small></p></div>`;
    console.error('renderPayables error:', err);
  }
}
function _pyDonutSVG(pct, color) {
  const r = 38, cx = 50, cy = 50;
  const circ = 2 * Math.PI * r;        // ~238.76 — full circumference
  const arcLen = (pct / 100) * circ;  // target arc length for this %

  // TRUE RADIAL SWEEP technique:
  // stroke-dasharray = "circ circ" — one full circle as a single dash
  // stroke-dashoffset starts at circ (arc fully hidden behind start point)
  // JS animates to (circ - arcLen) → visible arc GROWS from 0° to pct°
  // This is percentage-to-angle mapping, not a loader filling up.
  const startOffset = circ;                // fully hidden
  const endOffset = circ - arcLen;      // stored on element, applied by JS

  return '<svg class="py-donut-svg" viewBox="0 0 100 100">' +
    '<circle class="py-donut-bg" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>' +
    '<circle class="py-donut-fill" cx="' + cx + '" cy="' + cy + '" r="' + r + '"' +
    ' stroke="' + color + '"' +
    ' stroke-dasharray="' + circ.toFixed(2) + ' ' + circ.toFixed(2) + '"' +
    ' stroke-dashoffset="' + startOffset.toFixed(2) + '"' +
    ' data-target-offset="' + endOffset.toFixed(2) + '"/>' +
    '</svg>';
}

function _pyTypeColor(type) {
  // 3-colour palette: blue=bank, rose=credit card, amber=BNPL
  return type === 'loan' ? 'var(--blue)' : type === 'credit' ? 'var(--rose)' : type === 'spl' ? 'var(--amber)' : 'var(--text3)';
}

// Needed by inline onclick handlers in generated accordion markup
function _pyToggleAlert(uid) {
  const body = document.getElementById('body-' + uid);
  const chev = document.getElementById('chev-' + uid);
  if (!body) return;
  const isOpen = body.classList.contains('open');
  body.classList.toggle('open', !isOpen);
  if (chev) chev.classList.toggle('open', !isOpen);
}

function renderActivePayables(container, pyAlerts) {
  let active = db.payables.filter(p => p.status === 'active');
  if (!active.length) {
    container.innerHTML = `<div class="empty"><div style="margin-bottom:12px"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--text3)"><path d="M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 0 1-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75"/></svg></div><p style="color:var(--text3);font-size:13px">No active payables.<br>Tap <strong>+ Add New</strong> to add one.</p></div>`;
    return;
  }

  // ADDED: grouped collapsible balance alert builder (7-day window, per-account)
function _buildGroupedAlerts(pyAlerts) {
  if (!pyAlerts || !pyAlerts.length) return '';
  const nowDate = new Date();
  const todayStr = today();

  // Group alerts by account, filtering to debts due within 7 days
  const accMap = {};
  db.payables.filter(p => p.status === 'active' && p.linkedAccount).forEach(function(py) {
    const acc = db.accounts.find(a => a.id === py.linkedAccount);
    if (!acc) return;
    const sched = generatePayableSchedule(py);
    const next = sched.find(s => s.status === 'overdue' || s.status === 'current' || s.status === 'upcoming');
    if (!next) return;
    const daysLeft = Math.ceil((new Date(next.date + 'T00:00:00') - nowDate) / (1000 * 60 * 60 * 24));
    const isOverdue = next.status === 'overdue';
    if (!isOverdue && daysLeft > 7) return; // FILTER: 7-day window only

    // Check account balance vs payment amount
    const payment = py.monthlyPayment || 0;
    if (!payment) return;
    const shortfall = acc.balance - payment;
    if (shortfall >= 0) return; // account has enough — no alert

    if (!accMap[py.linkedAccount]) {
      accMap[py.linkedAccount] = { accId: py.linkedAccount, accName: acc.name, totalShort: 0, hasOverdue: false, debts: [] };
    }
    const debtShort = Math.abs(Math.min(0, shortfall));
    accMap[py.linkedAccount].totalShort += debtShort;
    if (isOverdue) accMap[py.linkedAccount].hasOverdue = true;
    accMap[py.linkedAccount].debts.push({ name: py.name, daysLeft: daysLeft, isOverdue: isOverdue, shortfall: debtShort });
  });

  const groups = Object.values(accMap);
  if (!groups.length) return '';

  const warnIco = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v3.75m0 4.5h.008v.008H12v-.008Zm9.303-3.376c.866-1.5-.217-3.374-1.948-3.374H4.645c-1.73 0-2.813 1.874-1.948 3.374l5.704 9.869c.866 1.5 3.032 1.5 3.898 0l5.704-9.87Z"/></svg>';
  const chevIco = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m19.5 8.25-7.5 7.5-7.5-7.5"/></svg>';

  let html = '<div class="py-acc-alerts-wrap">' +
    '<div class="py-acc-alerts-hdr"><div class="py-acc-alerts-dot"></div>Balance alerts · due within 7 days</div>';

  groups.forEach(function(g, idx) {
    const isCrit = g.hasOverdue;
    const cls = isCrit ? 'critical' : 'warn';
    const uid = 'pyag-' + idx;
    const debtWord = g.debts.length === 1 ? '1 debt needs funding' : g.debts.length + ' debts need funding';
    const subText = isCrit ? (g.debts.length === 1 ? '1 debt · overdue' : g.debts.length + ' debts · overdue') : debtWord;

    const rows = g.debts.map(function(d) {
      const dueLabel = d.isOverdue ? 'Overdue' : (d.daysLeft === 0 ? 'Today' : d.daysLeft + 'd left');
      const dueCls = (d.isOverdue || d.daysLeft <= 3) ? ' hot' : '';
      return '<div class="py-acc-alert-row">' +
        '<div class="py-acc-alert-row-name">' + esc(d.name) + '</div>' +
        '<div class="py-acc-alert-row-due' + dueCls + '">' + dueLabel + '</div>' +
        '<div class="py-acc-alert-row-short">' + fmt(d.shortfall) + ' short</div>' +
        '</div>';
    }).join('');

    html +=
      '<div class="py-acc-alert ' + cls + '">' +
        '<div class="py-acc-alert-hdr" onclick="_pyToggleAlert(\'' + uid + '\')">' +
          '<div class="py-acc-alert-icon">' + warnIco + '</div>' +
          '<div class="py-acc-alert-main">' +
            '<div class="py-acc-alert-name">' + esc(g.accName) + '</div>' +
            '<div class="py-acc-alert-sub">' + subText + '</div>' +
          '</div>' +
          '<div class="py-acc-alert-right">' +
            '<div class="py-acc-alert-total">' +
              '<div class="py-acc-alert-total-lbl">Short by</div>' +
              '<div class="py-acc-alert-total-amt">' + fmt(g.totalShort) + '</div>' +
            '</div>' +
            '<div class="py-acc-alert-chev" id="chev-' + uid + '">' + chevIco + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="py-acc-alert-body" id="body-' + uid + '">' +
          '<div class="py-acc-alert-div"></div>' +
          '<div class="py-acc-alert-rows">' + rows + '</div>' +
        '</div>' +
      '</div>';
  });

  html += '</div>';
  return html;
}

  // ── Change 1: Apply search + filter ──────────────────────────────────────────
  const _q = (window._pySearch || '').toLowerCase().trim();
  const _f = window._pyFilter || 'all';
  const nowDate = new Date();

  if (_q) active = active.filter(p => esc(p.name).toLowerCase().includes(_q));
  if (_f !== 'all') {
    active = active.filter(p => {
      if (_f === 'loan' || _f === 'spl' || _f === 'other') return p.type === _f;
      const sched = generatePayableSchedule(p);
      const next = sched.find(s => s.status === 'overdue' || s.status === 'current' || s.status === 'upcoming');
      if (_f === 'overdue') return sched.some(s => s.status === 'overdue');
      if (_f === 'due-soon') {
        if (!next) return false;
        const days = Math.ceil((new Date(next.date + 'T00:00:00') - nowDate) / (1000 * 60 * 60 * 24));
        return days <= 3;
      }
      return true;
    });
  }

  if (!active.length) {
    container.innerHTML = `<div class="empty"><div class="empty-icon">🔍</div><p>No debts match your search.</p></div>`;
    return;
  }

  // Clamp page if items removed
  const totalPages = Math.ceil(active.length / PY_ACTIVE_PER_PAGE);
  if (_pyActivePage >= totalPages) _pyActivePage = Math.max(0, totalPages - 1);

  const pageItems = active.slice(_pyActivePage * PY_ACTIVE_PER_PAGE, (_pyActivePage + 1) * PY_ACTIVE_PER_PAGE);

  const cards = pageItems.map(function (py, slotIdx) {
    const pct = Math.min(100, ((py.paidAmount || 0) / py.totalAmount) * 100);
    const color = _pyTypeColor(py.type);
    // Progress bar: green if ≥80%, amber if ≥40%, otherwise type colour
    const barColor = pct >= 80 ? 'var(--emerald)' : pct >= 40 ? 'var(--amber)' : color;
    const schedule = generatePayableSchedule(py);
    const nextUnpaid = schedule.find(s => s.status === 'overdue' || s.status === 'current' || s.status === 'upcoming');
    const overdueCount = schedule.filter(s => s.status === 'overdue').length;
    const paidCount = schedule.filter(s => s.status === 'paid').length;
    const totalInst = schedule.length;
    const typeLbl = (PAYABLE_TYPES[py.type] || ('📋 ' + py.type)).split(' ').slice(1).join(' ');

    let statusCls = 'is-ok', statusPillCls = 'ok', statusIco = '', statusTxt = '';
    if (overdueCount > 0) {
      statusCls = 'is-overdue'; statusPillCls = 'overdue';
      statusIco = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"/></svg>';
      statusTxt = overdueCount + ' payment' + (overdueCount > 1 ? 's' : '') + ' overdue';
    } else if (nextUnpaid) {
      const daysUntil = Math.ceil((new Date(nextUnpaid.date + 'T00:00:00') - new Date()) / (1000 * 60 * 60 * 24));
      if (daysUntil <= 3) {
        statusCls = 'is-soon'; statusPillCls = 'soon';
        statusIco = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>';
        statusTxt = daysUntil === 0 ? 'Due today' : 'Due in ' + daysUntil + ' day' + (daysUntil > 1 ? 's' : '');
      } else {
        statusPillCls = 'ok';
        statusIco = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5"/></svg>';
        statusTxt = 'Next due ' + fmtDate(nextUnpaid.date);
      }
    } else {
      statusCls = 'is-done'; statusPillCls = 'done';
      statusIco = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>';
      statusTxt = 'Fully paid off';
    }

    const animDelay = (slotIdx * 0.008).toFixed(3);

    // ── Fix 1: All debts are expenses → always use rose for icon, border, amount ──
    const roseColor = 'var(--rose)';
    const iconBg = 'background:linear-gradient(135deg,rgba(225,29,72,.13),rgba(255,107,138,.08));border:1px solid rgba(225,29,72,.2)';
    const typeIconSvg = (PY_TYPE_ICONS[py.type] || PY_TYPE_ICONS.other)
      .replace('width="20"', 'width="22"').replace('height="20"', 'height="22"');

    // ── Fix 2: Overdue card gets a subtle red background tint ────────────────────
    const cardBg = statusCls === 'is-overdue' ? ';background:rgba(225,29,72,.04)' : '';

    // ── Status badge ─────────────────────────────────────────────────────────────
    let statusBadgeHtml = '';
    if (statusCls === 'is-overdue') {
      statusBadgeHtml =
        '<span class="py-overdue-badge-wrap">' +
        '<span class="py-overdue-pulse-ring"></span>' +
        '<span style="background:var(--rose-bg);color:var(--rose);border:1px solid rgba(225,29,72,.25);border-radius:6px;padding:3px 9px;font-size:9px;font-weight:800;white-space:nowrap;display:inline-flex;align-items:center;gap:4px">' +
        statusIco + ' ' + statusTxt +
        '</span></span>';
    } else if (statusCls === 'is-soon') {
      statusBadgeHtml =
        '<span style="background:var(--amber-bg);color:var(--amber);border:1px solid rgba(245,158,11,.25);border-radius:6px;padding:3px 9px;font-size:9px;font-weight:800;white-space:nowrap;display:inline-flex;align-items:center;gap:4px">' +
        statusIco + ' ' + statusTxt +
        '</span>';
    } else if (nextUnpaid) {
      const daysLeft = Math.ceil((new Date(nextUnpaid.date + 'T00:00:00') - new Date()) / (1000 * 60 * 60 * 24));
      if (daysLeft <= 7 && daysLeft > 0) {
        statusBadgeHtml =
          '<span style="background:var(--blue-bg);color:var(--blue);border:1px solid rgba(59,130,246,.2);border-radius:6px;padding:3px 9px;font-size:9px;font-weight:800;white-space:nowrap">' +
          statusIco + ' Due in ' + daysLeft + 'd' +
          '</span>';
      } else if (daysLeft > 0) {
        statusBadgeHtml =
          '<span style="color:var(--text3);font-size:9px;font-weight:700;white-space:nowrap;display:inline-flex;align-items:center;gap:3px">' +
          statusIco + ' ' + fmtDate(nextUnpaid.date) +
          '</span>';
      }
    }

    // ── Fix 3+4: No separator, always green Pay Now ───────────────────────────────
    const payNowBtn =
      '<div style="display:flex;align-items:center;margin-top:10px" onclick="event.stopPropagation()">' +
      '<button class="rc-pay-pill" style="background:#22c55e;margin-left:auto;position:relative;overflow:hidden" ' +
      'onpointerdown="_pyRipple(this,event)" onclick="openPayPayable(\'' + py.id + '\')">' +
      'Pay Now' +
      '</button>' +
      '</div>';

    return '<div class="py-card-v2 ' + statusCls + ' py-anim" style="border-left-color:var(--rose);animation-delay:' + animDelay + 's' + cardBg + '" data-pid="' + py.id + '" onclick="openPayableDetail(this.dataset.pid)">' +

      // ── Row 1: icon + type label + name + status badge ────────────────────────
      '<div style="display:flex;align-items:center;gap:12px;margin-bottom:12px">' +
      '<div style="width:44px;height:44px;border-radius:12px;' + iconBg + ';display:flex;align-items:center;justify-content:center;flex-shrink:0;color:' + roseColor + '">' +
      typeIconSvg +
      '</div>' +
      '<div style="flex:1;min-width:0">' +
      '<div style="font-size:9px;font-weight:800;text-transform:uppercase;letter-spacing:.6px;color:var(--text3);margin-bottom:4px">' + typeLbl + '</div>' +
      '<div style="font-size:15px;font-weight:800;letter-spacing:-.3px;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(py.name) + '</div>' +
      '</div>' +
      '<div style="flex-shrink:0">' + statusBadgeHtml + '</div>' +
      '</div>' +

      // ── Row 2: remaining amount hero (always rose — debts are expenses) ────────
      '<div class="py-v2-remaining" style="color:' + roseColor + '">' + fmt(py.remaining || 0) + '</div>' +
      '<div class="py-v2-of">of ' + fmt(py.totalAmount) + ' total</div>' +

      // ── Row 3: progress bar (no bottom margin — stats sit flush) ──────────────
      '<div class="py-v2-bar-wrap" style="margin-bottom:8px"><div class="py-v2-bar" data-pct="' + pct.toFixed(2) + '" style="background:' + barColor + ';--bar-pct:0"></div></div>' +

      // ── Row 4: 4-col stats ────────────────────────────────────────────────────
      '<div class="py-v2-stats" style="margin-bottom:0">' +
      '<div class="py-v2-stat"><div class="py-v2-stat-val">' + pct.toFixed(0) + '%</div><div class="py-v2-stat-lbl">Paid</div></div>' +
      '<div class="py-v2-stat"><div class="py-v2-stat-val">' + paidCount + '/' + totalInst + '</div><div class="py-v2-stat-lbl">Installments</div></div>' +
      '<div class="py-v2-stat"><div class="py-v2-stat-val">' + (py.monthlyPayment ? fmt(py.monthlyPayment) : '—') + '</div><div class="py-v2-stat-lbl">Monthly</div></div>' +
      '<div class="py-v2-stat"><div class="py-v2-stat-val" style="color:var(--emerald)">' + fmt(py.paidAmount || 0) + '</div><div class="py-v2-stat-lbl">Paid So Far</div></div>' +
      '</div>' +

      // shortfallStrip +
      payNowBtn +
      '</div>';
  }).join('');

// CHANGED: new grouped collapsible alerts replace old per-card strip
  const pagination = _pyPagination('active', _pyActivePage, active.length, PY_ACTIVE_PER_PAGE);
  const alertsHtml = _buildGroupedAlerts(pyAlerts || []);
  container.innerHTML = alertsHtml + '<div class="py-list">' + cards + '</div>' + pagination;
  _pyRunAnimations();
}

// ADDED: grouped collapsible balance alert builder (7-day window, per-account)
function _buildGroupedAlerts(pyAlerts) {
  if (!pyAlerts || !pyAlerts.length) return '';
  const nowDate = new Date();
  const todayStr = today();

  // Group alerts by account, filtering to debts due within 7 days
  const accMap = {};
  db.payables.filter(p => p.status === 'active' && p.linkedAccount).forEach(function(py) {
    const acc = db.accounts.find(a => a.id === py.linkedAccount);
    if (!acc) return;
    const sched = generatePayableSchedule(py);
    const next = sched.find(s => s.status === 'overdue' || s.status === 'current' || s.status === 'upcoming');
    if (!next) return;
    const daysLeft = Math.ceil((new Date(next.date + 'T00:00:00') - nowDate) / (1000 * 60 * 60 * 24));
    const isOverdue = next.status === 'overdue';
    if (!isOverdue && daysLeft > 7) return; // FILTER: 7-day window only

    // Check account balance vs payment amount
    const payment = py.monthlyPayment || 0;
    if (!payment) return;
    const shortfall = acc.balance - payment;
    if (shortfall >= 0) return; // account has enough — no alert

    if (!accMap[py.linkedAccount]) {
      accMap[py.linkedAccount] = { accId: py.linkedAccount, accName: acc.name, totalShort: 0, hasOverdue: false, debts: [] };
    }
    const debtShort = Math.abs(Math.min(0, shortfall));
    accMap[py.linkedAccount].totalShort += debtShort;
    if (isOverdue) accMap[py.linkedAccount].hasOverdue = true;
    accMap[py.linkedAccount].debts.push({ name: py.name, daysLeft: daysLeft, isOverdue: isOverdue, shortfall: debtShort });
  });

  const groups = Object.values(accMap);
  if (!groups.length) return '';

  const warnIco = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 9v3.75m0 4.5h.008v.008H12v-.008Zm9.303-3.376c.866-1.5-.217-3.374-1.948-3.374H4.645c-1.73 0-2.813 1.874-1.948 3.374l5.704 9.869c.866 1.5 3.032 1.5 3.898 0l5.704-9.87Z"/></svg>';
  const chevIco = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m19.5 8.25-7.5 7.5-7.5-7.5"/></svg>';

  let html = '<div class="py-acc-alerts-wrap">' +
    '<div class="py-acc-alerts-hdr"><div class="py-acc-alerts-dot"></div>Balance alerts · due within 7 days</div>';

  groups.forEach(function(g, idx) {
    const isCrit = g.hasOverdue;
    const cls = isCrit ? 'critical' : 'warn';
    const uid = 'pyag-' + idx;
    const debtWord = g.debts.length === 1 ? '1 debt needs funding' : g.debts.length + ' debts need funding';
    const subText = isCrit ? (g.debts.length === 1 ? '1 debt · overdue' : g.debts.length + ' debts · overdue') : debtWord;

    const rows = g.debts.map(function(d) {
      const dueLabel = d.isOverdue ? 'Overdue' : (d.daysLeft === 0 ? 'Today' : d.daysLeft + 'd left');
      const dueCls = (d.isOverdue || d.daysLeft <= 3) ? ' hot' : '';
      return '<div class="py-acc-alert-row">' +
        '<div class="py-acc-alert-row-name">' + esc(d.name) + '</div>' +
        '<div class="py-acc-alert-row-due' + dueCls + '">' + dueLabel + '</div>' +
        '<div class="py-acc-alert-row-short">' + fmt(d.shortfall) + ' short</div>' +
        '</div>';
    }).join('');

    html += '<div class="py-acc-alert ' + cls + '">' +
      '<div class="py-acc-alert-hdr" onclick="_pyToggleAlert(\'' + uid + '\')">' +
        '<div class="py-acc-alert-icon">' + warnIco + '</div>' +
        '<div class="py-acc-alert-main">' +
          '<div class="py-acc-alert-name">' + esc(g.accName) + '</div>' +
          '<div class="py-acc-alert-sub">' + subText + '</div>' +
        '</div>' +
        '<div class="py-acc-alert-right">' +
          '<div class="py-acc-alert-total">' +
            '<div class="py-acc-alert-total-lbl">Short by</div>' +
            '<div class="py-acc-alert-total-amt">' + fmt(g.totalShort) + '</div>' +
          '</div>' +
          '<div class="py-acc-alert-chev" id="chev-' + uid + '">' + chevIco + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="py-acc-alert-body" id="body-' + uid + '">' +
        '<div class="py-acc-alert-div"></div>' +
        '<div class="py-acc-alert-rows">' + rows + '</div>' +
      '</div>' +
    '</div>';
  });

  html += '</div>';
  return html;
}

// ADDED: toggle collapse for account alert cards
function _pyToggleAlert(uid) {
  const body = document.getElementById('body-' + uid);
  const chev = document.getElementById('chev-' + uid);
  if (!body) return;
  const isOpen = body.classList.contains('open');
  body.classList.toggle('open', !isOpen);
  if (chev) chev.classList.toggle('open', !isOpen);
}

function renderPayablesSummary(container) {
  const active = db.payables.filter(p => p.status === 'active');
  const totalOwed = active.reduce((s, p) => s + (p.remaining || 0), 0);
  const totalMonthly = active.reduce((s, p) => s + (p.monthlyPayment || 0), 0);
  const totalPaid = db.payables.reduce((s, p) => s + (p.paidAmount || 0), 0);
  const overallPct = db.payables.reduce((s, p) => s + p.totalAmount, 0);
  const overallDone = db.payables.reduce((s, p) => s + (p.paidAmount || 0), 0);
  const bigPct = overallPct > 0 ? Math.min(100, (overallDone / overallPct) * 100) : 0;

  // Heroicons for stat cards — matched to meaning
  const bankIco = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0 0 12 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75Z"/></svg>';
  const calIco = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"/></svg>';
  const chkIco = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>';
  const listIco = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.75 12h16.5m-16.5 3.75h16.5M3.75 19.5h16.5M5.625 4.5h12.75a1.875 1.875 0 0 1 0 3.75H5.625a1.875 1.875 0 0 1 0-3.75Z"/></svg>';

  // Stat cards with data-target for rollup animation
  let html = '<div class="payable-summary-grid">' +
    '<div class="payable-sum-card py-anim" style="animation-delay:0s">' +
    '<div style="margin-bottom:4px;color:var(--rose)">' + bankIco + '</div>' +
    '<div class="psv py-rollup" data-target="' + totalOwed.toFixed(2) + '" style="color:var(--rose)">' + fmt(totalOwed) + '</div>' +
    '<div class="psl">Total Owed</div>' +
    '</div>' +
    '<div class="payable-sum-card py-anim" style="animation-delay:.05s">' +
    '<div style="margin-bottom:4px;color:var(--amber)">' + calIco + '</div>' +
    '<div class="psv py-rollup" data-target="' + totalMonthly.toFixed(2) + '" style="color:var(--amber)">' + fmt(totalMonthly) + '</div>' +
    '<div class="psl">Monthly Due</div>' +
    '</div>' +
    '<div class="payable-sum-card py-anim" style="animation-delay:.1s">' +
    '<div style="margin-bottom:4px;color:var(--emerald)">' + chkIco + '</div>' +
    '<div class="psv py-rollup" data-target="' + totalPaid.toFixed(2) + '" style="color:var(--emerald)">' + fmt(totalPaid) + '</div>' +
    '<div class="psl">Total Paid</div>' +
    '</div>' +
    '<div class="payable-sum-card py-anim" style="animation-delay:.15s">' +
    '<div style="margin-bottom:4px;color:var(--blue)">' + listIco + '</div>' +
    '<div class="psv py-rollup" data-target="' + active.length + '" style="color:var(--blue)">' + active.length + '</div>' +
    '<div class="psl">Active</div>' +
    '</div>' +
    '</div>';

  // Overall progress ring
  if (overallPct > 0) {
    const donutColor = 'var(--blue)';
    html += '<div class="py-prog-card py-anim" style="animation-delay:.2s">' +
      '<div style="position:relative;width:80px;height:80px;flex-shrink:0">' +
      _pyDonutSVG(bigPct, '#3B82F6') +
      '<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center">' +
      '<div style="font-family:var(--mono);font-size:15px;font-weight:800;color:var(--blue)">' + bigPct.toFixed(0) + '%</div>' +
      '<div style="font-size:7px;color:var(--text3);font-weight:700;text-transform:uppercase">overall</div>' +
      '</div>' +
      '</div>' +
      '<div style="flex:1">' +
      '<div style="font-size:13px;font-weight:800;color:var(--text);margin-bottom:6px">Overall Progress</div>' +
      '<div style="background:var(--bg3);border-radius:99px;height:5px;overflow:hidden;margin-bottom:6px">' +
      '<div class="py-prog-fill" data-width="' + bigPct.toFixed(1) + '" style="height:100%;background:var(--blue);border-radius:99px;transform-origin:left center;transform:scaleX(0);transition:transform .9s cubic-bezier(.4,0,.2,1);will-change:transform"></div>' +
      '</div>' +
      '<div style="font-size:11px;color:var(--text3)">' + fmt(overallDone) + ' paid of ' + fmt(overallPct) + '</div>' +
      '</div>' +
      '</div>';
  }

  if (!active.length) { html += '<div class="empty"><div style="font-size:40px;margin-bottom:8px">🎉</div><p>No active payables!</p></div>'; container.innerHTML = html; _pyRunAnimations(); return; }

  // By type breakdown — consistent colour per type, Heroicons in header
  const byType = { loan: [], credit: [], spl: [], other: [] };
  active.forEach(function (p) { if (byType[p.type]) byType[p.type].push(p); });
  Object.entries(byType).forEach(function (entry) {
    const type = entry[0], arr = entry[1];
    if (!arr.length) return;
    const subtotal = arr.reduce((s, p) => s + (p.remaining || 0), 0);
    const typeColor = _pyTypeColor(type);
    // Heroicon per type — same icons as PY_TYPE_ICONS but sized for header (16px)
    const hdrIcon = (PY_TYPE_ICONS[type] || PY_TYPE_ICONS.other)
      .replace('width="20"', 'width="16"').replace('height="20"', 'height="16"');
    // Human-readable type label without emoji
    const typeName = { loan: 'Bank/Personal Loan', credit: 'Credit Card', spl: 'BuyNow PayLater', other: 'Other Debt' }[type] || type;
    html +=
      '<div style="margin:0 14px 12px;background:var(--card);border:1px solid var(--border);border-left:4px solid ' + typeColor + ';border-radius:16px;overflow:hidden">' +
      '<div style="padding:10px 14px 9px;border-bottom:1px solid var(--border);display:flex;align-items:center;justify-content:space-between">' +
      '<div style="display:flex;align-items:center;gap:7px;font-size:12px;font-weight:800;color:var(--text)">' +
      '<span style="color:' + typeColor + '">' + hdrIcon + '</span>' +
      typeName +
      '</div>' +
      '<div style="font-family:var(--font);font-size:13px;font-weight:800;color:' + typeColor + '">' + fmt(subtotal) + '</div>' +
      '</div>';
    arr.forEach(function (p) {
      const pct = Math.min(100, ((p.paidAmount || 0) / p.totalAmount) * 100);
      html +=
        '<div style="padding:9px 14px;border-bottom:1px solid var(--border);display:flex;align-items:center;gap:10px;cursor:pointer;transition:background .12s" ' +
        'data-pid="' + p.id + '" onclick="openPayableDetail(this.dataset.pid)" ' +
        'onmouseenter="this.style.background=\'var(--bg3)\'" onmouseleave="this.style.background=\'\'">' +
        '<div style="position:relative;width:38px;height:38px;flex-shrink:0">' +
        _pyDonutSVG(pct, typeColor) +
        '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:var(--mono);font-size:8px;font-weight:800;color:' + typeColor + '">' + pct.toFixed(0) + '%</div>' +
        '</div>' +
        '<div style="flex:1;min-width:0">' +
        '<div style="font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--text)">' + esc(p.name) + '</div>' +
        '<div style="font-size:10px;color:var(--text3);margin-top:2px">' + (p.monthlyPayment ? fmt(p.monthlyPayment) + '/mo · ' : '') + fmt(p.remaining || 0) + ' left</div>' +
        '<div style="background:var(--bg3);border-radius:99px;height:3px;overflow:hidden;margin-top:5px">' +
        '<div class="py-sum-mini-bar-fill" data-sum-pct="' + pct.toFixed(2) + '"></div>' +
        '</div>' +
        '</div>' +
        '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="color:var(--text3);flex-shrink:0"><path d="m8.25 4.5 7.5 7.5-7.5 7.5"/></svg>' +
        '</div>';
    });
    html += '</div>';
  });

  container.innerHTML = html;
  _pyRunAnimations();
}

// ── Run all payables animations for the currently visible tab ──
// ── Pay Now ripple ────────────────────────────────────────────────────────────
function _pyRipple(btn, e) {
  const rect = btn.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height);
  const x = e.clientX - rect.left - size / 2;
  const y = e.clientY - rect.top - size / 2;
  const rip = document.createElement('span');
  rip.className = 'py-ripple-el';
  rip.style.cssText = 'width:' + size + 'px;height:' + size + 'px;left:' + x + 'px;top:' + y + 'px';
  btn.appendChild(rip);
  rip.addEventListener('animationend', () => rip.remove());
}

// ── History accordion toggle ──────────────────────────────────────────────────
function _pyToggleHistPay(id, hdr) {
  const body = document.getElementById('py-hpay-' + id);
  const chev = hdr.querySelector('.py-hpay-chevron');
  if (!body) return;
  const open = body.classList.toggle('py-hpay-open');
  if (chev) chev.classList.toggle('open', open);
}

// ── IntersectionObserver for history scroll-reveal ────────────────────────────
let _pyHistObserver = null;
function _pyAttachScrollReveal() {
  if (_pyHistObserver) _pyHistObserver.disconnect();
  _pyHistObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      if (en.isIntersecting) {
        en.target.classList.add('py-hist-card-visible');
        _pyHistObserver.unobserve(en.target);
      }
    });
  }, { threshold: 0.1 });
  document.querySelectorAll('.py-hist-card-hidden').forEach(function (el) {
    _pyHistObserver.observe(el);
  });
}

// ── Paid-off: confetti + ring draw on first render ────────────────────────────
let _pyPaidOffRenderedIds = new Set();
function _pyPaidOffEntrance(isFirst) {
  if (isFirst && typeof launchConfetti === 'function') launchConfetti();
  // Animate donut rings to full
  setTimeout(function () {
    document.querySelectorAll('.py-paidoff-ring-draw').forEach(function (el) {
      el.classList.add('drawn');
    });
  }, 300);
}

function _pyRunAnimations() {
  // ── STEP 0 (SYNCHRONOUS): Zero all animated number elements immediately ──────
  // Prevents the "full amount → flash to 0 → count up" bug.
  // Read each element's final value NOW and store it on data-rollup-target,
  // then immediately blank the display so users never see the pre-animation state.

  function _zeroEl(el, raw) {
    const sym = raw.match(/[₱$€£¥₩]/)?.[0] || '';
    el.textContent = sym ? sym + '0' : '0';
  }

  document.querySelectorAll('.py-v2-remaining').forEach(function (el) {
    const raw = el.textContent.trim();
    if (!raw || raw === '₱0.00' || raw === '₱0') return;
    el.dataset.rollupTarget = raw;
    _zeroEl(el, raw);
  });

  document.querySelectorAll('.py-v2-stat-val').forEach(function (el) {
    const raw = el.textContent.trim();
    if (!raw || raw === '—') return;
    if (raw.includes('/')) return; // e.g. "4/20" installment ratio — skip
    el.dataset.rollupTarget = raw;
    if (raw.endsWith('%')) { el.textContent = '0%'; }
    else { _zeroEl(el, raw); }
  });

  document.querySelectorAll('.payable-summary-grid .psv').forEach(function (el) {
    const raw = el.textContent.trim();
    if (!raw || raw === '0') return;
    el.dataset.rollupTarget = raw;
    _zeroEl(el, raw);
  });

  document.querySelectorAll('.py-history-card').forEach(function (card) {
    card.querySelectorAll('[style*="color:var(--emerald)"], [style*="color: var(--emerald)"]').forEach(function (el) {
      const raw = el.textContent.trim();
      if (!raw || !raw.includes('₱')) return;
      el.dataset.rollupTarget = raw;
      _zeroEl(el, raw);
    });
  });

  document.querySelectorAll('.py-paidoff-total').forEach(function (el) {
    const raw = el.textContent.trim();
    if (!raw) return;
    el.dataset.rollupTarget = raw;
    _zeroEl(el, raw);
  });

  // ── Summary mini-bars ─────────────────────────────────────────────────────
  setTimeout(function () {
    document.querySelectorAll('.py-sum-mini-bar-fill[data-sum-pct]').forEach(function (el) {
      el.style.setProperty('--sum-bar-pct', (parseFloat(el.dataset.sumPct) / 100).toFixed(4));
    });
  }, 240);

  // ── History scroll-reveal ──────────────────────────────────────────────────
  if (document.querySelector('.py-hist-card-hidden')) _pyAttachScrollReveal();
  document.querySelectorAll('.py-anim').forEach(function (el) {
    el.style.willChange = 'opacity, transform';
    el.addEventListener('animationend', function onEnd() {
      el.style.willChange = 'auto';
      el.removeEventListener('animationend', onEnd);
    }, { once: true });
  });

  // ── STEP 2: Progress bars — GPU-composited scaleX ────────────────────────────
  setTimeout(function () {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        document.querySelectorAll('#screen-payables .py-v2-bar').forEach(function (el, i) {
          setTimeout(function () {
            const rawPct = parseFloat(el.dataset.pct || el.getAttribute('data-pct') || '0');
            const pct = Number.isFinite(rawPct) ? Math.max(0, Math.min(1, rawPct / 100)) : 0;
            el.style.setProperty('--bar-pct', pct.toFixed(4));
          }, i * 40);
        });
        document.querySelectorAll('.py-prog-fill[data-width]').forEach(function (el) {
          el.style.transform = 'scaleX(' + (parseFloat(el.dataset.width) / 100).toFixed(4) + ')';
        });
        document.querySelectorAll('.py-detail-bar[data-pct]').forEach(function (el) {
          el.style.transform = 'scaleX(' + (parseFloat(el.dataset.pct || '0') / 100).toFixed(4) + ')';
        });
      });
    });
  }, 220);

  // ── STEP 3: SVG donut rings ───────────────────────────────────────────────────
  setTimeout(function () {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () {
        document.querySelectorAll('.py-donut-fill[data-target-offset]').forEach(function (el, i) {
          setTimeout(function () { el.style.strokeDashoffset = el.dataset.targetOffset; }, i * 60);
        });
      });
    });
  }, 220);

  // ── STEP 4: Number rollup — using stored data-rollup-target ──────────────────
  if (typeof _animateCounter !== 'function') return;

  // Wave A (280ms): active tab hero remaining amounts
  setTimeout(function () {
    document.querySelectorAll('.py-v2-remaining[data-rollup-target]').forEach(function (el) {
      const target = el.dataset.rollupTarget;
      if (!target) return;
      delete el.dataset.rollupTarget;
      _animateCounter(el, target, 550);
    });
  }, 280);

  // Wave B (360ms): stat grid + summary grid
  setTimeout(function () {
    document.querySelectorAll('.py-v2-stat-val[data-rollup-target]').forEach(function (el, i) {
      setTimeout(function () {
        const target = el.dataset.rollupTarget;
        if (!target) return;
        delete el.dataset.rollupTarget;
        _animateCounter(el, target, 450);
      }, i * 20);
    });
    document.querySelectorAll('.payable-summary-grid .psv[data-rollup-target]').forEach(function (el) {
      const target = el.dataset.rollupTarget;
      if (!target) return;
      delete el.dataset.rollupTarget;
      _animateCounter(el, target, 650);
    });
  }, 360);

  // Wave C (300ms): history + paid-off amounts
  setTimeout(function () {
    document.querySelectorAll('.py-history-card [data-rollup-target]').forEach(function (el) {
      const target = el.dataset.rollupTarget;
      if (!target) return;
      delete el.dataset.rollupTarget;
      _animateCounter(el, target, 550);
    });
    document.querySelectorAll('.py-paidoff-total[data-rollup-target]').forEach(function (el) {
      const target = el.dataset.rollupTarget;
      if (!target) return;
      delete el.dataset.rollupTarget;
      _animateCounter(el, target, 500);
    });
  }, 300);
}
function renderPaidPayables(container) {
  const paid = db.payables.filter(p => p.status === 'paid');
  if (!paid.length) {
    container.innerHTML = '<div class="empty">' +
      '<div style="margin-bottom:12px"><svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--emerald)"><path d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg></div>' +
      '<p>No paid-off payables yet.<br><span style="color:var(--text3);font-size:12px">Fully paid payables appear here.</span></p>' +
      '</div>';
    return;
  }

  // Pagination
  const totalPages = Math.ceil(paid.length / PY_PAIDOFF_PER_PAGE);
  if (_pyPaidOffPage >= totalPages) _pyPaidOffPage = Math.max(0, totalPages - 1);
  const pageItems = paid.slice(_pyPaidOffPage * PY_PAIDOFF_PER_PAGE, (_pyPaidOffPage + 1) * PY_PAIDOFF_PER_PAGE);

  let html = '<div class="py-list">';
  let hasNew = false;
  pageItems.forEach(function (p, i) {
    const typeLbl = (PAYABLE_TYPES[p.type] || '').split(' ').slice(1).join(' ');
    const animDelay = (i * 0.07).toFixed(2);
    const isNewItem = !_pyPaidOffRenderedIds.has(p.id);
    if (isNewItem) { _pyPaidOffRenderedIds.add(p.id); hasNew = true; }
    // Click → detail screen, NOT edit form
    html += '<div class="py-paidoff-row py-anim" style="animation-delay:' + animDelay + 's" data-pid="' + p.id + '" onclick="openPayableDetail(this.dataset.pid)">' +
      '<div style="position:relative;width:44px;height:44px;flex-shrink:0">' +
      '<svg viewBox="0 0 100 100" class="py-donut-svg">' +
      '<circle class="py-donut-bg" cx="50" cy="50" r="38"/>' +
      '<circle class="py-paidoff-ring-draw" cx="50" cy="50" r="38" stroke="var(--emerald)" fill="none" stroke-width="10" stroke-linecap="round" transform="rotate(-90 50 50)"/>' +
      '</svg>' +
      '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center">' +
      '<svg width="14" height="14" fill="none" stroke="var(--emerald)" stroke-width="2.5" viewBox="0 0 24 24"><path d="m4.5 12.75 6 6 9-13.5"/></svg>' +
      '</div>' +
      '</div>' +
      '<div style="flex:1;min-width:0">' +
      '<div class="py-v2-name">' + esc(p.name) + '</div>' +
      '<div style="font-size:10px;color:var(--text3);margin-top:1px">' + typeLbl + ' · ' + fmt(p.totalAmount) + ' total</div>' +
      '<span class="py-paidoff-badge">' +
      '<svg width="9" height="9" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path d="m4.5 12.75 6 6 9-13.5"/></svg>' +
      ' Paid off' +
      '</span>' +
      '</div>' +
      '<div style="text-align:right;flex-shrink:0">' +
      '<div class="py-paidoff-total" style="font-family:var(--font);font-size:13px;font-weight:800;color:var(--emerald)">' + fmt(p.totalAmount) + '</div>' +
      '<div style="font-size:10px;color:var(--text3);margin-top:2px">100% done</div>' +
      '</div>' +
      '</div>';
  });
  html += '</div>';
  container.innerHTML = html + _pyPagination('paid', _pyPaidOffPage, paid.length, PY_PAIDOFF_PER_PAGE);
  _pyRunAnimations();
  _pyPaidOffEntrance(hasNew);
}

function renderPayablesHistory(container) {
  // Use raw value for display, lowercase only for filtering
  const _rawQ = window._pyHistorySearch || '';
  const _q = _rawQ.toLowerCase().trim();
  if (window._pyHistoryFilter === undefined) window._pyHistoryFilter = 'unpaid';
  const _f = window._pyHistoryFilter;

  // ── Render search bar ONCE — only if it doesn't already exist in DOM ─────────
  let listWrap = document.getElementById('py-history-list-wrap');
  if (!listWrap) {
    const searchBar =
      '<div class="py-filter-row" style="display:flex;gap:8px;padding:10px 14px 0;align-items:center">' +
      '<div style="flex:1;position:relative">' +
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="position:absolute;left:10px;top:50%;transform:translateY(-50%);color:var(--text3)"><path d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"/></svg>' +
      '<input id="py-history-search-input" type="text" placeholder="Search history..." value="' + esc(_rawQ) + '"' +
      ' oninput="window._pyHistorySearch=this.value;_pyHistoryPage=0;_pyUpdateHistoryList()"' +
      ' style="width:100%;padding:8px 10px 8px 32px;border-radius:10px;border:1px solid var(--border);background:var(--bg3);font-family:var(--font);font-size:13px;color:var(--text);box-sizing:border-box">' +
      '</div>' +
      '<select onchange="window._pyHistoryFilter=this.value;_pyHistoryPage=0;_pyUpdateHistoryList()"' +
      ' style="padding:8px 10px;border-radius:10px;border:1px solid var(--border);background:var(--bg3);font-family:var(--font);font-size:12px;font-weight:700;color:var(--text2);cursor:pointer">' +
      '<option value="unpaid"' + (_f === 'unpaid' ? ' selected' : '') + '>Unpaid</option>' +
      '<option value="paid"' + (_f === 'paid' ? ' selected' : '') + '>Fully Paid</option>' +
      '<option value="all"' + (_f === 'all' ? ' selected' : '') + '>All</option>' +
      '</select>' +
      '</div>' +
      '<div id="py-history-list-wrap"></div>';
    container.innerHTML = searchBar;
    listWrap = document.getElementById('py-history-list-wrap');
  }

  // ── Update only the card list area (no search bar flicker) ───────────────────
  _pyRenderHistoryCards(listWrap, _q, _f);
}

/** Inner function: builds & injects only the card list into the given wrapper */
function _pyUpdateHistoryList() {
  const listWrap = document.getElementById('py-history-list-wrap');
  if (!listWrap) { renderPayables(); return; }
  const _q = (window._pyHistorySearch || '').toLowerCase().trim();
  const _f = window._pyHistoryFilter || 'unpaid';
  _pyRenderHistoryCards(listWrap, _q, _f);
}

function _pyRenderHistoryCards(listWrap, _q, _f) {
  let all = db.payables;
  if (_q) all = all.filter(p => p.name.toLowerCase().includes(_q));
  if (_f === 'paid') all = all.filter(p => p.status === 'paid');
  if (_f === 'unpaid') all = all.filter(p => p.status !== 'paid');

  if (!all.length) {
    listWrap.innerHTML = '<div class="empty"><div class="empty-icon">🔍</div><p>No debts match your search.</p></div>';
    return;
  }

  // Clamp page
  const totalHPages = Math.ceil(all.length / PY_HISTORY_PER_PAGE);
  if (_pyHistoryPage >= totalHPages) _pyHistoryPage = Math.max(0, totalHPages - 1);
  const pageItems = all.slice(_pyHistoryPage * PY_HISTORY_PER_PAGE, (_pyHistoryPage + 1) * PY_HISTORY_PER_PAGE);

  let html = '<div class="py-list">';
  pageItems.forEach(function (py, slotIdx) {
    const payments = (py.payments || []).sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
    const color = _pyTypeColor(py.type);
    const pct = Math.min(100, ((py.paidAmount || 0) / py.totalAmount) * 100);
    const typeLbl = (PAYABLE_TYPES[py.type] || '').split(' ').slice(1).join(' ');
    const animDelay = (slotIdx * 0.06).toFixed(2);

    html += '<div class="py-history-card py-hist-card-hidden" style="border-left-color:' + color + ';animation-delay:' + animDelay + 's">' +
      '<div style="display:flex;align-items:center;gap:10px;padding:8px 12px 7px;cursor:pointer" data-pid="' + py.id + '" onclick="openPayableDetail(this.dataset.pid)">' +
      '<div style="position:relative;width:42px;height:42px;flex-shrink:0">' +
      _pyDonutSVG(pct, color) +
      '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:var(--mono);font-size:9px;font-weight:800;color:' + color + '">' + pct.toFixed(0) + '%</div>' +
      '</div>' +
      '<div style="flex:1;min-width:0">' +
      '<div style="font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(py.name) + '</div>' +
      '<span class="py-type-badge ' + py.type + '" style="margin-top:2px;margin-bottom:0">' + typeLbl + '</span>' +
      '</div>' +
      '<div style="text-align:right;flex-shrink:0">' +
      '<div style="font-family:var(--font);font-size:13px;font-weight:800;color:var(--emerald)">+' + fmt(py.paidAmount || 0) + '</div>' +
      '<div style="font-size:10px;color:var(--text3)">' + fmt(py.remaining || 0) + ' left</div>' +
      '</div>' +
      '</div>' +
      '<div style="background:var(--bg3);height:3px;margin:0 12px">' +
      '<div style="height:100%;width:' + pct.toFixed(1) + '%;background:' + color + ';border-radius:2px"></div>' +
      '</div>' +
      (payments.length > 0
        ? '<div style="padding:0 12px 7px">' +
        '<div style="font-size:10px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:.6px;padding:7px 0 4px;border-top:1px solid var(--border);display:flex;align-items:center;gap:5px;cursor:pointer" onclick="_pyToggleHistPay(\'' + py.id + '\',this)">' +
        '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>' +
        payments.length + ' Payment' + (payments.length !== 1 ? 's' : '') +
        '<svg class="py-hpay-chevron" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m19.5 8.25-7.5 7.5-7.5-7.5"/></svg>' +
        '</div>' +
        '<div id="py-hpay-' + py.id + '" class="py-hpay-body">' +
        payments.slice(0, 3).map(function (pay) {
          const acc = db.accounts.find(function (a) { return a.id === pay.accountId; });
          const mths = pay.months || 1;
          const isOpening = !!pay.isOpening;
          return '<div style="display:flex;align-items:center;justify-content:space-between;padding:4px 0;border-bottom:1px solid var(--border)">' +
            '<div style="display:flex;align-items:center;gap:7px">' +
            '<div style="width:20px;height:20px;border-radius:50%;background:' + (isOpening ? 'var(--amber-bg)' : 'var(--emerald-bg)') + ';display:flex;align-items:center;justify-content:center;flex-shrink:0">' +
            '<svg width="10" height="10" fill="none" stroke="' + (isOpening ? 'var(--amber)' : 'var(--emerald)') + '" stroke-width="2.5" viewBox="0 0 24 24"><path class="py-draw-check" d="m4.5 12.75 6 6 9-13.5"/></svg>' +
            '</div>' +
            '<span style="font-family:var(--font);font-size:12px;font-weight:700">' + fmt(pay.amount) + '</span>' +
            (isOpening ? '<span style="font-size:9px;background:var(--amber-bg);color:var(--amber);padding:1px 5px;border-radius:3px">Opening</span>' : '') +
            (mths > 1 && !isOpening ? '<span style="font-size:9px;background:var(--blue-bg);color:var(--blue);padding:1px 4px;border-radius:3px">' + mths + 'M</span>' : '') +
            '</div>' +
            '<span style="font-size:11px;color:var(--text3)">' + fmtDate(pay.date) + (acc ? ' · ' + esc(acc.name) : '') + '</span>' +
            '</div>';
        }).join('') +
        (payments.length > 3 ? '<div style="text-align:center;padding:5px 0 2px;font-size:11px;color:var(--blue);font-weight:700;cursor:pointer" data-pid="' + py.id + '" onclick="openPayableDetail(this.dataset.pid)">View all ' + payments.length + ' payments →</div>' : '') +
        '</div>' +
        '</div>'
        : '<div style="font-size:12px;color:var(--text3);text-align:center;padding:8px 12px">No payments recorded yet</div>') +
      '</div>';
  });
  html += '</div>';

  listWrap.innerHTML = html + _pyPagination('history', _pyHistoryPage, all.length, PY_HISTORY_PER_PAGE);
  _pyRunAnimations();
  _pyAttachScrollReveal();
}

function openPayableHistory(id) {
  const py = db.payables.find(p => p.id === id); if (!py) return;
  const payments = (py.payments || []).sort((a, b) => b.date?.localeCompare(a.date) || 0);
  const color = PAYABLE_COLORS[py.type] || 'var(--text2)';
  document.getElementById('payable-history-title').textContent = py.name + ' — Payment History';
  document.getElementById('payable-history-detail').innerHTML =
    '<div style="background:var(--bg3);border-radius:12px;padding:12px 14px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;text-align:center">' +
    '<div><div style="font-family:var(--mono);font-size:14px;font-weight:700;color:var(--income)">' + fmt(py.paidAmount || 0) + '</div><div style="font-size:10px;color:var(--text3)">Total Paid</div></div>' +
    '<div><div style="font-family:var(--mono);font-size:14px;font-weight:700;color:' + color + '">' + fmt(py.remaining || 0) + '</div><div style="font-size:10px;color:var(--text3)">Remaining</div></div>' +
    '<div><div style="font-family:var(--mono);font-size:14px;font-weight:700">' + payments.length + '</div><div style="font-size:10px;color:var(--text3)">Payments</div></div>' +
    '</div>';
  if (!payments.length) {
    document.getElementById('payable-history-list').innerHTML = '<div style="text-align:center;padding:20px;color:var(--text3);font-size:13px">No payments recorded yet for this payable.</div>';
  } else {
    let pHTML = '<div class="card" style="margin-top:0">';
    payments.forEach(function (pay) {
      const acc = db.accounts.find(a => a.id === pay.accountId);
      const months = pay.months || 1;
      let coverageHtml = '';
      if (months > 1 && py.dueDay) {
        const payDate = new Date(pay.date + 'T00:00:00');
        let firstDue = new Date(payDate.getFullYear(), payDate.getMonth(), py.dueDay);
        if (firstDue < payDate) firstDue = new Date(payDate.getFullYear(), payDate.getMonth() + 1, py.dueDay);
        const lastDue = new Date(firstDue.getFullYear(), firstDue.getMonth() + months - 1, py.dueDay);
        const fd = firstDue.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        const ld = lastDue.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        coverageHtml = '<div style="font-size:9px;color:var(--blue-l);font-weight:600">📅 ' + fd + ' — ' + ld + '</div>';
      }
      const mBadge = months > 1 ? '<span style="font-size:8px;font-weight:700;background:var(--blue-bg);color:var(--blue-l);padding:1px 5px;border-radius:4px;margin-left:4px">' + months + 'M</span>' : '';
      pHTML += '<div style="display:flex;justify-content:space-between;align-items:flex-start;padding:10px 0;border-bottom:1px solid var(--border)">' +
        '<div>' +
        '<div style="font-size:12px;font-weight:600;color:var(--income)">+' + fmt(pay.amount) + mBadge + '</div>' +
        '<div style="font-size:10px;color:var(--text3)">' + fmtDate(pay.date) + (acc ? ' · ' + acc.name : '') + (pay.ref ? ' · ' + pay.ref : '') + '</div>' +
        coverageHtml +
        '</div>' +
        '<div style="font-size:10px;color:var(--income)">✓ Paid</div>' +
        '</div>';
    });
    pHTML += '</div>';
    document.getElementById('payable-history-list').innerHTML = pHTML;
  }
  openModal('modal-payable-history');
}
function renderRecurringScreenStandalone() {
  const el = document.getElementById('recurring-screen-content');
  if (!el) return;

  // Only do the full render (including search bar) on first load or tab switch
  if (!document.getElementById('rc-list-content')) {
    // Init state
    if (!window._rcSearch) window._rcSearch = '';
    if (!window._rcDueFilter) window._rcDueFilter = 'all';

    el.innerHTML = `
      <div style="padding:10px 14px 6px;display:flex;gap:8px;align-items:center">
        <div class="tx-search-wrap" style="flex:1">
          <span class="tx-search-icon">
            <svg width="15" height="15" fill="none" viewBox="0 0 24 24" stroke-width="2.2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"/></svg>
          </span>
          <input class="tx-search-input" id="rc-search" type="text"
            value="${esc(window._rcSearch)}"
            placeholder="Search recurring rules…"
            oninput="_rcOnSearch(this.value)">
          <button class="acctx-search-clear" id="rc-search-clear"
            onclick="_rcClearSearch()"
            style="display:${window._rcSearch ? 'flex' : 'none'}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <select id="rc-due-filter" onchange="_rcOnDueFilter(this.value)"
          style="background:var(--bg3);border:1px solid var(--border);border-radius:10px;padding:0 10px;height:36px;font-size:12px;font-weight:600;color:var(--text2);cursor:pointer;font-family:var(--font);min-width:110px">
          <option value="all"${window._rcDueFilter === 'all' ? ' selected' : ''}>All</option>
          <option value="today"${window._rcDueFilter === 'today' ? ' selected' : ''}>Due Today</option>
          <option value="3days"${window._rcDueFilter === '3days' ? ' selected' : ''}>Next 3 Days</option>
          <option value="7days"${window._rcDueFilter === '7days' ? ' selected' : ''}>Next 7 Days</option>
          <option value="overdue"${window._rcDueFilter === 'overdue' ? ' selected' : ''}>Overdue</option>
        </select>
      </div>
      <div id="rc-list-content"></div>`;
  }

  _renderRcList();
}

function _rcOnSearch(val) {
  window._rcSearch = val;
  const clr = document.getElementById('rc-search-clear');
  if (clr) clr.style.display = val ? 'flex' : 'none';
  _renderRcList();
}
function _rcClearSearch() {
  window._rcSearch = '';
  const inp = document.getElementById('rc-search');
  const clr = document.getElementById('rc-search-clear');
  if (inp) { inp.value = ''; inp.focus(); }
  if (clr) clr.style.display = 'none';
  _renderRcList();
}
function _rcOnDueFilter(val) {
  window._rcDueFilter = val;
  _renderRcList();
}

function _renderRcList() {
  const wrap = document.getElementById('rc-list-content');
  if (!wrap) return;
  // Re-use existing renderer — swap IDs briefly
  const prev = document.getElementById('goals-content');
  const originalContent = prev ? prev.innerHTML : '';
  if (prev) prev.id = 'goals-content-tmp';
  wrap.id = 'goals-content';
  renderRecurringList();
  wrap.id = 'rc-list-content';
  if (prev) { prev.id = 'goals-content'; prev.innerHTML = originalContent; }
}
function renderPlannedScreenStandalone() {
  const el = document.getElementById('planned-screen-content');
  if (!el) return;
  const prev = document.getElementById('goals-content');
  const originalContent = prev ? prev.innerHTML : '';
  if (prev) prev.id = 'goals-content-tmp';
  el.id = 'goals-content';
  renderPlannedTab();
  el.id = 'planned-screen-content';
  if (prev) { prev.id = 'goals-content'; prev.innerHTML = originalContent; }
}
function renderQRScreenStandalone() {
  const el = document.getElementById('qr-screen-content');
  if (!el) return;
  const subTabsHTML = `<div class="qr-subtabs" style="padding-top:12px">
    <button class="qr-subtab${currentQRSubTab === 'received' ? ' active' : ''}" onclick="switchQRSubTab('received',this);renderQRScreenStandalone()"><svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 3.75 9.375v-4.5ZM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 0 1-1.125-1.125v-4.5ZM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 13.5 9.375v-4.5Z"/><path d="M6.75 6.75h.75v.75h-.75v-.75ZM6.75 16.5h.75v.75h-.75V16.5ZM16.5 6.75h.75v.75h-.75v-.75ZM13.5 13.5h.75v.75h-.75V13.5ZM13.5 19.5h.75v.75h-.75v-.75ZM19.5 13.5h.75v.75h-.75V13.5ZM19.5 19.5h.75v.75h-.75v-.75ZM16.5 16.5h.75v.75h-.75V16.5Z"/></svg> My QR Codes</button>
    <button class="qr-subtab${currentQRSubTab === 'contacts' ? ' active' : ''}" onclick="switchQRSubTab('contacts',this);renderQRScreenStandalone()"><svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z"/></svg> QR Contacts</button>
  </div>`;

  if (currentQRSubTab === 'received') {
    if (!db.qrCodes.length) {
      el.innerHTML = subTabsHTML + `<div class="empty"><div class="empty-icon" style="font-size:36px;margin-bottom:12px">
        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" fill="none" viewBox="0 0 24 24" stroke-width="1.3" stroke="currentColor" style="color:var(--text3);opacity:.4"><path d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 3.75 9.375v-4.5ZM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 0 1-1.125-1.125v-4.5ZM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 13.5 9.375v-4.5Z"/></svg></div>
        <p>No QR codes yet.<br>Tap <strong>+ Add QR</strong> to add your GCash, Maya, or bank QR code.</p></div>`;
      return;
    }
    // State
    if (!window._qrSearch) window._qrSearch = '';
    if (!window._qrSort) window._qrSort = 'az';
    if (window._qrPage === undefined) window._qrPage = 0;

    const qrSearchBar = `<div style="display:flex;gap:8px;padding:10px 14px 4px;align-items:center">
      <div style="flex:1;display:flex;align-items:center;gap:8px;background:var(--bg3);border:1px solid var(--border);border-radius:10px;padding:0 10px;height:36px;position:relative">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" style="color:var(--text3);flex-shrink:0"><path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"/></svg>
        <input id="qr-search-input" type="text" placeholder="Search QR codes…" value="${esc(window._qrSearch)}"
          style="flex:1;background:none;border:none;outline:none;font-size:13px;color:var(--text);font-family:var(--font);padding-right:24px"
          oninput="_qrOnSearch(this.value)">
        <button id="qr-search-clear"
          onclick="_qrOnSearch('');document.getElementById('qr-search-input').value=''"
          style="display:${window._qrSearch ? 'flex' : 'none'};position:absolute;right:8px;top:50%;transform:translateY(-50%);background:var(--bg2);border:none;border-radius:50%;width:18px;height:18px;align-items:center;justify-content:center;cursor:pointer;color:var(--text3);font-size:11px;line-height:1;padding:0;flex-shrink:0">✕</button>
      </div>
      <button id="qr-sort-btn"
        onclick="window._qrSort=window._qrSort==='az'?'za':'az';window._qrPage=0;document.getElementById('qr-sort-btn').textContent=window._qrSort==='az'?'A → Z':'Z → A';_renderQrList()"
        style="background:var(--bg3);border:1px solid var(--border);border-radius:10px;padding:0 12px;height:36px;font-size:11px;font-weight:700;color:var(--text2);cursor:pointer;white-space:nowrap;font-family:var(--font)">
        ${window._qrSort === 'az' ? 'A → Z' : 'Z → A'}
      </button>
    </div>
    <div id="qr-list-wrap"></div>`;

    el.innerHTML = subTabsHTML + qrSearchBar;
    _renderQrList();
  } else {
    const typeLabel = { 'friend': 'Friend', 'family': 'Family', 'colleague': 'Colleague', 'person': 'Person', 'merchant': 'Merchant', 'supplier': 'Supplier', 'business': 'Business', 'other': 'Other' };
    if (!db.qrContacts.length) {
      el.innerHTML = subTabsHTML + `<div class="empty"><div class="empty-icon">
        <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" fill="none" viewBox="0 0 24 24" stroke-width="1.3" stroke="currentColor" style="color:var(--text3);opacity:.4"><path d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z"/></svg></div>
        <p>No QR contacts yet.<br>Tap <strong>+ Add QR</strong> to save someone's QR code.</p></div>`;
      return;
    }

    // State
    if (!window._qrcSearch) window._qrcSearch = '';
    if (!window._qrcSort) window._qrcSort = 'az';
    if (window._qrcPage === undefined) window._qrcPage = 0;
    const PAGE_SIZE = 20;

    // Heroic type icon helper
    const typeIconSvg = (type) => {
      if (typeof QRC_TYPES === 'undefined') return '';
      const t = QRC_TYPES.find(x => x.value === type);
      return t ? `<span style="display:inline-flex;width:12px;height:12px;vertical-align:middle;margin-right:3px;color:var(--text3)">${t.svg}</span>` : '';
    };

    // Last paid helper — excludes fee transactions
    const lastPaid = (c) => {
      const prefix = 'qr: ' + c.name.toLowerCase();
      const tx = db.transactions.filter(t => {
        const r = (t.ref || '').toLowerCase(), d = (t.desc || '').toLowerCase();
        const isQrMatch = r.startsWith(prefix) || d.startsWith(prefix);
        const isFee = (t.category || '').toLowerCase().includes('fee') || (t.desc || '').toLowerCase().startsWith('transaction fee');
        return isQrMatch && t.type === 'expense' && !isFee;
      }).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))[0];
      if (!tx) return '';
      const dl = tx.date === today() ? 'Today' : new Date(tx.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      return `<div style="text-align:right;flex-shrink:0"><div style="font-size:12px;font-weight:700;color:var(--rose)">−${fmt(tx.amount)}</div><div style="font-size:10px;color:var(--text3);margin-top:1px">${dl}</div></div>`;
    };

    // Filter + sort
    const q = window._qrcSearch.toLowerCase();
    let list = [...db.qrContacts].filter(c => !q || c.name.toLowerCase().includes(q) || (c.accountInfo || '').toLowerCase().includes(q));
    if (window._qrcSort === 'az') list.sort((a, b) => a.name.localeCompare(b.name));
    else list.sort((a, b) => b.name.localeCompare(a.name));

    const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
    window._qrcPage = Math.min(window._qrcPage, totalPages - 1);
    const paginated = list.slice(window._qrcPage * PAGE_SIZE, (window._qrcPage + 1) * PAGE_SIZE);

    // Search + sort bar
    const searchBar = `<div style="display:flex;gap:8px;padding:10px 14px 4px;align-items:center">
      <div style="flex:1;display:flex;align-items:center;gap:8px;background:var(--bg3);border:1px solid var(--border);border-radius:10px;padding:0 10px;height:36px;position:relative">
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" style="color:var(--text3);flex-shrink:0"><path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z"/></svg>
        <input id="qrc-search-input" type="text" placeholder="Search contacts…" value="${esc(window._qrcSearch)}"
          style="flex:1;background:none;border:none;outline:none;font-size:13px;color:var(--text);font-family:var(--font);padding-right:24px"
          oninput="_qrcOnSearch(this.value)">
        <button id="qrc-search-clear"
          onclick="_qrcOnSearch('');this.closest('div').querySelector('#qrc-search-input').value=''"
          style="display:${window._qrcSearch ? 'flex' : 'none'};position:absolute;right:8px;top:50%;transform:translateY(-50%);background:var(--bg2);border:none;border-radius:50%;width:18px;height:18px;align-items:center;justify-content:center;cursor:pointer;color:var(--text3);font-size:11px;line-height:1;padding:0;flex-shrink:0">✕</button>
      </div>
      <button id="qrc-sort-btn" onclick="window._qrcSort=window._qrcSort==='az'?'za':'az';window._qrcPage=0;document.getElementById('qrc-sort-btn').textContent=window._qrcSort==='az'?'A → Z':'Z → A';_renderQrcList()"
        style="background:var(--bg3);border:1px solid var(--border);border-radius:10px;padding:0 12px;height:36px;font-size:11px;font-weight:700;color:var(--text2);cursor:pointer;white-space:nowrap;font-family:var(--font)">
        ${window._qrcSort === 'az' ? 'A → Z' : 'Z → A'}
      </button>
    </div>`;

    const rows = paginated.map(c => {
      const initials = c.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
      const avatarInner = c.profileImage
        ? `<img src="${c.profileImage}" alt="${esc(c.name)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`
        : `<span style="font-size:14px;font-weight:700;color:var(--blue-l)">${initials}</span>`;
      const label = typeLabel[c.type] || 'Person';
      const subText = typeIconSvg(c.type) + label + (c.accountInfo ? ' · ' + c.accountInfo : '');
      const lp = lastPaid(c);
      return `<div class="qr-list-row" onclick="openQRDetail('${c.id}','contact')">
        <div class="qr-list-avatar" style="background:${c.profileImage ? 'transparent' : 'var(--blue-bg)'}">${avatarInner}</div>
        <div class="qr-list-info" style="flex:1;min-width:0">
          <div class="qr-list-name">${esc(c.name)}</div>
          <div class="qr-list-sub" style="display:flex;align-items:center">${subText}</div>
        </div>
        ${lp || `<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M8.25 4.5l7.5 7.5-7.5 7.5"/></svg>`}
      </div>`;
    }).join('');

    let pager = '';
    if (totalPages > 1) {
      const s = window._qrcPage * PAGE_SIZE + 1, e = Math.min((window._qrcPage + 1) * PAGE_SIZE, list.length);
      pager = `<div class="acctx-pager" style="margin:6px 14px 10px">
        <button class="acctx-pg-btn" ${window._qrcPage === 0 ? 'disabled' : ''} onclick="window._qrcPage--;renderQRScreenStandalone()">← Prev</button>
        <span class="acctx-pg-info">${s}–${e} of ${list.length}</span>
        <button class="acctx-pg-btn" ${window._qrcPage >= totalPages - 1 ? 'disabled' : ''} onclick="window._qrcPage++;renderQRScreenStandalone()">Next →</button>
      </div>`;
    }

    el.innerHTML = subTabsHTML + searchBar + '<div id="qrc-list-wrap"></div>';
    _renderQrcList();
  }
}

function _qrcOnSearch(val) {
  window._qrcSearch = val;
  window._qrcPage = 0;
  const clr = document.getElementById('qrc-search-clear');
  if (clr) clr.style.display = val ? 'flex' : 'none';
  _renderQrcList();
}

function _qrOnSearch(val) {
  window._qrSearch = val;
  window._qrPage = 0;
  const clr = document.getElementById('qr-search-clear');
  if (clr) clr.style.display = val ? 'flex' : 'none';
  _renderQrList();
}

function _renderQrList() {
  const wrap = document.getElementById('qr-list-wrap');
  if (!wrap) return;
  const PAGE_SIZE = 20;
  const q = (window._qrSearch || '').toLowerCase();
  let list = [...db.qrCodes].filter(qr => !q || qr.label.toLowerCase().includes(q) || (qr.owner || '').toLowerCase().includes(q));
  if ((window._qrSort || 'az') === 'az') list.sort((a, b) => a.label.localeCompare(b.label));
  else list.sort((a, b) => b.label.localeCompare(a.label));
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  window._qrPage = Math.min(window._qrPage || 0, totalPages - 1);
  const paginated = list.slice(window._qrPage * PAGE_SIZE, (window._qrPage + 1) * PAGE_SIZE);
  const rows = paginated.map(qr => {
    const acc = qr.linkedAccount ? db.accounts.find(a => a.id === qr.linkedAccount) : null;
    const iconBg = acc ? (acc.color || '#3B82F6') + '22' : 'var(--bg3)';
    const iconColor = acc ? (acc.color || '#3B82F6') : 'var(--text3)';
    const iconSvg = acc ? accIconSvg(acc.type, iconColor, 18) : '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 3.75 9.375v-4.5ZM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 0 1-1.125-1.125v-4.5ZM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 13.5 9.375v-4.5Z"/><path d="M6.75 6.75h.75v.75h-.75v-.75ZM6.75 16.5h.75v.75h-.75V16.5ZM16.5 6.75h.75v.75h-.75v-.75ZM13.5 13.5h.75v.75h-.75V13.5ZM19.5 13.5h.75v.75h-.75V13.5ZM16.5 16.5h.75v.75h-.75V16.5Z"/></svg>';
    const subText = [qr.owner, acc ? acc.name : ''].filter(Boolean).join(' · ');
    return `<div class="qr-list-row" onclick="openQRDetail('${qr.id}','my')"><div class="qr-list-icon" style="background:${iconBg};border:1px solid ${iconColor}44">${iconSvg}</div><div class="qr-list-info"><div class="qr-list-name">${esc(qr.label)}</div><div class="qr-list-sub">${subText}</div></div><svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M8.25 4.5l7.5 7.5-7.5 7.5"/></svg></div>`;
  }).join('');
  let pager = '';
  if (totalPages > 1) {
    const s = window._qrPage * PAGE_SIZE + 1, e = Math.min((window._qrPage + 1) * PAGE_SIZE, list.length);
    pager = `<div class="acctx-pager" style="margin:6px 14px 10px"><button class="acctx-pg-btn" ${window._qrPage === 0 ? 'disabled' : ''} onclick="window._qrPage--;_renderQrList()">← Prev</button><span class="acctx-pg-info">${s}–${e} of ${list.length}</span><button class="acctx-pg-btn" ${window._qrPage >= totalPages - 1 ? 'disabled' : ''} onclick="window._qrPage++;_renderQrList()">Next →</button></div>`;
  }
  wrap.innerHTML = `<div class="qr-list">` + rows + `</div>` + pager;
}

function _renderQrcList() {
  const wrap = document.getElementById('qrc-list-wrap');
  if (!wrap) return;
  const typeLabel = { 'friend': 'Friend', 'family': 'Family', 'colleague': 'Colleague', 'person': 'Person', 'merchant': 'Merchant', 'supplier': 'Supplier', 'business': 'Business', 'other': 'Other' };
  const typeIconSvg = (type) => {
    if (typeof QRC_TYPES === 'undefined') return '';
    const t = QRC_TYPES.find(x => x.value === type);
    return t ? `<span style="display:inline-flex;width:12px;height:12px;vertical-align:middle;margin-right:3px;color:var(--text3)">${t.svg}</span>` : '';
  };
  const lastPaid = (c) => {
    const prefix = 'qr: ' + c.name.toLowerCase();
    const tx = db.transactions.filter(t => {
      const r = (t.ref || '').toLowerCase(), d = (t.desc || '').toLowerCase();
      const isQrMatch = r.startsWith(prefix) || d.startsWith(prefix);
      const isFee = (t.category || '').toLowerCase().includes('fee') || (t.desc || '').toLowerCase().startsWith('transaction fee');
      return isQrMatch && t.type === 'expense' && !isFee;
    }).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))[0];
    if (!tx) return '';
    const dl = tx.date === today() ? 'Today' : new Date(tx.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `<div style="text-align:right;flex-shrink:0"><div style="font-size:12px;font-weight:700;color:var(--rose)">−${fmt(tx.amount)}</div><div style="font-size:10px;color:var(--text3);margin-top:1px">${dl}</div></div>`;
  };
  const PAGE_SIZE = 20;
  const q = (window._qrcSearch || '').toLowerCase();
  let list = [...db.qrContacts].filter(c => !q || c.name.toLowerCase().includes(q) || (c.accountInfo || '').toLowerCase().includes(q));
  if ((window._qrcSort || 'az') === 'az') list.sort((a, b) => a.name.localeCompare(b.name));
  else list.sort((a, b) => b.name.localeCompare(a.name));
  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  window._qrcPage = Math.min(window._qrcPage || 0, totalPages - 1);
  const paginated = list.slice(window._qrcPage * PAGE_SIZE, (window._qrcPage + 1) * PAGE_SIZE);
  const rows = paginated.map(c => {
    const initials = c.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
    const avatarInner = c.profileImage ? `<img src="${c.profileImage}" alt="${esc(c.name)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">` : `<span style="font-size:14px;font-weight:700;color:var(--blue-l)">${initials}</span>`;
    const label = typeLabel[c.type] || 'Person';
    const subText = typeIconSvg(c.type) + label + (c.accountInfo ? ' · ' + c.accountInfo : '');
    const lp = lastPaid(c);
    return `<div class="qr-list-row" onclick="openQRDetail('${c.id}','contact')"><div class="qr-list-avatar" style="background:${c.profileImage ? 'transparent' : 'var(--blue-bg)'}">${avatarInner}</div><div class="qr-list-info" style="flex:1;min-width:0"><div class="qr-list-name">${esc(c.name)}</div><div class="qr-list-sub" style="display:flex;align-items:center">${subText}</div></div>${lp || '<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="M8.25 4.5l7.5 7.5-7.5 7.5"/></svg>'}</div>`;
  }).join('');
  let pager = '';
  if (totalPages > 1) {
    const s = window._qrcPage * PAGE_SIZE + 1, e = Math.min((window._qrcPage + 1) * PAGE_SIZE, list.length);
    pager = `<div class="acctx-pager" style="margin:6px 14px 10px"><button class="acctx-pg-btn" ${window._qrcPage === 0 ? 'disabled' : ''} onclick="window._qrcPage--;_renderQrcList()">← Prev</button><span class="acctx-pg-info">${s}–${e} of ${list.length}</span><button class="acctx-pg-btn" ${window._qrcPage >= totalPages - 1 ? 'disabled' : ''} onclick="window._qrcPage++;_renderQrcList()">Next →</button></div>`;
  }
  wrap.innerHTML = `<div class="qr-list">` + rows + '</div>' + pager;
}
