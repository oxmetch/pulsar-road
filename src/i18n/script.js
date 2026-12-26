// Тексты, которые подставляет скрипт. Язык берётся из <html lang>.
const texts = {
  ru: {
    scratch: 'Царапина на двери',
    sticker: 'Наклейка на кабине',
    cargo: 'Груз и тент',
    wheel: 'Колесо: не видно',
    found: (n, total) => `Найдено ${n} из ${total}`,
    again: 'Приблизить ещё раз',
  },
  kk: {
    scratch: 'Есіктегі сызат',
    sticker: 'Кабинадағы жапсырма',
    cargo: 'Жүк пен тент',
    wheel: 'Дөңгелек: көрінбейді',
    found: (n, total) => `Табылды: ${n} / ${total}`,
    again: 'Қайта жақындату',
  },
}

export const t = texts[document.documentElement.lang] ?? texts.ru
