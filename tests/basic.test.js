/**
 * tests/basic.test.js
 * Paste into browser DevTools console after app loads, or:
 *   runAllTests()
 */
function assert(cond, label) {
  console.log((cond ? '✅' : '❌') + ' ' + label);
}
function runAllTests() {
  console.clear();
  console.log('═══ Lumi Tests ═══');

  // Layer 1 — config.js
  assert(typeof ICONS             === 'object',    'config: ICONS');
  assert(typeof DB_KEY            === 'string',    'config: DB_KEY');
  assert(Array.isArray(EXPENSE_CATS),              'config: EXPENSE_CATS');

  // Layer 2 — helpers.js / apiService.js
  assert(typeof fmt               === 'function',  'helpers: fmt');
  assert(typeof today             === 'function',  'helpers: today');
  assert(typeof uid               === 'function',  'helpers: uid');
  assert(typeof esc               === 'function',  'helpers: esc');
  assert(typeof loadDB            === 'function',  'apiService: loadDB');
  assert(typeof saveDB            === 'function',  'apiService: saveDB');

  // Layer 3 — components
  assert(typeof showToast         === 'function',  'modal: showToast');
  assert(typeof openModal         === 'function',  'modal: openModal');
  assert(typeof closeModal        === 'function',  'modal: closeModal');
  assert(typeof showScreen        === 'function',  'navbar: showScreen');
  assert(typeof saveTx            === 'function',  'formHandler: saveTx');

  // Layer 4 — screens
  assert(typeof renderHome        === 'function',  'home: renderHome');
  assert(typeof renderTransactions=== 'function',  'transactions: renderTransactions');
  assert(typeof renderReports     === 'function',  'reports: renderReports');
  assert(typeof renderSettings    === 'function',  'settings: renderSettings');
  assert(typeof renderPayables    === 'function',  'payables: renderPayables');
  assert(typeof renderBudget      === 'function',  'budget: renderBudget');
  assert(typeof renderGoals       === 'function',  'goals: renderGoals');
  assert(typeof renderCalendar    === 'function',  'calendar: renderCalendar');
  assert(typeof renderRecurring   === 'function',  'recurring: renderRecurring');
  assert(typeof initTheme         === 'function',  'theme: initTheme');
  assert(typeof onSmartInput      === 'function',  'ai: onSmartInput');
  assert(typeof buildDemoData     === 'function',  'demo: buildDemoData');

  // DB shape
  assert(Array.isArray(db.accounts),              'db.accounts array');
  assert(Array.isArray(db.transactions),          'db.transactions array');
  assert(typeof db.settings       === 'object',   'db.settings object');

  // Sanity
  assert(/^\d{4}-\d{2}-\d{2}$/.test(today()),    'today() format');
  assert(uid() !== uid(),                         'uid() unique');

  console.log('═══ Done ═══');
}
if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', () => setTimeout(runAllTests, 2500));
}

