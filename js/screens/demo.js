// ══════════════════════════════════════════════════════════════
// ── DEMO / SAMPLE DATA MODE ───────────────────────────────────
// ══════════════════════════════════════════════════════════════
function buildDemoData() {
  // ── Date helpers ──────────────────────────────────────────────────
  const now      = new Date();
  const y        = now.getFullYear();
  const m        = now.getMonth();
  const pad      = n => String(n).padStart(2,'0');
  const ld       = (yr,mo,d) => `${yr}-${pad(mo+1)}-${pad(d)}`;
  const prev     = days => { const d=new Date(now); d.setDate(d.getDate()-days); return localDate(d); };
  const next     = days => { const d=new Date(now); d.setDate(d.getDate()+days); return localDate(d); };
  const todayStr = today();
  const pick     = arr => arr[Math.floor(Math.random()*arr.length)];
  const rand     = (a,b) => Math.floor(Math.random()*(b-a+1))+a;

  // ── Stable IDs ───────────────────────────────────────────────────
  // Accounts
  const accBDO   = uid(); // bank   – BREACH savings reserve  → 🛡️ DANGER alert
  const accGCash = uid(); // ewallet – near reserve           → 🛡️ WARN  alert
  const accCash  = uid(); // cash   – very low                → insufficient balance
  const accMaya  = uid(); // ewallet – healthy
  const accBPI   = uid(); // bank   – healthy (main savings)
  const accUnion = uid(); // bank   – below goal saved amount → 🎯 DANGER alert

  // Payables
  const pyLoan   = uid(); // due TODAY        → 💳 CRITICAL  (low balance on BDO)
  const pyCC     = uid(); // due in 2 days    → 💳 URGENT
  const pyHP     = uid(); // due TOMORROW     → 💳 URGENT
  const pyPhone  = uid(); // due in 3 days    → 💳 WARN
  const pyCar    = uid(); // due in 15 days   → healthy / no alert
  const pyPaid   = uid(); // status='paid'    → fully paid off

  // Goals
  const goalVac  = uid(); // active – 36% saved, 4 months left
  const goalPhone2=uid(); // active – near target date
  const goalEF   = uid(); // 🎯 BREACH – account balance < saved amount
  const goalCar  = uid(); // active – 44% saved
  const goalWed  = uid(); // active – long horizon
  const goalDone = uid(); // achieved ✅

  // Recurring IDs
  const rcSalary = uid(); // monthly income
  const rcFreelance=uid();// semi-monthly income
  const rcRent   = uid(); // monthly expense
  const rcMeralco= uid(); // monthly expense
  const rcPLDT   = uid(); // monthly expense
  const rcGlobe  = uid(); // monthly expense
  const rcNetflix= uid(); // monthly expense
  const rcSpotify= uid(); // monthly expense
  const rcGym    = uid(); // monthly – PAUSED
  const rcAdobeCC= uid(); // monthly expense
  const rcWeekly = uid(); // weekly  expense
  const rcSemiRet= uid(); // semi-monthly income
  const rcYearly = uid(); // yearly  expense
  const rcPhilH  = uid(); // monthly expense
  const rcSSS    = uid(); // monthly expense

  // Budget IDs
  const budFood  = uid(); // EXCEEDED  🔴
  const budDining= uid(); // EXCEEDED  🔴
  const budShop  = uid(); // EXCEEDED  🔴
  const budTrans = uid(); // 85% warn  🟡
  const budHealth= uid(); // 90% warn  🟡
  const budEntm  = uid(); // pace-warn ⚡
  const budPerso = uid(); // 75%
  const budTravel= uid(); // healthy   🟢
  const budEdu   = uid(); // healthy   🟢

  // ═══════════════════════════════════════════════════════════════════
  // ACCOUNTS
  // ═══════════════════════════════════════════════════════════════════
  const accounts = [
    { id:accBDO,   name:'BDO Savings',    type:'bank',    balance:3100,  savingsReserve:5000,  color:'#3B82F6', accountNumber:'****4821', holderName:'Alex Reyes', createdAt:Date.now()-400*864e5 },
    { id:accGCash, name:'GCash',          type:'ewallet', balance:2750,  savingsReserve:2000,  color:'#10B981', accountNumber:'09171234567', holderName:'Alex Reyes', createdAt:Date.now()-400*864e5 },
    { id:accCash,  name:'Cash on Hand',   type:'cash',    balance:420,   savingsReserve:0,     color:'#F59E0B', createdAt:Date.now()-400*864e5 },
    { id:accMaya,  name:'Maya Wallet',    type:'ewallet', balance:21500, savingsReserve:3000,  color:'#8B5CF6', accountNumber:'09281234567', holderName:'Alex Reyes', createdAt:Date.now()-180*864e5 },
    { id:accBPI,   name:'BPI Checking',   type:'bank',    balance:98000, savingsReserve:15000, color:'#06B6D4', accountNumber:'****3377', holderName:'Alex Reyes', createdAt:Date.now()-400*864e5 },
    { id:accUnion, name:'UnionBank',      type:'bank',    balance:11500, savingsReserve:8000,  color:'#E11D48', accountNumber:'****9201', holderName:'Alex Reyes', createdAt:Date.now()-200*864e5 },
  ];

  // ═══════════════════════════════════════════════════════════════════
  // PAYABLES — all alert states covered
  // ═══════════════════════════════════════════════════════════════════
  const todayDay    = now.getDate();
  const tomorrowDay = (now.getDate()+1)>28 ? 1 : now.getDate()+1;
  const in2DayDay   = (now.getDate()+2)>28 ? 2 : now.getDate()+2;
  const in3DayDay   = (now.getDate()+3)>28 ? 3 : now.getDate()+3;

  const payables = [
    // 💳 DUE TODAY — BDO balance too low → CRITICAL + insufficient balance
    {
      id:pyLoan, name:'BDO Personal Loan', type:'loan',
      totalAmount:180000, paidAmount:51500, remaining:128500, monthlyPayment:8500,
      interestRate:12, dueDay:todayDay, linkedAccount:accBDO, status:'active',
      payments:[
        {id:uid(),date:prev(31),amount:8500,note:'Month 4'},
        {id:uid(),date:prev(62),amount:8500,note:'Month 3'},
        {id:uid(),date:prev(93),amount:8500,note:'Month 2'},
        {id:uid(),date:prev(124),amount:8500,note:'Month 1 (advance)'},
      ],
      allowOverpay:false, singleMonthOnly:false,
      notes:'3-year personal loan — BDO auto-debit'
    },
    // 💳 DUE IN 2 DAYS
    {
      id:pyCC, name:'BDO Credit Card', type:'credit',
      totalAmount:45000, paidAmount:13500, remaining:31500, monthlyPayment:4500,
      interestRate:24, dueDay:in2DayDay, linkedAccount:accBDO, status:'active',
      payments:[
        {id:uid(),date:prev(30),amount:4500,note:'Feb payment'},
        {id:uid(),date:prev(60),amount:6000,note:'Jan advance payment'},
      ],
      allowOverpay:false, singleMonthOnly:false,
      notes:'Mastercard ending 9832 — min payment ₱4,500'
    },
    // 💳 DUE TOMORROW
    {
      id:pyHP, name:'Home Appliance (0%)', type:'spl',
      totalAmount:25000, paidAmount:5400, remaining:19600, monthlyPayment:1200,
      interestRate:0, dueDay:tomorrowDay, linkedAccount:accGCash, status:'active',
      payments:[
        {id:uid(),date:prev(30),amount:1200,note:'Month 4'},
        {id:uid(),date:prev(60),amount:1200,note:'Month 3'},
        {id:uid(),date:prev(90),amount:2400,note:'Month 1-2 advance'},
      ],
      allowOverpay:false, singleMonthOnly:false,
      notes:'LG Refrigerator — 0% installment, 18-month plan'
    },
    // 💳 DUE IN 3 DAYS
    {
      id:pyPhone, name:'Samsung Galaxy S25', type:'spl',
      totalAmount:52000, paidAmount:16000, remaining:36000, monthlyPayment:2000,
      interestRate:0, dueDay:in3DayDay, linkedAccount:accMaya, status:'active',
      payments: Array.from({length:8},(_,i)=>({id:uid(),date:prev((i+1)*30),amount:2000,note:`Month ${8-i}`})),
      allowOverpay:true, singleMonthOnly:false,
      notes:'Samsung S25 Ultra — Lazada 0% installment'
    },
    // 💳 DUE IN 15 DAYS — healthy
    {
      id:pyCar, name:'Car Loan — Toyota Vios', type:'loan',
      totalAmount:750000, paidAmount:225000, remaining:525000, monthlyPayment:12500,
      interestRate:5.5, dueDay:Math.min(todayDay+15,28), linkedAccount:accBPI, status:'active',
      payments: Array.from({length:18},(_,i)=>({id:uid(),date:prev((i+1)*30),amount:12500,note:`Month ${18-i}`})),
      allowOverpay:false, singleMonthOnly:false,
      notes:'5-year auto loan at 5.5% — BPI'
    },
    // ✅ FULLY PAID
    {
      id:pyPaid, name:'Old MacBook Installment', type:'spl',
      totalAmount:60000, paidAmount:60000, remaining:0, monthlyPayment:5000,
      interestRate:0, dueDay:8, linkedAccount:accBPI, status:'paid',
      payments: Array.from({length:12},(_,i)=>({id:uid(),date:prev((i+1)*30),amount:5000,note:`Month ${12-i}`})),
      allowOverpay:false, singleMonthOnly:false,
      notes:'MacBook Air M2 — fully paid off ✅'
    },
  ];

  // ═══════════════════════════════════════════════════════════════════
  // GOALS — all states covered
  // ═══════════════════════════════════════════════════════════════════
  const goals = [
    { id:goalVac,   name:'Palawan Vacation', emoji:'✈️',  target:80000,  saved:28500, targetDate:ld(y,m+4,15),   linkedAccount:accMaya,  status:'active',   notes:'Flights + resort for 5 nights' },
    { id:goalPhone2,name:'iPhone 16 Pro',    emoji:'📱',  target:89000,  saved:72000, targetDate:next(45),        linkedAccount:accMaya,  status:'active',   notes:'256GB Natural Titanium — almost there!' },
    { id:goalEF,    name:'Emergency Fund',   emoji:'🛡️',  target:150000, saved:45000, targetDate:ld(y,m+6,1),    linkedAccount:accUnion, status:'active',   notes:'6 months expenses — account has ₱11,500 < saved ₱45,000 ⚠️' },
    { id:goalCar,   name:'Car Down Payment', emoji:'🚗',  target:200000, saved:88000, targetDate:ld(y,m+8,1),    linkedAccount:accBPI,   status:'active',   notes:'Honda Civic RS — saving aggressively' },
    { id:goalWed,   name:'Wedding Fund',     emoji:'💍',  target:500000, saved:125000,targetDate:ld(y+1,4,15),   linkedAccount:accBPI,   status:'active',   notes:'Garden ceremony + reception 200 guests' },
    { id:goalDone,  name:'New Laptop Fund',  emoji:'💻',  target:60000,  saved:60000, targetDate:prev(30),        linkedAccount:accBPI,   status:'achieved', notes:'MacBook Air M3 achieved! 🎉' },
  ];

  // ═══════════════════════════════════════════════════════════════════
  // RECURRING — all frequencies + paused
  // ═══════════════════════════════════════════════════════════════════
  const recurring = [
    // Monthly income
    {id:rcSalary,  name:'Monthly Salary',      type:'income', amount:65000, frequency:'monthly',     startDate:ld(y-1,0,25), dueDay:25,                     category:'💼 Salary',         accountId:accBDO,   status:'active', createdAt:Date.now()-400*864e5},
    // Semi-monthly income  
    {id:rcFreelance,name:'Freelance Retainer', type:'income', amount:15000, frequency:'semimonthly', startDate:ld(y-1,3,10), semiDay1:10, semiDay2:25,      category:'💰 Freelance',      accountId:accMaya,  status:'active', createdAt:Date.now()-200*864e5},
    // Semi-monthly expense (e.g. bi-weekly grocery budget)
    {id:rcSemiRet,  name:'Bi-Weekly Groceries',type:'expense',amount:2200,  frequency:'semimonthly', startDate:ld(y,0,1),    semiDay1:1,  semiDay2:15,       category:'🍔 Food',           accountId:accGCash, status:'active', createdAt:Date.now()-60*864e5},
    // Monthly expenses
    {id:rcRent,    name:'House Rent',           type:'expense',amount:15000, frequency:'monthly',     startDate:ld(y-1,0,1),  dueDay:1,                      category:'🏠 Housing',        accountId:accBPI,   status:'active', createdAt:Date.now()-400*864e5},
    {id:rcMeralco, name:'Meralco',              type:'expense',amount:3200,  frequency:'monthly',     startDate:ld(y-1,0,18), dueDay:18,                     category:'💡 Utilities',      accountId:accBDO,   status:'active', createdAt:Date.now()-365*864e5},
    {id:rcPLDT,    name:'PLDT Fibr',            type:'expense',amount:1699,  frequency:'monthly',     startDate:ld(y-1,0,12), dueDay:12,                     category:'📡 Telecom',        accountId:accBDO,   status:'active', createdAt:Date.now()-365*864e5},
    {id:rcGlobe,   name:'Globe Postpaid',       type:'expense',amount:1499,  frequency:'monthly',     startDate:ld(y-1,2,5),  dueDay:5,                      category:'📡 Telecom',        accountId:accGCash, status:'active', createdAt:Date.now()-300*864e5},
    {id:rcNetflix, name:'Netflix',              type:'expense',amount:299,   frequency:'monthly',     startDate:ld(y-1,0,8),  dueDay:8,                      category:'🎬 Entertainment',  accountId:accGCash, status:'active', createdAt:Date.now()-365*864e5},
    {id:rcSpotify, name:'Spotify Premium',      type:'expense',amount:179,   frequency:'monthly',     startDate:ld(y-1,1,10), dueDay:10,                     category:'🎵 Entertainment',  accountId:accGCash, status:'active', createdAt:Date.now()-350*864e5},
    {id:rcAdobeCC, name:'Adobe Creative CC',    type:'expense',amount:3499,  frequency:'monthly',     startDate:ld(y-1,5,1),  dueDay:1,                      category:'💼 Subscriptions',  accountId:accMaya,  status:'active', createdAt:Date.now()-180*864e5},
    {id:rcPhilH,   name:'PhilHealth',           type:'expense',amount:600,   frequency:'monthly',     startDate:ld(y-1,0,15), dueDay:15,                     category:'🏥 Healthcare',     accountId:accBDO,   status:'active', createdAt:Date.now()-300*864e5},
    {id:rcSSS,     name:'SSS Contribution',     type:'expense',amount:1350,  frequency:'monthly',     startDate:ld(y-1,0,15), dueDay:15,                     category:'🏛️ Gov\'t',         accountId:accBDO,   status:'active', createdAt:Date.now()-300*864e5},
    // Weekly expense
    {id:rcWeekly,  name:'Weekend Market',       type:'expense',amount:700,   frequency:'weekly',      startDate:ld(y,0,5),                                   category:'🍔 Food',           accountId:accCash,  status:'active', createdAt:Date.now()-60*864e5},
    // Yearly expense
    {id:rcYearly,  name:'Car Registration',     type:'expense',amount:8500,  frequency:'yearly',      startDate:ld(y,m,now.getDate()+20),                    category:'🚗 Vehicle',        accountId:accBPI,   status:'active', createdAt:Date.now()-30*864e5},
    // Paused
    {id:rcGym,     name:'Anytime Fitness',      type:'expense',amount:1299,  frequency:'monthly',     startDate:ld(y-1,2,1),  dueDay:1,                      category:'💪 Health',         accountId:accGCash, status:'paused', createdAt:Date.now()-300*864e5},
    // Extra streaming
    {id:uid(),     name:'YouTube Premium',      type:'expense',amount:159,   frequency:'monthly',     startDate:ld(y,0,3),    dueDay:3,                      category:'🎬 Entertainment',  accountId:accGCash, status:'active', createdAt:Date.now()-60*864e5},
    {id:uid(),     name:'iCloud+ 200GB',        type:'expense',amount:49,    frequency:'monthly',     startDate:ld(y,0,5),    dueDay:5,                      category:'☁️ Subscriptions',  accountId:accGCash, status:'active', createdAt:Date.now()-60*864e5},
  ];

  // ═══════════════════════════════════════════════════════════════════
  // BUDGETS — all alert tiers
  // ═══════════════════════════════════════════════════════════════════
  const budgets = [
    {id:budFood,  category:'🍔 Food',          monthlyLimit:6000,  period:'monthly', createdAt:Date.now()-60*864e5},
    {id:budDining,category:'🍽️ Dining',        monthlyLimit:4000,  period:'monthly', createdAt:Date.now()-60*864e5},
    {id:budShop,  category:'🛒 Shopping',      monthlyLimit:5000,  period:'monthly', createdAt:Date.now()-60*864e5},
    {id:budTrans, category:'🚌 Transport',      monthlyLimit:3000,  period:'monthly', createdAt:Date.now()-60*864e5},
    {id:budHealth,category:'💊 Health',         monthlyLimit:3000,  period:'monthly', createdAt:Date.now()-60*864e5},
    {id:budEntm,  category:'🎬 Entertainment',  monthlyLimit:2000,  period:'monthly', createdAt:Date.now()-60*864e5},
    {id:budPerso, category:'💄 Personal Care',  monthlyLimit:2500,  period:'monthly', createdAt:Date.now()-60*864e5},
    {id:budTravel,category:'✈️ Travel',          monthlyLimit:10000, period:'monthly', createdAt:Date.now()-60*864e5},
    {id:budEdu,   category:'📚 Education',      monthlyLimit:5000,  period:'monthly', createdAt:Date.now()-60*864e5},
  ];

  // ═══════════════════════════════════════════════════════════════════
  // TRANSACTIONS — current month budget breaches + 12 months history
  // ═══════════════════════════════════════════════════════════════════
  const transactions = [];

  // ── CURRENT MONTH: budget-targeted spending ──────────────────────
  const curMonthTxs = [
    // 🔴 Food: limit ₱6,000 → spend ₱7,450 (EXCEEDED 124%)
    {type:'expense',amt:2200,cat:'🍔 Food',       acc:accGCash, day:2,  desc:'SM Grocery Run'},
    {type:'expense',amt:750, cat:'🍔 Food',        acc:accCash,  day:5,  desc:'Jollibee Family Meal'},
    {type:'expense',amt:480, cat:'🍔 Food',        acc:accGCash, day:7,  desc:'GrabFood delivery'},
    {type:'expense',amt:1900,cat:'🍔 Food',        acc:accGCash, day:11, desc:'Puregold weekly shop'},
    {type:'expense',amt:320, cat:'🍔 Food',        acc:accCash,  day:13, desc:'McDonalds lunch'},
    {type:'expense',amt:285, cat:'🍔 Food',        acc:accCash,  day:16, desc:'Chowking'},
    {type:'expense',amt:210, cat:'🍔 Food',        acc:accCash,  day:19, desc:'7-Eleven snacks'},
    {type:'expense',amt:1305,cat:'🍔 Food',        acc:accGCash, day:22, desc:'Landers weekend haul'},

    // 🔴 Dining: limit ₱4,000 → spend ₱5,740 (EXCEEDED 143%)
    {type:'expense',amt:1200,cat:'🍽️ Dining',     acc:accBPI,   day:4,  desc:'Vikings Buffet'},
    {type:'expense',amt:320, cat:'🍽️ Dining',     acc:accCash,  day:7,  desc:'Mang Inasal'},
    {type:'expense',amt:780, cat:'🍽️ Dining',     acc:accMaya,  day:12, desc:'Aristocrat Restaurant'},
    {type:'expense',amt:2200,cat:'🍽️ Dining',     acc:accBPI,   day:16, desc:'Nobu Manila dinner'},
    {type:'expense',amt:340, cat:'🍽️ Dining',     acc:accCash,  day:20, desc:'Pepper Lunch'},
    {type:'expense',amt:900, cat:'🍽️ Dining',     acc:accMaya,  day:23, desc:'Gerry\'s Grill'},

    // 🔴 Shopping: limit ₱5,000 → spend ₱6,980 (EXCEEDED 140%)
    {type:'expense',amt:1800,cat:'🛒 Shopping',    acc:accMaya,  day:3,  desc:'Shopee order — clothes'},
    {type:'expense',amt:1200,cat:'🛒 Shopping',    acc:accGCash, day:8,  desc:'Lazada — kitchen items'},
    {type:'expense',amt:2400,cat:'🛒 Shopping',    acc:accBPI,   day:14, desc:'SM Department Store'},
    {type:'expense',amt:1580,cat:'🛒 Shopping',    acc:accMaya,  day:20, desc:'Uniqlo polo shirts'},

    // 🟡 Transport: limit ₱3,000 → spend ₱2,560 (85%)
    {type:'expense',amt:380, cat:'🚌 Transport',   acc:accGCash, day:2,  desc:'Grab to BGC'},
    {type:'expense',amt:280, cat:'🚌 Transport',   acc:accCash,  day:5,  desc:'LRT + MRT commute'},
    {type:'expense',amt:420, cat:'🚌 Transport',   acc:accGCash, day:9,  desc:'Grab home from Makati'},
    {type:'expense',amt:150, cat:'🚌 Transport',   acc:accCash,  day:12, desc:'Tricycle + jeep'},
    {type:'expense',amt:510, cat:'🚌 Transport',   acc:accGCash, day:17, desc:'Grab rush hour'},
    {type:'expense',amt:220, cat:'🚌 Transport',   acc:accCash,  day:21, desc:'Angkas ride'},
    {type:'expense',amt:600, cat:'🚌 Transport',   acc:accBPI,   day:25, desc:'Gas fill-up — Caltex'},

    // 🟡 Health: limit ₱3,000 → spend ₱2,690 (90%)
    {type:'expense',amt:680, cat:'💊 Health',      acc:accGCash, day:3,  desc:'Mercury Drug — vitamins'},
    {type:'expense',amt:920, cat:'💊 Health',      acc:accMaya,  day:10, desc:'Watsons — skincare'},
    {type:'expense',amt:750, cat:'💊 Health',      acc:accGCash, day:16, desc:'Dental cleaning'},
    {type:'expense',amt:340, cat:'💊 Health',      acc:accGCash, day:22, desc:'Eye check-up'},

    // ⚡ Entertainment: limit ₱2,000 → spend ₱1,945 (97% — pace warn)
    {type:'expense',amt:299, cat:'🎬 Entertainment',acc:accGCash,day:5,  desc:'Netflix'},
    {type:'expense',amt:179, cat:'🎬 Entertainment',acc:accGCash,day:8,  desc:'Spotify Premium'},
    {type:'expense',amt:159, cat:'🎬 Entertainment',acc:accGCash,day:3,  desc:'YouTube Premium'},
    {type:'expense',amt:480, cat:'🎬 Entertainment',acc:accGCash,day:11, desc:'Cinema — Marvel movie'},
    {type:'expense',amt:279, cat:'🎬 Entertainment',acc:accMaya, day:14, desc:'Steam game'},
    {type:'expense',amt:549, cat:'🎬 Entertainment',acc:accMaya, day:18, desc:'Concert ticket deposit'},

    // 💄 Personal: limit ₱2,500 → spend ₱1,875 (75%)
    {type:'expense',amt:250, cat:'💄 Personal Care',acc:accCash, day:5,  desc:'Barbershop haircut'},
    {type:'expense',amt:800, cat:'💄 Personal Care',acc:accGCash,day:12, desc:'Facial spa treatment'},
    {type:'expense',amt:625, cat:'💄 Personal Care',acc:accMaya, day:19, desc:'SM Beauty products'},
    {type:'expense',amt:200, cat:'💄 Personal Care',acc:accCash, day:24, desc:'Nail salon'},

    // ✈️ Travel: healthy — only ₱2,500 of ₱10,000
    {type:'expense',amt:2500,cat:'✈️ Travel',       acc:accBPI,  day:15, desc:'Cebu Pacific airfare deposit'},
  ];
  curMonthTxs.forEach(({type,amt,cat,acc,day,desc}) => {
    if (day <= now.getDate()) {
      transactions.push({id:uid(),type,amount:amt,category:cat,accountId:acc,date:ld(y,m,day),desc,ref:'',createdAt:Date.now()-(now.getDate()-day)*864e5});
    }
  });

  // ── CURRENT MONTH: income & bills ──────────────────────────────
  if(now.getDate()>=25) transactions.push({id:uid(),type:'income',amount:65000,category:'💼 Salary',accountId:accBDO,date:ld(y,m,25),desc:'Monthly Salary — TechCorp Inc.',ref:`SAL-${y}${pad(m+1)}`,createdAt:Date.now()-(now.getDate()-25)*864e5,recurringId:rcSalary});
  if(now.getDate()>=10) transactions.push({id:uid(),type:'income',amount:15000,category:'💰 Freelance',accountId:accMaya,date:ld(y,m,10),desc:'Freelance retainer — StartupPH (1st)',ref:'SEMI-A',createdAt:Date.now()-(now.getDate()-10)*864e5,recurringId:rcFreelance});
  if(now.getDate()>=1)  transactions.push({id:uid(),type:'expense',amount:15000,category:'🏠 Housing',accountId:accBPI,date:ld(y,m,1),desc:'House Rent',ref:`RENT-${y}${pad(m+1)}`,createdAt:Date.now()-(now.getDate()-1)*864e5,recurringId:rcRent});
  if(now.getDate()>=12) transactions.push({id:uid(),type:'expense',amount:1699,category:'📡 Telecom',accountId:accBDO,date:ld(y,m,12),desc:'PLDT Fibr monthly',ref:'PLDT',createdAt:Date.now()-(now.getDate()-12)*864e5,recurringId:rcPLDT});
  if(now.getDate()>=18) transactions.push({id:uid(),type:'expense',amount:3200,category:'💡 Utilities',accountId:accBDO,date:ld(y,m,18),desc:'Meralco electric bill',ref:'MERALCO',createdAt:Date.now()-(now.getDate()-18)*864e5,recurringId:rcMeralco});
  if(now.getDate()>=15) {
    transactions.push({id:uid(),type:'expense',amount:600,category:'🏥 Healthcare',accountId:accBDO,date:ld(y,m,15),desc:'PhilHealth',ref:'PHIL',createdAt:Date.now()-(now.getDate()-15)*864e5,recurringId:rcPhilH});
    transactions.push({id:uid(),type:'expense',amount:1350,category:'🏛️ Gov\'t',accountId:accBDO,date:ld(y,m,15),desc:'SSS Contribution',ref:'SSS',createdAt:Date.now()-(now.getDate()-15)*864e5,recurringId:rcSSS});
  }
  // Payable payment transactions linked to payables
  if(now.getDate()>=20) transactions.push({id:uid(),type:'expense',amount:12500,category:'💳 Bills',accountId:accBPI,date:ld(y,m,20),desc:'Car Loan — Toyota Vios',ref:'CAR-CUR',payableId:pyCar,createdAt:Date.now()-(now.getDate()-20)*864e5});
  // Transfers this month
  transactions.push(
    {id:uid(),type:'transfer',amount:8000,category:'💸 Transfer',accountId:accBPI,date:prev(4),desc:'Transfer BPI → GCash for bills',toAccountId:accGCash,ref:'',createdAt:Date.now()-4*864e5},
    {id:uid(),type:'transfer',amount:15000,category:'💸 Transfer',accountId:accBPI,date:prev(9),desc:'Transfer BPI → Maya savings',toAccountId:accMaya,ref:'',createdAt:Date.now()-9*864e5},
    {id:uid(),type:'transfer',amount:20000,category:'💸 Transfer',accountId:accBPI,date:prev(14),desc:'Transfer BPI → UnionBank',toAccountId:accUnion,ref:'',createdAt:Date.now()-14*864e5},
  );
  // Recent freelance
  transactions.push({id:uid(),type:'income',amount:9500,category:'💰 Freelance',accountId:accMaya,date:prev(3),desc:'Logo design — Client B',ref:'FL-002',createdAt:Date.now()-3*864e5});

  // ── 12 MONTHS HISTORICAL ─────────────────────────────────────────
  const histCats = [
    {cat:'🍔 Food',          acc:accGCash, rng:[150,3500], freq:18, descs:['SM Grocery','Puregold','Jollibee','Grab Food','Chowking','McDo','7-Eleven','Kenny Rogers']},
    {cat:'🚌 Transport',      acc:accCash,  rng:[80,600],   freq:12, descs:['Grab ride','LRT fare','Jeepney','Angkas','Caltex gas','Tricycle']},
    {cat:'🎬 Entertainment',  acc:accGCash, rng:[49,1500],  freq:6,  descs:['Netflix','Spotify','Cinema ticket','Steam game','YouTube','Adobe CC']},
    {cat:'🛒 Shopping',       acc:accMaya,  rng:[200,4000], freq:5,  descs:['Shopee order','Lazada','SM Dept','Uniqlo','H&M','Divisoria']},
    {cat:'💊 Health',         acc:accGCash, rng:[150,2000], freq:4,  descs:['Mercury Drug','Watsons','Dental','Eye check','Lab test']},
    {cat:'🍽️ Dining',         acc:accMaya,  rng:[200,2500], freq:8,  descs:['Vikings','Mang Inasal','Aristocrat','Max\'s','Amber','Gerry\'s']},
    {cat:'💡 Utilities',      acc:accBDO,   rng:[500,4000], freq:4,  descs:['Meralco','Maynilad','Petron gas','Water delivery']},
    {cat:'📡 Telecom',        acc:accBDO,   rng:[299,1699], freq:2,  descs:['PLDT Fibr','Globe mobile','Smart load']},
    {cat:'💄 Personal Care',  acc:accGCash, rng:[100,900],  freq:3,  descs:['Barbershop','Salon','SM Beauty','Nail spa']},
    {cat:'📚 Education',      acc:accMaya,  rng:[300,5000], freq:2,  descs:['Udemy course','Coursera','Books','Workshop']},
    {cat:'✈️ Travel',          acc:accBPI,   rng:[1000,15000],freq:1, descs:['Cebu Pacific','AirAsia','Hotel','Airbnb','Resort']},
  ];
  for (let mo = 1; mo <= 12; mo++) {
    const moOff = m - mo;
    const hY = moOff < 0 ? y-1 : y;
    const hM = ((moOff%12)+12)%12;
    const dim = new Date(hY,hM+1,0).getDate();
    // Salary
    transactions.push({id:uid(),type:'income',amount:65000+rand(-2000,2000),category:'💼 Salary',accountId:accBDO,date:ld(hY,hM,25),desc:'Monthly Salary — TechCorp',ref:`SAL-${hY}${pad(hM+1)}`,recurringId:rcSalary,createdAt:new Date(hY,hM,25).getTime()});
    // Freelance every other month
    if(mo%2===0) transactions.push({id:uid(),type:'income',amount:rand(8000,22000),category:'💰 Freelance',accountId:accMaya,date:ld(hY,hM,rand(5,20)),desc:'Freelance project',ref:`FL-${mo}`,createdAt:new Date(hY,hM,10).getTime()});
    // Rent
    transactions.push({id:uid(),type:'expense',amount:15000,category:'🏠 Housing',accountId:accBPI,date:ld(hY,hM,1),desc:'House Rent',ref:`RENT-${hY}${pad(hM+1)}`,recurringId:rcRent,createdAt:new Date(hY,hM,1).getTime()});
    // Car loan
    transactions.push({id:uid(),type:'expense',amount:12500,category:'💳 Bills',accountId:accBPI,date:ld(hY,hM,20),desc:'Car Loan — Toyota Vios',ref:`CAR-${hY}${pad(hM+1)}`,payableId:pyCar,createdAt:new Date(hY,hM,20).getTime()});
    // Utilities
    transactions.push(
      {id:uid(),type:'expense',amount:rand(2800,4200),category:'💡 Utilities',accountId:accBDO,date:ld(hY,hM,18),desc:'Meralco bill',ref:'',recurringId:rcMeralco,createdAt:new Date(hY,hM,18).getTime()},
      {id:uid(),type:'expense',amount:1699,category:'📡 Telecom',accountId:accBDO,date:ld(hY,hM,12),desc:'PLDT Fibr',ref:'',recurringId:rcPLDT,createdAt:new Date(hY,hM,12).getTime()},
      {id:uid(),type:'expense',amount:rand(700,1100),category:'💡 Utilities',accountId:accGCash,date:ld(hY,hM,22),desc:'Maynilad water',ref:'',createdAt:new Date(hY,hM,22).getTime()},
    );
    // Category-based expenses
    histCats.forEach(({cat,acc,rng,freq,descs})=>{
      for(let f=0;f<freq;f++){
        const day=rand(1,dim);
        transactions.push({id:uid(),type:'expense',amount:rand(rng[0],rng[1]),category:cat,accountId:acc,date:ld(hY,hM,day),desc:pick(descs),ref:'',createdAt:new Date(hY,hM,day).getTime()});
      }
    });
    // Monthly transfer
    transactions.push({id:uid(),type:'transfer',amount:rand(3000,15000),category:'💸 Transfer',accountId:accBPI,date:ld(hY,hM,rand(5,25)),desc:'Monthly transfer',toAccountId:pick([accGCash,accMaya]),ref:'',createdAt:new Date(hY,hM,15).getTime()});
  }

  // ── Payable payment transactions (history) ─────────────────────
  transactions.push(
    {id:uid(),type:'expense',amount:8500,category:'💳 Bills',accountId:accBDO,date:prev(31),desc:'BDO Personal Loan',ref:'LOAN-H1',payableId:pyLoan,createdAt:Date.now()-31*864e5},
    {id:uid(),type:'expense',amount:8500,category:'💳 Bills',accountId:accBDO,date:prev(62),desc:'BDO Personal Loan',ref:'LOAN-H2',payableId:pyLoan,createdAt:Date.now()-62*864e5},
    {id:uid(),type:'expense',amount:4500,category:'💳 Bills',accountId:accBDO,date:prev(30),desc:'BDO Credit Card',ref:'CC-H1',payableId:pyCC,createdAt:Date.now()-30*864e5},
    {id:uid(),type:'expense',amount:1200,category:'💳 Bills',accountId:accGCash,date:prev(30),desc:'Home Appliance',ref:'HA-H1',payableId:pyHP,createdAt:Date.now()-30*864e5},
    {id:uid(),type:'expense',amount:2000,category:'💳 Bills',accountId:accMaya,date:prev(30),desc:'Samsung Galaxy S25',ref:'SAM-H1',payableId:pyPhone,createdAt:Date.now()-30*864e5},
  );

  // ═══════════════════════════════════════════════════════════════════
  // PLANNED PAYMENTS — all states covered
  // ═══════════════════════════════════════════════════════════════════
  const planned = [
    // ── UPCOMING ──────────────────────────────────────────────────
    // Payable-linked (due today — low balance alert)
    {id:uid(),type:'expense',amount:8500, category:'💳 Bills',      accountId:accBDO,   date:todayStr,  desc:'BDO Personal Loan payment',    status:'pending', payableId:pyLoan, createdAt:Date.now()-60*864e5},
    // Insufficient balance (Cash account has only ₱420)
    {id:uid(),type:'expense',amount:1500, category:'🛒 Shopping',   accountId:accCash,  date:todayStr,  desc:'Market shopping — Farmer\'s Market',status:'pending',createdAt:Date.now()-3*864e5},
    // Tomorrow — payable
    {id:uid(),type:'expense',amount:1200, category:'💳 Bills',      accountId:accGCash, date:next(1),   desc:'Home Appliance installment',    status:'pending', payableId:pyHP,   createdAt:Date.now()-30*864e5},
    // Tomorrow — regular
    {id:uid(),type:'expense',amount:2500, category:'🎉 Events',     accountId:accMaya,  date:next(1),   desc:'Birthday dinner — family',      status:'pending', createdAt:Date.now()-5*864e5},
    // In 2 days — payable
    {id:uid(),type:'expense',amount:4500, category:'💳 Bills',      accountId:accBDO,   date:next(2),   desc:'BDO Credit Card min payment',   status:'pending', payableId:pyCC,   createdAt:Date.now()-90*864e5},
    // In 3 days — payable
    {id:uid(),type:'expense',amount:2000, category:'💳 Bills',      accountId:accMaya,  date:next(3),   desc:'Samsung Galaxy installment',    status:'pending', payableId:pyPhone,createdAt:Date.now()-60*864e5},
    // Future — income
    {id:uid(),type:'income', amount:15000,category:'💰 Freelance',  accountId:accMaya,  date:next(5),   desc:'Web project milestone — Client A',status:'pending',createdAt:Date.now()},
    // Future — travel (goal linked)
    {id:uid(),type:'expense',amount:18000,category:'✈️ Travel',     accountId:accBPI,   date:next(10),  desc:'Palawan trip — flight + hotel deposit',status:'pending',goalId:goalVac,createdAt:Date.now()},
    // Future — education
    {id:uid(),type:'expense',amount:3500, category:'📚 Education',  accountId:accMaya,  date:next(14),  desc:'React Native workshop fee',     status:'pending', createdAt:Date.now()},
    // Future — health
    {id:uid(),type:'expense',amount:1500, category:'🏥 Healthcare', accountId:accGCash, date:next(7),   desc:'Annual executive check-up',     status:'pending', createdAt:Date.now()},
    // Future — big purchase
    {id:uid(),type:'expense',amount:35000,category:'💻 Tech',       accountId:accBPI,   date:next(20),  desc:'MacBook Pro M4 — Apple Store',  status:'pending', createdAt:Date.now()},
    // Future — car loan
    {id:uid(),type:'expense',amount:12500,category:'💳 Bills',      accountId:accBPI,   date:next(15),  desc:'Car Loan payment',              status:'pending', payableId:pyCar,  createdAt:Date.now()-60*864e5},
    // Future — income freelance
    {id:uid(),type:'income', amount:8500, category:'💰 Freelance',  accountId:accMaya,  date:next(25),  desc:'SEO project — final payment',   status:'pending', createdAt:Date.now()},

    // ── OVERDUE (past date, still pending) ────────────────────────
    {id:uid(),type:'expense',amount:2500, category:'💊 Health',     accountId:accGCash, date:prev(3),   desc:'OVERDUE: Dental follow-up',     status:'pending', createdAt:Date.now()-10*864e5},
    {id:uid(),type:'expense',amount:4000, category:'🛒 Shopping',   accountId:accMaya,  date:prev(5),   desc:'OVERDUE: Shopee COD pickup',    status:'pending', createdAt:Date.now()-10*864e5},
    {id:uid(),type:'income', amount:6000, category:'💰 Freelance',  accountId:accMaya,  date:prev(7),   desc:'OVERDUE: Client C logo payment',status:'pending', createdAt:Date.now()-14*864e5},
    {id:uid(),type:'expense',amount:900,  category:'📡 Telecom',    accountId:accBDO,   date:prev(1),   desc:'OVERDUE: PLDT past-due amount', status:'pending', createdAt:Date.now()-5*864e5},
    {id:uid(),type:'expense',amount:1800, category:'🍽️ Dining',    accountId:accCash,  date:prev(2),   desc:'OVERDUE: Dinner reservation deposit',status:'pending',createdAt:Date.now()-7*864e5},

    // ── COMPLETED ─────────────────────────────────────────────────
    {id:uid(),type:'expense',amount:2800, category:'🍔 Food',       accountId:accGCash, date:prev(14),  desc:'Grocery run — SM Hypermarket',  status:'completed',completedAt:Date.now()-13*864e5},
    {id:uid(),type:'income', amount:65000,category:'💼 Salary',     accountId:accBDO,   date:prev(9),   desc:'Monthly salary received',       status:'completed',completedAt:Date.now()-8*864e5},
    {id:uid(),type:'expense',amount:15000,category:'🏠 Housing',    accountId:accBPI,   date:prev(25),  desc:'Rent payment done',             status:'completed',completedAt:Date.now()-24*864e5},
    {id:uid(),type:'income', amount:9500, category:'💰 Freelance',  accountId:accMaya,  date:prev(4),   desc:'Logo design — Client B completed',status:'completed',completedAt:Date.now()-3*864e5},

    // ── CONVERTED (linked to payable — now status=done) ───────────
    {id:uid(),type:'expense',amount:12500,category:'💳 Bills',      accountId:accBPI,   date:prev(20),  desc:'Car Loan payment — converted',  status:'done',     payableId:pyCar,  createdAt:Date.now()-60*864e5},
    {id:uid(),type:'expense',amount:8500, category:'💳 Bills',      accountId:accBDO,   date:prev(31),  desc:'BDO Loan payment — converted',  status:'done',     payableId:pyLoan, createdAt:Date.now()-90*864e5},

    // ── SKIPPED / CANCELLED ──────────────────────────────────────
    {id:uid(),type:'expense',amount:8500, category:'💪 Health',     accountId:accGCash, date:prev(18),  desc:'Gym equipment — cancelled',     status:'skipped',  createdAt:Date.now()-25*864e5},
    {id:uid(),type:'expense',amount:4200, category:'🎮 Leisure',    accountId:accMaya,  date:prev(10),  desc:'PS5 game bundle — skipped',     status:'skipped',  createdAt:Date.now()-15*864e5},
  ];

  // ═══════════════════════════════════════════════════════════════════
  // QR CODES (My QR)
  // ═══════════════════════════════════════════════════════════════════
  const qrCodes = [
    { id:uid(), label:'GCash QR',   linkedAccount:accGCash, ownerName:'Alex Reyes / 0917-123-4567', imageData:null, createdAt:Date.now()-60*864e5 },
    { id:uid(), label:'Maya QR',    linkedAccount:accMaya,  ownerName:'Alex Reyes / 0928-123-4567', imageData:null, createdAt:Date.now()-30*864e5 },
    { id:uid(), label:'BPI QR Pay', linkedAccount:accBPI,   ownerName:'Alex Reyes / ****3377',       imageData:null, createdAt:Date.now()-90*864e5 },
  ];

  // ═══════════════════════════════════════════════════════════════════
  // QR CONTACTS
  // ═══════════════════════════════════════════════════════════════════
  const qrContacts = [
    { id:uid(), name:'Maria Santos',        type:'person',   accountInfo:'GCash 0920-987-6543', imageData:null, profilePhoto:null, createdAt:Date.now()-45*864e5 },
    { id:uid(), name:'Jose dela Cruz',      type:'person',   accountInfo:'Maya 0917-555-7890',  imageData:null, profilePhoto:null, createdAt:Date.now()-20*864e5 },
    { id:uid(), name:'SM Supermarket',      type:'merchant', accountInfo:'InstaPay QR',          imageData:null, profilePhoto:null, createdAt:Date.now()-10*864e5 },
    { id:uid(), name:'Jollibee — SM North', type:'merchant', accountInfo:'GCash merchant QR',   imageData:null, profilePhoto:null, createdAt:Date.now()-5*864e5 },
  ];

  // ── Activity Logs ──────────────────────────────────────────────
  const logs = [
    {id:uid(),action:'system',desc:'🧪 Demo data loaded — all features & alert states active',entityType:'system',createdAt:Date.now()},
    {id:uid(),action:'alert',desc:'Budget exceeded: 🍔 Food at 124% of ₱6,000',entityType:'budget',createdAt:Date.now()-2*864e5},
    {id:uid(),action:'alert',desc:'Budget exceeded: 🛒 Shopping at 140% of ₱5,000',entityType:'budget',createdAt:Date.now()-1*864e5},
    {id:uid(),action:'alert',desc:'Savings reserve BREACH: BDO Savings ₱3,100 < reserve ₱5,000',entityType:'account',createdAt:Date.now()-864e5},
    {id:uid(),action:'alert',desc:'Goal protection BREACH: UnionBank ₱11,500 < Emergency Fund saved ₱45,000',entityType:'goal',createdAt:Date.now()-864e5},
    {id:uid(),action:'payment',desc:'Car Loan payment #18 — ₱12,500 from BPI Checking',entityType:'payable',createdAt:Date.now()-8*864e5},
    {id:uid(),action:'deposit',desc:'Goal deposit: Palawan Vacation — ₱3,000',entityType:'goal',createdAt:Date.now()-10*864e5},
    {id:uid(),action:'achieved',desc:'Goal ACHIEVED: New Laptop Fund — ₱60,000 reached! 🎉',entityType:'goal',createdAt:Date.now()-30*864e5},
    {id:uid(),action:'transfer',desc:'Transfer ₱15,000 BPI → Maya Wallet',entityType:'account',createdAt:Date.now()-9*864e5},
    {id:uid(),action:'payoff',desc:'Debt PAID OFF: MacBook Installment ✅',entityType:'payable',createdAt:Date.now()-35*864e5},
  ];

  return { accounts, payables, goals, recurring, budgets, transactions, planned, qrCodes, qrContacts, logs };
}


let _preDemo = null; // stores real user data while demo is active

function enableDemoMode(){
  if(db.settings.demoMode){showToast('Demo mode already active','warn');return;}
  showConfirm('Load Demo Data?','Your current data will be hidden (not deleted). You can restore it anytime from Settings.',()=>{
    // Save real user data
    _preDemo = JSON.parse(JSON.stringify(db));
    localStorage.setItem('finflow_pre_demo', JSON.stringify(_preDemo));
    // Load demo data
    const demo = buildDemoData();
    db.accounts     = demo.accounts;
    db.transactions = demo.transactions;
    db.payables     = demo.payables;
    db.goals        = demo.goals;
    db.recurring    = demo.recurring;
    db.budgets      = demo.budgets;
    db.planned      = demo.planned;
    db.logs         = demo.logs;
    db.settings.demoMode = true;
    saveDB();
    applyDueRecurring();
    saveDB();
    _updateDemoUI(true);
    renderHome();
    showToast('🧪 Demo data loaded! Explore all features freely.','success');
  });
}

function disableDemoMode(){
  if(!db.settings.demoMode){showToast('Demo mode is not active','warn');return;}
  showConfirm('Restore Your Data?','Demo data will be removed and your original data restored.',()=>{
    // Try restoring from memory first, then localStorage
    const saved = _preDemo || JSON.parse(localStorage.getItem('finflow_pre_demo')||'null');
    if(saved){
      Object.assign(db, saved);
      _preDemo = null;
      localStorage.removeItem('finflow_pre_demo');
    } else {
      // No backup found — just clear demo data
      db.accounts=[]; db.transactions=[]; db.payables=[]; db.goals=[];
      db.recurring=[]; db.budgets=[]; db.planned=[]; db.logs=[];
    }
    db.settings.demoMode = false;
    saveDB();
    _updateDemoUI(false);
    renderHome();
    showToast('✅ Your data has been restored!','success');
  });
}

function _updateDemoUI(isDemo){
  const onBtn  = document.getElementById('demo-on-btn');
  const offBtn = document.getElementById('demo-off-btn');
  const status = document.getElementById('demo-data-status');
  const indicator = document.getElementById('demo-mode-indicator');
  const homeBanner = document.getElementById('home-demo-banner');
  if(onBtn)  onBtn.style.display  = isDemo ? 'none'  : '';
  if(offBtn) offBtn.style.display = isDemo ? ''      : 'none';
  if(status) status.textContent   = isDemo ? '🟢 Demo mode is ACTIVE' : 'For QA, UI/UX review & feature testing';
  if(indicator) indicator.style.display = isDemo ? '' : 'none';
  if(homeBanner) homeBanner.style.display = isDemo ? 'flex' : 'none';
}

/* ── Demo exit modal ─────────────────────────────────────────────────────── */
function _showDemoExitModal() {
  const overlay = document.getElementById('demo-exit-overlay');
  if (overlay) { overlay.style.display = 'flex'; }
}

function _hideDemoExitModal() {
  const overlay = document.getElementById('demo-exit-overlay');
  if (overlay) { overlay.style.display = 'none'; }
}

function _confirmDemoExit() {
  // Hide modal, show loading
  _hideDemoExitModal();
  const loading = document.getElementById('demo-loading-overlay');
  if (loading) loading.style.display = 'flex';

  // Restore data after a short delay for UX feel
  setTimeout(() => {
    const saved = _preDemo || JSON.parse(localStorage.getItem('finflow_pre_demo') || 'null');
    if (saved) {
      Object.assign(db, saved);
      _preDemo = null;
      localStorage.removeItem('finflow_pre_demo');
    } else {
      db.accounts = []; db.transactions = []; db.payables = []; db.goals = [];
      db.recurring = []; db.budgets = []; db.planned = []; db.logs = [];
    }
    db.settings.demoMode = false;
    saveDB();
    _updateDemoUI(false);

    // Hide loading after a beat
    setTimeout(() => {
      if (loading) loading.style.display = 'none';
      renderHome();
      showToast('✅ Your data has been restored!', 'success');
    }, 600);
  }, 1000);
}