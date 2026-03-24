// ═══════════════════════════════════════════════════════════════════
// VOICE AI SETTINGS  –  per-record field configuration & smart parser
// ═══════════════════════════════════════════════════════════════════

// ── Schema: field definitions per record type ──────────────────────
// formField: the real DOM id that will be filled on confirm
const VAI_SCHEMA = {
  payable: {
    label:'Debt / Loan', icon:'💳',
    openFn: 'openAddPayable',
    triggerWords: ['loan','payable','utang','debt','credit','bnpl','installment'],
    fields: [
      {id:'name',          label:'Name / Description', type:'text',   enabled:true,  keywords:['loan','for','named','called','it\'s'],       formField:'py-name'    },
      {id:'totalAmount',   label:'Total Amount',        type:'number', enabled:true,  keywords:['total','amount','principal','worth'],         formField:'py-total'   },
      {id:'paidAmount',    label:'Already Paid',        type:'number', enabled:false, keywords:['paid','already paid','existing','covered'],   formField:'py-paid'    },
      {id:'monthlyPayment',label:'Monthly Payment',     type:'number', enabled:true,  keywords:['monthly','per month','installment','mo'],     formField:'py-monthly' },
      {id:'interestRate',  label:'Interest Rate (%)',   type:'number', enabled:false, keywords:['interest','rate','percent'],                  formField:'py-interest'},
      {id:'dueDay',        label:'Due Day (of month)',  type:'number', enabled:true,  keywords:['due','every','day','on the'],                 formField:'py-due-day' },
      {id:'notes',         label:'Notes',               type:'text',   enabled:false, keywords:['note','memo','details','about'],              formField:'py-notes'   },
    ]
  },
  goal: {
    label:'Savings Goal', icon:'🎯',
    openFn: 'openAddGoal',
    triggerWords: ['goal','save','saving','target','fund','dream'],
    fields: [
      {id:'name',   label:'Goal Name',     type:'text',   enabled:true,  keywords:['goal','for','save','named','called'], formField:'goal-name'   },
      {id:'target', label:'Target Amount', type:'number', enabled:true,  keywords:['target','need','total','amount'],     formField:'goal-target' },
      {id:'saved',  label:'Already Saved', type:'number', enabled:false, keywords:['saved','have','existing','already'],  formField:'goal-saved'  },
    ]
  },
  recurring: {
    label:'Recurring Rule', icon:'🔄',
    openFn: 'openAddRecurring',
    triggerWords: ['recurring','repeat','monthly','every','subscription','auto','regular'],
    fields: [
      {id:'name',   label:'Rule Name', type:'text',   enabled:true,  keywords:['named','called','for'],               formField:'recur-name'   },
      {id:'amount', label:'Amount',    type:'number', enabled:true,  keywords:['amount','cost','pay','charge'],        formField:'recur-amount' },
      {id:'dueDay', label:'Due Day',   type:'number', enabled:true,  keywords:['due','every','day','on the','nth'],    formField:'recur-due-day'},
    ]
  },
  planned: {
    label:'Upcoming Event', icon:'📅',
    openFn: 'openAddPlanned',
    triggerWords: ['plan','planned','schedule','upcoming','event','future','bill'],
    fields: [
      {id:'amount', label:'Amount',      type:'number', enabled:true,  keywords:['amount','cost','pay'],         formField:'pl-amount'},
      {id:'desc',   label:'Description', type:'text',   enabled:true,  keywords:['for','about','description'],   formField:'pl-desc'  },
    ]
  },
  account: {
    label:'Account', icon:'🏦',
    openFn: 'openAddAccount',
    triggerWords: ['account','wallet','bank','gcash','maya','savings','cash'],
    fields: [
      {id:'name',    label:'Account Name', type:'text',   enabled:true,  keywords:['account','named','called','bank'],    formField:'acc-name'   },
      {id:'balance', label:'Balance',      type:'number', enabled:true,  keywords:['balance','opening','amount','worth'],  formField:'acc-balance'},
    ]
  },
  budget: {
    label:'Budget Limit', icon:'📊',
    openFn: 'openAddBudget',
    triggerWords: ['budget','limit','cap','spending','set budget','monthly limit'],
    fields: [
      {id:'amount', label:'Budget Amount', type:'number', enabled:true,  keywords:['budget','limit','cap','amount','set'],    formField:'budget-limit-amount'},
    ]
  }
};

// ── Runtime state ──────────────────────────────────────────────────
let vaiCurrentTab   = 'payable';
let vaiPendingResult = null;
let vaiVoiceRecog   = null;
let vaiListening    = false;
let vaiCurrentScreen = null; // which screen the bar is active for

// ── Config: get merged defaults+saved from db.settings ─────────────
function getVAIConfig() {
  const saved = db.settings.vaiConfig || {};
  const merged = {};
  for (const [rtype, schema] of Object.entries(VAI_SCHEMA)) {
    const s = saved[rtype] || {};
    merged[rtype] = {
      ...schema,
      triggerWords: s.triggerWords !== undefined ? s.triggerWords : [...schema.triggerWords],
      fields: schema.fields.map(f => {
        const sf = (s.fields||[]).find(x => x.id === f.id) || {};
        return {
          ...f,
          enabled:  sf.enabled  !== undefined ? sf.enabled  : f.enabled,
          keywords: sf.keywords !== undefined ? [...sf.keywords] : [...f.keywords],
        };
      })
    };
  }
  return merged;
}

function persistVAIConfig(config) {
  if (!db.settings.vaiConfig) db.settings.vaiConfig = {};
  for (const [rtype, cfg] of Object.entries(config)) {
    db.settings.vaiConfig[rtype] = {
      triggerWords: cfg.triggerWords,
      fields: cfg.fields.map(f => ({ id:f.id, enabled:f.enabled, keywords:[...f.keywords] }))
    };
  }
  saveDB();
}

// ── SETTINGS MODAL ─────────────────────────────────────────────────
function openVAISettings() {
  vaiCurrentTab = 'payable';
  document.querySelectorAll('#vai-type-tabs .vai-tab-btn').forEach((b,i)=>b.classList.toggle('active',i===0));
  if (!window._vaiDraft) window._vaiDraft = {};
  // FEATURE 4: Sync silence toggle to saved setting
  const delayEnabled = (db.settings.vaiSilenceDelay===undefined) ? true : db.settings.vaiSilenceDelay>0;
  const tog = document.getElementById('vai-silence-toggle');
  if(tog) {
    tog.checked = delayEnabled;
    _updateToggleStyle(delayEnabled);
  }
  openModal('modal-vai-settings');
  renderVAITab('payable');
}

// Visual toggle thumb/track update
function _updateToggleStyle(on) {
  const track = document.getElementById('vai-silence-track');
  const thumb = document.getElementById('vai-silence-thumb');
  if(track) track.style.background = on ? 'var(--emerald)' : 'var(--border)';
  if(thumb) thumb.style.transform  = on ? 'translateX(16px)' : 'translateX(0)';
}

function switchVAITab(type, btn) {
  _vaiSaveTabDraft(vaiCurrentTab);
  vaiCurrentTab = type;
  document.querySelectorAll('#vai-type-tabs .vai-tab-btn').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  renderVAITab(type);
}

function renderVAITab(type) {
  const config = getVAIConfig();
  // Apply any in-progress draft
  if (window._vaiDraft && window._vaiDraft[type]) {
    const d = window._vaiDraft[type];
    config[type].triggerWords = d.triggerWords;
    config[type].fields = d.fields;
  }
  const def = config[type];
  const panel = document.getElementById('vai-fields-panel');

  const enabledCount = def.fields.filter(f=>f.enabled).length;
  const exampleParts = [def.triggerWords[0]||''];
  def.fields.filter(f=>f.enabled).slice(0,3).forEach(f=>{
    exampleParts.push((f.keywords[0]||'')+(f.type==='number'?' [amount]':' [text]'));
  });

  let html = `
    <div style="background:var(--bg3);border-radius:10px;padding:11px 12px;margin-bottom:12px">
      <div style="font-size:10px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:.8px;margin-bottom:6px">🔑 Trigger Keywords
        <span style="font-weight:400;text-transform:none;letter-spacing:0;color:var(--text3);font-size:10px"> — comma-separated words that identify this record type</span>
      </div>
      <input type="text" id="vai-triggers-${type}" class="vai-kw-input"
        value="${def.triggerWords.join(', ')}"
        placeholder="e.g. loan, payable, utang">
    </div>

    <div style="font-size:10px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:.8px;margin-bottom:8px">
      📋 Fields &amp; Keywords
      <span style="font-weight:400;text-transform:none;letter-spacing:0;font-size:10px">(${enabledCount} active)</span>
    </div>`;

  def.fields.forEach(f => {
    html += `
    <div class="vai-field-row ${f.enabled?'enabled':''}" id="vai-row-${type}-${f.id}">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:${f.enabled?'8px':'0'}">
        <label class="toggle-switch" style="flex-shrink:0">
          <input type="checkbox" id="vai-chk-${type}-${f.id}" ${f.enabled?'checked':''}
            onchange="vaiToggleField('${type}','${f.id}',this.checked)">
          <div class="toggle-track"></div>
        </label>
        <div style="flex:1;min-width:0">
          <div style="font-size:12px;font-weight:700;color:var(--text)">${f.label}</div>
          <div style="font-size:9.5px;color:var(--text3);margin-top:1px">
            Type: <b>${f.type}</b> · fills <code style="font-size:9px;background:var(--bg2);padding:0 4px;border-radius:3px">#${f.formField}</code>
          </div>
        </div>
        <div id="vai-badge-${type}-${f.id}" style="font-size:9px;font-weight:700;border-radius:6px;padding:2px 8px;border:1px solid;
          ${f.enabled
            ? 'color:var(--emerald);background:var(--emerald-bg);border-color:rgba(16,185,129,.3)'
            : 'color:var(--text3);background:var(--bg);border-color:var(--border)'}">
          ${f.enabled?'ON':'OFF'}
        </div>
      </div>
      <div id="vai-kw-row-${type}-${f.id}" style="${f.enabled?'':'display:none'}">
        <div style="font-size:9px;color:var(--text3);margin-bottom:4px">
          🔑 Keywords that signal <b>${f.label}</b> — the value after these words is extracted:
        </div>
        <input type="text" id="vai-kw-${type}-${f.id}" class="vai-kw-input"
          value="${f.keywords.join(', ')}"
          placeholder="e.g. total, amount, principal">
      </div>
    </div>`;
  });

  html += `
    <div style="background:var(--blue-bg);border:1px solid rgba(59,130,246,.2);border-radius:10px;padding:10px 12px;margin-top:8px">
      <div style="font-size:10px;font-weight:700;color:var(--blue);margin-bottom:4px">💡 Example phrase after saving</div>
      <div style="font-size:10px;color:var(--text3);line-height:1.5;font-style:italic">"${exampleParts.join(' ')}"</div>
    </div>`;

  panel.innerHTML = html;
}

function vaiToggleField(type, fieldId, enabled) {
  const kwRow  = document.getElementById(`vai-kw-row-${type}-${fieldId}`);
  const badge  = document.getElementById(`vai-badge-${type}-${fieldId}`);
  const row    = document.getElementById(`vai-row-${type}-${fieldId}`);
  if (kwRow) kwRow.style.display = enabled ? '' : 'none';
  if (badge) {
    badge.textContent = enabled ? 'ON' : 'OFF';
    badge.style.color        = enabled ? 'var(--emerald)' : 'var(--text3)';
    badge.style.background   = enabled ? 'var(--emerald-bg)' : 'var(--bg)';
    badge.style.borderColor  = enabled ? 'rgba(16,185,129,.3)' : 'var(--border)';
  }
  if (row) row.classList.toggle('enabled', enabled);
}

// Collect current tab's DOM values into draft buffer (called on tab switch & save)
function _vaiSaveTabDraft(type) {
  const trigEl = document.getElementById(`vai-triggers-${type}`);
  if (!trigEl) return; // tab not rendered yet
  const config = getVAIConfig();
  if (window._vaiDraft && window._vaiDraft[type]) {
    // already have draft fields structure; update it
  }
  if (!window._vaiDraft) window._vaiDraft = {};
  window._vaiDraft[type] = {
    triggerWords: trigEl.value.split(',').map(s=>s.trim()).filter(Boolean),
    fields: VAI_SCHEMA[type].fields.map(f => {
      const chk = document.getElementById(`vai-chk-${type}-${f.id}`);
      const kw  = document.getElementById(`vai-kw-${type}-${f.id}`);
      return {
        ...f,
        enabled:  chk ? chk.checked : f.enabled,
        keywords: kw  ? kw.value.split(',').map(s=>s.trim()).filter(Boolean) : [...f.keywords],
      };
    })
  };
}

function saveVAISettings() {
  _vaiSaveTabDraft(vaiCurrentTab);
  const config = getVAIConfig();
  if (window._vaiDraft) {
    for (const [type, draft] of Object.entries(window._vaiDraft)) {
      if (config[type]) {
        config[type].triggerWords = draft.triggerWords;
        config[type].fields       = draft.fields;
      }
    }
  }
  persistVAIConfig(config);
  window._vaiDraft = {};
  closeModal('modal-vai-settings');
  renderVAISettingsSummary();
  showToast('✅ Voice AI settings saved!','success');
}

function renderVAISettingsSummary() {
  const el = document.getElementById('vai-settings-summary');
  if (!el) return;
  const config = getVAIConfig();
  el.innerHTML = Object.entries(config).map(([type, def]) => {
    const n = def.fields.filter(f=>f.enabled).length;
    return `<div style="display:flex;align-items:center;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--border)">
      <div style="font-size:12px;font-weight:600">${def.icon} ${def.label}</div>
      <div style="font-size:10px;font-weight:700;color:${n>0?'var(--emerald)':'var(--text3)'}">${n} field${n!==1?'s':''} active</div>
    </div>`;
  }).join('')
  + `<div style="font-size:10px;color:var(--text3);margin-top:8px;line-height:1.5">
       Tap <b>Configure Voice AI Fields</b> to customise. Then use the 🎤 bar on Debts or Goals screens.
     </div>`;
}

// ── PARSER ─────────────────────────────────────────────────────────
// Spoken number words → numeric value (reuses same logic as aiParseText)
const VAI_NUM_WORDS={zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90,hundred:100,thousand:1000,million:1000000};

function vaiSpokenToNum(str){
  // Try plain digit first
  const dig=str.match(/^[\s,]*(\d[\d,\.]*)/);
  if(dig) return parseFloat(dig[1].replace(/,/g,''));
  // Word-based
  const words=str.toLowerCase().replace(/[^a-z\s]/g,' ').split(/\s+/);
  let total=0,cur=0;
  for(const w of words){
    const v=VAI_NUM_WORDS[w];
    if(v===undefined) break;
    if(v===1000000){total=(total+cur)*v;cur=0;}
    else if(v===1000){total=(total+cur)*1000;cur=0;}
    else if(v===100){cur*=100;}
    else cur+=v;
  }
  return total+cur;
}

function vaiExtractAllNums(str){
  return [...str.matchAll(/(\d[\d,\.]*)/g)].map(m=>parseFloat(m[1].replace(/,/g,''))).filter(n=>n>0);
}

// Find position of next field keyword in remaining text (for bounding text fields)
function vaiNextKeywordPos(str, enabledFields, currentId){
  let min=str.length;
  for(const f of enabledFields){
    if(f.id===currentId) continue;
    for(const kw of f.keywords){
      const p=str.toLowerCase().indexOf(kw.toLowerCase());
      if(p>0&&p<min) min=p;
    }
  }
  return min;
}

function parseVAIText(rawText, hintType=null) {
  const text  = rawText.trim();
  const lower = text.toLowerCase();
  const config = getVAIConfig();

  // 1. Detect record type via trigger words (longest match wins)
  //    If hintType is provided, use it directly (called from a form context)
  let detectedType=hintType||null, bestScore=hintType?1:0;
  if(!hintType){
    for(const [rtype,def] of Object.entries(config)){
      let score=0;
      for(const kw of def.triggerWords){
        if(lower.includes(kw.toLowerCase())) score+=kw.length;
      }
      if(score>bestScore){bestScore=score;detectedType=rtype;}
    }
  }
  if(!detectedType||bestScore===0) return null;

  const def           = config[detectedType];
  const enabledFields = def.fields.filter(f=>f.enabled);
  const parsedValues  = {};
  const allNums       = vaiExtractAllNums(lower);
  let   numIdx        = 0;           // fallback number cursor
  let   totalScore    = 0;

  // 2. Per-field extraction
  for(const field of enabledFields){
    let found=false;
    for(const kw of field.keywords){
      const kwL = kw.toLowerCase();
      const idx = lower.indexOf(kwL);
      if(idx===-1) continue;

      const afterKw = text.slice(idx+kw.length).trimStart();

      if(field.type==='number'){
        const val=vaiSpokenToNum(afterKw);
        if(val>0){ parsedValues[field.id]=val; totalScore+=1.2; found=true; break; }

      }else if(field.type==='text'){
        const bound  = vaiNextKeywordPos(afterKw, enabledFields, field.id);
        const phrase = afterKw.slice(0,bound).trim().split(/\s+/).slice(0,6).join(' ');
        if(phrase){ parsedValues[field.id]=phrase; totalScore+=0.9; found=true; break; }
      }
    }

    // Fallback: for number fields, consume the next unused digit in the utterance
    if(!found && field.type==='number'){
      // Skip numbers already assigned
      const used=new Set(Object.values(parsedValues).filter(v=>typeof v==='number'));
      while(numIdx<allNums.length && used.has(allNums[numIdx])) numIdx++;
      if(numIdx<allNums.length){ parsedValues[field.id]=allNums[numIdx++]; totalScore+=0.4; }
    }
  }

  // 3. Confidence
  const fillRatio   = enabledFields.length ? Object.keys(parsedValues).length/enabledFields.length : 0;
  const trigBoost   = bestScore>0 ? 0.25 : 0;
  const scoreBoost  = Math.min(0.15, totalScore*0.03);
  const confidence  = Math.min(0.97, fillRatio*0.60+trigBoost+scoreBoost);

  // 4. Unrecognised words (content words not in any keyword list)
  const allKW = new Set([
    ...def.triggerWords.flatMap(k=>k.toLowerCase().split(/\s+/)),
    ...enabledFields.flatMap(f=>f.keywords.flatMap(k=>k.toLowerCase().split(/\s+/)))
  ]);
  const unrecognised = lower.split(/\s+/).filter(w=>{
    const clean=w.replace(/[^a-z0-9]/g,'');
    return clean.length>2 && !allKW.has(clean) && !/^\d/.test(clean);
  }).filter((w,i,a)=>a.indexOf(w)===i).slice(0,5);

  return { recordType:detectedType, fields:parsedValues, enabledFields, rawText:text, confidence, unrecognised, def };
}

// ── CONFIRM MODAL ──────────────────────────────────────────────────
function showVAIConfirm(parsed) {
  if(!parsed){ showToast('⚠️ Could not detect record type. Include words like "loan", "goal", "recurring"…','warn'); return; }
  vaiPendingResult = parsed;
  const pct = Math.round(parsed.confidence*100);

  document.getElementById('vai-confirm-title').textContent = `${parsed.def.icon} Voice AI — ${parsed.def.label}`;

  // Confidence bar
  const bar = document.getElementById('vai-conf-bar');
  bar.style.width      = pct+'%';
  bar.style.background = pct>=70 ? 'var(--emerald)' : pct>=40 ? 'var(--amber)' : 'var(--rose)';
  const pctEl = document.getElementById('vai-conf-pct');
  pctEl.textContent  = pct+'%';
  pctEl.style.color  = pct>=70 ? 'var(--emerald)' : pct>=40 ? 'var(--amber)' : 'var(--rose)';
  document.getElementById('vai-raw-text').textContent = `"${parsed.rawText}"`;

  // Fields
  const container = document.getElementById('vai-confirm-fields');
  container.innerHTML = parsed.enabledFields.map(f=>{
    const val   = parsed.fields[f.id];
    const hasVal = val!==undefined;
    const disp  = hasVal ? (f.type==='number' ? fmt(val) : val) : '—';
    return `<div class="vai-confirm-field ${hasVal?'filled':'empty'}">
      <div style="flex:1;min-width:0">
        <div style="font-size:10px;font-weight:700;color:var(--text3);text-transform:uppercase;letter-spacing:.5px;margin-bottom:3px">${f.label}</div>
        <div style="font-size:15px;font-weight:700;color:${hasVal?'var(--text)':'var(--text3)'};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${disp}</div>
      </div>
      <div style="display:flex;align-items:center;gap:5px;flex-shrink:0;margin-left:10px">
        ${hasVal
          ? `<span style="font-size:11px;font-weight:700;color:var(--emerald);background:var(--emerald-bg);border-radius:6px;padding:3px 9px">✓ Filled</span>`
          : `<span style="font-size:11px;font-weight:700;color:var(--amber);background:var(--amber-bg);border-radius:6px;padding:3px 9px">Missing</span>`
        }
      </div>
    </div>`;
  }).join('');

  // Unrecognised hint
  const unrecEl = document.getElementById('vai-unrecognised');
  if(parsed.unrecognised&&parsed.unrecognised.length){
    unrecEl.style.display='';
    unrecEl.innerHTML=`⚠️ <b>Unrecognised words:</b> "${parsed.unrecognised.join('", "')}" —
      add them as field keywords in <b>Voice AI Settings</b> to improve accuracy.`;
  }else{
    unrecEl.style.display='none';
  }

  openModal('modal-vai-confirm');
}

// ── EXECUTE CONFIRM → open target form pre-filled ─────────────────
function executeVAIConfirm() {
  const parsed = vaiPendingResult;
  if(!parsed) return;
  closeModal('modal-vai-confirm');
  vaiPendingResult = null;
  const {recordType:type, fields} = parsed;

  setTimeout(()=>{
    if(type==='payable'){
      openAddPayable();
      setTimeout(()=>{
        if(fields.name)          setFld('py-name', fields.name);
        if(fields.totalAmount)   setFldNum('py-total',   fields.totalAmount);
        if(fields.paidAmount)    setFldNum('py-paid',    fields.paidAmount);
        if(fields.monthlyPayment)setFldNum('py-monthly', fields.monthlyPayment);
        if(fields.interestRate)  setFldNum('py-interest',fields.interestRate);
        if(fields.dueDay)        setFld('py-due-day', fields.dueDay);
        if(fields.notes)         setFld('py-notes',   fields.notes);
        vaiFormToast(fields);
      },220);

    }else if(type==='goal'){
      openAddGoal();
      setTimeout(()=>{
        if(fields.name)  setFld('goal-name',  fields.name);
        if(fields.target)setFldNum('goal-target',fields.target);
        if(fields.saved) setFldNum('goal-saved', fields.saved);
        vaiFormToast(fields);
      },220);

    }else if(type==='recurring'){
      openAddRecurring();
      setTimeout(()=>{
        if(fields.name)  setFld('recur-name',   fields.name);
        if(fields.amount)setFldNum('recur-amount',fields.amount);
        if(fields.dueDay)setFld('recur-due-day', fields.dueDay);
        vaiFormToast(fields);
      },220);

    }else if(type==='planned'){
      openAddPlanned();
      setTimeout(()=>{
        if(fields.amount)setFldNum('pl-amount',fields.amount);
        if(fields.desc)  setFld('pl-desc',    fields.desc);
        vaiFormToast(fields);
      },220);

    }else if(type==='account'){
      openAddAccount();
      setTimeout(()=>{
        if(fields.name)   setFld('acc-name',    fields.name);
        if(fields.balance)setFldNum('acc-balance',fields.balance);
        vaiFormToast(fields);
      },220);

    }else if(type==='budget'){
      openAddBudget();
      setTimeout(()=>{
        if(fields.amount)setFldNum('budget-limit-amount',fields.amount);
        vaiFormToast(fields);
      },220);
    }
  },160);
}

function setFld(id,val){ const el=document.getElementById(id); if(el){el.value=val;el.dispatchEvent(new Event('input',{bubbles:true}));} }
function setFldNum(id,val){ setFld(id,val); }
function vaiFormToast(fields){ showToast(`✨ Voice AI filled ${Object.keys(fields).length} field(s). Review &amp; save!`,'success'); }

