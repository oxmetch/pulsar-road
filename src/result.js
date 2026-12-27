// А8. Главный момент: система связывает два снимка. 2,7 секунды, один раз.
import { gsap, ScrollTrigger, easeInOut, reduced, scrollToY, pageTop, whenSeen } from './motion.js'
import { t } from './i18n/script.js'

// Отличаем настоящую прокрутку от остатка старой. После взмаха по тачпаду события идут
// ещё около секунды: пока они не прервались хотя бы на 150 мс, это всё тот же взмах.
const QUIET = 500 // столько мс после нажатия не слушаем совсем
const PAUSE = 150
const LEFTOVER = 1500 // дольше старый взмах не длится
const ENOUGH = 60 // пикселей
function onRealScroll(callback) {
  const start = performance.now()
  let last = start
  let leftover = true
  let distance = 0
  let touchY = null

  const move = (pixels) => {
    distance += Math.abs(pixels)
    if (distance < ENOUGH) return
    stop()
    callback()
  }
  const wheel = (e) => {
    const now = performance.now()
    if (now - last > PAUSE && now - start > QUIET) leftover = false
    if (now - start > LEFTOVER) leftover = false
    last = now
    if (!leftover) move(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY)
  }
  const touch = (e) => {
    const y = e.touches[0].clientY
    if (touchY !== null && performance.now() - start > QUIET) move(y - touchY)
    touchY = y
  }
  const lift = () => { touchY = null }
  const events = { wheel, touchmove: touch, touchend: lift, touchcancel: lift }
  const stop = () => Object.entries(events).forEach(([name, fn]) => window.removeEventListener(name, fn))
  Object.entries(events).forEach(([name, fn]) => window.addEventListener(name, fn, { passive: true }))
  return stop
}

export function createResult() {
  const section = document.getElementById('result')
  const $ = (sel) => section.querySelector(sel)
  const $$ = (sel) => gsap.utils.toArray(sel, section)
  const verdict = $('.verdict')
  const title = $('.verdict__title')
  const wait = $('.verdict__wait')
  const cells = $$('.cell')
  const items = $$('.proof li')
  const slot = $('.guess__slot')
  const plateFrom = $('[data-plate-from]')
  const plateTo = $('[data-plate-to]')
  const row = window.matchMedia('(min-width: 992px)')
  let played = false

  // Копия номера переезжает с бампера в рамку, сплошная рамка становится пунктирной
  function movePlate(tl, at) {
    const from = plateFrom.getBoundingClientRect()
    const to = plateTo.getBoundingClientRect()
    return tl
      .set(plateTo, { autoAlpha: 0 }, 0)
      .set(slot, { '--solid': 1 }, 0)
      .fromTo(
        plateTo,
        { x: from.left - to.left, y: from.top - to.top, scale: from.width / to.width, autoAlpha: 1 },
        { x: 0, y: 0, scale: 1, duration: 0.6, ease: easeInOut, immediateRender: false },
        at,
      )
      .to(slot, { '--solid': 0, duration: 0.25 }, at + 0.6)
      .to(plateTo, { opacity: 0.6, duration: 0.25, clearProps: 'all' }, at + 0.6)
  }

  function build(wide) {
    const tl = gsap.timeline({ paused: true })
    tl.set(title, { autoAlpha: 0 }, 0)
      .fromTo(wait, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, 0)
      // 0–0,7 с: ячейки появляются друг за другом
      .fromTo(wide ? cells : cells[0], { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, stagger: 0.12 }, 0.1)
      // 0,6–1,5 с: приметы сходятся по одной
      .fromTo(items, { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.3, stagger: 0.22 }, 0.6)
    // 1,6–2,4 с: номер. На узком экране ячейка с номером ниже, там он переедет, когда до неё докрутят
    if (wide) movePlate(tl, 1.6)
    const end = wide ? 2.25 : 1.6
    return tl
      .to(wait, { autoAlpha: 0, duration: 0.15 }, end)
      .fromTo(title, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 0.35, immediateRender: false }, end + 0.1)
  }

  const titleY = () => Math.max(0, pageTop(verdict) + parseFloat(getComputedStyle(verdict).paddingTop) - 32)

  function show() {
    if (played || reduced()) {
      scrollToY(titleY(), { onDone: () => title.focus({ preventScroll: true }) })
      return
    }
    played = true
    ScrollTrigger.refresh()
    const wide = row.matches
    if (!wide) whenSeen(movePlate(gsap.timeline(), 0.3).progress(0.0001), slot, 'bottom 95%')
    const tl = build(wide)
    tl.progress(0.0001)

    // Прокрутил сам — значит, ждать не хочет: быстро доигрываем до готового результата
    const stopWatching = onRealScroll(() => tl.timeScale(6))
    tl.eventCallback('onComplete', () => {
      stopWatching()
      gsap.set([title, wait, cells, items], { clearProps: 'all' })
      title.focus({ preventScroll: true })
    })
    scrollToY(titleY(), { autoKill: false, onDone: () => tl.play() })
    // Начинаем чуть раньше конца прокрутки, чтобы не показывать пустой экран
    gsap.delayedCall(0.3, () => tl.play())
  }

  // ── Решение принимает человек: кнопки в третьей ячейке работают ──
  const ask = $('.decide__ask')
  const confirm = $('[data-confirm]')
  const reject = $('[data-reject]')
  const again = $('[data-again]')
  const decide = (text, isDone, focus) => {
    ask.textContent = text
    confirm.hidden = reject.hidden = isDone
    again.hidden = !isDone
    focus.focus({ preventScroll: true })
    gsap.fromTo([ask, isDone ? again : [confirm, reject]].flat(), { opacity: 0 }, { opacity: 1, duration: 0.24, clearProps: 'opacity' })
  }
  confirm.addEventListener('click', () => decide(t.confirmed, true, again))
  reject.addEventListener('click', () => decide(t.rejected, true, again))
  again.addEventListener('click', () => decide(t.decide, false, confirm))

  return { show }
}
