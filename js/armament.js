window.PVO = window.PVO || {};

(function (PVO) {
  'use strict';

  const weapons = [
    { id: 'machinegun', nameKey: 'weaponMachinegunName', descriptionKey: 'weaponMachinegunDescription', price: 0 },
    { id: 'machinegun2', nameKey: 'weaponMachinegun2Name', descriptionKey: 'weaponMachinegun2Description', price: PVO.ZU23_WEAPON_PRICE },
    { id: 'browning', nameKey: 'weaponBrowningName', descriptionKey: 'weaponBrowningDescription', price: PVO.BROWNING_M2_PRICE },
    { id: 'zrk2m', nameKey: 'weaponZrkName', descriptionKey: 'weaponZrkDescription', price: PVO.ZRK_WEAPON_PRICE }
  ];

  PVO.profile.ownedWeapons = Array.isArray(PVO.profile.ownedWeapons)
    ? PVO.profile.ownedWeapons.filter(id => weapons.some(weapon => weapon.id === id))
    : [];
  if (!PVO.profile.ownedWeapons.includes('machinegun')) PVO.profile.ownedWeapons.unshift('machinegun');
  if (!weapons.some(weapon => weapon.id === PVO.profile.selectedWeapon) ||
      !PVO.profile.ownedWeapons.includes(PVO.profile.selectedWeapon)) {
    PVO.profile.selectedWeapon = 'machinegun';
  }

  PVO.getSelectedWeaponId = function () {
    return PVO.profile.ownedWeapons.includes(PVO.profile.selectedWeapon)
      ? PVO.profile.selectedWeapon
      : 'machinegun';
  };
  PVO.isZRKSelected = function () {
    return PVO.getSelectedWeaponId() === 'zrk2m' ||
      (PVO.profile.selectedVehicle === 'strela10' &&
        PVO.profile.ownedVehicles.includes('strela10'));
  };

  PVO.armament = {
    selectedIndex: 0,
    elements: {},

    open() {
      const selectedWeaponId = PVO.getSelectedWeaponId();
      this.selectedIndex = Math.max(0, weapons.findIndex(weapon => weapon.id === selectedWeaponId));
      this.render();
    },

    init() {
      this.elements = {
        name: document.getElementById('armament-name'),
        description: document.getElementById('armament-description'),
        price: document.getElementById('armament-price'),
        action: document.getElementById('btn-armament-action'),
        counter: document.getElementById('armament-counter'),
        previous: document.getElementById('btn-armament-prev'),
        next: document.getElementById('btn-armament-next')
      };
      this.elements.previous.addEventListener('click', () => this.move(-1));
      this.elements.next.addEventListener('click', () => this.move(1));
      this.elements.action.addEventListener('click', () => this.selectCurrent());
    },

    move(offset) {
      if (PVO.profile.selectedVehicle === 'strela10') return;
      this.selectedIndex = (this.selectedIndex + offset + weapons.length) % weapons.length;
      this.render();
    },

    selectCurrent() {
      if (PVO.profile.selectedVehicle === 'strela10' ||
          (PVO.state && PVO.state.missionStarted)) return;
      const weapon = weapons[this.selectedIndex];
      const owned = PVO.profile.ownedWeapons.includes(weapon.id);
      if (!owned && PVO.profile.dollars < weapon.price) return;
      if (!owned) {
        PVO.profile.dollars -= weapon.price;
        PVO.profile.ownedWeapons.push(weapon.id);
      }
      PVO.profile.selectedWeapon = weapon.id;
      PVO.saveProfile('urgent');
      PVO.updateMoneyUI();
      if (PVO.resetMissionForWeaponChange) PVO.resetMissionForWeaponChange();
      if (PVO.applySelectedVehicle) PVO.applySelectedVehicle(true);
      this.render();
    },

    render() {
      const elements = this.elements;
      if (!elements.name) return;
      const integratedVehicle = PVO.profile.selectedVehicle === 'strela10';
      elements.previous.hidden = integratedVehicle;
      elements.next.hidden = integratedVehicle;
      elements.counter.hidden = integratedVehicle;
      if (integratedVehicle) {
        elements.name.textContent = PVO.t('weaponStrelaBuiltInName');
        elements.description.textContent = PVO.t('weaponStrelaBuiltInDescription');
        elements.price.textContent = PVO.t('weaponStrelaBuiltInPrice');
        elements.counter.textContent = '';
        const icon = document.createElement('i');
        icon.className = 'fa-solid fa-crosshairs';
        icon.setAttribute('aria-hidden', 'true');
        const label = document.createElement('span');
        label.textContent = PVO.t('armamentSelected');
        elements.action.replaceChildren(icon, label);
        elements.action.disabled = true;
        if (PVO.setMenuShowcaseVehicle) {
          PVO.setMenuShowcaseVehicle(PVO.profile.selectedVehicle, PVO.getSelectedWeaponId());
        }
        return;
      }

      const weapon = weapons[this.selectedIndex] || weapons[0];
      const owned = PVO.profile.ownedWeapons.includes(weapon.id);
      const selected = PVO.getSelectedWeaponId() === weapon.id;
      const missionActive = !!(PVO.state && PVO.state.missionStarted);

      elements.name.textContent = PVO.t(weapon.nameKey);
      elements.description.textContent = PVO.t(weapon.descriptionKey);
      elements.counter.textContent = `${this.selectedIndex + 1} / ${weapons.length}`;
      if (weapon.price > 0) PVO.setMoneyText(elements.price, '$' + weapon.price);
      else elements.price.textContent = PVO.t('armamentFree');

      let actionKey = 'armamentBuy';
      let actionIcon = 'fa-cart-shopping';
      let disabled = false;
      if (selected) {
        actionKey = 'armamentSelected';
        actionIcon = 'fa-crosshairs';
        disabled = true;
      } else if (missionActive) {
        actionKey = 'armamentUnavailable';
        actionIcon = 'fa-lock';
        disabled = true;
      } else if (owned) {
        actionKey = 'armamentSelect';
        actionIcon = 'fa-crosshairs';
      } else if (PVO.profile.dollars < weapon.price) {
        actionKey = 'armamentNeedFunds';
        actionIcon = 'fa-lock';
        disabled = true;
      }
      const icon = document.createElement('i');
      icon.className = `fa-solid ${actionIcon}`;
      icon.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      label.textContent = PVO.t(actionKey);
      elements.action.replaceChildren(icon, label);
      elements.action.disabled = disabled;

      if (PVO.setMenuShowcaseVehicle) {
        PVO.setMenuShowcaseVehicle(PVO.profile.selectedVehicle || 'standard', weapon.id);
      }
    }
  };
})(window.PVO);
