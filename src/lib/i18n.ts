import { Platform } from 'react-native';

/**
 * Two languages, picked once at startup.
 *
 * Web: `?lang=en|ru` in the address wins and is remembered in
 * localStorage['lang']; without it the remembered choice, then the browser's
 * first preferred language (ru* → ru, anything else → en). The portfolio embeds
 * the web demo in an iframe and passes `?lang=` itself.
 * Native: always Russian — the team that uses the app is Russian-speaking.
 *
 * The choice is a module constant, not state: switching reloads the page, so
 * nothing has to re-render on the fly and every string can be read at module
 * scope. This module is imported first thing in app/_layout.tsx, so it runs
 * before the root layout renders.
 */
export type Lang = 'ru' | 'en';

const STORAGE_KEY = 'lang';

const isLang = (v: unknown): v is Lang => v === 'ru' || v === 'en';

function detect(): Lang {
  if (Platform.OS !== 'web') return 'ru';
  // `expo export` with static output renders in Node — no window there.
  if (typeof window === 'undefined') return 'ru';

  try {
    const fromUrl = new URLSearchParams(window.location.search).get('lang');
    if (isLang(fromUrl)) {
      try {
        window.localStorage.setItem(STORAGE_KEY, fromUrl);
      } catch {
        // storage blocked (private mode, sandboxed iframe) — the URL still decides
      }
      return fromUrl;
    }
  } catch {
    // no location — fall through
  }

  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isLang(saved)) return saved;
  } catch {
    // storage blocked
  }

  const nav = typeof navigator !== 'undefined' ? navigator : undefined;
  const preferred = nav?.languages?.[0] ?? nav?.language ?? '';
  return preferred.toLowerCase().startsWith('ru') ? 'ru' : 'en';
}

export const lang: Lang = detect();

/** BCP 47 tag for Intl / toLocaleDateString. */
export const locale = lang === 'en' ? 'en-US' : 'ru-RU';

if (Platform.OS === 'web' && typeof document !== 'undefined') {
  document.documentElement.lang = lang;
}

/** Only the web build can switch: remember the choice and reload with it in the URL. */
export const canSwitchLang = Platform.OS === 'web';

export function setLang(next: Lang) {
  if (!canSwitchLang || typeof window === 'undefined' || next === lang) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // the URL below carries it anyway
  }
  const url = new URL(window.location.href);
  url.searchParams.set('lang', next);
  window.location.replace(url.toString());
}

/* ------------------------------------------------------------------ */

const ru = {
  common: {
    save: 'Сохранить',
    delete: 'Удалить',
    cancel: 'Отмена',
    done: 'Готово',
    all: 'Все',
    join: 'Присоединиться',
    claim: 'Беру на себя',
    you: ' · ты',
    imIn: 'Я в деле ✓',
    title: 'Название',
    description: 'Описание',
    date: 'Дата',
    deadline: 'Дедлайн',
    tag: 'Тег',
    project: 'Проект',
    failed: 'Не получилось',
  },
  tabs: {
    index: 'Главная',
    deadlines: 'Дедлайны',
    tasks: 'Таски',
    events: 'Ивенты',
    profile: 'Профиль',
  },
  home: {
    hello: (name: string) => `Привет, ${name} 👋`,
    headline: 'Погнали\nпродвигаться',
    today: 'Сегодня',
    togetherToday: 'Сегодня работаем вместе',
    nextCowork: 'Ближайший co-work',
    noHours: 'Пока нет общих часов. Добавь первый слот →',
    nextDeadline: (project: string) => `Ближайший дедлайн · ${project}`,
    emptyDay: 'На этот день ничего нет 🎉',
    hoursTag: 'часы',
    deadlineKind: 'Дедлайн',
    taskKind: 'Таска',
    taskFree: 'свободна',
    taskDone: 'готово',
    taskDoing: (names: string) => `делают: ${names}`,
    openTasks: 'открытых тасок',
    logEntries: 'записей в логе',
    teamEvents: 'Ивенты команды',
    eventsAhead: (n: number) => `${n} впереди — митапы, хакатоны`,
  },
  deadlines: {
    active: 'Активные',
    empty: 'Тут пусто. Добавь первый дедлайн →',
    deleteQ: 'Удалить дедлайн?',
    sheet: 'Дедлайн',
    sheetNew: 'Новый дедлайн',
    add: 'Добавить дедлайн',
    what: 'Что нужно сделать',
    whatPh: 'Напр. Финальный кейс',
    projectPh: 'Напр. Portfolio',
  },
  tasks: {
    open: 'Открытые',
    mine: 'Мои',
    empty: 'Нет тасок в этом фильтре',
    doneBy: (names: string) => `Сделали: ${names}`,
    doingMany: (n: number) => `Делают ${n}`,
    doingOne: (name: string) => `Делает ${name}`,
    free: 'Свободна',
    doneBtn: 'Готово ✓',
    deleteQ: 'Удалить таску?',
    sheet: 'Таска',
    sheetNew: 'Новая таска',
    add: 'Добавить таску',
    titlePh: 'Что нужно сделать',
    descPh: 'Детали, ссылки, контекст',
    hasDeadline: 'Есть дедлайн',
    markDone: 'Отметить готовой',
    due: (date: string) => `Дедлайн ${date}`,
    author: (name: string) => `Автор: ${name}`,
    completed: 'Выполнена',
    whoDoing: 'Кто делает',
    stillFree: 'Пока свободна',
    nobody: 'Никто ещё не взял — можно забрать себе.',
    release: 'Отказаться',
    transfer: 'Передать',
    transferTo: 'Кому передать',
    edit: 'Редактировать',
  },
  events: {
    past: 'прошёл',
    today: 'сегодня',
    inDays: (n: number) => `через ${n} дн`,
    going: (n: number) => `${n} идёт`,
    nobody: 'пока никто',
    go: 'Я иду',
    goOn: 'Я иду ✓',
    deleteQ: 'Удалить ивент?',
    sheet: 'Ивент',
    sheetNew: 'Новый ивент',
    add: 'Добавить ивент',
    titlePh: 'Напр. Design Weekend',
    kind: 'Тип',
    place: 'Место',
    placePh: 'Город, площадка или «Онлайн»',
  },
  profile: {
    spinHint: 'Крути карточку пальцем',
    statDeadlines: 'дедлайнов',
    statTasks: 'тасок',
    statLog: 'в логе',
    scheduleTitle: 'Общие часы работы',
    scheduleSub: 'Расписание co-work сессий',
    logTitle: 'Лог работ',
    logSub: 'История + экспорт в Excel',
    team: 'Команда',
    whoDemo: 'Кто ты сейчас (демо-режим)',
    syncOn: 'Синхронизация с сервером включена',
    localMode: 'Локальный режим (без синхронизации)',
    signOutQ: 'Выйти из аккаунта?',
    signOut: 'Выйти',
    resetQ: 'Сбросить данные?',
    resetMsg: 'Вернём демо-контент и удалим все изменения.',
    reset: 'Сбросить',
    resetLink: 'Сбросить к демо-данным',
    language: 'Язык',
  },
  schedule: {
    title: 'Общие часы',
    intro: 'Слоты, когда работаем вместе. Отметься — команда увидит, кто в деле.',
    today: 'сегодня',
    empty: 'Добавь первый общий слот →',
    deleteQ: 'Удалить слот?',
    signUp: 'Отметиться',
    sheet: 'Co-work',
    sheetNew: 'Новый co-work',
    add: 'Добавить слот',
    titlePh: 'Напр. Общий co-work',
    weekday: 'День недели',
    start: 'Начало',
    end: 'Конец',
  },
  worklog: {
    title: 'Лог работ',
    count: (n: number) => `${n} записей`,
    whoDid: 'Кто что сделал',
    export: 'Экспорт в Excel',
    empty: 'Пусто. Жми + и запиши, что сделал.',
    deleteQ: 'Удалить запись?',
    emptyLogTitle: 'Лог пуст',
    emptyLogMsg: 'Добавь хотя бы одну запись перед экспортом.',
    unavailable: 'Недоступно',
    unavailableMsg: 'Шаринг файлов недоступен на этом устройстве.',
    tryAgain: 'Попробуй ещё раз.',
    exportError: 'Ошибка экспорта',
    sheet: 'Запись',
    sheetNew: 'Что сделал?',
    add: 'Добавить в лог',
    autoBefore: 'Запишем на ',
    autoAfter: ' и поставим время автоматически',
    descPh: 'Напр. Отрисовал 6 иконок для мерча',
    projectOptional: 'Проект (необязательно)',
    projectPh: 'Напр. Merch drop',
  },
  export: {
    num: '№',
    date: 'Дата',
    author: 'Автор',
    project: 'Проект',
    description: 'Описание',
    sheetName: 'Лог работ',
    dialogTitle: 'Экспорт лога работ',
  },
  form: {
    selected: (date: string) => `Выбрано: ${date}`,
  },
  card: {
    title: 'Карточка',
    photo: 'Фото',
    gallery: 'Галерея',
    camera: 'Камера',
    file: 'Файл',
    removePhoto: 'Убрать',
    signature: 'Подпись',
    front: 'Лицевая сторона',
    firstName: 'Имя',
    firstNamePh: 'Илья',
    lastName: 'Фамилия',
    lastNamePh: 'Ланг',
    role: 'Должность',
    role2: 'Должность, вторая строка',
    code: 'Номер карточки',
    phone: 'Телефон',
    back: 'Оборот',
    website: 'Личный сайт',
    handle: 'Тег',
    signatures: { ilya: 'Илья', borya: 'Боря', taras: 'Тарас' },
  },
  photo: {
    noLibrary: 'Нет доступа к галерее',
    noCamera: 'Нет доступа к камере',
  },
  auth: {
    welcomeBack: 'С возвращением. Погнали продвигаться.',
    createIntro: 'Заводи аккаунт и подключайся к команде.',
    tabIn: 'Вход',
    tabUp: 'Регистрация',
    name: 'Имя',
    namePh: 'Как тебя показывать',
    login: 'Логин',
    loginPh: 'например: ilya',
    password: 'Пароль',
    passwordPh: 'минимум 6 символов',
    submitIn: 'Войти',
    submitUp: 'Создать аккаунт',
    noAccount: 'Нет аккаунта? ',
    haveAccount: 'Уже есть аккаунт? ',
    failed: 'Не удалось выполнить вход. Попробуйте ещё раз.',
    errTimeout: 'Сервер не ответил вовремя. Проверьте интернет или смените сеть и попробуйте ещё раз.',
    errInvalid: 'Неверный логин или пароль',
    errTaken: 'Такой логин уже занят',
    errShort: 'Пароль слишком короткий (минимум 6 символов)',
    errConfirm: 'Нужно выключить подтверждение email в настройках Supabase',
    errNetwork: 'Нет связи с сервером',
  },
  store: {
    saveFailed: 'Не удалось сохранить',
    saveFailedWhat: (what: string) => `Не удалось сохранить: ${what}`,
    missingColumns: 'В базе нет нужных колонок. Прогони supabase/migration-card-fields.sql в SQL Editor.',
    profile: 'профиль',
  },
  /** Tags and event kinds are stored as their Russian label; these only change what is shown. */
  values: {} as Record<string, string>,
};

type Dict = typeof ru;

const en: Dict = {
  common: {
    save: 'Save',
    delete: 'Delete',
    cancel: 'Cancel',
    done: 'Done',
    all: 'All',
    join: 'Join',
    claim: "I'll take it",
    you: ' · you',
    imIn: "I'm in ✓",
    title: 'Title',
    description: 'Description',
    date: 'Date',
    deadline: 'Deadline',
    tag: 'Tag',
    project: 'Project',
    failed: "Didn't work",
  },
  tabs: {
    index: 'Home',
    deadlines: 'Deadlines',
    tasks: 'Tasks',
    events: 'Events',
    profile: 'Profile',
  },
  home: {
    hello: (name) => `Hi, ${name} 👋`,
    headline: "Let's get\nmoving",
    today: 'Today',
    togetherToday: 'Working together today',
    nextCowork: 'Next co-work',
    noHours: 'No shared hours yet. Add the first slot →',
    nextDeadline: (project) => `Next deadline · ${project}`,
    emptyDay: 'Nothing on this day 🎉',
    hoursTag: 'hours',
    deadlineKind: 'Deadline',
    taskKind: 'Task',
    taskFree: 'free',
    taskDone: 'done',
    taskDoing: (names) => `on it: ${names}`,
    openTasks: 'open tasks',
    logEntries: 'log entries',
    teamEvents: 'Team events',
    eventsAhead: (n) => `${n} ahead — meetups, hackathons`,
  },
  deadlines: {
    active: 'Active',
    empty: 'Nothing here. Add the first deadline →',
    deleteQ: 'Delete this deadline?',
    sheet: 'Deadline',
    sheetNew: 'New deadline',
    add: 'Add deadline',
    what: 'What needs doing',
    whatPh: 'E.g. Final case study',
    projectPh: 'E.g. Portfolio',
  },
  tasks: {
    open: 'Open',
    mine: 'Mine',
    empty: 'No tasks in this filter',
    doneBy: (names) => `Done by: ${names}`,
    doingMany: (n) => `${n} on it`,
    doingOne: (name) => `${name} is on it`,
    free: 'Free',
    doneBtn: 'Done ✓',
    deleteQ: 'Delete this task?',
    sheet: 'Task',
    sheetNew: 'New task',
    add: 'Add task',
    titlePh: 'What needs doing',
    descPh: 'Details, links, context',
    hasDeadline: 'Has a deadline',
    markDone: 'Mark as done',
    due: (date) => `Due ${date}`,
    author: (name) => `Author: ${name}`,
    completed: 'Completed',
    whoDoing: "Who's on it",
    stillFree: 'Still free',
    nobody: 'Nobody has taken it yet — grab it.',
    release: 'Drop it',
    transfer: 'Hand over',
    transferTo: 'Hand over to',
    edit: 'Edit',
  },
  events: {
    past: 'past',
    today: 'today',
    inDays: (n) => (n === 1 ? 'in 1 day' : `in ${n} days`),
    going: (n) => `${n} going`,
    nobody: 'no one yet',
    go: "I'm going",
    goOn: "I'm going ✓",
    deleteQ: 'Delete this event?',
    sheet: 'Event',
    sheetNew: 'New event',
    add: 'Add event',
    titlePh: 'E.g. Design Weekend',
    kind: 'Type',
    place: 'Location',
    placePh: 'City, venue or “Online”',
  },
  profile: {
    spinHint: 'Spin the card with your finger',
    statDeadlines: 'deadlines',
    statTasks: 'tasks',
    statLog: 'in the log',
    scheduleTitle: 'Shared work hours',
    scheduleSub: 'Co-work session schedule',
    logTitle: 'Work log',
    logSub: 'History + Excel export',
    team: 'Team',
    whoDemo: 'Who you are now (demo mode)',
    syncOn: 'Server sync is on',
    localMode: 'Local mode (no sync)',
    signOutQ: 'Sign out?',
    signOut: 'Sign out',
    resetQ: 'Reset data?',
    resetMsg: 'This brings back the demo content and removes all changes.',
    reset: 'Reset',
    resetLink: 'Reset to demo data',
    language: 'Language',
  },
  schedule: {
    title: 'Shared hours',
    intro: "Slots when we work together. Sign up — the team will see who's in.",
    today: 'today',
    empty: 'Add the first shared slot →',
    deleteQ: 'Delete this slot?',
    signUp: 'Sign up',
    sheet: 'Co-work',
    sheetNew: 'New co-work',
    add: 'Add slot',
    titlePh: 'E.g. Team co-work',
    weekday: 'Day of the week',
    start: 'Start',
    end: 'End',
  },
  worklog: {
    title: 'Work log',
    count: (n) => (n === 1 ? '1 entry' : `${n} entries`),
    whoDid: 'Who did what',
    export: 'Export to Excel',
    empty: 'Empty. Tap + and log what you did.',
    deleteQ: 'Delete this entry?',
    emptyLogTitle: 'The log is empty',
    emptyLogMsg: 'Add at least one entry before exporting.',
    unavailable: 'Unavailable',
    unavailableMsg: 'File sharing is not available on this device.',
    tryAgain: 'Try again.',
    exportError: 'Export failed',
    sheet: 'Entry',
    sheetNew: 'What did you do?',
    add: 'Add to log',
    autoBefore: "We'll log it as ",
    autoAfter: ' and add the time automatically',
    descPh: 'E.g. Drew 6 icons for the merch',
    projectOptional: 'Project (optional)',
    projectPh: 'E.g. Merch drop',
  },
  export: {
    num: '#',
    date: 'Date',
    author: 'Author',
    project: 'Project',
    description: 'Description',
    sheetName: 'Work log',
    dialogTitle: 'Export work log',
  },
  form: {
    selected: (date) => `Selected: ${date}`,
  },
  card: {
    title: 'Card',
    photo: 'Photo',
    gallery: 'Gallery',
    camera: 'Camera',
    file: 'File',
    removePhoto: 'Remove',
    signature: 'Signature',
    front: 'Front',
    firstName: 'First name',
    firstNamePh: 'Ilya',
    lastName: 'Last name',
    lastNamePh: 'Lang',
    role: 'Role',
    role2: 'Role, second line',
    code: 'Card number',
    phone: 'Phone',
    back: 'Back',
    website: 'Personal website',
    handle: 'Handle',
    signatures: { ilya: 'Ilya', borya: 'Borya', taras: 'Taras' },
  },
  photo: {
    noLibrary: 'No access to the photo library',
    noCamera: 'No access to the camera',
  },
  auth: {
    welcomeBack: "Welcome back. Let's get moving.",
    createIntro: 'Create an account and join the team.',
    tabIn: 'Sign in',
    tabUp: 'Sign up',
    name: 'Name',
    namePh: 'How the team sees you',
    login: 'Login',
    loginPh: 'e.g. ilya',
    password: 'Password',
    passwordPh: 'at least 6 characters',
    submitIn: 'Sign in',
    submitUp: 'Create account',
    noAccount: 'No account? ',
    haveAccount: 'Already have an account? ',
    failed: "Couldn't sign in. Please try again.",
    errTimeout: "The server didn't answer in time. Check your connection or switch networks and try again.",
    errInvalid: 'Wrong login or password',
    errTaken: 'This login is already taken',
    errShort: 'Password is too short (at least 6 characters)',
    errConfirm: 'Turn off email confirmation in the Supabase settings',
    errNetwork: 'No connection to the server',
  },
  store: {
    saveFailed: "Couldn't save",
    saveFailedWhat: (what) => `Couldn't save: ${what}`,
    missingColumns: 'The database is missing columns. Run supabase/migration-card-fields.sql in the SQL Editor.',
    profile: 'profile',
  },
  values: {
    // tags
    'Без тега': 'No tag',
    Учебный: 'Study',
    Коммерческий: 'Commercial',
    Личный: 'Personal',
    // event kinds
    Митап: 'Meetup',
    Хакатон: 'Hackathon',
    Конференция: 'Conference',
    Воркшоп: 'Workshop',
    Выставка: 'Exhibition',
  },
};

export const t: Dict = lang === 'en' ? en : ru;

/** Display label for a stored value (tag, event kind); unknown values pass through. */
export const valueLabel = (v: string) => t.values[v] ?? v;
