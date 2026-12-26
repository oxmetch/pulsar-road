// Контакты и тексты, которые могут поменяться. Правьте только здесь.
const phoneDigits = '77055533636'

const meetingText =
  'Здравствуйте! Посмотрел(а) демо Pulsar.ai. Хочу обсудить проверку на одной весовой арке. Удобное время: '

export default {
  phone: '+7 (705) 553-36-36',
  phoneLink: `tel:+${phoneDigits}`,
  // Главная кнопка: открывает WhatsApp с готовым сообщением
  meetingLink: `https://wa.me/${phoneDigits}?text=${encodeURIComponent(meetingText)}`,
  whatsappLink: `https://wa.me/${phoneDigits}`,
  // Имя в Telegram не подтверждено, поэтому ссылка ведёт на номер телефона
  telegramLink: `https://t.me/+${phoneDigits}`,
  company: 'Частная компания Pulsar.ai Ltd.',
  bin: 'БИН 260440900648',
  year: '2026',
}
