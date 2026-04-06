/* ============================================================
   apiService.js
   Layer: Services — DB persistence, privacy, currency formatting
   
   ARCHITECTURE: All formatting flows through fmt() which reads
   from CurrencyConfig. To change display, update db.settings —
   never touch fmt() call sites.
   ============================================================ */

/* ── DB ─────────────────────────────────────────────────── */
function loadDB(){
  try{const d=localStorage.getItem(DB_KEY);if(d){const p=JSON.parse(d);db={...db,...p};if(!db.planned)db.planned=[];if(!db.logs)db.logs=[];if(!db.settings)db.settings={currency:'₱|PHP'};if(!db.payables)db.payables=[];if(!db.qrCodes)db.qrCodes=[];if(!db.qrContacts)db.qrContacts=[];if(!db.budgets)db.budgets=[];if(!db.goals)db.goals=[];if(!db.recurring)db.recurring=[];if(!db.aiPatterns)db.aiPatterns={};
  // ── Migrate: ensure new settings fields exist ─────────────
  if(db.settings.showDecimals===undefined)db.settings.showDecimals=true;
  if(db.settings.decimalRounding===undefined)db.settings.decimalRounding=2;
  if(db.settings.roundingMode===undefined)db.settings.roundingMode='HALF_UP';
  }
  const old=localStorage.getItem('finflow_v2');
  if(old&&!db.accounts.length){try{const o=JSON.parse(old);db={...db,accounts:o.accounts||[],transactions:o.transactions||[],planned:o.planned||[],logs:o.logs||[],settings:o.settings||db.settings};}catch(e){}}
  }catch(e){}
  try{const ps=localStorage.getItem('finflow_priv');if(ps)priv={...PRIV_DEFAULTS,...JSON.parse(ps)};}catch(e){}
}
function saveDB(){
  try{localStorage.setItem(DB_KEY,JSON.stringify(db));}catch(e){}
}
function savePrivacy(){
  try{localStorage.setItem('finflow_priv',JSON.stringify(priv));}catch(e){}
}

/* ── Privacy ────────────────────────────────────────────── */
function toggleGlobalPrivacy(){
  // If ANY visible, hide all. If all hidden, show all. (true toggle)
  const allHidden = priv.homeTotal && priv.homeSummary && priv.chips &&
                    priv.cards && priv.accounts && priv.transactions;
  const val = !allHidden;
  priv.homeTotal = priv.homeSummary = priv.chips =
  priv.cards     = priv.accounts    = priv.transactions = val;
  savePrivacy();

  // Sync the settings privacy toggles
  if(typeof loadPrivacyToggles === 'function') loadPrivacyToggles();

  // Re-render all screens that show financial data
  renderHome();
  const txScreen = document.getElementById('screen-transactions');
  if(txScreen && txScreen.classList.contains('active')) renderTransactions();
  const swScreen = document.getElementById('screen-accounts');
  if(swScreen && swScreen.classList.contains('active') && typeof renderAccountsScreen === 'function') renderAccountsScreen();

  updateEyeBtn();
  if(typeof showPrivacyToast === 'function') showPrivacyToast(val);
}

/* ── Privacy display helpers ────────────────────────────── */
function mask(n,isHidden){
  if(isHidden)return'••••';
  return fmt(n);
}
function maskSpan(n,isHidden,extraStyle=''){
  if(isHidden)return`<span class="hidden-amount" style="${extraStyle}">••••</span>`;
  return`<span style="${extraStyle}">${fmt(n)}</span>`;
}

/* ============================================================
   LAYER 0 — CurrencyConfig
   Single source of truth. Read via getCurrencyConfig().
   ============================================================ */
function getCurrencyConfig() {
  const s = db.settings || {};
  return {
    symbol:           (s.currency || '₱|PHP').split('|')[0],
    enableDecimal:    s.showDecimals !== false,          // default: true
    roundingPrecision: (s.decimalRounding === 0 || s.decimalRounding === 2 || s.decimalRounding === 3)
                        ? s.decimalRounding : 2,         // default: 2dp
    roundingMode:     s.roundingMode || 'HALF_UP',       // default: HALF_UP
  };
}

// Backward-compat alias used in legacy code
function getCurrency(){ return getCurrencyConfig().symbol; }

/* ============================================================
   LAYER 1 — CurrencyMath
   Pure number operations. No DOM, no formatting strings.
   ============================================================ */

/**
 * HALF_UP rounding — always rounds 0.5 away from zero.
 * JavaScript's built-in .toFixed() uses HALF_EVEN (banker's rounding),
 * which gives unexpected results: (1.005).toFixed(2) → "1.00" not "1.01"
 *
 * @param {number} n   — raw number
 * @param {number} dp  — decimal places (0, 2, or 3)
 * @returns {number}
 */
function roundHalfUp(n, dp) {
  if (!isFinite(n)) return 0;
  const factor = Math.pow(10, dp);
  // Multiply, round with Math.round (which IS HALF_UP for positives),
  // handle negatives explicitly to preserve HALF_UP semantics
  const sign   = n < 0 ? -1 : 1;
  const abs    = Math.abs(n);
  return sign * (Math.round(abs * factor) / factor);
}

/**
 * HALF_DOWN — rounds 0.5 toward zero
 */
function roundHalfDown(n, dp) {
  if (!isFinite(n)) return 0;
  const factor = Math.pow(10, dp);
  const sign   = n < 0 ? -1 : 1;
  const abs    = Math.abs(n);
  return sign * (Math.floor(abs * factor + 0.5 - 1e-10) / factor);
}

/**
 * roundAmount — applies config rounding mode to n
 * @param {number} n
 * @param {number|null} overrideDp  — optional override for dp
 * @returns {number}
 */
function roundAmount(n, overrideDp) {
  const cfg = getCurrencyConfig();
  const dp  = overrideDp !== null && overrideDp !== undefined
              ? overrideDp
              : (cfg.enableDecimal ? cfg.roundingPrecision : 0);
  switch (cfg.roundingMode) {
    case 'HALF_DOWN': return roundHalfDown(n, dp);
    case 'FLOOR':     return Math.floor(Number(n || 0) * Math.pow(10, dp)) / Math.pow(10, dp);
    case 'CEIL':      return Math.ceil(Number(n || 0)  * Math.pow(10, dp)) / Math.pow(10, dp);
    case 'HALF_UP':
    default:          return roundHalfUp(n, dp);
  }
}

/**
 * parseAmount — converts any formatted string back to a raw number.
 * Handles: "₱1,234.56"  "-₱1,234"  "₱1.2K"  "₱3.4M"  "••••"
 * @param {string} str
 * @returns {number}
 */
function parseAmount(str) {
  if (!str || str === '••••') return 0;
  const s = String(str).trim();
  const neg = s.includes('-');
  // Handle compact notation
  const kMatch = s.match(/([0-9.,]+)\s*[Kk]/);
  const mMatch = s.match(/([0-9.,]+)\s*[Mm]/);
  let num;
  if (mMatch) {
    num = parseFloat(mMatch[1].replace(/,/g, '')) * 1_000_000;
  } else if (kMatch) {
    num = parseFloat(kMatch[1].replace(/,/g, '')) * 1_000;
  } else {
    num = parseFloat(s.replace(/[^0-9.]/g, '')) || 0;
  }
  return neg ? -num : num;
}

/* ============================================================
   LAYER 2 — CurrencyFormat
   All display functions. Only these should touch the DOM.
   ============================================================ */

/**
 * fmt — THE single formatter for all amount displays.
 * Reads CurrencyConfig every call so live config changes work instantly.
 *
 * @param {number} n
 * @returns {string}  e.g. "₱1,234" or "₱1,234.56" per config
 */
function fmt(n) {
  const cfg = getCurrencyConfig();
  const dp  = cfg.enableDecimal ? cfg.roundingPrecision : 0;
  const val = roundAmount(Number(n) || 0, dp);
  return cfg.symbol + val.toLocaleString('en-US', {
    minimumFractionDigits:  dp,
    maximumFractionDigits:  dp,
  });
}

/**
 * fmtAbs — amount without currency symbol (used by animations).
 */
function fmtAbs(n) {
  const cfg = getCurrencyConfig();
  const dp  = cfg.enableDecimal ? cfg.roundingPrecision : 0;
  const val = roundAmount(Number(n) || 0, dp);
  return val.toLocaleString('en-US', {
    minimumFractionDigits:  dp,
    maximumFractionDigits:  dp,
  });
}

/**
 * fmtSigned — always shows sign (for delta/change displays)
 */
function fmtSigned(n) {
  const abs = fmt(Math.abs(n));
  return (n >= 0 ? '+' : '-') + abs;
}

/**
 * fmtK — compact display for large numbers
 * ₱1,200 → ₱1.2K | ₱1,500,000 → ₱1.5M
 */
function fmtK(n) {
  const sym = getCurrencyConfig().symbol;
  const abs = Math.abs(Number(n) || 0);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1_000_000) return sign + sym + (abs / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (abs >= 1_000)     return sign + sym + (abs / 1_000).toFixed(1).replace(/\.0$/, '') + 'K';
  return fmt(n);
}

/**
 * fmtRaw — formats a number with an explicit dp override.
 * Use when you need to bypass global config (e.g. Sweldo calc).
 */
function fmtRaw(n, dp) {
  const sym = getCurrencyConfig().symbol;
  const val = roundHalfUp(Number(n) || 0, dp);
  return sym + val.toLocaleString('en-US', {
    minimumFractionDigits: dp,
    maximumFractionDigits: dp,
  });
}

/* ── Misc utilities ─────────────────────────────────────── */
function today(){return localDate(new Date());}
function localDate(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function localMonthEnd(year,month){return localDate(new Date(year,month+1,0));}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2);}
function esc(str){return String(str||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;').replace(/'/g,'&#39;');}
function fmtDate(d){return new Date(d+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});}
function fmtShortDate(d){return new Date(d+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'});}
function fmtShort(d){return new Date(d+'T00:00:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});}