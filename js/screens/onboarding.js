// ═══════════════════════════════════════════════════════════
// ONBOARDING WIZARD v2 — Light mode, Heroicons, mobile-first
// ═══════════════════════════════════════════════════════════

const OB_KEY         = 'finflow_onboarded';
const OB_PROFILE_KEY = 'finflow_profile';

// Collected profile answers
let obProfile = { name:'', ageRange:'', occupation:'', primaryUse:'' };

// Heroicons (outline, 20px) used throughout wizard
const OB_ICONS = {
  creditCard: `<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 0 0 2.25-2.25V6.75A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25v10.5A2.25 2.25 0 0 0 4.5 19.5Z"/></svg>`,
  calendar:   `<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5"/></svg>`,
  chartBar:   `<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z"/></svg>`,
  plusCircle: `<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v6m3-3H9m12 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>`,
  building:   `<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0 0 12 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75Z"/></svg>`,
  arrowPath:  `<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"/></svg>`,
  sparkles:   `<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 0 0-2.456 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z"/></svg>`,
  trendUp:    `<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 18 9 11.25l4.306 4.305a11.95 11.95 0 0 1 5.814-5.519l2.74-1.22m0 0-5.94-2.28m5.94 2.28-2.28 5.941"/></svg>`,
  banknotes:  `<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 0 1-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm3 0h.008v.008H18V10.5Zm-12 0h.008v.008H6V10.5Z"/></svg>`,
  academic:   `<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M4.26 10.147a60.438 60.438 0 0 0-.491 6.347A48.62 48.62 0 0 1 12 20.904a48.62 48.62 0 0 1 8.232-4.41 60.46 60.46 0 0 0-.491-6.347m-15.482 0a50.636 50.636 0 0 0-2.658-.813A59.906 59.906 0 0 1 12 3.493a59.903 59.903 0 0 1 10.399 5.84c-.896.248-1.783.52-2.658.814m-15.482 0A50.717 50.717 0 0 1 12 13.489a50.702 50.702 0 0 1 3.741-3.342M6.75 15a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm0 0v-3.675A55.378 55.378 0 0 1 12 8.443m-7.007 11.55A5.981 5.981 0 0 0 6.75 15.75v-1.5"/></svg>`,
  briefcase:  `<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 0 0 .75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 0 0-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0 1 12 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 0 1-.673-.38m0 0A2.18 2.18 0 0 1 3 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 0 1 3.413-.387m7.5 0V5.25A2.25 2.25 0 0 0 13.5 3h-3a2.25 2.25 0 0 0-2.25 2.25v.894m7.5 0a48.667 48.667 0 0 0-7.5 0M12 12.75h.008v.008H12v-.008Z"/></svg>`,
  computer:   `<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15 18.257V17.25m6-12V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15V5.25m18 0A2.25 2.25 0 0 0 18.75 3H5.25A2.25 2.25 0 0 0 3 5.25m18 0H3"/></svg>`,
  store:      `<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M13.5 21v-7.5a.75.75 0 0 1 .75-.75h3a.75.75 0 0 1 .75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349M3.75 21V9.349m0 0a3.001 3.001 0 0 0 3.75-.615A2.993 2.993 0 0 0 9.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 0 0 2.25 1.016 2.993 2.993 0 0 0 2.25-1.016 3.001 3.001 0 0 0 3.75.614m-16.5 0a3.004 3.004 0 0 1-.621-4.72l1.189-1.19A1.5 1.5 0 0 1 5.378 3h13.243a1.5 1.5 0 0 1 1.06.44l1.19 1.189a3 3 0 0 1-.621 4.72M6.75 18h3.75a.75.75 0 0 0 .75-.75V13.5a.75.75 0 0 0-.75-.75H6.75a.75.75 0 0 0-.75.75v3.75c0 .414.336.75.75.75Z"/></svg>`,
  user:       `<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"/></svg>`,
  users:      `<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M15 19.128a9.38 9.38 0 0 0 2.625.372 9.337 9.337 0 0 0 4.121-.952 4.125 4.125 0 0 0-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 0 1 8.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0 1 11.964-3.07M12 6.375a3.375 3.375 0 1 1-6.75 0 3.375 3.375 0 0 1 6.75 0Zm8.25 2.25a2.625 2.625 0 1 1-5.25 0 2.625 2.625 0 0 1 5.25 0Z"/></svg>`,
  target:     `<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><circle cx="12" cy="12" r="9" stroke="currentColor"/><circle cx="12" cy="12" r="5" stroke="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/></svg>`,
  checkCircle:`<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>`,
  lightBulb:  `<svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M12 18v-5.25m0 0a6.01 6.01 0 0 0 1.5-.189m-1.5.189a6.01 6.01 0 0 1-1.5-.189m3.75 7.478a12.06 12.06 0 0 1-4.5 0m3.75 2.355a3 3 0 0 1-3 0M9 3.75l.003.003a1.5 1.5 0 0 1 2.994 0L12 3.75m-3 7.5h6m-6 3h6m-3-9V3.75"/></svg>`,
  mapPin:     `<svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"/><path stroke-linecap="round" stroke-linejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z"/></svg>`,
  leaf:       `<svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M12.75 3.03v.568c0 .334.148.65.405.864l1.068.89c.442.369.535 1.01.216 1.49l-.51.766a2.25 2.25 0 0 1-1.161.886l-.143.048a1.107 1.107 0 0 0-.57 1.664c.369.555.169 1.307-.427 1.605L9 13.125l.423 1.059a.956.956 0 0 1-1.652.928l-.679-.906a1.125 1.125 0 0 0-1.906.172L4.5 15.75l-.612.153M12.75 3.031a9 9 0 0 0-8.862 12.872M12.75 3.031a9 9 0 0 1 6.69 14.036m0 0-.177-.529A2.249 2.249 0 0 0 17.128 15H16.5l-.324-.324a1.453 1.453 0 0 0-2.328.377l-.036.073a1.586 1.586 0 0 1-.982.816l-.99.282c-.55.157-.894.702-.8 1.267l.073.438c.08.474.49.821.97.821.846 0 1.598.542 1.865 1.345l.215.643m5.276-3.67a9.012 9.012 0 0 1-5.276 3.67m0 0a9 9 0 0 1-10.275-4.835M15.75 9c0 .896-.393 1.7-1.016 2.25"/></svg>`,
};

// Step definitions
const OB_STEPS = [
  { id:'splash',     type:'splash',   label:'' },
  { id:'name',       type:'question', label:'About You · 1 of 4' },
  { id:'age',        type:'question', label:'About You · 2 of 4' },
  { id:'occupation', type:'question', label:'About You · 3 of 4' },
  { id:'use',        type:'question', label:'About You · 4 of 4' },
  { id:'tour1',      type:'tour',     label:'Quick Tour · 1 of 3' },
  { id:'tour2',      type:'tour',     label:'Quick Tour · 2 of 3' },
  { id:'tour3',      type:'tour',     label:'Quick Tour · 3 of 3' },
  { id:'ready',      type:'ready',    label:'' },
];

let obStep = 0;
let obBack = false;

/* ── Entry point ───────────────────────────────────── */
function checkOnboarding(){
  if(localStorage.getItem(OB_KEY)) return;
  obStep   = 0;
  obBack   = false;
  obProfile = { name:'', ageRange:'', occupation:'', primaryUse:'' };
  const ov = document.getElementById('ob-overlay');
  if(ov) ov.classList.add('ob-active');
  _obRender();
}

/* ── Navigation ────────────────────────────────────── */
function obNext(){
  // Capture name before moving on
  const step = OB_STEPS[obStep];
  if(step.id === 'name'){
    const v = document.getElementById('ob-name-input');
    if(v) obProfile.name = v.value.trim();
  }
  // Required fields
  if(step.id === 'age'        && !obProfile.ageRange)   { _obShake(); return; }
  if(step.id === 'occupation' && !obProfile.occupation) { _obShake(); return; }
  if(step.id === 'use'        && !obProfile.primaryUse) { _obShake(); return; }

  if(obStep >= OB_STEPS.length - 1){ _obFinish(); return; }
  obBack = false;
  obStep++;
  _obRender();
}

function obSkip(){ _obFinish(); }

function obGoBack(){
  if(obStep === 0) return;
  obBack = true;
  obStep--;
  _obRender();
}

/* ── Render step ───────────────────────────────────── */
function _obRender(){
  const total   = OB_STEPS.length;
  const step    = OB_STEPS[obStep];
  const isFirst = obStep === 0;
  const isLast  = obStep === total - 1;

  // Progress bar
  const fill = document.getElementById('ob-prog-fill');
  if(fill) fill.style.width = Math.round((obStep / (total - 1)) * 100) + '%';

  // Top bar
  const backBtn     = document.getElementById('ob-back-btn');
  const spacer      = document.getElementById('ob-back-spacer');
  const stepLabel   = document.getElementById('ob-step-label');
  if(backBtn){
    backBtn.style.display  = isFirst ? 'none' : 'flex';
    spacer.style.display   = isFirst ? 'none' : '';
  }
  if(stepLabel) stepLabel.textContent = step.label || '';

  // Dots
  const dotsEl = document.getElementById('ob-dots');
  if(dotsEl){
    dotsEl.innerHTML = OB_STEPS.map((s, i) => {
      if(i === obStep) return `<div class="ob-dot ob-dot-active"></div>`;
      if(i < obStep)   return `<div class="ob-dot ob-dot-done"></div>`;
      return `<div class="ob-dot ob-dot-sm"></div>`;
    }).join('');
  }

  // Button labels
  const btnNext = document.getElementById('ob-btn-next');
  const btnSkip = document.getElementById('ob-btn-skip');
  if(btnNext) btnNext.textContent = isLast ? "Let's go! →" : 'Continue →';
  if(btnSkip){
    btnSkip.style.display  = isLast ? 'none' : '';
    btnSkip.textContent    = isFirst ? 'Skip intro' : 'Back';
    btnSkip.onclick        = isFirst ? obSkip : obGoBack;
  }

  // Render slide — REPLACE then force animation replay
  const wrap = document.getElementById('ob-slide-content');
  if(!wrap) return;
  const dir = obBack ? ' back' : '';
  wrap.className = 'ob-slide' + dir;
  void wrap.offsetWidth; // reflow to replay animation
  wrap.innerHTML = _obSlideHtml(step);

  // Auto-focus name input
  if(step.id === 'name'){
    setTimeout(() => {
      const inp = document.getElementById('ob-name-input');
      if(inp) inp.focus();
    }, 360);
  }

  // Scroll slide back to top on each step change
  const slidesWrap = document.getElementById('ob-slides-wrap');
  if(slidesWrap) slidesWrap.scrollTop = 0;
}

/* ── Slide HTML factory ─────────────────────────────── */
function _obSlideHtml(step){

  switch(step.id){

    // ── SPLASH ──────────────────────────────────────────
    case 'splash': return `
      <div style="padding-top:8px">
        <div style="text-align:center;margin-bottom:22px">
          <div style="width:72px;height:72px;border-radius:22px;background:linear-gradient(135deg,#3D7EFF,#06B6D4);display:flex;align-items:center;justify-content:center;margin:0 auto 14px;box-shadow:0 8px 28px rgba(61,126,255,.3)">
            <svg width="36" height="36" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="white"><path stroke-linecap="round" stroke-linejoin="round" d="M2.25 18.75a60.07 60.07 0 0 1 15.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 0 1 3 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 0 0-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 0 1-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 0 0 3 15h-.75M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm3 0h.008v.008H18V10.5Zm-12 0h.008v.008H6V10.5Z"/></svg>
          </div>
          <div class="ob-kicker">Welcome to</div>
          <div class="ob-title" style="font-size:30px"><span>Lumi</span> Money Tracker</div>
          <div class="ob-body" style="margin-bottom:0">Your personal finance companion — track spending, plan ahead, and reach your money goals. Everything stays private on your device.</div>
        </div>
        <div class="ob-splash-rows">
          <div class="ob-splash-row">
            <div class="ob-splash-ico blue" style="color:#3D7EFF">${OB_ICONS.creditCard}</div>
            <div><div class="ob-splash-row-title">Track every peso</div><div class="ob-splash-row-sub">Log expenses, income &amp; transfers instantly</div></div>
          </div>
          <div class="ob-splash-row">
            <div class="ob-splash-ico cyan" style="color:#0891B2">${OB_ICONS.calendar}</div>
            <div><div class="ob-splash-row-title">Plan your future</div><div class="ob-splash-row-sub">Schedule bills, salaries &amp; upcoming payments</div></div>
          </div>
          <div class="ob-splash-row">
            <div class="ob-splash-ico violet" style="color:#7C3AED">${OB_ICONS.chartBar}</div>
            <div><div class="ob-splash-row-title">See the big picture</div><div class="ob-splash-row-sub">Reports &amp; cash flow forecasts, always current</div></div>
          </div>
        </div>
      </div>`;

    // ── NAME ────────────────────────────────────────────
    case 'name': return `
      <div style="padding-top:8px">
        <div class="ob-kicker">Personalization</div>
        <div class="ob-title">What should we <span>call you?</span></div>
        <div class="ob-body">Helps us personalize your dashboard and reports. Totally optional.</div>
        <input id="ob-name-input" type="text" class="ob-name-input"
          placeholder="Your first name"
          value="${obProfile.name}"
          onkeydown="if(event.key==='Enter')obNext()">
        <div style="display:flex;align-items:center;gap:6px;margin-top:10px;color:#94A3B8;font-size:11px">
          <svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z"/></svg>
          Stored on your device only. Never shared.
        </div>
      </div>`;

    // ── AGE ─────────────────────────────────────────────
    case 'age': return `
      <div style="padding-top:8px">
        <div class="ob-kicker">Your Profile</div>
        <div class="ob-title">How old <span>are you?</span></div>
        <div class="ob-body">Helps us suggest the right financial tips and insights for your life stage.</div>
        <div class="ob-choices" id="ob-age-choices">
          ${[
            ['Under 18', 'academic'],
            ['18 – 24',  'academic'],
            ['25 – 34',  'briefcase'],
            ['35 – 44',  'building'],
            ['45 – 54',  'trendUp'],
            ['55+',      'leaf'],
          ].map(([label, ico]) => `
            <button type="button" class="ob-choice${obProfile.ageRange===label?' selected':''}"
              onclick="obSelectAge('${label}')">
              <span style="color:${obProfile.ageRange===label?'#3D7EFF':'#94A3B8'};display:flex">${(OB_ICONS[ico]||'').replace('width="22" height="22"','width="15" height="15"')}</span>
              ${label}
            </button>`).join('')}
        </div>
        ${!obProfile.ageRange ? `<div style="font-size:11px;color:#F59E0B;display:flex;align-items:center;gap:5px"><svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"/></svg> Please pick your age range to continue</div>` : ''}
      </div>`;

    // ── OCCUPATION ──────────────────────────────────────
    case 'occupation': return `
      <div style="padding-top:8px">
        <div class="ob-kicker">Your Profile</div>
        <div class="ob-title">What do <span>you do?</span></div>
        <div class="ob-body">We'll set up the right defaults and insights for your situation.</div>
        <div class="ob-cards" id="ob-occ-cards">
          ${[
            ['student',  'academic',  'Student',    'Allowances & school expenses'],
            ['employed', 'briefcase', 'Employed',   'Salary, bills & savings'],
            ['freelance','computer',  'Freelancer', 'Variable income & projects'],
            ['business', 'store',     'Business',   'Revenue, costs & growth'],
          ].map(([val, ico, label, sub]) => `
            <button type="button" class="ob-card${obProfile.occupation===val?' selected':''}"
              data-val="${val}" onclick="obSelectOcc('${val}')">
              <div class="ob-card-ico-wrap" style="color:${obProfile.occupation===val?'#3D7EFF':'#64748B'}">${OB_ICONS[ico]||''}</div>
              <div class="ob-card-label">${label}</div>
              <div class="ob-card-sub">${sub}</div>
            </button>`).join('')}
        </div>
        <div class="ob-choices" id="ob-occ-extras">
          ${[['retired','leaf','Retired'],['other','sparkles','Other']].map(([val,ico,label]) => `
            <button type="button" class="ob-choice${obProfile.occupation===val?' selected':''}"
              data-val="${val}" onclick="obSelectOcc('${val}')">
              <span style="display:flex;color:${obProfile.occupation===val?'#3D7EFF':'#94A3B8'}">${(OB_ICONS[ico]||'').replace('width="22" height="22"','width="15" height="15"')}</span>
              ${label}
            </button>`).join('')}
        </div>
        ${!obProfile.occupation ? `<div style="font-size:11px;color:#F59E0B;display:flex;align-items:center;gap:5px;margin-top:4px"><svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"/></svg> Please select your occupation to continue</div>` : ''}
      </div>`;

    // ── PRIMARY USE ──────────────────────────────────────
    case 'use': return `
      <div style="padding-top:8px">
        <div class="ob-kicker">Your Goals</div>
        <div class="ob-title">How will you <span>use Lumi?</span></div>
        <div class="ob-body">We'll prioritize the right features and report types for your needs.</div>
        <div class="ob-cards" id="ob-use-cards">
          ${[
            ['personal', 'user',     'Personal',      'Track my own spending & income'],
            ['family',   'users',    'Family',        'Manage household finances'],
            ['savings',  'target',   'Save for Goals','Build a fund or save for something big'],
            ['business', 'trendUp',  'Side Business', 'Track income, costs & profit'],
          ].map(([val, ico, label, sub]) => `
            <button type="button" class="ob-card${obProfile.primaryUse===val?' selected':''}"
              data-val="${val}" onclick="obSelectUse('${val}')">
              <div class="ob-card-ico-wrap" style="color:${obProfile.primaryUse===val?'#3D7EFF':'#64748B'}">${OB_ICONS[ico]||''}</div>
              <div class="ob-card-label">${label}</div>
              <div class="ob-card-sub">${sub}</div>
            </button>`).join('')}
        </div>
        ${!obProfile.primaryUse ? `<div style="font-size:11px;color:#F59E0B;display:flex;align-items:center;gap:5px"><svg width="14" height="14" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z"/></svg> Please select how you'll use Lumi to continue</div>` : ''}
      </div>`;

    // ── TOUR 1 ───────────────────────────────────────────
    case 'tour1': return `
      <div style="padding-top:8px">
        <div class="ob-kicker">Feature Tour</div>
        <div class="ob-title">Log money <span>in seconds</span></div>
        <div class="ob-body">Tap the <strong style="color:#0F172A">＋ button</strong> at the bottom of the home screen any time you spend or earn.</div>
        <div class="ob-feature">
          <div class="ob-feature-ico blue" style="color:#3D7EFF">${OB_ICONS.plusCircle}</div>
          <div class="ob-feature-body">
            <div class="ob-feature-title">Add Transactions</div>
            <div class="ob-feature-desc">Choose Expense, Income, or Transfer. Pick a category, enter the amount, and the dashboard updates instantly.</div>
          </div>
        </div>
        <div class="ob-feature">
          <div class="ob-feature-ico emerald" style="color:#059669">${OB_ICONS.building}</div>
          <div class="ob-feature-body">
            <div class="ob-feature-title">Set Up Accounts First</div>
            <div class="ob-feature-desc">Add your bank accounts, GCash, Maya, or a cash wallet. Transactions are automatically linked to the right account.</div>
          </div>
        </div>
      </div>`;

    // ── TOUR 2 ───────────────────────────────────────────
    case 'tour2': return `
      <div style="padding-top:8px">
        <div class="ob-kicker">Feature Tour</div>
        <div class="ob-title">Plan &amp; <span>forecast ahead</span></div>
        <div class="ob-body">Never be caught off guard by a bill again. Schedule everything that's coming.</div>
        <div class="ob-feature">
          <div class="ob-feature-ico violet" style="color:#7C3AED">${OB_ICONS.calendar}</div>
          <div class="ob-feature-body">
            <div class="ob-feature-title">Planned Payments</div>
            <div class="ob-feature-desc">Schedule future income or expenses — your salary, rent, subscriptions. They appear in your cash flow forecast automatically.</div>
          </div>
        </div>
        <div class="ob-feature">
          <div class="ob-feature-ico amber" style="color:#D97706">${OB_ICONS.arrowPath}</div>
          <div class="ob-feature-body">
            <div class="ob-feature-title">Recurring Rules</div>
            <div class="ob-feature-desc">Set up rules for monthly bills, weekly allowances, or any repeating transaction. They're applied automatically so you never forget.</div>
          </div>
        </div>
      </div>`;

    // ── TOUR 3 ───────────────────────────────────────────
    case 'tour3': return `
      <div style="padding-top:8px">
        <div class="ob-kicker">Feature Tour</div>
        <div class="ob-title">Reports &amp; <span>smart insights</span></div>
        <div class="ob-body">Tap the <strong style="color:#0F172A">Reports tab</strong> to see exactly where your money goes and where it's heading.</div>
        <div class="ob-feature">
          <div class="ob-feature-ico blue" style="color:#3D7EFF">${OB_ICONS.chartBar}</div>
          <div class="ob-feature-body">
            <div class="ob-feature-title">Expense &amp; Income Reports</div>
            <div class="ob-feature-desc">Visual breakdowns by category and month. Instantly spot your biggest expenses and income trends.</div>
          </div>
        </div>
        <div class="ob-feature">
          <div class="ob-feature-ico cyan" style="color:#0891B2">${OB_ICONS.sparkles}</div>
          <div class="ob-feature-body">
            <div class="ob-feature-title">Cash Flow Forecast</div>
            <div class="ob-feature-desc">See your projected balance for the next 7, 14, or 30 days — built from your planned and recurring events.</div>
          </div>
        </div>
      </div>`;

    // ── READY ────────────────────────────────────────────
    case 'ready': {
      const firstName = obProfile.name ? obProfile.name.split(' ')[0] : null;
      const greeting  = firstName ? `You're all set, ${firstName}!` : "You're all set!";
      const tipMap = {
        student:   'Start by logging your daily allowance and tracking where it goes.',
        employed:  'Set up your salary as a recurring income to see your cash flow forecast.',
        freelance: 'Use Planned Payments to schedule client payments and project expenses.',
        business:  'Track revenue and costs separately in Reports to see your real profit.',
        retired:   'Add your pension or savings account to monitor your monthly budget.',
        other:     'Start by adding your first account and logging a transaction.',
      };
      const useTipMap = {
        personal: 'Add at least one account to start tracking your spending.',
        family:   'Create accounts for each family member to track separately.',
        savings:  'Set up a Savings Goal to watch your progress grow.',
        business: 'Use the Budget feature to set spending caps by category.',
      };
      const tip  = tipMap[obProfile.occupation]  || tipMap.other;
      const tip2 = useTipMap[obProfile.primaryUse] || 'Explore Reports after adding a few transactions.';
      return `
        <div style="padding-top:8px;text-align:center">
          <div style="width:72px;height:72px;border-radius:22px;background:linear-gradient(135deg,#10B981,#059669);display:flex;align-items:center;justify-content:center;margin:0 auto 16px;box-shadow:0 8px 24px rgba(16,185,129,.28)">
            <svg width="38" height="38" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="white"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"/></svg>
          </div>
          <div class="ob-ready-badge">
            <svg width="13" height="13" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5"/></svg>
            Profile saved
          </div>
          <div class="ob-title">${greeting}</div>
          <div class="ob-body" style="margin-bottom:20px">Your profile is saved. We've personalized your experience based on your answers.</div>
          <div style="text-align:left;display:flex;flex-direction:column;gap:10px">
            <div class="ob-tip-card">
              <div class="ob-tip-ico" style="color:#3D7EFF">${OB_ICONS.lightBulb}</div>
              <div style="color:#475569;font-size:12px;line-height:1.65">${tip}</div>
            </div>
            <div class="ob-tip-card">
              <div class="ob-tip-ico" style="color:#059669">${OB_ICONS.mapPin}</div>
              <div style="color:#475569;font-size:12px;line-height:1.65">${tip2}</div>
            </div>
          </div>
        </div>`;
    }

    default: return '';
  }
}

/* ── Shake animation for missing required field ──────── */
function _obShake(){
  const wrap = document.getElementById('ob-slide-content');
  if(!wrap) return;
  wrap.style.transition = 'transform .07s ease';
  wrap.style.transform  = 'translateX(-10px)';
  setTimeout(()=>{ wrap.style.transform = 'translateX(8px)';  }, 70);
  setTimeout(()=>{ wrap.style.transform = 'translateX(-6px)'; }, 140);
  setTimeout(()=>{ wrap.style.transform = 'translateX(4px)';  }, 210);
  setTimeout(()=>{ wrap.style.transform = 'translateX(0)';    }, 280);
}

/* ── Finish onboarding — show T&C before completing ─────── */
function _obFinish(){
  // Grab name if still on that screen
  if(OB_STEPS[obStep] && OB_STEPS[obStep].id === 'name'){
    const v = document.getElementById('ob-name-input');
    if(v) obProfile.name = v.value.trim();
  }
  // Show T&C modal; actual DB save happens after acceptance
  showTncModal();
}

/* ── Called after T&C accepted ───────────────────────── */
function _obComplete(){
  // Save to db
  db.settings.userProfile = { ...obProfile, completedAt: new Date().toISOString() };
  db.settings.tncAccepted = { version:'1.0', acceptedAt: new Date().toISOString() };
  saveDB();
  try{ localStorage.setItem(OB_PROFILE_KEY, JSON.stringify(obProfile)); }catch(e){}
  localStorage.setItem(OB_KEY, '1');

  // Hide T&C
  const tnc = document.getElementById('tnc-overlay');
  if(tnc){ tnc.classList.remove('tnc-active'); }

  // Animate out onboarding
  const ov = document.getElementById('ob-overlay');
  if(ov){
    ov.style.transition = 'opacity .4s ease';
    ov.style.opacity    = '0';
    setTimeout(()=>{ ov.style.display='none'; }, 420);
  }

  _obApplyProfileDefaults();
}

/* ── Profile-based defaults ──────────────────────────── */
function _obApplyProfileDefaults(){
  if(!db.settings.homeWidgets) db.settings.homeWidgets = {};
  if(obProfile.occupation==='business' || obProfile.primaryUse==='business'){
    db.settings.homeWidgets.showBudgetPanel = true;
  }
  saveDB();
  renderHome();
}


/* ════════════════════════════════════════════════════
   TERMS & CONDITIONS MODAL LOGIC
════════════════════════════════════════════════════ */
const TNC_IDS = ['tnc1','tnc2','tnc3'];

function showTncModal(){
  // Reset checkboxes
  TNC_IDS.forEach(id=>{
    const el=document.getElementById(id);
    if(el) el.classList.remove('checked');
  });
  _tncUpdateBtn();
  const ov=document.getElementById('tnc-overlay');
  if(ov){
    ov.style.display='flex';
    requestAnimationFrame(()=>requestAnimationFrame(()=>ov.classList.add('tnc-active')));
  }
}

function tncToggle(id){
  const el=document.getElementById(id);
  if(!el)return;
  el.classList.toggle('checked');
  _tncUpdateBtn();
}

function _tncUpdateBtn(){
  const allChecked=TNC_IDS.every(id=>{
    const el=document.getElementById(id);
    return el&&el.classList.contains('checked');
  });
  const btn=document.getElementById('tnc-accept-btn');
  if(btn) btn.classList.toggle('enabled', allChecked);
}

function tncAccept(){
  const btn=document.getElementById('tnc-accept-btn');
  if(!btn||!btn.classList.contains('enabled'))return;
  _obComplete();
}

function tncDecline(){
  showConfirm(
    'Are you sure?',
    'You must accept the Terms & Conditions and Data Privacy consent to use Lumi Money Tracker.',
    null,'OK',null,true
  );
}

function onTncScroll(){
  // No scroll-gate needed — we rely on checkboxes only
}

/* ── Legacy alias ────────────────────────────────────── */
function closeOnboarding(){ _obFinish(); }

/* ── Stubs kept for safety (no longer used internally) ── */
function _obRefreshChoices(){}
function _obRefreshCards(){}

/* ── Named selection handlers (called from inline onclick) ── */
function obSelectAge(label){
  obProfile.ageRange = label;
  // Update all age choice pills visually
  document.querySelectorAll('#ob-age-choices .ob-choice').forEach(function(btn){
    const isSelected = btn.textContent.trim().endsWith(label) || btn.textContent.trim().includes(label);
    btn.classList.toggle('selected', isSelected);
    const ico = btn.querySelector('span');
    if(ico) ico.style.color = isSelected ? '#3D7EFF' : '#94A3B8';
  });
  // Remove validation warning if present
  const warn = document.querySelector('#ob-slide-content > div > div:last-child');
  if(warn && warn.style && warn.style.color === 'rgb(245, 158, 11)') warn.style.display = 'none';
}

function obSelectOcc(val){
  obProfile.occupation = val;
  // Cards
  document.querySelectorAll('#ob-occ-cards .ob-card').forEach(function(card){
    const sel = card.dataset.val === val;
    card.classList.toggle('selected', sel);
    const ico = card.querySelector('.ob-card-ico-wrap');
    if(ico) ico.style.color = sel ? '#3D7EFF' : '#64748B';
  });
  // Extra pill choices (retired / other)
  document.querySelectorAll('#ob-occ-extras .ob-choice').forEach(function(btn){
    const sel = btn.dataset.val === val;
    btn.classList.toggle('selected', sel);
    const ico = btn.querySelector('span');
    if(ico) ico.style.color = sel ? '#3D7EFF' : '#94A3B8';
  });
  // If a pill was selected, deselect cards and vice-versa
  const isExtra = val === 'retired' || val === 'other';
  if(isExtra){
    document.querySelectorAll('#ob-occ-cards .ob-card').forEach(c => {
      c.classList.remove('selected');
      const ico = c.querySelector('.ob-card-ico-wrap');
      if(ico) ico.style.color = '#64748B';
    });
  } else {
    document.querySelectorAll('#ob-occ-extras .ob-choice').forEach(b => {
      b.classList.remove('selected');
      const ico = b.querySelector('span');
      if(ico) ico.style.color = '#94A3B8';
    });
  }
}

function obSelectUse(val){
  obProfile.primaryUse = val;
  document.querySelectorAll('#ob-use-cards .ob-card').forEach(function(card){
    const sel = card.dataset.val === val;
    card.classList.toggle('selected', sel);
    const ico = card.querySelector('.ob-card-ico-wrap');
    if(ico) ico.style.color = sel ? '#3D7EFF' : '#64748B';
  });
}



