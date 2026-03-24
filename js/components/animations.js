// ============================================================
// ===== HOME AMOUNT COUNTER ANIMATION ========================
// ============================================================
function _parseAmount(str) {
  // Extract raw number from formatted string like "₱5,770.17" or "-₱5,770.17"
  const neg = str.includes('-');
  const num = parseFloat(str.replace(/[^0-9.]/g, '')) || 0;
  return neg ? -num : num;
}

function _animateCounter(el, targetStr, duration) {
  if (!el) return;
  if (el.querySelector && el.querySelector('.hidden-amount')) return;
  const target = _parseAmount(targetStr);
  const abs = Math.abs(target);
  const sign = target < 0 ? '-' : '';
  const sym = targetStr.match(/[₱$€£¥₩]/) ? targetStr.match(/[₱$€£¥₩]/)[0] : '';

  // Pre-compute a sparse set of display values to skip through smoothly
  // Instead of every frame showing a random mid-value, we jump in large
  // steps early and slow down near the end — feels like a slot machine roll.
  const STEPS = 22; // total intermediate frames rendered
  const frames = [];
  for (let i = 0; i <= STEPS; i++) {
    const p = i / STEPS;
    // Aggressive ease-out: fast start, heavy deceleration near end
    const ease = 1 - Math.pow(1 - p, 4);
    // Round to nearest "clean" unit so we skip visually (integers for large, 1-decimal for mid, 2-decimal near end)
    let val = abs * ease;
    if (p < 0.85) {
      // Skip centavos entirely — show only integer part, rounded to nearest 10 for big numbers
      const mag = abs > 10000 ? 100 : abs > 1000 ? 10 : 1;
      val = Math.round(val / mag) * mag;
    } else {
      val = Math.round(val * 100) / 100; // 2 decimals near the end
    }
    frames.push(val);
  }

  // Deduplicate consecutive identical values so DOM writes are minimal
  const unique = frames.filter((v, i) => i === 0 || v !== frames[i - 1]);

  let fi = 0;
  const startTime = performance.now();
  const stepDur = duration / unique.length;

  function tick(now) {
    // Determine which frame index we should be on based on elapsed time
    const elapsed = now - startTime;
    const targetIdx = Math.min(unique.length - 1, Math.floor(elapsed / stepDur));
    if (targetIdx > fi) {
      fi = targetIdx;
      if (fi < unique.length - 1) {
        const formatted = sym + sign + unique[fi].toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
        el.textContent = formatted;
      }
    }
    if (fi < unique.length - 1) {
      requestAnimationFrame(tick);
    } else {
      el.textContent = targetStr; // snap to exact final value
    }
  }
  requestAnimationFrame(tick);
}

// Wrap renderHome to trigger counter animation on home amounts
const _origRenderHome = renderHome;
renderHome = function() {
  _origRenderHome.apply(this, arguments);
  const style = db.settings?.appStyle || 'classic';
  if (style === 'old') return;
  const heroEl = document.getElementById('hero-balance');
  const incEl  = document.getElementById('hbc-income');
  const expEl  = document.getElementById('hbc-expense');
  // Small delay so DOM is updated by _origRenderHome first
  requestAnimationFrame(() => {
    const heroVal = heroEl?.textContent?.trim();
    const incVal  = incEl?.textContent?.trim();
    const expVal  = expEl?.textContent?.trim();
    if (heroVal && heroVal !== '₱0' && !heroEl.querySelector?.('.hidden-amount')) _animateCounter(heroEl, heroVal, 900);
    if (incVal  && incVal  !== '₱0' && !incEl.querySelector?.('.hidden-amount'))  _animateCounter(incEl,  incVal,  700);
    if (expVal  && expVal  !== '₱0' && !expEl.querySelector?.('.hidden-amount'))  _animateCounter(expEl,  expVal,  700);
  });
};

// ── Calendar Legend ───────────────────────────────────────────────────────────
function openCalLegend(){
  openModal('modal-cal-legend');
}


function togglePrivacyCollapse(){
  const body    = document.getElementById('privacy-collapse-body');
  const chevron = document.getElementById('privacy-chevron');
  if(!body) return;
  const isOpen = body.style.display !== 'none';
  body.style.display    = isOpen ? 'none' : '';
  if(chevron) chevron.style.transform = isOpen ? '' : 'rotate(90deg)';
}

// ── Report Stats Rollup Animation ─────────────────────────────────────────────
// Animates all .rpt-stat-val elements inside a report panel after render
function _animateReportStats(panelId) {
  requestAnimationFrame(() => {
    const panel = document.getElementById(panelId);
    if (!panel) return;
    panel.querySelectorAll('.rpt-stat-val').forEach((el, i) => {
      const val = el.textContent?.trim();
      if (!val || val === '—' || val === '₱0' || val === '₱0.00') return;
      // Skip if privacy mode active
      if (el.querySelector?.('.hidden-amount')) return;
      // Stagger each card slightly for visual cascade effect
      setTimeout(() => _animateCounter(el, val, 750), i * 80);
    });
    // Cash Flow hero amount (different class)
    const cfHero = panel.querySelector('.rpt-cf-amount');
    if (cfHero) {
      const val = cfHero.textContent?.trim();
      if (val && val !== '₱0') setTimeout(() => _animateCounter(cfHero, val, 900), 0);
    }
  });
}