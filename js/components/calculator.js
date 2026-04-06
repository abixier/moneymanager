// ===== INLINE CALCULATOR SHEET =====
// Replaces the native keyboard for the amount field.
// Supports: digits, decimal, +, −, ×, ÷, %, ±, C, ⌫, =

let _calcExpr = '0';     // what the display shows
let _calcJustResult = false;  // did we just hit = ?

/* ── Open / Close ──────────────────────────────────────────── */
function openCalcSheet() {
  // Support targeting any amount field via window._calcTarget
  const targetId = window._calcTarget || 'tx-amount';
  const targetEl = document.getElementById(targetId);
  const cur = targetEl ? targetEl.value : '';
  _calcExpr = (cur && parseFloat(cur) > 0) ? cur : '0';
  _calcJustResult = false;
  _calcRender();

  document.getElementById('calc-sheet-overlay').style.display = 'block';
  document.getElementById('calc-sheet').style.display = 'block';
  // scroll the parent modal to top
  const modalId = targetId === 'pl-amount' ? '#modal-planned .modal' : targetId === 'pay-amount' ? '#modal-pay-payable .modal' : targetId === 'recur-amount'  ? '#modal-recur .modal' : '#modal-tx .modal';
  const modal = document.querySelector(modalId);
  if (modal) modal.scrollTo({ top: 0, behavior: 'smooth' });
}

function closeCalcSheet() {
  document.getElementById('calc-sheet-overlay').style.display = 'none';
  document.getElementById('calc-sheet').style.display = 'none';
  window._calcTarget = null;
}

/* ── Confirm: push result to amount field ──────────────────── */
function calcConfirm() {
  let result = _calcEvaluate(_calcExpr);
  if (result === null || isNaN(result) || !isFinite(result)) {
    result = 0;
  }
  // Round to 2 decimal places
  result = Math.round(result * 100) / 100;
  if (result < 0) result = 0;

  const targetId = window._calcTarget || 'tx-amount';
  const amountEl = document.getElementById(targetId);
  if (amountEl) {
    amountEl.value = result > 0 ? result : '';
    // trigger appropriate balance check
    if (targetId === 'pl-amount') {
      if (typeof checkPlannedBalance === 'function') checkPlannedBalance();
    } else if (targetId === 'pay-amount') {
      if (typeof checkPayableWarning === 'function') checkPayableWarning();
    } else if (targetId === 'py-total') {
      // no-op — savePayable validates on submit
    } else {
      if (typeof checkBalanceWarning === 'function') checkBalanceWarning();
    }
  }
  // Reset target back to default
  window._calcTarget = null;
  closeCalcSheet();
}

/* ── = button: evaluate and show result in display ────────── */
function calcEquals() {
  const val = _calcEvaluate(_calcExpr);
  if (val !== null && !isNaN(val) && isFinite(val)) {
    _calcExpr = String(Math.round(val * 100) / 100);
    _calcJustResult = true;
    _calcRender();
  }
}

/* ── Button input handler ──────────────────────────────────── */
function calcInput(key) {
  const ops = ['+', '−', '×', '÷'];

  if (key === 'C') {
    _calcExpr = '0';
    _calcJustResult = false;
  }
  else if (key === '⌫') {
    if (_calcExpr.length <= 1) {
      _calcExpr = '0';
    } else {
      _calcExpr = _calcExpr.slice(0, -1);
      // If we deleted to a trailing operator, remove it too
      const lastChar = _calcExpr.slice(-1);
      if (ops.includes(lastChar)) _calcExpr = _calcExpr.slice(0, -1) || '0';
    }
    _calcJustResult = false;
  }
  else if (key === '±') {
    // Toggle sign of last number segment
    const parts = _calcExpr.split(/([+\−×÷])/);
    const last = parts[parts.length - 1];
    if (last.startsWith('-')) {
      parts[parts.length - 1] = last.slice(1);
    } else if (last !== '' && last !== '0') {
      parts[parts.length - 1] = '-' + last;
    }
    _calcExpr = parts.join('');
  }
  else if (key === '%') {
    // Apply % to the current expression result
    const val = _calcEvaluate(_calcExpr);
    if (val !== null) {
      _calcExpr = String(Math.round((val / 100) * 1e10) / 1e10);
      _calcJustResult = true;
    }
  }
  else if (ops.includes(key)) {
    // If last char is an operator, replace it
    const last = _calcExpr.slice(-1);
    if (ops.includes(last)) {
      _calcExpr = _calcExpr.slice(0, -1) + key;
    } else {
      if (_calcJustResult) _calcJustResult = false;
      _calcExpr += key;
    }
  }
  else if (key === '.') {
    // Only one decimal per number segment
    const parts = _calcExpr.split(/[+\−×÷]/);
    const last = parts[parts.length - 1];
    if (!last.includes('.')) {
      _calcExpr += (_calcExpr === '0') ? '0.' : '.';
    }
    _calcJustResult = false;
  }
  else {
    // Digit
    if (_calcJustResult) {
      // Start fresh after a result
      _calcExpr = key;
      _calcJustResult = false;
    } else if (_calcExpr === '0') {
      _calcExpr = key;
    } else {
      _calcExpr += key;
    }
  }

  _calcRender();
}

/* ── Render display ─────────────────────────────────────────── */
function _calcRender() {
  const exprEl   = document.getElementById('calc-expression');
  const previewEl = document.getElementById('calc-preview');
  if (!exprEl) return;

  // Show expression with nicer operators
  exprEl.textContent = _calcExpr;

  // Show live preview if expression is complete
  const hasOp = /[+\−×÷]/.test(_calcExpr);
  if (hasOp && previewEl) {
    const val = _calcEvaluate(_calcExpr);
    if (val !== null && !isNaN(val) && isFinite(val)) {
      const display = Math.round(val * 100) / 100;
      previewEl.textContent = '= ' + display.toLocaleString();
    } else {
      previewEl.textContent = '';
    }
  } else if (previewEl) {
    previewEl.textContent = '';
  }
}

/* ── Safe evaluator — no eval() ────────────────────────────── */
function _calcEvaluate(expr) {
  try {
    // Normalise operators
    const safe = expr
      .replace(/÷/g, '/')
      .replace(/×/g, '*')
      .replace(/−/g, '-');

    // Remove trailing operator
    const cleaned = safe.replace(/[+\-*/]$/, '');
    if (cleaned === '' || cleaned === '-') return null;

    // Validate — only digits, operators, decimal, parentheses, negative sign
    if (!/^-?[\d.+\-*/()]+$/.test(cleaned)) return null;

    // Use Function constructor for safe eval (no scope leakage)
    // eslint-disable-next-line no-new-func
    const result = new Function('return ' + cleaned)();
    return typeof result === 'number' ? result : null;
  } catch {
    return null;
  }
}