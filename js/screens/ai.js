// ═══════════════════════════════════════════════════════════════
// AI AUTO-CATEGORIZATION ENGINE v1.0
// Supports: manual text entry, voice (en-US, en-PH, fil-PH)
// Features: merchant DB, pattern learning, confidence scores
// ═══════════════════════════════════════════════════════════════

// ── Merchant Database (initial + dynamic learning) ────────────
const MERCHANT_DB = [
  // Fast Food / Dining PH
  { name:'Jollibee',    cat:'🍔 Food', keys:['jollibee','jabee','jb jollibee'],         conf:0.96 },
  { name:"McDonald's",  cat:'🍔 Food', keys:['mcdonalds','mcdo','mcdonald'],             conf:0.96 },
  { name:'KFC',         cat:'🍔 Food', keys:['kfc','kentucky fried'],                    conf:0.95 },
  { name:'Chowking',    cat:'🍔 Food', keys:['chowking','chow king'],                    conf:0.94 },
  { name:'Greenwich',   cat:'🍔 Food', keys:['greenwich'],                               conf:0.94 },
  { name:'Mang Inasal', cat:'🍔 Food', keys:['mang inasal','inasal'],                   conf:0.95 },
  { name:'Shakeys',     cat:'🍔 Food', keys:['shakeys','shakey'],                        conf:0.94 },
  { name:'Pizza Hut',   cat:'🍔 Food', keys:['pizza hut','pizzahut'],                   conf:0.94 },
  { name:'Starbucks',   cat:'🍔 Food', keys:['starbucks','sbux','starbuck'],             conf:0.96 },
  { name:'7-Eleven',    cat:'🍔 Food', keys:['7eleven','7-eleven','7 eleven','711'],     conf:0.90 },
  { name:'Ministop',    cat:'🍔 Food', keys:['ministop','mini stop'],                   conf:0.90 },
  { name:'Alfamart',    cat:'🛒 Shopping', keys:['alfamart'],                           conf:0.88 },
  { name:'Indomaret',   cat:'🛒 Shopping', keys:['indomaret'],                          conf:0.88 },
  // Grocery / Supermarket
  { name:'SM Supermarket', cat:'🍔 Food', keys:['sm supermarket','sm grocery','puregold'], conf:0.91 },
  { name:'Robinsons',   cat:'🍔 Food', keys:['robinsons supermarket','robinsons grocery'], conf:0.91 },
  { name:'Landers',     cat:'🍔 Food', keys:['landers','landers central'],              conf:0.93 },
  { name:'S&R',         cat:'🍔 Food', keys:['s&r','s and r','s&r membership'],         conf:0.92 },
  // Shopping / Mall
  { name:'SM Store',    cat:'👕 Shopping', keys:['sm store','sm department','sm dept'],  conf:0.90 },
  { name:'Robinsons Mall', cat:'👕 Shopping', keys:['robinsons mall','robinsons dept'], conf:0.89 },
  { name:'Ayala Mall',  cat:'👕 Shopping', keys:['ayala mall','ayala'],                 conf:0.85 },
  { name:'Shopee',      cat:'👕 Shopping', keys:['shopee'],                             conf:0.94 },
  { name:'Lazada',      cat:'👕 Shopping', keys:['lazada'],                             conf:0.94 },
  { name:'Shein',       cat:'👕 Shopping', keys:['shein'],                              conf:0.93 },
  // Transport
  { name:'Grab',        cat:'🚌 Transport', keys:['grab','grabcar','grab ride','grab food'], conf:0.96 },
  { name:'Angkas',      cat:'🚌 Transport', keys:['angkas'],                            conf:0.96 },
  { name:'Jeep',        cat:'🚌 Transport', keys:['jeep','jeepney','jeepney fare'],     conf:0.92 },
  { name:'MRT/LRT',     cat:'🚌 Transport', keys:['mrt','lrt','metro rail'],            conf:0.93 },
  { name:'Bus',         cat:'🚌 Transport', keys:['bus fare','bus'],                    conf:0.85 },
  { name:'Gas Station', cat:'🚌 Transport', keys:['petron','shell gas','caltex','seaoil','jetti','gas','gasoline','fuel'], conf:0.93 },
  { name:'Parking',     cat:'🚌 Transport', keys:['parking','parkade'],                 conf:0.90 },
  // Bills / Utilities
  { name:'Meralco',     cat:'💰 Bills', keys:['meralco','electric bill'],               conf:0.97 },
  { name:'PLDT',        cat:'📱 Subscriptions', keys:['pldt','fibr'],                  conf:0.96 },
  { name:'Globe',       cat:'📱 Subscriptions', keys:['globe telecom','globe load','globe bill'], conf:0.95 },
  { name:'Smart',       cat:'📱 Subscriptions', keys:['smart telecom','smart load','smart bill'], conf:0.95 },
  { name:'Converge',    cat:'📱 Subscriptions', keys:['converge','converge ict'],       conf:0.95 },
  { name:'Maynilad',    cat:'💰 Bills', keys:['maynilad','water bill'],                 conf:0.96 },
  { name:'Netflix',     cat:'📱 Subscriptions', keys:['netflix'],                      conf:0.97 },
  { name:'Spotify',     cat:'📱 Subscriptions', keys:['spotify'],                      conf:0.97 },
  { name:'YouTube',     cat:'📱 Subscriptions', keys:['youtube premium'],              conf:0.97 },
  // Health
  { name:'Mercury Drug', cat:'💊 Health', keys:['mercury drug','mercury','drug store'], conf:0.94 },
  { name:'Rose Pharmacy', cat:'💊 Health', keys:['rose pharmacy','rose pharma'],        conf:0.93 },
  { name:'Watsons',     cat:'💊 Health', keys:['watsons','watson'],                    conf:0.91 },
  // E-wallets / Banks (income/transfer hints)
  { name:'GCash',       cat:'🔄 Transfer', keys:['gcash','g-cash'],                    conf:0.88 },
  { name:'Maya',        cat:'🔄 Transfer', keys:['maya','paymaya'],                    conf:0.88 },
  // Income patterns
  { name:'Salary',      cat:'💼 Salary', keys:['salary','sweldo','sahod'],              conf:0.97, type:'income' },
  { name:'Freelance',   cat:'💸 Freelance / Side Hustle', keys:['freelance','project payment','client'], conf:0.90, type:'income' },
  { name:'Bonus',       cat:'🏆 Bonus / Commission', keys:['bonus','commission','incentive'], conf:0.92, type:'income' },
  { name:'Allowance',   cat:'🎁 Gift / Allowance', keys:['allowance','baon'],           conf:0.90, type:'income' },
  { name:'Interest',    cat:'🏦 Interest Earned', keys:['interest earned','bank interest'], conf:0.93, type:'income' },
];

// ── Keyword category map ──────────────────────────────────────
const KEYWORD_CAT_MAP = {
  '🍔 Food':         ['food','eat','meal','lunch','dinner','breakfast','coffee','restaurant','fastfood','pizza','milk tea','boba','snack','groceries','grocery','kain','ulam','merienda'],
  '🚌 Transport':    ['transport','fare','gas','gasoline','fuel','ride','commute','taxi','bus','jeep','mrt','lrt','parking','toll','pasada','byahe','sakay'],
  '💊 Health':       ['health','medicine','doctor','clinic','hospital','medical','pharmacy','vitamins','checkup','gamot'],
  '👕 Shopping':     ['shop','shopping','clothes','shoes','bought','purchase','mall','damit','sapatos','bili'],
  '💰 Bills':        ['bill','bills','electric','water','internet','phone','wifi','rent','utilities','bayad','kuryente','tubig'],
  '📱 Subscriptions':['netflix','spotify','youtube','subscription','premium','monthly plan'],
  '🎮 Entertainment':['entertainment','movie','game','concert','fun','sine','laro','fun'],
  '📚 Education':    ['tuition','school','education','book','training','course','seminar'],
  '💇 Personal Care':['haircut','salon','grooming','personal','beauty','spa','facial'],
  '✈️ Travel':       ['travel','hotel','airfare','flight','booking','trip','bakasyon'],
  '💼 Salary':       ['salary','sweldo','sahod'],
  '💸 Freelance / Side Hustle': ['freelance','project','client','gig'],
  '🎁 Gift / Allowance': ['allowance','baon','gift','regalo'],
  '🏆 Bonus / Commission': ['bonus','commission','incentive'],
};

// ── Type keyword detection ────────────────────────────────────
const TYPE_KEYWORDS = {
  expense: ['spent','paid','bought','purchase','nagastos','binili','gastos','bayad','spend','spend for','food','fare','bill','subscription'],
  income:  ['salary','received','income','payment received','deposit','bayad sa akin','sweldo','sahod','freelance earn','earned','bonus'],
  transfer:['transfer','move','send','lipat','padala','remit'],
};

// ── Dynamic learned patterns (stored in db.aiPatterns) ────────
function getAiPatterns() {
  return db.aiPatterns || {};
}
function saveAiPattern(text, result) {
  if (!db.aiPatterns) db.aiPatterns = {};
  const key = text.toLowerCase().trim().substring(0, 30);
  db.aiPatterns[key] = { ...result, learnedAt: Date.now() };
  // Trim to last 200 patterns
  const keys = Object.keys(db.aiPatterns);
  if (keys.length > 200) {
    const oldest = keys.sort((a,b) => (db.aiPatterns[a].learnedAt||0) - (db.aiPatterns[b].learnedAt||0));
    delete db.aiPatterns[oldest[0]];
  }
  saveDB();
}

// ── Core: parse text → result object ─────────────────────────
function aiParseText(rawText) {
  const text  = rawText.trim();
  const lower = text.toLowerCase();
  const result = { type: null, category: null, merchant: null, amount: 0, confidence: 0, suggestions: [] };

  // 0. Check learned patterns first (user-correction boosted)
  const patterns = getAiPatterns();
  for (const [pat, learned] of Object.entries(patterns)) {
    if (lower.includes(pat)) {
      return { ...result, ...learned, confidence: Math.min(0.99, (learned.confidence||0.5)+0.15), fromLearning: true };
    }
  }

  // 1. Extract amount (digit match or spoken number)
  const numWords = {zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90,hundred:100,thousand:1000};
  const digitMatch = lower.match(/(\d[\d,\.]*)/);
  if (digitMatch) {
    result.amount = parseFloat(digitMatch[1].replace(/,/g,''));
  } else {
    let words = lower.replace(/[^\w\s]/g,' ').split(/\s+/);
    let total = 0, current = 0;
    words.forEach(w => {
      const v = numWords[w]; if (v === undefined) return;
      if (v === 1000) { total = (total+current)*1000; current = 0; }
      else if (v === 100) { current *= 100; }
      else current += v;
    });
    result.amount = total + current;
  }

  // 2. Detect transaction type
  let typeConf = 0;
  for (const [type, kws] of Object.entries(TYPE_KEYWORDS)) {
    for (const kw of kws) {
      if (lower.includes(kw)) {
        const c = kw.length > 5 ? 0.85 : 0.65;
        if (c > typeConf) { result.type = type; typeConf = c; }
      }
    }
  }

  // 3. Merchant database lookup
  let merchantConf = 0;
  for (const m of MERCHANT_DB) {
    for (const k of m.keys) {
      if (lower.includes(k)) {
        if (m.conf > merchantConf) {
          merchantConf = m.conf;
          result.merchant = m.name;
          result.category = m.cat;
          if (m.type && !result.type) result.type = m.type;
        }
        break;
      }
    }
  }

  // 4. Keyword category fallback if no merchant matched
  if (!result.category) {
    let catConf = 0;
    for (const [cat, kws] of Object.entries(KEYWORD_CAT_MAP)) {
      for (const kw of kws) {
        if (lower.includes(kw)) {
          const c = kw.length > 5 ? 0.70 : 0.55;
          if (c > catConf) { result.category = cat; catConf = c; }
        }
      }
    }
    // Category from user history (pattern analysis)
    if (!result.category) {
      const histMatch = getHistoryCategory(lower);
      if (histMatch) { result.category = histMatch.cat; merchantConf = Math.max(merchantConf, 0.55); }
    }
  }

  // 5. Infer type from category if not detected
  if (!result.type && result.category) {
    const incCats = ['💼 Salary','💸 Freelance / Side Hustle','🎁 Gift / Allowance','📈 Investment Returns','🏪 Business Revenue','🔄 Refund / Reimbursement','🏠 Rental Income','💹 Stock / Crypto Gains','🏆 Bonus / Commission','🎓 Scholarship / Grant','🤝 Government Benefit','💳 Cashback / Rewards','🏦 Interest Earned','📦 Sold Items','🎵 Royalties / Passive','💰 Other Income'];
    result.type = incCats.includes(result.category) ? 'income' : 'expense';
  }
  if (!result.type) result.type = 'expense'; // default

  // 6. Calculate overall confidence
  const hasAmount  = result.amount > 0   ? 0.3 : 0;
  const hasMerchant= merchantConf > 0    ? merchantConf * 0.5 : 0;
  const hasCat     = result.category     ? 0.2 : 0;
  const hasType    = typeConf > 0        ? typeConf * 0.1 : 0.05;
  result.confidence = Math.min(0.99, hasAmount + hasMerchant + hasCat + hasType);

  // 7. Build suggestions if low confidence (< 0.60)
  if (result.confidence < 0.60) {
    const cats = result.type === 'income' ? INCOME_CATS : EXPENSE_CATS;
    const top = cats.slice(0, 5);
    result.suggestions = top;
  }

  return result;
}

// ── History-based category suggestion ────────────────────────
function getHistoryCategory(lowerText) {
  const words = lowerText.split(/\s+/).filter(w => w.length > 3);
  if (!words.length) return null;
  const freq = {};
  db.transactions.filter(t => t.desc || t.ref).forEach(t => {
    const d = ((t.desc||'')+(t.ref||'')).toLowerCase();
    if (words.some(w => d.includes(w))) {
      freq[t.category] = (freq[t.category]||0) + 1;
    }
  });
  const sorted = Object.entries(freq).sort((a,b) => b[1]-a[1]);
  return sorted[0] ? { cat: sorted[0][0], count: sorted[0][1] } : null;
}

// ── State ─────────────────────────────────────────────────────
let currentAiResult = null;
let smartVoiceRecog = null;
let smartVoiceListening = false;
let categoryManuallyChanged = false;
let smartInputTimer = null;

