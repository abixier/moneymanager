// ══════════════════════════════════════════════════════════════
// FEATURE 1 + 4: Unified Secure Voice Engine
// Cyber-security: temporary mic access only — privacy first.
// All streams destroyed immediately after recording stops.
// ══════════════════════════════════════════════════════════════
let _voiceEngine = {
  // Shared state
  activeStream: null,         // MediaStream — always cleaned up on stop
  pendingCallback: null,      // fn(text) called when transcript finalised
  silenceTimer: null,         // FEATURE 4: 2s silence timer
  silenceDelay: 2000,         // ms — configurable
  currentTranscript: '',      // live transcript
  recognition: null,          // SpeechRecognition instance
  listening: false,
  context: null,              // string tag e.g. 'smartInput', 'formVAI-payable', 'vaiBar', 'generic-...'
  onFinalise: null,           // fn(transcript) — final processing callback
  liveTextEl: null,           // element to update with live text
  inputFieldEl: null,         // optional text field to mirror live text into

  // FEATURE 1: show permission modal first (only once), then call _start
  request(context, onFinalise, liveTextElId, inputFieldElId) {
    const _SR_supported = ('SpeechRecognition' in window) || ('webkitSpeechRecognition' in window);
    if (!_SR_supported) {
      const _ua = navigator.userAgent;
      const _browser = _ua.includes('Firefox') ? 'Firefox' : _ua.includes('Safari') && !_ua.includes('Chrome') ? 'Safari' : 'this browser';
      showToast(`⚠️ Voice input is not supported in ${_browser}. Please use Chrome, Edge, or Opera.`, 'error');
      return;
    }
    // Check if mic is disabled by user
    if(db.settings.micEnabled === false) {
      showToast('🎤 Microphone is disabled. Turn it on in Settings → Voice AI.', 'warn'); return;
    }
    // Stop any active session first
    if (this.listening) { this.stop(true); return; }
    this.context = context;
    this.onFinalise = onFinalise;
    this.liveTextEl  = liveTextElId  ? document.getElementById(liveTextElId)  : null;
    this.inputFieldEl= inputFieldElId? document.getElementById(inputFieldElId): null;
    // If already granted permission before — skip modal, go directly
    if(db.settings.micPermGranted === true) {
      this._start(); return;
    }
    // Show one-time permission modal
    _voicePermCallback = () => this._start();
    openModal('modal-mic-permission');
    setTimeout(()=>{ const btn=document.getElementById('mic-allow-btn'); if(btn)btn.focus(); }, 200);
  },

  async _start() {
    closeModal('modal-mic-permission');
    // FEATURE 1: Explicit getUserMedia for browser permission prompt + stream handle
    try {
      // Use selected mic device if available
      const _micConstraints = { audio: db.settings.micDeviceId
        ? { deviceId: { exact: db.settings.micDeviceId } }
        : true };
      this.activeStream = await navigator.mediaDevices.getUserMedia(_micConstraints);
    } catch(e) {
      if(e.name==='NotAllowedError'||e.name==='PermissionDeniedError') {
        showToast('Microphone access denied. Enable mic in browser settings.', 'error');
      } else {
        showToast('Could not access microphone: '+e.message, 'error');
      }
      return;
    }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    this.recognition = new SR();
    // FEATURE 4: continuous=true + interimResults for 2s silence detection
    this.recognition.lang = 'en-US';
    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.recognition.maxAlternatives = 1;
    this.currentTranscript = '';
    this.listening = true;
    _showRecordingBanner(true, '');

    this.recognition.onstart = () => {
      _showRecordingBanner(true, '');
    };

    this.recognition.onresult = (e) => {
      // Build live transcript
      let interim = '';
      let finalPart = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) finalPart += e.results[i][0].transcript + ' ';
        else interim += e.results[i][0].transcript;
      }
      if (finalPart) this.currentTranscript += finalPart;
      const liveText = (this.currentTranscript + interim).trim();
      // Update live displays
      _showRecordingBanner(true, liveText);
      if (this.liveTextEl) this.liveTextEl.textContent = liveText ? ('🎙️ '+liveText) : '🎙️ Listening…';
      if (this.inputFieldEl) this.inputFieldEl.value = liveText;
      // Fire oninput-style callbacks live (for form VAI preview)
      if (this.onLive) this.onLive(liveText);
      // FEATURE 4: Reset 2s silence timer on every speech event
      clearTimeout(this.silenceTimer);
      this.silenceTimer = setTimeout(() => {
        // 2 seconds of silence — finalise
        const final = (this.currentTranscript).trim() || liveText;
        if (final) this.stop(false, final);
        else this.stop(true);
      }, this.silenceDelay);
    };

    this.recognition.onspeechend = () => {
      // Speech ended — start silence timer if not already running
      clearTimeout(this.silenceTimer);
      this.silenceTimer = setTimeout(() => {
        const final = this.currentTranscript.trim();
        if (final) this.stop(false, final);
        else this.stop(true);
      }, this.silenceDelay);
    };

    this.recognition.onerror = (ev) => {
      if (ev.error === 'no-speech') {
        // Continue listening, just no speech yet
        return;
      }
      this.stop(true);
      if (ev.error === 'not-allowed') showToast('Microphone access denied.', 'error');
      else if (ev.error !== 'aborted') showToast('Voice error: '+ev.error, 'error');
    };

    this.recognition.onend = () => {
      // Auto-restart if still listening (browser cuts stream) — FEATURE 4 robustness
      if (this.listening && !this.silenceTimer) {
        try { this.recognition.start(); } catch(e) {}
      }
    };

    try { this.recognition.start(); }
    catch(e) {
      this.stop(true);
      showToast('Cannot start mic. Check permissions.', 'error');
    }
  },

  stop(cancelled, finalTranscript) {
    clearTimeout(this.silenceTimer);
    this.silenceTimer = null;
    this.listening = false;
    _showRecordingBanner(false, '');
    // FEATURE 1: Always destroy mic stream immediately
    if (this.activeStream) {
      this.activeStream.getTracks().forEach(t => t.stop());
      this.activeStream = null;
    }
    if (this.recognition) {
      try { this.recognition.stop(); } catch(e) {}
      this.recognition = null;
    }
    if (!cancelled && finalTranscript && this.onFinalise) {
      this.onFinalise(finalTranscript);
    }
    // Reset live display
    if (this.liveTextEl) this.liveTextEl.textContent = '';
    this.currentTranscript = '';
    this.onLive = null;
  }
};

let _voicePermCallback = null;   // set before opening permission modal

function _onMicAllow() {
  // Save permission granted so modal won't show again
  db.settings.micPermGranted = true;
  db.settings.micEnabled = true;
  saveDB();
  updateMicToggleUI();
  if (_voicePermCallback) { _voicePermCallback(); _voicePermCallback = null; }
}
function _onMicDeny() {
  closeModal('modal-mic-permission');
  _voicePermCallback = null;
}

function setMicEnabled(enabled) {
  db.settings.micEnabled = enabled;
  if(!enabled) {
    db.settings.micPermGranted = false; // reset so modal shows again if re-enabled
    _voiceEngine.stop(true);
    stopSmartVoice();
  }
  saveDB();
  updateMicToggleUI();
  showMicDeviceRow();
  updateCameraToggleUI();
  showCameraDeviceRow();
  showToast(enabled ? '🎤 Microphone enabled' : '🔇 Microphone disabled', 'info');
}

function updateMicToggleUI() {
  const tog = document.getElementById('mic-enabled-toggle');
  const sub = document.getElementById('mic-toggle-sub');
  if (!tog) return;
  const enabled = db.settings.micEnabled !== false;
  tog.checked = enabled;
  if (sub) sub.textContent = enabled
    ? (db.settings.micPermGranted ? '✅ Permission granted — mic is active' : '⏳ Tap a mic button to grant permission')
    : '🔇 Mic disabled — tap to re-enable';
}

function _stopAllVoice() {
  _voiceEngine.stop(true);
  stopSmartVoice();
}

// Show/hide persistent recording banner with live text
function _showRecordingBanner(show, liveText) {
  const banner = document.getElementById('recording-banner');
  const liveEl = document.getElementById('rec-live-text');
  if (!banner) return;
  banner.classList.toggle('show', show);
  if (liveEl) liveEl.textContent = liveText ? ('"'+liveText.slice(0,48)+(liveText.length>48?'…':'')+'"') : '';
}

// ── onSmartInput: debounced real-time parsing ─────────────────
function onSmartInput(text) {
  document.getElementById('smart-input-bar')?.classList.toggle('active', text.length > 0);
  clearTimeout(smartInputTimer);
  if (!text.trim()) { dismissAiResult(); return; }
  smartInputTimer = setTimeout(() => {
    const result = aiParseText(text);
    currentAiResult = result;
    renderAiResultCard(result);
    // If high confidence, also auto-switch type tab
    if (result.confidence >= 0.80 && result.type) {
      const typeBtn = document.querySelector(`#modal-tx .type-tab.${result.type}`);
      if (typeBtn) setTxType(result.type, typeBtn);
    }
  }, 350);
}

// ── Render AI result card ──────────────────────────────────────
function renderAiResultCard(r) {
  const card = document.getElementById('ai-result-card');
  const fields = document.getElementById('ai-result-fields');
  const badge = document.getElementById('ai-conf-badge');
  const meter = document.getElementById('ai-conf-meter');
  const sugg = document.getElementById('ai-suggestions');

  const pct = Math.round(r.confidence * 100);
  badge.textContent = pct + '%';
  badge.className = 'ai-conf-badge ' + (pct >= 80 ? 'high' : pct >= 50 ? 'medium' : 'low');
  meter.style.width = pct + '%';
  meter.style.background = pct >= 80 ? 'var(--emerald)' : pct >= 50 ? 'var(--amber)' : 'var(--rose)';

  const typeEmoji = r.type === 'income' ? '💰' : r.type === 'transfer' ? '🔄' : '💸';
  const typeLabel = r.type ? (r.type.charAt(0).toUpperCase()+r.type.slice(1)) : '?';

  fields.innerHTML = `
    <div class="ai-result-field">
      <div class="ai-field-label">Type</div>
      <div class="ai-field-value">${typeEmoji} ${typeLabel}</div>
    </div>
    <div class="ai-result-field">
      <div class="ai-field-label">Amount</div>
      <div class="ai-field-value" style="color:var(--${r.type==='income'?'emerald':'rose'})">${r.amount > 0 ? fmt(r.amount) : '—'}</div>
    </div>
    <div class="ai-result-field">
      <div class="ai-field-label">Category</div>
      <div class="ai-field-value">${r.category || '—'}</div>
    </div>
    <div class="ai-result-field">
      <div class="ai-field-label">Merchant</div>
      <div class="ai-field-value">${r.merchant || '—'}</div>
    </div>`;

  card.classList.add('show');

  // Suggestions for low confidence
  if (r.suggestions && r.suggestions.length && r.confidence < 0.60) {
    sugg.style.display = 'flex';
    sugg.innerHTML = '<span style="font-size:10px;color:var(--text3);align-self:center">Suggest:</span>' +
      r.suggestions.slice(0,4).map(c =>
        `<button class="ai-suggestion-chip" onclick="applySuggestion('${c.replace(/'/g,"\\'")}')">${c}</button>`
      ).join('');
  } else {
    sugg.style.display = 'none';
    sugg.innerHTML = '';
  }
}

// ── Apply the AI result to the form ───────────────────────────
function applySmartResult() {
  const r = currentAiResult;
  if (!r) return;

  // Switch type
  if (r.type) {
    const typeBtn = document.querySelector(`#modal-tx .type-tab.${r.type}`);
    if (typeBtn) setTxType(r.type, typeBtn);
  }
  // Amount
  if (r.amount > 0) document.getElementById('tx-amount').value = r.amount;
  // Category
  if (r.category) {
    const sel = document.getElementById('tx-category');
    for (const opt of sel.options) {
      if (opt.value === r.category) { sel.value = r.category; selectCategory(r.category, null); break; }
    }
  }
  // Merchant → ref field
  if (r.merchant) document.getElementById('tx-ref').value = r.merchant;
  // Description from smart input
  const inputVal = document.getElementById('smart-input-field').value;
  if (inputVal) document.getElementById('tx-desc').value = inputVal;
  // Date
  document.getElementById('tx-date').value = today();

  checkBalanceWarning();
  categoryManuallyChanged = false;

  // Save pattern for learning
  if (r.confidence >= 0.50) saveAiPattern(inputVal, r);

  // Feedback
  const learnMsg = r.fromLearning ? ' <span class="ai-learn-badge">🧠 From memory</span>' : '';
  showToast('✨ Applied! '+(r.category||'')+' '+(r.amount>0?fmt(r.amount):'')+(r.fromLearning?' · From memory':''),'success');

  // Collapse result card
  dismissAiResult();
  document.getElementById('smart-input-field').value = '';
  document.getElementById('smart-input-bar')?.classList.remove('active');
}

// ── Apply a suggestion chip ───────────────────────────────────
function applySuggestion(cat) {
  const sel = document.getElementById('tx-category');
  for (const opt of sel.options) {
    if (opt.value === cat) { sel.value = cat; break; }
  }
  // Update currentAiResult
  if (currentAiResult) {
    currentAiResult.category = cat;
    currentAiResult.confidence = Math.max(currentAiResult.confidence, 0.60);
    // Learn this correction
    const inputVal = document.getElementById('smart-input-field').value;
    saveAiPattern(inputVal, currentAiResult);
    showToast(`📂 Category set: ${cat} · 🧠 Lumi learned!`, 'success');
  }
  renderAiResultCard(currentAiResult);
}

// ── Category manually changed → learn ─────────────────────────
function onCategoryManualChange() {
  categoryManuallyChanged = true;
  if (currentAiResult) {
    const newCat = document.getElementById('tx-category').value;
    if (newCat !== currentAiResult.category) {
      currentAiResult.category = newCat;
      const inputVal = document.getElementById('smart-input-field').value;
      if (inputVal) {
        saveAiPattern(inputVal, currentAiResult);
        showToast('🧠 Lumi learned from your correction!','info');
      }
    }
  }
}

function dismissAiResult() {
  const card = document.getElementById('ai-result-card');
  if (card) card.classList.remove('show');
  const sugg = document.getElementById('ai-suggestions');
  if (sugg) { sugg.style.display = 'none'; sugg.innerHTML = ''; }
  currentAiResult = null;
}
function focusSmartInput() {
  document.getElementById('smart-input-field').focus();
}

// ── Smart Voice Input (now backed by unified secure voice engine) ─────
// FEATURE 1 + 4: Permission modal → getUserMedia → 2s silence → auto-stop
function toggleSmartVoice() {
  // If already listening via engine, stop
  if (_voiceEngine.listening && _voiceEngine.context === 'smartInput') {
    _voiceEngine.stop(false, _voiceEngine.currentTranscript.trim());
    return;
  }
  const btn       = document.getElementById('smart-voice-btn');
  const bar       = document.getElementById('smart-voice-status');
  const inputBar  = document.getElementById('smart-input-bar');
  if (btn) btn.classList.add('listening');
  if (bar) bar.classList.add('show');
  if (inputBar) inputBar.classList.add('listening');
  _voiceEngine.onLive = (text) => {
    const txt = document.getElementById('smart-voice-text');
    const field = document.getElementById('smart-input-field');
    if (txt) txt.textContent = '🎙️ ' + text;
    if (field) field.value = text;
    onSmartInput(text);
  };
  _voiceEngine.request('smartInput', (finalText) => {
    stopSmartVoice();
    onSmartInput(finalText);
  }, 'smart-voice-text', 'smart-input-field');
}

function stopSmartVoice() {
  smartVoiceListening = false;
  const btn = document.getElementById('smart-voice-btn');
  const bar = document.getElementById('smart-voice-status');
  const inputBar = document.getElementById('smart-input-bar');
  if (btn) btn.classList.remove('listening');
  if (bar) bar.classList.remove('show');
  if (inputBar) inputBar.classList.remove('listening');
  if (smartVoiceRecog) { try { smartVoiceRecog.stop(); } catch(e) {} smartVoiceRecog = null; }
}

// ── Reset smart input when modal opens ───────────────────────
function resetSmartInput() {
  const field = document.getElementById('smart-input-field');
  if (field) field.value = '';
  dismissAiResult();
  stopSmartVoice();
  categoryManuallyChanged = false;
  currentAiResult = null;
  const bar = document.getElementById('smart-input-bar');
  if (bar) bar.classList.remove('active','listening');
}

// ── Keep old parseVoiceInput & toggleVoiceInput for compat ────
function toggleVoiceInput() { toggleSmartVoice(); }
function parseVoiceInput(text) { onSmartInput(text); }

// ── Generic voice input for any field ─────────────────────────
// Usage: genericVoice(btnId, targetFieldId, onResult, statusId)
let genericVoiceRecog = null;
let genericVoiceListening = false;
// FEATURE 1+4: genericVoice — routes through unified secure voice engine
function genericVoice(btnId, targetFieldId, onResult, statusId) {
  if (_voiceEngine.listening) { _voiceEngine.stop(false, _voiceEngine.currentTranscript.trim()); return; }
  const btn = document.getElementById(btnId);
  const st  = statusId ? document.getElementById(statusId) : null;
  if (btn) btn.classList.add('listening');
  if (st)  { st.style.display='flex'; st.textContent='🎙️ Listening…'; }
  _voiceEngine.onLive = (text) => {
    const field = document.getElementById(targetFieldId);
    if (field) field.value = text;
    if (st) st.textContent = '🎙️ '+text;
  };
  _voiceEngine.request('generic-'+btnId, (final) => {
    if (btn) btn.classList.remove('listening');
    if (st)  { st.textContent='🎙️ '+final; setTimeout(()=>{ if(st)st.style.display='none'; }, 1800); }
    const field = document.getElementById(targetFieldId);
    if (field) field.value = final;
    if (onResult) onResult(final);
  }, null, targetFieldId);
}

// ===== END AI CATEGORIZATION ENGINE ======

// ===== SMART ALERTS =====
function generateSmartAlerts(){
  const alerts=[];
  const now=new Date();
  const todayStr=today();
  // --- BUDGET ALERTS ---
  db.budgets.forEach(b=>{
    const spent=getMonthlySpend(b.category);
    const pct=(spent/b.monthlyLimit)*100;
    const catLabel=b.category.replace(/^\S+\s/,'');
    const key='budget-'+b.id+'-'+Math.floor(pct/20);
    if(pct>=100&&!dismissedAlerts.has(key)){
      alerts.push({key,type:'danger',icon:'🔴',text:`You've exceeded your <strong>${catLabel}</strong> budget! Spent ${fmt(spent)} of ${fmt(b.monthlyLimit)} limit.`,action:null});}
    else if(pct>=80&&!dismissedAlerts.has(key)){
      alerts.push({key,type:'warn',icon:'🟡',text:`<strong>${catLabel}</strong> budget at ${pct.toFixed(0)}% — ${fmt(b.monthlyLimit-spent)} remaining. Watch your spending!`,action:null});}
    else if(pct>=60&&!dismissedAlerts.has(key)){
      const daysInMonth=new Date(now.getFullYear(),now.getMonth()+1,0).getDate();
      const pctMonthDone=(now.getDate()/daysInMonth)*100;
      if(pct>pctMonthDone+15){alerts.push({key,type:'warn',icon:'⚡',text:`You're burning through <strong>${catLabel}</strong> faster than usual — ${pct.toFixed(0)}% of budget in ${Math.round(pctMonthDone)}% of month.`,action:null});}
    }
  });
  // --- PAYABLE UPCOMING ALERTS ---
  db.payables.filter(p=>p.status==='active'&&p.dueDay).forEach(py=>{
    const d=new Date(now.getFullYear(),now.getMonth(),py.dueDay);
    if(d<now)d.setMonth(d.getMonth()+1);
    const daysUntil=Math.ceil((d-now)/(1000*60*60*24));
    const key='payable-due-'+py.id+'-'+d.toISOString().split('T')[0];
    if(daysUntil<=3&&daysUntil>=0&&!dismissedAlerts.has(key)){
      const acc=py.linkedAccount?db.accounts.find(a=>a.id===py.linkedAccount):null;
      const balOk=!acc||acc.balance>=(py.monthlyPayment||0);
      alerts.push({key,type:balOk?'warn':'danger',icon:'💳',text:`<strong>${esc(py.name)}</strong> payment of ${fmt(py.monthlyPayment||0)} due in ${daysUntil===0?'today':daysUntil+' days'}${!balOk?` — ⚠️ ${esc(acc.name)} balance is low!`:''}`,action:null});}
  });
  // --- PLANNED ITEMS UPCOMING ---
  const upcoming=db.planned.filter(p=>p.status==='pending'&&p.date>=todayStr);
  upcoming.filter(p=>{const d=new Date(p.date+'T00:00:00');return Math.ceil((d-now)/(1000*60*60*24))<=2;}).forEach(p=>{
    const key='planned-'+p.id;
    if(!dismissedAlerts.has(key)){
      const d=new Date(p.date+'T00:00:00');
      const daysUntil=Math.ceil((d-now)/(1000*60*60*24));
      const acc=db.accounts.find(a=>a.id===p.accountId);
      const balWarn=acc&&p.amount>acc.balance;
      alerts.push({key,type:balWarn?'danger':'info',icon:'📅',text:`Planned: <strong>${p.category.replace(/^\S+\s/,'')}</strong> ${fmt(p.amount)} ${daysUntil===0?'today':`in ${daysUntil} day${daysUntil!==1?'s':''}`}${balWarn?` — ⚠️ ${esc(acc.name)} balance insufficient`:''}`,action:null});
    }
  });
  // --- CASH FLOW PREDICTION ALERTS ---
  try {
    const cfEnd = cfEndDate ? cfEndDate() : null;
    if (cfEnd) {
      const cfEvts = cfCollectEvents(cfEnd);
      const cfBal = db.accounts.reduce((s,a)=>s+a.balance,0);
      const cfTl = cfBuildTimeline(cfBal, cfEvts, cfEnd);
      const cfNeg = cfTl.find(d => d.balance < 0);
      const cfLow = cfTl.find(d => d.balance < 2000 && d.balance >= 0);
      const cfKeyNeg = 'cf-negative-' + cfEnd;
      const cfKeyLow = 'cf-low-' + cfEnd;
      if (cfNeg && !dismissedAlerts.has(cfKeyNeg)) {
        alerts.push({key:cfKeyNeg,type:'danger',icon:'📈',text:`<strong>Cash Flow Alert:</strong> Your balance is predicted to go negative (${fmt(cfNeg.balance)}) on ${fmtDate(cfNeg.date)} based on upcoming events.`,action:null});
      } else if (cfLow && !dismissedAlerts.has(cfKeyLow)) {
        alerts.push({key:cfKeyLow,type:'warn',icon:'📈',text:`<strong>Cash Flow Warning:</strong> Balance may drop below ${fmt(2000)} on ${fmtDate(cfLow.date)}. Your balance may drop below the safe level soon.`,action:null});
      }
    }
  } catch(e) {}
  // --- SAVINGS RESERVE ALERTS ---
  db.accounts.filter(a=>(a.savingsReserve||0)>0).forEach(acc=>{
    const reserve=acc.savingsReserve||0;
    const pct=((acc.balance-reserve)/reserve)*100;
    const key='savings-low-'+acc.id;
    if(acc.balance<reserve&&!dismissedAlerts.has(key)){
      alerts.push({key,type:'danger',icon:'🛡️',text:`<strong>${esc(acc.name)}</strong> balance (${fmt(acc.balance)}) is below your savings reserve of ${fmt(reserve)}! Consider topping up.`,action:null});
    } else if(acc.balance<reserve*1.2&&acc.balance>=reserve&&!dismissedAlerts.has(key)){
      alerts.push({key,type:'warn',icon:'🛡️',text:`<strong>${esc(acc.name)}</strong> is running close to your savings reserve (${fmt(reserve)}). Current balance: ${fmt(acc.balance)}.`,action:null});
    }
  });
  // --- NO RENT CHECK (around 25th) ---
  if(now.getDate()>=23){
    const rentCats=['🏠 Rent/Utilities','💰 Bills'];
    const hasRent=rentCats.some(c=>{const s=getMonthlySpend(c);return s>0;});
    const key='rent-check-'+now.getFullYear()+'-'+now.getMonth();
    if(!hasRent&&!dismissedAlerts.has(key)){
      alerts.push({key,type:'info',icon:'🏠',text:`No rent or bills recorded this month yet. If rent is due soon, don't forget to add it!`,action:null});}
  }
  // --- GOAL PROTECTION ALERTS (balance nearing saved goal target) ---
  db.goals.filter(g=>g.linkedAccountId&&g.status!=='achieved'&&(g.saved||0)>0).forEach(g=>{
    const acc=db.accounts.find(a=>a.id===g.linkedAccountId);if(!acc)return;
    const protected_=g.saved||0;
    const buffer=acc.balance-protected_;
    const key='goal-protect-'+g.id;
    if(buffer<0&&!dismissedAlerts.has(key)){
      alerts.push({key,type:'danger',icon:'🎯',text:`<strong>${esc(acc.name)}</strong> balance (${fmt(acc.balance)}) is BELOW the ${fmt(protected_)} saved for goal "<strong>${esc(g.name)}</strong>"! Expenses from this account are blocked.`,action:null});
    } else if(buffer>=0&&buffer<protected_*0.2&&!dismissedAlerts.has(key)){
      alerts.push({key,type:'warn',icon:'🎯',text:`<strong>${esc(acc.name)}</strong> balance is getting close to your goal "${esc(g.name)}" savings amount (${fmt(protected_)} protected). Balance: ${fmt(acc.balance)}.`,action:null});
    }
  });
  // --- RECURRING ALERTS (missed + due soon — all types: expense, income, transfer) ---
  db.recurring.filter(r=>r.status==='active').forEach(r=>{
    try{
      const sched=generateRecurringSchedule(r);
      const missed=sched.filter(s=>s.status==='missed');
      const dueSoon=sched.find(s=>{
        if(s.status!=='current'&&s.status!=='upcoming') return false;
        const diff=(new Date(s.date+'T00:00:00')-now)/(1000*60*60*24);
        return diff<=3;
      });
      const typeIcon  = r.type==='income'?'💰':r.type==='transfer'?'🔄':'💸';
      const typeLabel = r.type==='income'?'Income':r.type==='transfer'?'Transfer':'Expense';
      const fromAcc   = db.accounts.find(a=>a.id===r.accountId);
      const toAcc     = r.type==='transfer'?db.accounts.find(a=>a.id===r.toAccountId):null;
      const toAccName = toAcc?esc(toAcc.name):'?';
      const balInsufficient = r.type==='transfer'
        ? (fromAcc&&fromAcc.balance<r.amount)
        : (r.type==='expense'&&fromAcc&&fromAcc.balance<r.amount);
      if(missed.length>0){
        const key='recurring-missed-'+r.id+'-'+missed[missed.length-1].date;
        if(!dismissedAlerts.has(key)){
          let text=`<strong>${esc(r.name)}</strong> (${typeLabel}) — ${missed.length} missed occurrence${missed.length>1?'s':''}. Last missed: ${fmtDate(missed[missed.length-1].date)}.`;
          if(r.type==='transfer') text+=` Transfer ${fmt(r.amount)} from <strong>${fromAcc?esc(fromAcc.name):'?'}</strong> → <strong>${toAccName}</strong>.`;
          alerts.push({key,type:'warn',icon:typeIcon,text,action:null});
        }
      }
      if(dueSoon){
        const diff=Math.ceil((new Date(dueSoon.date+'T00:00:00')-now)/(1000*60*60*24));
        const key='recurring-due-'+r.id+'-'+dueSoon.date;
        if(!dismissedAlerts.has(key)){
          const whenStr=diff<=0?'today':`in ${diff} day${diff!==1?'s':''}`;
          let text=`<strong>${esc(r.name)}</strong> (${typeLabel}) ${fmt(r.amount)} due ${whenStr}.`;
          if(r.type==='transfer') text+=` From <strong>${fromAcc?esc(fromAcc.name):'?'}</strong> → <strong>${toAccName}</strong>.`;
          if(balInsufficient) text+=` ⚠️ Insufficient balance!`;
          alerts.push({key,type:balInsufficient?'danger':'info',icon:typeIcon,text,action:null});
        }
      }
    }catch(e){}
  });
  return alerts;
}
function renderSmartAlerts(){
  const alerts = generateSmartAlerts();

  // ── Update bell badge
  const badge = document.getElementById('bell-badge');
  const allBadges = document.querySelectorAll('.bell-badge');
  const count = alerts.length;
  allBadges.forEach(b => {
    if(count > 0){ b.style.display='flex'; b.textContent=count>9?'9+':count; }
    else b.style.display='none';
  });

  const content = document.getElementById('alerts-sheet-content');
  const tabsEl = document.getElementById('notif-tabs');
  if(!content) return;

  if(!alerts.length){
    if(tabsEl) tabsEl.innerHTML = '';
    content.innerHTML = `<div class="notif-empty"><div class="notif-empty-icon">✅</div><div class="notif-empty-title">All clear!</div><div class="notif-empty-sub">No notifications right now.<br>You're on top of everything.</div></div>`;
    return;
  }

  // ── Cache alerts + build filter tabs ───────────────────────────
  _cachedAlerts = alerts;
  _activeNotifFilter = 'All'; // reset to All on each open

  const categories = [];
  if(alerts.some(a=>a.key&&a.key.includes('cash')))    categories.push({label:'Cash Flow',cls:''});
  if(alerts.some(a=>a.key&&a.key.includes('budget')))  categories.push({label:'Budget',cls:'warn'});
  if(alerts.some(a=>a.key&&a.key.includes('payable'))) categories.push({label:'Payments',cls:'danger'});
  if(alerts.some(a=>a.key&&(a.key.includes('goal')||a.key.includes('reserve')))) categories.push({label:'Goals',cls:'success'});
  if(alerts.some(a=>a.key&&a.key.includes('planned'))) categories.push({label:'Planned',cls:'info'});
  if(alerts.some(a=>a.key&&a.key.includes('recurring'))) categories.push({label:'Recurring',cls:''});

  if(tabsEl){
    // "All" tab first (active by default), then category tabs
    const allBtn = `<button class="notif-tab" data-active="1" onclick="filterNotifs('All',this)">All <span class="notif-tab-count">${alerts.length}</span></button>`;
    const catBtns = categories.map(cat => {
      const cnt = alerts.filter(a => {
        if(!a.key) return false;
        if(cat.label==='Cash Flow') return a.key.includes('cash');
        if(cat.label==='Budget')    return a.key.includes('budget');
        if(cat.label==='Payments')  return a.key.includes('payable');
        if(cat.label==='Goals')     return a.key.includes('goal')||a.key.includes('reserve');
        if(cat.label==='Planned')   return a.key.includes('planned');
        if(cat.label==='Recurring') return a.key.includes('recurring');
        return false;
      }).length;
      return `<button class="notif-tab ${cat.cls}" data-active="0" onclick="filterNotifs('${cat.label}',this)">${cat.label} <span class="notif-tab-count">${cnt}</span></button>`;
    }).join('');
    tabsEl.innerHTML = allBtn + catBtns;
  }

  // ── Render content (respects current filter)
  _renderNotifContent();
}

let _activeNotifFilter = 'All';
let _cachedAlerts = [];
function filterNotifs(category, btn){
  _activeNotifFilter = category;
  document.querySelectorAll('.notif-tab').forEach(t => t.setAttribute('data-active','0'));
  btn.setAttribute('data-active','1');
  _renderNotifContent();
}
function _renderNotifContent(){
  const content = document.getElementById('alerts-sheet-content');
  if(!content) return;
  const allAlerts = _cachedAlerts || [];
  const filter = _activeNotifFilter || 'All';
  const filtered = filter==='All' ? allAlerts : allAlerts.filter(a => {
    if(!a.key) return false;
    if(filter==='Budget')    return a.key.includes('budget');
    if(filter==='Payments')  return a.key.includes('payable');
    if(filter==='Planned')   return a.key.includes('planned');
    if(filter==='Goals')     return a.key.includes('goal') || a.key.includes('reserve');
    if(filter==='Cash Flow') return a.key.includes('cash');
    if(filter==='Recurring') return a.key.includes('recurring');
    return true;
  });
  if(!filtered.length){
    content.innerHTML = `<div class="notif-empty"><div class="notif-empty-icon">✅</div><div class="notif-empty-title">All clear!</div><div class="notif-empty-sub">No ${filter==='All'?'':filter.toLowerCase()+' '}notifications right now.</div></div>`;
    return;
  }
  function getAction(a){
    if(!a.key) return null;
    if(a.key.includes('cashflow')) return {label:'View Forecast',fn:"closeAlertsGoTo('reports')"};
    if(a.key.includes('budget'))   return {label:'View Budget',fn:"closeAlertsGoTo('budget')"};
    if(a.key.includes('payable'))  return {label:'View Debts',fn:"closeAlertsGoTo('payables')"};
    if(a.key.includes('goal'))     return {label:'View Goals',fn:"closeAlertsGoTo('goals')"};
    if(a.key.includes('reserve'))  return {label:'View Accounts',fn:"closeAlertsGoTo('accounts')"};
    if(a.key.includes('planned'))  return {label:'View Planner',fn:"closeAlertsGoTo('planned')"};
    if(a.key.includes('recurring'))return {label:'View Recurring',fn:"closeAlertsGoTo('recurring')"};
    return null;
  }
  const primary   = filtered.filter(a=>a.type==='danger'||a.type==='warn');
  const secondary = filtered.filter(a=>a.type==='info'||a.type==='success');
  let html = '';
  if(primary.length){
    html += `<div class="notif-section-label">Needs Attention</div>`;
    html += primary.map(a=>{
      const act=getAction(a);
      let title = a.type==='danger'?'Critical Alert':'Warning';
      if(a.key.includes('cashflow'))        title='Cash Flow Alert';
      else if(a.key.includes('budget_over'))title='Budget Exceeded';
      else if(a.key.includes('budget_warn'))title='Budget Warning';
      else if(a.key.includes('budget_pace'))title='Spending Pace';
      else if(a.key.includes('payable'))    title='Debt Due';
      else if(a.key.includes('reserve_breach'))title='Reserve Breach';
      else if(a.key.includes('reserve_warn'))  title='Reserve Warning';
      else if(a.key.includes('goal_breach'))   title='Goal Balance Low';
      else if(a.key.includes('goal_warn'))     title='Goal Warning';
      else if(a.key.includes('planned'))       title='Upcoming Activity';
      else if(a.key.includes('rent'))          title='Reminder';
      else if(a.key.includes('recurring-missed')) title='Missed Recurring';
      else if(a.key.includes('recurring-due'))    title='Recurring Due Soon';
      return `<div class="notif-card"><div class="notif-card-bar ${a.type}"></div><div class="notif-card-inner"><div class="notif-card-top"><div class="notif-card-icon-wrap ${a.type}">${a.icon}</div><div class="notif-card-title">${title}</div><button class="notif-card-dismiss" onclick="dismissAlert('${a.key}')" title="Dismiss">✕</button></div><div class="notif-card-body">${a.text}</div>${act?`<button class="notif-card-action" onclick="${act.fn}">${act.label} <span style="font-size:14px">›</span></button>`:''}</div></div>`;
    }).join('');
  }
  if(secondary.length){
    html += `<div class="notif-section-label" style="margin-top:${primary.length?'12px':'0'}">Info & Updates</div>`;
    html += secondary.map(a=>{
      const act=getAction(a);
      return `<div class="notif-pill ${a.type==='success'?'success':a.type==='info'?'info':'warn'}" onclick="${act?act.fn:''}"><div class="notif-pill-icon">${a.icon}</div><div class="notif-pill-text">${a.text.replace(/<[^>]+>/g,'')}</div><div class="notif-pill-arrow">›</div></div>`;
    }).join('');
  }
  content.innerHTML = html;
}

function closeAlertsGoTo(screen){
  const sheet=document.getElementById('alerts-sheet');
  const overlay=document.getElementById('alerts-overlay');
  if(sheet) sheet.classList.remove('open');
  if(overlay) overlay.classList.remove('open');
  showScreen(screen);
}
function toggleAlertsSheet(){
  const sheet=document.getElementById('alerts-sheet');
  const overlay=document.getElementById('alerts-overlay');
  if(!sheet)return;
  const opening = !sheet.classList.contains('open');
  sheet.classList.toggle('open');
  if(overlay) overlay.classList.toggle('open');
  if(opening) renderSmartAlerts();
}
function dismissAlert(key){
  dismissedAlerts.add(key);
  try{localStorage.setItem('finflow_dismissed_alerts',JSON.stringify([...dismissedAlerts]));}catch(e){}
  renderSmartAlerts();
}
// Clear stale dismissed alerts monthly
function cleanDismissedAlerts(){
  const now=new Date();
  const prefix=now.getFullYear()+'-'+now.getMonth();
  const toKeep=[...dismissedAlerts].filter(k=>k.includes(prefix)||k.includes('payable')||k.includes('budget'));
  dismissedAlerts=new Set(toKeep);
  try{localStorage.setItem('finflow_dismissed_alerts',JSON.stringify([...dismissedAlerts]));}catch(e){}
}



