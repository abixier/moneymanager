// ══════════════════════════════════════════════════════════════
// ── FORM-LEVEL VAI SMART INPUT ────────────────────────────────
// Embedded smart voice/text input inside each form
// ══════════════════════════════════════════════════════════════
const _fvaiState   = {};   // parsed result per formType
const _fvaiRecog   = {};   // speech recognition instances
const _fvaiActive  = {};   // is voice listening per formType

// Map formType key → how to fill the form
const FORM_VAI_FILL = {
  payable: (fields) => {
    if(fields.name)          setFld('py-name',    fields.name);
    if(fields.totalAmount)   setFldNum('py-total',   fields.totalAmount);
    if(fields.paidAmount)    setFldNum('py-paid',    fields.paidAmount);
    if(fields.monthlyPayment)setFldNum('py-monthly', fields.monthlyPayment);
    if(fields.interestRate)  setFldNum('py-interest',fields.interestRate);
    if(fields.dueDay)        setFld('py-due-day', String(fields.dueDay));
    if(fields.notes)         setFld('py-notes',   fields.notes);
  },
  account: (fields) => {
    if(fields.name)    setFld('acc-name',    fields.name);
    if(fields.balance) setFldNum('acc-balance',fields.balance);
  },
  budget: (fields) => {
    if(fields.amount) setFldNum('budget-limit', fields.amount);
  },
  goal: (fields) => {
    if(fields.name)   setFld('goal-name',   fields.name);
    if(fields.target) setFldNum('goal-target', fields.target);
    if(fields.saved)  setFldNum('goal-saved',  fields.saved);
  },
  recurring: (fields) => {
    if(fields.name)   setFld('recur-name',    fields.name);
    if(fields.amount) setFldNum('recur-amount', fields.amount);
    if(fields.dueDay) setFld('recur-due-day',  String(fields.dueDay));
  },
  planned: (fields) => {
    if(fields.amount) setFldNum('pl-amount', fields.amount);
    if(fields.desc)   setFld('pl-desc',    fields.desc);
  }
};

// Parse text using VAI config for the specific form type (no trigger word needed — we know the type)
function parseFormVAIText(text, formType) {
  const config  = getVAIConfig();
  const def     = config[formType];
  if (!def) return null;
  const lower   = text.trim().toLowerCase();
  const enabledFields = def.fields.filter(f => f.enabled);
  const parsedValues  = {};
  const allNums = vaiExtractAllNums(lower);
  let numIdx    = 0;
  let totalScore = 0;

  for (const field of enabledFields) {
    let found = false;
    for (const kw of field.keywords) {
      const kwL = kw.toLowerCase();
      const idx = lower.indexOf(kwL);
      if (idx === -1) continue;
      const afterKw = text.trim().slice(idx + kw.length).trimStart();
      if (field.type === 'number') {
        const val = vaiSpokenToNum(afterKw);
        if (val > 0) { parsedValues[field.id] = val; totalScore += 1.2; found = true; break; }
      } else if (field.type === 'text') {
        const bound  = vaiNextKeywordPos(afterKw, enabledFields, field.id);
        const phrase = afterKw.slice(0, bound).trim().split(/\s+/).slice(0, 6).join(' ');
        if (phrase) { parsedValues[field.id] = phrase; totalScore += 0.9; found = true; break; }
      }
    }
    if (!found && field.type === 'number') {
      const used = new Set(Object.values(parsedValues).filter(v => typeof v === 'number'));
      while (numIdx < allNums.length && used.has(allNums[numIdx])) numIdx++;
      if (numIdx < allNums.length) { parsedValues[field.id] = allNums[numIdx++]; totalScore += 0.4; }
    }
  }

  const fillRatio  = enabledFields.length ? Object.keys(parsedValues).length / enabledFields.length : 0;
  const confidence = Math.min(0.97, fillRatio * 0.70 + Math.min(0.15, totalScore * 0.03));

  return { recordType: formType, fields: parsedValues, enabledFields, rawText: text.trim(), confidence, def };
}

function onFormVAI(formType, text) {
  if (!text.trim()) { dismissFormVAI(formType); return; }
  const parsed = parseFormVAIText(text, formType);
  if (parsed && Object.keys(parsed.fields).length > 0) {
    _fvaiState[formType] = parsed;
    _renderFormVAIResult(formType, parsed);
  } else {
    dismissFormVAI(formType);
    const hint = document.getElementById(formType+'-vai-hint');
    if (hint) hint.textContent = '⚠️ No fields detected. Check your VAI settings or add more keywords.';
  }
}

function _renderFormVAIResult(formType, parsed) {
  const card      = document.getElementById(formType+'-vai-result');
  const flds      = document.getElementById(formType+'-vai-fields');
  const confBadge = document.getElementById(formType+'-vai-conf');
  const meter     = document.getElementById(formType+'-vai-meter');
  if (!card) return;

  const pct = Math.round(parsed.confidence * 100);
  const col = pct >= 60 ? 'var(--emerald)' : pct >= 35 ? 'var(--amber)' : 'var(--rose)';
  const cls = pct >= 60 ? '' : pct >= 35 ? 'mid' : 'low';

  confBadge.textContent = pct + '%';
  confBadge.className   = 'form-vai-conf-badge ' + cls;
  meter.style.width     = pct + '%';
  meter.style.background = col;

  flds.innerHTML = parsed.enabledFields.map(f => {
    const val    = parsed.fields[f.id];
    const hasVal = val !== undefined;
    const disp   = hasVal ? (f.type === 'number' ? fmt(val) : val) : '—';
    return `<div class="form-vai-field">
      <div class="form-vai-field-lbl">${f.label}</div>
      <div class="form-vai-field-val ${hasVal ? '' : 'empty'}">${disp}</div>
    </div>`;
  }).join('');

  card.classList.add('show');
  const hint = document.getElementById(formType+'-vai-hint');
  if (hint) hint.textContent = `${pct}% confidence · ${Object.keys(parsed.fields).length} field(s) detected`;
}

function applyFormVAI(formType) {
  const parsed = _fvaiState[formType];
  if (!parsed || !Object.keys(parsed.fields).length) {
    showToast('⚠️ Nothing to apply. Speak or type a command first.', 'warn'); return;
  }
  const filler = FORM_VAI_FILL[formType];
  if (filler) filler(parsed.fields);
  showToast(`✨ Voice AI filled ${Object.keys(parsed.fields).length} field(s). Review & save!`, 'success');
  dismissFormVAI(formType);
  const inp = document.getElementById(formType+'-vai-input');
  if (inp) inp.value = '';
}

function dismissFormVAI(formType) {
  const card = document.getElementById(formType+'-vai-result');
  if (card) card.classList.remove('show');
  _fvaiState[formType] = null;
  const hint = document.getElementById(formType+'-vai-hint');
  if (hint) {
    const labels = {payable:'💳 Debt / Loan',account:'🏦 Account',budget:'📊 Budget',goal:'🎯 Savings Goal',recurring:'🔄 Recurring Rule'};
    hint.textContent = (labels[formType]||'') + ' — speak or type to pre-fill the form';
  }
}

// FEATURE 1+4: Form VAI voice — permission modal → getUserMedia → 2s silence
function toggleFormVAIVoice(formType) {
  // Toggle off if same form is active
  if (_voiceEngine.listening && _voiceEngine.context === 'formVAI-'+formType) {
    _voiceEngine.stop(false, _voiceEngine.currentTranscript.trim());
    stopFormVAIVoice(formType);
    return;
  }
  _fvaiActive[formType] = true;
  const mic   = document.getElementById(formType+'-vai-mic');
  const vsBar = document.getElementById(formType+'-vai-voice-status');
  if (mic)   mic.classList.add('listening');
  if (vsBar) vsBar.classList.add('show');
  _voiceEngine.onLive = (text) => {
    const inp = document.getElementById(formType+'-vai-input');
    if (inp) { inp.value = text; onFormVAI(formType, text); }
  };
  _voiceEngine.request('formVAI-'+formType, (finalText) => {
    stopFormVAIVoice(formType);
    const inp = document.getElementById(formType+'-vai-input');
    if (inp) { inp.value = finalText; onFormVAI(formType, finalText); }
  }, formType+'-vai-voice-status', formType+'-vai-input');
}

function stopFormVAIVoice(formType) {
  _fvaiActive[formType] = false;
  const mic   = document.getElementById(formType+'-vai-mic');
  const vsBar = document.getElementById(formType+'-vai-voice-status');
  if (mic)   mic.classList.remove('listening');
  if (vsBar) vsBar.classList.remove('show');
  if (_fvaiRecog[formType]) { try { _fvaiRecog[formType].stop(); } catch(e) {} _fvaiRecog[formType] = null; }
}

// ── FLOATING QUICK BAR ─────────────────────────────────────────────
function showVAIBar(recordType){
  vaiCurrentScreen = recordType;
  const bar = document.getElementById('vai-quick-bar');
  if(!bar) return;
  bar.classList.add('show');
  const inp  = document.getElementById('vai-quick-input');
  const hint = document.getElementById('vai-bar-hint');
  if(inp){
    inp.value = '';
    inp._vaiType = recordType;
    const def    = getVAIConfig()[recordType]||{};
    const eflds  = (def.fields||[]).filter(f=>f.enabled);
    const ex     = [def.triggerWords?.[0]||'', ...eflds.slice(0,3).map(f=>`${f.keywords[0]||''} [${f.type==='number'?'0':'…'}]`)].join(' ');
    inp.placeholder = eflds.length ? `e.g. "${ex}"` : 'Speak or type…';
  }
  // Show context label
  if(hint){
    const def = getVAIConfig()[recordType]||{};
    const ctxLabel = def.icon && def.label ? `${def.icon} <b style="color:var(--blue)">${def.label}</b> — speak or type to pre-fill the form` : '';
    hint.innerHTML = ctxLabel;
  }
}

function hideVAIBar(){
  vaiCurrentScreen = null;
  const bar = document.getElementById('vai-quick-bar');
  if(bar) bar.classList.remove('show');
  stopVAIVoice();
}

function onVAITextInput(text){
  const hint = document.getElementById('vai-bar-hint');
  if(!hint) return;
  if(text.trim().length>3){
    const parsed = parseVAIText(text);
    if(parsed){
      const pct=Math.round(parsed.confidence*100);
      const col=pct>=60?'var(--emerald)':pct>=35?'var(--amber)':'var(--rose)';
      hint.innerHTML=`${parsed.def.icon} <b>${parsed.def.label}</b> · ${Object.keys(parsed.fields).length} field(s) · <b style="color:${col}">${pct}% confidence</b>`;
    }else{
      hint.innerHTML='<span style="color:var(--amber)">⚠️ Add a trigger word: loan, goal, recurring, plan, account…</span>';
    }
  }else{
    // Restore context hint when cleared
    if(vaiCurrentScreen){
      const def = getVAIConfig()[vaiCurrentScreen]||{};
      hint.innerHTML = def.icon && def.label ? `${def.icon} <b style="color:var(--blue)">${def.label}</b> — speak or type to pre-fill the form` : '';
    }else{
      hint.textContent='';
    }
  }
}

function parseAndConfirmVAI(text, source){
  if(!text.trim()){ showToast('⚠️ Please speak or type a command first.','warn'); return; }
  const parsed = parseVAIText(text);
  showVAIConfirm(parsed);
}

// FEATURE 1+4: VAI Quick Bar voice — permission modal → getUserMedia → 2s silence
function toggleVAIVoice(){
  if(_voiceEngine.listening && _voiceEngine.context==='vaiBar'){
    _voiceEngine.stop(false, _voiceEngine.currentTranscript.trim());
    stopVAIVoice(); return;
  }
  vaiListening=true;
  const micBtn=document.getElementById('vai-mic-btn');
  const hint  =document.getElementById('vai-bar-hint');
  if(micBtn) micBtn.classList.add('listening');
  if(hint)   hint.textContent='🎙️ Listening…';
  _voiceEngine.onLive = (text) => {
    const inp=document.getElementById('vai-quick-input');
    if(inp) inp.value=text;
    onVAITextInput(text);
    if(hint) hint.textContent='🎙️ '+text.slice(0,60);
  };
  _voiceEngine.request('vaiBar', (finalText) => {
    stopVAIVoice();
    parseAndConfirmVAI(finalText, 'voice');
  }, null, 'vai-quick-input');
}

function stopVAIVoice(){
  vaiListening=false;
  const micBtn=document.getElementById('vai-mic-btn');
  if(micBtn) micBtn.classList.remove('listening');
  if(vaiVoiceRecog){ try{vaiVoiceRecog.stop();}catch(e){} vaiVoiceRecog=null; }
}

// ── Hook VAI bar into screen navigation ───────────────────────────
// Patching is done after the original showScreen exists (see INIT below)
const VAI_SCREENS={};  // All forms now have embedded Smart Input — floating bar disabled for cleanliness
function _vaiOnScreenChange(name){
  // Always hide the floating bar — each form has its own embedded Smart Input
  hideVAIBar();
}


