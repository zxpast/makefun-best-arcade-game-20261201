// The DOM HUD: score at the top, wave at the left, lanterns at the right,
// light bar at the bottom, combo and toast in the middle. Updated from the
// world every frame, so what the screenshots show is always the truth.
export function makeHud(root) {
  const hud = {
    wave: root.querySelector('#wave'),
    score: root.querySelector('#score'),
    lives: root.querySelector('#lives'),
    combo: root.querySelector('#combo'),
    toast: root.querySelector('#toast'),
    energyFill: root.querySelector('#energyfill'),
    title: root.querySelector('#title-screen'),
    upgrade: root.querySelector('#upgrade-screen'),
    upgradeTitle: root.querySelector('#upgrade-title'),
    upgradeSub: root.querySelector('#upgrade-sub'),
    upgradeCards: root.querySelector('#upgrade-cards'),
    over: root.querySelector('#over-screen'),
    overCause: root.querySelector('#over-cause'),
    overScore: root.querySelector('#over-score'),
    overStats: root.querySelector('#over-stats'),
    update(world) {
      hud.wave.innerHTML = 'WAVE ' + world.wave + '<small>LANTERNKEEP</small>';
      hud.score.innerHTML = String(world.score) + '<small>SCORE &middot; BEST ' + world.best + '</small>';
      let lanterns = '';
      for (let i = 0; i < world.lives; i += 1) lanterns += '&#127880;';
      if (lanterns === '') lanterns = '&mdash;';
      hud.lives.innerHTML = lanterns + '<small>LANTERNS</small>';
      hud.combo.textContent = world.combo >= 2 ? 'COMBO x' + Math.min(1 + 0.25 * (world.combo - 1), 3).toFixed(2).replace(/\.?0+$/, '') + ' · ' + world.combo + ' KILLS' : '';
      hud.toast.textContent = world.toastTimer > 0 ? world.toast : '';
      const pct = Math.max(0, Math.min(100, (world.light / world.player.maxLight) * 100));
      hud.energyFill.style.width = pct.toFixed(1) + '%';
      hud.energyFill.style.background = pct < 25 ? 'linear-gradient(90deg, #ff5c5c, #ff9d2e)' : 'linear-gradient(90deg, #ff9d2e, #ffe066)';
    },
    showTitle() {
      hud.title.classList.remove('hidden');
      hud.upgrade.classList.add('hidden');
      hud.over.classList.add('hidden');
    },
    showUpgrade(world, offer, pick) {
      hud.title.classList.add('hidden');
      hud.over.classList.add('hidden');
      hud.upgrade.classList.remove('hidden');
      hud.upgradeTitle.textContent = world.wave >= 7 ? 'THE LAST NIGHT' : 'WAVE ' + world.wave + ' CLEARED';
      hud.upgradeSub.textContent = 'Bonus +' + (100 * world.wave) + ' points. Choose a blessing — press 1, 2 or 3, or click a card.';
      hud.upgradeCards.innerHTML = '';
      offer.forEach((up, i) => {
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = '<b>' + up.name + '</b><span>' + up.text + '</span><i>[' + (i + 1) + '] choose</i>';
        card.addEventListener('click', () => pick(i));
        hud.upgradeCards.appendChild(card);
      });
    },
    showOver(world) {
      hud.title.classList.add('hidden');
      hud.upgrade.classList.add('hidden');
      hud.over.classList.remove('hidden');
      hud.overCause.textContent = world.causeOfDeath || 'The dark took the lantern.';
      hud.overScore.textContent = 'SCORE ' + world.score;
      hud.overStats.textContent = 'Wave ' + world.wave + ' of 7 · ' + world.kills + ' shadows banished · Best ' + world.best;
    },
    hideOverlays() {
      hud.title.classList.add('hidden');
      hud.upgrade.classList.add('hidden');
      hud.over.classList.add('hidden');
    },
  };
  return hud;
}
