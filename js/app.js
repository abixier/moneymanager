// ===== INIT =====
function _bootProgress(percent, label){
  if (typeof window !== 'undefined' && typeof window.__setLumiBootProgress === 'function') {
    window.__setLumiBootProgress(percent, label);
  }
}

_bootProgress(28, 'Loading data...');
loadDB();
// NOTE: Demo data is only loaded when user explicitly clicks "Load Demo Data" in Settings.
// _bootstrapDemoIfEmpty() was removed to prevent auto-loading on fresh/incognito opens.
_bootProgress(46, 'Applying settings...');
initTheme();
cleanDismissedAlerts();
applyDueRecurring(); // auto-apply any due recurring transactions
// ── Data-migration: clear any pending planned items linked to fully-paid payables ──
function _cleanupPaidPayablePlanned(){
  let dirty=false;
  db.payables.filter(p=>p.status==='paid').forEach(py=>{
    db.planned.filter(p=>p.payableId===py.id&&p.status==='pending').forEach(p=>{
      p.status='completed';p.completedAt=p.completedAt||Date.now();
      p.completedNote=p.completedNote||'Auto-cleared: payable fully paid off';
      dirty=true;
    });
  });
  if(dirty)saveDB();
}
_cleanupPaidPayablePlanned();
// ── Data-migration: reset singleMonthOnly for debts that have a fixed monthly payment ──
// Debts created before the form redesign may have singleMonthOnly:true baked in for
// spl/credit types even when a fixed monthlyPayment is set. If a monthlyPayment exists,
// the schedule is fixed — singleMonthOnly should be false so advance payments work.
(function _migrateSingleMonthOnly(){
  let dirty = false;
  db.payables.forEach(function(py){
    if(py.singleMonthOnly && py.monthlyPayment > 0){
      py.singleMonthOnly = false;
      dirty = true;
    }
  });
  if(dirty) saveDB();
})();
saveDB(); // save any auto-applied transactions
_bootProgress(66, 'Syncing finance data...');
// Restore demo mode UI if app was reloaded during demo
if(db.settings.demoMode) _updateDemoUI(true);
// FEATURE 4: Restore silence delay setting on app load
if(db.settings.vaiSilenceDelay!==undefined) _voiceEngine.silenceDelay = db.settings.vaiSilenceDelay>0 ? db.settings.vaiSilenceDelay : 500;
// Initialize mic enabled state (default: true)
if(db.settings.micEnabled === undefined) db.settings.micEnabled = true;
updateOverdueBadge();
updatePayablesBadge();
updateRecurringBadge();
updateCalendarBadge();
checkDuePlanned();
loadPrivacyToggles();
updateEyeBtn();
const savedCurrEl=document.querySelector(`#currency-select option[value="${db.settings.currency||'₱|PHP'}"]`);
if(savedCurrEl)document.getElementById('currency-display').textContent=savedCurrEl.textContent;
// Export modal live preview
// export filter listeners handled inline in modal
_bootProgress(82, 'Rendering dashboard...');
renderHome();
_bootProgress(92, 'Finalizing...');
// Update dark mode toggle UI state
setTimeout(()=>{ if(typeof _updateDarkToggleUI==='function'){ const t=THEMES[currentThemeKey]; if(t)_updateDarkToggleUI(t.mode==='dark'); } _updatePaletteStrip&&_updatePaletteStrip(); }, 200);
// Initialize Lucide icons
setTimeout(()=>{ if(typeof lucide !== 'undefined') lucide.createIcons(); }, 100);
setTimeout(checkOnboarding,600);
setTimeout(checkPatchBadge,800);
setTimeout(maybeAutoGenerateBudgetForCurrentMonth,1200);
renderVAISettingsSummary();


