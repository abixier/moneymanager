// ═══════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════
// Lumi DEMO DATA LOADER — Full Feature Coverage
// Injected at app init. Clears existing data and loads fresh demo.
// ═══════════════════════════════════════════════════════════════════
function loadLumiDemoData() {
  const TODAY = '2026-03-08';
  const demo = {
    settings: { currency: '₱|PHP', userProfile: null },
    aiPatterns: {},
    // ── ACCOUNTS ────────────────────────────────────────────────
    accounts: [
      { id:'acc-bdo',    name:'BDO Checking',    type:'bank',    balance:42500.00, color:'#3B82F6', holder:'Alex Reyes',   cardNumber:'4441',  cardExp:'08/28', cardType:'Visa' },
      { id:'acc-gcash',  name:'GCash',           type:'ewallet', balance:8750.50,  color:'#10B981', holder:'Alex Reyes',   cardNumber:'',      cardExp:'',      cardType:'' },
      { id:'acc-maya',   name:'Maya',            type:'ewallet', balance:3200.00,  color:'#6366F1', holder:'Alex Reyes',   cardNumber:'',      cardExp:'',      cardType:'' },
      { id:'acc-cash',   name:'Cash on Hand',    type:'cash',    balance:1850.00,  color:'#F59E0B', holder:'Alex Reyes',   cardNumber:'',      cardExp:'',      cardType:'' },
      { id:'acc-bpi',    name:'BPI Savings',     type:'bank',    balance:120000.00, color:'#E11D48', holder:'Alex Reyes',  cardNumber:'5523',  cardExp:'12/27', cardType:'Mastercard' }
    ],
    // ── TRANSACTIONS (Jan–Mar 2026, varied categories) ──────────
    transactions: [
      // January
      { id:'tx-001', type:'income',   category:'💼 Salary',              amount:55000, date:'2026-01-15', account:'acc-bdo',   note:'Monthly salary Jan', recurringId:null },
      { id:'tx-002', type:'income',   category:'💸 Freelance / Side Hustle', amount:18000, date:'2026-01-22', account:'acc-gcash', note:'Web design project', recurringId:null },
      { id:'tx-003', type:'expense',  category:'🏠 Rent/Utilities',       amount:15000, date:'2026-01-05', account:'acc-bdo',   note:'Jan rent' },
      { id:'tx-004', type:'expense',  category:'🍔 Food',                 amount:3200,  date:'2026-01-08', account:'acc-gcash', note:'Groceries SM' },
      { id:'tx-005', type:'expense',  category:'🍔 Food',                 amount:480,   date:'2026-01-10', account:'acc-cash',  note:'Jollibee lunch' },
      { id:'tx-006', type:'expense',  category:'🚌 Transport',             amount:900,   date:'2026-01-12', account:'acc-gcash', note:'Grab rides week 1' },
      { id:'tx-007', type:'expense',  category:'💊 Health',               amount:1200,  date:'2026-01-14', account:'acc-maya',  note:'Mercury Drug meds' },
      { id:'tx-008', type:'expense',  category:'👕 Shopping',             amount:3500,  date:'2026-01-18', account:'acc-bdo',   note:'Uniqlo sale' },
      { id:'tx-009', type:'expense',  category:'🎮 Entertainment',        amount:599,   date:'2026-01-20', account:'acc-gcash', note:'Netflix annual' },
      { id:'tx-010', type:'expense',  category:'💰 Bills',                amount:1800,  date:'2026-01-25', account:'acc-bdo',   note:'Meralco Jan bill' },
      { id:'tx-011', type:'expense',  category:'💰 Bills',                amount:1299,  date:'2026-01-26', account:'acc-gcash', note:'PLDT Fibr Jan' },
      { id:'tx-012', type:'expense',  category:'🐾 Pets',                 amount:850,   date:'2026-01-28', account:'acc-cash',  note:'Dog food + vet vitamins' },
      // February
      { id:'tx-013', type:'income',   category:'💼 Salary',              amount:55000, date:'2026-02-15', account:'acc-bdo',   note:'Monthly salary Feb', recurringId:'rc-salary' },
      { id:'tx-014', type:'income',   category:'💸 Freelance / Side Hustle', amount:12000, date:'2026-02-10', account:'acc-gcash', note:'Logo design client' },
      { id:'tx-015', type:'income',   category:'🏆 Bonus / Commission',  amount:8000,  date:'2026-02-20', account:'acc-bdo',   note:'Q4 performance bonus' },
      { id:'tx-016', type:'expense',  category:'🏠 Rent/Utilities',       amount:15000, date:'2026-02-05', account:'acc-bdo',   note:'Feb rent', recurringId:'rc-rent' },
      { id:'tx-017', type:'expense',  category:'🍔 Food',                 amount:2950,  date:'2026-02-07', account:'acc-gcash', note:'Groceries + Landers run' },
      { id:'tx-018', type:'expense',  category:'🍽️ Dining',               amount:2200,  date:'2026-02-14', account:'acc-bdo',   note:'Valentines dinner The Grid' },
      { id:'tx-019', type:'expense',  category:'🚌 Transport',             amount:750,   date:'2026-02-11', account:'acc-gcash', note:'Grab week 1 Feb' },
      { id:'tx-020', type:'expense',  category:'💰 Bills',                amount:1750,  date:'2026-02-25', account:'acc-bdo',   note:'Meralco Feb', recurringId:'rc-meralco' },
      { id:'tx-021', type:'expense',  category:'💰 Bills',                amount:1299,  date:'2026-02-26', account:'acc-gcash', note:'PLDT Feb', recurringId:'rc-pldt' },
      { id:'tx-022', type:'expense',  category:'👕 Shopping',             amount:1800,  date:'2026-02-22', account:'acc-maya',  note:'Shopee haul' },
      { id:'tx-023', type:'expense',  category:'🎮 Entertainment',        amount:299,   date:'2026-02-18', account:'acc-gcash', note:'Spotify premium' },
      { id:'tx-024', type:'transfer', category:'🔄 Transfer',             amount:5000,  date:'2026-02-28', account:'acc-bdo',   toAccount:'acc-bpi', note:'Transfer to savings' },
      // March (current month – partial)
      { id:'tx-025', type:'income',   category:'💼 Salary',              amount:55000, date:'2026-03-15', account:'acc-bdo',   note:'Monthly salary Mar', recurringId:'rc-salary' },
      { id:'tx-026', type:'income',   category:'💸 Freelance / Side Hustle', amount:5000, date:'2026-03-03', account:'acc-gcash', note:'Rush logo update' },
      { id:'tx-027', type:'expense',  category:'🏠 Rent/Utilities',       amount:15000, date:'2026-03-05', account:'acc-bdo',   note:'Mar rent', recurringId:'rc-rent' },
      { id:'tx-028', type:'expense',  category:'🍔 Food',                 amount:3430,  date:'2026-03-02', account:'acc-gcash', note:'SM grocery run' },
      { id:'tx-029', type:'expense',  category:'🍔 Food',                 amount:480,   date:'2026-03-03', account:'acc-cash',  note:'KFC family meal', recurringId:'rc-foodpanda' },
      { id:'tx-030', type:'expense',  category:'🚗 Transport',             amount:660,   date:'2026-03-04', account:'acc-gcash', note:'Grab + LRT load' },
      { id:'tx-031', type:'expense',  category:'🛒 Shopping',             amount:3000,  date:'2026-03-05', account:'acc-maya',  note:'Shopee big sale' },
      { id:'tx-032', type:'expense',  category:'💊 Health',               amount:1979,  date:'2026-03-06', account:'acc-bdo',   note:'Annual physical checkup' },
      { id:'tx-033', type:'expense',  category:'🏥 Healthcare',           amount:600,   date:'2026-03-07', account:'acc-cash',  note:'Dental cleaning' },
      { id:'tx-034', type:'expense',  category:'📱 Subscriptions',        amount:1699,  date:'2026-03-01', account:'acc-gcash', note:'Adobe CC monthly', recurringId:'rc-adobe' },
      { id:'tx-035', type:'expense',  category:'📡 Telecom',              amount:1699,  date:'2026-03-01', account:'acc-bdo',   note:'Globe postpaid bill', recurringId:'rc-globe' },
      { id:'tx-036', type:'expense',  category:'🎮 Entertainment',        amount:1693,  date:'2026-03-02', account:'acc-gcash', note:'Steam games' },
      { id:'tx-037', type:'expense',  category:'🍽️ Dining',               amount:1520,  date:'2026-03-07', account:'acc-bdo',   note:'Birthday dinner' },
      { id:'tx-038', type:'expense',  category:'💼 Work',                 amount:1350,  date:'2026-03-06', account:'acc-bdo',   note:'Office supplies' },
      { id:'tx-039', type:'expense',  category:'🏠 Housing',              amount:30200, date:'2026-03-05', account:'acc-bdo',   note:'Housing association fee + condo dues' },
      { id:'tx-040', type:'expense',  category:'💡 Utilities',            amount:4050,  date:'2026-03-01', account:'acc-bdo',   note:'Water + electric March' },
      { id:'tx-041', type:'expense',  category:'🐾 Pets',                 amount:105,   date:'2026-03-04', account:'acc-cash',  note:'Pet snacks' },
      { id:'tx-042', type:'expense',  category:'💆 Personal Care',        amount:250,   date:'2026-03-03', account:'acc-cash',  note:'Haircut' },
    ],
    // ── RECURRING RULES ─────────────────────────────────────────
    recurring: [
      // Monthly active
      { id:'rc-salary',   name:'Monthly Salary',      category:'💼 Salary',         type:'income',  frequency:'monthly',  amount:55000,  dueDay:15, startDate:'2025-01-15', status:'active',  accountId:'acc-bdo',   note:'Regular payroll' },
      { id:'rc-rent',     name:'Condo Rent',          category:'🏠 Rent/Utilities',  type:'expense', frequency:'monthly',  amount:15000,  dueDay:5,  startDate:'2025-01-05', status:'active',  accountId:'acc-bdo',   note:'Studio unit BGC' },
      { id:'rc-meralco',  name:'Meralco',             category:'💡 Utilities',       type:'expense', frequency:'monthly',  amount:1800,   dueDay:25, startDate:'2025-01-25', status:'active',  accountId:'acc-bdo',   note:'Electricity bill' },
      { id:'rc-pldt',     name:'PLDT Fibr',           category:'📡 Telecom',         type:'expense', frequency:'monthly',  amount:1299,   dueDay:26, startDate:'2025-01-26', status:'active',  accountId:'acc-gcash', note:'Home internet 100Mbps' },
      { id:'rc-globe',    name:'Globe Postpaid',      category:'📡 Telecom',         type:'expense', frequency:'monthly',  amount:1699,   dueDay:1,  startDate:'2025-02-01', status:'active',  accountId:'acc-bdo',   note:'Mobile plan Plan1699' },
      { id:'rc-adobe',    name:'Adobe CC',            category:'📱 Subscriptions',   type:'expense', frequency:'monthly',  amount:1699,   dueDay:1,  startDate:'2025-03-01', status:'active',  accountId:'acc-gcash', note:'Creative Cloud subscription' },
      { id:'rc-spotify',  name:'Spotify Premium',     category:'🎵 Entertainment',   type:'expense', frequency:'monthly',  amount:179,    dueDay:18, startDate:'2025-01-18', status:'active',  accountId:'acc-gcash', note:'Music streaming' },
      { id:'rc-foodpanda',name:'Food Panda Pro',      category:'🍔 Food',            type:'expense', frequency:'monthly',  amount:50,     dueDay:28, startDate:'2026-03-28', status:'active',  accountId:'acc-gcash', note:'FoodPanda subscription' },
      // Semi-monthly
      { id:'rc-semi',     name:'Freelance Retainer',  category:'💸 Freelance / Side Hustle', type:'income', frequency:'semimonthly', amount:7500, semiDay1:10, semiDay2:25, startDate:'2026-01-10', status:'active', accountId:'acc-gcash', note:'Monthly retainer paid twice' },
      // Weekly
      { id:'rc-weekly',   name:'Weekend Market Buy',  category:'🍔 Food',            type:'expense', frequency:'weekly',   amount:600,    startDate:'2026-01-05', status:'active',  accountId:'acc-cash',  note:'Palengke weekly fresh produce' },
      // Paused
      { id:'rc-gym',      name:'Anytime Fitness',     category:'💊 Health',          type:'expense', frequency:'monthly',  amount:1200,   dueDay:12, startDate:'2025-06-12', status:'paused',  accountId:'acc-gcash', note:'Gym membership - currently paused' },
    ],
    // ── PAYABLES ─────────────────────────────────────────────────
    payables: [
      // Active multi-month — regular loan
      {
        id:'py-laptop', name:'Laptop Installment', type:'spl',
        totalAmount:36000, paidAmount:13500, remaining:22500, monthlyPayment:4500,
        interestRate:0, dueDay:10, linkedAccount:'acc-bdo', status:'active',
        allowOverpay:false, singleMonthOnly:false,
        payments:[
          { id:'pp-l1', date:'2025-12-10', amount:4500, note:'Dec 2025' },
          { id:'pp-l2', date:'2026-01-10', amount:4500, note:'Jan 2026' },
          { id:'pp-l3', date:'2026-02-10', amount:4500, note:'Feb 2026' },
        ],
        notes:'MacBook Air M3 - BDO 0% installment 8 months'
      },
      // Active — credit card bill
      {
        id:'py-cc', name:'BDO Credit Card', type:'credit',
        totalAmount:18500, paidAmount:0, remaining:18500, monthlyPayment:1500,
        interestRate:24, dueDay:20, linkedAccount:'acc-bdo', status:'active',
        allowOverpay:false, singleMonthOnly:false,
        payments:[],
        notes:'Minimum payment ₱1,500 | Outstanding ₱18,500'
      },
      // SPayLater / BNPL
      {
        id:'py-shopee', name:'Shopee SPayLater', type:'spl',
        totalAmount:4800, paidAmount:1600, remaining:3200, monthlyPayment:1600,
        interestRate:0, dueDay:15, linkedAccount:'acc-gcash', status:'active',
        allowOverpay:false, singleMonthOnly:false,
        payments:[
          { id:'pp-sp1', date:'2026-01-15', amount:1600, note:'Jan installment' },
        ],
        notes:'Shopee items Jan haul - 3-month installment'
      },
      // Fully paid payable
      {
        id:'py-old', name:'Old Phone Installment', type:'spl',
        totalAmount:12000, paidAmount:12000, remaining:0, monthlyPayment:2000,
        interestRate:0, dueDay:8, linkedAccount:'acc-bdo', status:'paid',
        allowOverpay:false, singleMonthOnly:false,
        payments:[
          { id:'pp-op1', date:'2025-08-08', amount:2000, note:'Month 1' },
          { id:'pp-op2', date:'2025-09-08', amount:2000, note:'Month 2' },
          { id:'pp-op3', date:'2025-10-08', amount:2000, note:'Month 3' },
          { id:'pp-op4', date:'2025-11-08', amount:2000, note:'Month 4' },
          { id:'pp-op5', date:'2025-12-08', amount:2000, note:'Month 5' },
          { id:'pp-op6', date:'2026-01-08', amount:2000, note:'Month 6 - PAID OFF' },
        ],
        notes:'iPhone 14 - fully paid Jan 2026'
      },
      // Meralco bill (upcoming due date)
      {
        id:'py-meralco', name:'Meralco Bill — March', type:'other',
        totalAmount:1134.82, paidAmount:0, remaining:1134.82, monthlyPayment:1134.82,
        interestRate:0, dueDay:5, linkedAccount:'acc-bdo', status:'active',
        allowOverpay:false, singleMonthOnly:true,
        payments:[],
        notes:'March electricity bill — due Apr 5'
      },
    ],
    // ── PLANNED PAYMENTS ─────────────────────────────────────────
    planned: [
      // Upcoming
      { id:'pl-001', name:'BDO Credit Card Payment', category:'💳 Bills', type:'expense', amount:1500, date:'2026-03-20', status:'pending', account:'BDO Checking', note:'Minimum payment due' },
      { id:'pl-002', name:'Laptop Installment',       category:'💻 Bills', type:'expense', amount:4500, date:'2026-03-10', status:'pending', account:'BDO Checking', payableId:'py-laptop', note:'Month 4 of 8' },
      { id:'pl-003', name:'Birthday Gift — Mom',      category:'🎁 Gifts', type:'expense', amount:3000, date:'2026-03-15', status:'pending', account:'GCash', note:'Surprise dinner + gift' },
      { id:'pl-004', name:'Freelance Invoice #12',    category:'💸 Income', type:'income',  amount:25000, date:'2026-03-18', status:'pending', account:'BDO Checking', note:'Web app project milestone 2' },
      // Overdue
      { id:'pl-005', name:'PLDT Bill Payment',        category:'💰 Bills', type:'expense', amount:1299, date:'2026-03-05', status:'pending', account:'GCash', note:'PLDT Fibr March — already overdue' },
      // Completed
      { id:'pl-006', name:'Grocery Run Feb',          category:'🍔 Food',   type:'expense', amount:2800, date:'2026-02-08', status:'completed', account:'GCash', note:'SM weekly groceries done' },
      { id:'pl-007', name:'Feb Salary Received',      category:'💼 Income', type:'income',  amount:55000, date:'2026-02-15', status:'completed', account:'BDO Checking', note:'Salary received' },
      // Cancelled
      { id:'pl-008', name:'Gym Equipment',            category:'💊 Health', type:'expense', amount:8500, date:'2026-02-20', status:'skipped', account:'BDO Checking', note:'Cancelled — decided not to buy' },
      // Converted (linked to payable)
      { id:'pl-009', name:'Laptop Month 3',           category:'💻 Bills', type:'expense', amount:4500, date:'2026-02-10', status:'done', account:'BDO Checking', payableId:'py-laptop', note:'Auto-converted from payable schedule' },
    ],
    // ── GOALS ────────────────────────────────────────────────────
    goals: [
      { id:'gl-001', name:'Emergency Fund',  emoji:'🛡️', target:100000, saved:42500,  color:'#3B82F6', targetDate:'2026-12-31', status:'active',   linkedAccount:'acc-bpi',  notes:'6-month emergency cushion' },
      { id:'gl-002', name:'Japan Trip',      emoji:'✈️', target:80000,  saved:22000,  color:'#6366F1', targetDate:'2026-10-15', status:'active',   linkedAccount:'acc-bpi',  notes:'Tokyo + Osaka November trip' },
      { id:'gl-003', name:'New Laptop',      emoji:'💻', target:65000,  saved:65000,  color:'#10B981', targetDate:'2026-01-31', status:'achieved', linkedAccount:'acc-bdo',  notes:'MacBook Air M3 — goal achieved!' },
      { id:'gl-004', name:'Wedding Fund',    emoji:'💍', target:300000, saved:15000,  color:'#EC4899', targetDate:'2027-06-30', status:'active',   linkedAccount:'acc-bpi',  notes:'Target wedding mid-2027' },
    ],
    // ── BUDGETS ──────────────────────────────────────────────────
    budgets: [
      { id:'bg-001', category:'🍔 Food',          monthlyLimit:6000,  period:'monthly' },
      { id:'bg-002', category:'🛒 Shopping',       monthlyLimit:5000,  period:'monthly' },
      { id:'bg-003', category:'💊 Health',         monthlyLimit:3000,  period:'monthly' },
      { id:'bg-004', category:'🎮 Entertainment',  monthlyLimit:2000,  period:'monthly' },
      { id:'bg-005', category:'🍽️ Dining',         monthlyLimit:4000,  period:'monthly' },
      { id:'bg-006', category:'🚌 Transport',      monthlyLimit:3000,  period:'monthly' },
      { id:'bg-007', category:'💆 Personal Care',  monthlyLimit:2500,  period:'monthly' },
      { id:'bg-008', category:'✈️ Travel',         monthlyLimit:10000, period:'monthly' },
      { id:'bg-009', category:'📚 Education',      monthlyLimit:5000,  period:'monthly' },
    ],
    qrCodes: [],
    qrContacts: [],
    logs: []
  };

  // Write to localStorage
  localStorage.setItem('finflow_v3', JSON.stringify(demo));
  // Clear dismissed alerts so all smart alerts show fresh
  localStorage.removeItem('finflow_dismissed_alerts');
  // Clear onboarding so welcome is gone
  localStorage.setItem('finflow_onboarded', '1');
  console.log('[Demo] Loaded successfully. Accounts:', demo.accounts.length, '| Txns:', demo.transactions.length);
  return demo;
}

// ── _bootstrapDemoIfEmpty: DISABLED — demo data must be loaded manually via Settings ──
// function _bootstrapDemoIfEmpty() { /* intentionally removed */ }

// ── Reset to demo data (callable from Settings) ──
function resetToDemoData() {
  if (!confirm('Reset all data to demo? This will erase your current records.')) return;
  const demoDb = loadLumiDemoData();
  db = { ...db, ...demoDb };
  saveDB();
  showToast('✅ Demo data loaded!', 'success');
  renderHome();
  showScreen('home');
}



