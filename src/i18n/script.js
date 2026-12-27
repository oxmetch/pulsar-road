// Тексты, которые подставляет скрипт. Язык берётся из <html lang>.
const texts = {
  ru: {
    found: (n, total) => `Найдено ${n} из ${total}`,
    queued: 'В очереди',
    comparing: 'Сравниваем',
    finished: 'Проверка закончена',
    pause: 'Пауза',
    play: 'Продолжить',
    replay: 'Повторить',
    features: {
      scratch: { ask: 'ИИ сравнивает царапину', done: 'Царапина совпала', state: 'Совпала' },
      sticker: { ask: 'ИИ сравнивает наклейку', done: 'Наклейка совпала', state: 'Совпала' },
      cargo: { ask: 'ИИ сравнивает груз и\u00a0тент', done: 'Груз и\u00a0тент совпали', state: 'Совпали' },
      wheel: { ask: 'ИИ сравнивает колесо', done: 'Колесо закрыто бетоном', state: 'Не видно' },
    },
    confirmed: 'Ваш ответ: одна фура',
    rejected: 'Ваш ответ: разные фуры',
    decide: 'Это одна фура?',
  },
  kk: {
    found: (n, total) => `Табылды: ${n} / ${total}`,
    queued: 'Кезекте',
    comparing: 'Салыстыру',
    finished: 'Тексеру аяқталды',
    pause: 'Кідірту',
    play: 'Жалғастыру',
    replay: 'Қайталау',
    features: {
      scratch: { ask: 'ЖИ сызатты салыстыруда', done: 'Сызат сәйкес келді', state: 'Сәйкес' },
      sticker: { ask: 'ЖИ жапсырманы салыстыруда', done: 'Жапсырма сәйкес келді', state: 'Сәйкес' },
      cargo: { ask: 'ЖИ жүк пен\u00a0тентті салыстыруда', done: 'Жүк пен\u00a0тент сәйкес келді', state: 'Сәйкес' },
      wheel: { ask: 'ЖИ дөңгелекті салыстыруда', done: 'Дөңгелекті бетон жауып тұр', state: 'Көрінбейді' },
    },
    confirmed: 'Жауабыңыз: бір көлік',
    rejected: 'Жауабыңыз: екі көлік',
    decide: 'Бұл бір көлік пе?',
  },
}

export const t = texts[document.documentElement.lang] ?? texts.ru
