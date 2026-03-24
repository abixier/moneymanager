/**
 * currency.test.js
 * Unit tests for the global currency/amount formatting system.
 * Run in browser DevTools: runCurrencyTests()
 * Or paste into console after app loads.
 */

(function() {
  let _pass = 0, _fail = 0;

  function assert(cond, label, got, expected) {
    if (cond) {
      console.log(`✅ ${label}`);
      _pass++;
    } else {
      console.warn(`❌ ${label}`);
      if (got !== undefined) console.warn(`   got:      ${JSON.stringify(got)}`);
      if (expected !== undefined) console.warn(`   expected: ${JSON.stringify(expected)}`);
      _fail++;
    }
  }

  function withConfig(overrides, fn) {
    // Temporarily apply settings and restore
    const orig = {
      showDecimals:    db.settings.showDecimals,
      decimalRounding: db.settings.decimalRounding,
      roundingMode:    db.settings.roundingMode,
    };
    Object.assign(db.settings, overrides);
    try { fn(); } finally { Object.assign(db.settings, orig); }
  }

  window.runCurrencyTests = function() {
    _pass = 0; _fail = 0;
    console.clear();
    console.log('══════════════════════════════════════');
    console.log('  CURRENCY FORMATTER — UNIT TESTS');
    console.log('══════════════════════════════════════');

    // ─── 1. getCurrencyConfig defaults ────────────────────────
    console.log('\n── 1. getCurrencyConfig defaults');
    withConfig({ showDecimals: undefined, decimalRounding: undefined, roundingMode: undefined }, () => {
      const cfg = getCurrencyConfig();
      assert(cfg.enableDecimal === true,       'default enableDecimal = true');
      assert(cfg.roundingPrecision === 2,      'default precision = 2');
      assert(cfg.roundingMode === 'HALF_UP',   'default mode = HALF_UP');
    });

    // ─── 2. roundHalfUp ───────────────────────────────────────
    console.log('\n── 2. roundHalfUp');
    assert(roundHalfUp(1.005, 2) === 1.01,   'roundHalfUp 1.005 → 1.01');
    assert(roundHalfUp(1.004, 2) === 1.00,   'roundHalfUp 1.004 → 1.00');
    assert(roundHalfUp(-1.005, 2) === -1.01, 'roundHalfUp -1.005 → -1.01 (negative)');
    assert(roundHalfUp(0.5, 0) === 1,        'roundHalfUp 0.5 → 1 (0dp)');
    assert(roundHalfUp(1234567.8905, 3) === 1234567.891, 'roundHalfUp large 3dp');
    assert(roundHalfUp(0, 2) === 0,          'roundHalfUp zero');
    assert(roundHalfUp(-0.5, 0) === -1,      'roundHalfUp -0.5 → -1');

    // ─── 3. roundHalfDown ─────────────────────────────────────
    console.log('\n── 3. roundHalfDown');
    assert(roundHalfDown(1.005, 2) === 1.00,   'roundHalfDown 1.005 → 1.00');
    assert(roundHalfDown(1.006, 2) === 1.01,   'roundHalfDown 1.006 → 1.01');
    assert(roundHalfDown(-1.005, 2) === -1.00, 'roundHalfDown -1.005 → -1.00 (toward zero)');

    // ─── 4. roundAmount respects mode ─────────────────────────
    console.log('\n── 4. roundAmount with mode');
    withConfig({ showDecimals: true, decimalRounding: 2, roundingMode: 'HALF_UP' }, () => {
      assert(roundAmount(1.005) === 1.01, 'HALF_UP 1.005 → 1.01');
    });
    withConfig({ showDecimals: true, decimalRounding: 2, roundingMode: 'HALF_DOWN' }, () => {
      assert(roundAmount(1.005) === 1.00, 'HALF_DOWN 1.005 → 1.00');
    });
    withConfig({ showDecimals: true, decimalRounding: 2, roundingMode: 'FLOOR' }, () => {
      assert(roundAmount(1.009) === 1.00, 'FLOOR 1.009 → 1.00');
    });
    withConfig({ showDecimals: true, decimalRounding: 2, roundingMode: 'CEIL' }, () => {
      assert(roundAmount(1.001) === 1.01, 'CEIL 1.001 → 1.01');
    });
    // When decimals disabled, roundAmount returns whole number
    withConfig({ showDecimals: false }, () => {
      assert(roundAmount(1234.99) === 1235, 'decimals off → whole number');
    });

    // ─── 5. fmt — enableDecimal=true ──────────────────────────
    console.log('\n── 5. fmt with decimals enabled');
    withConfig({ showDecimals: true, decimalRounding: 2, roundingMode: 'HALF_UP' }, () => {
      const r1 = fmt(1234.56); assert(r1 === '₱1,234.56',  `fmt 1234.56 → ${r1}`, r1, '₱1,234.56');
      const r2 = fmt(0);       assert(r2 === '₱0.00',      `fmt 0 → ${r2}`,       r2, '₱0.00');
      const r3 = fmt(-500.5);  assert(r3 === '-₱500.50',   `fmt -500.5 → ${r3}`,  r3, '-₱500.50');
      const r4 = fmt(1000000); assert(r4 === '₱1,000,000.00', `fmt 1M → ${r4}`,   r4, '₱1,000,000.00');
      const r5 = fmt(0.005);   assert(r5 === '₱0.01',      `fmt 0.005 HALF_UP → ${r5}`, r5, '₱0.01');
    });

    // ─── 6. fmt — enableDecimal=false ─────────────────────────
    console.log('\n── 6. fmt with decimals disabled');
    withConfig({ showDecimals: false }, () => {
      const r1 = fmt(1234.99); assert(r1 === '₱1,235',     `fmt 1234.99 whole → ${r1}`, r1, '₱1,235');
      const r2 = fmt(0.4);     assert(r2 === '₱0',         `fmt 0.4 whole → ${r2}`,     r2, '₱0');
      const r3 = fmt(-1234.5); assert(r3 === '-₱1,235',    `fmt -1234.5 whole → ${r3}`, r3, '-₱1,235');
      const r4 = fmt(0);       assert(r4 === '₱0',         `fmt 0 whole → ${r4}`,       r4, '₱0');
    });

    // ─── 7. fmt — 3 decimal places ────────────────────────────
    console.log('\n── 7. fmt with 3dp');
    withConfig({ showDecimals: true, decimalRounding: 3, roundingMode: 'HALF_UP' }, () => {
      const r1 = fmt(1.0055); assert(r1 === '₱1.006',  `fmt 1.0055 3dp → ${r1}`, r1, '₱1.006');
      const r2 = fmt(100);    assert(r2 === '₱100.000', `fmt 100 3dp → ${r2}`,    r2, '₱100.000');
    });

    // ─── 8. fmtK compact notation ─────────────────────────────
    console.log('\n── 8. fmtK compact');
    withConfig({ showDecimals: true, decimalRounding: 2 }, () => {
      assert(fmtK(1500)      === '₱1.5K',  `fmtK 1500`);
      assert(fmtK(1500000)   === '₱1.5M',  `fmtK 1.5M`);
      assert(fmtK(999)       === '₱999.00', `fmtK 999 uses fmt`);
      assert(fmtK(-2000)     === '-₱2K',   `fmtK negative`);
      assert(fmtK(1000000000)=== '₱1000M', `fmtK 1B`);
    });

    // ─── 9. fmtSigned ─────────────────────────────────────────
    console.log('\n── 9. fmtSigned');
    withConfig({ showDecimals: true, decimalRounding: 2 }, () => {
      assert(fmtSigned(500)  === '+₱500.00', `fmtSigned positive`);
      assert(fmtSigned(-500) === '-₱500.00', `fmtSigned negative`);
      assert(fmtSigned(0)    === '+₱0.00',   `fmtSigned zero`);
    });

    // ─── 10. parseAmount ──────────────────────────────────────
    console.log('\n── 10. parseAmount');
    assert(parseAmount('₱1,234.56')  === 1234.56,   'parse ₱1,234.56');
    assert(parseAmount('-₱500.00')   === -500,       'parse negative');
    assert(parseAmount('₱1.5K')      === 1500,       'parse compact K');
    assert(parseAmount('₱1.5M')      === 1500000,    'parse compact M');
    assert(parseAmount('••••')       === 0,          'parse hidden');
    assert(parseAmount('')           === 0,          'parse empty string');
    assert(parseAmount('₱0.00')      === 0,          'parse zero');
    assert(parseAmount('₱1,000,000.00') === 1000000, 'parse 1M');

    // ─── 11. fmtRaw (bypass config) ───────────────────────────
    console.log('\n── 11. fmtRaw');
    withConfig({ showDecimals: false }, () => {
      // fmtRaw always uses explicit dp regardless of global config
      assert(fmtRaw(1234.5, 2) === '₱1,234.50', 'fmtRaw 2dp ignores global off');
      assert(fmtRaw(1234.5, 0) === '₱1,235',    'fmtRaw 0dp');
    });

    // ─── 12. Edge cases ───────────────────────────────────────
    console.log('\n── 12. Edge cases');
    withConfig({ showDecimals: true, decimalRounding: 2, roundingMode: 'HALF_UP' }, () => {
      assert(!isNaN(parseFloat(fmt(NaN).replace(/[^0-9.]/g,''))),  'fmt NaN safe');
      assert(!isNaN(parseFloat(fmt(null).replace(/[^0-9.]/g,''))), 'fmt null safe');
      assert(!isNaN(parseFloat(fmt(undefined).replace(/[^0-9.]/g,''))), 'fmt undefined safe');
      assert(roundHalfUp(Infinity, 2) === 0, 'roundHalfUp Infinity → 0');
      assert(roundHalfUp(-Infinity, 2) === 0,'roundHalfUp -Infinity → 0');
      // Very large number
      const bigFmt = fmt(999999999.99);
      assert(bigFmt.includes('999,999,999'), `large number formatting: ${bigFmt}`);
      // Precision boundary: 0.005 with 2dp HALF_UP
      assert(roundHalfUp(0.005, 2) === 0.01, '0.005 2dp HALF_UP → 0.01');
    });

    // ─── Summary ──────────────────────────────────────────────
    console.log('\n══════════════════════════════════════');
    console.log(`  RESULTS: ${_pass} passed, ${_fail} failed`);
    console.log('══════════════════════════════════════');
    return { pass: _pass, fail: _fail };
  };

  // Auto-run after 3s if app is loaded
  if (typeof window !== 'undefined' && typeof getCurrencyConfig === 'function') {
    console.log('[currency.test.js] Ready — call runCurrencyTests() to run');
  }
})();