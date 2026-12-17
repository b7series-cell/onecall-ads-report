(() => {
  'use strict';

  /* 1. Mode Switcher (Client Presentation / One-Page Summary) */
  const modeBtns = Array.from(document.querySelectorAll('.mode-bar [data-mode]'));
  const tocBar = document.getElementById('tocBar');
  const views = {
    client: document.getElementById('view-client'),
    onepager: document.getElementById('view-onepager')
  };

  const setMode = (mode) => {
    modeBtns.forEach((btn) => {
      const active = btn.dataset.mode === mode;
      btn.setAttribute('aria-selected', String(active));
    });
    Object.keys(views).forEach((k) => {
      if (views[k]) views[k].hidden = k !== mode;
    });
    if (tocBar) tocBar.hidden = mode !== 'client';
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => setMode(btn.dataset.mode));
  });

  const initialView = new URLSearchParams(window.location.search).get('view');
  if (initialView && views[initialView]) {
    setMode(initialView);
  }

  /* 2. Print / Save PDF button */
  const printBtn = document.getElementById('printBtn');
  if (printBtn) {
    printBtn.addEventListener('click', () => window.print());
  }

  /* 3. Live filter for the 12-area Changes Implemented table */
  const filterInput = document.getElementById('matrixFilter');
  const matrixTable = document.getElementById('changesMatrix');
  const matrixCount = document.getElementById('matrixCount');

  if (filterInput && matrixTable) {
    const rows = Array.from(matrixTable.querySelectorAll('tbody tr'));
    filterInput.addEventListener('input', () => {
      const q = filterInput.value.trim().toLowerCase();
      let shown = 0;
      rows.forEach((row) => {
        const match = !q || row.textContent.toLowerCase().includes(q);
        row.hidden = !match;
        if (match) shown += 1;
      });
      if (matrixCount) {
        matrixCount.textContent = `${shown} of ${rows.length} areas shown`;
      }
    });
  }

  /* 4. Interactive Projected Financial Impact Modeler (Client-supplied assumptions) */
  const leadsIn = document.getElementById('calcLeads');
  const closeIn = document.getElementById('calcClose');
  const valIn = document.getElementById('calcValue');

  const leadsOut = document.getElementById('calcLeadsOut');
  const closeOut = document.getElementById('calcCloseOut');
  const valOut = document.getElementById('calcValueOut');

  const outClientsMo = document.getElementById('outClientsMo');
  const outRevMo = document.getElementById('outRevMo');
  const outRevYr = document.getElementById('outRevYr');

  const updateCalc = () => {
    if (!leadsIn || !closeIn || !valIn) return;
    const leads = Number(leadsIn.value);
    const closePct = Number(closeIn.value);
    const avgVal = Number(valIn.value);

    const clientsMo = leads * (closePct / 100);
    const revMo = clientsMo * avgVal;
    const revYr = revMo * 12;

    if (leadsOut) leadsOut.textContent = String(leads);
    if (closeOut) closeOut.textContent = `${closePct}%`;
    if (valOut) valOut.textContent = `$${avgVal.toLocaleString('en-US')}`;

    if (outClientsMo) outClientsMo.textContent = clientsMo.toFixed(1);
    if (outRevMo) outRevMo.textContent = `$${Math.round(revMo).toLocaleString('en-US')}`;
    if (outRevYr) outRevYr.textContent = `$${Math.round(revYr).toLocaleString('en-US')}`;
  };

  [leadsIn, closeIn, valIn].forEach((el) => {
    if (el) el.addEventListener('input', updateCalc);
  });
  updateCalc();
})();
