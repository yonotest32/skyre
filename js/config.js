window.PVO = window.PVO || {};

(function (PVO) {
  'use strict';

  const SAVE_KEY = 'pvo_sim_profile_v2';
  const defaultProfile = {
    dollars: 0,
    totalKills: 0,
    owned: {},
    questState: null,
    selectedVehicle: 'standard',
    ownedVehicles: ['standard'],
    selectedWeapon: 'machinegun',
    ownedWeapons: ['machinegun'],
    ammoStock: {},
    zrkRocketStock: 0,
    strela10RocketStock: 0,
    selectedAmmoType: '12-7x108',
    settings: {
      sensitivity: 1.0,
      volume: 78,
      fov: 66,
      invertY: false,
      quality: 'high',
      drawDistance: 'far',
      language: 'ru',
      difficulty: 'medium'
    }
  };

  function loadProfile(storageKey = SAVE_KEY) {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return JSON.parse(JSON.stringify(defaultProfile));
      const parsed = JSON.parse(raw);
      const settings = Object.assign({}, defaultProfile.settings, parsed.settings || {});
      delete settings.salvos;
      const savedAmmoStock = parsed.ammoStock && typeof parsed.ammoStock === 'object' && !Array.isArray(parsed.ammoStock)
        ? Object.fromEntries(Object.entries(parsed.ammoStock)
          .filter(([, count]) => Number.isFinite(count) && count > 0)
          .map(([id, count]) => [id, Math.floor(count)]))
        : Object.assign({}, defaultProfile.ammoStock);
      const savedZrkRocketStock = Number.isSafeInteger(parsed.zrkRocketStock) && parsed.zrkRocketStock > 0
        ? parsed.zrkRocketStock
        : 0;
      const savedStrela10RocketStock = Number.isSafeInteger(parsed.strela10RocketStock) &&
        parsed.strela10RocketStock > 0 ? parsed.strela10RocketStock : 0;
      if (!['ru', 'ua', 'en'].includes(settings.language)) settings.language = defaultProfile.settings.language;
      if (!['easy', 'medium', 'hard', 'dangerous'].includes(settings.difficulty)) settings.difficulty = defaultProfile.settings.difficulty;
      return {
        dollars: Number.isSafeInteger(parsed.dollars) && parsed.dollars >= 0 ? parsed.dollars : 0,
        totalKills: Number.isSafeInteger(parsed.totalKills) && parsed.totalKills >= 0 ? parsed.totalKills : 0,
        owned: parsed.owned && typeof parsed.owned === 'object' ? parsed.owned : {},
        questState: parsed.questState && typeof parsed.questState === 'object' ? parsed.questState : null,
        selectedVehicle: typeof parsed.selectedVehicle === 'string' ? parsed.selectedVehicle : 'standard',
        ownedVehicles: Array.isArray(parsed.ownedVehicles) ? parsed.ownedVehicles : ['standard'],
        selectedWeapon: typeof parsed.selectedWeapon === 'string' ? parsed.selectedWeapon : 'machinegun',
        ownedWeapons: Array.isArray(parsed.ownedWeapons) ? parsed.ownedWeapons : ['machinegun'],
        ammoStock: savedAmmoStock,
        zrkRocketStock: savedZrkRocketStock,
        strela10RocketStock: savedStrela10RocketStock,
        selectedAmmoType: typeof parsed.selectedAmmoType === 'string' ? parsed.selectedAmmoType : defaultProfile.selectedAmmoType,
        settings
      };
    } catch (e) {
      return JSON.parse(JSON.stringify(defaultProfile));
    }
  }

  PVO.profile = loadProfile();
  PVO.createDefaultProfile = function () {
    return JSON.parse(JSON.stringify(defaultProfile));
  };

  const translations = {
    ru: {
      documentTitle: 'Sky Keeper — симулятор ПВО',
      loadingPercent: '{percent}%',
      menuSubtitle: 'Защита воздушного пространства',
      startMission: 'Начать смену',
      continueMission: 'Продолжить смену',
      endShift: 'Завершить смену',
      inventory: 'Магазин',
      inventoryTitle: 'МАГАЗИН',
      hangar: 'Ангар',
      hangarKicker: 'АВТОПАРК ПВО',
      garagePrevious: 'Предыдущий автомобиль',
      garageNext: 'Следующий автомобиль',
      vehicleRare: 'РЕДКАЯ ТЕХНИКА',
      vehiclePlaceholder: 'МОДЕЛЬ ГОТОВИТСЯ',
      armament: 'Вооружение',
      armamentTitle: 'ВООРУЖЕНИЕ',
      armamentKicker: 'СИСТЕМЫ ПВО',
      armamentPrevious: 'Предыдущее вооружение',
      armamentNext: 'Следующее вооружение',
      armamentFree: 'Установлено бесплатно',
      armamentSelect: 'Выбрать',
      armamentSelected: 'Выбрано',
      armamentBuy: 'Купить',
      armamentNeedFunds: 'Недостаточно денег',
      armamentUnavailable: 'Недоступно во время смены',
      armamentBuiltIn: 'ВСТРОЕНО',
      weaponMachinegunName: 'Пулемёт ДШК',
      weaponMachinegunDescription: 'Надёжное штатное вооружение для точной очереди по воздушным целям.',
      weaponMachinegun2Name: 'ЗУ-23-2',
      weaponMachinegun2Description: 'Спаренная 23-мм установка: два одновременных выстрела и лента на 200 патронов. Устанавливается на любой пикап.',
      weaponBrowningName: 'Browning M2HB',
      weaponBrowningDescription: 'Крупнокалиберный пулемёт с механическим прицелом, трассерами и мощной отдачей. Устанавливается на любой пикап.',
      weaponZrkName: 'ЗРК-2М',
      weaponZrkDescription: 'Компактная игровая ракетная установка без радара. Две ракеты запускаются по одной; цель нужно захватить в квадратном прицеле.',
      weaponStrelaBuiltInName: 'Встроенный ЗРК Стрела-10',
      weaponStrelaBuiltInDescription: 'Пусковая установка встроена в машину: четыре готовые ракеты 9М37М, захват цели в квадратном прицеле и перезарядка за 10 секунд при наличии запаса. Отдельное вооружение установить нельзя.',
      weaponStrelaBuiltInPrice: 'Входит в комплект Стрелы-10',
      zrkLockPercent: 'ЗАХВАТ {progress}%',
      zrkAimAtTarget: 'НАВЕДИТЕ НА ЦЕЛЬ',
      zrkOutOfRange: 'ЦЕЛЬ СЛИШКОМ ДАЛЕКО!',
      zrkTargetDistance: '{distance} м',
      zrkAmmoLabel: 'РАКЕТЫ',
      zrkAmmoOut: 'РАКЕТЫ ЗАКОНЧИЛИСЬ',
      zrkReloadCountdown: '{seconds}с',
      zrkReloadPrompt: 'R: ПЕРЕЗАРЯДИТЬ',
      zrkTouchReloadPrompt: 'НАЖМИТЕ ПЕРЕЗАРЯДКУ',
      zrkLaunch: 'ПУСК',
      zrkControlsHint: 'Захват: держите цель в рамке до зелёного · ЛКМ: пуск · R: перезарядка',
      zrkTouchControlsHint: 'Захват: держите цель в рамке · пуск и перезарядка: экранные кнопки',
      shopUpgrades: 'Улучшения',
      shopConsumables: 'Расходники',
      shopVehicles: 'Авто',
      vehicleBuy: 'Купить',
      vehicleFree: 'Бесплатно',
      vehicleChoose: 'Выбрать',
      vehicleChosen: 'Выбрано',
      vehicleOwned: 'Приобретено',
      vehicleSoon: 'Скоро в продаже',
      vipOwned: 'Стрела-10 разблокирована.',
      quests: 'Квесты',
      questDaily: 'Ежедневные',
      questWeekly: 'Еженедельные',
      questRefresh: 'Обновление через',
      questReward: 'Награда',
      questClaim: 'Получить',
      questClaimed: 'Получено',
      questKills: 'Сбить {goal} целей',
      questWaves: 'Дойти до волны {goal}',
      questEarnings: 'Заработать ${goal}',
      questMissions: 'Начать {goal} смен',
      questAttack: 'Сбить {goal} атакующих целей',
      ammoSelectionTitle: 'ВЫБОР БОЕПРИПАСОВ',
      ammoSelectionHint: 'Выберите тип боеприпаса для смены',
      ammoOpenShop: 'К боеприпасам',
      ammoTracer: 'Трассерные',
      ammoBuy: 'Купить',
      ammoQuantityToBuy: 'Количество к покупке: {caliber}',
      ammoTotalPrice: 'Итого: ${total}',
      ammoQuantity: 'В наличии: {count}',
      ammoStarterFree: 'Ещё {count} бесплатно на эту смену',
      ammoPriceEach: '${price} за шт.',
      ammoSelect: 'Выбрать',
      ammoSelected: 'Выбраны',
      ammoUnavailable: 'Нет в наличии',
      ammoNone: 'Боеприпасы закончились. Пополните запас в магазине.',
      ammoOutOfStock: 'Нет патронов',
      consumableCategories: 'Категории расходников',
      consumableCategoryAmmo: 'ПАТРОНЫ',
      consumableCategoryZrk: 'РАКЕТЫ ЗРК',
      zrkRocketName: 'Ракета ЗРК-2М',
      zrkRocketQuantity: 'Количество ракет к покупке',
      zrkRocketFreeNote: '2 ракеты выдаются бесплатно на каждую смену; купленные ракеты идут дополнительно.',
      strela10RocketName: 'Ракета 9М37М «Стрела-10»',
      strela10RocketFreeNote: '4 ракеты уже установлены на каждую смену; купленные ракеты идут дополнительно.',
      profile: 'Профиль',
      settings: 'Настройки',
      supportProject: 'Поддержать проект',
      supportTitle: 'Поддержка проекта ↓',
      supportDescription: 'Проект полностью разрабатывается в одиночку. Чтобы помочь его развитию — улучшать игровые системы, добавлять воздушные цели и системы ПВО, повышать реалистичность и выпускать плановые обновления почти каждый день — вы можете пожертвовать любую комфортную сумму в банку:',
      vipBuy: 'Купить',
      vipWarningTitle: 'Важно перед оплатой!',
      vipWarningText: 'Сумма и комментарий уже заполнены автоматически для выдачи вашей награды. Ничего в них не меняйте и не удаляйте, иначе оплата не привяжется к аккаунту. Просто оплатите.',
      vipWarningOk: 'ОК',
      vipWaiting: 'Подождите еще немного...',
      vipCancel: 'Отмена',
      vipActivated: 'Спасибо за покупку! Вам выдана "Стрела-10".',
      vipLoginRequired: 'Войдите в аккаунт, чтобы купить VIP.',
      vipPopupBlocked: 'Браузер заблокировал окно оплаты. Разрешите всплывающие окна и попробуйте снова.',
      vipStatusError: 'Не удалось проверить статус VIP. Попробуйте обновить страницу.',
      donate: 'Пожертвовать',
      donorListEmpty: 'Тут будут отображаться люди, которые сделали свой вклад',
      placeFirst: '1 место',
      placeSecond: '2 место',
      placeThird: '3 место',
      donorNote: 'Если вы хотите попасть в этот список, пожалуйста, указывайте свое имя или псевдоним в комментарии, когда отправляете донат в банку.',
      balance: 'Баланс',
      settingsTitle: 'НАСТРОЙКИ',
      sensitivity: 'Чувствительность мыши',
      volume: 'Громкость звука',
      fov: 'Угол обзора FOV',
      quality: 'Качество графики',
      qualityLow: 'Низкое',
      qualityMedium: 'Среднее',
      qualityHigh: 'Высокое',
      drawDistance: 'Дальность прорисовки',
      distanceNear: '800 м',
      distanceMedium: '1500 м',
      distanceFar: '2200 м',
      invertY: 'Инверсия оси Y',
      touchLayout: 'Настроить кнопки управления',
      touchLayoutTitle: 'РАСКЛАДКА КНОПОК',
      touchLayoutHint: 'Выберите режим, перетаскивайте кнопки и меняйте размер выбранной кнопки.',
      touchLayoutModesLabel: 'Режим управления',
      touchLayoutWalk: 'Пешком',
      touchLayoutVehicle: 'Автомобиль',
      touchLayoutHide: 'Скрыть панель настройки',
      touchLayoutShow: 'Показать панель настройки',
      touchLayoutSize: 'Размер',
      touchLayoutCancel: 'Отмена',
      touchLayoutReset: 'По умолчанию',
      touchLayoutSave: 'Сохранить',
      touchLayoutSaveError: 'Не удалось сохранить раскладку. Проверьте настройки браузера.',
      language: 'Язык',
      languageUa: 'Українська',
      languageRu: 'Русский',
      languageEn: 'English',
      back: 'Назад',
      profileTitle: 'ПРОФИЛЬ',
      profileKills: 'Сбито целей',
      profileBalance: 'Баланс',
      shiftEndTitle: 'Итоги смены',
      shiftEndKills: 'Сбито воздушных целей:',
      shiftEndWaves: 'Пройдено волн:',
      shiftEndAmmo: 'Потрачено патронов:',
      shiftEndEarned: 'ЗАРАБОТАНО:',
      rotatePhone: 'Поверните телефон горизонтально',
      rotatePhoneHint: 'Игра удобнее работает в альбомной ориентации',
      authKicker: 'ЗАЩИЩЁННЫЙ ДОСТУП',
      authTitle: 'ВХОД В SKY KEEPER',
      authDescription: 'Войдите или создайте аккаунт, чтобы продолжить.',
      authEmail: 'Электронная почта',
      authPassword: 'Пароль',
      authSignIn: 'Войти',
      authCreateAccount: 'Создать аккаунт',
      authNeedAccount: 'Впервые здесь? Создать аккаунт',
      authHaveAccount: 'Уже есть аккаунт? Войти',
      authGoogle: 'Продолжить с Google',
      authAnonymous: 'Войти анонимно',
      authOr: 'ИЛИ',
      authSignOut: 'Выйти из аккаунта',
      authAccountLabel: 'АККАУНТ',
      authAccountAnonymous: 'Анонимный защитник',
      authLocalServerRequired: 'Для Firebase-входа откройте игру через localhost или HTTPS, не через file://.',
      authErrorInvalidEmail: 'Введите корректный адрес электронной почты.',
      authErrorWeakPassword: 'Пароль должен содержать не менее 6 символов.',
      authErrorEmailInUse: 'Этот адрес уже зарегистрирован.',
      authErrorCredential: 'Неверная почта или пароль.',
      authErrorDomain: 'Этот домен не разрешён в Firebase Authentication.',
      authErrorProvider: 'Этот способ входа отключён в Firebase Console.',
      authErrorNetwork: 'Нет соединения с Firebase. Проверьте интернет.',
      authErrorPopup: 'Не удалось открыть окно Google. Разрешите всплывающие окна.',
      authErrorPopupClosed: 'Вход отменён.',
      authErrorRate: 'Слишком много попыток. Попробуйте позже.',
      authErrorGeneric: 'Не удалось выполнить вход. Попробуйте ещё раз.',
      authSignOutError: 'Не удалось выйти из аккаунта. Попробуйте ещё раз.',
      profileDisplayName: 'Имя в игре',
      profileSaveName: 'Сохранить имя',
      profileNameSaved: 'Имя сохранено.',
      profileNameRequired: 'Укажите имя длиной от 1 до 32 символов.',
      statWave: 'ВОЛНА',
      statKills: 'СБИТО',
      statActive: 'В ВОЗДУХЕ',
      statMissed: 'ПРОРВАЛОСЬ',
      statHealth: 'ЗДОРОВЬЕ',
      heat: 'НАГРЕВ ОРУДИЯ',
      ammo: 'ЗАЛПЫ',
      ammoCount: '{current}/{total}',
      controlsButton: 'Управление',
      controls1: 'Мышь: прицел · ЛКМ / пробел: огонь · ПКМ: зум',
      controls2: 'WASD: движение · E/F: турель · G: пикап · R: перезарядка · Esc: меню',
      controlsCaption: 'УПРАВЛЕНИЕ · ПРОБЕЛ/КНОПКА: СКРЫТЬ',
      touchControls1: 'Свайп: прицел · Огонь: удерживать',
      touchControls2: 'Стик: ходьба · Прыжок рядом · Машина: газ, тормоз; удерживайте тормоз после остановки для заднего хода · E/F: турель · R: перезарядка',
      touchFire: 'ОГОНЬ',
      touchInteract: 'Занять или покинуть турель',
      touchDriveEnter: 'Сесть за руль пикапа',
      touchDriveExit: 'Выйти из пикапа',
      touchVehicleControls: 'Управление машиной',
      touchSteering: 'Руль',
      touchAccelerate: 'ГАЗ',
      touchBrake: 'ТОРМОЗ/НАЗАД',
      touchReload: 'Перезарядка',
      touchJump: 'Прыжок',
      touchZoom: 'Удерживать для увеличения',
      touchPause: 'Пауза',
      buy: 'КУПИТЬ ${price}',
      equipped: 'УСТАНОВЛЕНО',
      difficultyTitle: 'Сложность:',
      difficultyEasy: 'Легкая',
      difficultyEasyDesc: 'Скорость воздушных целей низкая, идеально для новичков',
      difficultyMedium: 'Средняя',
      difficultyMediumDesc: 'Скорость воздушных целей заметно быстрее, подходит для опытных ребят',
      difficultyHard: 'Сложная',
      difficultyHardDesc: 'Скорость воздушных целей очень большая, это для профессионалов',
      difficultyDangerous: 'Опасная',
      difficultyDangerousDesc: 'Сложно выжить, только экстремалы возьмутся',
      waveFound: 'ВОЛНА {wave} — ОБНАРУЖЕНЫ ЦЕЛИ',
      reloadHint: 'ПЕРЕЗАРЯДКА / ОХЛАЖДЕНИЕ...',
      overheatedHint: 'ПЕРЕГРЕВ! НАЖМИТЕ [R]',
      walkingHint: 'E: занять турель',
      drivingHint: 'W/S газ · A/D руль · G выйти',
      speedometerLabel: 'Скорость',
      speedometerUnit: 'км/ч',
      vehicleEnterHint: 'G: сесть · E: турель',
      lowAmmoHint: 'МАЛО БОЕПРИПАСОВ [R]',
      interactHint: 'НАЖМИТЕ [E] ЧТОБЫ ЗАНЯТЬ МЕСТО У ПУЛЕМЁТА',
      injured: 'ВЫ РАНЕНЫ',
      deathMessage: 'Вы погибли, защищая мирное небо.',
      ammoDepletedMessage: 'У вас закончились патроны :(',
      vehicleDrownedMessage: 'Транспорт утонул.',
      deathMenu: 'В меню',
      north: 'С',
      northEast: 'СВ',
      east: 'В',
      southEast: 'ЮВ',
      south: 'Ю',
      southWest: 'ЮЗ',
      west: 'З',
      northWest: 'СЗ',
      itemBeltName: 'Доп. боезапас (+50)',
      itemBeltDesc: 'Даёт 50 дополнительных патронов выбранного типа на смену. Вместимость ленты зависит от установленного пулемёта.',
      itemBelt400Name: 'Доп. боезапас (+100)',
      itemBelt400Desc: 'Даёт 100 дополнительных патронов выбранного типа на смену. Вместимость ленты зависит от установленного пулемёта.',
      itemCoolingName: 'Усиленный кожух охлаждения',
      itemCoolingDesc: 'Снижает нагрев на 35% и ускоряет остывание стволов.',
      itemCoolingProName: 'Улучшенная система охлаждения',
      itemCoolingProDesc: 'Ещё сильнее снижает нагрев и ускоряет восстановление орудия.',
      itemOpticsName: 'Оптический модуль 3x',
      itemOpticsDesc: 'Увеличенный зум через коллиматорный прицел (ПКМ).',
      itemOptics4Name: 'Оптический модуль 4x',
      itemOptics4Desc: 'Более мощное увеличение при наведении (ПКМ).',
      itemArmorName: 'Бронепластины',
      itemArmorDesc: 'Снижают урон от попадания и уменьшают риск гибели.',
      itemStabilizerName: 'Стабилизатор орудия',
      itemStabilizerDesc: 'Уменьшает разброс пуль при стрельбе.',
      itemRapidFeedName: 'Ускоренная подача патронов',
      itemRapidFeedDesc: 'Повышает темп стрельбы примерно на 20%.'
    },
    ua: {
      documentTitle: 'Sky Keeper — симулятор ППО',
      loadingPercent: '{percent}%',
      menuSubtitle: 'Захист повітряного простору',
      startMission: 'Почати зміну',
      continueMission: 'Продовжити зміну',
      endShift: 'Завершити зміну',
      inventory: 'Магазин',
      inventoryTitle: 'МАГАЗИН',
      hangar: 'Ангар',
      hangarKicker: 'АВТОПАРК ППО',
      garagePrevious: 'Попередній автомобіль',
      garageNext: 'Наступний автомобіль',
      vehicleRare: 'РІДКІСНА ТЕХНІКА',
      vehiclePlaceholder: 'МОДЕЛЬ ГОТУЄТЬСЯ',
      armament: 'Озброєння',
      armamentTitle: 'ОЗБРОЄННЯ',
      armamentKicker: 'СИСТЕМИ ППО',
      armamentPrevious: 'Попереднє озброєння',
      armamentNext: 'Наступне озброєння',
      armamentFree: 'Встановлено безкоштовно',
      armamentSelect: 'Обрати',
      armamentSelected: 'Обрано',
      armamentBuy: 'Купити',
      armamentNeedFunds: 'Недостатньо коштів',
      armamentUnavailable: 'Недоступно під час зміни',
      armamentBuiltIn: 'ВБУДОВАНО',
      weaponMachinegunName: 'Кулемет ДШК',
      weaponMachinegunDescription: 'Надійне штатне озброєння для точних черг по повітряних цілях.',
      weaponMachinegun2Name: 'ЗУ-23-2',
      weaponMachinegun2Description: 'Спарена 23-мм установка: два одночасні постріли та стрічка на 200 набоїв. Встановлюється на будь-який пікап.',
      weaponBrowningName: 'Browning M2HB',
      weaponBrowningDescription: 'Великокаліберний кулемет із механічним прицілом, трасерами та потужною віддачею. Встановлюється на будь-який пікап.',
      weaponZrkName: 'ЗРК-2М',
      weaponZrkDescription: 'Компактна ігрова ракетна установка без радара. Дві ракети запускаються по одній; ціль потрібно захопити у квадратному прицілі.',
      weaponStrelaBuiltInName: 'Вбудований ЗРК Стріла-10',
      weaponStrelaBuiltInDescription: 'Пускова установка вбудована в машину: чотири готові ракети 9М37М, захоплення цілі у квадратному прицілі та перезаряджання за 10 секунд за наявності запасу. Окреме озброєння встановити не можна.',
      weaponStrelaBuiltInPrice: 'У комплекті зі Стрілою-10',
      zrkLockPercent: 'ЗАХОПЛЕННЯ {progress}%',
      zrkAimAtTarget: 'НАВЕДІТЬ НА ЦІЛЬ',
      zrkOutOfRange: 'ЦІЛЬ ЗАНАДТО ДАЛЕКО!',
      zrkTargetDistance: '{distance} м',
      zrkAmmoLabel: 'РАКЕТИ',
      zrkAmmoOut: 'РАКЕТИ ЗАКІНЧИЛИСЯ',
      zrkReloadCountdown: '{seconds} с',
      zrkReloadPrompt: 'R: ПЕРЕЗАРЯДИТИ',
      zrkTouchReloadPrompt: 'НАТИСНІТЬ ПЕРЕЗАРЯДЖАННЯ',
      zrkLaunch: 'ПУСК',
      zrkControlsHint: 'Захоплення: тримайте ціль у рамці до зеленого · ЛКМ: пуск · R: перезаряджання',
      zrkTouchControlsHint: 'Захоплення: тримайте ціль у рамці · пуск і перезаряджання: кнопки на екрані',
      shopUpgrades: 'Поліпшення',
      shopConsumables: 'Витратні матеріали',
      shopVehicles: 'Авто',
      vehicleBuy: 'Купити',
      vehicleFree: 'Безкоштовно',
      vehicleChoose: 'Обрати',
      vehicleChosen: 'Обрано',
      vehicleOwned: 'Придбано',
      vehicleSoon: 'Невдовзі у продажі',
      vipOwned: 'Стрілу-10 розблоковано.',
      quests: 'Завдання',
      questDaily: 'Щоденні',
      questWeekly: 'Щотижневі',
      questRefresh: 'Оновлення через',
      questReward: 'Нагорода',
      questClaim: 'Отримати',
      questClaimed: 'Отримано',
      questKills: 'Збити {goal} цілей',
      questWaves: 'Дійти до хвилі {goal}',
      questEarnings: 'Заробити ${goal}',
      questMissions: 'Почати {goal} змін',
      questAttack: 'Збити {goal} цілей, що атакують',
      ammoSelectionTitle: 'ВИБІР БОЄПРИПАСІВ',
      ammoSelectionHint: 'Оберіть тип боєприпасів для зміни',
      ammoOpenShop: 'До боєприпасів',
      ammoTracer: 'Трасерні',
      ammoBuy: 'Купити',
      ammoQuantityToBuy: 'Кількість до купівлі: {caliber}',
      ammoTotalPrice: 'Разом: ${total}',
      ammoQuantity: 'У наявності: {count}',
      ammoStarterFree: 'Ще {count} безкоштовно на цю зміну',
      ammoPriceEach: '${price} за шт.',
      ammoSelect: 'Обрати',
      ammoSelected: 'Обрано',
      ammoUnavailable: 'Немає в наявності',
      ammoNone: 'Боєприпаси закінчилися. Поповніть запас у магазині.',
      ammoOutOfStock: 'Немає набоїв',
      consumableCategories: 'Категорії витратних матеріалів',
      consumableCategoryAmmo: 'НАБОЇ',
      consumableCategoryZrk: 'РАКЕТИ ЗРК',
      zrkRocketName: 'Ракета ЗРК-2М',
      zrkRocketQuantity: 'Кількість ракет до купівлі',
      zrkRocketFreeNote: '2 ракети надаються безкоштовно на кожну зміну; придбані ракети додаються зверху.',
      strela10RocketName: 'Ракета 9М37М «Стріла-10»',
      strela10RocketFreeNote: '4 ракети вже встановлені на кожну зміну; придбані ракети додаються зверху.',
      profile: 'Профіль',
      settings: 'Налаштування',
      supportProject: 'Підтримати проєкт',
      supportTitle: 'Підтримка проєкту ↓',
      supportDescription: 'Проєкт повністю розробляється самостійно. Щоб допомогти його розвитку — покращувати ігрові системи, додавати повітряні цілі та системи ППО, підвищувати реалістичність і випускати планові оновлення майже щодня — ви можете пожертвувати будь-яку комфортну суму в банку:',
      vipBuy: 'Купити',
      vipWarningTitle: 'Важливо перед оплатою!',
      vipWarningText: 'Сума й коментар уже заполнені автоматично для видачі вашої нагороди. Нічого не змінюйте і не видаляйте, інакше оплату не привʼяжеться до акаунта. Просто оплатіть.',
      vipWarningOk: 'ОК',
      vipWaiting: 'Зачекайте ще трохи...',
      vipCancel: 'Скасувати',
      vipActivated: 'Дякуємо за покупку! Вам видано "Стріла-10".',
      vipLoginRequired: 'Увійдіть в акаунт, щоб придбати VIP.',
      vipPopupBlocked: 'Браузер заблокував вікно оплати. Дозвольте спливні вікна й спробуйте ще раз.',
      vipStatusError: 'Не вдалося перевірити статус VIP. Спробуйте оновити сторінку.',
      donate: 'Зробити внесок',
      donorListEmpty: 'Тут відображатимуться люди, які зробили свій внесок',
      placeFirst: '1 місце',
      placeSecond: '2 місце',
      placeThird: '3 місце',
      donorNote: 'Якщо ви хочете потрапити до цього списку, будь ласка, вкажіть своє ім’я або псевдонім у коментарі під час переказу донату на банку.',
      balance: 'Баланс',
      settingsTitle: 'НАЛАШТУВАННЯ',
      sensitivity: 'Чутливість миші',
      volume: 'Гучність звуку',
      fov: 'Кут огляду FOV',
      quality: 'Якість графіки',
      qualityLow: 'Низька',
      qualityMedium: 'Середня',
      qualityHigh: 'Висока',
      drawDistance: 'Дальність промальовування',
      distanceNear: '800 м',
      distanceMedium: '1500 м',
      distanceFar: '2200 м',
      invertY: 'Інверсія осі Y',
      touchLayout: 'Налаштувати кнопки керування',
      touchLayoutTitle: 'РОЗТАШУВАННЯ КНОПОК',
      touchLayoutHint: 'Виберіть режим, перетягуйте кнопки та змінюйте розмір вибраної кнопки.',
      touchLayoutModesLabel: 'Режим керування',
      touchLayoutWalk: 'Пішки',
      touchLayoutVehicle: 'Автомобіль',
      touchLayoutHide: 'Сховати панель налаштування',
      touchLayoutShow: 'Показати панель налаштування',
      touchLayoutSize: 'Розмір',
      touchLayoutCancel: 'Скасувати',
      touchLayoutReset: 'За замовчуванням',
      touchLayoutSave: 'Зберегти',
      touchLayoutSaveError: 'Не вдалося зберегти розташування. Перевірте налаштування браузера.',
      language: 'Мова',
      languageUa: 'Українська',
      languageRu: 'Російська',
      languageEn: 'Англійська',
      back: 'Назад',
      profileTitle: 'ПРОФІЛЬ',
      profileKills: 'Збито цілей',
      profileBalance: 'Баланс',

      shiftEndTitle: 'Підсумки зміни',
      shiftEndKills: 'Збито повітряних цілей:',
      shiftEndWaves: 'Пройдено хвиль:',
      shiftEndAmmo: 'Витрачено набоїв:',
      shiftEndEarned: 'ЗАРОБЛЕНО:',
      rotatePhone: 'Поверніть телефон горизонтально',
      rotatePhoneHint: 'Гра зручніша в альбомній орієнтації',
      authKicker: 'ЗАХИЩЕНИЙ ДОСТУП',
      authTitle: 'ВХІД У SKY KEEPER',
      authDescription: 'Увійдіть або створіть акаунт, щоб продовжити.',
      authEmail: 'Електронна пошта',
      authPassword: 'Пароль',
      authSignIn: 'Увійти',
      authCreateAccount: 'Створити акаунт',
      authNeedAccount: 'Вперше тут? Створити акаунт',
      authHaveAccount: 'Вже маєте акаунт? Увійти',
      authGoogle: 'Продовжити з Google',
      authAnonymous: 'Увійти анонімно',
      authOr: 'АБО',
      authSignOut: 'Вийти з акаунта',
      authAccountLabel: 'ОБЛІКОВИЙ ЗАПИС',
      authAccountAnonymous: 'Анонімний захисник',
      authLocalServerRequired: 'Для входу через Firebase відкрийте гру через localhost або HTTPS, а не через file://.',
      authErrorInvalidEmail: 'Введіть коректну адресу електронної пошти.',
      authErrorWeakPassword: 'Пароль має містити щонайменше 6 символів.',
      authErrorEmailInUse: 'Цю адресу вже зареєстровано.',
      authErrorCredential: 'Неправильна пошта або пароль.',
      authErrorDomain: 'Цей домен не дозволений у Firebase Authentication.',
      authErrorProvider: 'Цей спосіб входу вимкнений у Firebase Console.',
      authErrorNetwork: 'Немає з’єднання з Firebase. Перевірте інтернет.',
      authErrorPopup: 'Не вдалося відкрити вікно Google. Дозвольте спливні вікна.',
      authErrorPopupClosed: 'Вхід скасовано.',
      authErrorRate: 'Забагато спроб. Спробуйте пізніше.',
      authErrorGeneric: 'Не вдалося увійти. Спробуйте ще раз.',
      authSignOutError: 'Не вдалося вийти з акаунта. Спробуйте ще раз.',
      profileDisplayName: 'Ім’я у грі',
      profileSaveName: 'Зберегти ім’я',
      profileNameSaved: 'Ім’я збережено.',
      profileNameRequired: 'Вкажіть ім’я довжиною від 1 до 32 символів.',
      statWave: 'ХВИЛЯ',
      statKills: 'ЗБИТО',
      statActive: 'У ПОВІТРІ',
      statMissed: 'ПРОРВАЛИСЯ',
      statHealth: 'ЗДОРОВ’Я',
      heat: 'НАГРІВ ЗБРОЇ',
      ammo: 'ЗАЛПИ',
      ammoCount: '{current}/{total}',
      controlsButton: 'Керування',
      controls1: 'Миша: приціл · ЛКМ / пробіл: вогонь · ПКМ: зум',
      controls2: 'WASD: рух · E/F: турель · G: пікап · R: перезаряджання · Esc: меню',
      controlsCaption: 'КЕРУВАННЯ · ПРОБІЛ/КНОПКА: СХОВАТИ',
      touchControls1: 'Свайп: приціл · Вогонь: утримуйте',
      touchControls2: 'Джойстик: рух · Стрибок поруч · Авто: газ, гальмо; утримуйте гальмо після зупинки для заднього ходу · E/F: турель · R: перезаряджання',
      touchFire: 'ВОГОНЬ',
      touchInteract: 'Зайняти або залишити турель',
      touchDriveEnter: 'Сісти за кермо пікапа',
      touchDriveExit: 'Вийти з пікапа',
      touchVehicleControls: 'Керування машиною',
      touchSteering: 'Кермо',
      touchAccelerate: 'ГАЗ',
      touchBrake: 'ГАЛЬМО/НАЗАД',
      touchReload: 'Перезаряджання',
      touchJump: 'Стрибок',
      touchZoom: 'Утримувати для збільшення',
      touchPause: 'Пауза',
      buy: 'КУПИТИ ${price}',
      equipped: 'ВСТАНОВЛЕНО',
      difficultyTitle: 'Складність:',
      difficultyEasy: 'Легка',
      difficultyEasyDesc: 'Швидкість повітряних цілей низька, ідеально для новачків',
      difficultyMedium: 'Середня',
      difficultyMediumDesc: 'Швидкість повітряних цілей помітно вища, підходить для досвідчених',
      difficultyHard: 'Складна',
      difficultyHardDesc: 'Швидкість повітряних цілей дуже висока, це для професіоналів',
      difficultyDangerous: 'Небезпечна',
      difficultyDangerousDesc: 'Вижити складно, лише екстремали наважаться',
      waveFound: 'ХВИЛЯ {wave} — ВИЯВЛЕНО ЦІЛІ',
      reloadHint: 'ПЕРЕЗАРЯДЖАННЯ / ОХОЛОДЖЕННЯ...',
      overheatedHint: 'ПЕРЕГРІВ! НАТИСНІТЬ [R]',
      walkingHint: 'E: зайняти турель',
      drivingHint: 'W/S газ · A/D кермо · G вийти',
      speedometerLabel: 'Швидкість',
      speedometerUnit: 'км/год',
      vehicleEnterHint: 'G: сісти · E: турель',
      lowAmmoHint: 'МАЛО БОЄПРИПАСІВ [R]',
      interactHint: 'НАТИСНІТЬ [E], ЩОБ ЗАЙНЯТИ МІСЦЕ БІЛЯ КУЛЕМЕТА',
      injured: 'ВАС ПОРАНЕНО',
      deathMessage: 'Ви загинули, захищаючи мирне небо.',
      ammoDepletedMessage: 'У вас закінчилися набої :(',
      vehicleDrownedMessage: 'Транспорт потонув.',
      deathMenu: 'До меню',
      north: 'Пн',
      northEast: 'ПнСх',
      east: 'Сх',
      southEast: 'ПдСх',
      south: 'Пд',
      southWest: 'ПдЗх',
      west: 'Зх',
      northWest: 'ПнЗх',
      itemBeltName: 'Додатковий боєзапас (+50)',
      itemBeltDesc: 'Дає 50 додаткових набоїв обраного типу на зміну. Місткість стрічки залежить від установленого кулемета.',
      itemBelt400Name: 'Додатковий боєзапас (+100)',
      itemBelt400Desc: 'Дає 100 додаткових набоїв обраного типу на зміну. Місткість стрічки залежить від установленого кулемета.',
      itemCoolingName: 'Посилений кожух охолодження',
      itemCoolingDesc: 'Зменшує нагрів на 35% і прискорює охолодження стволів.',
      itemCoolingProName: 'Покращена система охолодження',
      itemCoolingProDesc: 'Ще сильніше зменшує нагрів і прискорює охолодження зброї.',
      itemOpticsName: 'Оптичний модуль 3x',
      itemOpticsDesc: 'Збільшення через коліматорний приціл (ПКМ).',
      itemOptics4Name: 'Оптичний модуль 4x',
      itemOptics4Desc: 'Потужніше збільшення під час прицілювання (ПКМ).',
      itemArmorName: 'Бронепластини',
      itemArmorDesc: 'Зменшують шкоду від влучання та ризик загибелі.',
      itemStabilizerName: 'Стабілізатор зброї',
      itemStabilizerDesc: 'Зменшує розкид куль під час стрільби.',
      itemRapidFeedName: 'Прискорена подача набоїв',
      itemRapidFeedDesc: 'Підвищує темп стрільби приблизно на 20%.'
    },
    en: {
      documentTitle: 'Sky Keeper — Air Defense Simulator',
      loadingPercent: '{percent}%',
      menuSubtitle: 'Defend the skies',
      startMission: 'Start mission',
      continueMission: 'Continue mission',
      endShift: 'End shift',
      inventory: 'Shop',
      inventoryTitle: 'SHOP',
      hangar: 'Hangar',
      hangarKicker: 'AIR DEFENSE MOTOR POOL',
      garagePrevious: 'Previous vehicle',
      garageNext: 'Next vehicle',
      vehicleRare: 'RARE VEHICLE',
      vehiclePlaceholder: 'MODEL IN DEVELOPMENT',
      armament: 'Armament',
      armamentTitle: 'ARMAMENT',
      armamentKicker: 'AIR DEFENSE SYSTEMS',
      armamentPrevious: 'Previous weapon',
      armamentNext: 'Next weapon',
      armamentFree: 'Included',
      armamentSelect: 'Equip',
      armamentSelected: 'Selected',
      armamentBuy: 'Purchase',
      armamentNeedFunds: 'Not enough funds',
      armamentUnavailable: 'Unavailable during a shift',
      armamentBuiltIn: 'BUILT IN',
      weaponMachinegunName: 'DShK machine gun',
      weaponMachinegunDescription: 'Standard weapon for controlled bursts against airborne targets.',
      weaponMachinegun2Name: 'ZU-23-2',
      weaponMachinegun2Description: 'Twin 23 mm mount with simultaneous shots and a 200-round belt. Fits any pickup.',
      weaponBrowningName: 'Browning M2HB',
      weaponBrowningDescription: 'A heavy machine gun with an aiming sight, tracers, and strong recoil. Fits any pickup.',
      weaponZrkName: 'ZRK-2M',
      weaponZrkDescription: 'Compact arcade launcher without radar. Two rockets fire one at a time after a target locks inside the square sight.',
      weaponStrelaBuiltInName: 'Built-in Strela-10 SAM',
      weaponStrelaBuiltInDescription: 'The launcher is built into the vehicle: four ready 9M37M missiles, square-sight target lock, and a 10-second reload when reserve missiles are available. Separate weapons cannot be installed.',
      weaponStrelaBuiltInPrice: 'Included with Strela-10',
      zrkLockPercent: 'LOCK {progress}%',
      zrkAimAtTarget: 'AIM AT TARGET',
      zrkOutOfRange: 'TARGET TOO FAR!',
      zrkTargetDistance: '{distance} m',
      zrkAmmoLabel: 'ROCKETS',
      zrkAmmoOut: 'OUT OF ROCKETS',
      zrkReloadCountdown: '{seconds}s',
      zrkReloadPrompt: 'R: RELOAD',
      zrkTouchReloadPrompt: 'TAP RELOAD',
      zrkLaunch: 'LAUNCH',
      zrkControlsHint: 'Lock: hold target in square until green · LMB: launch · R: reload',
      zrkTouchControlsHint: 'Lock: hold target in square · launch and reload: on-screen buttons',
      shopUpgrades: 'Upgrades',
      shopConsumables: 'Supplies',
      shopVehicles: 'Vehicles',
      vehicleBuy: 'Buy',
      vehicleFree: 'Free',
      vehicleChoose: 'Select',
      vehicleChosen: 'Selected',
      vehicleOwned: 'Owned',
      vehicleSoon: 'Coming soon',
      vipOwned: 'Strela-10 unlocked.',
      quests: 'Quests',
      questDaily: 'Daily',
      questWeekly: 'Weekly',
      questRefresh: 'Resets in',
      questReward: 'Reward',
      questClaim: 'Claim',
      questClaimed: 'Claimed',
      questKills: 'Destroy {goal} targets',
      questWaves: 'Reach wave {goal}',
      questEarnings: 'Earn ${goal}',
      questMissions: 'Start {goal} shifts',
      questAttack: 'Destroy {goal} attacking targets',
      ammoSelectionTitle: 'SELECT AMMUNITION',
      ammoSelectionHint: 'Choose ammunition for this shift',
      ammoOpenShop: 'Open ammunition shop',
      ammoTracer: 'Tracer',
      ammoBuy: 'Buy',
      ammoQuantityToBuy: 'Quantity to buy: {caliber}',
      ammoTotalPrice: 'Total: ${total}',
      ammoQuantity: 'In stock: {count}',
      ammoStarterFree: 'Plus {count} free for this shift',
      ammoPriceEach: '${price} each',
      ammoSelect: 'Select',
      ammoSelected: 'Selected',
      ammoUnavailable: 'Out of stock',
      ammoNone: 'No ammunition left. Restock in the shop.',
      ammoOutOfStock: 'Out of ammo',
      consumableCategories: 'Consumable categories',
      consumableCategoryAmmo: 'AMMUNITION',
      consumableCategoryZrk: 'ZRK ROCKETS',
      zrkRocketName: 'ZRK-2M rocket',
      zrkRocketQuantity: 'Rocket quantity to buy',
      zrkRocketFreeNote: '2 rockets are supplied free each shift; purchased rockets are extra.',
      strela10RocketName: '9M37M Strela-10 missile',
      strela10RocketFreeNote: 'Four missiles are loaded for each shift; purchased missiles are extra.',
      profile: 'Profile',
      settings: 'Settings',
      supportProject: 'Support project',
      supportTitle: 'Support the project ↓',
      supportDescription: 'This project is developed entirely by one person. To help it grow—with gameplay improvements, new aerial targets and air-defense systems, greater realism, and planned updates almost every day—you can donate any amount you are comfortable with to the jar:',
      vipBuy: 'Buy',
      vipWarningTitle: 'Important before payment!',
      vipWarningText: 'The amount and comment are filled automatically for your reward. Do not change or delete them, or the payment will not be linked to your account. Just complete the payment.',
      vipWarningOk: 'OK',
      vipWaiting: 'Please wait a little longer...',
      vipCancel: 'Cancel',
      vipActivated: 'Thanks for your purchase! You received "Strela-10".',
      vipLoginRequired: 'Sign in to purchase VIP.',
      vipPopupBlocked: 'Your browser blocked the payment window. Allow pop-ups and try again.',
      vipStatusError: 'Could not check VIP status. Please refresh the page.',
      donate: 'Donate',
      donorListEmpty: 'This is where people who have supported the project will be featured',
      placeFirst: '1st place',
      placeSecond: '2nd place',
      placeThird: '3rd place',
      donorNote: 'To be included on this list, please add your name or nickname in the comment when donating to the jar.',
      balance: 'Balance',
      settingsTitle: 'SETTINGS',
      sensitivity: 'Mouse sensitivity',
      volume: 'Volume',
      fov: 'Field of view',
      quality: 'Graphics quality',
      qualityLow: 'Low',
      qualityMedium: 'Medium',
      qualityHigh: 'High',
      drawDistance: 'Draw distance',
      distanceNear: '800 m',
      distanceMedium: '1500 m',
      distanceFar: '2200 m',
      invertY: 'Invert Y axis',
      touchLayout: 'Customize touch controls',
      touchLayoutTitle: 'TOUCH CONTROL LAYOUT',
      touchLayoutHint: 'Choose a mode, drag buttons to move them, and resize the selected button.',
      touchLayoutModesLabel: 'Control mode',
      touchLayoutWalk: 'On foot',
      touchLayoutVehicle: 'Vehicle',
      touchLayoutHide: 'Hide layout panel',
      touchLayoutShow: 'Show layout panel',
      touchLayoutSize: 'Size',
      touchLayoutCancel: 'Cancel',
      touchLayoutReset: 'Reset',
      touchLayoutSave: 'Save',
      touchLayoutSaveError: 'Could not save the layout. Check your browser settings.',
      language: 'Language',
      languageUa: 'Ukrainian',
      languageRu: 'Russian',
      languageEn: 'English',
      back: 'Back',
      profileTitle: 'PROFILE',
      profileKills: 'Targets destroyed',
      profileBalance: 'Balance',
      shiftEndTitle: 'Shift results',
      shiftEndKills: 'Air targets destroyed:',
      shiftEndWaves: 'Waves completed:',
      shiftEndAmmo: 'Rounds fired:',
      shiftEndEarned: 'EARNED:',
      rotatePhone: 'Rotate your phone to landscape',
      rotatePhoneHint: 'The game is easier to play in landscape orientation',
      authKicker: 'SECURE ACCESS',
      authTitle: 'SIGN IN TO SKY KEEPER',
      authDescription: 'Sign in or create an account to continue.',
      authEmail: 'Email address',
      authPassword: 'Password',
      authSignIn: 'Sign in',
      authCreateAccount: 'Create account',
      authNeedAccount: 'New here? Create an account',
      authHaveAccount: 'Already have an account? Sign in',
      authGoogle: 'Continue with Google',
      authAnonymous: 'Continue anonymously',
      authOr: 'OR',
      authSignOut: 'Sign out',
      authAccountLabel: 'ACCOUNT',
      authAccountAnonymous: 'Anonymous defender',
      authLocalServerRequired: 'For Firebase sign-in, open the game through localhost or HTTPS, not file://.',
      authErrorInvalidEmail: 'Enter a valid email address.',
      authErrorWeakPassword: 'Password must be at least 6 characters.',
      authErrorEmailInUse: 'This email is already registered.',
      authErrorCredential: 'Incorrect email or password.',
      authErrorDomain: 'This domain is not authorized in Firebase Authentication.',
      authErrorProvider: 'This sign-in method is disabled in Firebase Console.',
      authErrorNetwork: 'Could not connect to Firebase. Check your internet connection.',
      authErrorPopup: 'Could not open the Google sign-in window. Allow pop-ups.',
      authErrorPopupClosed: 'Sign-in was cancelled.',
      authErrorRate: 'Too many attempts. Try again later.',
      authErrorGeneric: 'Could not sign in. Please try again.',
      authSignOutError: 'Could not sign out. Please try again.',
      profileDisplayName: 'In-game name',
      profileSaveName: 'Save name',
      profileNameSaved: 'Name saved.',
      profileNameRequired: 'Enter a name between 1 and 32 characters.',
      statWave: 'WAVE',
      statKills: 'DESTROYED',
      statActive: 'AIRBORNE',
      statMissed: 'GOT THROUGH',
      statHealth: 'HEALTH',
      heat: 'WEAPON HEAT',
      ammo: 'SALVOS',
      ammoCount: '{current}/{total}',
      controlsButton: 'Controls',
      controls1: 'Mouse: aim · LMB / Space: fire · RMB: zoom',
      controls2: 'WASD: move · E/F: turret · G: pickup · R: reload · Esc: menu',
      controlsCaption: 'CONTROLS · SPACE/BUTTON: HIDE',
      touchControls1: 'Swipe: aim · Fire: hold',
      touchControls2: 'Stick: move · Jump nearby · Vehicle: gas, brake; hold brake at a stop to reverse · E/F: turret · R: reload',
      touchFire: 'FIRE',
      touchInteract: 'Mount or leave turret',
      touchDriveEnter: 'Enter the pickup',
      touchDriveExit: 'Exit the pickup',
      touchVehicleControls: 'Vehicle controls',
      touchSteering: 'Steering wheel',
      touchAccelerate: 'GAS',
      touchBrake: 'BRAKE/REV',
      touchReload: 'Reload',
      touchJump: 'Jump',
      touchZoom: 'Hold to zoom',
      touchPause: 'Pause',
      buy: 'BUY ${price}',
      equipped: 'EQUIPPED',
      difficultyTitle: 'Difficulty:',
      difficultyEasy: 'Easy',
      difficultyEasyDesc: 'Air targets move slowly, ideal for beginners',
      difficultyMedium: 'Medium',
      difficultyMediumDesc: 'Air targets are noticeably faster, suited to experienced players',
      difficultyHard: 'Hard',
      difficultyHardDesc: 'Air targets are very fast; intended for professionals',
      difficultyDangerous: 'Dangerous',
      difficultyDangerousDesc: 'Survival is difficult; only daredevils should try',
      waveFound: 'WAVE {wave} — TARGETS DETECTED',
      reloadHint: 'RELOADING / COOLING...',
      overheatedHint: 'OVERHEATED! PRESS [R]',
      walkingHint: 'E: mount turret',
      drivingHint: 'W/S gas · A/D steer · G exit',
      speedometerLabel: 'Speed',
      speedometerUnit: 'km/h',
      vehicleEnterHint: 'G: drive · E: turret',
      lowAmmoHint: 'LOW AMMO [R]',
      interactHint: 'PRESS [E] TO TAKE THE GUNNER POSITION',
      injured: 'YOU ARE WOUNDED',
      deathMessage: 'You died defending peaceful skies.',
      ammoDepletedMessage: 'You are out of ammunition :(',
      vehicleDrownedMessage: 'The vehicle sank.',
      deathMenu: 'Main menu',
      north: 'N',
      northEast: 'NE',
      east: 'E',
      southEast: 'SE',
      south: 'S',
      southWest: 'SW',
      west: 'W',
      northWest: 'NW',
      itemBeltName: 'Extra ammunition (+50)',
      itemBeltDesc: 'Adds 50 rounds of the selected type per shift. Magazine capacity depends on the equipped machine gun.',
      itemBelt400Name: 'Extra ammunition (+100)',
      itemBelt400Desc: 'Adds 100 rounds of the selected type per shift. Magazine capacity depends on the equipped machine gun.',
      itemCoolingName: 'Enhanced cooling jacket',
      itemCoolingDesc: 'Reduces heat by 35% and cools the barrels faster.',
      itemCoolingProName: 'Advanced cooling system',
      itemCoolingProDesc: 'Further reduces heat and cools the weapon faster.',
      itemOpticsName: '3x optical module',
      itemOpticsDesc: 'Increased zoom through the reflex sight (RMB).',
      itemOptics4Name: '4x optical module',
      itemOptics4Desc: 'Higher magnification while aiming (RMB).',
      itemArmorName: 'Armor plates',
      itemArmorDesc: 'Reduce incoming damage and the chance of dying.',
      itemStabilizerName: 'Weapon stabilizer',
      itemStabilizerDesc: 'Reduces bullet spread while firing.',
      itemRapidFeedName: 'Rapid feed mechanism',
      itemRapidFeedDesc: 'Increases the rate of fire by about 20%.'
    }
  };

  PVO.t = function (key, values) {
    const language = PVO.profile.settings.language;
    const dictionary = translations[language] || translations.ru;
    let text = dictionary[key] || translations.ru[key] || key;
    if (values) {
      text = text.replace(/\{(\w+)\}/g, (match, name) =>
        Object.prototype.hasOwnProperty.call(values, name) ? values[name] : match
      );
    }
    return text;
  };

  PVO.applyLanguage = function () {
    const language = translations[PVO.profile.settings.language] ? PVO.profile.settings.language : 'ru';
    PVO.profile.settings.language = language;
    document.documentElement.lang = language === 'ua' ? 'uk' : language;
    document.title = PVO.t('documentTitle');
    document.querySelectorAll('[data-i18n]').forEach(element => {
      element.textContent = element.dataset.i18n === 'loadingPercent'
        ? PVO.t('loadingPercent', { percent: 0 })
        : PVO.t(element.dataset.i18n);
    });
    document.querySelectorAll('[data-i18n-aria-label]').forEach(element => {
      element.setAttribute('aria-label', PVO.t(element.dataset.i18nAriaLabel));
    });
    document.querySelectorAll('.language-option').forEach(button => {
      const selected = button.dataset.language === language;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', selected ? 'true' : 'false');
      const labelKey = { ua: 'languageUa', ru: 'languageRu', en: 'languageEn' }[button.dataset.language];
      button.setAttribute('aria-label', PVO.t(labelKey));
      button.setAttribute('title', PVO.t(labelKey));
    });
    if (PVO.ui && PVO.ui.refreshLanguage) PVO.ui.refreshLanguage();
    if (PVO.auth && PVO.auth.refreshLanguage) PVO.auth.refreshLanguage();
  };

  let activeProfileStorageKey = SAVE_KEY;

  PVO.saveProfileLocally = function () {
    try {
      if (!activeProfileStorageKey) return;
      const serializedProfile = JSON.stringify(PVO.profile);
      localStorage.setItem(activeProfileStorageKey, serializedProfile);
    } catch (error) {
      console.error('Could not save Sky Keeper profile locally:', error);
    }
  };
  PVO.saveProfileForUid = PVO.saveProfileLocally;
  PVO.saveProfile = PVO.saveProfileLocally;

  PVO.activateProfileForUid = function (uid) {
    if (!uid) return;
    const scopedKey = `${SAVE_KEY}:${uid}`;
    const scopedRaw = localStorage.getItem(scopedKey);
    if (scopedRaw) {
      PVO.profile = loadProfile(scopedKey);
    } else {
      PVO.profile = PVO.createDefaultProfile();
    }
    activeProfileStorageKey = scopedKey;
    PVO.saveProfileLocally();
  };
  PVO.deactivateProfileForUid = function () {
    activeProfileStorageKey = null;
  };

  PVO.KILL_REWARDS = { standard: 250, attack: 300 };
  PVO.ZRK_FREE_MISSION_ROCKETS = 2;
  PVO.STRELA10_FREE_MISSION_ROCKETS = 4;
  PVO.ZRK_MAX_LOCK_RANGE = 450;
  PVO.STRELA10_MAX_LOCK_RANGE = 550;
  PVO.ZRK_HIT_CHANCE = 0.82;
  PVO.BROWNING_M2_PRICE = 3500;
  PVO.ZRK_WEAPON_PRICE = 5000;
  PVO.ZU23_WEAPON_PRICE = 15000;

  PVO.ZRK_ROCKET_PRICE = Math.ceil(
    Math.max(PVO.KILL_REWARDS.standard, PVO.KILL_REWARDS.attack) * PVO.ZRK_HIT_CHANCE * 1.3 / 50
  ) * 50;
  PVO.STRELA10_ROCKET_PRICE = PVO.ZRK_ROCKET_PRICE;
  PVO.getRocketSystem = function (vehicleId) {
    const strela10 = (vehicleId || PVO.profile.selectedVehicle) === 'strela10';
    return strela10
      ? {
        stockKey: 'strela10RocketStock',
        nameKey: 'strela10RocketName',
        freeNoteKey: 'strela10RocketFreeNote',
        price: PVO.STRELA10_ROCKET_PRICE,
        freeMissionRockets: PVO.STRELA10_FREE_MISSION_ROCKETS
      }
      : {
        stockKey: 'zrkRocketStock',
        nameKey: 'zrkRocketName',
        freeNoteKey: 'zrkRocketFreeNote',
        price: PVO.ZRK_ROCKET_PRICE,
        freeMissionRockets: PVO.ZRK_FREE_MISSION_ROCKETS
      };
  };
  PVO.INVENTORY_ITEMS = [
    { id: 'belt300', icon: 'fa-boxes-stacked', nameKey: 'itemBeltName', descKey: 'itemBeltDesc', price: 2500 },
    { id: 'belt400', icon: 'fa-boxes-stacked', nameKey: 'itemBelt400Name', descKey: 'itemBelt400Desc', price: 4500 },
    { id: 'cooling', icon: 'fa-snowflake', nameKey: 'itemCoolingName', descKey: 'itemCoolingDesc', price: 3500 },
    { id: 'coolingPro', icon: 'fa-fan', nameKey: 'itemCoolingProName', descKey: 'itemCoolingProDesc', price: 4500 },
    { id: 'optics', icon: 'fa-binoculars', nameKey: 'itemOpticsName', descKey: 'itemOpticsDesc', price: 3000 },
    { id: 'optics4', icon: 'fa-eye', nameKey: 'itemOptics4Name', descKey: 'itemOptics4Desc', price: 6500 },
    { id: 'armor', icon: 'fa-shield-halved', nameKey: 'itemArmorName', descKey: 'itemArmorDesc', price: 4500 },
    { id: 'stabilizer', icon: 'fa-crosshairs', nameKey: 'itemStabilizerName', descKey: 'itemStabilizerDesc', price: 4500 },
    { id: 'rapidFeed', icon: 'fa-forward-fast', nameKey: 'itemRapidFeedName', descKey: 'itemRapidFeedDesc', price: 6500 }
  ];
  PVO.VIP_PRICE_UAH = 30;
  PVO.VEHICLES = [
    {
      id: 'standard',
      name: { ru: 'Тактический пикап', ua: 'Тактичний пікап', en: 'Tactical pickup' },
      description: {
        ru: 'Лёгкий тактический пикап с пулемётом ДШК. Быстро занимает позицию и позволяет вести огонь по воздушным целям.',
        ua: 'Легкий тактичний пікап із кулеметом ДШК. Швидко займає позицію та дозволяє вести вогонь по повітряних цілях.',
        en: 'A light tactical pickup with a DShK machine gun. Quickly takes position and engages airborne targets.'
      },
      price: 0, model: 'standard', preview: true
    },
    {
      id: 'armored',
      name: { ru: 'Бронепикап', ua: 'Броньований пікап', en: 'Armored pickup' },
      description: {
        ru: 'Защищённый пикап с усиленной бронёй и пулемётной установкой. Надёжный выбор для напряжённых смен.',
        ua: 'Захищений пікап із посиленою бронею та кулеметною установкою. Надійний вибір для напружених змін.',
        en: 'A protected pickup with reinforced armor and a mounted machine gun. A dependable choice for tough shifts.'
      },
      price: 12000, model: 'alternate', preview: true
    },
    {
      id: 'landtrek',
      name: { ru: 'Peugeot Landtrek', ua: 'Peugeot Landtrek', en: 'Peugeot Landtrek' },
      description: {
        ru: 'Детализированный пикап Landtrek с пулемётной установкой и открывающимся задним бортом.',
        ua: 'Деталізований пікап Landtrek із кулеметною установкою та заднім бортом, що відкривається.',
        en: 'A detailed Landtrek pickup with a mounted machine gun and an opening tailgate.'
      },
      price: 56600, model: 'landtrek', preview: true
    },
    {
      id: 'strela10',
      name: { ru: 'Стрела-10', ua: 'Стріла-10', en: 'Strela-10' },
      description: {
        ru: 'Маневренный гусеничный комплекс с 4 готовыми к пуску ракетами. Идеально сбивает быстрые цели на малой высоте без лишнего шума. Компактный, надежный и отличный выбор для мобильной обороны.',
        ua: 'Маневрений гусеничний комплекс із 4 готовими до пуску ракетами. Ідеально збиває швидкі цілі на малій висоті без зайвого шуму. Компактний, надійний і чудовий вибір для мобільної оборони.',
        en: 'A maneuverable tracked system with 4 ready-to-launch missiles. Ideal for quietly intercepting fast, low-altitude targets. Compact, reliable, and an excellent choice for mobile defense.'
      },
      price: 0, priceUah: PVO.VIP_PRICE_UAH, model: 'strela10', preview: true,
      vipProduct: true, rare: true
    }
  ];
  const ammunitionTypes = [
    { id: '12-7x99', caliber: '12,7×99 мм (.50 BMG)', price: 12, hitsToDestroy: 5, iconColor: '#ff9f1c' },
    { id: '12-7x108', caliber: '12,7×108 мм', price: 12, hitsToDestroy: 5, iconColor: '#e76f51' },
    { id: '7-62x54r', caliber: '7,62×54 мм R', price: 7, hitsToDestroy: 8, iconColor: '#f4d35e' },
    { id: '7-62x39', caliber: '7,62×39 мм', price: 6, hitsToDestroy: 10, iconColor: '#2ec4b6' },
    { id: '5-56x45', caliber: '5,56×45 мм НАТО', price: 5, hitsToDestroy: 12, iconColor: '#4dabf7' }
  ];
  PVO.AMMUNITION = ammunitionTypes.map(ammo => ({ ...ammo, tracer: false }));
  PVO.AMMUNITION_BY_ID = Object.fromEntries(PVO.AMMUNITION.map(ammo => [ammo.id, ammo]));
  PVO.FREE_MISSION_AMMO = { id: '12-7x108', count: 200 };
  PVO.profile.ammoStock = Object.fromEntries(Object.entries(PVO.profile.ammoStock || {})
    .filter(([id, count]) => PVO.AMMUNITION_BY_ID[id] && Number.isSafeInteger(count) && count > 0));
  PVO.profile.zrkRocketStock = Number.isSafeInteger(PVO.profile.zrkRocketStock) &&
    PVO.profile.zrkRocketStock > 0 ? PVO.profile.zrkRocketStock : 0;
  PVO.profile.strela10RocketStock = Number.isSafeInteger(PVO.profile.strela10RocketStock) &&
    PVO.profile.strela10RocketStock > 0 ? PVO.profile.strela10RocketStock : 0;
  if (!PVO.AMMUNITION_BY_ID[PVO.profile.selectedAmmoType]) {
    PVO.profile.selectedAmmoType = '12-7x108';
  }

  PVO.DONORS = [];

  PVO.createCurrencyCoin = function () {
    const coin = document.createElement('span');
    coin.className = 'currency-coin';
    coin.setAttribute('aria-hidden', 'true');
    return coin;
  };

  PVO.setMoneyText = function (element, text) {
    if (!element) return;
    const value = String(text);
    const symbolIndex = value.indexOf('$');
    if (symbolIndex < 0) {
      element.textContent = value;
      return;
    }

    const content = document.createElement('span');
    content.className = 'currency-content';
    const prefix = value.slice(0, symbolIndex);
    if (prefix) content.append(document.createTextNode(prefix));
    content.append(PVO.createCurrencyCoin(), document.createTextNode(value.slice(symbolIndex)));
    element.replaceChildren(content);
  };

  PVO.updateMoneyUI = function () {
    const txt = '$' + PVO.profile.dollars.toLocaleString('en-US');
    const menuEl = document.getElementById('menu-money');
    const hudEl = document.getElementById('hud-money');
    const profileEl = document.getElementById('profile-money');
    PVO.setMoneyText(menuEl, txt);
    PVO.setMoneyText(hudEl, txt);
    PVO.setMoneyText(profileEl, txt);
  };

  PVO.updateMoneyUI();
  PVO.applyLanguage();
})(window.PVO);
