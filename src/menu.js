import { gsap } from 'gsap'
import { reduced } from './motion.js'

// Клетки внизу меню: [ряд, с какого столбца, сколько столбцов, цвет]. Поздняя строка ложится поверх ранней
const COLS = 25
const ROWS = 3
const STEPS = [
  [2, 0, 25, '#cffafe'], [2, 5, 20, '#a5f3fc'], [2, 10, 15, '#67e8f9'], [2, 15, 10, '#22d3ee'], [2, 20, 5, '#06b6d4'],
  [1, 10, 1, '#cffafe'], [1, 15, 1, '#a5f3fc'], [1, 20, 2, '#67e8f9'], [1, 23, 2, '#22d3ee'], [0, 24, 1, '#a5f3fc'],
]

function drawBand(band) {
  const colors = new Map()
  for (const [row, from, count, color] of STEPS) {
    for (let col = from; col < from + count; col++) colors.set(`${col} ${row}`, color)
  }
  return [...colors].map(([place, color]) => {
    const [col, row] = place.split(' ')
    const cell = document.createElement('i')
    cell.style.cssText = `left:${(col / COLS) * 100}%;top:${(row / ROWS) * 100}%;background:${color}`
    band.append(cell)
    return cell
  })
}

// Меню на телефоне и планшете. <dialog> сам держит фокус внутри и закрывается по Esc.
export function initMenu() {
  const menu = document.querySelector('.menu')
  const openButton = document.querySelector('.menu-open')
  const closeButton = menu.querySelector('.menu-close')
  if (!menu.showModal) return

  const sheet = menu.querySelector('.menu__sheet')
  const lines = menu.querySelectorAll('.menu__links a, .menu__contacts > *')
  const cells = drawBand(menu.querySelector('.menu__band'))
  const desktop = window.matchMedia('(min-width: 992px)')
  let motion

  // Меню проявляется, строки поднимаются по очереди, внизу вразнобой вспыхивают клетки
  function open(instant) {
    motion?.revert()
    menu.showModal()
    sheet.scrollTop = 0
    document.documentElement.style.overflow = 'hidden'
    if (instant || reduced()) return
    motion = gsap.timeline()
      .fromTo(sheet, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: 'none' }, 0)
      .fromTo(lines, { y: 8, opacity: 0 }, { y: 0, opacity: 1, duration: 0.25, stagger: 0.04 }, 0.05)
      .fromTo(cells, { opacity: 0 }, { opacity: 1, duration: 0.05, ease: 'none', stagger: { each: 0.5 / cells.length, from: 'random' } }, 0.1)
  }

  function close(instant) {
    document.documentElement.style.overflow = ''
    const done = () => {
      menu.close()
      motion?.revert()
      gsap.killTweensOf(sheet)
      gsap.set(sheet, { clearProps: 'opacity' })
    }
    if (instant || reduced()) done()
    else gsap.to(sheet, { opacity: 0, duration: 0.15, overwrite: 'auto', onComplete: done })
  }

  const byKeyboard = (e) => e.detail === 0
  openButton.addEventListener('click', (e) => open(byKeyboard(e)))
  closeButton.addEventListener('click', (e) => close(byKeyboard(e)))
  menu.addEventListener('cancel', (e) => {
    e.preventDefault()
    close(true)
  })
  menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', (e) => close(byKeyboard(e))))
  desktop.addEventListener('change', () => menu.open && close(true))
}
