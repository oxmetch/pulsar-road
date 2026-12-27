// Анимации, которые запускаются прокруткой. Каждая играет один раз.
// Номера А0–А12 совпадают с описанием движения в макете.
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

// А12. Счётчик, как на smartrail.kz: каждая цифра прокручивает ленту из 10 цифр снизу вверх
// и встаёт на значение. Цифры трогаются по одной слева направо, следующая через 0,1 с.
const COUNT = { duration: 1.1, blur: 0.7, step: 0.1, start: 'top 92%' }

function odometer(el) {
  const value = el.textContent
  // Лента заканчивается нужной цифрой: d+1, d+2, … , d
  const digits = [...value].map((ch) => {
    if (!/\d/.test(ch)) return ch
    const strip = Array.from({ length: 10 }, (_, k) => `<i>${(+ch + 1 + k) % 10}</i>`).join('')
    return `<span class="odo__col"><span class="odo__ph">${ch}</span><span class="odo__strip">${strip}</span></span>`
  })
  el.innerHTML = `<span class="sr">${value}</span><span aria-hidden="true">${digits.join('')}</span>`
  const strips = $$('.odo__strip', el)
  const restore = () => (el.textContent = value)
  gsap.set(strips, { yPercent: 10 }) // лента под окошком: до старта цифр не видно
  const tl = gsap
    .timeline()
    .to(strips, { yPercent: -90, duration: COUNT.duration, stagger: COUNT.step, onComplete: restore }, 0)
    .fromTo(strips, { filter: 'blur(2px)' }, { filter: 'blur(0px)', duration: COUNT.blur, ease: 'none', stagger: COUNT.step }, 0)
  return { el, tl, restore, turn: strips.length * COUNT.step }
}

// Числа одного блока ждут своей очереди: следующее трогается сразу за последней цифрой прошлого,
// даже если на экран они попали вместе
function countInTurn(counters, start) {
  let freeAt = 0
  const calls = []
  counters.forEach(({ el, tl, turn }) =>
    whenSeen(tl, el, start, () => {
      const now = gsap.ticker.time
      const at = Math.max(now, freeAt)
      freeAt = at + turn
      calls.push(gsap.delayedCall(at - now, () => tl.play()))
    }),
  )
  return () => {
    calls.forEach((call) => call.kill())
    counters.forEach(({ restore }) => restore())
  }
}

const facts = () => countInTurn($$('.fact__num').map(odometer), COUNT.start)

// А3. Один квадрат против сорока восьми. Квадраты вспыхивают вразброс, пока крутятся цифры суммы.
// Порядок случайный, при каждой загрузке новый
const SQUARE = { opacity: 0, scale: 0.6, duration: 0.25, stagger: { amount: 0.8, from: 'random' } }

function fines() {
  const sums = $$('.fine').map((fine) => {
    const counter = odometer(fine.querySelector('.fine__sum'))
    const squares = fine.querySelector('.squares').children
    counter.tl.from(squares, SQUARE, 0.2)
    return counter
  })
  return countInTurn(sums, EDGE)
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
      const restoreFines = fines()
      cardsInTurn('.plan', '.plan__card', laptop)
      const restoreFacts = facts()
      // При повороте экрана возвращаем обычный текст
      return () => {
        restoreFines()
        restoreFacts()
      }
    },
  )
  // Шрифты меняют высоту текста, поэтому точки запуска считаем заново
  document.fonts?.ready.then(() => ScrollTrigger.refresh())
}
