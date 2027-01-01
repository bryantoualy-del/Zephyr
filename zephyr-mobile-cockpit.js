/* Portrait layout adapter. Native controls keep their listeners and game state. */
(() => {
  const q = selector => document.querySelector(selector);
  const portrait = matchMedia('(max-width:699px) and (orientation:portrait)');
  
  function install() {
    const bar = q('#cc-turnbar-standard');
    const effects = q('.cc-turn-effects');
    const characteristics = q('#combatCharacteristics');
    if (!bar || !effects || !characteristics?.querySelector('.rpg-ds-characteristic')) return false;

    const make = (tag, cls, label) => {
      const node = document.createElement(tag);
      node.className = cls;
      if (label) node.textContent = label;
      if (tag === 'button') node.type = 'button';
      return node;
    };
    const holder = make('div', 'zephyr-mobile-header-home');
    const header = make('section', 'zephyr-mobile-header');
    header.setAttribute('aria-label', 'Suivi du combat');
    const summary = make('div', 'zephyr-mobile-primary');
    const health = make('button', 'zephyr-mobile-health-toggle');
    health.setAttribute('aria-label', 'Afficher ou masquer les commandes de points de vie');
    const hpValue = q('#hpTop');
    const tools = make('section', 'zephyr-mobile-tools');
    tools.setAttribute('aria-label', 'Commandes secondaires du tour');
    const slots = make('details', 'zephyr-mobile-slots');
    const slotsTitle = make('summary', '', 'Emplacements de sorts');
    const totals = make('span', 'zephyr-mobile-slot-totals');
    slotsTitle.append(totals);
    slots.append(slotsTitle);
    const expand = make('button', 'zephyr-mobile-characteristics', 'Caractéristiques & JDS');
    expand.setAttribute('aria-expanded', 'false');
    expand.setAttribute('aria-controls', characteristics.id);
    const smites = make('details', 'zephyr-mobile-smites');
    const smiteTitle = make('summary', '', 'Châtiment de sort');
    const smiteStatus = make('span', 'zephyr-mobile-smite-state');
    smiteTitle.append(smiteStatus);
    smites.append(smiteTitle);
    const binah = make('button', 'zephyr-mobile-binah', 'BINAH · Bouclier vestige');
    const nativeBinah = q('[data-nav="binah"]');
    const combatIcon = q('[data-nav="combat"] img');
    const defaultCombatIcon = combatIcon.getAttribute('src');
    binah.onclick = () => nativeBinah.click();
    const anchors = [];
    function move(node, to) {
      if (!node) return;
      const place = document.createComment('portrait layout');
      node.before(place);
      anchors.push([place, node]);
      to.append(node);
    }

    expand.onclick = () => {
      const open = expand.getAttribute('aria-expanded') === 'true';
      expand.setAttribute('aria-expanded', String(!open));
      characteristics.classList.toggle('is-open', !open);
    };
    health.onclick = () => {
      const open = header.classList.toggle('show-health');
      health.setAttribute('aria-expanded', String(open));
    };
    health.setAttribute('aria-expanded', 'false');
    const slotIds = [1, 2, 3].map(n => q('#slotMini' + n));
    const nativeSmiteState = q('#spellSmiteState');
    const updateText = () => {
      health.textContent = 'PV ' + hpValue.textContent;
      totals.textContent = slotIds.map((slot, index) => 'N' + (index + 1) + ' ' + slot.textContent).join(' · ');
      smiteStatus.textContent = nativeSmiteState.textContent;
    };
    const resourcesObserver = new MutationObserver(updateText);

    let scheduled = 0;
    function updatePin() {
      scheduled = 0;
      const pinned = header.classList.contains('is-pinned');
      const shouldPin = scrollY > (pinned ? 84 : 106);
      if (shouldPin && !pinned) {
        holder.style.minHeight = header.offsetHeight + 'px';
        header.classList.add('is-pinned');
      } else if (!shouldPin && pinned) {
        header.classList.remove('is-pinned', 'show-health');
        health.setAttribute('aria-expanded', 'false');
        holder.style.minHeight = '';
      }
    }
    function onScroll() {
      if (!scheduled) scheduled = requestAnimationFrame(updatePin);
    }
    function enter() {
      document.body.classList.add('zephyr-mobile-cockpit');
      q('.app').prepend(holder);
      holder.append(header);
      header.append(summary);
      move(q('.app > .top'), summary);
      move(q('.hudrow'), summary);
      q('.hudrow .chip.hp').append(health);
      combatIcon.src = 'assets/icons/gold/v1.0.1/webp/actions/attack.webp';
      move(q('.vitalsbar'), header);
      header.append(bar);
      // The standardized bar retains its native primary buttons, including reaction menus.
      // Secondary buttons keep their handlers while they scroll independently.
      holder.after(tools);
      for (const selector of ['.cc-turn-conc', '.cc-turn-effects', '.cc-turn-rest', '.cc-turn-move']) {
        move(bar.querySelector(selector), tools);
      }
      move(q('.ds-secondary-stats'), tools);
      characteristics.prepend(expand);
      characteristics.after(slots);
      move(q('.slotstrip'), slots);
      const rollMode = q('#rollModeBtn');
      move(rollMode, q('.attack-roll-choice'));
      q('#attackCard .actions').before(smites);
      const guided = q('#guidedBtn');
      move(guided, q('#attackCard'));
      smites.before(guided);
      move(q('#spellSmiteCard'), smites);
      q('main.content').prepend(binah);
      for (const node of [...slotIds, nativeSmiteState, hpValue]) resourcesObserver.observe(node, {childList:true, characterData:true, subtree:true});
      updateText();
      addEventListener('scroll', onScroll, {passive:true});
      updatePin();
    }
    function leave() {
      removeEventListener('scroll', onScroll);
      cancelAnimationFrame(scheduled);
      scheduled = 0;
      resourcesObserver.disconnect();
      tools.remove();
      expand.remove();
      slots.remove();
      smites.remove();
      binah.remove();
      health.remove();
      combatIcon.src = defaultCombatIcon;
      for (const [place, node] of anchors.splice(0).reverse()) place.replaceWith(node);
      holder.remove();
      header.classList.remove('is-pinned', 'show-health');
      health.setAttribute('aria-expanded', 'false');
      holder.style.minHeight = '';
      document.body.classList.remove('zephyr-mobile-cockpit');
    }
    // Preserve the standard bar's exact desktop DOM position after rotation.
    const barHome = document.createComment('turnbar original position');
    bar.before(barHome);
    const switchLayout = () => {
      if (portrait.matches && !holder.isConnected) enter();
      if (!portrait.matches && holder.isConnected) {
        leave();
        barHome.after(bar);
      }
    };
    portrait.addEventListener('change', switchLayout);
    switchLayout();
    return true;
  }
  function boot() {
    if (install()) return;
    const ready = new MutationObserver(() => { if (install()) ready.disconnect(); });
    ready.observe(document.body, {subtree:true, childList:true});
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot, {once:true});
  } else boot();
})();
