// Общие настройки движения. Правила взяты из emil-design-eng и gsap-skills:
// свои кривые, только transform и opacity, уход быстрее входа, без движения при prefers-reduced-motion.
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ScrollToPlugin } from 'gsap/ScrollToPlugin'
import { CustomEase } from 'gsap/CustomEase'

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin, CustomEase)

export const easeOut = CustomEase.create('easeOut', '0.23, 1, 0.32, 1')
export const easeInOut = CustomEase.create('easeInOut', '0.77, 0, 0.175, 1')

gsap.defaults({ ease: easeOut, duration: 0.4 })
ScrollTrigger.config({ ignoreMobileResize: true })

const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
export const reduced = () => reducedQuery.matches

// Плавная прокрутка. Колесо или палец пользователя сразу её останавливают (autoKill).
export function scrollToY(y, { duration = 0.6, onDone } = {}) {
  if (reduced()) {
    window.scrollTo(0, y)
    onDone?.()
    return
  }
  gsap.to(window, {
    duration,
    ease: easeInOut,
    scrollTo: { y, autoKill: true, onAutoKill: onDone },
    overwrite: 'auto',
    onComplete: onDone,
  })
}

export const pageTop = (el) => el.getBoundingClientRect().top + window.scrollY

export { gsap, ScrollTrigger }
