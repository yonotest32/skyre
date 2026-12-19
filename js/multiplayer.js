window.PVO = window.PVO || {};

(function (PVO) {
  'use strict';

  const ROOM_CAPACITY = 2;
  const createButton = document.getElementById('multiplayer-create');
  const joinButton = document.getElementById('multiplayer-join');
  const leaveButton = document.getElementById('multiplayer-leave');
  const readyButton = document.getElementById('multiplayer-ready');
  const closeButton = document.getElementById('multiplayer-close');
  const toggleButton = document.getElementById('btn-multiplayer');
  const copyInviteButton = document.getElementById('multiplayer-copy-invite');
  const panel = document.getElementById('multiplayer-panel');
  const roomInput = document.getElementById('multiplayer-room');
  const status = document.getElementById('multiplayer-status');
  const roomLabel = document.getElementById('multiplayer-room-label');
  const selfCard = document.getElementById('multiplayer-self-card');
  const selfName = document.getElementById('multiplayer-self-name');
  const selfRole = document.getElementById('multiplayer-self-role');
  const selfStatus = document.getElementById('multiplayer-self-status');
  const partnerCard = document.getElementById('multiplayer-partner-card');
  const partnerName = document.getElementById('multiplayer-partner-name');
  const partnerStatus = document.getElementById('multiplayer-partner-status');
  const readyLabel = readyButton.querySelector('span');

  if (!PVO.scene || !PVO.state || !PVO.camera) {
    console.error('Multiplayer could not start because the game scene is not ready.');
    return;
  }

  const remotePlayers = new Map();
  const remotePickups = new Map();
  const playerPosition = new THREE.Vector3();
  const state = {
    room: null,
    playerId: null,
    timer: null,
    busy: false,
    ready: false,
    isHost: false,
    lastEventId: 0,
    pendingEvents: [],
    sharedGameStarted: false,
    startTimer: null,
    scheduledStartAt: null
  };
  const remoteShots = [];
  const remoteShotGeometry = new THREE.BoxGeometry(0.11, 0.11, 4.8);
  const remoteShotMaterials = {
    tracer: new THREE.MeshBasicMaterial({ color: 0xff5a22 }),
    missile: new THREE.MeshBasicMaterial({ color: 0xffb34f }),
    bullet: new THREE.MeshBasicMaterial({ color: 0xffe8a3 })
  };
  let lastRemoteShotFrame = 0;
  const avatarColors = [0x73a87b, 0x7f9ec4];
  const avatarMaterials = avatarColors.map(color => new THREE.MeshStandardMaterial({
    color,
    roughness: 0.88
  }));
  const darkMaterial = new THREE.MeshStandardMaterial({ color: 0x303735, roughness: 0.94 });
  const helmetMaterial = new THREE.MeshStandardMaterial({ color: 0x77734d, roughness: 0.82 });
  const skinMaterial = new THREE.MeshStandardMaterial({ color: 0xb48c6a, roughness: 0.9 });
  const bodyGeometry = new THREE.CylinderGeometry(0.25, 0.31, 0.78, 8);
  const headGeometry = new THREE.SphereGeometry(0.18, 10, 8);
  const helmetGeometry = new THREE.SphereGeometry(0.205, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const limbGeometry = new THREE.CylinderGeometry(0.095, 0.11, 0.58, 7);
  const legGeometry = new THREE.CylinderGeometry(0.105, 0.12, 0.68, 7);

  function setStatus(message, isError) {
    status.textContent = message;
    status.classList.toggle('is-error', !!isError);
  }

  function setReadyLabel(message) {
    if (readyLabel) readyLabel.textContent = message;
    else readyButton.textContent = message;
  }

  function publishEvent(type, data) {
    if (!state.room) return;
    state.pendingEvents.push({ type, data });
  }

  function reportShot(data) {
    publishEvent('shot', data);
  }

  function updateLobbyCards(snapshot) {
    const connected = snapshot.count === ROOM_CAPACITY;
    const selfReady = state.ready;
    const partnerReady = connected && snapshot.readyCount > (selfReady ? 1 : 0);
    const partner = snapshot.players[0];
    selfName.textContent = state.isHost ? 'Вы · ведущий' : 'Вы';
    selfRole.textContent = state.isHost ? 'СОЗДАТЕЛЬ КОМНАТЫ' : 'ВАШ РАСЧЁТ';
    selfStatus.textContent = selfReady ? 'Готов к совместному запуску' : 'На связи · ожидает старта';
    selfCard.classList.toggle('is-connected', !!state.room);
    selfCard.classList.toggle('is-ready', selfReady);
    partnerName.textContent = connected && partner ? partner.name : 'Ожидаем игрока';
    partnerStatus.textContent = !connected
      ? 'Поделитесь кодом комнаты'
      : partnerReady ? 'Готов к совместному запуску' : 'На связи · ожидает старта';
    partnerCard.classList.toggle('is-connected', connected);
    partnerCard.classList.toggle('is-ready', partnerReady);
  }

  function createRemoteShot(data) {
    const position = new THREE.Vector3(data.x, data.y, data.z);
    const velocity = new THREE.Vector3(data.dx, data.dy, data.dz)
      .normalize()
      .multiplyScalar(data.kind === 'missile' ? 220 : 430);
    const material = data.kind === 'missile'
      ? remoteShotMaterials.missile
      : data.tracer ? remoteShotMaterials.tracer : remoteShotMaterials.bullet;
    const mesh = new THREE.Mesh(remoteShotGeometry, material);
    mesh.position.copy(position);
    mesh.lookAt(position.clone().add(velocity));
    PVO.scene.add(mesh);
    remoteShots.push({
      mesh,
      pos: position,
      vel: velocity,
      life: data.kind === 'missile' ? 10 : 2.6,
      kind: data.kind,
      targetId: data.hit ? data.targetId : null
    });
    if (data.kind === 'missile') {
      PVO.sound.playZRKLaunch();
    } else {
      PVO.sound.playShot(0);
    }
  }

  function animateRemoteShots(time) {
    const dt = lastRemoteShotFrame
      ? Math.min(0.05, Math.max(0, (time - lastRemoteShotFrame) / 1000))
      : 0;
    lastRemoteShotFrame = time;
    const positionAlpha = 1 - Math.exp(-14 * dt);
    for (const avatar of remotePlayers.values()) {
      const target = avatar.userData.multiplayerTargetPosition;
      if (!target) continue;
      avatar.position.lerp(target, positionAlpha);
      const yawDelta = Math.atan2(
        Math.sin(avatar.userData.multiplayerTargetYaw - avatar.rotation.y),
        Math.cos(avatar.userData.multiplayerTargetYaw - avatar.rotation.y)
      );
      avatar.rotation.y += yawDelta * positionAlpha;
    }
    for (const pickup of remotePickups.values()) {
      const target = pickup.userData.multiplayerTargetPosition;
      if (!target) continue;
      pickup.position.lerp(target, positionAlpha);
      const yawDelta = Math.atan2(
        Math.sin(pickup.userData.multiplayerTargetYaw - pickup.rotation.y),
        Math.cos(pickup.userData.multiplayerTargetYaw - pickup.rotation.y)
      );
      pickup.rotation.y += yawDelta * positionAlpha;
    }
    for (let i = remoteShots.length - 1; i >= 0; i--) {
      const shot = remoteShots[i];
      if (shot.kind === 'missile' && shot.targetId) {
        const target = PVO.scene.children.find(object =>
          object.userData && object.userData.multiplayerDroneId === shot.targetId);
        if (target) {
          const desired = target.position.clone().sub(shot.pos).normalize().multiplyScalar(220);
          shot.vel.lerp(desired, Math.min(1, dt * 2.8));
        }
      }
      shot.vel.y -= shot.kind === 'missile' ? 1.5 * dt : 13.5 * dt;
      shot.vel.multiplyScalar(1 - 0.04 * dt);
      shot.pos.addScaledVector(shot.vel, dt);
      shot.mesh.position.copy(shot.pos);
      shot.mesh.lookAt(shot.pos.clone().add(shot.vel));
      shot.life -= dt;
      if (shot.life <= 0) {
        PVO.scene.remove(shot.mesh);
        remoteShots.splice(i, 1);
      }
    }
    window.requestAnimationFrame(animateRemoteShots);
  }

  async function request(endpoint, body) {
    const response = await fetch(`/api/${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    let result;
    try {
      result = await response.json();
    } catch (error) {
      throw new Error('Сервер вернул некорректный ответ.');
    }
    if (!response.ok) throw new Error(result.error || `Ошибка сервера (${response.status}).`);
    return result;
  }

  function makeLimb(geometry, material, x, y) {
    const limb = new THREE.Mesh(geometry, material);
    limb.position.set(x, y, 0);
    limb.castShadow = true;
    return limb;
  }

  function createRemoteAvatar(playerId) {
    const group = new THREE.Group();
    const playerIndex = remotePlayers.size % avatarMaterials.length;
    const uniform = avatarMaterials[playerIndex];
    group.add(makeLimb(bodyGeometry, uniform, 0, 1.12));
    group.add(makeLimb(headGeometry, skinMaterial, 0, 1.66));
    group.add(makeLimb(helmetGeometry, helmetMaterial, 0, 1.78));
    group.add(makeLimb(limbGeometry, uniform, -0.37, 1.13));
    group.add(makeLimb(limbGeometry, uniform, 0.37, 1.13));
    group.add(makeLimb(legGeometry, darkMaterial, -0.14, 0.44));
    group.add(makeLimb(legGeometry, darkMaterial, 0.14, 0.44));
    group.userData.playerId = playerId;
    PVO.scene.add(group);
    return group;
  }

  function clonePickupVisual(source) {
    const clone = source.isMesh
      ? new THREE.Mesh(source.geometry, source.material)
      : source.isGroup
        ? new THREE.Group()
        : new THREE.Object3D();
    clone.name = source.name;
    clone.position.copy(source.position);
    clone.quaternion.copy(source.quaternion);
    clone.scale.copy(source.scale);
    clone.visible = source.visible;
    clone.layers.mask = source.layers.mask;
    clone.renderOrder = source.renderOrder;
    clone.frustumCulled = source.frustumCulled;
    source.children.forEach(child => clone.add(clonePickupVisual(child)));
    return clone;
  }

  function createRemotePickup(playerId) {
    const pickup = clonePickupVisual(PVO.pickupGroup);
    pickup.userData.multiplayerPlayerId = playerId;
    pickup.traverse(object => {
      if (object.isMesh) object.castShadow = false;
    });
    PVO.scene.add(pickup);
    return pickup;
  }

  function getLocalPlayerState() {
    const gameState = PVO.state;
    const pickup = PVO.pickupGroup;
    const pickupState = {
      x: pickup.position.x,
      y: pickup.position.y,
      z: pickup.position.z,
      yaw: pickup.rotation.y
    };
    let mode = 'walking';
    if (gameState.drivingPickup || gameState.onTurret) {
      if (pickup) {
        playerPosition.copy(pickup.position);
        const offset = gameState.drivingPickup ? 2.5 : 1.5;
        playerPosition.x += Math.cos(pickup.rotation.y) * offset;
        playerPosition.z += Math.sin(pickup.rotation.y) * offset;
        mode = gameState.drivingPickup ? 'vehicle' : 'turret';
      } else {
        PVO.camera.getWorldPosition(playerPosition);
      }
    } else {
      playerPosition.copy(gameState.walkPos);
    }

    return {
      x: playerPosition.x,
      y: PVO.getTerrainSurfaceHeight(playerPosition.x, playerPosition.z),
      z: playerPosition.z,
      yaw: gameState.yaw,
      mode,
      pickup: pickupState
    };
  }

  function updateRemotePlayers(players) {
    const currentIds = new Set(players.map(player => player.id));
    for (const [id, avatar] of remotePlayers) {
      if (!currentIds.has(id)) {
        PVO.scene.remove(avatar);
        remotePlayers.delete(id);
      }
    }
    for (const [id, pickup] of remotePickups) {
      if (!currentIds.has(id)) {
        PVO.scene.remove(pickup);
        remotePickups.delete(id);
      }
    }
    for (const player of players) {
      let avatar = remotePlayers.get(player.id);
      if (!avatar) {
        avatar = createRemoteAvatar(player.id);
        remotePlayers.set(player.id, avatar);
      }
      let pickup = remotePickups.get(player.id);
      if (!pickup) {
        pickup = createRemotePickup(player.id);
        remotePickups.set(player.id, pickup);
      }
      const remote = player.state;
      const avatarTarget = avatar.userData.multiplayerTargetPosition ||
        (avatar.userData.multiplayerTargetPosition = new THREE.Vector3());
      avatarTarget.set(remote.x, remote.y, remote.z);
      avatar.userData.multiplayerTargetYaw = remote.yaw;
      if (!avatar.userData.multiplayerPositionInitialized) {
        avatar.position.copy(avatarTarget);
        avatar.userData.multiplayerPositionInitialized = true;
      }

      const pickupTarget = pickup.userData.multiplayerTargetPosition ||
        (pickup.userData.multiplayerTargetPosition = new THREE.Vector3());
      pickupTarget.set(remote.pickup.x, remote.pickup.y, remote.pickup.z);
      pickup.userData.multiplayerTargetYaw = remote.pickup.yaw;
      if (!pickup.userData.multiplayerPositionInitialized) {
        pickup.position.copy(pickupTarget);
        pickup.userData.multiplayerPositionInitialized = true;
      }
    }
  }

  function applyRoomEvents(events) {
    for (const event of events) {
      if (event.playerId === state.playerId) continue;
      if (event.type === 'shot') {
        if (state.isHost) PVO.applySharedShot(event.data);
        else createRemoteShot(event.data);
      } else if (event.type === 'explosion') {
        PVO.playSharedExplosion(event.data);
      } else if (event.type === 'kill') {
        PVO.ui.showBanner(`${event.playerName} сбил цель`);
        PVO.ui.triggerHitmarker(true);
      }
    }
  }

  function applySharedGameState(gameState) {
    if (!gameState || state.isHost) return;
    if (gameState.missionStarted) state.sharedGameStarted = true;
    PVO.applyMultiplayerGameState(gameState);
    if (!gameState.missionStarted && state.sharedGameStarted && PVO.state.missionStarted) {
      state.sharedGameStarted = false;
      PVO.endMission('shared-ended');
    }
  }

  function clearScheduledStart() {
    if (state.startTimer) window.clearTimeout(state.startTimer);
    state.startTimer = null;
    state.scheduledStartAt = null;
  }

  function scheduleSharedStart(startedAt) {
    if (state.scheduledStartAt === startedAt) return;
    clearScheduledStart();
    state.ready = true;
    state.scheduledStartAt = startedAt;
    readyButton.disabled = true;
    setReadyLabel('Запускаем смену…');
    setStatus('Оба игрока готовы. Совместный запуск через секунду.');
    state.startTimer = window.setTimeout(() => {
      state.startTimer = null;
      if (!state.room || state.scheduledStartAt !== startedAt) return;
      if (!PVO.state.missionStarted || PVO.state.dead) {
        if (!PVO.startMission(PVO.profile.settings.difficulty)) {
          setStatus('Не удалось начать: проверьте наличие боеприпасов у обоих игроков.', true);
          setReadyLabel('Готов к совместному запуску');
          readyButton.disabled = false;
          state.ready = false;
          return;
        }
      }
      panel.hidden = true;
      PVO.ui.showMenuScreen('main');
      setStatus('Совместная смена запущена. Нажмите «Продолжить смену» в меню.');
    }, Math.max(0, startedAt - Date.now()));
  }

  async function poll() {
    if (!state.room || state.busy) return;
    state.busy = true;
    try {
      const membership = { room: state.room, playerId: state.playerId };
      const outgoingEvents = state.pendingEvents.slice(0, 32);
      const update = Object.assign({}, membership, {
        state: getLocalPlayerState(),
        events: outgoingEvents,
        afterEventId: state.lastEventId
      });
      if (state.isHost) update.game = PVO.getMultiplayerGameState();
      const snapshot = await request('update', update);
      state.pendingEvents.splice(0, outgoingEvents.length);
      state.isHost = snapshot.hostId === state.playerId;
      updateRemotePlayers(snapshot.players);
      applyRoomEvents(snapshot.events || []);
      state.lastEventId = snapshot.latestEventId;
      applySharedGameState(snapshot.gameState);
      createButton.hidden = !!state.room;
      joinButton.hidden = !!state.room;
      roomInput.readOnly = !!state.room;
      copyInviteButton.hidden = !state.room;
      leaveButton.hidden = !state.room;
      readyButton.hidden = snapshot.count < ROOM_CAPACITY;
      updateLobbyCards(snapshot);
      if (snapshot.startedAt) {
        scheduleSharedStart(snapshot.startedAt);
      } else {
        if (state.scheduledStartAt) {
          clearScheduledStart();
          state.ready = false;
        }
        if (snapshot.count === ROOM_CAPACITY) {
          readyButton.disabled = state.ready;
          setReadyLabel(state.ready ? 'Ожидаем второго игрока…' : 'Готов к совместному запуску');
          setStatus(`Команда ${snapshot.readyCount}/${ROOM_CAPACITY} готова к запуску.`);
        } else {
          state.ready = false;
          readyButton.disabled = false;
          setReadyLabel('Готов к совместному запуску');
          setStatus('Ожидаем второго игрока. Отправьте ему приглашение.');
        }
      }
    } catch (error) {
      setStatus(error.message, true);
    } finally {
      state.busy = false;
    }
  }

  function startPolling(result) {
    state.room = result.room;
    state.playerId = result.playerId;
    state.isHost = result.hostId === result.playerId;
    state.lastEventId = result.latestEventId || 0;
    state.pendingEvents.length = 0;
    state.sharedGameStarted = false;
    roomInput.value = result.room;
    roomLabel.textContent = `Код комнаты: ${result.room}`;
    roomLabel.hidden = false;
    panel.classList.add('is-connected');
    createButton.hidden = true;
    joinButton.hidden = true;
    roomInput.readOnly = true;
    copyInviteButton.hidden = false;
    leaveButton.hidden = false;
    readyButton.hidden = true;
    readyButton.disabled = false;
    setReadyLabel('Готов к совместному запуску');
    state.ready = false;
    clearScheduledStart();
    setStatus(state.isHost
      ? 'Вы ведущий комнаты. Поделитесь приглашением со вторым игроком.'
      : 'Вы присоединились. Ожидайте ведущего и готовьтесь к запуску.');
    updateLobbyCards({ count: 1, readyCount: 0, players: [] });
    poll();
    state.timer = window.setInterval(poll, 100);
  }

  async function createRoom() {
    createButton.disabled = true;
    try {
      startPolling(await request('create', {}));
    } catch (error) {
      setStatus(`${error.message} Запустите multiplayer-server.js и откройте игру на порту 8001.`, true);
    } finally {
      createButton.disabled = false;
    }
  }

  async function joinRoom() {
    const room = roomInput.value.trim().toUpperCase();
    joinButton.disabled = true;
    try {
      startPolling(await request('join', { room }));
    } catch (error) {
      setStatus(error.message, true);
    } finally {
      joinButton.disabled = false;
    }
  }

  async function markReady() {
    readyButton.disabled = true;
    state.ready = true;
    setReadyLabel('Ожидаем второго игрока…');
    selfCard.classList.add('is-ready');
    try {
      const result = await request('ready', { room: state.room, playerId: state.playerId });
      if (result.startedAt) scheduleSharedStart(result.startedAt);
      else setStatus('Готово. Ждём, пока второй игрок нажмёт кнопку запуска.');
    } catch (error) {
      state.ready = false;
      readyButton.disabled = false;
      setReadyLabel('Готов к совместному запуску');
      selfCard.classList.remove('is-ready');
      setStatus(error.message, true);
    }
  }

  async function copyInvite() {
    if (!state.room) return;
    const invite = new URL(window.location.href);
    invite.searchParams.set('room', state.room);
    try {
      await navigator.clipboard.writeText(invite.href);
      setStatus('Приглашение скопировано. Отправьте ссылку напарнику.');
    } catch (error) {
      const field = document.createElement('textarea');
      field.value = invite.href;
      field.setAttribute('readonly', '');
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      const copied = document.execCommand('copy');
      field.remove();
      if (!copied) {
        setStatus('Не удалось скопировать ссылку. Передайте код комнаты вручную.', true);
        return;
      }
      setStatus('Приглашение скопировано. Отправьте ссылку напарнику.');
    }
  }

  function leaveRoom() {
    if (state.timer) window.clearInterval(state.timer);
    state.timer = null;
    clearScheduledStart();
    if (state.room) {
      request('leave', { room: state.room, playerId: state.playerId }).catch(error => {
        console.warn('Could not leave multiplayer room cleanly:', error);
      });
    }
    state.room = null;
    state.playerId = null;
    state.isHost = false;
    state.lastEventId = 0;
    state.pendingEvents.length = 0;
    state.sharedGameStarted = false;
    remotePlayers.forEach(avatar => PVO.scene.remove(avatar));
    remotePlayers.clear();
    remotePickups.forEach(pickup => PVO.scene.remove(pickup));
    remotePickups.clear();
    remoteShots.forEach(shot => PVO.scene.remove(shot.mesh));
    remoteShots.length = 0;
    createButton.hidden = false;
    joinButton.hidden = false;
    roomInput.readOnly = false;
    copyInviteButton.hidden = true;
    leaveButton.hidden = true;
    readyButton.hidden = true;
    readyButton.disabled = false;
    state.ready = false;
    panel.classList.remove('is-connected');
    setReadyLabel('Готов к совместному запуску');
    roomLabel.textContent = '';
    roomLabel.hidden = true;
    updateLobbyCards({ count: 0, readyCount: 0, players: [] });
    setStatus('Не подключено.');
  }

  if (toggleButton) {
    toggleButton.addEventListener('click', () => {
      panel.hidden = false;
      roomInput.focus();
    });
  }
  closeButton.addEventListener('click', () => {
    panel.hidden = true;
  });
  createButton.addEventListener('click', createRoom);
  joinButton.addEventListener('click', joinRoom);
  readyButton.addEventListener('click', markReady);
  leaveButton.addEventListener('click', leaveRoom);
  copyInviteButton.addEventListener('click', copyInvite);
  roomInput.addEventListener('keydown', event => {
    if (event.key === 'Enter') joinRoom();
  });
  window.addEventListener('pagehide', () => {
    if (!state.room) return;
    navigator.sendBeacon('/api/leave', new Blob([JSON.stringify({
      room: state.room,
      playerId: state.playerId
    })], { type: 'application/json' }));
  });

  const inviteRoom = new URLSearchParams(window.location.search).get('room');
  if (inviteRoom && /^[A-HJ-NP-Z2-9]{5}$/i.test(inviteRoom)) {
    roomInput.value = inviteRoom.toUpperCase();
    panel.hidden = false;
  }
  window.requestAnimationFrame(animateRemoteShots);

  PVO.multiplayer = {
    leave: leaveRoom,
    publishEvent,
    reportShot,
    get isAuthority() { return !state.room || state.isHost; },
    get connected() { return !!state.room; }
  };
})(window.PVO);
