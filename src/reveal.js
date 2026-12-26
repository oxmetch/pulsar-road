// Анимации, которые запускаются прокруткой. Каждая играет один раз.
// Номера А0–А10 совпадают с описанием движения в макете.
import { gsap, ScrollTrigger } from './motion.js'

const $ = (sel, root = document) => root.querySelector(sel)
const $$ = (sel, root = document) => gsap.utils.toArray(sel, root)

const once = (trigger, start) => ({ trigger, start, once: true })

// А0. Рамка сходится к пустому месту на бампере, затем подпись «Номера нет»
function emptyPlate() {
  gsap
    .timeline({ delay: 0.5 })
    .fromTo('.hero__frame', { autoAlpha: 0, scale: 1.5 }, { autoAlpha: 1, scale: 1 })
    .fromTo('.hero__chip', { autoAlpha: 0, x: -8 }, { autoAlpha: 1, x: 0, duration: 0.24 }, '-=0.1')
}

// А2. Номер был, исчез и вернулся
function threePhotos({ row }) {
  const cards = $$('.trio__card')
  const parts = (card) => ({
    plate: $('figcaption > .plate', card),
    ghost: $('.slot__ghost', card),
    empty: $('.slot__empty', card),
  })

  // Второй снимок: номер гаснет, остаётся пунктир
  const vanish = (tl, card, at) => {
    const { ghost, empty } = parts(card)
    tl.fromTo(ghost, { opacity: 1 }, { opacity: 0, duration: 0.3 }, at)
      .fromTo(empty, { opacity: 0 }, { opacity: 1, duration: 0.3 }, '<0.1')
  }
  // Третий снимок: номер возвращается
  const comeBack = (tl, card, at) =>
    tl.fromTo(parts(card).plate, { opacity: 0, scale: 0.95 }, { opacity: 1, scale: 1, duration: 0.3 }, at)

  if (row) {
    const tl = gsap.timeline({ scrollTrigger: once('.trio', 'top 70%') })
    tl.from(cards, { autoAlpha: 0, y: 16, stagger: 0.15 })
    vanish(tl, cards[1], '+=0.15')
    comeBack(tl, cards[2], '+=0.1')
    return
  }
  cards.forEach((card, i) => {
    const tl = gsap.timeline({ scrollTrigger: once(card, 'top 80%') })
    tl.from(card, { autoAlpha: 0, y: 16 })
    if (i === 1) vanish(tl, card, '+=0.25')
    if (i === 2) comeBack(tl, card, '+=0.1')
  })
}

// А3. Один квадрат против сорока восьми: 15 мс на квадрат
function fines() {
  const [single, many] = $$('.squares')
  gsap
    .timeline({ scrollTrigger: once(many, 'top 85%') })
    .from(single.children, { opacity: 0, duration: 0.24 })
    .from(many.children, { opacity: 0, duration: 0.12, stagger: 0.015 }, '+=0.15')
}

// А9. Верхний и нижний фрагменты сдвигаются друг к другу, потом галочка
function sameFeatures({ stacked }) {
  const axis = stacked ? 'y' : 'x'
  const cards = $$('.same__card')
  const build = (tl, card, at) => {
    const [before, under] = $$('.frag', card)
    tl.from(before, { opacity: 0, [axis]: -8 }, at)
      .from(under, { opacity: 0, [axis]: 8 }, '<')
      .from($('p > :first-child', card), { opacity: 0, scale: 0.8, duration: 0.24 }, '<0.25')
  }
  // Карточки одного ряда идут друг за другом, каждый ряд ждёт своей прокрутки
  const rows = new Map()
  cards.forEach((card) => {
    const key = card.offsetTop
    rows.set(key, [...(rows.get(key) ?? []), card])
  })
  rows.forEach((row) => {
    const tl = gsap.timeline({ scrollTrigger: once(row[0], 'top 80%') })
    row.forEach((card, i) => build(tl, card, i * 0.08))
  })
}

// А10. Три шага проверки. Во втором номер закрывается матовым стеклом
function plan({ row }) {
  const cards = $$('.plan__card')
  const hide = (tl, card, at) => {
    tl.fromTo($('.plan__glass', card), { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }, at)
      .from($('.plan__eye', card), { opacity: 0, scale: 0.9, duration: 0.2 }, '-=0.15')
      .from($$('.plan__pills span', card), { opacity: 0, y: 6, duration: 0.24, stagger: 0.06 }, '-=0.05')
  }
  if (row) {
    const tl = gsap.timeline({ scrollTrigger: once('.plan', 'top 65%') })
    tl.from(cards, { autoAlpha: 0, y: 16, stagger: 0.1 })
    hide(tl, cards[1], '+=0.1')
    return
  }
  cards.forEach((card, i) => {
    const tl = gsap.timeline({ scrollTrigger: once(card, 'top 80%') })
    tl.from(card, { autoAlpha: 0, y: 16 })
    if (i === 1) hide(tl, card, '+=0.2')
  })
}

export function initReveal() {
  const played = { hero: false }
  gsap.matchMedia().add(
    {
      motion: '(prefers-reduced-motion: no-preference)',
      tablet: '(min-width: 768px)',
      laptop: '(min-width: 992px)',
      desktop: '(min-width: 1248px)',
    },
    ({ conditions: { motion, tablet, laptop, desktop } }) => {
      // Меньше движения: ничего не прячем и не двигаем, результат виден сразу.
      // После поворота экрана уже показанное второй раз не проигрываем.
      if (!motion || played.hero) {
        gsap.set('.hero__frame, .hero__chip', { autoAlpha: 1 })
        played.hero = true
        return
      }
      played.hero = true
      emptyPlate()
      threePhotos({ row: tablet })
      fines()
      sameFeatures({ stacked: desktop })
      plan({ row: laptop })
    },
  )
  // Шрифты меняют высоту текста, поэтому точки запуска считаем заново
  document.fonts?.ready.then(() => ScrollTrigger.refresh())
}
