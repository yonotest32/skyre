window.PVO = window.PVO || {};

(function (PVO) {
  'use strict';

  const DAY_MS = 24 * 60 * 60 * 1000;
  const WEEK_MS = 7 * DAY_MS;
  const taskGroups = [
    { type: 'kills', icon: 'fa-crosshairs', goals: [3, 5, 8, 12, 16, 20, 25, 30, 40, 50] },
    { type: 'waves', icon: 'fa-water', goals: [2, 3, 4, 5, 6, 8, 10, 12, 15, 20] },
    { type: 'earnings', icon: 'fa-coins', goals: [1500, 2500, 3500, 5000, 7000, 10000, 15000, 20000, 30000, 40000] },
    { type: 'missions', icon: 'fa-flag-checkered', goals: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
    { type: 'attack', icon: 'fa-bullseye', goals: [1, 2, 3, 4, 5, 6, 8, 10, 15, 20] }
  ];
  const tasks = taskGroups.flatMap(group => group.goals.map((goal, index) => ({
    id: `${group.type}-${goal}`,
    type: group.type,
    icon: group.icon,
    goal,
    tier: index
  })));
  const taskById = new Map(tasks.map(task => [task.id, task]));
  const periodConfig = {
    daily: { duration: DAY_MS, count: 3 },
    weekly: { duration: WEEK_MS, count: 4 }
  };
  const root = document.getElementById('panel-quests');
  const list = document.getElementById('quest-list');
  const timer = document.getElementById('quest-timer');
  const notification = document.getElementById('quests-notification');
  const tabs = Array.from(document.querySelectorAll('.quest-tab'));
  let selectedPeriod = 'daily';

  function shuffle(items) {
    for (let index = items.length - 1; index > 0; index--) {
      const other = Math.floor(Math.random() * (index + 1));
      [items[index], items[other]] = [items[other], items[index]];
    }
    return items;
  }

  function createState() {
    const saved = PVO.profile.questState;
    const state = saved && typeof saved === 'object' ? saved : {};
    const metrics = state.metrics && typeof state.metrics === 'object' ? state.metrics : {};
    PVO.profile.questState = {
      deck: Array.isArray(state.deck)
        ? Array.from(new Set(state.deck.filter(id => taskById.has(id))))
        : [],
      metrics: {
        kills: Number.isFinite(metrics.kills) ? Math.max(0, metrics.kills) : 0,
        waves: Number.isFinite(metrics.waves) ? Math.max(0, metrics.waves) : 0,
        earnings: Number.isFinite(metrics.earnings) ? Math.max(0, metrics.earnings) : 0,
        missions: Number.isFinite(metrics.missions) ? Math.max(0, metrics.missions) : 0,
        attack: Number.isFinite(metrics.attack) ? Math.max(0, metrics.attack) : 0
      },
      daily: state.daily || null,
      weekly: state.weekly || null
    };
  }

  function activeIds(exceptPeriod) {
    return Object.keys(periodConfig)
      .filter(period => period !== exceptPeriod && PVO.profile.questState[period])
      .flatMap(period => Array.isArray(PVO.profile.questState[period].quests)
        ? PVO.profile.questState[period].quests.map(quest => quest.id)
        : []);
  }

  function isTaskAvailable(task) {
    return !!task && (task.type !== 'attack' ||
      !PVO.profile.settings || PVO.profile.settings.difficulty !== 'easy');
  }

  function drawTask(period, reservedIds = new Set()) {
    const state = PVO.profile.questState;
    const excluded = new Set([...activeIds(period), ...reservedIds]);
    let candidates = state.deck.filter(id =>
      !excluded.has(id) && isTaskAvailable(taskById.get(id))
    );
    if (!candidates.length) {
      state.deck = shuffle(tasks
        .filter(task => isTaskAvailable(task) && !excluded.has(task.id))
        .map(task => task.id));
      candidates = state.deck;
    }
    const id = candidates[0];
    if (!id) throw new Error('No available quests to assign');
    state.deck.splice(state.deck.indexOf(id), 1);
    return taskById.get(id);
  }

  function createQuest(task) {
    const metrics = PVO.profile.questState.metrics;
    const minimum = 1500 + task.tier * 220;
    const maximum = Math.min(4000, minimum + 500);
    return {
      id: task.id,
      startValue: metrics[task.type],
      reward: minimum + Math.floor(Math.random() * (maximum - minimum + 1)),
      claimed: false
    };
  }

  function createPeriod(period, now) {
    const state = PVO.profile.questState;
    const { duration, count } = periodConfig[period];
    const quests = [];
    const reservedIds = new Set();
    for (let index = 0; index < count; index++) {
      const task = drawTask(period, reservedIds);
      reservedIds.add(task.id);
      quests.push(createQuest(task));
    }
    state[period] = { expiresAt: now + duration, quests };
  }

  function ensurePeriods(now) {
    const state = PVO.profile.questState;
    Object.keys(periodConfig).forEach(period => {
      const record = state[period];
      const valid = record && Number.isFinite(record.expiresAt) &&
        Array.isArray(record.quests) &&
        record.quests.length === periodConfig[period].count &&
        record.quests.every(quest => quest && typeof quest.id === 'string' &&
          Number.isFinite(quest.startValue) && Number.isFinite(quest.reward));
      if (!valid || record.expiresAt <= now) {
        createPeriod(period, now);
        return;
      }

      const reservedIds = new Set(record.quests.flatMap(quest => {
        const task = taskById.get(quest.id);
        if (!isTaskAvailable(task) &&
            !(task && (quest.claimed || currentProgress(quest) >= task.goal))) return [];
        return task ? [task.id] : [];
      }));
      record.quests = record.quests.map(quest => {
        const task = taskById.get(quest.id);
        const canKeepUnavailableTask = task &&
          (quest.claimed || currentProgress(quest) >= task.goal);
        if (isTaskAvailable(task) || canKeepUnavailableTask) return quest;
        const replacement = drawTask(period, reservedIds);
        reservedIds.add(replacement.id);
        return createQuest(replacement);
      });
    });
  }

  function save() {
    PVO.saveProfile('background');
  }

  function activateProfile() {
    const previousState = JSON.stringify(PVO.profile.questState);
    createState();
    ensurePeriods(Date.now());
    if (previousState !== JSON.stringify(PVO.profile.questState)) save();
    updateNotification();
  }

  function currentProgress(quest) {
    const task = taskById.get(quest.id);
    const value = PVO.profile.questState.metrics[task.type] - quest.startValue;
    return Math.min(task.goal, Math.max(0, value));
  }

  function updateNotification() {
    if (!notification) return;
    const hasUnclaimedReward = Object.keys(periodConfig).some(period => {
      const record = PVO.profile.questState[period];
      return record && Array.isArray(record.quests) && record.quests.some(quest =>
        quest && !quest.claimed && taskById.has(quest.id) &&
        currentProgress(quest) >= taskById.get(quest.id).goal
      );
    });
    notification.hidden = !hasUnclaimedReward;
  }

  function formatTime(milliseconds, period) {
    const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainder = seconds % 60;
    const pad = value => String(value).padStart(2, '0');
    return period === 'weekly'
      ? `${days}д ${pad(hours)}:${pad(minutes)}:${pad(remainder)}`
      : `${pad(hours)}:${pad(minutes)}:${pad(remainder)}`;
  }

  function updateTimer(now) {
    ensurePeriods(now);
    const record = PVO.profile.questState[selectedPeriod];
    timer.textContent = formatTime(record.expiresAt - now, selectedPeriod);
  }

  function isPanelVisible() {
    return !root.hidden && root.style.display !== 'none';
  }

  function render() {
    updateNotification();
    const period = PVO.profile.questState[selectedPeriod];
    const locale = { ru: 'ru-RU', ua: 'uk-UA', en: 'en-US' }[PVO.profile.settings.language] || 'ru-RU';
    list.replaceChildren();
    period.quests.forEach(quest => {
      const task = taskById.get(quest.id);
      const progress = currentProgress(quest);
      const complete = progress >= task.goal;
      const card = document.createElement('article');
      card.className = `quest-card${complete ? ' complete' : ''}`;

      const icon = document.createElement('i');
      icon.className = `fa-solid ${task.icon} quest-icon`;
      icon.setAttribute('aria-hidden', 'true');

      const content = document.createElement('div');
      content.className = 'quest-content';
      const title = document.createElement('b');
      title.className = 'quest-title';
      PVO.setMoneyText(
        title,
        PVO.t(`quest${task.type[0].toUpperCase()}${task.type.slice(1)}`, { goal: task.goal.toLocaleString(locale) })
      );
      const progressTrack = document.createElement('div');
      progressTrack.className = 'quest-progress-track';
      progressTrack.setAttribute('role', 'progressbar');
      progressTrack.setAttribute('aria-valuemin', '0');
      progressTrack.setAttribute('aria-valuemax', String(task.goal));
      progressTrack.setAttribute('aria-valuenow', String(progress));
      const progressFill = document.createElement('span');
      progressFill.style.width = `${progress / task.goal * 100}%`;
      progressTrack.append(progressFill);
      const progressLabel = document.createElement('span');
      progressLabel.className = 'quest-progress-label';
      progressLabel.textContent = `${progress.toLocaleString(locale)} / ${task.goal.toLocaleString(locale)}`;
      content.append(title, progressTrack, progressLabel);

      const reward = document.createElement('span');
      reward.className = 'quest-reward';
      PVO.setMoneyText(reward, '$' + quest.reward.toLocaleString(locale));
      const claim = document.createElement('button');
      claim.className = 'quest-claim';
      claim.type = 'button';
      claim.disabled = !complete || quest.claimed;
      claim.textContent = PVO.t(quest.claimed ? 'questClaimed' : 'questClaim');
      claim.addEventListener('click', () => {
        if (quest.claimed || currentProgress(quest) < task.goal) return;
        quest.claimed = true;
        PVO.profile.dollars += quest.reward;
        PVO.saveProfile('urgent');
        PVO.updateMoneyUI();
        render();
      });
      const actions = document.createElement('div');
      actions.className = 'quest-actions';
      actions.append(reward, claim);
      card.append(icon, content, actions);
      list.append(card);
    });
  }

  function selectPeriod(period) {
    selectedPeriod = period;
    tabs.forEach(tab => {
      const selected = tab.dataset.period === period;
      tab.classList.toggle('active', selected);
      tab.setAttribute('aria-selected', selected ? 'true' : 'false');
    });
    list.setAttribute('aria-labelledby', `quest-tab-${period}`);
    updateTimer(Date.now());
    render();
  }

  activateProfile();
  tabs.forEach(tab => tab.addEventListener('click', () => selectPeriod(tab.dataset.period)));
  window.setInterval(() => {
    const now = Date.now();
    const expired = Object.keys(periodConfig).some(period =>
      PVO.profile.questState[period].expiresAt <= now
    );
    if (expired) {
      ensurePeriods(now);
      save();
      updateNotification();
      if (isPanelVisible()) render();
    }
    updateTimer(now);
  }, 1000);

  PVO.quests = {
    activateProfile,
    render,
    addProgress(type, amount) {
      const metrics = PVO.profile.questState.metrics;
      if (!Object.prototype.hasOwnProperty.call(metrics, type) || !Number.isFinite(amount) || amount <= 0) return;
      metrics[type] += amount;
      save();
      updateNotification();
      if (isPanelVisible()) render();
    }
  };
})(window.PVO);
