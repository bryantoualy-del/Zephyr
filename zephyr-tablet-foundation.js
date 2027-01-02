/* Presentation adapters: native select, manual-roll toggle and state subscription remain authoritative. */
(() => {
  function boot() {
    const nativeMode = document.querySelector('#attackRollMode');
    const manual = document.querySelector('#rollModeBtn');
    const api = window.CompanionAPI;
    if (!nativeMode || !manual || !api) return;
    const label = nativeMode.closest('.attack-roll-choice');
    const roll = document.createElement('div');
    roll.className = 'zephyr-tablet-roll';
    roll.setAttribute('role','group');
    roll.setAttribute('aria-label',"Mode du jet d’attaque");
    const modes = [...nativeMode.options].map(option => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.jetMode = option.value;
      button.textContent = option.textContent;
      button.onclick = () => {
        if (manual.classList.contains('manual')) manual.click();
        nativeMode.value = option.value;
        nativeMode.dispatchEvent(new Event('change', {bubbles:true}));
        syncMode();
      };
      roll.append(button);
      return button;
    });
    const manualButton = document.createElement('button');
    manualButton.type = 'button';
    manualButton.dataset.jetManual = '';
    manualButton.setAttribute('aria-label','Saisie manuelle du d20');
    manualButton.title = 'Saisie manuelle du d20';
    const img = document.createElement('img');
    img.src='assets/icons/shared/v1.0.0/ui.edit.webp';
    img.alt='';
    manualButton.append(img);
    manualButton.onclick = () => { manual.click(); syncMode(); };
    roll.append(manualButton);
    function syncMode() {
      const isManual = manual.classList.contains('manual');
      manualButton.setAttribute('aria-pressed',String(isManual));
      for (const button of modes) button.setAttribute('aria-pressed',String(!isManual && button.dataset.jetMode === nativeMode.value));
    }
    label.after(roll);
    nativeMode.addEventListener('change',syncMode);
    new MutationObserver(syncMode).observe(manual,{attributes:true,attributeFilter:['class']});
    syncMode();
    const states = document.createElement('button');
    states.type='button';
    states.setAttribute('aria-haspopup','dialog');
    states.onclick=()=>document.querySelector('.cc-turn-effects')?.click();
    document.querySelector('.cc-compact-effects')?.addEventListener('close',()=>{if(states.getBoundingClientRect().width)states.focus({preventScroll:true});});
    states.className = 'zephyr-tablet-states';
    states.setAttribute('aria-live','polite');
    document.querySelector('.app > .hud').append(states);
    function syncStates() {
      const conditions=api.getState().statuses || [];
      const value='États : ' + (conditions.length ? conditions.join(' · ') : 'Aucun');
      if (states.textContent !== value) states.textContent=value;
    }
    api.subscribe(syncStates);
    syncStates();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',boot,{once:true});
  else boot();
})();
