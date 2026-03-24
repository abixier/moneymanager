// ══════════════════════════════════════════════
// HEROICONS INLINE SVG — outline style, 24px viewBox
// ══════════════════════════════════════════════
const ICONS = {
  home:         `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25"/></svg>`,
  home_solid:   `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M11.47 3.841a.75.75 0 0 1 1.06 0l8.69 8.69a.75.75 0 1 0 1.06-1.061l-8.689-8.69a2.25 2.25 0 0 0-3.182 0l-8.69 8.69a.75.75 0 1 0 1.061 1.06l8.69-8.689Z"/><path d="m12 5.432 8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15a.75.75 0 0 1-.75-.75v-4.5a.75.75 0 0 0-.75-.75h-3a.75.75 0 0 0-.75.75V21a.75.75 0 0 1-.75.75H5.625a1.875 1.875 0 0 1-1.875-1.875v-6.198a2.29 2.29 0 0 0 .091-.086L12 5.432Z"/></svg>`,
  list:         `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0ZM3.75 12h.007v.008H3.75V12Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm-.375 5.25h.007v.008H3.75v-.008Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"/></svg>`,
  chart:        `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z"/></svg>`,
  menu:         `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"/></svg>`,
  chevron_left: `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5"/></svg>`,
  bell:         `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0"/></svg>`,
  gear:         `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"/></svg>`,
  arrow_up:     `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M4.5 10.5 12 3m0 0 7.5 7.5M12 3v18"/></svg>`,
  arrow_down:   `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M19.5 13.5 12 21m0 0-7.5-7.5M12 21V3"/></svg>`,
  inbox:        `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M9 3.75H6.912a2.25 2.25 0 0 0-2.15 1.588L2.35 13.177a2.25 2.25 0 0 0-.1.661V18a2.25 2.25 0 0 0 2.25 2.25h15A2.25 2.25 0 0 0 21.75 18v-4.162c0-.224-.034-.447-.1-.661L19.24 5.338a2.25 2.25 0 0 0-2.15-1.588H15M2.25 13.5h3.86a2.25 2.25 0 0 1 2.012 1.244l.256.512a2.25 2.25 0 0 0 2.013 1.244h3.218a2.25 2.25 0 0 0 2.013-1.244l.256-.512a2.25 2.25 0 0 1 2.013-1.244h3.859M12 3v8.25m0 0-3-3m3 3 3-3"/></svg>`,
  send:         `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M6 12 3.269 3.125A59.769 59.769 0 0 1 21.485 12 59.768 59.768 0 0 1 3.27 20.875L5.999 12Zm0 0h7.5"/></svg>`,
  users:        `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z"/></svg>`,
  pie_chart:    `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M10.5 6a7.5 7.5 0 1 0 7.5 7.5h-7.5V6Z"/><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 10.5H21A7.5 7.5 0 0 0 13.5 3v7.5Z"/></svg>`,
  landmark:     `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0 0 12 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75Z"/></svg>`,
  target:       `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><circle cx="12" cy="12" r="9" stroke="currentColor"/><circle cx="12" cy="12" r="5" stroke="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>`,
  credit_card:  `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z"/></svg>`,
  upload:       `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5"/></svg>`,
  x_mark:       `<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12"/></svg>`,
  eye:          `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"/></svg>`,
  plus:         `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>`,
  calendar:     `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"/></svg>`,
  toggle_on:    `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="22" viewBox="0 0 36 22"><rect width="36" height="22" rx="11" fill="var(--blue)"/><circle cx="25" cy="11" r="8" fill="white"/></svg>`,
  toggle_off:   `<svg xmlns="http://www.w3.org/2000/svg" width="36" height="22" viewBox="0 0 36 22"><rect width="36" height="22" rx="11" fill="var(--border2)"/><circle cx="11" cy="11" r="8" fill="white"/></svg>`,
};
function ico(name, extraStyle='') {
  const svg = ICONS[name];
  if(!svg) return `<span class="hico" style="${extraStyle}">?</span>`;
  return `<span class="hico" style="${extraStyle}">${svg}</span>`;
}

// ══════════════════════════════════════════════
// HOME WIDGET VISIBILITY SETTINGS
// Defaults: classic hides cashflow/report/cal/budget, old shows all
// ══════════════════════════════════════════════
const HOME_WIDGET_DEFAULTS = {
  showCashflow:   false,
  showMiniReport: false,
  showCalendar:   false,
  showBudgetPanel: false,
};
function getHomeWidgets() {
  const s = db.settings.homeWidgets || {};
  return { ...HOME_WIDGET_DEFAULTS, ...s };
}
function setHomeWidget(key, val) {
  if(!db.settings.homeWidgets) db.settings.homeWidgets = {};
  db.settings.homeWidgets[key] = val;
  saveDB();
  renderHome();
  _renderHomeWidgetToggles();
}
function _renderHomeWidgetToggles() {
  const w = getHomeWidgets();
  ['cashflow','miniReport','calendar','budgetPanel'].forEach(k => {
    const el = document.getElementById('hwt-'+k);
    if(!el) return;
    const key = 'show'+k.charAt(0).toUpperCase()+k.slice(1);
    el.innerHTML = w[key] ? ICONS.toggle_on : ICONS.toggle_off;
  });
}

// ── Theme-aware chart color helper ────────────────────────
function getThemeColors() {
  const s = getComputedStyle(document.documentElement);
  const g = p => s.getPropertyValue(p).trim();
  return {
    text3:   g('--text3')   || '#5a6282',
    text2:   g('--text2')   || '#7B85A4',
    border:  g('--border')  || 'rgba(46,53,85,0.5)',
    blue:    g('--blue')    || '#4D8EFF',
    emerald: g('--emerald') || '#00D4A0',
    rose:    g('--rose')    || '#FF4D6A',
    amber:   g('--amber')   || '#FFB84D',
    violet:  g('--violet')  || '#A78BFF',
    bg3:     g('--bg3')     || '#171C2C',
    card:    g('--card')    || '#1B2032',
  };
}

// ===== DATA =====
const DB_KEY='finflow_v3';
let db={accounts:[],transactions:[],planned:[],logs:[],settings:{currency:'₱|PHP',userProfile:null,showDecimals:true,decimalRounding:2,roundingMode:'HALF_UP'},payables:[],qrCodes:[],qrContacts:[],budgets:[],goals:[],recurring:[],aiPatterns:{}};

// Default privacy settings — all off (amounts visible)
const PRIV_DEFAULTS={homeTotal:false,homeSummary:false,chips:false,cards:false,accounts:false,transactions:false};
let priv={...PRIV_DEFAULTS}; // runtime privacy state
let currentTxType='expense', currentPlannedType='expense';
let editingTxId=null, editingAccId=null, editingPlannedId=null, confirmingPlannedId=null;
let selectedAccColor='#7c83fd';
let currentPeriod='daily', currentTxPeriod='daily', currentReportPeriod='monthly', currentPlannedTab='calendar';
let currentReportsTab='cashflow', currentGoalsTab='active', currentRecurType='expense';
let calYear, calMonth, calSelectedDate=null;
let trendChart=null, barChart=null, pieChart=null;
let receiptData=null;
// Swiper state
let swiperIdx=0, swiperStartX=0, swiperDragging=false;
// Voice state
let voiceRecognition=null, voiceListening=false;
// Budget / Goals / Recurring state
let editingBudgetId=null, editingGoalId=null, addingFundsGoalId=null, editingRecurId=null;
let pendingSavingsTx=null; // staged tx awaiting savings guard confirmation
// Smart alerts dismissed set
let dismissedAlerts=new Set();
try{const da=localStorage.getItem('finflow_dismissed_alerts');if(da)dismissedAlerts=new Set(JSON.parse(da));}catch(e){}

// ── Categories — emoji prefix is the icon stored with each transaction ──────
// To add a custom category, push to db.settings.customCats.expense / .income
const EXPENSE_CATS_DEFAULT=[
  '🍽 Food & Dining','🚗 Transport','🏠 Housing','💊 Health','🛍 Shopping',
  '🎬 Entertainment','📖 Education','💼 Work','✂️ Personal Care','🎁 Gifts',
  '💡 Utilities','🐾 Pets','✈️ Travel','🔧 Home Repairs','📱 Subscriptions',
  '🏦 Bank Fees','🎉 Events','👶 Kids','💪 Fitness','🍺 Food & Drinks',
  '☕ Coffee','🛒 Groceries','🏥 Medical','🚌 Public Transport','📦 Others'
];
const INCOME_CATS_DEFAULT=[
  '💼 Salary','💻 Freelance','🎁 Gift / Allowance','📈 Investments',
  '🏪 Business','💵 Refund','🏠 Rental Income','💹 Trading / Crypto',
  '🏆 Bonus','🎓 Scholarship','🤝 Government Aid','💳 Cashback',
  '🏦 Interest','📦 Sold Items','🎵 Royalties','💰 Other Income'
];
const TRANSFER_CATS=['🔄 Transfer'];

// Merge defaults with user custom categories (stored in db.settings.customCats)
function getExpenseCats(){
  const custom=(db.settings?.customCats?.expense)||[];
  return [...EXPENSE_CATS_DEFAULT,...custom];
}
function getIncomeCats(){
  const custom=(db.settings?.customCats?.income)||[];
  return [...INCOME_CATS_DEFAULT,...custom];
}
// Keep backward compat — code that reads EXPENSE_CATS / INCOME_CATS directly
let EXPENSE_CATS=EXPENSE_CATS_DEFAULT;
let INCOME_CATS=INCOME_CATS_DEFAULT;
function _refreshCatArrays(){
  EXPENSE_CATS=getExpenseCats();
  INCOME_CATS=getIncomeCats();
}
const ACC_ICONS_SVG={
  bank:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 22 9H2L12 3Z"/><rect x="3" y="9" width="3" height="9"/><rect x="10.5" y="9" width="3" height="9"/><rect x="18" y="9" width="3" height="9"/><path d="M2 18h20"/><path d="M2 21h20"/></svg>`,
  ewallet:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M16 12h2"/><circle cx="16" cy="12" r=".5" fill="currentColor"/></svg>`,
  cash:`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/></svg>`
};
const ACC_ICONS={bank:'🏦',ewallet:'📱',cash:'💵'};

// Heroicons-style SVG icons for account types
function accIconSvg(type, color, size) {
  const sz = size || 22;
  const c = color || 'currentColor';
  const base = `xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:${sz}px;height:${sz}px;flex-shrink:0"`;
  if (type === 'bank') {
    // Heroicon: building-library
    return `<svg ${base}><path d="M12 21V12M6 21V12M18 21V12"/><path d="M2 10.5L12 3l10 7.5"/><path d="M2 10.5h20"/><path d="M2 21h20"/></svg>`;
  } else if (type === 'ewallet') {
    // Heroicon: device-phone-mobile (wallet/digital)
    return `<svg ${base}><rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 17h2"/></svg>`;
  } else {
    // Heroicon: banknotes (cash)
    return `<svg ${base}><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01" stroke-width="2.5"/></svg>`;
  }
}


const COLOR_PALETTE=['#3B82F6','#10B981','#F59E0B','#E11D48','#14B8A6','#8B5CF6','#06B6D4','#84CC16','#F97316','#6366F1','#EC4899','#A855F7','#22C55E','#0EA5E9','#D946EF','#FB923C','#FBBF24','#34D399'];

// Card gradient themes keyed by color
function getCardGradient(color) {
  // Dynamically derive a dark gradient from the user's chosen color
  if (!color) return '135deg,#1a2040,#0f1930';
  // Parse hex color to darken it for gradient stops
  const hex = color.replace('#', '');
  const r = parseInt(hex.substring(0,2),16)||120;
  const g = parseInt(hex.substring(2,4),16)||120;
  const b = parseInt(hex.substring(4,6),16)||120;
  // Create two dark shades: one at ~18% brightness, one at ~10%
  const dark1 = `rgb(${Math.round(r*0.22)},${Math.round(g*0.22)},${Math.round(b*0.22)})`;
  const dark2 = `rgb(${Math.round(r*0.12)},${Math.round(g*0.12)},${Math.round(b*0.12)})`;
  return `135deg,${dark1},${dark2}`;
}