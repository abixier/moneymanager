# Lumi – Money Tracker (Full Feature Dissection)

## Structure — 1 file per feature

```
Lumi/
├── index.html
├── css/
│   ├── main.css              ← CSS variables, 7 themes, reset
│   ├── layout.css            ← App shell, nav bar, screen containers
│   └── components.css        ← Cards, modals, forms, buttons, splash
│
├── js/
│   ├── config.js             ← All globals: ICONS, DB_KEY, db, state vars
│   │
│   ├── utils/
│   │   └── helpers.js        ← fmt, today, uid, esc, getDateRange
│   │
│   ├── services/
│   │   ├── apiService.js     ← loadDB, saveDB, privacy settings
│   │   └── sweldoCalculator.js  ← SSS, PhilHealth, BIR, PAG-IBIG
│   │
│   ├── components/           ← Shared UI used across screens
│   │   ├── toast.js          ← showToast, openModal, closeModal
│   │   ├── camera.js         ← triggerCamera, receipt OCR, compression
│   │   ├── navbar.js         ← showScreen, tab switching, badges
│   │   ├── txForm.js         ← openAddTransaction, saveTx, category picker
│   │   └── accountForm.js    ← openAddAccount, saveAccount, deleteAccount
│   │
│   ├── screens/              ← One file per feature
│   │   ├── heroIcons.js      ← HERO_ICONS SVG map by category
│   │   ├── theme.js          ← initTheme, applyTheme, light/dark toggle
│   │   │
│   │   ├── accounts.js       ← Logo upload, auto-detect, bank DB
│   │   ├── swiper.js         ← Virtual card swiper + account tx screen
│   │   ├── home.js           ← renderHome, home widgets
│   │   │
│   │   ├── cashflow.js       ← Cash flow prediction engine
│   │   ├── cashflowReport.js ← renderCashflowReport (inside Reports tab)
│   │   ├── reports.js        ← Income report, bar chart, pie chart
│   │   │
│   │   ├── transactions.js   ← renderTransactions, search, filter
│   │   │
│   │   ├── planned.js        ← Calendar with daily totals, planned CRUD
│   │   ├── plannedTab.js     ← Redesigned planned payments tab
│   │   ├── calendar.js       ← Full calendar screen + topbar badge
│   │   ├── goalDetail.js     ← Goal detail modal + achievement photo
│   │   │
│   │   ├── goals.js          ← renderGoalsScreen, goal CRUD
│   │   │
│   │   ├── payables.js       ← Payables list, detail, repayment schedule
│   │   ├── recurSchedule.js  ← Recurring occurrence engine (shared)
│   │   ├── catchup.js        ← Catch-up / overdue payment engine
│   │   │
│   │   ├── qrCodes.js        ← QR receive + contacts screens
│   │   │
│   │   ├── budget.js         ← Budget tools, monthly + default budget
│   │   │
│   │   ├── recurring.js      ← Recurring list, CRUD, pause/resume
│   │   ├── recurPay.js       ← Pay now / received for recurring
│   │   │
│   │   ├── export.js         ← CSV, XLSX, PDF export
│   │   │
│   │   ├── ai.js             ← AI auto-categorization engine
│   │   ├── vaiSettings.js    ← Voice AI field schema + smart parser
│   │   ├── vaiForm.js        ← Form-level voice/smart input
│   │   ├── voice.js          ← Secure voice engine (VAI)
│   │   │
│   │   ├── settings.js       ← renderSettings, currency, profile
│   │   ├── onboarding.js     ← Onboarding wizard v2
│   │   ├── patchNotes.js     ← Patch notes modal, balance alerts
│   │   │
│   │   ├── demo.js           ← Demo data builder
│   │   └── demoLoader.js     ← Demo data loader + toggle
│   │
│   └── app.js                ← Init (loadDB + renderHome + initTheme)
│
├── assets/images/lumi_v2.png
├── manifest.json
└── tests/basic.test.js
```

## How files connect
All JS uses the browser **global scope** via `<script>` tags — no bundler needed.
Functions defined in any file are callable from any other file.
The `index.html` load order ensures globals exist before functions that reference them.

## Run
```bash
npx serve .              # Node
python3 -m http.server   # Python
```


