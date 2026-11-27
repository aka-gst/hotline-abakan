/*
 * site-shell · КНОПКА «НА САЙТ» (свод п.29б) — общий модуль, правило 38а.
 * =========================================================
 * Требование Сергея 1.09.2026: кнопка есть всегда; при начатой партии
 * спрашивает, и вопрос называет цену словами; область нажатия ≥ 44 точек.
 * У проверки выхода ТРИ исхода, не два: без партии — уходим сразу; при
 * начатой партии первое нажатие превращает кнопку в «ТОЧНО? ПРОГРЕСС
 * ПРОПАДЁТ» и адрес НЕ меняется; второе нажатие уводит. Ловушка, которую
 * это закрывает: если отмена стоит после вопроса, браузер уже ушёл по
 * ссылке к моменту ответа (ТехноМагия, 1.09.2026).
 *
 * attachExit(button, { started, pulse, label, timeoutMs, win })
 *  button    — <a href="/"> или <button>; href игра ставит сама (обычно «/»);
 *  started   — () => bool: партия начата? Без неё кнопка уводит сразу;
 *  pulse     — объект из createPulse (необязательно): шлёт exit {started};
 *  label     — текст вопроса (по умолчанию «ТОЧНО? ПРОГРЕСС ПРОПАДЁТ»);
 *  timeoutMs — через сколько вопрос снимается, если второго нажатия нет (4000);
 *  go        — (href) => void: куда уводить (для тестов; по умолчанию location.assign).
 * Возвращает { armed: () => bool, disarm: () => void, destroy: () => void }.
 */
export const ВОПРОС = 'ТОЧНО? ПРОГРЕСС ПРОПАДЁТ';
export const МИН_КАСАНИЕ = 44;

export function attachExit(button, { started = () => false, pulse, label = ВОПРОС, timeoutMs = 4000, win = globalThis, go } = {}) {
  if (!button || typeof button.addEventListener !== 'function') throw new Error('site-shell/vyhod: нужна кнопка');
  const href = button.getAttribute?.('href') || button.dataset?.href || '/';
  const uyti = go || ((h) => { try { win.location.assign(h); } catch { /* нет окна */ } });
  const original = button.textContent;
  let armed = false;
  let timer = 0;
  const disarm = () => {
    armed = false;
    button.textContent = original;
    button.classList?.remove('armed');
    if (timer) { clearTimeout(timer); timer = 0; }
  };
  const onClick = (e) => {
    let s = false;
    try { s = !!started(); } catch { s = false; }
    if (!s || armed) {
      pulse?.track?.('exit', { started: s ? 1 : 0, confirmed: armed ? 1 : 0 });
      disarm();
      if (e && typeof e.preventDefault === 'function') e.preventDefault();
      uyti(href);
      return;
    }
    // Первое касание при начатой партии: спрашиваем, адрес не меняем.
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    armed = true;
    button.textContent = label;
    button.classList?.add('armed');
    timer = setTimeout(disarm, timeoutMs);
  };
  button.addEventListener('click', onClick);
  // Пальцевая цель: модуль не может растянуть чужую кнопку, но может предупредить громко (п.7р).
  try {
    const r = button.getBoundingClientRect?.();
    if (r && r.width && (r.width < МИН_КАСАНИЕ || r.height < МИН_КАСАНИЕ)) {
      console.warn(`site-shell/vyhod: кнопка «НА САЙТ» ${Math.round(r.width)}×${Math.round(r.height)} — меньше ${МИН_КАСАНИЕ} точек (п.29б)`);
    }
  } catch { /* нет layout — тест */ }
  return { armed: () => armed, disarm, destroy: () => { disarm(); button.removeEventListener('click', onClick); } };
}
