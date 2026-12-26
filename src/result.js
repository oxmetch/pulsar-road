// А8. Главный момент: система связывает два снимка. 2,8 секунды, один раз.
import { gsap, ScrollTrigger, easeInOut, reduced, scrollToY, pageTop } from './motion.js'

const SVG = 'http://www.w3.org/2000/svg'
// Где на снимке царапина, наклейка и груз (доли ширины и высоты)
const POINTS = [[0.405, 0.535], [0.52, 0.55], [0.677, 0.415]]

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
  const verdict = $('.verdict')
  const title = $('.verdict__title')
  const score = $('.verdict__score')
  const wait = $('.verdict__wait')
  const pair = $('.pair')
  const links = $('.pair__links')
  const photos = gsap.utils.toArray('.pair__photo', section)
  const captions = gsap.utils.toArray('.pair figcaption', section)
  const arrows = gsap.utils.toArray('.pair__arrow', section)
  const unseen = $('.pair__unseen')
  const slot = $('.guess__slot')
  const plateFrom = $('[data-plate-from]')
  const plateTo = $('[data-plate-to]')
  const question = $('.guess b')
  const row = window.matchMedia('(min-width: 768px)')
  let played = false

  const add = (tag, attrs) => {
    const el = document.createElementNS(SVG, tag)
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v))
    links.append(el)
    return el
  }

  function drawLinks() {
    links.replaceChildren()
    const base = pair.getBoundingClientRect()
    const boxes = photos.map((p) => p.getBoundingClientRect())
    return POINTS.map(([px, py]) => {
      const [a, b] = boxes.map((r) => [r.left - base.left + px * r.width, r.top - base.top + py * r.height])
      const length = Math.hypot(b[0] - a[0], b[1] - a[1])
      return {
        length,
        line: add('path', { d: `M${a}L${b}`, 'stroke-dasharray': length, 'stroke-dashoffset': length }),
        from: add('circle', { cx: a[0], cy: a[1], r: 7 }),
        to: add('circle', { cx: b[0], cy: b[1], r: 7 }),
      }
    })
  }

  function build() {
    const from = plateFrom.getBoundingClientRect()
    const to = plateTo.getBoundingClientRect()
    const lines = drawLinks()
    const answer = [title, score]
    const tl = gsap.timeline({ paused: true })

    tl.set(answer, { autoAlpha: 0 }, 0)
      .set(question, { autoAlpha: 0 }, 0)
      .set(plateTo, { autoAlpha: 0 }, 0)
      .set(slot, { '--solid': 1 }, 0)
      .set(links, { autoAlpha: 1 }, 0)
      .set(lines.flatMap((l) => [l.from, l.to]), { opacity: 0 }, 0)
      // 0–0,8 с: снимки появляются рядом
      .fromTo(wait, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.3 }, 0)
      // Снимок и подпись двигаем отдельно, чтобы линии прошли над снимком, но под номером
      .fromTo(photos, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, stagger: 0.2 }, 0.1)
      .fromTo(captions, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, stagger: 0.2 }, 0.1)
      .fromTo(arrows, { autoAlpha: 0, scale: 0.95 }, { autoAlpha: 1, scale: 1, duration: 0.3 }, 0.5)

    // 0,8–1,7 с: линии связывают царапину, наклейку и груз. У колеса линии нет, только «?»
    lines.forEach(({ line, from: a, to: b }, i) => {
      const at = 0.8 + i * 0.3
      tl.to(a, { opacity: 1, duration: 0.1 }, at)
        .to(line, { attr: { 'stroke-dashoffset': 0 }, duration: 0.3, ease: easeInOut }, at)
        .to(b, { opacity: 1, duration: 0.1 }, at + 0.22)
    })
    tl.fromTo(unseen, { autoAlpha: 0, scale: 0.95 }, { autoAlpha: 1, scale: 1, duration: 0.2 }, 1.55)

      // 1,7–2,3 с: копия номера переезжает со снимка «До арки»
      .fromTo(
        plateTo,
        { x: from.left - to.left, y: from.top - to.top, scale: from.width / to.width, autoAlpha: 1 },
        { x: 0, y: 0, scale: 1, duration: 0.6, ease: easeInOut, immediateRender: false },
        1.7,
      )
      // 2,3–2,8 с: сплошная рамка становится пунктирной, появляется «?» и вывод
      .to(slot, { '--solid': 0, duration: 0.25 }, 2.3)
      .to(plateTo, { opacity: 0.55, duration: 0.25 }, 2.3)
      .to([links, unseen, wait], { autoAlpha: 0, duration: 0.2 }, 2.3)
      .fromTo(question, { autoAlpha: 0, scale: 0.95 }, { autoAlpha: 1, scale: 1, duration: 0.2 }, 2.35)
      .fromTo(answer, { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, stagger: 0.08, duration: 0.35 }, 2.4)
    return tl
  }

  const titleY = () => Math.max(0, pageTop(verdict) - 32)

  function show() {
    if (played || reduced()) {
      scrollToY(titleY(), { onDone: () => title.focus({ preventScroll: true }) })
      return
    }
    played = true
    ScrollTrigger.refresh()

    // На телефоне снимки стоят друг под другом: сначала показываем пару, потом поднимаемся к выводу
    const stacked = !row.matches
    const tl = build()
    tl.progress(0.0001)

    // Прокрутил сам — значит, ждать не хочет: быстро доигрываем до готового результата
    let skipped = false
    const stopWatching = onRealScroll(() => {
      skipped = true
      tl.timeScale(6)
    })

    tl.eventCallback('onComplete', () => {
      stopWatching()
      links.replaceChildren()
      gsap.set([title, score, question, photos, captions, arrows, plateTo, slot], { clearProps: 'all' })
      title.focus({ preventScroll: true })
    })
    if (stacked) {
      tl.call(() => { if (!skipped) scrollToY(titleY(), { duration: 0.6 }) }, null, 2.3)
    }
    scrollToY(stacked ? Math.max(0, pageTop(wait) - 16) : titleY(), { autoKill: false, onDone: () => tl.play() })
    // Начинаем чуть раньше конца прокрутки, чтобы не показывать пустой экран
    gsap.delayedCall(0.3, () => tl.play())
  }

  return { show }
}
