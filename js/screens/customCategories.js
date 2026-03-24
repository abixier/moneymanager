// ===== CUSTOM CATEGORIES SETTINGS =====
let _catSettingsTab = 'expense';
let _newCatEmoji = '🏷️';

function switchCatTab(type) {
  _catSettingsTab = type;
  document.querySelectorAll('.cat-settings-tab').forEach(t => t.classList.remove('active'));
  const tab = document.getElementById(`cat-tab-${type}`);
  if (tab) tab.classList.add('active');
  renderCustomCatsList();
}

function renderCustomCatsList() {
  const el = document.getElementById('custom-cats-list');
  if (!el) return;

  const custom = (db.settings?.customCats?.[_catSettingsTab]) || [];

  if (custom.length === 0) {
    el.innerHTML = `<div style="font-size:12px;color:var(--text3);padding:8px 0 4px">No custom ${_catSettingsTab} categories yet.</div>`;
    return;
  }

  el.innerHTML = custom.map((cat, i) => `
    <div style="display:flex;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid var(--border)">
      <div style="font-size:20px;flex-shrink:0;width:28px;text-align:center">${cat.split(' ')[0]}</div>
      <div style="flex:1;font-size:13px;font-weight:600;color:var(--text)">${cat.split(' ').slice(1).join(' ')}</div>
      <button onclick="deleteCustomCategory('${_catSettingsTab}',${i})"
        style="width:28px;height:28px;border-radius:8px;background:var(--rose-bg);border:1px solid rgba(225,29,72,.2);cursor:pointer;display:flex;align-items:center;justify-content:center;color:var(--rose)">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18 18 6M6 6l12 12"/></svg>
      </button>
    </div>
  `).join('');
}

function addCustomCategory() {
  const nameEl = document.getElementById('cat-new-name');
  if (!nameEl) return;
  const name = nameEl.value.trim();
  if (!name) { showToast('Enter a category name', 'error'); return; }
  if (name.length > 24) { showToast('Name too long (max 24 chars)', 'error'); return; }

  const catStr = `${_newCatEmoji} ${name}`;

  // Check duplicate across defaults + custom
  if (typeof _refreshCatArrays === 'function') _refreshCatArrays();
  const allCats = _catSettingsTab === 'expense' ? EXPENSE_CATS : INCOME_CATS;
  if (allCats.some(c => c.toLowerCase() === catStr.toLowerCase())) {
    showToast('Category already exists', 'error'); return;
  }

  if (!db.settings.customCats) db.settings.customCats = { expense: [], income: [] };
  if (!db.settings.customCats[_catSettingsTab]) db.settings.customCats[_catSettingsTab] = [];
  db.settings.customCats[_catSettingsTab].push(catStr);
  saveDB();
  if (typeof _refreshCatArrays === 'function') _refreshCatArrays();

  nameEl.value = '';
  _newCatEmoji = '🏷️';
  _updateEmojiPickerBtn();
  renderCustomCatsList();
  showToast(`"${name}" added to ${_catSettingsTab} categories`, 'success');
}

function deleteCustomCategory(type, index) {
  if (!db.settings?.customCats?.[type]) return;
  const cat = db.settings.customCats[type][index];
  showConfirm(
    'Remove Category?',
    `"${cat}" will be removed. Existing transactions using this category won't be affected.`,
    () => {
      db.settings.customCats[type].splice(index, 1);
      saveDB();
      if (typeof _refreshCatArrays === 'function') _refreshCatArrays();
      renderCustomCatsList();
      showToast('Category removed', 'success');
    }
  );
}

// ── Emoji picker (simple inline grid) ─────────────────────────
const QUICK_EMOJIS = [
  '🏷️','💡','🎯','🌟','🔑','⚡','🎪','🎭','🎨','🎵',
  '🏋️','🧴','🧹','🛠️','💈','🎮','📸','🖥️','📡','🚀',
  '🌿','🍜','🍕','🧃','☕','🛒','🚙','🏊','🎸','💐'
];

function _pickCatEmoji() {
  const existing = document.getElementById('cat-emoji-popup');
  if (existing) { existing.remove(); return; }

  const btn = document.getElementById('cat-new-emoji');
  const popup = document.createElement('div');
  popup.id = 'cat-emoji-popup';
  popup.style.cssText = `
    position:fixed; z-index:9000;
    background:var(--card); border:1px solid var(--border);
    border-radius:14px; padding:10px;
    display:grid; grid-template-columns:repeat(6,1fr); gap:4px;
    box-shadow:0 8px 32px rgba(0,0,0,.3);
    width:calc(100vw - 48px); max-width:320px;
    left:50%; transform:translateX(-50%);
    bottom:180px;
  `;

  popup.innerHTML = QUICK_EMOJIS.map(e =>
    `<button onclick="_setCatEmoji('${e}')" style="font-size:20px;padding:4px;border:none;background:transparent;border-radius:8px;cursor:pointer;line-height:1">${e}</button>`
  ).join('');

  btn.parentNode.style.position = 'relative';
  btn.parentNode.appendChild(popup);
  setTimeout(() => document.addEventListener('pointerdown', _closeCatEmojiPopup, { once: true }), 50);
}

function _setCatEmoji(emoji) {
  _newCatEmoji = emoji;
  _updateEmojiPickerBtn();
  const popup = document.getElementById('cat-emoji-popup');
  if (popup) popup.remove();
}

function _updateEmojiPickerBtn() {
  const btn = document.getElementById('cat-new-emoji');
  if (btn) btn.textContent = _newCatEmoji;
}

function _closeCatEmojiPopup() {
  const popup = document.getElementById('cat-emoji-popup');
  if (popup) popup.remove();
}

// ── Init when settings screen opens ──────────────────────────
function initCustomCategoriesSettings() {
  _catSettingsTab = 'expense';
  _newCatEmoji = '🏷️';
  _updateEmojiPickerBtn();
  const nameEl = document.getElementById('cat-new-name');
  if (nameEl) nameEl.value = '';
  const tab = document.getElementById('cat-tab-expense');
  if (tab) {
    document.querySelectorAll('.cat-settings-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
  }
  renderCustomCatsList();
}