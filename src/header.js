// А13. Шапка, как на smartrail.kz: вниз — уезжает, вверх — сразу возвращается.
// На телефоне и планшете, а также при «Уменьшить движение» всегда на месте:
// в iOS 26 Safari спрятанная шапка оставляет над собой полосу с текстом страницы.
import { gsap, ScrollTrigger, reduced } from './motion.js'

const TOP = 160 // у самого верха страницы шапку не прячем
const SLOW = 40 // медленное движение и дрожь пальца не считаем прокруткой, px/с
const HOLD = 800 // пока страница едет по ссылке, шапка на месте, мс

const header = document.querySelector('body > .header')
const wide = window.matchMedia('(min-width: 992px)')
let hidden = false
let holdUntil = 0

const pinned = () => !wide.matches || reduced()

function hide(value) {
  if (value === hidden) return
  hidden = value
  gsap.to(header, { yPercent: value ? -100 : 0, duration: 0.2, overwrite: 'auto' })
}

export function initHeader() {
  document.addEventListener('click', (e) => {
    if (!e.target.closest('a[href^="#"]')) return
    holdUntil = performance.now() + HOLD
    hide(false)
  })
  header.addEventListener('focusin', () => hide(false)) // дошли с клавиатуры
  wide.addEventListener('change', () => hide(false))

  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate(self) {
      const stay = pinned() || self.scroll() < TOP || performance.now() < holdUntil || header.contains(document.activeElement)
      if (stay || self.direction === -1) hide(false)
      else if (self.getVelocity() > SLOW) hide(true)
    },
  })
}
