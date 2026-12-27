// Тексты, которые подставляет скрипт. Язык берётся из <html lang>.
const texts = {
  ru: {
    found: (n, total) => `Найдено ${n} из ${total}`,
    closed: 'Не открыта',
    comparing: 'Сравниваем',
    look: 'Сравните место в рамке',
    finished: 'Все приметы проверены',
    features: {
      scratch: { ask: 'Царапина та же?', no: 'Нет, другая', yes: 'Да, та же', done: 'Совпала' },
      sticker: { ask: 'Наклейка та же?', no: 'Нет, другая', yes: 'Да, та же', done: 'Совпала' },
      cargo: { ask: 'Груз и тент те же?', no: 'Нет, другие', yes: 'Да, те же', done: 'Совпали' },
      wheel: { ask: 'Колесо закрыто бетоном', yes: 'Понятно', done: 'Не видно' },
    },
    confirmed: 'Ваш ответ: одна фура',
    rejected: 'Ваш ответ: разные фуры',
    decide: 'Это одна фура?',
  },
  kk: {
    found: (n, total) => `Табылды: ${n} / ${total}`,
    closed: 'Ашылмаған',
    comparing: 'Салыстыру',
    look: 'Жақтауды салыстырыңыз',
    finished: 'Барлық белгі тексерілді',
    features: {
      scratch: { ask: 'Сызат сол ма?', no: 'Жоқ, басқа', yes: 'Иә, сол', done: 'Сәйкес' },
      sticker: { ask: 'Жапсырма сол ма?', no: 'Жоқ, басқа', yes: 'Иә, сол', done: 'Сәйкес' },
      cargo: { ask: 'Жүк пен тент сол ма?', no: 'Жоқ, басқа', yes: 'Иә, сол', done: 'Сәйкес' },
      wheel: { ask: 'Дөңгелек көрінбейді', yes: 'Түсінікті', done: 'Көрінбейді' },
    },
    confirmed: 'Жауабыңыз: бір көлік',
    rejected: 'Жауабыңыз: екі көлік',
    decide: 'Бұл бір көлік пе?',
  },
}

export const t = texts[document.documentElement.lang] ?? texts.ru
