import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Asset } from '../../domain/assets/types';
import type { QuoteType } from '../../domain/conversion/types';

export type Locale = 'ru' | 'en';

const LOCALE_STORAGE_KEY = 'pocket-rates-locale';

export function detectDefaultLocale(): Locale {
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === 'ru' || saved === 'en') return saved;
  } catch {
    // Ignore storage access errors in restricted WebViews
  }

  if (typeof navigator !== 'undefined') {
    const primary = (navigator.language || '').toLowerCase();
    if (primary.startsWith('ru')) return 'ru';
    const languages = navigator.languages ?? [];
    if (languages.some((lang) => lang.toLowerCase().startsWith('ru'))) {
      return 'ru';
    }
  }

  return 'en';
}

export function applyLocaleDocument(locale: Locale): void {
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale;
  }
}

export function saveLocalePreference(locale: Locale): void {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Ignore storage access errors
  }
  applyLocaleDocument(locale);
}

export function getFormatLocale(locale: Locale): string {
  return locale === 'ru' ? 'ru-RU' : 'en-US';
}

const assetNamesRu: Record<string, string> = {
  'fiat:eur': 'Евро',
  'fiat:usd': 'Доллар США',
  'fiat:egp': 'Египетский фунт',
  'fiat:rub': 'Российский рубль',
  'fiat:try': 'Турецкая лира',
  'fiat:cny': 'Китайский юань',
  'fiat:gbp': 'Фунт стерлингов',
  'fiat:aed': 'Дирхам ОАЭ',
  'fiat:sar': 'Саудовский риял',
  'fiat:chf': 'Швейцарский франк',
  'fiat:jpy': 'Японская иена',
  'fiat:sek': 'Шведская крона',
  'fiat:nok': 'Норвежская крона',
  'fiat:dkk': 'Датская крона',
  'fiat:pln': 'Польский злотый',
  'fiat:cad': 'Канадский доллар',
  'fiat:aud': 'Австралийский доллар',
  'crypto:btc': 'Биткоин',
  'crypto:eth': 'Эфириум',
  'crypto:usdt': 'Tether (USDT)'
};

export function getAssetDisplayName(asset: Asset, locale: Locale): string {
  if (locale === 'ru') {
    return assetNamesRu[asset.id] ?? asset.name;
  }
  return asset.name;
}

export function matchesAssetQuery(asset: Asset, query: string): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;

  const ruName = (assetNamesRu[asset.id] ?? '').toLowerCase();
  return (
    asset.code.toLowerCase().includes(normalized) ||
    asset.name.toLowerCase().includes(normalized) ||
    ruName.includes(normalized)
  );
}

export function formatQuoteTypeLabel(quoteType: QuoteType, locale: Locale): string {
  if (locale === 'ru') {
    switch (quoteType) {
      case 'reference':
      case 'blended':
        return 'справочный';
      case 'bank':
        return 'банковский';
      case 'market':
        return 'рыночный';
      case 'custom':
        return 'ручной';
      case 'mixed':
        return 'справочный + рыночный';
    }
  }

  switch (quoteType) {
    case 'reference':
    case 'blended':
      return 'reference';
    case 'bank':
      return 'bank';
    case 'market':
      return 'market';
    case 'custom':
      return 'manual';
    case 'mixed':
      return 'reference + market';
  }
}

export interface Translations {
  nav: {
    mainAria: string;
    converter: string;
    charts: string;
    customRate: string;
    settings: string;
  };
  converter: {
    title: string;
    refreshAria: string;
    manageAria: string;
    loadingRates: string;
    ratesUnavailable: string;
    cachedTag: string;
    staleTag: string;
    cryptoUnavailable: string;
    cryptoRateLimited: string;
    currenciesAria: string;
    reorderAria: (code: string) => string;
    changeCurrencyAria: (code: string) => string;
    editAmountAria: (code: string, expression: string) => string;
    useAmountAsInputAria: (amount: string, code: string) => string;
    openChartAria: (code: string) => string;
    tapAmountHint: string;
    calc: {
      aria: string;
      openAria: string;
      collapseAria: string;
      calculatorLabel: string;
      hideLabel: string;
      extraAria: string;
      openParenAria: string;
      closeParenAria: string;
      backspaceAria: string;
      toggleSignAria: string;
      errGeneric: string;
      errDivZero: string;
      errParens: string;
      errTooLong: (max: number) => string;
      errTooDeep: (max: number) => string;
      errSyntax: string;
    };
    manager: {
      subtitle: string;
      title: string;
      closeAria: string;
      selectedAria: string;
      moveUpAria: (code: string) => string;
      moveDownAria: (code: string) => string;
      removeAria: (code: string) => string;
      searchLabel: string;
      searchPlaceholder: string;
      availableAria: string;
      emptyState: string;
    };
    replace: {
      subtitle: (code: string) => string;
      title: string;
      closeAria: string;
      searchLabel: string;
      searchPlaceholder: string;
      choicesAria: string;
      currentBadge: string;
    };
  };
  charts: {
    title: string;
    refreshAria: string;
    pairAria: string;
    from: string;
    to: string;
    swapAria: string;
    periodAria: string;
    periodLabels: Record<string, string>;
    loading: string;
    error: string;
    empty: string;
    cachedBanner: string;
    loadingChart: string;
    chartAria: string;
    low: string;
    high: string;
    points: string;
    groupingLabels: Record<string, string>;
    defaultMeta: string;
    attributionPrefix: string;
  };
  customRate: {
    title: string;
    from: string;
    to: string;
    swapAria: string;
    rateLabel: string;
    rateAria: (base: string, quote: string) => string;
    amountLabel: string;
    amountAria: (base: string) => string;
    resultLabel: string;
    enterValidRate: string;
    note: string;
  };
  settings: {
    title: string;
    appearanceSmall: string;
    themeHeading: string;
    themes: {
      system: { label: string; description: string };
      dark: { label: string; description: string };
      light: { label: string; description: string };
    };
    languageSmall: string;
    languageHeading: string;
    languages: {
      ru: { label: string; description: string };
      en: { label: string; description: string };
    };
    statusSmall: string;
    statusHeading: string;
    connectionLabel: string;
    online: string;
    offline: string;
    preferencesLabel: string;
    preferencesValue: string;
    ratesLabel: string;
    ratesValue: string;
    cachePolicyLabel: string;
    cachePolicyValue: string;
    dataSmall: string;
    sourcesHeading: string;
    fiatSourceDesc: string;
    cryptoSourceDesc: string;
    note: string;
  };
  pwa: {
    updateTitle: string;
    readyOfflineTitle: string;
    installTitle: string;
    updateDesc: string;
    readyOfflineDesc: string;
    installDesc: string;
    updateAction: string;
    installAction: string;
    closeAction: string;
  };
}

const ru: Translations = {
  nav: {
    mainAria: 'Основная навигация',
    converter: 'Конвертер',
    charts: 'Графики',
    customRate: 'Мой курс',
    settings: 'Настройки'
  },
  converter: {
    title: 'Конвертер',
    refreshAria: 'Обновить курсы',
    manageAria: 'Добавить или настроить валюты',
    loadingRates: 'Загрузка курсов…',
    ratesUnavailable: 'Курсы недоступны (нет сети и сохранённого кеша)',
    cachedTag: 'из кеша',
    staleTag: 'устарело',
    cryptoUnavailable: 'крипто недоступно',
    cryptoRateLimited: 'лимит запросов CoinGecko',
    currenciesAria: 'Список валют',
    reorderAria: (code) => `Удерживайте и перетащите для перемещения ${code}`,
    changeCurrencyAria: (code) => `Заменить валюту ${code}`,
    editAmountAria: (code, expr) => `Сумма в ${code}: ${expr}`,
    useAmountAsInputAria: (amount, code) => `Вводить сумму от ${amount} ${code}`,
    openChartAria: (code) => `Открыть график для ${code}`,
    tapAmountHint: 'ввод',
    calc: {
      aria: 'Калькулятор',
      openAria: 'Открыть калькулятор',
      collapseAria: 'Свернуть калькулятор',
      calculatorLabel: 'Калькулятор',
      hideLabel: 'Скрыть',
      extraAria: 'Дополнительные функции калькулятора',
      openParenAria: 'Открывающая скобка',
      closeParenAria: 'Закрывающая скобка',
      backspaceAria: 'Удалить символ',
      toggleSignAria: 'Сменить знак',
      errGeneric: 'Не удалось вычислить выражение.',
      errDivZero: 'Деление на ноль невозможно.',
      errParens: 'Проверьте парность скобок.',
      errTooLong: (max) => `Максимальная длина выражения — ${max} символов.`,
      errTooDeep: (max) => `Не более ${max} уровней вложенности скобок.`,
      errSyntax: 'Проверьте выражение и попробуйте снова.'
    },
    manager: {
      subtitle: 'Управление',
      title: 'Валюты',
      closeAria: 'Закрыть список валют',
      selectedAria: 'Выбранные валюты',
      moveUpAria: (code) => `Переместить ${code} выше`,
      moveDownAria: (code) => `Переместить ${code} ниже`,
      removeAria: (code) => `Удалить ${code}`,
      searchLabel: 'Поиск валюты',
      searchPlaceholder: 'Код или название валюты',
      availableAria: 'Доступные валюты',
      emptyState: 'Валюты не найдены.'
    },
    replace: {
      subtitle: (code) => `Замена ${code}`,
      title: 'Выберите валюту',
      closeAria: 'Закрыть выбор валюты',
      searchLabel: 'Поиск валюты',
      searchPlaceholder: 'Код или название валюты',
      choicesAria: 'Варианты валют',
      currentBadge: 'Текущая'
    }
  },
  charts: {
    title: 'Графики',
    refreshAria: 'Обновить график',
    pairAria: 'Валютная пара',
    from: 'Базовая',
    to: 'Котируемая',
    swapAria: 'Поменять валюты местами',
    periodAria: 'Период графика',
    periodLabels: {
      '7d': '7Д',
      '1m': '1М',
      '3m': '3М',
      '6m': '6М',
      '1y': '1Г',
      '2y': '2Г',
      '5y': '5Л',
      '10y': '10Л',
      max: 'МАКС'
    },
    loading: 'Загрузка истории…',
    error: 'Исторические данные сейчас недоступны.',
    empty: 'Нет данных по этой паре за выбранный период.',
    cachedBanner: 'Показаны сохранённые данные из кеша (нет сети).',
    loadingChart: 'Построение графика…',
    chartAria: 'График истории валютного курса',
    low: 'Мин.',
    high: 'Макс.',
    points: 'Точек',
    groupingLabels: {
      day: 'по дням',
      week: 'по неделям',
      month: 'по месяцам'
    },
    defaultMeta: 'Справочные курсы Frankfurter (ЕЦБ)',
    attributionPrefix: 'Графики:'
  },
  customRate: {
    title: 'Мой курс',
    from: 'Из валюты',
    to: 'В валюту',
    swapAria: 'Поменять валютную пару местами',
    rateLabel: 'Ручной курс обмена',
    rateAria: (base, quote) => `Ручной курс ${base} к ${quote}`,
    amountLabel: 'Сумма',
    amountAria: (base) => `Сумма в ${base}`,
    resultLabel: 'Результат по вашему курсу',
    enterValidRate: 'Введите положительный курс',
    note: 'Ручной курс хранится только на устройстве (отдельно от справочных и рыночных котировок) и работает полностью офлайн.'
  },
  settings: {
    title: 'Настройки',
    appearanceSmall: 'Оформление',
    themeHeading: 'Тема экрана',
    themes: {
      system: { label: 'Системная', description: 'Как на устройстве' },
      dark: { label: 'Тёмная', description: 'Всегда тёмная' },
      light: { label: 'Светлая', description: 'Всегда светлая' }
    },
    languageSmall: 'Локализация',
    languageHeading: 'Язык интерфейса',
    languages: {
      ru: { label: 'Русский', description: 'Формат 1 234,56' },
      en: { label: 'English', description: 'Format 1,234.56' }
    },
    statusSmall: 'Состояние',
    statusHeading: 'Хранение и офлайн',
    connectionLabel: 'Сеть',
    online: 'В сети',
    offline: 'Офлайн',
    preferencesLabel: 'Настройки и валюты',
    preferencesValue: 'Сохранены на устройстве',
    ratesLabel: 'Справочные курсы (fiat)',
    ratesValue: 'Кеш в IndexedDB (TTL 6 ч, до 30 дн.)',
    cachePolicyLabel: 'Криптокотировки',
    cachePolicyValue: 'Только онлайн-сессия (без записи в БД)',
    dataSmall: 'Провайдеры',
    sourcesHeading: 'Источники данных',
    fiatSourceDesc: 'Справочные курсы валют (ЕЦБ)',
    cryptoSourceDesc: 'Рыночные криптокотировки',
    note: 'Все расчёты и настройки хранятся локально. Курсы носят справочный характер и не являются банковской офертой. Криптовалютные цены загружаются через публичный API CoinGecko при наличии сети.'
  },
  pwa: {
    updateTitle: 'Доступно обновление',
    readyOfflineTitle: 'Готово к работе офлайн',
    installTitle: 'Установить Pocket Rates',
    updateDesc: 'Новая версия приложения готова к запуску.',
    readyOfflineDesc: 'Интерфейс сохранён для работы без интернета.',
    installDesc: 'Добавьте приложение на главный экран.',
    updateAction: 'Обновить',
    installAction: 'Установить',
    closeAction: 'Закрыть'
  }
};

const en: Translations = {
  nav: {
    mainAria: 'Main navigation',
    converter: 'Converter',
    charts: 'Charts',
    customRate: 'My rate',
    settings: 'Settings'
  },
  converter: {
    title: 'Converter',
    refreshAria: 'Refresh rates',
    manageAria: 'Add or manage currencies',
    loadingRates: 'Loading rates…',
    ratesUnavailable: 'Rates unavailable (offline with no cached data)',
    cachedTag: 'cached',
    staleTag: 'stale',
    cryptoUnavailable: 'crypto unavailable',
    cryptoRateLimited: 'CoinGecko rate limit',
    currenciesAria: 'Currencies',
    reorderAria: (code) => `Long press and drag to reorder ${code}`,
    changeCurrencyAria: (code) => `Change ${code} currency`,
    editAmountAria: (code, expr) => `Edit amount in ${code}: ${expr}`,
    useAmountAsInputAria: (amount, code) => `Use ${amount} ${code} as input`,
    openChartAria: (code) => `Open chart for ${code}`,
    tapAmountHint: 'tap amount',
    calc: {
      aria: 'Calculator',
      openAria: 'Open calculator',
      collapseAria: 'Collapse calculator',
      calculatorLabel: 'Calculator',
      hideLabel: 'Hide',
      extraAria: 'Extra calculator functions',
      openParenAria: 'Open parenthesis',
      closeParenAria: 'Close parenthesis',
      backspaceAria: 'Backspace',
      toggleSignAria: 'Toggle sign',
      errGeneric: 'Could not calculate this expression.',
      errDivZero: 'Division by zero is not allowed.',
      errParens: 'Check the parentheses.',
      errTooLong: (max) => `Expression is limited to ${max} characters.`,
      errTooDeep: (max) => `Parentheses are limited to ${max} levels.`,
      errSyntax: 'Check the calculation and try again.'
    },
    manager: {
      subtitle: 'Manage',
      title: 'Currencies',
      closeAria: 'Close currency manager',
      selectedAria: 'Selected currencies',
      moveUpAria: (code) => `Move ${code} up`,
      moveDownAria: (code) => `Move ${code} down`,
      removeAria: (code) => `Remove ${code}`,
      searchLabel: 'Search currencies',
      searchPlaceholder: 'Search currency',
      availableAria: 'Available currencies',
      emptyState: 'No matching currencies.'
    },
    replace: {
      subtitle: (code) => `Replace ${code}`,
      title: 'Choose currency',
      closeAria: 'Close currency picker',
      searchLabel: 'Search currency',
      searchPlaceholder: 'Search currency',
      choicesAria: 'Currency choices',
      currentBadge: 'Current'
    }
  },
  charts: {
    title: 'Charts',
    refreshAria: 'Refresh chart data',
    pairAria: 'Currency pair',
    from: 'From',
    to: 'To',
    swapAria: 'Swap currencies',
    periodAria: 'Chart period',
    periodLabels: {
      '7d': '7D',
      '1m': '1M',
      '3m': '3M',
      '6m': '6M',
      '1y': '1Y',
      '2y': '2Y',
      '5y': '5Y',
      '10y': '10Y',
      max: 'MAX'
    },
    loading: 'Loading history…',
    error: 'Historical rates are unavailable right now.',
    empty: 'No historical data for this pair and period.',
    cachedBanner: 'Showing cached history while fresh data is unavailable.',
    loadingChart: 'Loading chart…',
    chartAria: 'Historical exchange rate chart',
    low: 'Low',
    high: 'High',
    points: 'Points',
    groupingLabels: {
      day: 'daily',
      week: 'weekly',
      month: 'monthly'
    },
    defaultMeta: 'Frankfurter reference data (ECB)',
    attributionPrefix: 'Charting library by'
  },
  customRate: {
    title: 'My rate',
    from: 'From',
    to: 'To',
    swapAria: 'Swap custom rate pair',
    rateLabel: 'Custom rate',
    rateAria: (base, quote) => `Custom rate from ${base} to ${quote}`,
    amountLabel: 'Amount',
    amountAria: (base) => `Amount in ${base}`,
    resultLabel: 'Result',
    enterValidRate: 'Enter a valid rate',
    note: 'Manual rate is stored only on this device. It does not replace official or market data elsewhere in the app.'
  },
  settings: {
    title: 'Settings',
    appearanceSmall: 'Appearance',
    themeHeading: 'Theme',
    themes: {
      system: { label: 'System', description: 'Follow the phone theme' },
      dark: { label: 'Dark', description: 'Always use dark mode' },
      light: { label: 'Light', description: 'Always use light mode' }
    },
    languageSmall: 'Localization',
    languageHeading: 'Language',
    languages: {
      ru: { label: 'Русский', description: '1 234,56 format' },
      en: { label: 'English', description: '1,234.56 format' }
    },
    statusSmall: 'Status',
    statusHeading: 'Local-first storage',
    connectionLabel: 'Connection',
    online: 'Online',
    offline: 'Offline',
    preferencesLabel: 'Preferences & layout',
    preferencesValue: 'Stored on this device',
    ratesLabel: 'Fiat reference rates',
    ratesValue: 'Cached in IndexedDB (6h TTL, 30d max)',
    cachePolicyLabel: 'Crypto market rates',
    cachePolicyValue: 'Session-only (not persisted to DB)',
    dataSmall: 'Data',
    sourcesHeading: 'Sources',
    fiatSourceDesc: 'Fiat reference rates (ECB)',
    cryptoSourceDesc: 'Crypto pilot market prices',
    note: "Pocket Rates keeps calculator inputs and preferences local. Rates are informational reference data, not executable trading quotes. Crypto uses CoinGecko's keyless API for live prices when online."
  },
  pwa: {
    updateTitle: 'Update available',
    readyOfflineTitle: 'Ready offline',
    installTitle: 'Install Pocket Rates',
    updateDesc: 'A newer version is ready.',
    readyOfflineDesc: 'The app shell is cached for offline launch.',
    installDesc: 'Add it to your home screen for faster access.',
    updateAction: 'Update',
    installAction: 'Install',
    closeAction: 'Close'
  }
};

export const translationsByLocale: Record<Locale, Translations> = { ru, en };

interface I18nContextValue {
  locale: Locale;
  formatLocale: string;
  t: Translations;
  setLocale: (next: Locale) => void;
}

const I18nContext = createContext<I18nContextValue>({
  locale: 'en',
  formatLocale: 'en-US',
  t: en,
  setLocale: () => undefined
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => detectDefaultLocale());

  useEffect(() => {
    applyLocaleDocument(locale);
  }, [locale]);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    saveLocalePreference(next);
  };

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      formatLocale: getFormatLocale(locale),
      t: translationsByLocale[locale],
      setLocale
    }),
    [locale]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
