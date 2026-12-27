// Общие настройки движения. Правила взяты из emil-design-eng и gsap-skills:
// свои кривые, только transform и opacity, уход быстрее входа, без движения при prefers-reduced-motion.
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ScrollToPlugin } from 'gsap/ScrollToPlugin'
import { CustomEase } from 'gsap/CustomEase'

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin, CustomEase)

export const easeOut = CustomEase.create('easeOut', '0.23, 1, 0.32, 1')
export const easeInOut = CustomEase.create('easeInOut', '0.77, 0, 0.175, 1')
// Для ответа на нажатие: трогается сразу и мягко останавливается
export const easeMove = CustomEase.create('easeMove', '0.4, 0, 0.1, 1')

gsap.defaults({ ease: easeOut, duration: 0.4 })
ScrollTrigger.config({ ignoreMobileResize: true })

const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
export const reduced = () => reducedQuery.matches

// ── Анимации при прокрутке ──
// Запускаем, только когда блок действительно на экране. Если страница пролетела мимо
// по ссылке, анимация ждёт: посетитель увидит её, когда вернётся.
const waiting = new Set()
let destination = null // куда сейчас едет страница по ссылке

const staysInView = (st) => destination === null || (destination >= st.start && destination <= st.end)

function playVisible() {
  waiting.forEach((check) => check())
}

// play: как запустить, если нужна очередь
export function whenSeen(timeline, trigger, start, play = () => timeline.play()) {
  timeline.pause()
  let st = null
  const check = () => {
    if (!st?.isActive || !staysInView(st)) return
    waiting.delete(check)
    st.kill()
    play()
  }
  waiting.add(check)
  st = ScrollTrigger.create({ trigger, start, end: 'bottom 10%', onToggle: check, onKill: () => waiting.delete(check) })
  check()
  return timeline
}

// ── Прокрутка к месту ──
// Близко: плавно, колесо или палец сразу её останавливают (autoKill).
// Дальше двух экранов: гасим страницу, переходим и проявляем, чтобы блоки не мелькали.
// instant: без движения, для нажатий с клавиатуры.
let trip = null // переход, который идёт сейчас
export function scrollToY(y, { duration = 0.6, instant = false, autoKill = true, onDone } = {}) {
  trip?.kill()
  gsap.set(document.body, { clearProps: 'opacity' })
  const arrive = () => {
    destination = null
    ScrollTrigger.update()
    playVisible()
    onDone?.()
  }
  const jump = () => {
    window.scrollTo(0, y)
    arrive()
  }
  if (instant || reduced()) return jump()

  destination = Math.min(y, ScrollTrigger.maxScroll(window))
  if (Math.abs(destination - window.scrollY) > window.innerHeight * 2) {
    trip = gsap
      .timeline()
      .to(document.body, { opacity: 0, duration: 0.12 })
      .call(jump)
      .to(document.body, { opacity: 1, duration: 0.24, clearProps: 'opacity' })
    return
  }
  trip = gsap.to(window, {
    duration,
    ease: easeInOut,
    scrollTo: { y, autoKill, onAutoKill: arrive },
    onComplete: arrive,
  })
}

// Куда ехать по ссылке. Место под шапку задано в стилях: scroll-margin-top
export const anchorY = (el) =>
  Math.max(0, el.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(el).scrollMarginTop))

export { gsap, ScrollTrigger }
