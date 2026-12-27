// Поиск примет: проверка идёт сама, человек только смотрит. Оба снимка едут к примете,
// вокруг неё сходятся рамки, круг между снимками заполняется и становится галочкой.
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
  const ring = $('.ring__fill')
  const toggle = $('[data-toggle]') // «Пауза», «Продолжить» или «Повторить»
  const resultButton = $('[data-show-result]')
  const finish = $('[data-finish]') // та же кнопка внутри окна, только на телефоне

  const answered = new Set()
  let current = null // какая примета на снимках, null — видно всю фуру
  let run = null // проверка, которая идёт сейчас
  let auto = true // после этой приметы сама начнётся следующая
  let held = false // нажали «Пауза»
  let seen = false // окно на экране
  let finished = false

  const setText = (el, text) => {
    if (el.textContent !== text) el.textContent = text
  }

  function render() {
    root.dataset.feature = current ?? 'all'
    root.classList.toggle('is-finished', finished)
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
    else if (finished) setText(question, t.finished)
    const state = finished ? 'replay' : auto && !held ? 'pause' : 'play'
    toggle.dataset.toggle = state
    setText(toggle.querySelector('.toggle__label'), t[state])
    finish.hidden = !finished
  }

  // Проверка стоит, пока окно не на экране или нажата «Пауза»
  const sync = () => run?.paused(!seen || held)

  // ── А4–А6. Одна примета: 1,9 секунды ──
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
      .set(ring, { strokeDashoffset: known ? 0 : 1 }, instant ? 0.01 : 0.2)
      .call(() => mark(known), null, instant ? 0.01 : 0.2)
      .call(() => root.classList.add('is-scan'), null, instant ? 0.02 : 0.46)
    if (!known) {
      run
        .to(ring, { strokeDashoffset: 0, duration: 0.7, ease: 'none' }, '+=0.24')
        .call(() => {
          answered.add(key)
          mark(true)
          render()
        })
        // Пауза, чтобы увидеть галочку
        .to({}, { duration: 0.5 })
    }
    sync()
  }

  // Что показывает круг: заполняется, галочка или «?»
  function mark(isDone) {
    root.classList.toggle('is-answered', isDone)
    root.classList.toggle('is-unseen', isDone && current === HIDDEN)
  }

  function done() {
    run = null
    if (answered.size < keys.length) {
      if (auto) next()
      return
    }
    if (finished) return
    finished = true
    // В конце снимки отъезжают, и видно всю фуру
    if (auto) showAll()
    else render()
    // А7. Кнопка появляется один раз, когда проверены все приметы
    if (resultButton.hidden) {
      resultButton.hidden = false
      gsap.from(resultButton, { opacity: 0, y: 12, duration: 0.24, clearProps: 'all' })
    }
  }

  const next = () => check(keys.find((key) => !answered.has(key)), false)

  function showAll() {
    current = null
    root.classList.remove('is-scan')
    render()
  }

  // Готовый вид без проверки: меньше движения или печать
  function showReady() {
    run?.kill()
    run = null
    keys.forEach((key) => answered.add(key))
    finished = true
    resultButton.hidden = false
    showAll()
  }

  toggle.addEventListener('click', () => {
    if (finished) {
      answered.clear()
      finished = held = false
      auto = true
      next()
      return
    }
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
  ;[resultButton, finish].forEach((button) =>
    button.addEventListener('click', (e) => {
      e.preventDefault()
      onShowResult()
    }),
  )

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
        if (!run && !finished) run = gsap.delayedCall(0.5, next)
      }
      sync()
    },
    { threshold: 0.4 },
  ).observe($('.window'))
}
