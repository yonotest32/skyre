window.PVO = window.PVO || {};

(function (PVO) {
  'use strict';

  const compassCanvas = document.getElementById('compass-canvas');
  const cctx = compassCanvas.getContext('2d');
  const radarCanvas = document.getElementById('radar-canvas');
  const rctx = radarCanvas.getContext('2d');
  const hitmarkerEl = document.getElementById('hitmarker');
  const damageVig = document.getElementById('damage-vignette');
  const interactPrompt = document.getElementById('interact-prompt');
  const touchPause = document.getElementById('touch-pause');
  const touchFire = document.getElementById('touch-fire');
  const touchReload = document.getElementById('touch-reload');
  const touchInteract = document.getElementById('touch-interact');
  const touchDrive = document.getElementById('touch-drive');
  const touchJoystick = document.getElementById('touch-joystick');
  const touchVehicleControls = document.getElementById('touch-vehicle-controls');
  const touchZoom = document.getElementById('touch-zoom');
  const zrkCameraPosition = new THREE.Vector3();
  let touchFirePointerId = null;

  function stopTouchFiring(event) {
    if (touchFirePointerId === null ||
        (event && event.pointerId !== touchFirePointerId)) return;
    touchFirePointerId = null;
    if (PVO.state) PVO.state.firing = false;
  }

  const overlay = document.getElementById('overlay');
  const hud = document.getElementById('hud');
  const loadingScreen = document.getElementById('loading-screen');
  const loadingPercent = document.getElementById('loading-percent');
  const loadingProgressFill = document.getElementById('loading-progress-fill');
  const menuMain = document.getElementById('menu-main');
  const panelSettings = document.getElementById('panel-settings');
  const panelInventory = document.getElementById('panel-inventory');
  const panelQuests = document.getElementById('panel-quests');
  const panelProfile = document.getElementById('panel-profile');
  const panelDifficulty = document.getElementById('panel-difficulty');
  const panelAmmoSelection = document.getElementById('panel-ammo-selection');
  const panelSupport = document.getElementById('panel-support');
  const panelGarage = document.getElementById('panel-garage');
  const panelArmament = document.getElementById('panel-armament');
  const deathScreen = document.getElementById('death-screen');
  const shiftResultsScreen = document.getElementById('shift-results-screen');
  const btnPlay = document.getElementById('btn-play');
  const btnEndShift = document.getElementById('btn-end-shift');
  const controlsToggle = document.getElementById('controls-toggle');
  const controlsHint = document.getElementById('controls-hint');

  let hitmarkerTimer = 0;
  let rewardTimeout = null;
  let loadingTimer = null;
  let loadingProgressTimer = null;
  const loadingStartedAt = performance.now();

  const isCompactPhoneLandscape = () =>
    window.matchMedia('(max-height: 700px) and (pointer: coarse) and (orientation: landscape)').matches;
  const isMobilePanelLayout = () =>
    window.matchMedia('(max-width: 900px) and (pointer: coarse)').matches;
  const syncCompactPanelLayout = () => {
    const display = isCompactPhoneLandscape() ? 'grid' : 'block';
    [panelProfile, panelSupport].forEach(panel => {
      if (getComputedStyle(panel).display !== 'none') panel.style.display = display;
    });
    const mobileDisplay = isMobilePanelLayout() ? 'flex' : 'block';
    [panelSettings, panelInventory, panelQuests, panelDifficulty, panelAmmoSelection].forEach(panel => {
      if (panel.style.display !== 'none') panel.style.display = mobileDisplay;
    });
  };
  window.addEventListener('resize', syncCompactPanelLayout);

  PVO.ui = {
    overlay,
    hud,
    btnPlay,

    showMenuScreen(screen) {
      [menuMain, panelSettings, panelInventory, panelQuests, panelProfile,
       panelDifficulty, panelAmmoSelection, panelSupport, panelGarage,
       panelArmament].forEach(element => {
        if (element) element.style.display = 'none';
        if (element) element.hidden = true;
      });
      overlay.dataset.activeScreen = screen;
      menuMain.style.display = screen === 'main' ? 'grid' : 'none';
      menuMain.hidden = screen !== 'main';
      overlay.classList.toggle('has-menu-showcase', screen === 'main');
      overlay.classList.toggle('has-window-screen', screen !== 'main');
      overlay.classList.toggle('has-garage-showcase', screen === 'garage');
      overlay.classList.toggle('has-armament-showcase', screen === 'armament');
      const panelDisplay = isMobilePanelLayout() ? 'flex' : 'block';
      panelSettings.style.display = screen === 'settings' ? panelDisplay : 'none';
      panelSettings.hidden = screen !== 'settings';
      panelInventory.style.display = screen === 'inventory' ? panelDisplay : 'none';
      panelInventory.hidden = screen !== 'inventory';
      panelGarage.style.display = screen === 'garage' ? 'grid' : 'none';
      panelGarage.hidden = screen !== 'garage';
      panelArmament.style.display = screen === 'armament' ? 'grid' : 'none';
      panelArmament.hidden = screen !== 'armament';
      panelQuests.style.display = screen === 'quests' ? panelDisplay : 'none';
      panelQuests.hidden = screen !== 'quests';
      panelProfile.style.display = screen === 'profile' ? (isCompactPhoneLandscape() ? 'grid' : 'block') : 'none';
      panelProfile.hidden = screen !== 'profile';
      panelDifficulty.style.display = screen === 'difficulty' ? panelDisplay : 'none';
      panelDifficulty.hidden = screen !== 'difficulty';
      panelAmmoSelection.style.display = screen === 'ammo-selection' ? panelDisplay : 'none';
      panelAmmoSelection.hidden = screen !== 'ammo-selection';
      panelSupport.style.display = screen === 'support' ? (isCompactPhoneLandscape() ? 'grid' : 'block') : 'none';
      panelSupport.hidden = screen !== 'support';
      menuMain.hidden = screen !== 'main';
      panelSettings.hidden = screen !== 'settings';
      panelInventory.hidden = screen !== 'inventory';
      panelGarage.hidden = screen !== 'garage';
      panelArmament.hidden = screen !== 'armament';
      panelQuests.hidden = screen !== 'quests';
      panelProfile.hidden = screen !== 'profile';
      panelDifficulty.hidden = screen !== 'difficulty';
      panelAmmoSelection.hidden = screen !== 'ammo-selection';
      panelSupport.hidden = screen !== 'support';
      if (screen === 'main') {
        if (PVO.setMenuShowcaseVehicle) {
          PVO.setMenuShowcaseVehicle(PVO.profile.selectedVehicle || 'standard');
        }
        if (PVO.mountMenuShowcase) PVO.mountMenuShowcase(document.querySelector('.menu-showcase'));
      }
      if (screen === 'garage') {
        PVO.shop.openGarage();
        if (PVO.mountMenuShowcase) {
          PVO.mountMenuShowcase(document.getElementById('garage-preview-host'));
        }
      }
      if (screen === 'armament') {
        PVO.armament.open();
        if (PVO.mountMenuShowcase) {
          PVO.mountMenuShowcase(document.getElementById('armament-preview-host'));
        }
      }
      if (screen === 'inventory') {
        PVO.ui.renderInventory();
        if (PVO.shop) PVO.shop.selectShopTab('upgrades');
      }
      if (screen === 'quests') PVO.quests.render();
      if (screen === 'ammo-selection') PVO.shop.renderAmmoSelection();
      if (screen === 'profile') PVO.ui.renderProfile();
      if (screen === 'support') PVO.ui.renderSupport();
    },

    showLoading(duration = 1000) {
      clearTimeout(loadingTimer);
      clearInterval(loadingProgressTimer);
      loadingScreen.classList.remove('is-hidden');
      const startedAt = performance.now();
      const durationMs = Math.min(1800, Math.max(1000, duration));
      const updateProgress = () => {
        const percent = Math.max(1, Math.min(100, Math.floor((performance.now() - startedAt) / durationMs * 100)));
        loadingScreen.style.setProperty('--load-progress', percent + '%');
        loadingPercent.textContent = PVO.t('loadingPercent', { percent });
      };
      updateProgress();
      loadingProgressTimer = setInterval(updateProgress, 25);
      loadingTimer = setTimeout(() => PVO.ui.hideLoading(), durationMs);
    },

    hideLoading() {
      clearTimeout(loadingTimer);
      clearInterval(loadingProgressTimer);
      loadingScreen.style.setProperty('--load-progress', '100%');
      loadingPercent.textContent = PVO.t('loadingPercent', { percent: 100 });
      loadingScreen.classList.add('is-hidden');
    },

    showDeathScreen() {
      PVO.ui.hideLoading();
      overlay.style.display = 'none';
      hud.style.display = 'none';
      deathScreen.style.display = 'flex';
    },

    hideDeathScreen() {
      deathScreen.style.display = 'none';
    },

    showShiftResults(results) {
      const locale = { ru: 'ru-RU', ua: 'uk-UA', en: 'en-US' }[PVO.profile.settings.language] || 'ru-RU';
      document.getElementById('shift-results-kills').textContent = results.kills.toLocaleString(locale);
      document.getElementById('shift-results-waves').textContent = results.waves.toLocaleString(locale);
      document.getElementById('shift-results-ammo').textContent = results.ammo.toLocaleString(locale);
      PVO.setMoneyText(
        document.getElementById('shift-results-earnings'),
        '$+' + results.earnings.toLocaleString(locale)
      );
      document.getElementById('shift-results-reason').hidden = !results.ammoEmpty;
      overlay.style.display = 'none';
      hud.style.display = 'none';
      shiftResultsScreen.hidden = false;
    },

    hideShiftResults() {
      shiftResultsScreen.hidden = true;
      overlay.style.display = 'flex';
      PVO.ui.showMenuScreen('main');
      PVO.ui.refreshLanguage();
    },

    enterGameplay() {
      if (PVO.isTouchDevice) {
        PVO.state.playing = true;
        overlay.style.display = 'none';
        hud.style.display = 'block';
        return;
      }
      PVO.canvas.requestPointerLock();
    },

    pauseGameplay() {
      if (!PVO.isTouchDevice || !PVO.state.playing) return;
      PVO.state.playing = false;
      PVO.state.vehicleSpeed = 0;
      PVO.state.vehicleSteering = 0;
      stopTouchFiring();
      PVO.state.firing = false;
      PVO.state.zoomed = false;
      PVO.clearTouchMovement();
      overlay.style.display = 'flex';
      hud.style.display = 'none';
      PVO.ui.showMenuScreen('main');
      PVO.ui.refreshLanguage();
    },

    updateHealth(health) {
      document.getElementById('health-value').textContent = Math.ceil(health);
      document.getElementById('health-fill').style.width = health + '%';
    },

    refreshLanguage() {
      if (PVO.state) {
        const key = PVO.state.missionStarted && !PVO.state.dead ? 'continueMission' : 'startMission';
        btnPlay.querySelector('[data-i18n]').textContent = PVO.t(key);
        btnEndShift.hidden = !PVO.state.missionStarted || PVO.state.dead;
      }
      if (panelInventory.style.display !== 'none' &&
          !document.getElementById('shop-upgrades').hidden) PVO.ui.renderInventory();
      if (panelInventory.style.display !== 'none' &&
          !document.getElementById('shop-consumables').hidden) PVO.shop.renderConsumables();
      if (panelQuests.style.display !== 'none') PVO.quests.render();
      if (panelAmmoSelection.style.display !== 'none') PVO.shop.renderAmmoSelection();
      if (panelProfile.style.display !== 'none') PVO.ui.renderProfile();
      if (panelGarage.style.display === 'grid') PVO.shop.renderGarage();
      if (panelArmament.style.display === 'grid') PVO.armament.render();
    },

    completeInitialLoad() {
      const remaining = Math.max(0, 1400 - (performance.now() - loadingStartedAt));
      PVO.ui.showLoading(Math.max(1000, remaining));
    },

    renderInventory() {
      const list = document.getElementById('inv-list');
      list.innerHTML = '';
      PVO.INVENTORY_ITEMS.forEach(item => {
        const isOwned = !!PVO.profile.owned[item.id];
        const row = document.createElement('div');
        row.className = 'inv-item' + (isOwned ? ' owned' : '');

        const info = document.createElement('div');
        info.className = 'inv-info';
        const itemIcon = document.createElement('i');
        itemIcon.className = `fa-solid ${item.icon} inv-icon`;
        itemIcon.setAttribute('aria-hidden', 'true');
        const itemText = document.createElement('div');
        itemText.className = 'inv-text';
        const itemName = document.createElement('b');
        itemName.textContent = PVO.t(item.nameKey);
        const itemDescription = document.createElement('span');
        itemDescription.textContent = PVO.t(item.descKey);
        itemText.append(itemName, itemDescription);
        info.append(itemIcon, itemText);

        const btn = document.createElement('button');
        if (isOwned) {
          btn.className = 'inv-btn equipped';
          const icon = document.createElement('i');
          icon.className = 'fa-solid fa-check';
          icon.setAttribute('aria-hidden', 'true');
          const label = document.createElement('span');
          label.textContent = PVO.t('equipped');
          btn.append(icon, label);
        } else {
          btn.className = 'inv-btn buy';
          const icon = document.createElement('i');
          icon.className = 'fa-solid fa-cart-shopping';
          icon.setAttribute('aria-hidden', 'true');
          const label = document.createElement('span');
          PVO.setMoneyText(label, PVO.t('buy', { price: item.price }));
          btn.append(icon, label);
          btn.disabled = PVO.profile.dollars < item.price;
          btn.addEventListener('click', () => {
            if (PVO.profile.dollars >= item.price) {
              PVO.profile.dollars -= item.price;
              PVO.profile.owned[item.id] = true;
              PVO.saveProfile('urgent');
              PVO.applyUpgrades();
              PVO.updateMoneyUI();
              PVO.ui.renderInventory();
            }
          });
        }

        row.appendChild(info);
        row.appendChild(btn);
        list.appendChild(row);
      });
    },

    renderProfile() {
      const locale = { ru: 'ru-RU', ua: 'uk-UA', en: 'en-US' }[PVO.profile.settings.language] || 'ru-RU';
      document.getElementById('profile-kills').textContent = PVO.profile.totalKills.toLocaleString(locale);
      PVO.setMoneyText(document.getElementById('profile-money'), '$' + PVO.profile.dollars.toLocaleString('en-US'));
      document.getElementById('profile-upgrades').textContent = PVO.INVENTORY_ITEMS.filter(item => PVO.profile.owned[item.id]).length;
      if (PVO.auth && PVO.auth.renderProfile) PVO.auth.renderProfile();
    },

    renderSupport() {
      [1, 2, 3].forEach(place => {
        const donor = PVO.DONORS[place - 1];
        const name = donor && typeof donor.name === 'string' ? donor.name.trim() : '';
        const nameElement = document.getElementById(`donor-name-${place}`);
        nameElement.textContent = name || '—';
        nameElement.parentElement.classList.toggle('has-donor', !!name);
      });
    },

    initMenuBindings() {
      const setSens = document.getElementById('set-sens');
      const setVol = document.getElementById('set-vol');
      const setFov = document.getElementById('set-fov');
      const setInvert = document.getElementById('set-invert');
      const setQuality = document.getElementById('set-quality');
      const setDistance = document.getElementById('set-distance');
      const languageButtons = document.querySelectorAll('.language-option');

      setSens.value = PVO.profile.settings.sensitivity;
      document.getElementById('val-sens').textContent = Number(PVO.profile.settings.sensitivity).toFixed(1);
      setVol.value = PVO.profile.settings.volume;
      document.getElementById('val-vol').textContent = PVO.profile.settings.volume;
      setFov.value = PVO.profile.settings.fov;
      document.getElementById('val-fov').textContent = PVO.profile.settings.fov;
      setInvert.checked = !!PVO.profile.settings.invertY;
      setQuality.value = PVO.profile.settings.quality;
      setDistance.value = PVO.profile.settings.drawDistance;
      PVO.updateMoneyUI();

      setSens.addEventListener('input', () => {
        PVO.profile.settings.sensitivity = parseFloat(setSens.value);
        document.getElementById('val-sens').textContent = PVO.profile.settings.sensitivity.toFixed(1);
        PVO.saveProfile('urgent');
      });
      setVol.addEventListener('input', () => {
        PVO.profile.settings.volume = parseInt(setVol.value, 10);
        document.getElementById('val-vol').textContent = PVO.profile.settings.volume;
        PVO.sound.setVolume(PVO.profile.settings.volume / 100);
        PVO.saveProfile('urgent');
      });
      setFov.addEventListener('input', () => {
        PVO.profile.settings.fov = parseInt(setFov.value, 10);
        document.getElementById('val-fov').textContent = PVO.profile.settings.fov;
        PVO.saveProfile('urgent');
      });
      setQuality.addEventListener('change', () => {
        PVO.profile.settings.quality = setQuality.value;
        PVO.saveProfile('urgent');
        PVO.applyGraphicsSettings();
      });
      setDistance.addEventListener('change', () => {
        PVO.profile.settings.drawDistance = setDistance.value;
        PVO.saveProfile('urgent');
        PVO.applyViewDistance();
      });
      languageButtons.forEach(button => button.addEventListener('click', () => {
        PVO.profile.settings.language = button.dataset.language;
        PVO.saveProfile('urgent');
        PVO.applyLanguage();
      }));
      setInvert.addEventListener('change', () => {
        PVO.profile.settings.invertY = setInvert.checked;
        PVO.saveProfile('urgent');
      });

      btnPlay.addEventListener('click', () => {
        if (PVO.state.missionStarted && !PVO.state.dead) {
          PVO.sound.init();
          PVO.ui.enterGameplay();
        } else {
          PVO.ui.showMenuScreen('difficulty');
        }
      });
      btnEndShift.addEventListener('click', () => PVO.endMission());
      controlsToggle.addEventListener('click', () => {
        controlsHint.hidden = !controlsHint.hidden;
        controlsToggle.setAttribute('aria-expanded', controlsHint.hidden ? 'false' : 'true');
      });
      document.querySelectorAll('.difficulty-card').forEach(button => button.addEventListener('click', () => {
        const difficulty = button.dataset.difficulty;
        PVO.profile.settings.difficulty = difficulty;
        PVO.pendingDifficulty = difficulty;
        PVO.saveProfile('urgent');
        PVO.ui.showMenuScreen('ammo-selection');
      }));
      if (touchPause) touchPause.addEventListener('click', () => PVO.ui.pauseGameplay());
      document.getElementById('btn-shift-results-menu').addEventListener('click', () => PVO.ui.hideShiftResults());
      if (touchFire) {
        touchFire.addEventListener('pointerdown', event => {
          if (!PVO.state.playing || !PVO.state.onTurret) return;
          event.preventDefault();
          if (PVO.isZRKSelected()) {
            if (PVO.fireZRK) PVO.fireZRK();
            return;
          }
          if (touchFirePointerId !== null) return;
          touchFirePointerId = event.pointerId;
          PVO.state.firing = true;
        });
        window.addEventListener('pointerup', stopTouchFiring);
        window.addEventListener('pointercancel', stopTouchFiring);
        window.addEventListener('blur', () => stopTouchFiring());
      }
      if (touchReload) touchReload.addEventListener('click', () => PVO.reloadWeapon());
      if (touchInteract) touchInteract.addEventListener('click', () => PVO.toggleTurret());
      if (touchDrive) touchDrive.addEventListener('click', () => PVO.togglePickupDrive());
      if (touchZoom) {
        touchZoom.addEventListener('click', event => {
          if (!PVO.state.playing || !PVO.state.onTurret) return;
          PVO.state.zoomed = !PVO.state.zoomed;
          event.currentTarget.setAttribute('aria-pressed', PVO.state.zoomed ? 'true' : 'false');
        });
      }
      document.getElementById('btn-difficulty-back').addEventListener('click', () => PVO.ui.showMenuScreen('main'));
      document.getElementById('btn-ammo-back').addEventListener('click', () => {
        PVO.pendingDifficulty = null;
        PVO.ui.showMenuScreen('difficulty');
      });
      document.getElementById('btn-ammo-shop').addEventListener('click', () => {
        PVO.ui.showMenuScreen('inventory');
        PVO.shop.selectShopTab('consumables');
        PVO.shop.selectConsumableCategory(PVO.isZRKSelected() ? 'zrk' : 'ammo');
      });
      document.getElementById('btn-settings').addEventListener('click', () => PVO.ui.showMenuScreen('settings'));
      document.getElementById('btn-quests').addEventListener('click', () => PVO.ui.showMenuScreen('quests'));
      document.getElementById('btn-inventory').addEventListener('click', () => PVO.ui.showMenuScreen('inventory'));
      document.getElementById('btn-garage').addEventListener('click', () => PVO.ui.showMenuScreen('garage'));
      document.getElementById('btn-armament').addEventListener('click', () => PVO.ui.showMenuScreen('armament'));
      document.getElementById('btn-profile').addEventListener('click', () => PVO.ui.showMenuScreen('profile'));
      document.getElementById('btn-support').addEventListener('click', () => PVO.ui.showMenuScreen('support'));
      document.getElementById('btn-settings-back').addEventListener('click', () => PVO.ui.showMenuScreen('main'));
      document.getElementById('btn-inv-back').addEventListener('click', () => {
        if (PVO.pendingDifficulty) PVO.ui.showMenuScreen('ammo-selection');
        else PVO.ui.showMenuScreen('main');
      });
      document.getElementById('btn-garage-back').addEventListener('click', () => PVO.ui.showMenuScreen('main'));
      document.getElementById('btn-armament-back').addEventListener('click', () => PVO.ui.showMenuScreen('main'));
      document.getElementById('btn-quests-back').addEventListener('click', () => PVO.ui.showMenuScreen('main'));
      document.getElementById('btn-profile-back').addEventListener('click', () => PVO.ui.showMenuScreen('main'));
      document.getElementById('btn-support-back').addEventListener('click', () => PVO.ui.showMenuScreen('main'));
      document.getElementById('btn-death-menu').addEventListener('click', () => {
        PVO.ui.hideDeathScreen();
        PVO.state.dead = false;
        PVO.state.missionStarted = false;
        PVO.ui.overlay.style.display = 'flex';
        PVO.ui.showMenuScreen('main');
        PVO.ui.refreshLanguage();
      });
      PVO.applyLanguage();
      PVO.armament.init();
      PVO.ui.showMenuScreen('main');
    },

    showBanner(text) {
      const el = document.getElementById('wave-banner');
      el.textContent = text;
      el.style.opacity = '1';
      setTimeout(() => { el.style.opacity = '0'; }, 2400);
    },

    showRewardPopup(amount) {
      const pop = document.getElementById('reward-popup');
      PVO.setMoneyText(pop, `+$${amount}`);
      pop.style.opacity = '1';
      pop.style.transform = 'translate(-50%, -14px)';
      clearTimeout(rewardTimeout);
      rewardTimeout = setTimeout(() => {
        pop.style.opacity = '0';
        pop.style.transform = 'translate(-50%, 0)';
      }, 850);
    },

    triggerHitmarker(isKill) {
      hitmarkerEl.classList.toggle('kill', isKill);
      hitmarkerEl.style.opacity = '1';
      hitmarkerEl.style.transform = 'translate(-50%, -50%) scale(1.15)';
      hitmarkerTimer = isKill ? 0.24 : 0.12;
    },

    tickHitmarker(dt) {
      if (hitmarkerTimer > 0) {
        hitmarkerTimer -= dt;
        if (hitmarkerTimer <= 0) {
          hitmarkerEl.style.opacity = '0';
          hitmarkerEl.style.transform = 'translate(-50%, -50%) scale(0.9)';
        }
      }
    },

    triggerDamageFlash() {
      damageVig.style.opacity = '1';
      PVO.state.shake = 0.4;
      setTimeout(() => { damageVig.style.opacity = '0'; }, 350);
    },

    showInjured() {
      PVO.ui.showBanner(PVO.t('injured'));
    },

    updateHUD(state, drones, distToTurret) {
      document.getElementById('stat-wave').textContent = state.wave;
      document.getElementById('stat-kills').textContent = state.kills;
      document.getElementById('stat-active').textContent = drones.filter(d => d.alive && !d.dying).length;
      document.getElementById('stat-missed').textContent = state.missed;
      PVO.ui.updateHealth(state.health);

      const heatPct = Math.round(state.heat);
      document.getElementById('heat-pct').textContent = heatPct + '%';
      document.getElementById('heat-fill').style.width = heatPct + '%';
      document.getElementById('ammo-count').textContent = PVO.t('ammoCount', {
        current: state.ammo,
        total: state.ammo + state.reserveAmmo
      });
      const ammoType = PVO.AMMUNITION_BY_ID[state.ammoType];
      const zrkSelected = PVO.isZRKSelected();
      const zrkActive = zrkSelected && state.missionStarted && state.onTurret;
      const zrkLauncher = PVO.activeZRKLauncher;
      const rocketSystem = PVO.getRocketSystem(PVO.activeVehicleId);
      const hasSpentZRKTube = zrkSelected && zrkLauncher &&
        zrkLauncher.tubes.some(tube => !tube.loaded);
      const zrkAmmoRemaining = PVO.zrkMission
        ? PVO.zrkMission.freeRocketsRemaining +
          Math.max(0, PVO.profile[rocketSystem.stockKey] || 0)
        : 0;
      const weaponPanel = document.getElementById('weapon-panel');
      const zrkReticle = document.getElementById('zrk-reticle');
      const zrkAmmoCount = document.getElementById('zrk-ammo-count');
      weaponPanel.hidden = zrkSelected;
      zrkReticle.hidden = !zrkActive;
      zrkReticle.classList.toggle('strela-reticle', PVO.activeVehicleId === 'strela10');
      zrkAmmoCount.hidden = !zrkActive;
      document.getElementById('controls-hint').classList.toggle('zrk-active', zrkSelected);
      document.querySelectorAll('.controls-zrk').forEach(element => { element.hidden = !zrkSelected; });
      if (touchFire) {
        touchFire.hidden = !state.onTurret;
        const fireLabel = PVO.t(zrkSelected ? 'zrkLaunch' : 'touchFire');
        const fireText = touchFire.querySelector('span');
        if (fireText && fireText.textContent !== fireLabel) fireText.textContent = fireLabel;
        if (touchFire.getAttribute('aria-label') !== fireLabel) {
          touchFire.setAttribute('aria-label', fireLabel);
        }
        touchFire.disabled = zrkSelected && (!zrkActive || !PVO.zrkMission ||
          PVO.zrkMission.ammoOut || PVO.zrkMission.outOfRange ||
          PVO.zrkMission.reloadRequired || PVO.zrkMission.reloadRemaining > 0 ||
          !PVO.zrkMission.lockedTarget);
      }
      if (touchReload) {
        touchReload.hidden = !state.onTurret ||
          (zrkSelected && (!hasSpentZRKTube || zrkAmmoRemaining <= 0));
      }
      if (zrkActive && PVO.zrkMission) {
        const zrk = PVO.zrkMission;
        if (state.playing && zrk.lockCandidate && zrk.lockProgress > 0 && !zrk.outOfRange &&
            !zrk.reloadRequired && zrk.reloadRemaining <= 0 && !zrk.ammoOut) {
          PVO.sound.playZRKLock();
        } else {
          PVO.sound.stopZRKLock();
        }
        const progress = Math.round(zrk.lockProgress * 100);
        const lockRatio = Math.max(0, Math.min(1, zrk.lockProgress));
        const lockColor = [239, 75, 75].map((red, index) =>
          Math.round(red + ([113, 218, 112][index] - red) * lockRatio));
        zrkReticle.style.color = `rgb(${lockColor.join(',')})`;
        zrkReticle.style.setProperty('--zrk-lock-angle', `${lockRatio * 360}deg`);
        zrkReticle.classList.toggle('has-target', !!zrk.lockCandidate);
        zrkReticle.classList.toggle('is-locked', !!zrk.lockedTarget);
        const lockLabel = zrk.ammoOut
          ? PVO.t('zrkAmmoOut')
          : zrk.reloadRemaining > 0
          ? PVO.t('zrkReloadCountdown', { seconds: Math.ceil(zrk.reloadRemaining) })
          : zrk.reloadRequired
            ? PVO.t(PVO.isTouchDevice ? 'zrkTouchReloadPrompt' : 'zrkReloadPrompt')
            : zrk.outOfRange
              ? PVO.t('zrkOutOfRange')
            : zrk.lockCandidate
              ? PVO.t('zrkLockPercent', { progress })
              : PVO.t('zrkAimAtTarget');
        const lockLabelElement = document.getElementById('zrk-lock-label');
        if (lockLabelElement.textContent !== lockLabel) lockLabelElement.textContent = lockLabel;
        const target = zrk.lockedTarget || zrk.lockCandidate || zrk.rangeTarget;
        const distanceLabel = document.getElementById('zrk-target-distance');
        if (target) {
          PVO.camera.getWorldPosition(zrkCameraPosition);
          const distance = Math.round(zrkCameraPosition.distanceTo(target.pos));
          const distanceText = PVO.t('zrkTargetDistance', { distance });
          if (distanceLabel.textContent !== distanceText) distanceLabel.textContent = distanceText;
        } else {
          if (distanceLabel.textContent) distanceLabel.textContent = '';
        }
        const ammoCountLabel = `${zrkAmmoRemaining.toLocaleString()}/${zrk.totalRockets.toLocaleString()}`;
        const ammoValue = document.getElementById('zrk-ammo-value');
        if (ammoValue.textContent !== ammoCountLabel) {
          ammoValue.textContent = ammoCountLabel;
        }
      }
      else PVO.sound.stopZRKLock();
      document.getElementById('ammo-type-icon').style.color = ammoType.iconColor;
      document.getElementById('ammo-type-label').textContent = ammoType.caliber +
        (ammoType.tracer ? ` · ${PVO.t('ammoTracer')}` : '');

      const hint = document.getElementById('reload-hint');
      if (state.reloading) hint.textContent = PVO.t('reloadHint');
      else if (state.overheated) hint.textContent = PVO.t('overheatedHint');
      else if (state.drivingPickup) {
        hint.textContent = PVO.t('drivingHint', {
          speed: Math.round(Math.abs(state.vehicleSpeed) * 3.6)
        });
      }
      else if (!state.onTurret) hint.textContent = PVO.t('walkingHint');
      else if (state.ammo <= 0 && state.reserveAmmo <= 0) hint.textContent = PVO.t('ammoOutOfStock');
      else if (state.ammo < 35 && state.reserveAmmo > 0) hint.textContent = PVO.t('lowAmmoHint');
      else hint.textContent = '';

      if (!state.onTurret && !state.drivingPickup && distToTurret <= 5.2) {
        interactPrompt.style.display = 'block';
        interactPrompt.textContent = PVO.t(
          PVO.canDrivePickup && PVO.canDrivePickup() ? 'vehicleEnterHint' : 'interactHint'
        );
      } else {
        interactPrompt.style.display = 'none';
      }
      if (touchInteract) {
        touchInteract.hidden = state.drivingPickup ||
          (!state.onTurret && distToTurret > 5.2);
      }
      if (touchDrive) {
        const canDrivePickup = PVO.canDrivePickup && PVO.canDrivePickup();
        touchDrive.hidden = !canDrivePickup ||
          (!state.drivingPickup && !state.onTurret && distToTurret > 5.2);
        const driveLabel = PVO.t(state.drivingPickup ? 'touchDriveExit' : 'touchDriveEnter');
        if (touchDrive.getAttribute('aria-label') !== driveLabel) {
          touchDrive.setAttribute('aria-label', driveLabel);
        }
        const driveText = touchDrive.querySelector('span');
        if (driveText) {
          driveText.textContent = PVO.t(state.drivingPickup
            ? 'touchDriveExitShort'
            : 'touchDriveEnterShort');
        }
        const driveIcon = touchDrive.querySelector('i');
        if (driveIcon) {
          driveIcon.className = `fa-solid ${state.drivingPickup ? 'fa-right-from-bracket' : 'fa-car-side'}`;
        }
        touchDrive.classList.toggle('is-exit', state.drivingPickup);
      }
      if (touchJoystick) {
        touchJoystick.hidden = state.onTurret || state.drivingPickup;
      }
      if (touchVehicleControls) {
        touchVehicleControls.hidden = !state.drivingPickup;
      }
      if (touchFire) {
        touchFire.hidden = state.drivingPickup;
      }
      if (touchReload) {
        touchReload.hidden = state.drivingPickup;
      }
      if (touchZoom) {
        touchZoom.hidden = !state.onTurret || state.drivingPickup;
        touchZoom.setAttribute('aria-pressed', state.zoomed ? 'true' : 'false');
      }

      drawCompassAndRadar(state, drones);
    }
  };

  function drawCompassAndRadar(state, drones) {
    const headingDeg = ((-THREE.MathUtils.radToDeg(state.yaw)) % 360 + 360) % 360;
    const origin = (state.onTurret || state.drivingPickup) && PVO.pickupGroup
      ? PVO.pickupGroup.position
      : state.walkPos;
    const originX = origin.x;
    const originZ = origin.z;

    const cw = compassCanvas.width, ch = compassCanvas.height;
    cctx.clearRect(0, 0, cw, ch);
    const pxPerDeg = 3.2;

    cctx.strokeStyle = 'rgba(149, 213, 178, 0.45)';
    cctx.fillStyle = '#d8f3dc';
    cctx.font = 'bold 12px monospace';
    cctx.textAlign = 'center';

    const cardinals = {
      0: PVO.t('north'), 45: PVO.t('northEast'), 90: PVO.t('east'), 135: PVO.t('southEast'),
      180: PVO.t('south'), 225: PVO.t('southWest'), 270: PVO.t('west'), 315: PVO.t('northWest')
    };
    const startDeg = Math.floor((headingDeg - 80) / 5) * 5;
    for (let d = startDeg; d <= headingDeg + 80; d += 5) {
      const norm = ((d % 360) + 360) % 360;
      const x = cw / 2 + (d - headingDeg) * pxPerDeg;
      const isMajor = (norm % 45 === 0);
      const isMed = (norm % 15 === 0);

      cctx.beginPath();
      cctx.moveTo(x, ch);
      cctx.lineTo(x, ch - (isMajor ? 16 : isMed ? 11 : 6));
      cctx.stroke();

      if (cardinals[norm]) {
        cctx.fillStyle = norm === 0 ? '#ffd166' : '#95d5b2';
        cctx.fillText(cardinals[norm], x, 20);
      } else if (norm % 30 === 0) {
        cctx.fillStyle = 'rgba(216,243,220,0.6)';
        cctx.fillText(String(norm), x, 20);
      }
    }

    for (const dr of drones) {
      if (!dr.alive) continue;
      const dx = dr.pos.x - originX;
      const dz = dr.pos.z - originZ;
      const ang = Math.atan2(dx, -dz);
      const deg = (THREE.MathUtils.radToDeg(ang) + 360) % 360;
      let diff = deg - headingDeg;
      if (diff > 180) diff -= 360;
      if (diff < -180) diff += 360;
      if (Math.abs(diff) < 70) {
        const mx = cw / 2 + diff * pxPerDeg;
        cctx.fillStyle = dr.dying ? '#ff9f1c' : (dr.mode === 'attack' ? '#ff3b30' : '#ff6b6b');
        cctx.beginPath();
        cctx.moveTo(mx, 34);
        cctx.lineTo(mx - 5, 25);
        cctx.lineTo(mx + 5, 25);
        cctx.closePath();
        cctx.fill();
      }
    }

    const rw = radarCanvas.width, rh = radarCanvas.height;
    const cx = rw / 2, cy = rh / 2, rad = rw / 2 - 4;
    rctx.clearRect(0, 0, rw, rh);

    rctx.strokeStyle = 'rgba(116, 198, 157, 0.25)';
    rctx.lineWidth = 1;
    [0.33, 0.66, 1.0].forEach(f => {
      rctx.beginPath(); rctx.arc(cx, cy, rad * f, 0, Math.PI * 2); rctx.stroke();
    });
    rctx.beginPath(); rctx.moveTo(cx, 4); rctx.lineTo(cx, rh - 4); rctx.stroke();
    rctx.beginPath(); rctx.moveTo(4, cy); rctx.lineTo(rw - 4, cy); rctx.stroke();

    rctx.fillStyle = 'rgba(116, 198, 157, 0.16)';
    rctx.beginPath();
    rctx.moveTo(cx, cy);
    rctx.arc(cx, cy, rad, -Math.PI / 2 - 0.45, -Math.PI / 2 + 0.45);
    rctx.closePath();
    rctx.fill();

    const cosY = Math.cos(state.yaw), sinY = Math.sin(state.yaw);
    for (const dr of drones) {
      if (!dr.alive) continue;
      const dx = dr.pos.x - originX;
      const dz = dr.pos.z - originZ;
      const rx = dx * cosY - dz * sinY;
      const rz = dx * sinY + dz * cosY;
      const scale = rad / 620;
      let px = cx + rx * scale;
      let py = cy + rz * scale;
      const dLen = Math.hypot(px - cx, py - cy);
      if (dLen > rad - 3) {
        px = cx + ((px - cx) / dLen) * (rad - 3);
        py = cy + ((py - cy) / dLen) * (rad - 3);
      }
      rctx.fillStyle = dr.dying ? '#ff9f1c' : (dr.mode === 'attack' ? '#ff3b30' : '#ffd166');
      rctx.beginPath(); rctx.arc(px, py, 3.2, 0, Math.PI * 2); rctx.fill();
    }

    if (!state.onTurret && !state.drivingPickup && PVO.pickupGroup) {
      const pickup = PVO.pickupGroup.position;
      const dx = pickup.x - originX;
      const dz = pickup.z - originZ;
      const rx = dx * cosY - dz * sinY;
      const rz = dx * sinY + dz * cosY;
      const scale = rad / 620;
      let px = cx + rx * scale;
      let py = cy + rz * scale;
      const dLen = Math.hypot(px - cx, py - cy);
      if (dLen > rad - 7) {
        px = cx + ((px - cx) / dLen) * (rad - 7);
        py = cy + ((py - cy) / dLen) * (rad - 7);
      }

      const pickupYaw = PVO.pickupGroup.rotation.y;
      const forwardX = -Math.sin(pickupYaw);
      const forwardZ = -Math.cos(pickupYaw);
      const iconForwardX = forwardX * cosY - forwardZ * sinY;
      const iconForwardZ = forwardX * sinY + forwardZ * cosY;
      const iconAngle = Math.atan2(iconForwardX, -iconForwardZ);

      rctx.save();
      rctx.translate(px, py);
      rctx.rotate(iconAngle);
      rctx.fillStyle = '#39d6c6';
      rctx.strokeStyle = '#eafff8';
      rctx.lineWidth = 1.4;
      rctx.beginPath();
      rctx.moveTo(-3.5, -7);
      rctx.lineTo(3.5, -7);
      rctx.lineTo(5, -3);
      rctx.lineTo(5, 7);
      rctx.lineTo(-5, 7);
      rctx.lineTo(-5, -3);
      rctx.closePath();
      rctx.fill();
      rctx.stroke();
      rctx.fillStyle = '#16443d';
      rctx.fillRect(-3, -5, 6, 2.5);
      rctx.fillStyle = '#d7fff1';
      rctx.fillRect(-3.5, 1, 7, 3.5);
      rctx.restore();
    }
  }
})(window.PVO);
