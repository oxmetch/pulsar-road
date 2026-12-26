import { scrollToY, pageTop } from './motion.js'
import { initReveal } from './reveal.js'
import { initSearch } from './search.js'
import { createResult } from './result.js'
import { initMenu } from './menu.js'

initMenu()
initSearch({ onShowResult: createResult().show })
initReveal()
window.motionReady = true

// А1. Ссылки внутри страницы: плавная прокрутка, которую можно прервать колесом
document.addEventListener('click', (e) => {
  const link = e.target.closest('a[href^="#"]')
  if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return
  const target = document.querySelector(link.hash)
  if (!target) return
  e.preventDefault()
  history.pushState(null, '', link.hash)
  scrollToY(pageTop(target), {
    onDone: () => {
      if (!target.hasAttribute('tabindex')) target.tabIndex = -1
      target.focus({ preventScroll: true })
    },
  })
})
