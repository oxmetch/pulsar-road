// Поиск примет: проверка идёт сама, человек только смотрит. Оба снимка едут к примете,
// вокруг неё сходятся рамки, круг между снимками крутится и становится галочкой.
// После четвёртой приметы видна вся фура, и проверка начинается заново.
// Вид окна описан в style.css и зависит от data-feature и классов is-*.
import { gsap, reduced } from './motion.js'
import { t } from './i18n/script.js'

const HIDDEN = 'wheel' // колесо под аркой закрыто: посмотрели, но не нашли

export function initSearch({ onShowResult }) {
  const root = document.querySelector('.search')
  const $ = (sel) => root.querySelector(sel)
  const rows = gsap.utils.toArray('.row', root)
  const keys = rows.map((row) => row.dataset.row)
  const count = $('.window__count')
  const question = $('[data-question]')
  const ring = $('.ring')
  const toggle = $('[data-toggle]') // «Пауза» или «Продолжить»
  const resultButton = $('[data-show-result]')

  const answered = new Set()
  let current = null // какая примета на снимках, null — видно всю фуру
  let run = null // проверка, которая идёт сейчас
  let auto = true // после этой приметы сама начнётся следующая
  let held = false // нажали «Пауза»
  let seen = false // окно на экране

  const allDone = () => answered.size === keys.length

  const setText = (el, text) => {
    if (el.textContent !== text) el.textContent = text
  }

  function render() {
    root.dataset.feature = current ?? 'all'
    rows.forEach((row) => {
      const key = row.dataset.row
      const done = answered.has(key)
      row.classList.toggle('is-current', key === current)
      row.classList.toggle('is-found', done && key !== HIDDEN)
      row.classList.toggle('is-unseen', done && key === HIDDEN)
      if (key === current) row.setAttribute('aria-current', 'true')
      else row.removeAttribute('aria-current')
      setText(row.querySelector('.row__state'), done ? t.features[key].state : key === current ? t.comparing : t.queued)
    })
    setText(count, t.found([...answered].filter((key) => key !== HIDDEN).length, keys.length))
    const words = t.features[current]
    if (words) setText(question, answered.has(current) ? words.done : words.ask)
    else if (allDone()) setText(question, t.finished)
    const state = auto && !held ? 'pause' : 'play'
    toggle.dataset.toggle = state
    setText(toggle.querySelector('.toggle__label'), t[state])
  }

  // Проверка стоит, пока окно не на экране или нажата «Пауза»
  const sync = () => run?.paused(!seen || held)

  // ── А4–А6. Одна примета: 2,5 секунды ──
  function check(key, instant) {
    run?.kill()
    const known = answered.has(key)
    current = key
    root.classList.remove('is-scan')
    root.classList.toggle('is-instant', instant) // клавиатура: снимки сразу на месте
    render()
    if (instant) {
      root.offsetWidth
      root.classList.remove('is-instant')
    }
    run = gsap
      .timeline({ onComplete: done })
      // Снимки почти доехали: сходятся рамки и появляется круг
      .call(() => mark(known), null, instant ? 0.01 : 0.2)
      .call(() => root.classList.add('is-scan'), null, instant ? 0.02 : 0.58)
    if (!known) {
      run
        // Загрузка: полтора оборота, пока идёт сравнение. Стоит в общей цепочке, поэтому «Пауза» останавливает и её
        .fromTo(ring, { rotation: 0 }, { rotation: 540, duration: 1.17, ease: 'none' })
        .call(() => {
          answered.add(key)
          mark(true)
          render()
        })
        // Пауза, чтобы увидеть галочку
        .to({}, { duration: 0.75 })
    }
    sync()
  }

  // Что показывает круг: загрузка, галочка или «?»
  function mark(isDone) {
    root.classList.toggle('is-answered', isDone)
    root.classList.toggle('is-unseen', isDone && current === HIDDEN)
  }

  function done() {
    run = null
    if (allDone()) showResultButton()
    if (!auto) return
    if (!allDone()) return next()
    // В конце снимки отъезжают, видно всю фуру, и через 2,2 секунды всё начинается заново
    showAll()
    run = gsap.delayedCall(2.2, next)
    sync()
  }

  function next() {
    if (allDone()) answered.clear()
    check(keys.find((key) => !answered.has(key)), false)
  }

  // А7. Кнопка появляется один раз, после первого круга, и остаётся
  function showResultButton() {
    if (!resultButton.hidden) return
    resultButton.hidden = false
    count.setAttribute('aria-live', 'off') // второй круг программа чтения с экрана не повторяет
    if (!reduced()) gsap.from(resultButton, { opacity: 0, y: 12, duration: 0.24, clearProps: 'all' })
  }

  function showAll() {
    current = null
    root.classList.remove('is-scan')
    render()
  }

  // Готовый вид без проверки: меньше движения или печать
  function showReady() {
    run?.kill()
    run = null
    held = true
    keys.forEach((key) => answered.add(key))
    showResultButton()
    showAll()
  }

  toggle.addEventListener('click', () => {
    held = auto && !held
    auto = true
    if (!run && !held) next()
    sync()
    render()
  })

  // Нажали на строку: показываем эту примету и дальше сами не едем
  rows.forEach((row) =>
    row.addEventListener('click', (e) => {
      auto = held = false
      check(row.dataset.row, e.detail === 0 || reduced())
    }),
  )
  resultButton.addEventListener('click', (e) => {
    e.preventDefault()
    onShowResult()
  })

  window.addEventListener('beforeprint', showReady)
  if (reduced()) {
    seen = true
    toggle.hidden = true
    showReady()
    return
  }

  // Начинаем сами, когда видна почти половина окна. Ушли с блока — проверка ждёт
  let started = false
  new IntersectionObserver(
    ([entry]) => {
      seen = entry.isIntersecting
      if (seen && !started) {
        started = true
        if (!run && !held) run = gsap.delayedCall(0.5, next)
      }
      sync()
    },
    { threshold: 0.4 },
  ).observe($('.window'))
}
