// Поиск примет: окно со списком. Слева приметы, справа два снимка смотрят в одно место,
// под ними вопрос. Вид окна описан в style.css и зависит от data-feature и классов is-*.
import { gsap, reduced } from './motion.js'
import { t } from './i18n/script.js'

export function initSearch({ onShowResult }) {
  const root = document.querySelector('.search')
  const $ = (sel) => root.querySelector(sel)
  const rows = gsap.utils.toArray('.row', root)
  const keys = rows.map((row) => row.dataset.row)
  const count = $('.window__count')
  const question = $('[data-question]')
  const buttons = $('.window__buttons')
  const yes = $('[data-yes]')
  const no = $('[data-no]')
  const resultButton = $('[data-show-result]')
  const finish = $('[data-finish]') // та же кнопка внутри окна, только на телефоне

  const answered = new Set()
  let current = keys[0]
  let next = null // отложенный переход к следующей примете

  const setText = (el, text) => {
    if (el.textContent !== text) el.textContent = text
  }

  function render() {
    const words = t.features[current]
    const done = answered.has(current)
    const all = answered.size === keys.length
    root.dataset.feature = current
    root.classList.toggle('is-answered', done)
    root.classList.toggle('is-unseen', current === 'wheel')
    rows.forEach((row) => {
      const key = row.dataset.row
      const isDone = answered.has(key)
      row.classList.toggle('is-current', key === current)
      row.classList.toggle('is-found', isDone && key !== 'wheel')
      row.classList.toggle('is-unseen', isDone && key === 'wheel')
      if (key === current) row.setAttribute('aria-current', 'true')
      else row.removeAttribute('aria-current')
      setText(row.querySelector('.row__state'), isDone ? t.features[key].done : key === current ? t.comparing : t.closed)
    })
    // Колесо под аркой закрыто: посмотрели, но не нашли
    const found = [...answered].filter((key) => key !== 'wheel').length
    setText(count, t.found(found, keys.length))
    setText(question, done ? (all ? t.finished : words.done) : root.classList.contains('is-hint') ? t.look : words.ask)
    root.classList.toggle('is-finished', done && all)
    finish.hidden = !(done && all)
    buttons.style.visibility = done && !all ? 'hidden' : ''
    yes.hidden = done && all
    no.hidden = !words.no || (done && all)
    if (words.no) setText(no, words.no)
    setText(yes, words.yes)
    // А7. Кнопка появляется один раз, когда найдены две приметы
    if (found >= 2 && resultButton.hidden) {
      resultButton.hidden = false
      gsap.from(resultButton, { opacity: 0, y: reduced() ? 0 : 12, duration: 0.24, clearProps: 'all' })
    }
  }

  // ── А5. Оба снимка вместе переезжают к выбранной примете ──
  function open(key, instant) {
    next?.kill()
    next = null
    current = key
    root.classList.remove('is-hint')
    root.classList.toggle('is-instant', instant) // клавиатура: сразу готовый вид
    render()
    if (instant) {
      root.offsetWidth
      root.classList.remove('is-instant')
    }
  }

  yes.addEventListener('click', (e) => {
    if (next || answered.has(current)) return
    const instant = e.detail === 0
    answered.add(current)
    root.classList.remove('is-hint')
    render()
    const from = keys.indexOf(current)
    const following = [...keys.slice(from + 1), ...keys.slice(0, from)].find((key) => !answered.has(key))
    if (!following) {
      // Отвечать больше не на что: с клавиатуры следующий шаг — результат
      if (instant) (finish.offsetParent ? finish : resultButton).focus({ preventScroll: true })
      return
    }
    // Пауза, чтобы увидеть галочку между снимками
    next = gsap.delayedCall(instant ? 0.3 : 0.7, () => {
      const keepFocus = document.activeElement === document.body || document.activeElement === yes
      open(following, instant)
      if (instant && keepFocus) yes.focus({ preventScroll: true })
    })
  })

  // «Нет»: показываем рамкой, какое место сравнить
  no.addEventListener('click', () => {
    if (next || answered.has(current)) return
    root.classList.remove('is-hint')
    root.offsetWidth // рамка сходится заново при каждом нажатии
    root.classList.add('is-hint')
    render()
  })

  rows.forEach((row) => row.addEventListener('click', (e) => open(row.dataset.row, e.detail === 0)))
  ;[resultButton, finish].forEach((button) =>
    button.addEventListener('click', (e) => {
      e.preventDefault()
      onShowResult()
    }),
  )
}
