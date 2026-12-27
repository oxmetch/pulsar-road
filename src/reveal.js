// Анимации, которые запускаются прокруткой. Каждая играет один раз.
// Номера А0–А10 совпадают с описанием движения в макете.
import { gsap, ScrollTrigger, whenSeen } from './motion.js'

const $ = (sel, root = document) => root.querySelector(sel)
const $$ = (sel, root = document) => gsap.utils.toArray(sel, root)

// Блок проявляется, едва показался снизу: пустых мест при прокрутке не остаётся
const EDGE = 'top 88%'

// Пустое место номера: сходятся красные уголки, затем слева направо ложатся линии
function markGone(tl, gone, at) {
  tl.fromTo($('.corners', gone), { autoAlpha: 0, scale: 1.25 }, { autoAlpha: 1, scale: 1 }, at)
    .fromTo($('.gone__lines', gone), { autoAlpha: 0, clipPath: 'inset(0 100% 0 0)' }, { autoAlpha: 1, clipPath: 'inset(0 0% 0 0)' }, '-=0.1')
}

// А0. Место номера отмечено красным, к нему поднимается треугольник, затем подпись «Номера нет»
function emptyPlate() {
  const tl = gsap.timeline({ delay: 0.5 })
  markGone(tl, $('.hero__gone'), 0)
  tl.fromTo('.hero__arrow', { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0 }, '-=0.1')
    .fromTo('.hero__word', { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.24 }, '-=0.1')
}

// А2. Номер был, исчез и вернулся
function threePhotos({ row }) {
  const cards = $$('.trio__card')
  const parts = (card) => ({
    plate: $('figcaption > .plate', card),
    ghost: $('.slot__ghost', card),
    empty: $('.slot__empty', card),
  })

  // Второй снимок: номер гаснет, остаётся пунктир, а на бампере отмечено пустое место
  const vanish = (tl, card, at) => {
    const { ghost, empty } = parts(card)
    tl.fromTo(ghost, { opacity: 1 }, { opacity: 0, duration: 0.3 }, at)
      .fromTo(empty, { opacity: 0 }, { opacity: 1, duration: 0.3 }, '<0.1')
    markGone(tl, $('.gone', card), '<')
  }
  // Третий снимок: номер возвращается
  const comeBack = (tl, card, at) =>
    tl.fromTo(parts(card).plate, { opacity: 0, scale: 0.95 }, { opacity: 1, scale: 1, duration: 0.3 }, at)

  // История с номером ждёт, пока на экране появятся подписи под снимками
  const story = (card) => [$('figcaption', card), 'bottom 95%']

  if (row) {
    whenSeen(gsap.timeline().from(cards, { autoAlpha: 0, y: 16, stagger: 0.08 }), '.trio', EDGE)
    const tl = gsap.timeline()
    vanish(tl, cards[1], 0.6)
    comeBack(tl, cards[2], '+=0.1')
    whenSeen(tl, ...story(cards[1]))
    return
  }
  cards.forEach((card, i) => {
    whenSeen(gsap.timeline().from(card, { autoAlpha: 0, y: 16 }), card, EDGE)
    if (i === 0) return
    const tl = gsap.timeline()
    if (i === 1) vanish(tl, card, 0.4)
    else comeBack(tl, card, 0.3)
    whenSeen(tl, ...story(card))
  })
}

// А3. Один квадрат против сорока восьми: 15 мс на квадрат
function fines() {
  const [single, many] = $$('.squares')
  const tl = gsap
    .timeline()
    .from(single.children, { opacity: 0, duration: 0.24 })
    .from(many.children, { opacity: 0, duration: 0.12, stagger: 0.015 }, '+=0.15')
  whenSeen(tl, many, EDGE)
}

// А10. Три шага проверки. Во втором номер закрывается матовым стеклом
function plan({ row }) {
  const cards = $$('.plan__card')
  const hide = (tl, card, at) => {
    tl.fromTo($('.plan__glass', card), { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }, at)
      .from($('.plan__eye', card), { opacity: 0, scale: 0.9, duration: 0.2 }, '-=0.15')
      .from($$('.plan__pills span', card), { opacity: 0, y: 6, duration: 0.24, stagger: 0.06 }, '-=0.05')
  }
  if (row) whenSeen(gsap.timeline().from(cards, { autoAlpha: 0, y: 16, stagger: 0.08 }), '.plan', EDGE)
  else cards.forEach((card) => whenSeen(gsap.timeline().from(card, { autoAlpha: 0, y: 16 }), card, EDGE))

  // Стекло закрывает номер, когда виден и сам номер, и приметы под ним
  const tl = gsap.timeline()
  hide(tl, cards[1], 0.4)
  whenSeen(tl, $('.plan__pills', cards[1]), 'bottom 95%')
}

export function initReveal() {
  const played = { hero: false }
  gsap.matchMedia().add(
    {
      motion: '(prefers-reduced-motion: no-preference)',
      tablet: '(min-width: 768px)',
      laptop: '(min-width: 992px)',
    },
    ({ conditions: { motion, tablet, laptop } }) => {
      // Меньше движения: ничего не прячем и не двигаем, результат виден сразу.
      // После поворота экрана уже показанное второй раз не проигрываем.
      if (!motion || played.hero) {
        gsap.set('.hero__gone > *, .hero__arrow, .hero__word', { autoAlpha: 1 })
        played.hero = true
        return
      }
      played.hero = true
      emptyPlate()
      threePhotos({ row: tablet })
      fines()
      plan({ row: laptop })
    },
  )
  // Шрифты меняют высоту текста, поэтому точки запуска считаем заново
  document.fonts?.ready.then(() => ScrollTrigger.refresh())
}
