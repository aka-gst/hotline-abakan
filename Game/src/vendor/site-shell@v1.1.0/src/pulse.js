/*
 * site-shell · СЧЁТЧИК (свод п.30) — общий модуль, правило 38а.
 * =========================================================
 * Просмотры считаются сами, и этого мало: игру не «прочитывают». Уйти можно
 * с четырёх разных мест, и они значат разное: со старта — не заинтересовала;
 * из первой попытки — не понял управление; после серии поражений — слишком
 * сложно; после победы — прошёл. Отсюда четыре точки: start / defeat /
 * victory / screen.
 *
 * Правила, которые здесь зашиты и которые игра не обязана помнить:
 *  - счётчика может не быть (localhost, блокировщик, defer ещё не догрузил) —
 *    все вызовы молча ничего не делают, уронить кадр они права не имеют;
 *  - в события не уходит ничего про человека: ключи вроде name/nick/code/
 *    link/url/email/phone и любые строки длиннее 64 знаков выбрасываются
 *    до отправки (п.30: имя — то, что игрок написал про себя, код уровня
 *    несёт чужую постройку целиком);
 *  - проверочные прогоны помечаются префиксом `test:` ДО боевого хранилища
 *    (п.30): ?test=1 в адресе, слово preview в пути или хосте, localhost,
 *    немой запуск ?тихо / ?tiho / ?quiet (v1.1.0: наши прогоны на бою идут
 *    с ?тихо и без этого ложились в боевые данные без метки).
 *    Игра может добавить свой признак через { test: () => bool };
 *  - событие «открыл игру» отсюда НЕ шлётся — его шлёт карточка на витрине,
 *    дублировать значит посчитать заход дважды;
 *  - website-id — у каждой игры свой, в её теге <script src="/pulse/script.js">;
 *    модуль к нему не прикасается.
 */
const ЛИЧНОЕ = /^(name|nick|nickname|user|player|login|email|phone|tel|code|kod|link|url|href|ref|invite|token|key|id)$/i;
const МАКС_СТРОКА = 64;

/*
 * Немой запуск по адресу — канон из навыка zvuk («Немой запуск по адресу: ?тихо»), не
 * переписывать своими словами: расшифровка (браузер кодирует кириллицу), защита от битого
 * процента, явные границы вместо \b (после кириллицы \b не срабатывает), якорь наравне с
 * запросом. Чистая функция — чтобы проверялась без браузера (свод п.7г).
 */
export function quietFrom(search = '', hash = '') {
  const raw = String(search || '') + String(hash || '');
  let text = raw;
  try { text = decodeURIComponent(raw); } catch { /* битый процент — берём как есть */ }
  return /(^|[?&#])(тихо|tiho|quiet)(=1|=true)?([&#]|$)/i.test(text);
}
export function isQuiet(loc = globalThis.location) {
  try { return !!loc && quietFrom(loc.search, loc.hash); } catch { return false; }
}

export function isTestRun(loc = globalThis.location) {
  try {
    if (!loc) return false;
    if (isQuiet(loc)) return true;
    if (/[?&]test=1\b/.test(loc.search || '')) return true;
    if (/preview/i.test((loc.pathname || '') + (loc.hostname || ''))) return true;
    if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(loc.hostname || '')) return true;
  } catch { /* нет location — не страница */ }
  return false;
}

/* Оставляет в данных только безопасное: числа, булевы, короткие строки без личных ключей. */
export function ochistit(data) {
  const out = {};
  if (!data || typeof data !== 'object') return out;
  for (const [k, v] of Object.entries(data)) {
    if (ЛИЧНОЕ.test(k)) continue;
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
    else if (typeof v === 'boolean') out[k] = v;
    else if (typeof v === 'string' && v.length <= МАКС_СТРОКА) out[k] = v;
  }
  return out;
}

/*
 * createPulse({ game, test, win }) → { track, start, defeat, victory, screen }
 *  game — слаг игры, идёт префиксом события: «technomagic:defeat»;
 *  test — свой признак проверочного прогона (необязательно);
 *  win  — объект окна (для тестов; по умолчанию globalThis).
 */
export function createPulse({ game, test, win = globalThis } = {}) {
  if (!game || typeof game !== 'string') throw new Error('site-shell/pulse: нужен слаг игры');
  const prefix = () => ((isTestRun(win.location) || (typeof test === 'function' && !!test())) ? 'test:' : '') + game + ':';
  const track = (name, data) => {
    try {
      const meter = win.umami;
      if (!meter || typeof meter.track !== 'function') return false;
      meter.track(prefix() + name, ochistit(data));
      return true;
    } catch { return false; /* счётчик не имеет права мешать игре */ }
  };
  return {
    track,
    /* Начало попытки: с номером, чтобы видеть, сколько раз человек пробует. */
    start: (attempt = 1, data) => track('start', { attempt, ...ochistit(data) }),
    /* Поражение с числами игры: где и за сколько. */
    defeat: (data) => track('defeat', data),
    /* Победа с рангом и временем. */
    victory: (data) => track('victory', data),
    /* Ключевой экран: обучение, настройки, магазин — что открыли. */
    screen: (name, data) => track('screen', { screen: String(name).slice(0, МАКС_СТРОКА), ...ochistit(data) }),
  };
}
