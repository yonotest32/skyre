window.PVO = window.PVO || {};

(function (PVO) {
  'use strict';

  const authScreen = document.getElementById('auth-screen');
  const authContent = document.getElementById('auth-content');
  const authForm = document.getElementById('auth-form');
  const authEmail = document.getElementById('auth-email');
  const authPassword = document.getElementById('auth-password');
  const authSubmit = document.getElementById('auth-submit');
  const authSubmitLabel = document.getElementById('auth-submit-label');
  const authGoogle = document.getElementById('auth-google');
  const authAnonymous = document.getElementById('auth-anonymous');
  const authModeToggle = document.getElementById('auth-mode-toggle');
  const authModeLabel = document.getElementById('auth-mode-label');
  const authError = document.getElementById('auth-error');
  const profileName = document.getElementById('profile-name');
  const profileAccountName = document.getElementById('profile-account-name');
  const profileAccountEmail = document.getElementById('profile-account-email');
  const profileUserId = document.getElementById('profile-user-id');
  const profileCopyUid = document.getElementById('profile-copy-uid');
  const profileFeedback = document.getElementById('profile-account-feedback');
  const profileSaveName = document.getElementById('profile-save-name');
  const profileSignOut = document.getElementById('profile-sign-out');
  const garageVipStatus = document.getElementById('garage-vip-status');
  const garageVipError = document.getElementById('garage-vip-error');
  const paymentOverlay = document.getElementById('payment-overlay');
  const paymentCancel = document.getElementById('payment-cancel');
  const paymentWarning = document.getElementById('payment-warning');
  const paymentWarningOk = document.getElementById('payment-warning-ok');
  const vipPurchaseNotice = document.getElementById('vip-purchase-notice');

  let auth = null;
  let database = null;
  let authReady = false;
  let creatingAccount = false;
  let profileUnsubscribe = null;
  let profileDoc = null;
  let profilePendingKey = null;
  let backgroundProfileSaveTimer = null;
  let urgentProfileSaveTimer = null;
  let profileDirty = false;
  let profileSyncInProgress = false;
  let profileWriteInFlight = false;
  let flushAfterWrite = false;
  let urgentSavePending = false;
  let profileSaveRevision = 0;
  let profileWritePromise = null;
  let profileUid = null;
  let profileSyncRevision = 0;
  let vipUnsubscribe = null;
  let vipPollTimer = null;
  let vipStatusRef = null;
  let vipStatusHandler = null;
  let vipInitialStatusResolve = null;
  let vipStatusReady = false;
  let isVip = false;
  let awaitingVipPayment = false;
  let payWindow = null;
  let vipNoticeTimer = null;
  let vipWarningTimer = null;
  let vipWarningCountdown = null;
  const PROFILE_PENDING_KEY_PREFIX = 'pvo_profile_pending_v1:';
  const PROFILE_SYNCED_KEY_PREFIX = 'pvo_profile_synced_v1:';
  const BACKGROUND_SAVE_INTERVAL_MS = 30000;
  const URGENT_SAVE_DELAY_MS = 1000;
  const localSaveProfile = PVO.saveProfileLocally || PVO.saveProfile;

  PVO.saveProfile = function (priority) {
    localSaveProfile();
    queueServerProfileSave(priority);
  };
  PVO.flushProfileSave = function () {
    return flushServerProfileSave(true);
  };

  function isNativeApp() {
    return !!(
      window.Capacitor &&
      typeof window.Capacitor.isNativePlatform === 'function' &&
      window.Capacitor.isNativePlatform()
    );
  }

  function getNativeFirebaseAuthentication() {
    return window.Capacitor &&
      window.Capacitor.Plugins &&
      window.Capacitor.Plugins.FirebaseAuthentication;
  }

  function applyServerProfile(serverProfile) {
    if (!serverProfile || typeof serverProfile !== 'object') return;
    const serverKeys = [
      'dollars', 'totalKills', 'owned', 'questState', 'selectedVehicle',
      'ownedVehicles', 'selectedWeapon', 'ownedWeapons', 'ammoStock',
      'zrkRocketStock', 'strela10RocketStock', 'selectedAmmoType'
    ];
    serverKeys.forEach(key => {
      if (Object.prototype.hasOwnProperty.call(serverProfile, key) &&
          serverProfile[key] !== undefined) {
        PVO.profile[key] = serverProfile[key];
      }
    });
    ['zrkRocketStock', 'strela10RocketStock'].forEach(key => {
      PVO.profile[key] = Number.isSafeInteger(PVO.profile[key]) && PVO.profile[key] > 0
        ? PVO.profile[key]
        : 0;
    });
    localSaveProfile();
    if (PVO.updateMoneyUI) PVO.updateMoneyUI();
  }

  PVO.applyServerProfile = applyServerProfile;

  function translate(key) {
    return typeof PVO.t === 'function' ? PVO.t(key) : key;
  }

  function showAuthError(message) {
    authError.textContent = message;
    authError.hidden = false;
  }

  function showAuthErrorKey(key) {
    showAuthError(translate(key));
  }

  function clearAuthError() {
    authError.textContent = '';
    authError.hidden = true;
  }

  function showVipNotice(message) {
    vipPurchaseNotice.textContent = message;
    vipPurchaseNotice.hidden = false;
    window.clearTimeout(vipNoticeTimer);
    vipNoticeTimer = window.setTimeout(() => {
      vipPurchaseNotice.hidden = true;
    }, 5000);
  }

  function closePaymentWindow() {
    const windowToClose = payWindow;
    payWindow = null;
    if (!windowToClose) return;
    try {
      windowToClose.close();
    } catch (error) {
      console.warn('Could not close the Monobank payment window:', error);
    }
  }

  function closePaymentOverlay() {
    awaitingVipPayment = false;
    window.clearTimeout(vipPollTimer);
    vipPollTimer = null;
    paymentOverlay.hidden = true;
  }

  function closePaymentWarning() {
    if (vipWarningCountdown) window.clearInterval(vipWarningCountdown);
    vipWarningCountdown = null;
    paymentWarning.hidden = true;
  }

  function openPaymentWarning(payUrl) {
    closePaymentWarning();
    paymentWarning.dataset.payUrl = payUrl;
    paymentWarning.hidden = false;
    paymentWarningOk.disabled = true;
    let seconds = 3;
    paymentWarningOk.textContent = `${translate('vipWarningOk')} (${seconds})`;
    vipWarningCountdown = window.setInterval(() => {
      seconds -= 1;
      if (seconds > 0) {
        paymentWarningOk.textContent = `${translate('vipWarningOk')} (${seconds})`;
        return;
      }
      window.clearInterval(vipWarningCountdown);
      vipWarningCountdown = null;
      paymentWarningOk.disabled = false;
      paymentWarningOk.textContent = translate('vipWarningOk');
    }, 1000);
  }

  function startVipPayment() {
    const payUrl = paymentWarning.dataset.payUrl;
    closePaymentWarning();
    if (!payUrl) return;
    payWindow = window.open(payUrl, '_blank');
    if (!payWindow) {
      showVipNotice(translate('vipPopupBlocked'));
      return;
    }
    PVO.sound.init();
    awaitingVipPayment = true;
    paymentOverlay.hidden = false;
    scheduleVipStatusPoll();
  }

  function updateVipUI() {
    PVO.isVip = isVip;
    PVO.vipStatusReady = vipStatusReady;
    if (PVO.shop && PVO.shop.renderGarage) PVO.shop.renderGarage();
  }

  function stopVipListener() {
    window.clearTimeout(vipPollTimer);
    vipPollTimer = null;
    vipStatusRef = null;
    vipStatusHandler = null;
    if (vipInitialStatusResolve) {
      const resolveInitialStatus = vipInitialStatusResolve;
      vipInitialStatusResolve = null;
      resolveInitialStatus(false);
    }
    if (vipUnsubscribe) {
      vipUnsubscribe();
      vipUnsubscribe = null;
    }
  }

  function scheduleVipStatusPoll() {
    if (!awaitingVipPayment || !vipStatusRef || !vipStatusHandler) return;
    window.clearTimeout(vipPollTimer);
    vipPollTimer = window.setTimeout(() => {
      vipPollTimer = null;
      const statusRef = vipStatusRef;
      const statusHandler = vipStatusHandler;
      if (!awaitingVipPayment || !statusRef || !statusHandler) return;
      statusRef.once('value').then(snapshot => {
        statusHandler(snapshot);
        if (awaitingVipPayment) scheduleVipStatusPoll();
      }, error => {
        console.error('Could not refresh the Sky Keeper VIP status:', error);
        if (awaitingVipPayment) scheduleVipStatusPoll();
      });
    }, 5000);
  }

  function listenForVip(user) {
    stopVipListener();
    let resolveInitialStatus;
    const initialStatus = new Promise(resolve => {
      resolveInitialStatus = resolve;
    });
    vipInitialStatusResolve = resolveInitialStatus;
    const settleInitialStatus = value => {
      if (!vipInitialStatusResolve) return;
      const resolve = vipInitialStatusResolve;
      vipInitialStatusResolve = null;
      resolve(value);
    };
    vipStatusReady = false;
    isVip = false;
    garageVipStatus.hidden = true;
    garageVipError.hidden = true;
    updateVipUI();

    if (!user) {
      settleInitialStatus(false);
      return initialStatus;
    }
    if (!database) {
      garageVipError.textContent = translate('vipStatusError');
      garageVipError.hidden = false;
      settleInitialStatus(false);
      return initialStatus;
    }

    const vipUid = String(user.uid).toLowerCase();
    const vipRef = database.ref(`users/${vipUid}/isVip`);
    const onValue = snapshot => {
      if (!auth || !auth.currentUser || auth.currentUser.uid !== user.uid) return;
      const hadVipSnapshot = vipStatusReady;
      vipStatusReady = true;
      isVip = snapshot.val() === true;
      settleInitialStatus(isVip);
      garageVipError.hidden = true;
      if (isVip && !Array.isArray(PVO.profile.ownedVehicles)) {
        PVO.profile.ownedVehicles = ['standard'];
      }
      if (isVip && !PVO.profile.ownedVehicles.includes('strela10')) {
        PVO.profile.ownedVehicles.push('strela10');
        PVO.saveProfile('urgent');
      }
      updateVipUI();
      if (!isVip) return;

      const paymentWasPending = awaitingVipPayment;
      stopVipListener();
      closePaymentWindow();
      closePaymentOverlay();
      if (hadVipSnapshot || paymentWasPending) {
        showVipNotice(translate('vipActivated'));
        PVO.sound.playVipPurchase();
      }
    };
    vipStatusRef = vipRef;
    vipStatusHandler = onValue;
    const onError = error => {
      console.error('Could not listen for the Sky Keeper VIP status:', error);
      settleInitialStatus(false);
      const paymentWasPending = awaitingVipPayment;
      vipStatusReady = true;
      isVip = false;
      garageVipError.textContent = translate('vipStatusError');
      garageVipError.hidden = false;
      updateVipUI();
      if (paymentWasPending) {
        console.warn('Waiting for VIP status; Realtime Database read access is denied.');
      }
    };

    vipRef.on('value', onValue, onError);
    vipUnsubscribe = () => vipRef.off('value', onValue);
    return initialStatus;
  }

  function purchaseVip() {
    const user = auth && auth.currentUser;
    if (!user) {
      revealAuthScreen();
      showAuthError(translate('vipLoginRequired'));
      return;
    }
    if (isVip) {
      updateVipUI();
      return;
    }
    if (!database || !vipStatusReady) {
      garageVipError.textContent = translate('vipStatusError');
      garageVipError.hidden = false;
      return;
    }

    const vipUid = String(user.uid).toLowerCase();
    const payUrl = `https://send.monobank.ua/jar/2jUS4X2M9k?a=${PVO.VIP_PRICE_UAH}&t=${encodeURIComponent(vipUid)}`;
    openPaymentWarning(payUrl);
  }
  PVO.purchaseVip = purchaseVip;

  paymentWarningOk.addEventListener('click', () => {
    if (paymentWarningOk.disabled) return;
    startVipPayment();
  });

  paymentCancel.addEventListener('click', () => {
    closePaymentWindow();
    closePaymentOverlay();
  });

  function setAuthControlsDisabled(disabled) {
    authContent.querySelectorAll('input, button').forEach(control => {
      control.disabled = disabled;
    });
  }

  function revealAuthScreen() {
    document.body.classList.remove('auth-pending');
    authScreen.classList.remove('is-hidden');
    if (PVO.ui) PVO.ui.hideLoading();
  }

  function hideAuthScreen() {
    authScreen.classList.add('is-hidden');
    document.body.classList.remove('auth-pending');
    if (PVO.ui) PVO.ui.hideLoading();
  }

  function updateAuthMode() {
    authSubmitLabel.textContent = translate(creatingAccount ? 'authCreateAccount' : 'authSignIn');
    authModeLabel.textContent = translate(creatingAccount ? 'authHaveAccount' : 'authNeedAccount');
    authPassword.autocomplete = creatingAccount ? 'new-password' : 'current-password';
  }

  function authErrorKey(error) {
    const code = error && error.code;
    const errors = {
      'auth/invalid-email': 'authErrorInvalidEmail',
      'auth/weak-password': 'authErrorWeakPassword',
      'auth/email-already-in-use': 'authErrorEmailInUse',
      'auth/credential-already-in-use': 'authErrorEmailInUse',
      'auth/wrong-password': 'authErrorCredential',
      'auth/user-not-found': 'authErrorCredential',
      'auth/invalid-credential': 'authErrorCredential',
      'auth/unauthorized-domain': 'authErrorDomain',
      'auth/operation-not-allowed': 'authErrorProvider',
      'auth/network-request-failed': 'authErrorNetwork',
      'auth/popup-blocked': 'authErrorPopup',
      'auth/popup-closed-by-user': 'authErrorPopupClosed',
      'auth/cancelled-popup-request': 'authErrorPopupClosed',
      'auth/too-many-requests': 'authErrorRate',
      'auth/timeout': 'authErrorNetwork'
    };
    return errors[code] || 'authErrorGeneric';
  }

  function showProfileFeedback(message, isError) {
    profileFeedback.textContent = message;
    profileFeedback.hidden = !message;
    profileFeedback.classList.toggle('error', !!isError);
  }

  function renderProfile() {
    const user = auth && auth.currentUser;
    if (!user) {
      profileAccountName.textContent = '';
      profileAccountEmail.textContent = '';
      profileUserId.textContent = '';
      profileName.value = '';
      return;
    }

    profileAccountName.textContent = user.displayName ||
      (user.isAnonymous ? translate('authAccountAnonymous') : user.email || '');
    profileAccountEmail.textContent = user.isAnonymous ? '' : user.email || '';
    profileUserId.textContent = user.uid || '';
    profileUserId.title = user.uid || '';
    if (document.activeElement !== profileName) {
      profileName.value = user.displayName || '';
    }
  }

  function mergeQuestPeriod(serverPeriod, localPeriod, preferLocal) {
    if (!serverPeriod) return localPeriod;
    if (!localPeriod) return serverPeriod;
    if (Number.isFinite(serverPeriod.expiresAt) &&
        Number.isFinite(localPeriod.expiresAt) &&
        serverPeriod.expiresAt !== localPeriod.expiresAt) {
      return serverPeriod.expiresAt > localPeriod.expiresAt ? serverPeriod : localPeriod;
    }

    const basePeriod = preferLocal ? localPeriod : serverPeriod;
    const otherPeriod = preferLocal ? serverPeriod : localPeriod;
    const otherQuests = new Map(
      (Array.isArray(otherPeriod.quests) ? otherPeriod.quests : [])
        .filter(quest => quest && quest.id)
        .map(quest => [quest.id, quest])
    );
    const quests = (Array.isArray(basePeriod.quests) ? basePeriod.quests : []).map(quest => {
      const otherQuest = quest && otherQuests.get(quest.id);
      if (!otherQuest) return quest;
      const startValues = [quest.startValue, otherQuest.startValue].filter(Number.isSafeInteger);
      const rewards = [quest.reward, otherQuest.reward].filter(Number.isSafeInteger);
      return Object.assign({}, otherQuest, quest, {
        startValue: startValues.length ? Math.min(...startValues) : quest.startValue,
        reward: rewards.length ? Math.max(...rewards) : quest.reward,
        claimed: !!(quest.claimed || otherQuest.claimed)
      });
    });
    return Object.assign({}, otherPeriod, basePeriod, { quests });
  }

  function mergeQuestState(serverState, localState, preferLocal) {
    if (!serverState) return localState;
    if (!localState) return serverState;
    const baseState = preferLocal ? localState : serverState;
    const otherState = preferLocal ? serverState : localState;
    const metrics = {};
    const metricKeys = new Set([
      ...Object.keys(serverState.metrics || {}),
      ...Object.keys(localState.metrics || {})
    ]);
    metricKeys.forEach(key => {
      const values = [serverState.metrics && serverState.metrics[key],
        localState.metrics && localState.metrics[key]].filter(Number.isFinite);
      if (values.length) metrics[key] = Math.max(...values);
    });
    return Object.assign({}, otherState, baseState, {
      metrics,
      daily: mergeQuestPeriod(serverState.daily, localState.daily, preferLocal),
      weekly: mergeQuestPeriod(serverState.weekly, localState.weekly, preferLocal),
      deck: Array.isArray(baseState.deck) ? baseState.deck : otherState.deck
    });
  }

  function mergeProfiles(serverProfile, localProfile, preferLocal, baselineProfile) {
    if (!serverProfile || typeof serverProfile !== 'object') return localProfile;
    localProfile = localProfile && typeof localProfile === 'object' ? localProfile : {};
    const merged = JSON.parse(JSON.stringify(serverProfile));
    const serverDollars = Number.isSafeInteger(serverProfile.dollars) ? serverProfile.dollars : 0;
    const localDollars = Number.isSafeInteger(localProfile.dollars) ? localProfile.dollars : 0;
    if (preferLocal && baselineProfile &&
        Number.isSafeInteger(baselineProfile.dollars)) {
      const mergedDollars = serverDollars + localDollars - baselineProfile.dollars;
      merged.dollars = Number.isSafeInteger(mergedDollars)
        ? Math.max(0, mergedDollars)
        : localDollars;
    } else {
      merged.dollars = preferLocal
        ? localDollars
        : Math.max(serverDollars, localDollars);
    }
    merged.totalKills = Math.max(
      Number.isSafeInteger(serverProfile.totalKills) ? serverProfile.totalKills : 0,
      Number.isSafeInteger(localProfile.totalKills) ? localProfile.totalKills : 0
    );
    const serverOwned = serverProfile.owned || {};
    const localOwned = localProfile.owned || {};
    const ownedKeys = new Set([...Object.keys(serverOwned), ...Object.keys(localOwned)]);
    merged.owned = {};
    ownedKeys.forEach(key => {
      merged.owned[key] = !!(serverOwned[key] || localOwned[key]);
    });
    merged.ownedVehicles = Array.from(new Set([
      ...(Array.isArray(localProfile.ownedVehicles) ? localProfile.ownedVehicles : []),
      ...(Array.isArray(serverProfile.ownedVehicles) ? serverProfile.ownedVehicles : [])
    ]));
    merged.ownedWeapons = Array.from(new Set([
      ...(Array.isArray(localProfile.ownedWeapons) ? localProfile.ownedWeapons : []),
      ...(Array.isArray(serverProfile.ownedWeapons) ? serverProfile.ownedWeapons : [])
    ]));
    const serverSelectedWeapon = serverProfile.selectedWeapon;
    const localSelectedWeapon = localProfile.selectedWeapon;
    const selectedWeapons = preferLocal
      ? [localSelectedWeapon, serverSelectedWeapon]
      : [serverSelectedWeapon, localSelectedWeapon];
    if (selectedWeapons.includes('zrk2m') && merged.ownedWeapons.includes('zrk2m')) {
      merged.selectedWeapon = 'zrk2m';
    } else {
      merged.selectedWeapon = selectedWeapons.find(weapon =>
        merged.ownedWeapons.includes(weapon)
      ) || 'machinegun';
    }
    merged.ammoStock = Object.assign({}, localProfile.ammoStock || {}, serverProfile.ammoStock || {});
    Object.keys(merged.ammoStock).forEach(key => {
      merged.ammoStock[key] = Math.max(
        Number.isSafeInteger(localProfile.ammoStock && localProfile.ammoStock[key])
          ? localProfile.ammoStock[key] : 0,
        Number.isSafeInteger(serverProfile.ammoStock && serverProfile.ammoStock[key])
          ? serverProfile.ammoStock[key] : 0
      );
    });
    merged.zrkRocketStock = Math.max(
      0,
      Number.isSafeInteger(serverProfile.zrkRocketStock) ? serverProfile.zrkRocketStock : 0,
      Number.isSafeInteger(localProfile.zrkRocketStock) ? localProfile.zrkRocketStock : 0
    );
    merged.strela10RocketStock = Math.max(
      0,
      Number.isSafeInteger(serverProfile.strela10RocketStock) ? serverProfile.strela10RocketStock : 0,
      Number.isSafeInteger(localProfile.strela10RocketStock) ? localProfile.strela10RocketStock : 0
    );
    merged.questState = mergeQuestState(
      serverProfile.questState,
      localProfile.questState,
      !!preferLocal
    );
    if (preferLocal) {
      merged.settings = Object.assign({}, serverProfile.settings || {}, localProfile.settings || {});
    }
    const selectedVehicle = (preferLocal
      ? [localProfile.selectedVehicle, serverProfile.selectedVehicle]
      : [serverProfile.selectedVehicle, localProfile.selectedVehicle]
    ).find(vehicle => merged.ownedVehicles.includes(vehicle));
    if (selectedVehicle) merged.selectedVehicle = selectedVehicle;
    if (preferLocal && localProfile.selectedAmmoType) {
      merged.selectedAmmoType = localProfile.selectedAmmoType;
    }
    return merged;
  }

  function profilesEqual(left, right) {
    if (left === right) return true;
    if (!left || !right || typeof left !== 'object' || typeof right !== 'object') {
      return false;
    }
    const leftKeys = Object.keys(left);
    const rightKeys = Object.keys(right);
    if (leftKeys.length !== rightKeys.length) return false;
    return leftKeys.every(key =>
      Object.prototype.hasOwnProperty.call(right, key) &&
      profilesEqual(left[key], right[key])
    );
  }

  function persistPendingProfileMarker() {
    if (!profilePendingKey) return;
    try {
      localStorage.setItem(profilePendingKey, String(Date.now()));
    } catch (error) {
      console.error('Could not mark the local Sky Keeper profile as pending:', error);
    }
  }

  function readSyncedProfile(uid) {
    try {
      const rawProfile = localStorage.getItem(PROFILE_SYNCED_KEY_PREFIX + uid);
      return rawProfile ? JSON.parse(rawProfile) : null;
    } catch (error) {
      console.error('Could not read the last synchronized Sky Keeper profile:', error);
      return null;
    }
  }

  function persistSyncedProfile(uid, profile) {
    try {
      localStorage.setItem(PROFILE_SYNCED_KEY_PREFIX + uid, JSON.stringify(profile));
    } catch (error) {
      console.error('Could not cache the synchronized Sky Keeper profile:', error);
    }
  }

  function hasPendingProfileChanges() {
    if (!profilePendingKey) return false;
    try {
      return !!localStorage.getItem(profilePendingKey);
    } catch (error) {
      console.error('Could not check the local Sky Keeper profile sync marker:', error);
      return false;
    }
  }

  function clearPendingProfileMarker(key) {
    if (!key) return;
    try {
      localStorage.removeItem(key);
    } catch (error) {
      console.error('Could not clear the local Sky Keeper profile sync marker:', error);
    }
  }

  function clearProfileSaveTimers() {
    if (backgroundProfileSaveTimer) {
      window.clearTimeout(backgroundProfileSaveTimer);
      backgroundProfileSaveTimer = null;
    }
    if (urgentProfileSaveTimer) {
      window.clearTimeout(urgentProfileSaveTimer);
      urgentProfileSaveTimer = null;
    }
  }

  function scheduleProfileSave(priority) {
    if (!profileDoc || profileSyncInProgress) return;
    if (priority === 'urgent') {
      urgentSavePending = true;
      if (backgroundProfileSaveTimer) {
        window.clearTimeout(backgroundProfileSaveTimer);
        backgroundProfileSaveTimer = null;
      }
      if (!urgentProfileSaveTimer) {
        urgentProfileSaveTimer = window.setTimeout(() => {
          urgentProfileSaveTimer = null;
          flushServerProfileSave();
        }, URGENT_SAVE_DELAY_MS);
      }
      return;
    }
    if (urgentProfileSaveTimer || backgroundProfileSaveTimer) return;
    backgroundProfileSaveTimer = window.setTimeout(() => {
      backgroundProfileSaveTimer = null;
      flushServerProfileSave();
    }, BACKGROUND_SAVE_INTERVAL_MS);
  }

  function queueServerProfileSave(priority) {
    if (!profilePendingKey) return;
    profileDirty = true;
    profileSaveRevision += 1;
    persistPendingProfileMarker();
    scheduleProfileSave(priority);
  }

  function flushServerProfileSave(force) {
    if (!profileDoc || !profileDirty || profileSyncInProgress) return Promise.resolve();
    clearProfileSaveTimers();
    if (profileWriteInFlight) {
      if (force) flushAfterWrite = true;
      return profileWritePromise || Promise.resolve();
    }

    const targetDoc = profileDoc;
    const pendingKey = profilePendingKey;
    const revision = profileSaveRevision;
    const profileSnapshot = JSON.parse(JSON.stringify(PVO.profile));
    profileWriteInFlight = true;
    urgentSavePending = false;
    profileWritePromise = targetDoc.set({
      profile: profileSnapshot,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true }).then(() => {
      if (profileUid && profileDoc === targetDoc) {
        persistSyncedProfile(profileUid, profileSnapshot);
      }
      if (profileDoc === targetDoc && profilePendingKey === pendingKey &&
          profileSaveRevision === revision) {
        profileDirty = false;
        clearPendingProfileMarker(pendingKey);
      }
    }).catch(error => {
      console.error('Could not save Sky Keeper profile to Firestore:', error);
    }).finally(() => {
      profileWriteInFlight = false;
      profileWritePromise = null;
      if (profileDoc && profileDirty && !profileSyncInProgress) {
        if (flushAfterWrite) {
          flushAfterWrite = false;
          return flushServerProfileSave(true);
        }
        scheduleProfileSave(urgentSavePending ? 'urgent' : 'background');
      } else {
        flushAfterWrite = false;
      }
    });
    return profileWritePromise;
  }

  async function syncServerProfile(uid) {
    if (!firebase.firestore) return;
    const requestRevision = ++profileSyncRevision;
    clearProfileSaveTimers();
    profileDoc = null;
    profileDirty = false;
    profileUid = uid;
    profilePendingKey = PROFILE_PENDING_KEY_PREFIX + uid;
    profileSyncInProgress = true;
    const targetDoc = firebase.firestore().collection('profiles').doc(uid);
    try {
      const snapshot = await targetDoc.get();
      if (requestRevision !== profileSyncRevision ||
          !auth || !auth.currentUser || auth.currentUser.uid !== uid) return;
      const serverProfile = snapshot.exists && snapshot.data()
        ? snapshot.data().profile
        : null;
      const localProfile = JSON.parse(JSON.stringify(PVO.profile));
      const syncRevision = profileSaveRevision;
      const hasLocalChanges = hasPendingProfileChanges();
      const baselineProfile = hasLocalChanges ? readSyncedProfile(uid) : null;
      const profileForSync = hasLocalChanges
        ? localProfile
        : PVO.createDefaultProfile();
      if (isVip && !profileForSync.ownedVehicles.includes('strela10')) {
        profileForSync.ownedVehicles.push('strela10');
      }
      const profileToUse = snapshot.exists
        ? mergeProfiles(serverProfile, profileForSync, hasLocalChanges, baselineProfile)
        : profileForSync;
      PVO.profile = profileToUse;
      if (PVO.quests && PVO.quests.activateProfile) PVO.quests.activateProfile();
      localSaveProfile();
      profileDoc = targetDoc;

      const needsWrite = !snapshot.exists ||
        !profilesEqual(profileToUse, serverProfile);
      if (needsWrite) {
        profileDirty = true;
        if (profileSaveRevision === syncRevision) profileSaveRevision += 1;
        persistPendingProfileMarker();
        const revision = profileSaveRevision;
        await targetDoc.set({
          profile: profileToUse,
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
        if (requestRevision !== profileSyncRevision ||
            !auth || !auth.currentUser || auth.currentUser.uid !== uid) return;
        if (profileDoc === targetDoc && profileSaveRevision === revision) {
          profileDirty = false;
          urgentSavePending = false;
          clearProfileSaveTimers();
          clearPendingProfileMarker(profilePendingKey);
        }
        persistSyncedProfile(uid, profileToUse);
      } else {
        profileDirty = false;
        urgentSavePending = false;
        clearProfileSaveTimers();
        clearPendingProfileMarker(profilePendingKey);
        persistSyncedProfile(uid, profileToUse);
      }
      if (PVO.updateMoneyUI) PVO.updateMoneyUI();
    } catch (error) {
      if (requestRevision !== profileSyncRevision) return;
      if (!profileDoc) profileDoc = targetDoc;
      console.error('Could not synchronize Sky Keeper profile:', error);
      if (hasPendingProfileChanges() || profileDirty) {
        profileDirty = true;
        persistPendingProfileMarker();
      }
    } finally {
      if (requestRevision === profileSyncRevision) {
        profileSyncInProgress = false;
        if (profileDoc === targetDoc && profileDirty) {
          scheduleProfileSave(urgentSavePending ? 'urgent' : 'background');
        }
      }
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushServerProfileSave(true);
  });
  window.addEventListener('pagehide', () => flushServerProfileSave(true));

  async function handleAuthState(user) {
    authReady = true;
    setAuthControlsDisabled(false);
    clearAuthError();
    if (profileUnsubscribe) {
      profileUnsubscribe();
      profileUnsubscribe = null;
    }
    if (user) {
      setAuthControlsDisabled(true);
      profileSyncRevision += 1;
      profileSyncInProgress = false;
      clearProfileSaveTimers();
      profileDoc = null;
      profilePendingKey = null;
      profileDirty = false;
      urgentSavePending = false;
      profileUid = null;
      if (PVO.activateProfileForUid) PVO.activateProfileForUid(user.uid);
      const initialVipStatus = listenForVip(user);
      await initialVipStatus;
      if (!auth.currentUser || auth.currentUser.uid !== user.uid) return;
      await syncServerProfile(user.uid);
      if (!auth.currentUser || auth.currentUser.uid !== user.uid) return;
      if (vipStatusReady) {
        const ownedVehicles = Array.isArray(PVO.profile.ownedVehicles)
          ? PVO.profile.ownedVehicles
          : [];
        const hadStrela = ownedVehicles.includes('strela10');
        const hadStrelaSelected = PVO.profile.selectedVehicle === 'strela10';
        let profileChanged = false;
        if (isVip && !hadStrela) {
          ownedVehicles.push('strela10');
          profileChanged = true;
        }
        if (!isVip && hadStrela) {
          PVO.profile.ownedVehicles = ownedVehicles.filter(vehicleId => vehicleId !== 'strela10');
          profileChanged = true;
        }
        if (!isVip && hadStrelaSelected) {
          PVO.profile.selectedVehicle = 'standard';
          profileChanged = true;
        }
        if (profileChanged) PVO.saveProfile('urgent');
      }
      if (PVO.applySelectedVehicle) PVO.applySelectedVehicle(true);
      if (PVO.shop && PVO.shop.openGarage) PVO.shop.openGarage();
      renderProfile();
      setAuthControlsDisabled(false);
      hideAuthScreen();
    } else {
      profileSyncRevision += 1;
      profileSyncInProgress = false;
      stopVipListener();
      vipStatusReady = false;
      isVip = false;
      garageVipStatus.hidden = true;
      garageVipError.hidden = true;
      updateVipUI();
      closePaymentWindow();
      closePaymentOverlay();
      closePaymentWarning();
      clearProfileSaveTimers();
      profileDoc = null;
      profilePendingKey = null;
      profileDirty = false;
      urgentSavePending = false;
      profileUid = null;
      if (PVO.deactivateProfileForUid) PVO.deactivateProfileForUid();
      revealAuthScreen();
    }
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      const timeout = window.setTimeout(() => {
        script.remove();
        const error = new Error('Firebase SDK load timed out');
        error.code = 'auth/network-request-failed';
        reject(error);
      }, 8000);

      script.src = src;
      script.async = true;
      script.onload = () => {
        window.clearTimeout(timeout);
        resolve();
      };
      script.onerror = () => {
        window.clearTimeout(timeout);
        const error = new Error('Firebase SDK failed to load');
        error.code = 'auth/network-request-failed';
        reject(error);
      };
      document.head.appendChild(script);
    });
  }

  async function initializeAuth() {
    setAuthControlsDisabled(true);

    if (window.location.protocol === 'file:') {
      revealAuthScreen();
      showAuthErrorKey('authLocalServerRequired');
      return;
    }

    if (!window.PVO_FIREBASE_CONFIG) {
      console.error('Firebase authentication is not configured.');
      revealAuthScreen();
      showAuthErrorKey('authErrorGeneric');
      return;
    }

    try {
      await loadScript('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
      await loadScript('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js');
      await loadScript('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore-compat.js');

      if (!window.firebase || !firebase.auth) {
        throw new Error('Firebase Auth SDK is unavailable');
      }

      if (!firebase.apps.length) {
        firebase.initializeApp(window.PVO_FIREBASE_CONFIG);
      }

      auth = firebase.auth();
      try {
        await loadScript('https://www.gstatic.com/firebasejs/10.14.1/firebase-database-compat.js');
        database = firebase.database();
      } catch (error) {
        console.error('Firebase Realtime Database is unavailable for VIP status:', error);
      }
      await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
      auth.onAuthStateChanged(handleAuthState, error => {
        console.error('Firebase authentication state could not be restored:', error);
        authReady = false;
        setAuthControlsDisabled(true);
        revealAuthScreen();
        showAuthErrorKey(authErrorKey(error));
      });
    } catch (error) {
      console.error('Firebase authentication initialization failed:', error);
      revealAuthScreen();
      showAuthErrorKey(authErrorKey(error));
    }
  }

  authForm.addEventListener('submit', async event => {
    event.preventDefault();
    clearAuthError();

    if (!authReady || !auth) {
      showAuthErrorKey(window.location.protocol === 'file:' ? 'authLocalServerRequired' : 'authErrorNetwork');
      return;
    }

    setAuthControlsDisabled(true);
    try {
      const email = authEmail.value.trim();
      const password = authPassword.value;
      if (creatingAccount) {
        await auth.createUserWithEmailAndPassword(email, password);
      } else {
        await auth.signInWithEmailAndPassword(email, password);
      }
    } catch (error) {
      console.error('Firebase email authentication failed:', error);
      showAuthErrorKey(authErrorKey(error));
      setAuthControlsDisabled(false);
    }
  });

  authModeToggle.addEventListener('click', () => {
    creatingAccount = !creatingAccount;
    clearAuthError();
    updateAuthMode();
  });

  authGoogle.addEventListener('click', async () => {
    clearAuthError();
    if (!authReady || !auth) {
      showAuthErrorKey('authErrorNetwork');
      return;
    }

    setAuthControlsDisabled(true);
    try {
      if (isNativeApp()) {
        const FirebaseAuthentication = getNativeFirebaseAuthentication();
        if (!FirebaseAuthentication) {
          throw new Error('NATIVE_GOOGLE_PLUGIN_NOT_AVAILABLE');
        }
        const result = await FirebaseAuthentication.signInWithGoogle({ skipNativeAuth: true });
        const idToken = result && result.credential && result.credential.idToken;
        if (!idToken) throw new Error('GOOGLE_ID_TOKEN_MISSING');
        const credential = firebase.auth.GoogleAuthProvider.credential(idToken);
        await auth.signInWithCredential(credential);
        return;
      }
      const provider = new firebase.auth.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await auth.signInWithPopup(provider);
    } catch (error) {
      console.error('Firebase Google authentication failed:', error);
      showAuthErrorKey(authErrorKey(error));
      setAuthControlsDisabled(false);
    }
  });

  authAnonymous.addEventListener('click', async () => {
    clearAuthError();
    if (!authReady || !auth) {
      showAuthErrorKey('authErrorNetwork');
      return;
    }

    setAuthControlsDisabled(true);
    try {
      await auth.signInAnonymously();
    } catch (error) {
      console.error('Firebase anonymous authentication failed:', error);
      showAuthErrorKey(authErrorKey(error));
      setAuthControlsDisabled(false);
    }
  });

  profileSaveName.addEventListener('click', async () => {
    const name = profileName.value.trim();
    if (!name || name.length > 32) {
      showProfileFeedback(translate('profileNameRequired'), true);
      return;
    }
    if (!auth || !auth.currentUser) return;

    profileSaveName.disabled = true;
    try {
      await auth.currentUser.updateProfile({ displayName: name });
      renderProfile();
      showProfileFeedback(translate('profileNameSaved'), false);
    } catch (error) {
      console.error('Firebase profile name update failed:', error);
      showProfileFeedback(translate(authErrorKey(error)), true);
    } finally {
      profileSaveName.disabled = false;
    }
  });

  profileCopyUid.addEventListener('click', async () => {
    const uid = auth && auth.currentUser ? auth.currentUser.uid : '';
    if (!uid) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(uid);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = uid;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        textarea.remove();
      }
      showProfileFeedback('UID скопирован', false);
    } catch (error) {
      console.error('Could not copy Firebase UID:', error);
      showProfileFeedback('Не удалось скопировать UID', true);
    }
  });

  profileSignOut.addEventListener('click', async () => {
    if (!auth) return;
    profileSignOut.disabled = true;
    try {
      try {
        if (PVO.state) {
          PVO.state.playing = false;
          PVO.state.firing = false;
          PVO.state.zoomed = false;
          PVO.clearTouchMovement();
        }
        if (PVO.sound && typeof PVO.sound.stopAll === 'function') PVO.sound.stopAll();
        if (PVO.endMission && PVO.state && PVO.state.missionStarted) PVO.endMission();
      } catch (error) {
        console.error('Could not stop gameplay before sign-out:', error);
      }
      if (PVO.flushProfileSave) {
        try {
          PVO.flushProfileSave().catch(error => {
            console.error('Could not finish saving the profile before sign-out:', error);
          });
        } catch (error) {
          console.error('Could not start saving the profile before sign-out:', error);
        }
      }
      if (isNativeApp()) {
        const FirebaseAuthentication = getNativeFirebaseAuthentication();
        if (FirebaseAuthentication) {
          try {
            FirebaseAuthentication.signOut().catch(error => {
              console.error('Native Firebase sign-out failed:', error);
            });
          } catch (error) {
            console.error('Native Firebase sign-out failed:', error);
          }
        }
      }
      await auth.signOut();
      showProfileFeedback('', false);
    } catch (error) {
      console.error('Firebase sign-out failed:', error);
      showProfileFeedback(translate('authSignOutError'), true);
    } finally {
      profileSignOut.disabled = false;
    }
  });

  PVO.auth = { renderProfile, refreshLanguage: updateAuthMode };
  updateAuthMode();
  initializeAuth();
})(window.PVO);
