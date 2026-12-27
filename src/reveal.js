// Анимации, которые запускаются прокруткой. Каждая играет один раз.
// Номера А0–А10 совпадают с описанием движения в макете.
import { gsap, ScrollTrigger, whenSeen } from './motion.js'

const $$ = (sel, root = document) => gsap.utils.toArray(sel, root)

// Блок проявляется, едва показался снизу: пустых мест при прокрутке не остаётся
const EDGE = 'top 88%'

// Карточки появляются друг за другом. Значения из gsap-skills:
// ScrollTrigger.batch (сдвиг 0.15, старт top 80%), timeline defaults (0.5, power2.out), autoAlpha и y: 20
const CARD = { autoAlpha: 0, y: 20, duration: 0.5, ease: 'power2.out' }
const CARD_STAGGER = 0.15
const CARD_START = 'top 80%'

// А0. Вокруг пустого места номера сходятся красные уголки, слева направо ложатся линии,
// затем поднимается треугольник и появляется «Номера нет»
function emptyPlate() {
  gsap
    .timeline({ delay: 0.5 })
    .fromTo('.hero__gone .corners', { autoAlpha: 0, scale: 1.25 }, { autoAlpha: 1, scale: 1 })
    .fromTo('.hero__gone .gone__lines', { autoAlpha: 0, clipPath: 'inset(0 100% 0 0)' }, { autoAlpha: 1, clipPath: 'inset(0 0% 0 0)' }, '-=0.1')
    .fromTo('.hero__arrow', { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0 }, '-=0.1')
    .fromTo('.hero__word', { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.24 }, '-=0.1')
}

// А2 и А10. Стоят в ряд: одна за другой. Стоят друг под другом: каждая, когда до неё докрутили
function cardsInTurn(list, cards, row) {
  if (row) whenSeen(gsap.timeline().from(cards, { ...CARD, stagger: CARD_STAGGER }), list, CARD_START)
  else $$(cards).forEach((card) => whenSeen(gsap.timeline().from(card, CARD), card, CARD_START))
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
      cardsInTurn('.trio', '.trio__card', tablet)
      fines()
      cardsInTurn('.plan', '.plan__card', laptop)
    },
  )
  // Шрифты меняют высоту текста, поэтому точки запуска считаем заново
  document.fonts?.ready.then(() => ScrollTrigger.refresh())
}
