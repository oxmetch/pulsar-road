// Контакты и тексты, которые могут поменяться. Правьте только здесь.
const phoneDigits = '77055533636'
const meeting = (text) => `https://wa.me/${phoneDigits}?text=${encodeURIComponent(text)}`

const common = {
  phone: '+7 (705) 553-36-36',
  phoneLink: `tel:+${phoneDigits}`,
  whatsappLink: `https://wa.me/${phoneDigits}`,
  // Имя в Telegram не подтверждено, поэтому ссылка ведёт на номер телефона
  telegramLink: `https://t.me/+${phoneDigits}`,
  year: '2026',
}

export default {
  ru: {
    ...common,
    // Главная кнопка: открывает WhatsApp с готовым сообщением
    meetingLink: meeting('Здравствуйте! Посмотрел(а) демо Pulsar.ai. Хочу обсудить проверку на одной весовой арке. Удобное время: '),
    company: 'Частная компания Pulsar.ai Ltd.',
    bin: 'БИН 260440900648',
    locale: 'ru_RU',
    // Переключатель ведёт на другой язык
    otherLang: 'kk',
    otherShort: 'Қаз',
    otherName: 'Қазақша',
    otherLink: './kk/',
  },
  kk: {
    ...common,
    meetingLink: meeting('Сәлеметсіз бе! Pulsar.ai демосын көрдім. Бір таразы аркасындағы тексеруді талқылағым келеді. Ыңғайлы уақыт: '),
    company: 'Жеке компания Pulsar.ai Ltd.',
    bin: 'БСН 260440900648',
    locale: 'kk_KZ',
    otherLang: 'ru',
    otherShort: 'Рус',
    otherName: 'Русский',
    otherLink: '../',
  },
}
