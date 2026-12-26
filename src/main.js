import { scrollToY, pageTop } from './motion.js'
import { initReveal } from './reveal.js'
import { initSearch } from './search.js'
import { createResult } from './result.js'
import { initMenu } from './menu.js'

initMenu()
initSearch({ onShowResult: createResult().show })
initReveal()
window.motionReady = true

// А1. Ссылки внутри страницы: рядом едем плавно, далеко переходим сразу
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href^="#"]')
  if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return
  const target = document.querySelector(link.hash)
  if (!target) return
  e.preventDefault()
  history.pushState(null, '', link.hash)
  scrollToY(pageTop(target), {
    instant: e.detail === 0, // нажатие с клавиатуры
    onDone: () => {
      if (!target.hasAttribute('tabindex')) target.tabIndex = -1
      target.focus({ preventScroll: true })
    },
  })
})

// Смена языка: открываем другую версию на том же разделе
document.querySelectorAll('.lang').forEach((link) =>
  link.addEventListener('click', () => {
    const here = [...document.querySelectorAll('main > section')].filter((s) => s.getBoundingClientRect().top <= innerHeight / 2).pop()
    link.hash = here?.id ?? ''
  }),
)
